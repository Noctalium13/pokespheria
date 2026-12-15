-- PokéSpheria — jeu de collection virtuelle TCG (module indépendant).
-- Migration 0001 : BROUILLON NON APPLIQUÉ. Ne crée que des objets préfixés tcg_game_ ;
-- ne modifie aucune table existante (living_dex_tcg, living_dex_physical, pocket…).
-- Le catalogue des cartes reste dans les fichiers statiques versionnés (pas de duplication en base).
-- Annulation : 0001_tcg_game_init.down.sql.
begin;

-- Paramètres et compteurs du jeu, un enregistrement par utilisateur.
create table if not exists public.tcg_game_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  progression jsonb not null default '{}'::jsonb check (jsonb_typeof(progression) = 'object'),
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);

-- Collection virtuelle : distincte des collections physique, Pocket et Live.
create table if not exists public.tcg_game_collection (
  user_id uuid not null references auth.users(id) on delete cascade,
  card_key text not null check (card_key ~ '^[A-Za-z0-9._~-]+-[A-Za-z0-9._-]+\|[a-z]+[A-Za-z0-9~+@#._-]*$'),
  set_id text not null,
  qty integer not null check (qty >= 0),
  favorite boolean not null default false,
  first_obtained_at timestamptz not null,
  primary key (user_id, card_key)
);
create index if not exists tcg_game_collection_set on public.tcg_game_collection (user_id, set_id);

-- Historique des ouvertures : client_op_id rend l'enregistrement idempotent (pas de double ouverture).
create table if not exists public.tcg_game_openings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_op_id uuid not null,
  set_id text not null,
  edition text not null,
  mode text not null check (mode in ('authentic', 'unlimited', 'progression', 'custom')),
  basis text not null check (basis in ('authentic', 'hypothetical', 'custom')),
  seed text not null,
  engine_version text not null,
  data_version text not null,
  cards jsonb not null check (jsonb_typeof(cards) = 'array' and jsonb_array_length(cards) between 1 and 20),
  opened_at timestamptz not null,
  recorded_at timestamptz not null default now(),
  unique (user_id, client_op_id)
);
create index if not exists tcg_game_openings_user_time on public.tcg_game_openings (user_id, opened_at desc);

create table if not exists public.tcg_game_binders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  layout jsonb not null default '{"pages":[]}'::jsonb check (jsonb_typeof(layout) = 'object'),
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists tcg_game_binders_user on public.tcg_game_binders (user_id, sort_order);

create table if not exists public.tcg_game_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz,
  progress jsonb not null default '{}'::jsonb,
  primary key (user_id, achievement_id)
);

-- Sécurité : lecture et écriture réservées au propriétaire ; aucun accès anonyme.
alter table public.tcg_game_profiles enable row level security;
alter table public.tcg_game_collection enable row level security;
alter table public.tcg_game_openings enable row level security;
alter table public.tcg_game_binders enable row level security;
alter table public.tcg_game_achievements enable row level security;
revoke all on public.tcg_game_profiles, public.tcg_game_collection, public.tcg_game_openings, public.tcg_game_binders, public.tcg_game_achievements from anon, authenticated;
grant select, insert, update on public.tcg_game_profiles to authenticated;
grant select on public.tcg_game_collection, public.tcg_game_openings to authenticated; -- écriture uniquement via la fonction transactionnelle
grant select, insert, update, delete on public.tcg_game_binders to authenticated;
grant select, insert, update on public.tcg_game_achievements to authenticated;

drop policy if exists tcg_game_profiles_owner on public.tcg_game_profiles;
create policy tcg_game_profiles_owner on public.tcg_game_profiles for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists tcg_game_collection_owner on public.tcg_game_collection;
create policy tcg_game_collection_owner on public.tcg_game_collection for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists tcg_game_openings_owner on public.tcg_game_openings;
create policy tcg_game_openings_owner on public.tcg_game_openings for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists tcg_game_binders_owner on public.tcg_game_binders;
create policy tcg_game_binders_owner on public.tcg_game_binders for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists tcg_game_achievements_owner on public.tcg_game_achievements;
create policy tcg_game_achievements_owner on public.tcg_game_achievements for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Enregistrement atomique d'une ouverture : historique + quantités dans une seule transaction.
-- Idempotent : un client_op_id déjà connu renvoie l'ouverture existante sans rien modifier.
-- SECURITY DEFINER limité : l'utilisateur est toujours auth.uid(), jamais un paramètre.
create or replace function public.tcg_game_record_opening(
  p_client_op_id uuid, p_set_id text, p_edition text, p_mode text, p_basis text,
  p_seed text, p_engine_version text, p_data_version text, p_cards jsonb, p_opened_at timestamptz
) returns table (opening_id uuid, applied boolean)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  v_card jsonb;
begin
  if v_user is null then raise exception 'authentification requise' using errcode = '28000'; end if;
  if jsonb_typeof(p_cards) <> 'array' or jsonb_array_length(p_cards) not between 1 and 20 then
    raise exception 'liste de cartes invalide' using errcode = '22023';
  end if;
  insert into tcg_game_openings (user_id, client_op_id, set_id, edition, mode, basis, seed, engine_version, data_version, cards, opened_at)
  values (v_user, p_client_op_id, p_set_id, p_edition, p_mode, p_basis, p_seed, p_engine_version, p_data_version, p_cards, p_opened_at)
  on conflict (user_id, client_op_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from tcg_game_openings where user_id = v_user and client_op_id = p_client_op_id;
    return query select v_id, false;
    return;
  end if;
  for v_card in select * from jsonb_array_elements(p_cards) loop
    insert into tcg_game_collection (user_id, card_key, set_id, qty, first_obtained_at)
    values (v_user, v_card->>'key', p_set_id, 1, p_opened_at)
    on conflict (user_id, card_key) do update set qty = tcg_game_collection.qty + 1;
  end loop;
  return query select v_id, true;
end $$;
revoke all on function public.tcg_game_record_opening(uuid, text, text, text, text, text, text, text, jsonb, timestamptz) from public, anon;
grant execute on function public.tcg_game_record_opening(uuid, text, text, text, text, text, text, text, jsonb, timestamptz) to authenticated;

commit;
