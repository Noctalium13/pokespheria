# Jeu de collection virtuelle TCG — PokéSpheria (chantier PS-TCGV)

Jeu privé et gratuit d'ouverture de boosters du JCC **physique** Pokémon depuis 1999, inspiré de l'expérience « collection » de TCG Pocket, **sans combat, sans deck, sans achat, sans publicité**. Module indépendant : aucun fichier existant de PokéSpheria n'est modifié par ce chantier.

## Démarrage

```bash
python3 -m http.server 8000      # depuis la racine du dépôt, puis ouvrir http://127.0.0.1:8000/tcg-game/
node --test tests/tcg-game/*.test.mjs
node scripts/tcg-game/validate-engine.mjs --packs 20000
bash tests/tcg-game/migration-test.sh            # PostgreSQL local jetable
node tests/tcg-game/ui-journey.mjs [dossier-captures]   # Playwright, PC/mobile × clair/sombre
```

Le jeu **n'est pas déployé** : la commande de build de `wrangler.jsonc` ne copie pas `tcg-game/`. Une exposition, même privée derrière Cloudflare Access, demandera une modification partagée de `wrangler.jsonc` et la validation explicite de l'utilisateur.

## Architecture (données / moteur / collection / interface séparés)

| Couche | Fichiers | Rôle |
|---|---|---|
| Collecte | `scripts/tcg-game/extract-tcgdex-catalog.mjs`, `fetch-poke-life.mjs` | Catalogue TCGdex (MIT) depuis un clone Git ; registre Poké Life (CC BY 4.0) avec requêtes conditionnelles. Idempotents, SHA-256, journaux JSON. |
| Données brutes | `data/tcg-game/raw/`, `data/tcg-game/research/` | Conservées telles quelles, séparées des résultats. |
| Catalogue | `data/tcg-game/catalog/` | 555 extensions (209 intl, 346 Asie), 40 338 cartes : raretés, variantes, illustrateurs, boosters. Chargé à la demande, par extension. |
| Compositions | `data/tcg-game/boosters/era-profiles.json` | Profils par ère (emplacements, issues, fiabilité, notes). Aucune probabilité dans le code. |
| Définitions | `scripts/tcg-game/build-booster-definitions.mjs` → `data/tcg-game/boosters/sets/*.json` | Par extension et édition : issues pondérées + lots de couples `carte|variante` compatibles. |
| Taux | `scripts/tcg-game/build-rates-and-coverage.mjs` → `data/tcg-game/rates/*.json` | Taux individuels : moyenne/booster, P(≥1), boosters moyens, catégorie, base. |
| Moteur | `tcg-game/engine/booster-engine.mjs` | Tirage (sfc32 + graine), sans remise par emplacement, modes personnalisés non destructifs, taux théoriques. |
| Collection | `tcg-game/engine/collection-store.mjs` | Ouvertures idempotentes (`opId`), reprise après coupure, fusion PC/mobile, export/restauration SHA-256. |
| Interface | `tcg-game/index.html`, `app.mjs`, `styles.css` | Accueil, ères, extensions, booster, révélation, résumé, collection, classeurs, statistiques, succès, paramètres. |
| Effets | `tcg-game/fx.mjs` | Packaging des boosters, scène d’ouverture (glisser, toucher, Entrée ou bouton ; « Passer »), envol des nouvelles cartes vers la collection. Le tirage est sauvegardé avant la scène ; « Passer les animations » et la réduction des animations du système affichent directement l’état final. |
| Base | `supabase/tcg-game/0001_tcg_game_init.sql` (+ `.down.sql`) | **Brouillon non appliqué** : tables `tcg_game_*`, RLS propriétaire, fonction transactionnelle idempotente. |
| Production | `wrangler.jsonc` copie `tcg-game/` dans `dist/` | Jeu servi à `/tcg-game/` (non lié depuis le site, `noindex`), mis en production avec l’accord de l’utilisateur du 2026-12-15. |
| CI | `docs/tcg-game/workflow/tcg-game.yml` (à copier dans `.github/workflows/` : le jeton Dev Center n’a pas le droit « workflows ») | Tests, reproductibilité, validation statistique, migration, navigateur. Aucun déploiement. |

