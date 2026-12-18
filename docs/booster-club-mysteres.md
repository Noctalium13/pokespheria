# PS-BOOSTER-CLUB-PROMOS · 18 décembre 2026

Demande utilisateur validée en conception. Première étape graphique à valider avant publication. Chaque changement de Booster Club concerne désormais Pocket et le JCC, avec un contrôle distinct pour chacun.

Trois mystères par jeu. La sélection passe par le nouvel onglet et une piste facultative après le tirage. Le joueur peut reprendre sur cet appareil, révéler manuellement la carte et rejouer sans second gain. Les réussites utilisent une opération stable par jeu et référence. La progression partielle suit les réglages locaux. Les récompenses entrent dans la collection virtuelle et dans l’historique partagé, sans alimenter les statistiques de boosters.

Contrôles locaux avec sauvegardes de test uniquement
- node tests/mysteries.mjs
- Serveur statique à la racine sur le port 8123, Playwright Chromium, puis node tests/mysteries-ui.mjs et node tests/promo-opening.mjs
- 18 parcours avec reprise, 10 ouvertures de contrôle. Fusion simulée et aller-retour export/import. Aucun compte de production.

Suite après validation graphique : étendre les familles aux autres cartes retenues et vérifier séparément les références sans statut ou identifiant confirmé.
