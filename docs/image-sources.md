# Inventaire des sources graphiques — 2026-12-01

Analyse statique de index.html sur explorateur-refonte-v2. Les URL dynamiques ne constituent pas une liste exhaustive des fichiers. Aucun téléchargement ni droit de redistribution confirmé par cet inventaire.

| Source | Ressources | Action |
|---|---|---|
| raw.githubusercontent.com/PokeAPI/sprites | Sprites Pokémon, illustrations officielles, objets | Inventorier les variantes et vérifier les droits des images, distincts de ceux du code |
| www.pokepedia.fr/api.php | Recherche et résolution dynamique des images | Identifier les fichiers exacts, leurs auteurs et licences |
| archives.bulbagarden.net/w/api.php | Cartes et autres images recherchées dynamiquement | Vérifier les droits par fichier; ne pas contourner les refus HTTP |
| raw.githubusercontent.com/libretro-thumbnails | Jaquettes | Vérifier la langue, la version et les droits |
| img.pokemondb.net/boxes/ | Jaquettes | Vérifier les droits et conserver les références par version |
| assets.tcgdex.net | Images TCG | Vérifier les conditions et les droits des illustrations |
| api.tcgdex.net/v2/ | Métadonnées TCG et références d'images | Inventorier les références par langue et extension |
| raw.githubusercontent.com/flibustier/pokemon-tcg-pocket-database/main/dist/ | Données TCG Pocket | Vérifier les références d'images indirectes et leurs droits |

## Conservation
Pour chaque fichier autorisé: original immuable, dérivé optimisé, SHA-256, URL exacte, date de récupération, licence ou autorisation, langue/version, statut de validation. Les fichiers non autorisés restent au stade de métadonnées. Préférer une copie locale autorisée et vérifiée; aucune suppression des références historiques avant test. Les maquettes et créations propres au projet doivent être conservées avec leur provenance.

Le rapport CI image-inventory.json recense les fichiers locaux, mais ne sauvegarde pas les images. Les sources dynamiques, les autres fichiers de données et les références indirectes restent à auditer.

## Registre de décision d'archivage — 2026-12-02

| Périmètre | État des droits | Action autorisée par le registre |
|---|---|---|
| 15 illustrations régionales (PS-023) | Autorisation utilisateur consignée dans AGENTS.md | Conserver les fichiers déjà autorisés, vérifier les originaux et la restauration |
| TCGdex : 103590 familles, 169 graphiques d'extensions | Non vérifié | Métadonnées uniquement |
| TCGdex : 4 préfixes | Non applicable au préfixe lui-même | Résoudre les références sans traiter le préfixe comme une image |
| PokeAPI, Poképédia, Bulbagarden, libretro, PokémonDB, Pokémon TCG, Scrydex, TCG Pocket | Non vérifié pour les illustrations | Métadonnées uniquement ; preuve par source et fichier avant archivage |

Une licence de code ou de métadonnées ne vaut pas autorisation de copier les illustrations. Pour chaque décision positive, conserver la preuve, son périmètre, la date et les restrictions (usage privé, redistribution, attribution). Aucun téléchargement massif par défaut. Les chiffres proviennent du run 46806621086 ; la classification statique ne prouve ni disponibilité ni exhaustivité des références dynamiques.

## Dimensionnement prévisionnel (PS-035)

Base mesurée : 103590 familles de cartes TCGdex. Hypothèses de taille moyenne par famille, non mesurées :

| Scénario | Aperçu (Ko décimaux) | Haute résolution (Ko décimaux) | Total primaire (Go décimaux) | Avec une copie indépendante (Go) |
|---|---:|---:|---:|---:|
| Bas | 30 | 150 | 18.6462 | 37.2924 |
| Central | 60 | 300 | 37.2924 | 74.5848 |
| Haut | 100 | 600 | 72.513 | 145.026 |

