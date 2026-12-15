-- Annulation de 0001_tcg_game_init.sql. DESTRUCTIF pour les données du jeu virtuel uniquement :
-- exporter les tables tcg_game_* avant exécution. N'affecte aucune autre table de PokéSpheria.
begin;
drop function if exists public.tcg_game_record_opening(uuid, text, text, text, text, text, text, text, jsonb, timestamptz);
drop table if exists public.tcg_game_achievements;
drop table if exists public.tcg_game_binders;
drop table if exists public.tcg_game_openings;
drop table if exists public.tcg_game_collection;
drop table if exists public.tcg_game_profiles;
commit;
