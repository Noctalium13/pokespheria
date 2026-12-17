# Chantier PS-TCGV — Jeu privé de collection virtuelle TCG (boosters physiques depuis 1999)

Ouvrir virtuellement les boosters du JCC physique depuis 1999 avec les probabilités les plus réalistes possibles, sans combat, sans achat, sans publicité, sans perturber la refonte ni les modules existants.

- Branche : `ia/tcg-virtual-collection` (base origin/main 4883a3e42f74657a00510257a18a841c9cd601b5)
- **Synchronisation Dev Center : SYNCHRONISÉ — suivi dans Dev Center, projet PokéSpheria, étape ps-tcgv et sous-étapes ps-tcgv-p1 à ps-tcgv-p10 (accès IA Dev Center, commandes et reçus vérifiés). Ce fichier reste le journal détaillé du dépôt.**
- Paquet de synchronisation (archive) : `data/tcg-game/devcenter/sync-bundle.json` (régénéré par `node scripts/tcg-game/devcenter-export.mjs`)

## Arbre des phases

| ID | Étape | Statut | Preuve / blocage / suite |
|---|---|---|---|
| **PS-TCGV-P1** | **Initialisation** | **fait-vérifié** | |
| PS-TCGV-P1.1 | Lecture des instructions du dépôt (AGENTS.md, docs) | fait-vérifié | AGENTS.md, PHASE5_HANDOFF.md, docs/physical-odds.md, docs/pocket-odds.md, docs/tcg-live.md, docs/cloudflare-private-deployment.md lus |
| PS-TCGV-P1.2 | Connexion à Dev Center et lecture du protocole docs/github-sync.md | fait-vérifié | Accès IA Dev Center accordé par l’utilisateur ; protocole docs/github-sync.md appliqué ; étapes ps-tcgv-* créées et suivies dans Dev Center |
| PS-TCGV-P1.3 | Branche indépendante ia/tcg-virtual-collection (préfixe ia/ imposé par Dev Center) | fait-vérifié | Branche poussée par Dev Center (repo-write) puis livrée : PR #44 fusionnée le 15/12/2026 avec l’accord de l’utilisateur |
| PS-TCGV-P1.4 | Inventaire des branches actives et risques de conflit | fait-vérifié | 47 branches distantes ; activité récente : main, explorateur-refonte-v2, cartes-fiche-modale-retour, integration-cartes-pc-mobile-687d709 (2026-12-15). Voir coordination. |
| **PS-TCGV-P2** | **Audit de l'existant** | **fait-vérifié** | |
| PS-TCGV-P2.1 | Catalogues existants (data/tcg-cards, tcg-sets, classification) | fait-vérifié | 424 extensions × 10 langues TCGdex, sans rareté ni variantes ; 128 451 entrées-langue dont 25 578 sans image |
| PS-TCGV-P2.2 | Taux existants (physical-odds, pocket-odds) | fait-vérifié | physical-odds.json : 36 extensions anglaises, groupes Poké Life ; Pocket : 58 boosters (hors périmètre, non transposé) |
| PS-TCGV-P2.3 | Schéma Supabase existant | fait-vérifié | living_dex_tcg (physical|live, jsonb, révision), living_dex_physical, buckets privés d'images ; aucune modification |
| PS-TCGV-P2.4 | Serveur Oracle /srv/pokespheria | fait-vérifié | Inventaire en lecture seule par l’agent Dev Center d’Oracle le 16/12/2026 : docs/tcg-game/oracle-inventory.md |
| PS-TCGV-P2.5 | Workflows GitHub existants | fait-vérifié | 39 workflows ; aucun modifié ; nouveau workflow dédié tcg-game.yml |
| **PS-TCGV-P3** | **Collecte des données** | **fait-vérifié** | |
| PS-TCGV-P3.1 | Catalogue TCGdex (séries, extensions, cartes, raretés, variantes, boosters) | fait-vérifié | scripts/tcg-game/extract-tcgdex-catalog.mjs ; 555 extensions, 40 338 cartes ; 2 exécutions identiques ; 7 doublons d'identifiants consignés |
| PS-TCGV-P3.2 | Registre Poké Life (taux, jeux d'ouvertures, preuves) | fait-vérifié | scripts/tcg-game/fetch-poke-life.mjs ; SHA-256 pull-rates identique à la version 2026-11-27 utilisée par PokéSpheria |
| PS-TCGV-P3.3 | Compositions historiques des boosters par ère | en-cours | data/tcg-game/research/booster-compositions.research.json : 16 entrées ère/langue, sources citées ; pages Bulbapedia, Elite Fourum, PokeBeach, support.pokemon.com bloquées par le réseau de session — Complément hors critère de validation de la phase (validée dans Dev Center le 16/12/2026), suivi au backlog |
| PS-TCGV-P3.4 | Prix et historique (TCGdex pricing : Cardmarket avg1/7/30, TCGplayer) | à-faire | Champs disponibles via api.tcgdex.net ; collecte datée en instantanés, sans effet automatique sur les probabilités — Complément hors critère de validation de la phase (validée dans Dev Center le 16/12/2026), suivi au backlog |
| PS-TCGV-P3.5 | Sources supplémentaires (TCGplayer, TCGROI, Elite Fourum, sources japonaises…) | à-faire | Vérifier existence, méthode, licence et conditions avant toute collecte — Complément hors critère de validation de la phase (validée dans Dev Center le 16/12/2026), suivi au backlog |
| PS-TCGV-P3.6 | Ressources graphiques (logos, dos, visuels de booster) | fait-vérifié | Copie privée (Poképédia, politique d’usage personnel privé du 02/12/2026) : 519 boosters, 12 logos, dos des cartes, sur le serveur d’images privé, jamais dans Git ; PR #50, #53, #54 |
| **PS-TCGV-P4** | **Consolidation** | **fait-vérifié** | |
| PS-TCGV-P4.1 | Normalisation des variantes et clés carte|variante | fait-vérifié | variantKey sans séparateur ambigu ; test dédié |
| PS-TCGV-P4.2 | Rapport de couverture avec dénominateurs | fait-vérifié | docs/tcg-game/coverage.md, data/tcg-game/reports/coverage.json |
| PS-TCGV-P4.3 | Rapprochement catalogue TCGdex ↔ catalogue multilingue existant ↔ variantes physiques existantes | à-faire | Complément hors critère de validation de la phase (validée dans Dev Center le 16/12/2026), suivi au backlog |
| **PS-TCGV-P5** | **Probabilités** | **fait-vérifié** | |
| PS-TCGV-P5.1 | Définitions de boosters par extension et édition | fait-vérifié | 126 extensions jouables, 136 éditions ; 22 observées, 12 par médiane statistique, 92 hypothétiques (étiquetées) |
| PS-TCGV-P5.2 | Registre des taux individuels avec catégories | fait-vérifié | data/tcg-game/rates : 14 917 taux estimés statistiquement, 16 033 inconnus (simulation hypothétique), 0 officiel individuel |
| PS-TCGV-P5.3 | Taux observés pour les ères sans comptage (WotC → XY, SL) | à-faire | Complément hors critère de validation de la phase (validée dans Dev Center le 16/12/2026), suivi au backlog |
| PS-TCGV-P5.4 | Modèle de marché calibré et validé hors échantillon | reporté | Aucun comptage carte par carte disponible pour calibrer : un modèle de prix ne peut pas être validé ; influence des prix fixée à zéro (cahier des charges §9) |
| **PS-TCGV-P6** | **Infrastructure et moteur** | **fait-vérifié** | |
| PS-TCGV-P6.1 | Moteur de simulation (graine, sans remise, modes personnalisés) | fait-vérifié | tcg-game/engine/booster-engine.mjs ; tests unitaires |
| PS-TCGV-P6.2 | Validation statistique massive | fait-vérifié | 6 800 000 boosters, 1 776 tests, Bonferroni α=1e-3, 0 écart, 0 erreur ; test de puissance (biais 10 % détecté) ; ~165 000 boosters/s |
| PS-TCGV-P6.3 | Migration Supabase tcg_game_* (brouillon) | fait-vérifié | Migration testée en CI (job migration vert, PR #45) : idempotence, RLS, anonyme refusé, atomicité, annulation — Action humaine : Autoriser l’application sur Supabase (après sauvegarde) |
| PS-TCGV-P6.4 | Organisation des ressources sur Oracle | fait-vérifié | optimized/tcg/{boosters,logos,backs} et originals/tcg/… sur Oracle, manifestes SHA-256 vérifiés (docs/tcg-game/oracle-inventory.md) |
| **PS-TCGV-P7** | **Collection virtuelle** | **fait-vérifié** | |
| PS-TCGV-P7.1 | Collection locale, idempotence, reprise, fusion, export/restauration | fait-vérifié | collection-store.mjs ; 7 tests |
| PS-TCGV-P7.2 | Synchronisation Supabase PC/mobile | fait, activation en attente | Demande de l’utilisateur du 17/12/2026 : sauvegarde en ligne avec le compte PokéSpheria (table `tcg_game_saves`, migration 0002), réinitialisation annulable ; la table doit être créée dans Supabase par l’utilisateur |
| PS-TCGV-P7.3 | Classeurs paginés et succès étendus | à-faire | Complément hors critère de validation de la phase (validée dans Dev Center le 16/12/2026), suivi au backlog |
| **PS-TCGV-P8** | **Interface** | **en-cours** | |
| PS-TCGV-P8.1 | Prototype fonctionnel et maquettes PC/mobile clair/sombre | fait-à-vérifier-CI | Interface en ligne (PR #44 à #54) ; parcours tests/tcg-game/ui-journey.mjs vert sur PC et mobile, clair et sombre — Action humaine : Validation graphique des maquettes par l’utilisateur |
| **PS-TCGV-P9** | **Validation** | **fait-vérifié** | |
| PS-TCGV-P9.1 | Tests unitaires, validation statistique, migration et parcours navigateur | fait-vérifié | Workflow TCG virtual collection (PS-TCGV) vert sur main (jobs data-and-engine, migration, browser) ; 00 - Vérification PokéSpheria vert sur chaque PR |
| **PS-TCGV-P10** | **Préparation de la livraison** | **fait-vérifié** | |
| PS-TCGV-P10.1 | Exposition privée (wrangler.jsonc + Cloudflare Access) | fait-vérifié | Livraison privée après accord explicite de l’utilisateur (PR #44) ; déploiement Cloudflare automatique après chaque fusion validée |

## Dépendances avec la refonte et risques de conflit

- PS-TCGV-DEP-1 — `wrangler.jsonc` : La commande de build liste les fichiers copiés ; il faudra y ajouter tcg-game/ — modification commune à coordonner.
- PS-TCGV-DEP-2 — `data/physical-odds.json, data/tcg-cards/*, data/tcg-sets.json` : Lecture seule. Toute régénération par l'autre IA doit être suivie d'un rebuild des définitions (CI vérifie la reproductibilité).
- PS-TCGV-DEP-3 — `tcg-browser.js (clé pokespheria.appearance)` : Lecture seule de la préférence ; palette dupliquée dans tcg-game/styles.css pour ne pas modifier le module.
- PS-TCGV-DEP-4 — `AGENTS.md` : Non modifié ; une ligne de renvoi vers docs/tcg-game/CHANTIER.md sera ajoutée à l'intégration.

- `index.html, tcg-browser.js, tcg-catalog.js, sw.js` — risque nul : non modifiés
- `wrangler.jsonc` — risque moyen : modification future d'une ligne ; à faire après accord, sur la dernière version
- `AGENTS.md` — risque élevé si ajout en fin de fichier : évité par décision
- `.github/workflows/` — risque faible : nouveau fichier uniquement, déclenché par les chemins du module

## Résultats

- Validation du moteur : 6 800 000 boosters, 1776 tests, 0 écart(s), 0 erreur(s), verdict **pass**.
- Couverture : 126 extensions jouables, 21541 cartes internationales, taux individuels {"market":0,"observed":0,"official":0,"reconstructed":0,"statistical":14917,"unknown":16033}.

## Livraisons (fusionnées dans main avec l’accord de l’utilisateur)

- PR #44 (2026-12-15) — Jeu privé de collection virtuelle des boosters du JCC physique
- PR #45 (2026-12-15) — Corriger le test de migration sur l’exécuteur GitHub
- PR #48 (2026-12-15) — Packaging des boosters, scène d’ouverture et ajout animé à la collection
- PR #50 (2026-12-16) — Boosters réalistes, ouverture au clic sur le booster et rangement animé dans la collection
- PR #53 (2026-12-16) — Vrais boosters : réglage du serveur d’images, diagnostic et proportions réelles
- PR #54 (2026-12-16) — Vrai dos des cartes et rangement animé qui suit le défilement

## Actions nécessitant une intervention humaine

- Valider graphiquement les maquettes PC/mobile clair/sombre (étape ps-tcgv-p8)
- Autoriser l’application de la migration Supabase (après sauvegarde)

## Backlog généré depuis les manques (26)

- TCGV-DATA-OBS-base (high) — Trouver des comptages d'ouvertures réels pour l'ère base : 5 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-gym (high) — Trouver des comptages d'ouvertures réels pour l'ère gym : 2 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-neo (high) — Trouver des comptages d'ouvertures réels pour l'ère neo : 4 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-lc (high) — Trouver des comptages d'ouvertures réels pour l'ère lc : 1 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-ecard (high) — Trouver des comptages d'ouvertures réels pour l'ère ecard : 3 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-ex (high) — Trouver des comptages d'ouvertures réels pour l'ère ex : 16 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-VAR-tk (medium) — Compléter les variantes de 241 cartes (tk) : variantes non renseignées par la source : déduites par règle
- TCGV-DATA-OBS-dp (high) — Trouver des comptages d'ouvertures réels pour l'ère dp : 7 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-pl (high) — Trouver des comptages d'ouvertures réels pour l'ère pl : 4 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-hgss (high) — Trouver des comptages d'ouvertures réels pour l'ère hgss : 4 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-col (high) — Trouver des comptages d'ouvertures réels pour l'ère col : 1 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-OBS-bw (high) — Trouver des comptages d'ouvertures réels pour l'ère bw : 11 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-VAR-bw (medium) — Compléter les variantes de 99 cartes (bw) : variantes non renseignées par la source : déduites par règle
- TCGV-DATA-OBS-xy (high) — Trouver des comptages d'ouvertures réels pour l'ère xy : 14 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-VAR-xy (medium) — Compléter les variantes de 1847 cartes (xy) : variantes non renseignées par la source : déduites par règle
- TCGV-DATA-OBS-sm (high) — Trouver des comptages d'ouvertures réels pour l'ère sm : 15 extensions jouables, 0 observée : taux hypothétiques
- TCGV-DATA-VAR-sm (medium) — Compléter les variantes de 2496 cartes (sm) : variantes non renseignées par la source : déduites par règle
- TCGV-BOOST-UNREACH-hgss1 (medium) — 1 carte(s) de hgss1 hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-hgss2 (medium) — 1 carte(s) de hgss2 hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-hgss3 (medium) — 1 carte(s) de hgss3 hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-col1 (medium) — 8 carte(s) de col1 hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-bw11 (medium) — 5 carte(s) de bw11 hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-xy8 (medium) — 1 carte(s) de xy8 hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-swsh4 (medium) — 1 carte(s) de swsh4 hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-sv10.5b (medium) — 2 carte(s) de sv10.5b hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)
- TCGV-BOOST-UNREACH-sv10.5w (medium) — 2 carte(s) de sv10.5w hors de tout emplacement : méthode d’obtention à documenter (produit spécial, sous-ensemble, rareté non modélisée)

## Idées reportées

- PS-TCGV-IDEA-TRADES — Échanges entre utilisateurs : reporté, facultatif, après validation utilisateur
- PS-TCGV-IDEA-GODPACK — God Packs : reporté, aucun taux documenté pour le physique ; ne pas inventer
- PS-TCGV-IDEA-JA — Boosters japonais (5 cartes SV, 10 cartes 1996…) : reporté, catalogue asiatique extrait, raretés manquantes pour 7 546 cartes, compositions à documenter
- PS-TCGV-IDEA-SHADOWLESS — Édition « sans ombre » du Set de Base : reporté, variantes présentes dans le catalogue ; distribution à documenter

## Commits de la branche

Branche `ia/tcg-virtual-collection`, livrée par la PR #44 :

- fb5efd096d7741ba0eb5bcab36b1d6a3e28ae9c2 PS-TCGV · Branche ia/ pour Dev Center et workflow proposé hors .github
- f571d41c9f8145c20fbcd8d5b06571090f96edc3 PS-TCGV · Journal du chantier mis à jour
- 177c8e28a2f0cd388d43100b1d7fe801f5d3b9a5 PS-TCGV · Révélation : images chargées immédiatement et cartes à largeur fixe
- 40f945bf71d9fb1642864f52a0a2a55b63f282c2 PS-TCGV · Journal du chantier avec la liste des commits
- 0cd5fc4969a1ca8913eed8db6dd29d1d69818ddc PS-TCGV · Workflow de tests dédié, documentation et paquet Dev Center
- dab15da9c5fd2d0db033e96a4cfdc838d67b05c0 PS-TCGV · Collection virtuelle, interface PC/mobile et migration Supabase (brouillon)
- 2153084e8a6b74e5b1396298973601f8b17194a2 PS-TCGV · Moteur de boosters piloté par les données et validation statistique
- bf41cd8283958f6dee32517f4e1725895581aa03 PS-TCGV · Collecte : catalogue TCGdex (555 extensions, 40 338 cartes) et registre Poké Life
