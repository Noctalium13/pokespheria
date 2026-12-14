# Explorateur de lieux · PS-002 · 14 décembre 2026

La génération initiale sur PC est Kanto, sans jeu imposé. Le choix « Toutes les générations » reste disponible. Sur téléphone, le parcours commence au choix de génération. Le thème suit le réglage commun. Le seuil PC est fixé à 1 000 pixels.

Les illustrations des cartes de génération et des catégories sont décoratives. Le panneau régional distingue les illustrations, les cartes du jeu et les images de secours. La loupe conserve le marqueur quand un plan géolocalisé est disponible. Les coordonnées existantes restent indicatives.

## Données

Le fichier assets/explorer/places.json est produit par scripts/build-explorer-index.py à partir des [CSV de PokéAPI](https://github.com/PokeAPI/pokeapi/tree/8ad646541e6b13fd4a51734ea7444bfd4da224be/data/v2/csv). Lancer python scripts/build-explorer-index.py chemin/vers/data/v2/csv puis examiner les différences. Les références aux zones de rencontre sont conservées pour les requêtes de détail.

Le fichier couvre 32 jeux, 565 lieux distincts et 2 126 associations jeu-lieu. Il contient les zones de rencontres recensées et les lieux de la première génération déjà admis par le projet. Un jeu peut comporter d’autres lieux. Les six versions sans index sont Diamant Étincelant, Perle Scintillante, Légendes Arceus, Écarlate, Violet et Légendes Z-A. Elles conservent la recherche en ligne. Les extensions cartographiques restent accessibles séparément. Les données détaillées et les plans sont chargés à la demande. Les listes locales d’espèces ne précisent ni niveaux, ni taux, ni conditions. Les équipes et objets ne sont pas exhaustifs.

Les entrées en double de la Planque Magma, de la Route Victoire et de la Grotte Verdoyante sont réunies uniquement quand les deux identifiants sont présents dans le même jeu. Les zones ne sont pas supprimées. Les compléments de libellés sont consignés dans le générateur. Références de contrôle sur Poképédia pour [l’Ancien site Bradley Prix](https://www.pokepedia.fr/Ancien_site_Bradley_Prix), [le Sentier de la Gare](https://www.pokepedia.fr/Sentier_de_la_Gare) et [la Salle du réacteur](https://www.pokepedia.fr/Salle_du_r%C3%A9acteur).

## Ressources et validation

Le manifeste assets/explorer/ps002-resources.json relie la planche originale à sa version web. Les vingt fichiers français du catalogue Libretro sont référencés à distance. Les versions Rev 1 sont retenues pour Rubis et Saphir. Les neuf mascottes viennent du dépôt PokeAPI/sprites. Les ressources externes ne sont pas recopiées dans le dépôt. Vérifier les autorisations avant toute publication.

Avec Playwright et Chromium installés, exécuter depuis la racine du dépôt les commandes suivantes.

```sh
node tests/explorer-themes.mjs
node tests/explorer-categories.mjs
node tests/explorer-journey.mjs
```

Le premier test contrôle les thèmes et le changement de format. Le deuxième isole la recherche en ligne avec un jeu de données simulé. Le troisième parcourt la fiche Route 3, vérifie le zoom, le clavier et la navigation, puis compare les listes des 38 versions à l’index. Le mode PREVIEW=1 écrit les captures. MASCOTS peut pointer vers une copie locale de contrôle avec les noms numériques des mascottes et les identifiants de jeux suivis de .png. Sans ce dossier, le test utilise les remplacements décoratifs. CHROMIUM_PATH peut désigner un exécutable local.

La validation graphique finale reste réservée à l’utilisateur. Aucun déploiement ne fait partie de ce lot.
