# Collection virtuelle TCG Pocket (chantier PS-TCGV, étape `ps-tcgv-pocket`)

Demande de l’utilisateur du 17/12/2026 : ajouter une collection virtuelle pour les deux autres jeux de cartes. TCG Live est abandonné sur décision de l’utilisateur le même jour : ses cartes sont celles du JCC physique et aucun taux Live n’est publié. Seul TCG Pocket est ajouté.

## Ce qui est livré

- Adresses `#/pocket/…` dans le même module `tcg-game/`, et bascule **JCC / Pocket** dans le bandeau. Les pages du JCC physique et leurs adresses ne changent pas.
- Séries A, B, C et promos, 26 extensions (A1 à C1, P-A, P-B, P-C), 58 boosters (Dracaufeu, Mewtwo, Pikachu, Dialga, volumes de promos…), 4 547 cartes dont 4 450 tirables.
- Tirage en deux temps : variante du booster (normal, +1 à 6 cartes, rare, rare à thème) selon sa fréquence, puis chaque emplacement selon les taux par carte. Graine reproductible, reprise après coupure et idempotence comme pour le JCC.
- Mêmes animations : rayon de boosters, ouverture au toucher, révélation, résumé, rangement animé dans la collection. Un booster rare est annoncé.
- Statistiques Pocket : fréquence des variantes et nombre moyen de cartes par rareté, théorie contre ouvertures, intervalle de Wilson.
- Succès Pocket : première carte étoilée, première Couronne, booster +1, booster rare…
- Sauvegarde **séparée** sous la clé `pokespheria.tcgGame.pocket.v1`, avec un champ `game: "pocket"`. Chaque collection refuse à l’import le fichier de l’autre. Le thème et le réglage des animations sont communs aux deux jeux ; le mode de jeu est propre à chaque collection.

## Sources et fiabilité

