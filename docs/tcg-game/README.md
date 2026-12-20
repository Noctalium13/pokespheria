# Jeu de collection virtuelle TCG — PokéSpheria (chantier PS-TCGV)

Jeu privé et gratuit d'ouverture de boosters du JCC **physique** Pokémon depuis 1999, inspiré de l'expérience « collection » de TCG Pocket, **sans combat, sans deck, sans achat, sans publicité**. Module indépendant : aucun fichier existant de PokéSpheria n'est modifié par ce chantier.

## Démarrage

```bash
python3 -m http.server 8000      # depuis la racine du dépôt, puis ouvrir http://127.0.0.1:8000/tcg-game/
node --test tests/tcg-game/*.test.mjs
node scripts/tcg-game/validate-engine.mjs --packs 20000
bash tests/tcg-game/migration-test.sh            # PostgreSQL local jetable
node tests/tcg-game/ui-journey.mjs [dossier-captures]   # Playwright, PC/mobile × clair/sombre
node tests/tcg-game/pocket-journey.mjs [dossier-captures]   # parcours TCG Pocket
node tests/tcg-game/cloud-journey.mjs [dossier-captures]    # sauvegarde en ligne (faux service, aucune connexion)
node tests/tcg-game/card-zoom.mjs [dossier-captures]        # fiche agrandie, 3 cartes par rangée sur téléphone, cartes non sélectionnables
```

Le jeu **n'est pas déployé** : la commande de build de `wrangler.jsonc` ne copie pas `tcg-game/`. Une exposition, même privée derrière Cloudflare Access, demandera une modification partagée de `wrangler.jsonc` et la validation explicite de l'utilisateur.

## Sauvegarde en ligne, serveur d’images et retour à PokéSpheria (17/12/2026)

Demande de l’utilisateur : un bouton pour revenir à l’application, les images du serveur Oracle sans avoir à saisir l’adresse partout, et la progression sauvegardée en ligne comme le reste de l’application, avec une réinitialisation.

- **Retour à PokéSpheria** : bouton ⌂ (« PokéSpheria » sur grand écran) à droite du bandeau, vers la page d’accueil de l’application (`../`).
- **Compte** : le jeu utilise le compte PokéSpheria existant (Supabase, connexion dans PokéSpheria › Paramètres › Sauvegarde en ligne), avec la même session : aucune connexion propre au jeu. Sans session, la bibliothèque en ligne n’est même pas chargée et le jeu reste local. Une connexion Google demanderait de configurer Google et Supabase pour toute l’application : non faite.
- **Sauvegarde en ligne** (`tcg-game/cloud.mjs`) : table `public.tcg_game_saves` (`supabase/tcg-game/0002_tcg_game_saves.sql`, une ligne par utilisateur et par jeu, RLS propriétaire, suppression refusée), à créer une fois dans l’éditeur SQL de Supabase. Synchronisation au démarrage, 3 s après chaque changement, au retour sur l’onglet, à la reconnexion et chaque minute. Fusion sans perte par union des ouvertures (`syncMerge`), révision pour ne jamais écraser une version plus récente ; réglages et progression propres à chaque appareil. Une collection déjà synchronisée avec un autre compte n’est pas envoyée sur un nouveau compte. Tant que la table n’existe pas, Paramètres l’indique et rien ne change.
- **Réinitialisation** (Paramètres › Recommencer) : vide une collection (JCC ou Pocket, l’autre n’est pas touchée), garde les réglages, avec confirmation. Elle crée une nouvelle « génération » (`epoch`, `resetAt`) qui l’emporte sur les copies des autres appareils et du cloud : l’ancienne collection ne revient pas par fusion ; seules les ouvertures faites ailleurs après la réinitialisation sont gardées. L’ancienne sauvegarde reste sur l’appareil (`<clé>.avant-reinitialisation`) : « Annuler la réinitialisation » la rétablit, avec ce qui a été ouvert depuis.
- **Serveur d’images** : l’adresse est gardée dans le compte (métadonnées `pokespheria_image_server`), jamais dans le dépôt. Un appareil connecté sans adresse prend celle du compte ; un appareil qui en a une la donne au compte s’il n’en a pas ; « Enregistrer » dans Paramètres met le compte à jour. Le réglage reste commun avec le reste de PokéSpheria sur chaque appareil (`pokespheria.regionalServer.v1`).

