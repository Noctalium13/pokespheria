# Taux de TCG Pocket

Les probabilités sont des estimations communautaires par booster, sans lien avec les cartes physiques ou Live. Le calcul ne consulte ni ne modifie les quantités de la collection.

## Reproduction du jeu de données

1. Récupérer [ptcgp-data à la révision utilisée](https://github.com/Vociferix/ptcgp-data/tree/eb6ce58efd9495c534fc6727a121ac23689f90be/data/pull_rates), données Vociferix issues de RaenonX.
2. Depuis la racine du dépôt, lancer `python3 scripts/build-pocket-odds.py /chemin/ptcgp-data/data/pull_rates`.
3. Lancer `node tests/pocket-odds.mjs` avec Chromium et Playwright. Pour une nouvelle révision, contrôler les identifiants, les volumes, les variantes et la correspondance avec le catalogue avant de changer la révision et les valeurs attendues.

Le contrôle du 15 décembre 2026 couvre 58 boosters, 4 757 couples carte/booster et 4 450 cartes identifiées par extension et numéro parmi 4 577 références du catalogue français flibustier. Les 127 autres références restent sans taux. Le catalogue peut évoluer indépendamment de cet instantané. Les séries P-A, P-B et P-C sont associées aux identifiants PROMO-A, PROMO-B et PROMO-C. Les données sont chargées à la première ouverture d’une fiche uniquement.

## Calcul

Pour chaque variante, la probabilité de tirer au moins une fois la carte est estimée à partir du complément du produit des probabilités de la manquer à chaque emplacement. Les probabilités des variantes sont ensuite pondérées par leurs fréquences. Cette approximation suppose que les emplacements sont indépendants à variante fixée. Les éventuelles règles de corrélation ou d’exclusion de doublons peuvent modifier le résultat.

Pour n ouvertures indépendantes du même booster, la chance d’obtenir au moins une fois la carte est 1 − (1 − p)ⁿ. La valeur 1/p est une moyenne, sans garantie. Une donnée absente ne vaut jamais zéro dans l’interface.

## Licence de la source Vociferix/ptcgp-data

Permission is hereby granted, free of charge, to any
person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the
Software without restriction, including without
limitation the rights to use, copy, modify, merge,
publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software
is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice
shall be included in all copies or substantial portions
of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF
ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED
TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT
SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR
IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.

