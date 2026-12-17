-- PokéSpheria — collection virtuelle : sauvegarde en ligne (demande de l'utilisateur du 17/12/2026).
-- Une ligne par utilisateur et par jeu (JCC physique ou TCG Pocket), sur le modèle de living_dex_tcg :
-- la sauvegarde entière en JSON et une révision pour refuser l'écrasement d'une version plus récente.
-- Indépendante de 0001 (brouillon non appliqué, non nécessaire ici) ; ne modifie aucune table existante.
-- À exécuter une fois dans l'éditeur SQL de Supabase. Annulation : 0002_tcg_game_saves.down.sql.
begin;
create table if not exists public.tcg_game_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null check (game in ('jcc', 'pocket')),
  save jsonb not null check (jsonb_typeof(save) = 'object' and pg_column_size(save) <= 8388608),
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);
alter table public.tcg_game_saves enable row level security;
revoke all on public.tcg_game_saves from anon, authenticated;
grant select, insert, update on public.tcg_game_saves to authenticated;
drop policy if exists tcg_game_saves_read on public.tcg_game_saves;
create policy tcg_game_saves_read on public.tcg_game_saves for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists tcg_game_saves_insert on public.tcg_game_saves;
create policy tcg_game_saves_insert on public.tcg_game_saves for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists tcg_game_saves_update on public.tcg_game_saves;
create policy tcg_game_saves_update on public.tcg_game_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
