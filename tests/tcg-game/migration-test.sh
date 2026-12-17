#!/usr/bin/env bash
# Test de la migration tcg_game sur un PostgreSQL local jetable (aucune connexion à Supabase).
# Simule le socle Supabase (schéma auth, rôles anon/authenticated, auth.uid()), applique les schémas
# existants (non-régression), la migration 0001, vérifie RLS, idempotence, atomicité, puis l'annulation.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DB="tcg_game_migration_test_$$"
PSQL=(psql -v ON_ERROR_STOP=1 -q -X -d "$DB" -c "set client_min_messages=warning")
if [ "$(id -u)" = 0 ] && id postgres >/dev/null 2>&1; then RUN=(runuser -u postgres --)
elif sudo -n true 2>/dev/null && id postgres >/dev/null 2>&1; then RUN=(sudo -u postgres)   # exécuteur GitHub
else RUN=(); fi
pg_ctlcluster 16 main start >/dev/null 2>&1 || sudo -n systemctl start postgresql >/dev/null 2>&1 || true
"${RUN[@]}" createdb "$DB"
trap '"${RUN[@]}" dropdb --if-exists "$DB" >/dev/null 2>&1 || true' EXIT
q() { "${RUN[@]}" "${PSQL[@]}" -tA -c "$1"; }
# Le fichier est lu par ce shell puis transmis sur l'entrée standard : l'utilisateur postgres
# n'a pas accès au dossier de travail de l'exécuteur GitHub (Permission denied avec -f fichier).
f() { "${RUN[@]}" "${PSQL[@]}" -f - < "$1"; }

# Socle minimal compatible Supabase.
q "create extension if not exists pgcrypto;
do \$\$ begin create role anon nologin; exception when duplicate_object then null; end \$\$;
do \$\$ begin create role authenticated nologin; exception when duplicate_object then null; end \$\$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as \$\$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid \$\$;
grant usage on schema auth, public to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
insert into auth.users values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');"

# Schémas existants de PokéSpheria (non modifiés) + données témoins.
f "$ROOT/supabase/tcg.sql" >/dev/null
f "$ROOT/supabase/physical.sql" >/dev/null 2>&1 || true
q "insert into public.living_dex_tcg(user_id,module,collection) values ('11111111-1111-1111-1111-111111111111','physical','{\"base1-4\":{\"holo\":1}}');"
BEFORE=$(q "select md5(string_agg(t::text, ',' order by user_id, module)) from public.living_dex_tcg t;")

f "$ROOT/supabase/tcg-game/0001_tcg_game_init.sql"
f "$ROOT/supabase/tcg-game/0001_tcg_game_init.sql" # ré-application : doit rester sans erreur

as_user() { "${RUN[@]}" "${PSQL[@]}" -tA -c "set role authenticated; select set_config('request.jwt.claim.sub', '$1', false); $2" | tail -n +2; }
CARDS='[{"key":"sv01-001|normal"},{"key":"sv01-001|normal"},{"key":"sv01-050|reverse"}]'
OP=aaaaaaaa-0000-0000-0000-000000000001
CALL="select applied from public.tcg_game_record_opening('$OP','sv01','unlimited','authentic','authentic','seed','1.0.0','test','$CARDS','2026-12-15T10:00:00Z');"
R1=$(as_user 11111111-1111-1111-1111-111111111111 "$CALL")
R2=$(as_user 11111111-1111-1111-1111-111111111111 "$CALL")
[ "$R1" = t ] && [ "$R2" = f ] || { echo "ÉCHEC idempotence ($R1/$R2)"; exit 1; }
QTY=$(as_user 11111111-1111-1111-1111-111111111111 "select qty from public.tcg_game_collection where card_key='sv01-001|normal';")
[ "$QTY" = 2 ] || { echo "ÉCHEC quantité ($QTY)"; exit 1; }
OTHER=$(as_user 22222222-2222-2222-2222-222222222222 "select count(*) from public.tcg_game_collection;")
[ "$OTHER" = 0 ] || { echo "ÉCHEC RLS : autre utilisateur voit $OTHER lignes"; exit 1; }
if as_user 11111111-1111-1111-1111-111111111111 "insert into public.tcg_game_collection values ('11111111-1111-1111-1111-111111111111','x-1|normal','x',99,false,now());" >/dev/null 2>&1; then echo "ÉCHEC : écriture directe de la collection autorisée"; exit 1; fi
if "${RUN[@]}" "${PSQL[@]}" -tA -c "set role anon; select count(*) from public.tcg_game_openings;" >/dev/null 2>&1; then echo "ÉCHEC : accès anonyme"; exit 1; fi
if as_user 11111111-1111-1111-1111-111111111111 "select * from public.tcg_game_record_opening(gen_random_uuid(),'sv01','unlimited','cheat','authentic','s','1','t','$CARDS',now());" >/dev/null 2>&1; then echo "ÉCHEC : mode invalide accepté"; exit 1; fi
# Atomicité : une carte invalide annule toute l'ouverture.
if as_user 11111111-1111-1111-1111-111111111111 "select * from public.tcg_game_record_opening(gen_random_uuid(),'sv01','unlimited','authentic','authentic','s','1','t','[{\"key\":\"sv01-002|normal\"},{\"key\":\"bad key\"}]',now());" >/dev/null 2>&1; then echo "ÉCHEC : clé invalide acceptée"; exit 1; fi
N=$(as_user 11111111-1111-1111-1111-111111111111 "select count(*) from public.tcg_game_openings;")
[ "$N" = 1 ] || { echo "ÉCHEC atomicité ($N ouvertures)"; exit 1; }

