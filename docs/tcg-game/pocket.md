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
- **Images** : 2 321 cartes ont une image TCGdex, française pour A1 à A3a, A4 et P-A, anglaise pour A3b, A4a et B1 à B2. B2a, A4b, B2b à C1, P-B, P-C et une carte de B1a n’en ont pas : la carte s’affiche alors sous forme de fiche (nom, numéro, rareté).
- **Copie privée des images (17/12/2026)** : quand le serveur d’images privé est réglé sur l’appareil (Paramètres › Images des cartes, réglage commun avec le JCC et PokéSpheria) et qu’il sert l’image de test A1 n° 001, chaque image TCGdex est chargée depuis `https://<serveur>/images/tcg/tcgdex/<langue>/tcgp/<extension>/<numéro>/high.webp` (même chemin que sur TCGdex, comme les images du module Cartes). Une image absente du serveur est chargée depuis TCGdex, puis la carte s’affiche en fiche. Sur Oracle : `optimized/tcg/tcgdex/{fr,en}/tcgp/`, 1 201 images françaises (A1 à A3a et P-A) et 2 319 anglaises (A1 à B2 et P-A), extraites de `originals/tcg-pocket/tcgdex/` (archives `downloads/tcg-pocket-tcgdex-{fr,en}.zip`) ; manifestes `manifests/tcg/pocket-tcgdex-{fr,en}.sha256` vérifiés sur la copie et sur les originaux (3 520/3 520), décodage complet 3 520/3 520, service contrôlé depuis Oracle (empreinte identique). Les 241 images françaises de A4 n’ont pas de copie : TCGdex. La copie `originals/tcg-pocket/flibustier/` (images extraites de l’application par des tiers, qui couvriraient B2a à C1, P-B et P-C) n’est pas servie : provenance non établie, décision de l’utilisateur attendue.
- **Boosters** : reconstitués par PokéSpheria (film coloré par série et illustration d’une carte du booster). Pas de visuel officiel des boosters Pocket.
- **Dos des cartes** : dos reconstitué. Le vrai dos copié sur le serveur privé est celui du JCC physique, il n’est pas utilisé pour Pocket.
- **Cartes hors booster** : 97 cartes de promos (missions, boutique, Pioche Miracle…) restent visibles dans la collection mais ne peuvent pas être tirées.

## Reproduction

```bash
GIT_LFS_SKIP_SMUDGE=1 git clone https://github.com/Vociferix/ptcgp-data /chemin/ptcgp-data
git -C /chemin/ptcgp-data checkout eb6ce58efd9495c534fc6727a121ac23689f90be
node scripts/tcg-game/build-pocket-boosters.mjs /chemin/ptcgp-data /chemin/cache-tcgdex
node --test tests/tcg-game/*.test.mjs
node tests/tcg-game/pocket-journey.mjs [dossier-captures]   # Playwright, PC/mobile × clair/sombre
```

Le script refuse une autre révision de ptcgp-data : pour en changer, contrôler les extensions, les variantes et la correspondance avec le catalogue, puis mettre à jour `REVISION` et les tests. Les réponses de l’API TCGdex sont mises en cache dans le dossier indiqué (hors dépôt). Le rapport `data/tcg-game/pocket/build-report.json` résume la couverture.

## Moteur

`booster-engine.mjs` passe en 1.1.0 : une édition peut porter des `variants` (chacune avec ses emplacements et son poids). Sans variantes, aucun tirage supplémentaire n’a lieu : la suite aléatoire et les taux du JCC physique sont strictement identiques à la version 1.0.0. Un test le vérifie par une empreinte SHA-256 de 3 516 tirages et taux. La version du modèle de taux physique reste `uniform-within-outcome/1.0.0`.