## Niveaux de fiabilité

`official` (fabricant), `reconstructed` (mécanisme documenté), `observed` (comptages réels), `statistical` (calcul documenté), `market` (prix — non utilisé), `hypothesis` (hypothèse de simulation explicite), `unknown`.
Un **taux individuel** n'est jamais « officiel » : les sources publiques donnent des taux par rareté/emplacement ; la répartition entre cartes d'une même issue est supposée uniforme (`statistical`) ou, si l'issue est une hypothèse, le taux de la carte est `unknown` et seule une valeur de simulation hypothétique existe. Les ouvertures portent leur base (`authentic`, `hypothetical`, `custom`) pour séparer les statistiques.

## Décisions techniques (réversibles, documentées)

1. **Module autonome `tcg-game/`** plutôt qu'intégration dans `index.html`/`tcg-browser.js` : zéro conflit avec la refonte en cours.
2. **Catalogue extrait du dépôt Git TCGdex** (une opération, 24 266 + fichiers asiatiques) plutôt que ~40 000 requêtes API.
3. **Réutilisation de `data/physical-odds.json`** (groupes Poké Life déjà rapprochés par numéro) et de son tableau de correspondance d'identifiants (`data/tcg-game/boosters/poke-life-set-map.json`).
4. **Composition française = anglaise** (hypothèse signalée) : aucune différence documentée trouvée.
5. **Emplacements indépendants** dans les taux théoriques ; sans remise à l'intérieur d'un emplacement de communes/peu communes.
6. **Prix non utilisés** : aucune donnée de comptage carte par carte n'est disponible pour calibrer un modèle de marché ; conformément au cahier des charges, l'influence des prix est nulle tant qu'elle n'améliore pas une validation hors échantillon (voir backlog TCGV-P5-MARKET).
7. **Journal du chantier dans `docs/tcg-game/CHANTIER.md`** et non dans `AGENTS.md` (fichier partagé avec l'autre IA, ajouts en fin de fichier très conflictuels). Une ligne de renvoi sera ajoutée à `AGENTS.md` lors de l'intégration.
8. **Catalogue en fichiers statiques**, pas en base : pas de duplication du catalogue dans Supabase.
9. **Visuel de booster original** (dégradé + Poké Ball stylisée + logo d'extension déjà utilisé par PokéSpheria) : aucun visuel officiel de booster copié.

## Droits et sources

| Source | Usage | Licence / conditions vérifiées le 2026-12-15 |
|---|---|---|
| TCGdex cards-database (révision dans `catalog/manifest.json`) | Catalogue, raretés, variantes | MIT (fichier LICENSE du dépôt) |
| Poké Life — pull-rate evidence registry | Taux par groupe de rareté, comptages, IC95 | CC BY 4.0 (page /data/) ; robots.txt : `Allow: /`, `Disallow: /api/` |
| Recherche de composition (`data/tcg-game/research/`) | Profils d'ère | Synthèse de sources citées ; plusieurs pages bloquées par le réseau de la session, faits marqués `[search-snippet only]` à vérifier |
| Packaging des boosters | Création originale (CSS) | Aucun visuel officiel de booster reproduit : film coloré par ère, logo de l’extension et illustration d’une carte de l’extension affichés comme ailleurs dans le jeu |
| Illustrations et logos (assets.tcgdex.net) | Affichage uniquement, non copiés | Même mécanisme que le module Cartes existant ; droits des illustrations non établis pour une diffusion publique (cf. docs/image-sources.md) |

Pokémon et les noms associés sont des marques de leurs détenteurs. Le caractère privé et gratuit du projet n'est pas considéré comme une autorisation.