| Source | Usage | Licence |
|---|---|---|
| [Vociferix/ptcgp-data](https://github.com/Vociferix/ptcgp-data) révision `eb6ce58efd9495c534fc6727a121ac23689f90be` | Extensions, versions de cartes (rareté, finition, illustrateur), taux par booster | MIT |
| TCGdex, API `/v2/{fr,en}/sets/{id}` et `data/tcg-cards` du dépôt | Noms français, images des cartes | MIT (données) ; illustrations © The Pokémon Company, affichées comme dans le module Cartes, non copiées |

Les taux sont **ceux affichés dans le jeu, retranscrits par la communauté** (RaenonX, repris par ptcgp-data). Ils ne sont jamais présentés comme officiels : niveau de fiabilité `community`, affiché « Taux communautaires » avec une infobulle explicative. Ils ne sont transposés ni au JCC physique ni à TCG Live.

Contrôle croisé : pour les 58 boosters, la probabilité d’obtenir au moins une fois chacune des 4 757 couples carte/booster calculée par le moteur est égale, à 10⁻⁹ près, à celle de `data/pocket-odds.json` (calcul Python indépendant du module Cartes, `scripts/build-pocket-odds.py`).

## Limites connues

- **Noms** : français pour 2 453 cartes (extensions couvertes par TCGdex) ; nom anglais de ptcgp-data pour A4b, B2b à B4b, C1, P-B, P-C et les promos P-A absentes de TCGdex. Aucun nom n’est inventé.
- **Images** : 2 321 cartes ont une image TCGdex, française pour A1 à A3a, A4 et P-A, anglaise pour A3b, A4a et B1 à B2. B2a, A4b, B2b à C1, P-B, P-C, 44 promos P-A et une carte de B1a n’en ont pas : image flibustier du serveur privé (ci-dessous), sinon fiche (nom, numéro, rareté).
- **Copie privée des images (17/12/2026)** : quand le serveur d’images privé est réglé sur l’appareil (Paramètres › Images des cartes, réglage commun avec le JCC et PokéSpheria) et qu’il sert l’image de test A1 n° 001, chaque image TCGdex est chargée depuis `https://<serveur>/images/tcg/tcgdex/<langue>/tcgp/<extension>/<numéro>/high.webp` (même chemin que sur TCGdex, comme les images du module Cartes). Une image absente du serveur est chargée depuis TCGdex, puis la carte s’affiche en fiche. Sur Oracle : `optimized/tcg/tcgdex/{fr,en}/tcgp/`, 1 201 images françaises (A1 à A3a et P-A) et 2 319 anglaises (A1 à B2 et P-A), extraites de `originals/tcg-pocket/tcgdex/` (archives `downloads/tcg-pocket-tcgdex-{fr,en}.zip`) ; manifestes `manifests/tcg/pocket-tcgdex-{fr,en}.sha256` vérifiés sur la copie et sur les originaux (3 520/3 520), décodage complet 3 520/3 520, service contrôlé depuis Oracle (empreinte identique). Les 241 images françaises de A4, absentes de la copie initiale, ont été téléchargées depuis TCGdex par l’agent d’Oracle le 17/12/2026 (demande de l’utilisateur ; une image par seconde) dans `originals/tcg-pocket/tcgdex/fr/A4/` et publiées dans `optimized/tcg/tcgdex/fr/tcgp/A4/` (archive `downloads/tcg-pocket-tcgdex-fr-A4.zip`, manifeste `manifests/tcg/pocket-tcgdex-fr-A4.sha256` vérifié, décodage complet) : toutes les images TCGdex du catalogue Pocket ont désormais une copie privée.
- **Images flibustier, usage privé (décision de l’utilisateur du 17/12/2026)** : les 2 226 cartes sans image TCGdex (A4b, B2a à C1, P-B, P-C, 44 promos P-A et une carte de B1a) sont reliées (`_priv` du catalogue) à l’image `images/cards-by-set/<extension>/<numéro>.webp` de pokemon-tcg-pocket-database 2.14.0 (flibustier ; promos `PROMO-A`, `PROMO-B`, `PROMO-C`). Lien retenu seulement si extension, numéro et nom anglais concordent (au suffixe « ex » et à l’apostrophe près) : 2 226/2 226. Ces images, issues de l’application et extraites par des tiers, ne sont affichées que depuis le serveur privé (`https://<serveur>/images/tcg/pocket/<extension>/<numéro>.webp`) : jamais depuis un site tiers, jamais dans le dépôt. Sans serveur, ces cartes restent en fiche. Elles illustrent aussi les 30 boosters reconstitués qui n’avaient pas d’illustration. Sur Oracle : `optimized/tcg/pocket/<extension>/` (14 extensions, 2 401 fichiers), extraites de `originals/tcg-pocket/flibustier/2.14.0/images/cards-by-set/` (archives `downloads/tcg-pocket-flibustier/<extension>.zip`), manifeste `manifests/tcg/pocket-flibustier.sha256`.
- **Logos des extensions (17/12/2026)** : les logos TCGdex de B1 et B2 (`logo.png` et `logo.webp`, demande de l’utilisateur) sont copiés sur Oracle dans `originals/tcg-pocket/tcgdex/en/<extension>/` et servis à l’identique depuis `optimized/tcg/tcgdex/en/tcgp/<extension>/logo.webp` (manifeste `manifests/tcg/pocket-tcgdex-en-logos.sha256`). Le même jour, à la demande de l’utilisateur (« copie aussi les autres logos Pocket sur Oracle »), les logos des 9 autres extensions qui en ont un chez TCGdex (A1, A1a, A2, A2a, A2b, A3, A4, A4a, P-A) ont été copiés de la même façon (manifeste `manifests/tcg/pocket-tcgdex-en-logos-A.sha256`) ; TCGdex n’en fournit pas pour A3a, A3b, B1a et B2a. Quand le serveur répond, Pocket affiche ces logos sur les boosters de ces 11 extensions. Sans serveur, Pocket affiche le logo TCGdex ; pour les extensions sans logo, le nom s’affiche. L’adresse de logo construite par le jeu (`…/logo/low.webp`) n’existait pas chez TCGdex, qui sert `…/logo.webp` : aucun logo TCGdex ne s’affichait, dans Pocket comme dans le JCC. Corrigé le 17/12/2026 à la demande de l’utilisateur (« oui, corrige l’adresse des logos sur JCC et Pocket ») : `tcgdexLogo()` dans `fx.mjs` ; repli sur `…/logo.png` pour les deux extensions sans WebP (basep, me05), puis sur le nom.
- **Vrais boosters, logos français et dos Pocket (Poképédia, copie privée, 17/12/2026)** : à la demande de l’utilisateur (boosters incorrects, dos incorrect, logos en anglais), `scripts/tcg-game/build-pocket-visuals.mjs` produit `data/tcg-game/pocket/pokepedia-visuals.json` (métadonnées seulement : fichier Poképédia, adresse d’origine, taille, SHA-1). 57 des 58 boosters ont un visuel français (« Booster Promo-C, vol. 1 » n’en a pas : il reste reconstitué), 23 logos français (« Logo <extension> JCCP »), et le dos « Verso d’une carte JCCP ». `python3 scripts/tcg-game/fetch-private-visuals.py --pocket <dossier hors du dépôt>` télécharge et vérifie les originaux et produit les dérivés WebP, copiés sur Oracle : `optimized/tcg/pocket-boosters/<extension>/<booster>.webp` (600 px), `optimized/tcg/pocket-logos/<extension>.webp` (480 px), `optimized/tcg/backs/pocket.webp` ; originaux dans `originals/tcg/pocket-boosters|pocket-logos|backs/` ; manifestes `manifests/tcg/pokepedia-pocket-optimized.sha256` et `pokepedia-pocket-originals.sha256`. Le jeu ne charge jamais ces images depuis Poképédia. Quand le serveur répond, le rayon et la page d’extension affichent le vrai booster (qui porte déjà le nom français) ; sinon, le booster reconstitué avec le logo français, puis le logo TCGdex, puis le nom. Le dos Pocket remplace le dos du JCC à la révélation des cartes Pocket.
- **Choix du booster** : quand une extension a plusieurs boosters (Puissance Génétique : Mewtwo, Dracaufeu, Pikachu…), ils sont affichés côte à côte, chacun avec son nom ; un toucher ouvre celui choisi. Au-delà de trois (volumes de promos), ils sont disposés en grille.
- **Ouverture de plusieurs boosters** : comme dans l’application officielle, tous les boosters s’ouvrent ensemble, puis les cartes sont retournées une à une, booster par booster, avec le numéro du booster en haut à droite (« 3/10 ») ; le bouton discret « Passer » mène directement au résumé. Les cartes sont ensuite rangées dans la collection à la même vitesse que pour un seul booster. Le JCC physique garde son comportement.
- **Cartes hors booster** : 97 cartes de promos (missions, boutique, Pioche Miracle…) restent visibles dans la collection mais ne peuvent pas être tirées.

## Reproduction

```bash
GIT_LFS_SKIP_SMUDGE=1 git clone https://github.com/Vociferix/ptcgp-data /chemin/ptcgp-data
git -C /chemin/ptcgp-data checkout eb6ce58efd9495c534fc6727a121ac23689f90be
npm pack pokemon-tcg-pocket-database@2.14.0 && tar -xzf pokemon-tcg-pocket-database-2.14.0.tgz -C /chemin/flibustier   # métadonnées seules
node scripts/tcg-game/build-pocket-boosters.mjs /chemin/ptcgp-data /chemin/cache-tcgdex /chemin/flibustier/package
node --test tests/tcg-game/*.test.mjs
node tests/tcg-game/pocket-journey.mjs [dossier-captures]   # Playwright, PC/mobile × clair/sombre
```

Le script refuse une autre révision de ptcgp-data : pour en changer, contrôler les extensions, les variantes et la correspondance avec le catalogue, puis mettre à jour `REVISION` et les tests. Les réponses de l’API TCGdex sont mises en cache dans le dossier indiqué (hors dépôt). Le rapport `data/tcg-game/pocket/build-report.json` résume la couverture.

## Moteur

`booster-engine.mjs` passe en 1.1.0 : une édition peut porter des `variants` (chacune avec ses emplacements et son poids). Sans variantes, aucun tirage supplémentaire n’a lieu : la suite aléatoire et les taux du JCC physique sont strictement identiques à la version 1.0.0. Un test le vérifie par une empreinte SHA-256 de 3 516 tirages et taux. La version du modèle de taux physique reste `uniform-within-outcome/1.0.0`.
