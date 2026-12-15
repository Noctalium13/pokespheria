# Estimations du JCC physique

Les 2 036 références de 36 extensions se rapportent aux boosters anglais. Pour une fiche française, le numéro sert de correspondance avec le catalogue anglais. Aucun taux français ni taux Live n’est déduit de ces chiffres.

## Sources et calcul

Poké Life, [Pokémon TCG pull-rate evidence registry](https://www.poke-life.com/data/), [version du 27 novembre 2026](https://www.poke-life.com/data/v/2026-11-27/pull-rates.csv), consultée le 15 décembre 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adaptation par sélection des groupes et rapprochement avec les numéros de cartes du [catalogue anglais](https://github.com/PokemonTCG/pokemon-tcg-data/tree/master/cards/en) et les données TCGdex du projet.

Pour chaque extension, l’effectif de la rareté doit correspondre au registre. Le numéro et le nom anglais normalisé doivent correspondre et le numéro doit exister en français. Les variantes non numérotées séparément ne sont pas distinguées. Les taux manquants restent inconnus.

On suppose les cartes de la rareté équiprobables. Le taux estimé p par carte vaut le taux de la rareté divisé par son effectif. Pour n boosters indépendants identiques, la probabilité d’au moins un exemplaire vaut 1 − (1 − p)ⁿ. La répartition réelle des cartes dans une boîte peut différer.

## Reproduction depuis la racine du dépôt

    python3 scripts/build-physical-odds.py /chemin/pull-rates.csv /chemin/pokemon-tcg-data/cards/en
    node tests/collector-odds.mjs

Le générateur vérifie l’empreinte du registre et les totaux de référence. Le test utilise Playwright et Chromium. La variable CHROMIUM_PATH permet de choisir le navigateur. Les simulations Live utilisent uniquement le taux saisi à titre hypothétique et ne modifient aucune sauvegarde.