## Fiche de carte agrandie et collection sur téléphone (17/12/2026)

À la demande de l’utilisateur : dans la fiche d’une carte, toucher la carte (ou le bouton ⤢) l’affiche en grand, entière à l’écran ; un toucher ou Échap revient à la fiche. Sur téléphone, la carte de la fiche est réduite (220 px, centrée) pour laisser voir les informations, et la collection affiche 3 cartes par rangée (2 auparavant), aussi dans le résumé d’ouverture.

Même jour, sur téléphone et ordinateur : les cartes et boosters ne se sélectionnent plus (glisser la souris ne les surligne plus en bleu, pas de voile bleu au toucher, pas de glisser d’image). À l’ouverture, une carte se retourne en deux temps (le dos pivote jusqu’à la tranche, puis la face arrive) : la face n’apparaît plus à l’envers et translucide ; la carte qui part se ranger ne rejoue plus son animation d’apparition (elle devenait transparente en vol).

## Scène de 10 boosters sur téléphone (17/12/2026)

Signalé par l’utilisateur (Galaxy S25 Ultra, Pocket, Puissance Génétique) : dans la scène d’ouverture de 10 boosters, avant la déchirure, le booster de tête était parfois invisible ou incomplet ; jamais avec un seul booster. Cause mesurée dans Chromium à la densité d’un S25 Ultra (3,5) : chaque booster gardait un rendu 3D permanent (`preserve-3d` et rotation nulle), soit une couche graphique par morceau ; avec la pile de 10, la scène montait à 162 couches et environ 400 Mo, au-delà de ce que Chrome sur Android garde dessiné. Les morceaux d’un booster n’ont aucune profondeur propre : le booster est désormais plat et ne s’incline que pendant le geste. Même image au pixel près hors anticrénelage, et la scène tombe à 14 couches et environ 115 Mo. `pocket-journey.mjs` vérifie que la scène de 10 boosters reste sous 40 couches et 220 Mo.

## Nombre de boosters et « Ouvrir encore » (19/12/2026)

Demande de l’utilisateur : le choix du nombre de boosters (1, 10, 36) est en haut de la page du booster, avant l’édition et les boosters. Après une ouverture, « Ouvrir encore » est en haut du résumé. Quand de nouvelles cartes partent se ranger dans la collection, il est aussi en haut de la collection et y reste visible pendant le défilement. Il relance directement l’ouverture du même booster (même extension, même édition, même visuel ou booster Pocket, même nombre) : la page du booster s’affiche seulement le temps de lancer la scène. En mode progression, sans booster gratuit, la page du booster reste affichée avec ces réglages. Tests : `lots-jcc.mjs` (JCC) et `pocket-journey.mjs` (Pocket).

## Bouton « Passer » de la révélation (19/12/2026)

Demande de l’utilisateur : la scène d’ouverture n’a plus de bouton « Passer ». Il faut toucher ou cliquer le booster pour le déchirer. Le bouton de la révélation (« Passer » pour un lot, « Tout révéler » pour un booster) n’apparaît qu’après une ouverture du même nombre de boosters sans aucune nouvelle carte. Dès qu’une ouverture, de n’importe quel nombre, donne au moins une nouvelle carte, il disparaît pour toutes les ouvertures suivantes, jusqu’à une nouvelle ouverture sans nouvelle carte de ce nombre.

Exemple : un booster sans nouvelle carte fait apparaître le bouton à la prochaine ouverture d’un booster, mais pas à celle de 10 boosters. Le mémo est gardé sur l’appareil, séparément pour le JCC et Pocket (`pokespheria.tcgGame.revealSkip.v1`), et ne fait pas partie de la sauvegarde de la collection.

Fichiers et tests : la règle est dans `tcg-game/reveal-skip.mjs`, testée par `tests/tcg-game/reveal-skip.test.mjs` avec les exemples de l’utilisateur. Les parcours navigateur vérifient l’absence de « Passer » sur la scène et le bouton de révélation selon l’ouverture précédente.

## « Retour » sur la scène d’ouverture (19/12/2026)

Demande de l’utilisateur : la scène d’ouverture a un bouton « ← Retour », en haut à gauche. Il ramène au choix du booster et du nombre de boosters et **annule l’ouverture**. Au clavier, Échap fait de même avant la déchirure, et mène à la révélation après.

