# Atelier Puzzle · PS-BOOSTER-CLUB-PUZZLES · 2 janvier 2027

Mickaël a validé le remplacement des énigmes et le gain d’un exemplaire par partie terminée. Les routes historiques restent ouvertes. Les anciens gains restent dans l’historique. Aucun recyclage ni débit de cartes dans cette étape.

## Périmètre

Les 93 références Pocket des trois catalogues promo sont le complément exact des pools de boosters. Le premier lot JCC couvre les 53 promos Wizards et la fiche de Mew antique. Celle-ci attend encore une illustration dans le catalogue. Le serveur privé est nécessaire pour certaines images. Le tri couleur nécessite une image dont le navigateur autorise la lecture des pixels.

Les associations de distribution sont explicites dans tcg-game/puzzles.mjs. Sources de contrôle [Promo-A](https://bulbapedia.bulbagarden.net/wiki/Promo-A_(TCG_Pocket)), [Promo-B](https://bulbapedia.bulbagarden.net/wiki/Promo-B_(TCG_Pocket)) et [Wizards](https://bulbapedia.bulbagarden.net/wiki/Wizards_Black_Star_Promos_(TCG)). Pour les dates au mois, on retient l’extension disponible en début de mois. Promo-C est associée à C1, seule extension C du catalogue. Vérifier les dates imprécises et les futurs ajouts avant publication. Le numéro de la carte ne suffit pas à déduire une date.

Chaque référence accessible dans les boosters de l’extension est requise, y compris les secrètes. Les variantes et les exemplaires supplémentaires ne changent pas le nombre de références. Les niveaux utilisent la rareté du catalogue, dont Common pour les Wizards. Les parties n'affectent pas les statistiques de boosters.

## Sauvegarde et essais

La progression est portée par puzzles dans la sauvegarde existante. Les pièces posées sont fusionnées par union à partie égale. Le dernier déplacement détermine les pièces libres. Le numéro de partie distingue un rejeu volontaire d’une resynchronisation du même gain. Le record mesure le temps passé sur le plateau entre les coups, hors fermeture. Les onglets concurrents du même navigateur ne sont pas un verrou transactionnel.

- node tests/mysteries.mjs vérifie les catalogues, le déblocage, les gains, la fusion simulée, la réinitialisation et l’export.
- Serveur statique à la racine sur 8123 puis node tests/mysteries-ui.mjs dans Chromium. Illustration géométrique de test, souris et toucher sur 320, 390 et 1440 px, 50 pièces de suite et fin à 1 000 pièces depuis 999.
- node tests/promo-opening.mjs vérifie dix ouvertures sur deux tailles.
- Aucune écriture de production. Vérifier les images privées, la reprise entre deux appareils sur compte de test et les aperçus avant intégration.