Ces scénarios excluent les originaux supplémentaires, les 169 graphiques d'extensions, les autres fournisseurs, les métadonnées et les futures cartes. Ils ne constituent pas une mesure de taille réelle ni une autorisation de récupération. Ne pas provisionner de stockage payant sans validation. Mesurer un échantillon autorisé par langue et type de ressource avant décision. Conserver un manifeste SHA-256 et une copie indépendante restaurable ; aucun téléchargement massif tant que les droits ne sont pas établis.

## Preuves documentaires PS-034 — consultées le 2026-12-02

- TCGdex : https://github.com/tcgdex/cards-database/blob/master/LICENSE — MIT pour le logiciel et sa documentation ; pas de licence explicite des illustrations constatée.
- PokeAPI : https://github.com/PokeAPI/sprites/blob/master/LICENCE.txt — CC0 du dépôt, mention explicite des droits de The Pokémon Company sur les images.
- Poképédia : https://www.pokepedia.fr/Pok%C3%A9p%C3%A9dia%3ACopyrights — CC BY-NC-SA 3.0, attribution, non-commercial et partage à l'identique ; vérifier droits tiers par fichier.
- Pokémon Assistance : https://support.pokemon.com/hc/fr/articles/360000634094 — position officielle défavorable à l'utilisation de ses contenus dans un projet tiers, mise à jour le 30 janvier 2026.

Décision : ne pas considérer ces licences comme une autorisation générale de réhébergement public des images. Conserver les références et preuves ; poursuivre les sauvegardes des créations dont les droits sont établis. Ce registre n'est pas un avis juridique. Autres fournisseurs à examiner.

- Bulbagarden Archives : https://archives.bulbagarden.net/wiki/Archives:Copyrights et https://archives.bulbagarden.net/wiki/Archives:Image_use_policy — majorité des images sous exception invoquée de fair use, pas de licence générale ; liens directs externes déconseillés par la politique. Ne pas ajouter de nouvelles dépendances directes ; inventorier les usages existants avant toute modification, vérifier les licences fichier par fichier.

## Procédure de sauvegarde privée régionale

Conserver ImagesRegions.zip et ImagesRegions.manifest.json ensemble sur deux supports indépendants contrôlés par le propriétaire. Vérifier SHA-256 du ZIP et de chaque PNG après copie. Ne pas publier les originaux ni les téléverser vers CI publique. La comparaison locale utilise scripts/compare-regional-originals.py avec Pillow et un checkout de la branche. Les métriques ne remplacent pas une validation visuelle. Aucun stockage distant permanent n'est confirmé.

## PS-034 — Décisions complémentaires (2026-12-02)

| Fournisseur | Preuve consultée | Décision |
|---|---|---|
| Libretro thumbnails | https://github.com/libretro-thumbnails/libretro-thumbnails/blob/master/README.md : scans et logos de jeux ; aucune autorisation générale des jaquettes établie | Métadonnées uniquement |
| PokémonDB | https://pokemondb.net/about : illustrations officielles utilisées sous fair use selon le site ; pas de preuve de mandat des ayants droit | Métadonnées uniquement |
| Pokémon TCG API | https://dev.pokemontcg.io/terms et https://docs.pokemontcg.io/ : API dépréciée, arrêt annoncé le 1er mars 2027 ; droits de réhébergement non établis | Métadonnées uniquement ; risque de disponibilité |
| Scrydex | https://github.com/PokemonTCG/pokemon-tcg-data/blob/master/README.md : successeur recommandé ; conditions propres de Scrydex non vérifiées | Métadonnées uniquement, aucune migration ni souscription automatique |
| TCG Pocket | https://app.unpkg.com/pokemon-tcg-pocket-database%402.11.0/files/LICENSE : MIT pour logiciel et documentation, pas de preuve de droits sur les illustrations | Métadonnées uniquement ; exception du 17/12/2026 : copie privée des images servie par le serveur privé, sur décision de l’utilisateur (voir « Copie privée TCG Pocket ») |