Pour que l’annulation soit propre, le tirage est fait avant la scène mais **enregistré seulement au moment de la déchirure** : collection, statistiques, booster gratuit du mode progression et mémo du bouton « Passer ». Avant la déchirure, rien n’est enregistré, donc rien n’est perdu si la page se ferme : aucune carte n’a encore été montrée. Le point de reprise (`inProgress`) protège toujours l’enregistrement lui-même.

Les indices du contenu n’apparaissent qu’après la déchirure, pour qu’on ne puisse pas revenir en arrière jusqu’à tomber sur un bon booster et fausser les statistiques de tirage :

- la lumière colorée par la meilleure rareté ;
- la vibration pour une carte ultra ou secrète (désormais le booster ouvert qui vibre) ;
- le message « Booster rare ».

Sans animation (« Passer les animations » ou animations réduites du système), l’ouverture est enregistrée tout de suite, comme avant. Tests : `ui-journey.mjs`, `pocket-journey.mjs`, `booster-club.mjs`.

## Badge « NOUVEAU » d’une carte tirée en double (20/12/2026)

Signalé par l’utilisateur : quand une carte jamais obtenue sortait deux fois dans le même booster, les deux exemplaires portaient le badge « NOUVEAU ».

- La sauvegarde était juste : `applyOpening` compte un exemplaire comme nouveau et l’autre comme doublon.
- Seul l’affichage était faux : la révélation et le résumé marquaient chaque exemplaire de la carte, ce qui faussait aussi le compteur de doublons du résumé.
- Désormais, seul le premier exemplaire porte le badge (`tcg-game/new-flags.mjs`).

Tests :
- `tests/tcg-game/new-flags.test.mjs` ;
- `tests/tcg-game/new-duplicates.mjs`, lancé par `ui-journey.mjs`. Il ouvre un booster dont les 11 cartes sont la même carte nouvelle et attend 1 badge, « 1 nouvelle carte » et « 10 doublons ».

## Carte obtenue puis grisée après un lot de 10 boosters (20/12/2026)

Signalé par l’utilisateur : après une ouverture de 10 boosters Pocket avec « Passer », une nouvelle carte portait le badge « NOUVEAU » mais pas « ×1 ». Elle restait ensuite grisée dans la collection.

- Cause : la synchronisation en ligne calcule ce qu’elle envoie avant d’attendre le serveur. Un lot enregistré pendant cette attente était effacé quand la réponse arrivait, car `syncNow` remplaçait la sauvegarde par la version d’avant le lot.
- Pourquoi ce cas : avec « Passer » puis « Ouvrir encore », le lot suivant est enregistré environ 3 s après le précédent, au moment où l’envoi prévu après chaque changement part.
- Correction : `adoptSynced` (`tcg-game/engine/collection-store.mjs`) fusionne la réponse avec la sauvegarde actuelle de l’appareil. Il garde en attente les ouvertures pas encore envoyées et relance un envoi.
- Une carte déjà perdue ainsi ne peut pas être rendue automatiquement : l’ouverture n’existe plus ni sur l’appareil ni en ligne.

Tests :
- `tests/tcg-game/sync-race.test.mjs` ;
- scénario 5 de `tests/tcg-game/cloud-journey.mjs`. Avec un faux serveur, il retient l’envoi, ouvre un second booster pendant l’attente, puis vérifie que les deux restent sur l’appareil et partent en ligne.

## Cartes JCC sans image TCGdex (18/12/2026)

TCGdex n’a pas d’image pour 212 cartes de Booster Club (Légendes Brillantes, Majesté des Dragons, holos H d’Aquapolis et de Skyridge, Arceus AR de Vainqueurs Suprêmes, Dedenne GX 195a). Le module Cartes en affichait déjà 202, et Arceus AR1–AR9 sont listées par TCGdex sous Arceus (pl4) : `node scripts/tcg-game/build-card-image-fallbacks.mjs` écrit `data/tcg-game/boosters/card-image-fallbacks.json` à partir des images du module Cartes, sans recopier ses règles. Une image `images.pokemontcg.io` se charge depuis la copie privée (`/images/tcg/pokemontcg-cdn/…`, comme dans Cartes) puis, en cas d’échec, depuis son adresse publique. Les images en anglais ou d’une autre carte à la même illustration sont marquées `language: "en"` ou `sameArt`. Les cartes sans image ailleurs restent dans `unresolved` : aucune image n’est inventée. Test : `tests/tcg-game/card-image-fallbacks.test.mjs`.

