-- Annulation de 0002_tcg_game_saves.sql. DESTRUCTIF pour les sauvegardes en ligne de la collection virtuelle uniquement :
-- les collections restent dans chaque appareil (sauvegarde locale) ; exporter la table avant exécution.
begin;
drop table if exists public.tcg_game_saves;
commit;