### Risque PS-TCG-API-2027
Inventorier les usages des 1197 références images.pokemontcg.io observées, vérifier si leur hébergement est affecté par la fermeture API (non confirmé), préparer une alternative compatible avec les identifiants existants, sans modification de collections. Vérifier conditions et coûts avant migration. Échéance cible avant le 1er mars 2027.

Constat du 07/12/2026 : docs.pokemontcg.io indique que l'API est dépréciée et que les clés existantes fonctionnent jusqu'au 1er mars 2027 ; rien n'est dit sur le CDN images.pokemontcg.io. Le successeur Scrydex est payant (29 $/mois au minimum). Le site n'appelle plus l'API ; il référence 1197 images de cartes du CDN.

Copie privée du 08/12/2026 (accord utilisateur, politique d'usage personnel privé ci-dessous) : 1145 images copiées sur Oracle dans `/srv/pokespheria/originals/tcg/pokemontcg-cdn/<set>/<fichier>`, publiées pour le serveur privé dans `optimized/tcg/pokemontcg-cdn/` (adresse `/images/tcg/pokemontcg-cdn/…` sur le serveur Tailscale) ; archive `downloads/pokemontcg-cdn.zip`. Contrôles : 1145 fichiers, empreintes SHA-256 identiques au téléchargement (`manifests/tcg/pokemontcg-cdn.sha256`), décodage complet 1145/1145. 52 images haute résolution étaient déjà absentes du CDN (HTTP 404, liste dans `manifests/tcg/pokemontcg-cdn-404.txt`). Le site charge une carte depuis la copie privée quand le serveur privé est configuré et répond (`setCardImage` dans `tcg-catalog.js`), sinon depuis l'adresse publique. Aucun fichier n'est ajouté au dépôt ni rendu public. Réglage de l'adresse : bouton « Serveur d’images » dans Cartes Pokémon › TCG physique ou TCG Live (sur PC et mobile, avec rappel du serveur utilisé), et dans l'aperçu de région de l'Explorateur de lieux (désormais visible aussi sur mobile).

Copie privée TCG Pocket du 17/12/2026 (demande de l'utilisateur « affiche les images Pocket depuis Oracle », politique d'usage personnel privé) : les images TCGdex des cartes Pocket déjà présentes sur Oracle (`originals/tcg-pocket/tcgdex/{fr,en}`, même source que les images affichées par le jeu et que la copie TCGdex du module Cartes) sont servies par le serveur privé dans `optimized/tcg/tcgdex/{fr,en}/tcgp/` : 1 201 + 2 319 fichiers (plus les logos de B1 et B2, copiés à l'identique le 17/12/2026, manifeste `manifests/tcg/pocket-tcgdex-en-logos.sha256`, puis ceux de A1, A1a, A2, A2a, A2b, A3, A4, A4a et P-A, manifeste `manifests/tcg/pocket-tcgdex-en-logos-A.sha256`, et les 241 images françaises de A4, téléchargées depuis TCGdex le 17/12/2026 à la demande de l'utilisateur, une par seconde, manifeste `manifests/tcg/pocket-tcgdex-fr-A4.sha256`), manifestes `manifests/tcg/pocket-tcgdex-{fr,en}.sha256` vérifiés (copie et originaux), décodage complet. La collection virtuelle Pocket les charge en priorité quand le serveur est réglé et répond, sinon depuis TCGdex. Aucun fichier dans le dépôt. La copie `originals/tcg-pocket/flibustier/` (images issues de l'application, extraites par des tiers ; licence MIT du paquet limitée au code et aux données) : décision de l'utilisateur du 17/12/2026, « affiche les images flibustier en usage privé ». Classement : copie privée admise par l'utilisateur, redistribution interdite. Servies par le serveur privé dans `optimized/tcg/pocket/<extension>/` pour les 2 226 cartes sans image TCGdex (14 extensions, 2 401 fichiers, manifeste `manifests/tcg/pocket-flibustier.sha256`) ; jamais chargées depuis un site tiers, jamais dans Git, artefact CI ou cache partagé.

Visuels TCG Pocket de Poképédia, 17/12/2026 (demande de l'utilisateur : boosters, dos et logos français) : 57 boosters, 23 logos « JCCP » et le dos « Verso d'une carte JCCP », téléchargés une fois depuis les fichiers Poképédia (aucune licence par fichier ; images © Pokémon / Nintendo / Creatures / GAME FREAK / DeNA). Classement : copie privée admise par l'utilisateur, redistribution interdite. Originaux dans `originals/tcg/pocket-boosters|pocket-logos|backs/`, dérivés WebP dans `optimized/tcg/…`, manifestes `manifests/tcg/pokepedia-pocket-{optimized,originals}.sha256`. Seules les métadonnées (`data/tcg-game/pocket/pokepedia-visuals.json`) sont dans Git ; jamais chargées depuis Poképédia par le jeu.

## Politique active — usage personnel privé (validation utilisateur du 2026-12-02)

- Distinguer copie personnelle et redistribution publique. L'absence de licence de redistribution ne bloque pas à elle seule une copie privée licite (CPI L122-5, 2°). Ne pas présumer que l'exception couvre une base électronique entière, une extraction substantielle ou des conditions contractuelles restrictives.
- Pour chaque source, vérifier provenance licite, conditions d'accès et d'extraction, limites de débit et droits sur les bases. Classer : copie privée admissible, à vérifier, interdite ; séparément : redistribution autorisée, à vérifier, interdite. Ne pas contourner les restrictions. Les décisions historiques de métadonnées seules restent applicables aux sources non évaluées pour la copie privée.
- Stockage cible : espace privé authentifié, isolé par propriétaire, sans URL publique permanente ; sauvegarde indépendante, SHA-256, originaux et dérivés. Aucun fichier tiers nouveau dans Git public, artefact CI public ou cache partagé. Ne pas provisionner de stockage payant sans accord.
- PS-034 : évaluer la copie privée par source ; reporter les vérifications exclusivement liées à la redistribution publique. PS-035 : dimensionner le stockage privé ; PS-036 : archiver les ressources admissibles ; PS-037 : priorité locale privée avec fallback ; PS-038 : sauvegarde/restauration ; PS-039 : Dev Center ; PS-040 : validation privée PC/mobile. La publication publique demeure une étape distincte, avec garde-fous existants inchangés.
- L'accès réellement privé de l'application et du stockage doit être vérifié avant tout transfert. Aucun téléchargement massif avant évaluation des conditions d'extraction.

Cette politique remplace l'interprétation historique selon laquelle une autorisation de redistribution était nécessaire pour toute copie personnelle. Elle ne constitue pas une autorisation générale d'extraction. Les décisions individuelles doivent être documentées avant récupération.

## PS-035 — Dimensionnement automatisé privé
Le rapport image-inventory.json calcule les octets locaux mesurés et trois scénarios pour les familles TCGdex, graphiques et autres références candidates. Les autres références sont une enveloppe indicative, pas un nombre d'images confirmé. Les préfixes ne sont pas comptés comme fichiers. Deux copies indépendantes et une marge primaire de 20 % sont calculées séparément. Les originaux non présents et ressources dynamiques non résolues sont exclus. Aucun accès réseau, coût réel ou taille distante n'est présumé. Avant choix du stockage : mesurer un échantillon admissible, vérifier quota, trafic, coût et contrôle d'accès, puis obtenir accord si payant.

## PS-036 — Préparation des manifestes privés
Le script archive-images.py accepte un périmètre private_personal distinct de redistribution_authorized. Une entrée privée exige archive_authorized=true, source, rights_evidence, private_copy_status=admissible, extraction_evidence et redistribution_status séparé. Les entrées historiques restent compatibles. Les permissions sont contrôlées avant création du dossier. Ce contrôle vérifie les déclarations, pas leur validité juridique ni la confidentialité du support. Utiliser uniquement un dossier privé hors dépôt et vérifier ses accès. Aucun téléchargement réseau ni transfert distant ajouté.

## PS-036 — Stockage privé : audit et plan de capacité
Audit du 2026-12-02 : projet Supabase PokéSpheria ACTIVE_HEALTHY, eu-west-1, organisation Free, aucun bucket dans storage.buckets. Documentation https://supabase.com/docs/guides/storage/pricing : Free 1 Go, Pro 100 Go. Scénario central 37,685 Go, hors ressources dynamiques et originaux absents. Ne pas changer de plan ni engager de frais sans accord.

Cible proposée : pokespheria-originals et pokespheria-optimized, tous deux privés. Chemins par propriétaire UUID puis SHA-256 ; RLS SELECT limitée au propriétaire authentifié et au bucket, aucun accès anon, aucune écriture client par défaut. Import via outil administratif hors navigateur, jamais de service_role dans le frontend. Téléchargement authentifié ou URL signée courte durée ; aucune URL publique permanente. Vérifier accès anonyme refusé, autre utilisateur refusé, propriétaire autorisé, écriture client refusée et intégrité SHA-256 avant intégration. Ne pas modifier les politiques existantes. Documentation : https://supabase.com/docs/guides/storage/buckets/fundamentals.

Phase gratuite : plafond opérationnel proposé 500 Mo cumulés pour les premiers essais, avec contrôle du quota réel avant transfert ; aucune création ni transfert effectué. Priorité aux ressources régionales admissibles et aux créations propres. Sauvegarde indépendante hors Supabase obligatoire. Le stockage complet reste conditionné à une solution de capacité approuvée et aux conditions d'extraction. Le plafond de 500 Mo est une décision de prudence, pas un quota fournisseur.

## PS-036g — Configuration reproductible
Le fichier supabase/image-storage-policies.sql prépare les règles RLS, sans les appliquer. Créer d'abord les deux buckets privés via Dashboard Storage ou API officielle, puis exécuter le SQL en administrateur. Les règles restrictives empêchent une politique permissive existante d'élargir l'accès aux deux buckets ; les autres buckets ne sont pas restreints par ces règles. Import administratif uniquement. Vérifier ensuite les politiques existantes, les tests propriétaire/autre utilisateur/anon et les refus d'écriture. Ne pas utiliser de données réelles avant validation. Le connecteur ne propose pas de création de bucket ; aucune écriture directe dans storage.buckets. Le SQL n'a pas été exécuté ni testé sur PostgreSQL. Documentation : https://supabase.com/docs/guides/storage/security/access-control.

## PS-036h — Provisionnement effectué
La documentation officielle https://supabase.com/docs/guides/storage/buckets/creating-buckets confirme la création SQL des buckets, remplaçant le blocage indiqué précédemment. Migration distante pokespheria_private_image_storage réussie le 2026-12-02 ; SQL exact conservé dans supabase/image-storage-policies.sql. Vérification distante : deux buckets public=false, limites 50 et 10 Mo, types MIME images limités, RLS activée et cinq politiques conformes. Aucun fichier transféré. Tests HTTP avec propriétaire, autre utilisateur et anonyme encore requis ; aucun test fonctionnel de lecture/écriture revendiqué. Aucun changement de plan. Ne pas réappliquer automatiquement en CI.

## Agenda • 17 décembre 2026

Métadonnées uniquement dans news.json. Chaque entrée conserve la source, le lien original de l’article, la date de collecte et le lien image éventuel. Aucun original ni dérivé importé. Les droits restent chez les éditeurs. Affichage distant sans référent, sur les domaines et chemins contrôlés par scripts/news.py et index.html. En cas d’indisponibilité, conserver le décor local.

Pokébip FR utilise le premier visuel d’article, JCC EN la fiche produit GamesPress, Pocket FR la vignette du lien, GO FR l’image Open Graph, Z-A FR la miniature de l’article et UNITE FR la couverture du même identifiant.