Arceus AR1–AR9 dans les boosters Vainqueurs Suprêmes (pl3) ne sont pas une erreur : l’extension Arceus n’est pas sortie en France et ces 9 cartes y ont été distribuées avec Vainqueurs Suprêmes, en gardant le symbole d’Arceus (Poképédia, page de l’extension). Ne pas les retirer des tirages.

Scans choisis à la main (19/12/2026) : `data/tcg-game/boosters/card-image-private.json` liste les cartes dont seule une copie privée existe (aujourd’hui Dedenne GX 195a, carte française du Nécessaire du Dresseur 2020, scan Poképédia). Le script les reprend avec `priv` et sans adresse : Booster Club les charge uniquement depuis le serveur d’images ; sans lui, la fiche de la carte s’affiche.

## TCG Pocket

Collection virtuelle Pocket indépendante, aux adresses `#/pocket/…` (bascule JCC / Pocket dans le bandeau), avec sa propre sauvegarde : voir [pocket.md](pocket.md). TCG Live n’est pas proposé (décision de l’utilisateur du 17/12/2026 : mêmes cartes que le JCC physique).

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
| Effets | `tcg-game/fx.mjs` | Booster réaliste (film froissé, soudures crantées, reflet qui suit le pointeur) ou visuel officiel du serveur privé ; rayon de boosters ; choix et ouverture par clic ou toucher sur le booster (Entrée/Espace au clavier), sans bouton ; scène d’ouverture (déchirure, éclats, lumière colorée par la meilleure rareté, bouton « Retour » avant la déchirure, sans bouton « Passer ») ; révélation carte par carte (pile face cachée, retournement, annonce des cartes d’exception) ; distribution des cartes au résumé, envol vers le classeur, puis rangement animé des nouvelles cartes à leur emplacement dans la collection ; transitions entre pages. Le tirage est préparé avant la scène et enregistré à la déchirure ; « Passer les animations » et la réduction des animations du système affichent directement l’état final. |
| Habillage des boosters | `scripts/tcg-game/build-pack-art.mjs` → `data/tcg-game/boosters/pack-art.json` | Pokémon mis en avant sur le booster reconstitué (références TCGdex). Reproductible (test unitaire). |
| Visuels officiels | `scripts/tcg-game/build-pokepedia-visuals.mjs` → `data/tcg-game/boosters/pokepedia-visuals.json` ; `scripts/tcg-game/fetch-private-visuals.py` | Métadonnées seulement (titre, adresse d’origine, taille, SHA-1) : 519 visuels de boosters pour les 126 extensions, logos de 6 ères et de 2 extensions, dos des cartes du JCC (`cardBack`, servi à `/images/tcg/backs/jcc.webp` et affiché à la révélation ; dos reconstitué sans serveur). Copie privée hors du dépôt, servie par le serveur d’images Tailscale ; voir « Copie privée des visuels ». |
| Visuels TCG Pocket | `scripts/tcg-game/build-pocket-visuals.mjs` → `data/tcg-game/pocket/pokepedia-visuals.json` ; `fetch-private-visuals.py --pocket` | Métadonnées seulement : 57 boosters, 23 logos français et dos Pocket (Poképédia), copie privée servie à `/images/tcg/pocket-boosters/…`, `/images/tcg/pocket-logos/…` et `/images/tcg/backs/pocket.webp` ; voir [pocket.md](pocket.md). |
| Base | `supabase/tcg-game/0001_tcg_game_init.sql` (+ `.down.sql`) | **Brouillon non appliqué** : tables `tcg_game_*`, RLS propriétaire, fonction transactionnelle idempotente. |
| Sauvegarde en ligne | `supabase/tcg-game/0002_tcg_game_saves.sql` (+ `.down.sql`), `tcg-game/cloud.mjs` | Table `tcg_game_saves` (sauvegarde JSON par jeu, révision, RLS) ; à créer une fois dans Supabase. Testée par `migration-test.sh` et `cloud-journey.mjs`. |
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
| Boosters reconstitués | Création PokéSpheria (CSS) | Film, soudures et texture originaux ; logo de l’extension et illustration d’une carte de l’extension affichés comme ailleurs dans le jeu |
| Visuels officiels des boosters et logos manquants (Poképédia, vérifié le 2026-12-16) | Copie privée uniquement, sur demande de l’utilisateur (16/12/2026), selon la politique d’usage personnel privé du 02/12/2026 | Images © Pokémon / Nintendo / Creatures / GAME FREAK ; les pages de fichier Poképédia n’indiquent aucune licence (la licence CC BY-NC-SA du wiki ne couvre pas ces images) ; robots.txt n’interdit ni l’API ni /images/. Aucune image dans Git, en artefact CI ou en cache partagé ; le jeu ne les charge jamais depuis Poképédia. Extraction : 531 fichiers d’une catégorie, téléchargés une fois, une requête par seconde environ |
| Visuels TCG Pocket (Poképédia, vérifié le 2026-12-17) | Copie privée uniquement, sur demande de l’utilisateur (17/12/2026), même politique | Mêmes conditions : images © Pokémon / Nintendo / Creatures / GAME FREAK / DeNA, aucune licence indiquée par fichier ; 81 fichiers téléchargés une fois ; aucune image dans Git, en artefact CI ou en cache partagé |
| Vociferix/ptcgp-data (révision eb6ce58) | TCG Pocket : cartes, raretés, taux par booster (taux affichés dans le jeu, retranscrits par la communauté) | MIT |
| Illustrations et logos (assets.tcgdex.net) | Affichage ; TCG Pocket : copie privée sur le serveur d’images (Oracle), prioritaire quand il est réglé et répond |
| pokemon-tcg-pocket-database 2.14.0 (flibustier) | TCG Pocket : lien entre les cartes sans image TCGdex et leur image ; images affichées uniquement depuis la copie privée du serveur d’images | MIT pour le code et les données (métadonnées seules dans le dépôt) ; images issues de l’application, usage privé sur décision de l’utilisateur (17/12/2026), aucune diffusion publique | Même mécanisme que le module Cartes existant ; droits des illustrations non établis pour une diffusion publique (cf. docs/image-sources.md) ; aucune image dans Git |