AFTER=$(q "select md5(string_agg(t::text, ',' order by user_id, module)) from public.living_dex_tcg t;")
[ "$BEFORE" = "$AFTER" ] || { echo "ÉCHEC : données TCG existantes modifiées"; exit 1; }
f "$ROOT/supabase/tcg-game/0001_tcg_game_init.down.sql"
LEFT=$(q "select count(*) from pg_tables where tablename like 'tcg_game_%';")
[ "$LEFT" = 0 ] || { echo "ÉCHEC annulation ($LEFT tables restantes)"; exit 1; }
FINAL=$(q "select md5(string_agg(t::text, ',' order by user_id, module)) from public.living_dex_tcg t;")
[ "$BEFORE" = "$FINAL" ] || { echo "ÉCHEC : données existantes modifiées par l'annulation"; exit 1; }
# Migration 0002 : sauvegarde en ligne de la collection virtuelle (une ligne par utilisateur et par jeu).
f "$ROOT/supabase/tcg-game/0002_tcg_game_saves.sql"
f "$ROOT/supabase/tcg-game/0002_tcg_game_saves.sql" # ré-application : doit rester sans erreur
U1=11111111-1111-1111-1111-111111111111; U2=22222222-2222-2222-2222-222222222222
as_user $U1 "insert into public.tcg_game_saves(user_id,game,save) values ('$U1','jcc','{\"schema\":\"pokespheria.tcg-game.save/1\"}'), ('$U1','pocket','{\"game\":\"pocket\"}');" >/dev/null
[ "$(as_user $U1 "select count(*) from public.tcg_game_saves;")" = 2 ] || { echo "ÉCHEC 0002 : lecture de ses sauvegardes"; exit 1; }
[ "$(as_user $U2 "select count(*) from public.tcg_game_saves;")" = 0 ] || { echo "ÉCHEC 0002 RLS : autre utilisateur"; exit 1; }
[ "$(as_user $U2 "update public.tcg_game_saves set save='{}' returning 1;" | grep -c 1)" = 0 ] || { echo "ÉCHEC 0002 RLS : modification par un autre utilisateur"; exit 1; }
if as_user $U2 "insert into public.tcg_game_saves(user_id,game,save) values ('$U1','live','{}');" >/dev/null 2>&1; then echo "ÉCHEC 0002 : écriture pour un autre utilisateur"; exit 1; fi
if as_user $U1 "insert into public.tcg_game_saves(user_id,game,save) values ('$U1','live','{}');" >/dev/null 2>&1; then echo "ÉCHEC 0002 : jeu inconnu accepté"; exit 1; fi
if as_user $U1 "update public.tcg_game_saves set save='[]' where game='jcc';" >/dev/null 2>&1; then echo "ÉCHEC 0002 : sauvegarde non objet acceptée"; exit 1; fi
if as_user $U1 "delete from public.tcg_game_saves;" >/dev/null 2>&1; then echo "ÉCHEC 0002 : suppression autorisée"; exit 1; fi
REV=$(as_user $U1 "select revision from public.tcg_game_saves where game='jcc';")
NEW=$(as_user $U1 "update public.tcg_game_saves set save='{\"a\":1}', revision=gen_random_uuid() where game='jcc' and revision='$REV' returning revision;")
STALE=$(as_user $U1 "update public.tcg_game_saves set save='{\"a\":2}', revision=gen_random_uuid() where game='jcc' and revision='$REV' returning revision;")
[ -n "$NEW" ] && [ -z "$STALE" ] || { echo "ÉCHEC 0002 : révision ($NEW/$STALE)"; exit 1; }
if "${RUN[@]}" "${PSQL[@]}" -tA -c "set role anon; select count(*) from public.tcg_game_saves;" >/dev/null 2>&1; then echo "ÉCHEC 0002 : accès anonyme"; exit 1; fi
[ "$(q "select md5(string_agg(t::text, ',' order by user_id, module)) from public.living_dex_tcg t;")" = "$BEFORE" ] || { echo "ÉCHEC 0002 : données existantes modifiées"; exit 1; }
f "$ROOT/supabase/tcg-game/0002_tcg_game_saves.down.sql"
[ "$(q "select count(*) from pg_tables where tablename='tcg_game_saves';")" = 0 ] || { echo "ÉCHEC annulation 0002"; exit 1; }
echo "migration 0002 tcg_game_saves : OK (idempotence, RLS lecture/écriture, jeu et format contrôlés, suppression refusée, révision, anonyme refusé, non-régression, annulation)"
echo "migration tcg_game : OK (idempotence, quantités, RLS, anonyme refusé, écriture directe refusée, validation, atomicité, non-régression, annulation)"