Pokémon et les noms associés sont des marques de leurs détenteurs. Le caractère privé et gratuit du projet n'est pas considéré comme une autorisation.

## Copie privée des visuels

1. `NODE_USE_ENV_PROXY=1 node scripts/tcg-game/build-pokepedia-visuals.mjs` met à jour les métadonnées (réseau requis).
2. `python3 scripts/tcg-game/fetch-private-visuals.py <dossier hors du dépôt>` télécharge les originaux, vérifie leur SHA-1, produit les dérivés WebP (600 px pour les boosters, 480 px pour les logos) et `manifest.json` (SHA-256 des originaux et des dérivés). Reprise possible.
3. Copier `originals/tcg/…` et `optimized/tcg/…` sur le serveur privé, à côté de `pokemontcg-cdn` : `optimized/tcg/boosters/<extension>/<n>.webp` est servi à `/images/tcg/boosters/<extension>/<n>.webp`, `optimized/tcg/logos/<clé>.webp` à `/images/tcg/logos/<clé>.webp`.
4. Régler l’adresse HTTPS Tailscale du serveur dans **Paramètres › Vrais boosters** du jeu (ou « Serveur d’images » du module Cartes : le réglage est commun, `pokespheria.regionalServer.v1`, propre à chaque appareil). Le bouton « Tester » affiche l’état : connecté, aucun serveur réglé, ou injoignable (Tailscale déconnecté, serveur arrêté).
5. Sans ce serveur, le jeu affiche les boosters reconstitués et les ères sans logo, avec, sous le booster, la raison et un lien vers les Paramètres. Le test de disponibilité attend 8 s (première connexion Tailscale d’un téléphone) et un échec n’est pas retenu : nouvel essai à la visite suivante. Quand les vrais boosters sont disponibles, ils remplacent les reconstitutions et gardent leurs proportions (sachet ou blister).

Rangement animé : les cartes en vol sont placées en coordonnées de page (elles suivent la page si elle défile) et la page ne défile vers l’emplacement suivant qu’une fois les cartes en vol arrivées et le défilement terminé.

Copie du 16/12/2026 : faite sur Oracle par l’agent Dev Center (531 WebP optimisés et 531 originaux, manifestes `manifests/tcg/pokepedia-*`, vérification SHA-256 sans écart). Le serveur sert `https://<serveur>/images/tcg/boosters/base1/1.webp` (vérifié depuis Oracle, empreinte identique).
