# PokéSpheria — instructions de reprise IA

## Règles permanentes
- Développer une étape complète, regrouper code, tests et journal dans un commit, puis vérifier un workflow de validation ; corriger si nécessaire. Ne pas déclarer 100 % en présence de blocages. Les workflows automatiques existants restent inchangés jusqu’à audit de leurs déclencheurs.
- Travailler sur explorateur-refonte-v2 pour la refonte; ne pas intégrer main ni publier la version finale avant validation graphique explicite sur aperçu PC/mobile.
- Préserver les données utilisateur, identifiants historiques, sauvegardes Supabase, règles de collection et modules existants. Ne jamais modifier les données de production pour tester.
- Vérifier les commits, tests, résultats CI et déploiement réel; un commit seul ne valide pas une tâche.
- Journaliser chaque demande, initiative, correction et décision avec identifiant, date, origine, statut, preuve et prochaine action. Consulter Dev Center avant de travailler si accessible; ne pas contourner Cloudflare Access. Au début de chaque conversation de développement, consulter le protocole docs/github-sync.md du dépôt privé Dev Center avec le connecteur GitHub autorisé et sélectionner PokéSpheria. Lire le contexte, déclarer la tâche réellement commencée et vérifier son reçu. Si une sous-étape manque, utiliser create_and_report sous le parent existant avec un identifiant stable. Consigner les décisions et les blocages sur le canal privé. Après un conflit, relire la dernière activité avant de réessayer.

## Conservation permanente des ressources graphiques
- Conserver les fichiers originaux autorisés et leurs dérivés optimisés, pas seulement les URL, pour toutes les images (cartes, plans, Pokémon, jaquettes, TCG, objets, logos, illustrations et maquettes).
- Inventorier chemin stable, provenance, droits, langue/version, date, SHA-256, statut de validation et lien original/dérivé. Ne pas écraser les originaux validés.
- Git pour les ressources légères autorisées; envisager Supabase Storage pour les volumes importants avec sauvegarde indépendante et contrôle de restauration. Ne pas publier de fichiers dont les droits ne sont pas établis; conserver uniquement les métadonnées si la copie n'est pas autorisée.
- Vérifier les références locales et les fichiers manquants en CI; conserver les chemins historiques tant qu'une migration testée n'est pas disponible. Ne pas considérer une URL ou un cache navigateur comme une sauvegarde.

## Journal de reprise — 2026-12-01
| ID | Origine | Sujet | Statut | Preuve / prochaine action |
|---|---|---|---|---|
| PS-001 | Utilisateur | Reprendre la refonte et les fonctionnalités restantes | ouvert | Branche explorateur-refonte-v2 vérifiée, base 013c092720615510188386309bb1e0772bd28c76 |
| PS-002 | Utilisateur | Maquettes PC/mobile, clair/sombre, navigation progressive, identité cosmique PokéSpheria | validation finale requise | Vérifier le rendu réel, cartes régionales et jaquettes localisées; présenter les aperçus |
| PS-003 | Correction antérieure | Régression synchronisation collections | à vérifier | 013c092 ajoute le test au workflow global; résultat CI non confirmé |
| PS-004 | Initiative IA | Journal de reprise Git versionné pour future synchronisation | provisoire | Ce fichier; adapter au contrat Dev Center dès disponibilité, sans écraser un journal existant |
| PS-005 | Blocage | Consultation Dev Center | bloqué | https://dev-center.romstation84.workers.dev redirige vers Cloudflare Access; aucun accès authentifié dans cette session |
| PS-006 | Utilisateur | Déploiement final | en attente | Audits réussis, aperçu validé, intégration et contrôle du déploiement requis |
| PS-007 | Correction IA | Tests visuels stricts : jaquettes Gen 1 et chargement des lieux | commit créé, CI à vérifier | af157bda5a0795a355686a6e6711c2fdf7062def ; les avertissements deviennent des échecs explicites |
| PS-008 | Contrôle IA | Conditions de publication existantes | constaté dans le workflow | main, approbation graphique et droits des illustrations requis ; ne pas modifier ces garde-fous |
| PS-009 | Audit IA | Illustrations régionales WebP | anomalie constatée | Les dix chemins assets/explorer/regions/{region}.webp renvoient 404 via GitHub Contents; Kanto dispose d'un fallback prévu dans index.html. Vérifier les ressources et fournir les illustrations validées avant publication. |
| PS-010 | Audit IA | Dresseurs et objets par lieu | incomplet | index.html affiche explicitement des données non intégrées et des liens Poképédia; intégrer des données versionnées par jeu et lieu, avec sources et tests. |
| PS-011 | Audit IA | Bannières régionales distinctes | incomplet | Kanto dispose d'un SVG dédié; les autres régions utilisent des paysages vectoriels génériques intégrés au CSS. Ne pas les présenter comme des cartes précises. |
| PS-012 | Utilisateur | Conservation durable de toutes les ressources graphiques | inventaire initial intégré, CI à vérifier | Inventaire, récupération autorisée des originaux, dérivés, stockage et sauvegarde, contrôle CI et restauration à vérifier. |
| PS-013 | Initiative IA | Inventaire SHA-256 des images et rapport CI | code enregistré, exécution non confirmée | 028b3a9 et e6f87a5 ; mode strict disponible mais non activé tant que les ressources manquantes ne sont pas restaurées. Le rapport ne constitue pas une sauvegarde. |
| PS-014 | Initiative IA | Inventaire initial des sources externes | document créé, récupération non réalisée | 9077b0f ; docs/image-sources.md ; compléter les références dynamiques et droits par fichier avant copie. |
| PS-015 | Initiative IA | Archivage local des originaux autorisés par SHA-256 | code et tests intégrés, exécution à confirmer | 7a681b8, 408db62, de451e1 ; destination indépendante du dépôt, déduplication et manifeste. Aucun téléchargement, stockage distant ni restauration réelle effectués. |
| PS-016 | Initiative IA | Restauration vérifiée des originaux | code et test aller-retour intégrés, CI non confirmée | f3d52cb, bf04b6b ; contrôle manifeste et empreintes, refus écrasement, mode vérification seule. Aucune restauration réelle. |
| PS-017 | Initiative IA | Récupération HTTPS des originaux autorisés | script créé, tests et récupération à faire | 508ef71 ; manifeste avec URL exacte, archive_authorized=true, rights_evidence, sha256 et path. Aucun fichier externe approuvé ni téléchargé. |
| PS-018 | Audit IA | Ressources Kanto existantes | deux SVG lus, PNG détecté mais lecture binaire impossible | assets/explorer/banner-kanto.svg (edcbfb16d551c3d0daf4cddf7acec5c63676ee4f), assets/explorer/popular-kanto.svg (58bed8c1ba12568cdf15dc0260238aac456b453e), assets/kanto-illustration.png (erreur UTF-8 sur signature PNG). Sauvegarde indépendante et droits à vérifier. |
| PS-019 | Audit IA | Logo et paysage local | références retrouvées | assets/pokespheria-logo.png (d596a5c2d7265556f397062798f1fe4541613159, contenu non retourné), assets/explorer/landscape-mountains.svg (f7d089eb21027e5c095c9643a2264c8fc01591e4, contenu lu). Les cinq chemins statiques index.html sont contrôlés, pas les références dynamiques. |

| PS-020 | GitHub Actions | Exécution 46751459266 contrôlée | CI validée, ressources manquantes | 9 jobs réussis, deploy skipped sur branche ; tests archivage 1/1 ; inventaire 7 images, 15 images régionales manquantes, 0 fichier vide ; 16 captures et pré-audit visuel OK. Restaurer les images autorisées et vérifier les droits avant publication. |

| PS-021 | Explorateur | Repli décoratif local pour les illustrations régionales absentes | Implémenté, CI à vérifier | c0430e0 ; conserve Kanto validé, paysage générique explicitement étiqueté, aucun changement des cartes précises ni des sauvegardes. Les 15 illustrations spécifiques restent à fournir. |

| PS-022 | Tests visuels | Repli régional Gen 2 sur PC/mobile clair/sombre | Validé | b38131f : timeout de navigation ; 5c9a86b : contexte indépendant ; runs 46756140396 et 46756140385 réussis. Dev Center traité dans une autre conversation, journal local maintenu. |

| PS-023 | Utilisateur | 15 illustrations reçues et autorisation de redistribution confirmée | intégration en attente | Archives originales et WebP disponibles dans la conversation ; autorisation déclarée le 01/12/2026, justificatifs non examinés. |

| PS-024 | Utilisateur | Import des 15 WebP dans GitHub | présence vérifiée | Arbre Git : 15/15 fichiers non vides sous assets/explorer/regions ; HEAD observé 1110a769 ; CI 46761637335 en attente lors du contrôle. Vérifier rendu, empreintes et sauvegarde indépendante. |

| PS-025 | Correction IA | Référence Kanto WebP et isolation du cache dans le test de secours | CI validée | e0d8e18 et dda5c1c ; runs 46764077408 et 46764077432 réussis ; validation humaine et sauvegarde indépendante restantes. |

| PS-026 | CI | Inventaire strict des 15 WebP | validé | 212ea9e ; runs 46764459493 et 46764459318 réussis. |
| PS-027 | CI | Décodage Chromium des 15 illustrations | validé | 042bfa4 ; runs 46764946746 et 46764946714 réussis. Contrôle navigation par jeu et validation humaine encore nécessaires. |

| PS-028 | Utilisateur | Rappel : pérenniser toutes les images de PokéSpheria, pas seulement les régions | exigence permanente, réalisation partielle | Inventorier Pokémon/formes/shiny, cartes géographiques, jaquettes localisées, objets, TCG/Pocket/Live, logos, icônes, bannières et maquettes. Copier les ressources autorisées, privilégier les références locales, conserver originaux et dérivés avec provenance et SHA-256, sauvegarde indépendante et test de restauration. Signaler les droits non établis et les dépendances externes restantes. |

| PS-029 | Utilisateur | Confirmation de la sauvegarde de toutes les images | confirmé | Périmètre exhaustif actuel et futur ; condition de finalisation. Autorisation utilisateur de mettre en œuvre l'archivage, sans présumer des droits de tiers. |

| PS-030 | Audit | Inventaire externe d3d617d validé par run 46765945993 ; artefact 15550692118 analysé | validé | 21 images locales, 15 régions présentes, zéro fichier vide, 104995 références candidates dont 103763 assets.tcgdex.net et 1197 images.pokemontcg.io. Dédupliquer, résoudre les URL dynamiques, vérifier droits et dimensionner stockage avant archivage. |

| PS-031 | IA / 2026-12-02 | Normalisation conservatrice des URL | code intégré, CI à vérifier | 3ff9af8 ; préserver chemin, requête, fragment, port et provenance. |
| PS-032 | IA / 2026-12-02 | Regroupement des références normalisées | code intégré, mesure à vérifier | 3ff9af8 ; rapport schema_version 2, références originales conservées ; déduplication binaire SHA-256 et résolution dynamique restantes. |

| PS-032a | IA / 2026-12-02 | Tests de normalisation et doublons locaux SHA-256 | code intégré, CI à vérifier | 05621bc ; tests exécutés au lancement de l’inventaire, estimation des octets redondants, aucune suppression. |

| PS-032b | CI / 2026-12-02 | Validation inventaire normalisé | validé | run 46803802933, 9 jobs réussis, deploy skipped ; 104995 références avant/après, 0 fusion, 0 doublon local, 21 images, 0 manquante régionale, 0 vide. |
| PS-033 | IA / 2026-12-02 | Classification des références par domaine et extension | code intégré, CI à vérifier | 1a54280 ; distingue candidats à extension explicite et autres, sans téléchargement ni présomption de droits ; résolution dynamique restante. |

| PS-033a | CI / 2026-12-02 | Classification mesurée | validé | run 46804048737 ; 2192 extensions explicites, 102803 autres dont 102768 TCGdex. |
| PS-033b | IA / 2026-12-02 | Familles candidates TCGdex par langue et chemin | code intégré, CI à vérifier | 1d71ed4 ; convention low/high observée dans build-tcg-multilingual-overlay.cjs ; aucune fusion binaire ni disponibilité présumée. |

| PS-033c | CI / 2026-12-02 | Mesure des familles TCGdex | validé | run 46804331433 ; 103590 familles et références observées, 173 références TCGdex hors regroupement. |
| PS-033d | IA / 2026-12-02 | Plan de résolution low/high WebP | code intégré, CI à vérifier | 9abe3e3 ; candidats uniquement, disponibilité et droits non vérifiés, test de séparation des langues. |

| PS-033e | CI / 2026-12-02 | Validation du plan candidat | validé | runs 46804577599 et 46804577166 réussis ; disponibilité distante non vérifiée. |
| PS-033f | IA / 2026-12-02 | Inventaire des références TCGdex résiduelles | code intégré, CI à vérifier | c47151a ; liste exhaustive dans artefact, 20 exemples dans logs ; aucune URL inventée. |

| PS-033g | CI / 2026-12-02 | Audit des 173 références résiduelles | validé | run 46804838119 ; exemples de préfixes dynamiques et symboles universels d’extensions. |
| PS-033h | IA / 2026-12-02 | Classification des résidus TCGdex | code intégré, CI à vérifier | 70af3f5 ; symboles/logos, préfixes et revue manuelle séparés ; aucun téléchargement. |

| PS-033i | CI / 2026-12-02 | Classification TCGdex résiduelle validée | validé | run 46806621086 ; 169 graphiques, 4 préfixes, 0 revue manuelle ; disponibilité et résolution réelle restantes. |
| PS-034 | IA / 2026-12-02 | Registre des droits par source | partiel | 7a5849c ; docs/image-sources.md ; métadonnées seules pour droits non vérifiés, preuves externes à collecter. |

| PS-035 | IA / 2026-12-02 | Dimensionnement prévisionnel | partiel | 9b9a02c ; 18,65 à 72,51 Go primaires pour 103590 familles selon hypothèses ; copie indépendante double le volume ; mesures et droits à confirmer. |

| PS-034a | IA / 2026-12-02 | Preuves documentaires fournisseurs | partiel | 32dd28c et docs/image-sources.md ; TCGdex, PokeAPI, Poképédia, Pokémon Assistance et Bulbagarden ; pas de licence générale des illustrations. |

| PS-036a / PS-038a | IA / 2026-12-02 | Test de restauration des 15 WebP réels | code intégré, CI à vérifier | f165c53 ; archive temporaire hors dépôt, restauration et comparaison SHA-256 ; ni originaux haute résolution ni sauvegarde durable confirmés. |

| PS-038b | CI / 2026-12-02 | Restauration des 15 WebP validée | validé pour test temporaire | run 46808905376, image-inventory success, 2 tests OK, 15 empreintes conformes ; stockage durable et originaux restent à établir. |

| PS-036b | Utilisateur / 2026-12-02 | Originaux régionaux reçus | intégrité validée | ImagesRegions.zip : 15 PNG, 39659736 octets décompressés, CRC et décodage OK, 15 SHA-256 distincts ; SHA-256 ZIP 94edff8904035fde7ab29971cd69302947f15e6ee1e835d0e2115f3b41434109 ; manifeste généré hors dépôt ; correspondance visuelle et stockage indépendant à valider ; droits tiers non établis. |

| PS-038c | IA / 2026-12-02 | Restauration PNG utilisateur | validé temporairement | ZIP SHA-256 conforme au manifeste, CRC OK, extraction réelle 15/15, 39659736 octets, SHA-256 de chaque PNG conforme ; lecture binaire WebP via connecteur fetch_file échoue UnicodeDecodeError ; comparaison et stockage durable restent ouverts. |

| PS-036c / PS-038d | IA / 2026-12-02 | Lot accéléré : comparaison privée et procédure de sauvegarde | partiel | 99035b0 ; contrôles de cardinalité et taille ajoutés ; manifeste compatible ; accès binaire GitHub et réseau local bloqués ; comparaison réelle et copie indépendante non confirmées. |

| PS-033j | IA / 2026-12-02 | Couverture exhaustive des références observées | CI à vérifier | Contrôle de partition sans chevauchement, tests de classification, distinction disponibilité distante ; résolution effective des préfixes et autres sources encore ouverte. |

| PS-033k | CI / 2026-12-02 | Couverture validée | classification complète | 46812691116 : 104995 références, 9 jobs réussis, deploy skipped ; disponibilité distante non vérifiée. |

| PS-CI-01 | Utilisateur / 2026-12-02 | Réduire les workflows redondants | CI à vérifier | Explorer readiness manuel uniquement ; contrôle des images déjà intégré au workflow global, inventaire strict ajouté aux dépendances du pré-déploiement ; garde-fous de publication conservés. |

| PS-CI-02 | CI / 2026-12-02 | Workflow unique | validé | 46815011697 success, af555ea ; un seul run observé. |

| PS-034b | IA / 2026-12-02 | Décisions complémentaires par fournisseur | CI à vérifier | docs/image-sources.md ; Libretro, PokémonDB, Pokémon TCG, Scrydex, Pocket classés métadonnées uniquement ; autorisations individuelles et conditions Scrydex non établies. |

| PS-TCG-API-2027 | IA / 2026-12-02 | Arrêt annoncé Pokémon TCG API au 01/03/2027 | en cours | API dépréciée, clés valides jusqu'au 01/03/2027, CDN sans garantie. 08/12 : 1145 images copiées sur Oracle (SHA-256 et décodage vérifiés, 52 absentes du CDN), chargées depuis le serveur privé avec secours public (`setCardImage`). Reste : essai réel sur PC et mobile via Tailscale. Voir docs/image-sources.md. |

## Politique active — usage personnel privé (validation utilisateur du 2026-12-02)

- Distinguer copie personnelle et redistribution publique. L'absence de licence de redistribution ne bloque pas à elle seule une copie privée licite (CPI L122-5, 2°). Ne pas présumer que l'exception couvre une base électronique entière, une extraction substantielle ou des conditions contractuelles restrictives.
- Pour chaque source, vérifier provenance licite, conditions d'accès et d'extraction, limites de débit et droits sur les bases. Classer : copie privée admissible, à vérifier, interdite ; séparément : redistribution autorisée, à vérifier, interdite. Ne pas contourner les restrictions. Les décisions historiques de métadonnées seules restent applicables aux sources non évaluées pour la copie privée.
- Stockage cible : espace privé authentifié, isolé par propriétaire, sans URL publique permanente ; sauvegarde indépendante, SHA-256, originaux et dérivés. Aucun fichier tiers nouveau dans Git public, artefact CI public ou cache partagé. Ne pas provisionner de stockage payant sans accord.
- PS-034 : évaluer la copie privée par source ; reporter les vérifications exclusivement liées à la redistribution publique. PS-035 : dimensionner le stockage privé ; PS-036 : archiver les ressources admissibles ; PS-037 : priorité locale privée avec fallback ; PS-038 : sauvegarde/restauration ; PS-039 : Dev Center ; PS-040 : validation privée PC/mobile. La publication publique demeure une étape distincte, avec garde-fous existants inchangés.
- L'accès réellement privé de l'application et du stockage doit être vérifié avant tout transfert. Aucun téléchargement massif avant évaluation des conditions d'extraction.

| PS-034c | Utilisateur / 2026-12-02 | Orientation usage personnel privé approuvée | politique intégrée, CI à vérifier | Séparation copie privée / redistribution, stockage privé cible, conditions d'extraction à vérifier ; aucune mise en ligne publique ni dépense autorisée. |

| PS-034d | CI / 2026-12-02 | Politique privée validée techniquement | validé | 46816778882 success ; aucune autorisation individuelle déduite. |

| PS-035a | IA / 2026-12-02 | Dimensionnement automatisé | CI à vérifier | Scénarios bas/central/haut, octets locaux mesurés, enveloppe autres références, deux copies et marge 20 % ; mesures distantes et coût réel restent ouverts. |

| PS-035b | CI / 2026-12-02 | Dimensionnement validé | validé pour scénarios | 46817046123 ; 9 jobs OK, deploy skipped ; central 37685109339 octets, deux copies 75370218678 ; mesures distantes ouvertes. |

| PS-036d | IA / 2026-12-02 | Manifestes privés et contrôles préalables | CI à vérifier | archive-images.py et tests ; distinction copie personnelle/redistribution, compatibilité historique ; aucun transfert ni stockage distant. |

| PS-036e | CI / 2026-12-02 | Manifestes privés validés | validé | run 46819237962 success, a87c4b7. |

| PS-035c / PS-036f | IA / 2026-12-02 | Audit stockage Supabase | constaté, architecture proposée | Projet actif, Free 1 Go, zéro bucket ; Pro 100 Go selon documentation ; plafond pilote proposé 500 Mo, deux buckets privés et tests RLS ; aucune dépense ni mutation distante. |

| PS-036g | IA / 2026-12-02 | Configuration RLS privée reproductible | code préparé, non appliqué | supabase/image-storage-policies.sql ; garde restrictive et lecture propriétaire ; création API/Dashboard préalable, tests réels nécessaires ; run 46844313822 précédent validé. |

| PS-036h | IA / 2026-12-02 | Provisionnement privé Supabase | installé, contrôle catalogue réussi | migration pokespheria_private_image_storage ; 2 buckets privés, RLS active, 5 politiques ; tests HTTP et transfert restant ; aucun coût engagé. |

| PS-036i | IA / 2026-12-02 | Sonde HTTP lecture privée | script préparé, non exécuté | scripts/test-private-storage.mjs ; objet PNG synthétique dans chaque bucket, deux JWT distincts, clé publique et chemin via environnement ; lecture propriétaire, refus autre/anon/public ; tests écriture et intégrité restent ouverts. CI précédent 46845603823 success. |

| PS-036j | IA / 2026-12-02 | Sonde intégrité et refus de création | préparé, non exécuté | SHA256 du PNG lu, tentatives POST isolées sans upsert, refus 401/403 exigé ; si écriture inattendue inspecter et nettoyer objet synthétique ; update/delete et tests réels ouverts ; CI 46845895937 success. |

| PS-036k | IA / 2026-12-02 | Sonde modification et suppression | préparée, non exécutée | PUT et DELETE sur fixture synthétique exclusivement ; suppression filtrée vide acceptée, lecture propriétaire et SHA256 après chaque tentative ; CI précédent 46846659602 success ; accès HTTP réel et identifiants de test nécessaires. |

| PS-036l | IA / 2026-12-02 | Validation CI de la sonde Storage | CI à vérifier | Syntaxe Node 22 et cinq tests négatifs sans réseau ni secrets ; tests HTTP réels bloqués par absence de fixture et JWT de test ; run 46847006028 success. |

| PS-036m | IA / 2026-12-02 | Précontrôle hors ligne des originaux régionaux | code préparé, CI à vérifier | scripts/preflight-regional-import.py : 15 régions exactes, ZIP SHA256, noms, tailles, signature PNG, doublons, plafond pilote 500 Mo pour originaux seuls ; aucune validation juridique, visuelle ou distante déduite ; CI précédent 46847304083 success. |

| PS-036n | IA / 2026-12-02 | Planification hors ligne des objets | CI à vérifier | Déduplication par bucket/propriétaire/SHA256, limites individuelles, quota pilote cumulé à partir d'une mesure fournie, tests synthétiques ; aucune mesure distante ni preuve SHA des objets existants, aucun transfert. CI 46860289854 success. |

| PS-036o | IA / 2026-12-02 | Primitive de transfert vérifié | CI à vérifier | Adaptateur abstrait create-only, contrôle SHA256 avant/après, réutilisation uniquement si contenu conforme, arrêt sur corruption ; tests mémoire, aucun adaptateur HTTP actif, verrou et quota distant requis ; CI 46860775803 success. |

| PS-036p | IA / 2026-12-02 | Mesure distante et garde quota | mesure effectuée, CI à vérifier | Catalogue Supabase : deux buckets privés, 0 objets, 0 octets, 0 tailles inconnues ; validation snapshot 5 min, refus public/inconnu, tests synthétiques ; mesure non équivalente à facturation, verrou import et HTTP restent ouverts ; CI 46861091232 success. |

| PS-036q | IA / 2026-12-02 | Verrou exclusif local | CI à vérifier | Création atomique O_EXCL, libération même sur exception, tests concurrence locale ; verrou résiduel après crash à inspecter manuellement ; ne protège pas plusieurs machines, import distant toujours désactivé ; CI 46862057616 success. |

| PS-036r | IA / 2026-12-02 | Orchestration préparatoire hors ligne | CI à vérifier | Précontrôle ZIP, verrou local, plan quota et déduplication assemblés ; exécution explicitement désactivée, originaux seuls ; test de libération sur échec ; adaptateur distant et tests accès restent ouverts. |

| PS-036s | IA / 2026-12-02 | Construction des requêtes Storage privées | CI à vérifier | GET authentifié, POST create-only x-upsert false, validation hôte HTTPS et chemins/MIME, tests hors ligne ; aucun envoi réseau ni secret enregistré ; CI 46867643015 success. |

| PS-036t | IA / 2026-12-02 | Assemblage HTTP et intégrité | CI à vérifier | Transport injecté uniquement, GET/POST/GET, SHA256, refus erreurs et redirections, tests simulés ; aucun transport réseau actif, quota/verrou/autorisations restent prérequis ; CI 46868149983 success. |

| PS-036u | IA / 2026-12-02 | Transport HTTPS borné et simulation intégrée | CI à vérifier | Refus redirections, délai 30 s, limite réponse, simulation GET/POST/GET et déduplication ; aucun point d'entrée réel, orchestration quota/verrou et validation accès restent ouverts ; CI 46869001586 success, 9 jobs, deploy skipped. |

| PS-036v | IA / 2026-12-02 | Répétition intégrée hors ligne | CI à vérifier | ZIP synthétique 15 régions, verrou, quota, plan, simulation SHA256 ; test dépassement quota ; signatures PNG synthétiques non décodables, aucune connexion distante ni import réel ; originaux seuls. |

| PS-037a | Utilisateur / 2026-12-02 | Oracle privé et intégration régionale | CI à vérifier | Volume 150 Go, 15 PNG et 15 WebP, SHA256 et décodage confirmés par utilisateur, Nginx/Tailscale HTTPS testé PC/mobile, catalogue créé et dépendance montage configurée. Adresse locale configurable, secours local après erreur ou 2,5 s, tests simulés. Validation navigateur réelle, visuelle, sauvegarde indépendante et test panne montage restent ouverts. Dev Center accès non confirmé. |

| PS-041 | Utilisateur / 2026-12-06 (historique ChatGPT du 27/11) | Règlement d’origine, échéance Banque Pokémon et événements par glitch | validé par l’utilisateur (2026-12-06) | Compte à rebours Banque (26/02/2027 04 h Paris) avec Pokémon à régler et chemins vers HOME ; 5 règles d’origine ajoutées (lignée, reproduction, dons, refus Console virtuelle/GO/Let’s Go/remakes/clonés, glitch) ; fiches Deoxys RFVF, Mew Émeraude « À vérifier », Celebi Cristal liste C. Test `node tests/reglement-banque-glitch.cjs` réussi, rendu mobile contrôlé localement ; aucun workflow modifié. PR #8 fusionnée dans explorateur-refonte-v2 (b2eec15) après correction de la minuterie (verify-acquisition), « 00 - Vérification PokéSpheria » verte avant et après fusion ; rendu validé par l’utilisateur sur aperçu. Suite : intégration dans main avec la validation finale de la refonte (PS-002, PS-006). |

| PS-042 | Utilisateur / 2026-12-06 | Intégration de la refonte dans main | PR vers main en cours | Demandé après validation graphique sur aperçu. Tests « Internationalization checks » (déclenchés seulement par les PR vers main) corrigés : découpe du test de synchronisation de langue limitée à sa fonction, retour à l’accueil par la navigation de la refonte. Mise en ligne toujours conditionnée par POKESPHERIA_GRAPHIC_APPROVED et POKESPHERIA_ART_RIGHTS_CLEARED. |

## Reprise suivante
Vérifier le HEAD et les exécutions Actions de la branche, rechercher les éventuels journaux existants et réconcilier les statuts. Comparer les rendus aux maquettes validées, vérifier cartes et navigation, corriger les anomalies et enregistrer les preuves. Ne pas inventer de pourcentage de progression. Ne pas annoncer de synchronisation Dev Center avant vérification effective.


### PS-002 et PS-006 · 2026-12-14 · Validation graphique et demande de déploiement par l’utilisateur
Intégration des trois lots Lieux jusqu’à 2e7bf75 sur la base de main af06181. Les corrections TCG, Pocket et le réglage privé du serveur d’images sont conservés. Périmètre, données et limites dans docs/explorer-ps002.md. Les quatre aperçus PC et mobile ont été validés par l’utilisateur. Déploiement privé demandé, à contrôler sur le commit intégré. Les droits de diffusion publique et les protections de publication restent inchangés.

PS-006 · 2026-12-14 · Correction IA après intégration. Le contrôle smoke de 49279225502 identifiait la génération par son libellé complet. Séparateur rétabli dans le bouton. Scénario smoke exécuté en local avec succès, sans modifier le workflow. Vérifier la réexécution après fusion.


### PS-TCG · 2026-12-14 · Utilisateur · Refonte Cartes PC et mobile
Aperçus Lieux précédents validés par l’utilisateur. Nouvelle demande pour les cartes. Trois dos de cartes en SVG original intégrés à tcg-browser.js (foilArt), bureau à trois colonnes et bandeaux mobiles, thèmes clair et sombre, navigation par ères, habillage Pocket, retour aux collections. Aucune modification du stockage. Conserver les ajouts de main (serveur privé, variantes d’images, outils) lors de la future intégration.
Tests locaux Chromium sur la branche et sur une copie de main avec les mêmes modifications, 320, 390, 760 et 1440 px, recherche, quantités et navigation via tests/tcg-design.mjs. Smoke local réussi avec Pocket. Aperçus français hors production avec index du dépôt, collection vide. Prochaine action, validation graphique des nouveaux visuels Cartes avant intégration.

### PS-TCG · 2026-12-14 · Utilisateur · Identité Pokémon des cartes
Charte du module Cartes sur PC et mobile, bleu et noir en sombre, bleu et blanc en clair. Kyogre, Pikachu et Zacian sur les trois entrées. Motif Poké Ball en SVG, illustrations des ères, traitement bleu limité aux visuels de navigation. Provenance et empreintes des illustrations de prévisualisation dans docs/tcg-album-art.json. Ne pas publier les images sans droits vérifiés.
Tests locaux Chromium réussis à 320, 390, 760 et 1440 px, avec repli sans images et scénarios de quantité, recherche, retour et sauvegarde. Test smoke local réussi sur la base de main. Prochaine action, validation graphique avant intégration.

### PS-TCG · 2026-12-14 · Utilisateur · Logos des collections et des ères
Trois logos français et neuf logos de série vérifiés. Wizards, EX et Autres gardent leur illustration pour éviter de présenter une extension comme une ère. Repli automatique sur les illustrations si les logos sont indisponibles. Sources et empreintes dans docs/tcg-logos.json. Tests locaux réussis sur les deux thèmes et quatre largeurs, avec et sans logos, smoke compris. Étude des taux par booster menée séparément. Aperçus à valider avant intégration.

### PS-TCG · 2026-12-15 · Utilisateur · Taux et simulateur Pocket
Visuels des logos acceptés. Fiches Pocket enrichies avec estimation communautaire pour 4 450 cartes dans 58 boosters, comparaison et simulation de 1 à 10 000 ouvertures. Méthode et limites dans docs/pocket-odds.md. Les données de collection restent inchangées. Aucun taux Pocket transposé aux deux autres jeux.
Tests locaux réussis sur la branche et sur la base de main, Chromium de 320 à 1440 px, scénario smoke et tests de navigation Cartes. Validation visuelle et intégration à programmer. Aucun déploiement demandé.

### PS-TCG · 2026-12-15 · Utilisateur · Simulateurs physique et Live
Implémentés sur la branche de refonte. Estimations issues de Poké Life pour 2 036 références de 36 extensions anglaises, hypothèse de répartition uniforme par rareté. Méthode et reproduction dans docs/physical-odds.md. Live reste hypothétique avec saisie manuelle, sans reprise des taux physiques. Aucune sauvegarde modifiée par la simulation.
Tests Chromium tests/collector-odds.mjs de 320 à 1440 px, navigation Cartes et Pocket, smoke sur intégration locale réussis. Prochaine étape de validation graphique PC et mobile avant intégration. Vérifier les données Live officielles avant tout calcul automatique. Aucun déploiement.

### PS-TCG · 2026-12-15 · Validation utilisateur PC et mobile
Aperçus validés. Lot Cartes préparé depuis les six commits de refonte jusqu’à 687d709 sur la base de 4fc2d62, en conservant les ajouts récents de main. Tests locaux tcg-design, pocket-odds, collector-odds et smoke réussis. L’audit GitHub de 687d709 a réussi, Workers Builds en échec sans diagnostic détaillé accessible. Vérifier la publication privée séparément. Aucun changement de workflow ni de droits.

### PS-TCG · 2026-12-15 · Utilisateur · Retour Extensions et fiche flottante
Demande sur capture de l’album physique. Retour placé en haut à gauche avant les statistiques, logo centré indépendamment. Fiches physique, Live et Pocket en dialogue modal natif avec fond translucide, fermeture extérieure, bouton et Échap. La grille et les filtres restent montés. Tests locaux collector-odds, pocket-odds, tcg-design et smoke réussis de 320 à 1440 px. Aperçus à valider avant publication. Aucun changement de sauvegarde.

### PS-NAV · 2026-12-15 · Utilisateur · Modules au même niveau et fermeture des fiches
Cartes, TCG physique et Live deviennent des pages avec leurs propres adresses. L’accueil, le Living Dex, les cartes, les lieux, les objets et les jeux partagent la marque, le menu et les six raccourcis fixes. Les trois collections restent accessibles par Cartes.
Dernière instruction retenue après deux révisions de la demande. Retrait des boutons Enregistrer et Annuler des fiches. Fermeture par clic extérieur, Échap ou bouton de fermeture avec sauvegarde des modifications valides, sans passage automatique au Pokémon suivant. Conservation des restrictions Live. Pocket accepte la quantité dans la fiche. Les simulations restent temporaires.
Tests locaux module-navigation, collector-odds, pocket-odds, tcg-design, smoke et parcours visuel de Lieux réussis. Vérification du workflow global sur push des quatre branches déclarées et déclenchement manuel. Seul le test de position de la navigation évolue pour vérifier la visibilité après défilement. Aucune modification des déclencheurs, permissions ou conditions de déploiement. Validation des aperçus PC et mobile avant mise en ligne.

PS-NAV · 2026-12-15 · Correction IA après le contrôle i18n de la PR 46. Le retour par navigateModule('') actualise aussi le menu partagé. Le test passe par l’accueil puis choisit explicitement le Living Dex pour la recherche multilingue. Tests locaux i18n et navigation réussis. Vérifier la réexécution GitHub.

PS-NAV · 2026-12-15 · Utilisateur · Publication GitHub et application mobile
Validation graphique et publication de la PR 46 (a6b5352). Ancien cache v114 susceptible de conserver le script de navigation. Correctif v115 avec URL versionnée et revalidation des scripts, sans effacement des collections. Test local de mise à jour automatique sur Chromium mobile avec la version précédente, navigation hors ligne et conservation des trois sauvegardes. Vérifier les déploiements Pages et Workers. Aucune modification des droits ou des déclencheurs.

PS-OBJ · 2026-12-16 · Utilisateur · Refonte de l’Encyclopédie des objets, en attente de validation visuelle.
Jaune et noir ou jaune et blanc. Générations illustrées, jaquettes, sélecteurs repliables, recherche et retour à la liste. Informations Pokémon réservées au Living Dex. Illustration du sac originale en SVG intégrée dans index.html. Réutilisation des visuels existants du module Lieux. Aucun changement de sauvegarde. Tests Chromium tests/objets.mjs de 320 à 1440 px, navigation, cartes, cache et smoke réussis localement. Vérifier la CI et les aperçus avant intégration. Branche d’intégration séparée issue de main pour conserver le bandeau et les raccourcis communs sans écraser la branche historique divergente.

PS-JEUX · 2026-12-16 · Utilisateur · Refonte Jeux et consoles, en attente de validation graphique PC et mobile.
Violet inspiré de la Master Ball, progression par onglet, région compacte sur mobile, filtres, statistiques et sauvegardes repliables. Jaquettes françaises existantes et pictogrammes SVG originaux intégrés dans index.html en repli des images distantes. Aucun changement de catalogue, de format de sauvegarde ou de synchronisation. Tests Chromium tests/jeux.mjs de 320 à 1440 px, état complet, accessoires, quantité, persistance, export et réimportation sur données locales. Vérifier CI et aperçus avant intégration sur main.

PS-DEX · 2026-12-16 · Utilisateur · Refonte Living Dex, validation graphique en attente.
Thèmes rouge et blanc ou rouge et noir, compteur des espèces complètes, grille et fiches, génération et statut repliables. Choix du Dex dans le panneau de progression. Bandeau SVG original intégré dans index.html et illustrations existantes. Aucun changement de stockage, règles, formes obligatoires ou synchronisation. Tests Chromium tests/living-dex.mjs entre 320 et 1440 px, recherche, filtres, Shiny et formes. Intégration séparée issue de main avec navigation partagée et sauvegarde à la fermeture. Vérifier la CI et les aperçus PC et mobile avant publication.

PS-POCKET · 2026-12-16 · Utilisateur, poursuite de la refonte · validation graphique attendue.
TCG Pocket, bandeau bleu et cartes SVG originales intégrées, séries A/B/C et groupe spécial, sauvegardes repliables, logos existants avec codes en repli. Tests Chromium pocket-design (catalogue simulé puis 28 extensions de dist/sets.json de flibustier/pokemon-tcg-pocket-database), pocket-odds et module-navigation, de 320 à 1440 px. Aucun changement de stockage ni de probabilités. Contrôler la CI et les vues avant publication.

PS-POCKET · 2026-12-16 · Validation utilisateur et fusion #55 (43cff3b). Initiative de correction du test mobile suite au run 49919563157. Déplier Sauvegardes avant de tester le téléchargement, puis vérifier export et réimportation comme auparavant. Aucun changement de déclencheur ni de condition de publication. Vérifier le nouveau run global et la publication Cloudflare.

PS-LIVE · 2026-12-16 · Utilisateur, suite de la refonte · validation graphique attendue.
TCG Live PC/mobile, bandeau bleu SVG intégré, logos des ères et recherche des extensions par code ou nom. Le catalogue français contient 100 extensions candidates et aucune vérifiée. Elles restent hors progression. Aucun changement de classification, stockage ou synchronisation. URL du script versionnée dans index.html et sw.js. Chromium de 320 à 1440 px, tests tcg-live, tcg-design, collector-odds, module-navigation et mobile-update réussis. Vérifier la CI et les vues avant publication.

PS-SETTINGS · 2026-12-16 · Utilisateur, suite de la refonte · validation graphique attendue.
Paramètres et sauvegardes depuis l’accueil et le menu, préférences et compte, sélecteur pour cinq collections. Formats, contrôles et confirmations d’import conservés. Version de tcg-browser.js actualisée dans index.html et sw.js. Chromium de 320 à 1440 px, tests settings (dont restauration locale et réexport des cinq formats à 390 px), smoke, module-navigation, tcg-design et mobile-update réussis. Aucun accès aux comptes de production. Vérifier la CI et les vues avant publication.

PS-ACCUEIL · 2026-12-17 · Utilisateur, suite de la refonte puis regroupement des bandeaux et remplacement du menu par Paramètres · en attente de validation graphique.
Accueil avec logo existant, orbites et cinq pictogrammes SVG intégrés. Barre fixe unique avec réglages directs, logo, titre et apparence. Accès aux modules via les raccourcis fixes et les tuiles. Tests Chromium 320 à 1440 px, 9 routes, défilement, préférences, i18n, sauvegardes, tcg-design, mobile-update et smoke. Vérifier la CI et le PDF PC/mobile avant fusion.

PS-ACCUEIL · 2026-12-17 · Demande utilisateur, accès à Collection virtuelle depuis l’accueil.
Lien direct ./tcg-game/ après Cartes Pokémon, booster SVG original intégré, barre du bas inchangée. Test module-navigation réussi sur six configurations de 320 à 1440 px, avec chargement du module et retour. Validation graphique attendue avant fusion.

PS-ACCUEIL · 2026-12-17 · Suite utilisateur, accueil personnel sur la PR 60, validation visuelle attendue.
Carte Dresseur, reprise du dernier module ou Pokémon, raccourci virtuel dans la barre fixe, progression sur les données locales, trois objectifs, six badges, région et Pokémon du jour. Préférences locales séparées des collections. Test dashboard.mjs avec données fictives et module-navigation.mjs sur six configurations de 320 à 1440 px, i18n et mobile-update réussis. L’aperçu sans réseau utilise le numéro du compagnon. Les actualités externes, les animations du compagnon et la reprise détaillée de tous les modules restent à traiter. Vérifier CI et validation graphique avant fusion.

PS-ACTU · 2026-12-17 · Demande utilisateur · ps-actualites-auto · en cours sur actualites-automatiques. Audit 50030136982. Collecte des titres officiels, horaires UTC explicites, repli 72 h et tests isolés. Publication du JSON sur feed-public uniquement depuis main après intégration. Contrôler la collecte réelle et le rendu avant fusion.

PS-ACTU · 2026-12-17 · Suite utilisateur · collecte vérifiée sur le run 50034293860 (6 GO, 5 Z-A, 6 UNITE). Accueil personnalisable, filtres, contrôle des liens et retrait des cadeaux expirés. Tests PC/mobile avec annonces fictives. Les événements sont des annonces sans garantie de disponibilité. Vérifier la CI et le rendu. Aucun déploiement.

PS-ACTU · 2026-12-17 · Correction CI 50034507093. Ubuntu 24.04 compatible Chromium et tests visuels limités aux changements sur la branche pour ne pas dépendre de Playwright en exploitation. Vérifier la PR 63.

PS-ACTU · 2026-12-17 · Suite utilisateur. Audit temporaire des liens publics TCG et Pocket sur la branche de test, à retirer après sélection. Suivi prévu via les résultats GitHub Actions existants de Dev Center.

PS-ACTU · 2026-12-17 · Audit 50037384027. Pages JCC sans liens exploitables. Vérifier la salle de presse, les titres Pocket et les diagnostics en cas de panne partielle ou totale.

PS-ACTU · 2026-12-17 · Audit 50037603072. Ajout du calendrier JCC officiel en anglais (sans présumer une sortie française) et des annonces françaises Pocket. Filtre par source. Les erreurs remontent par l’état du workflow suivi par Dev Center, avec publication du repli si une seule source échoue. Vérifier les cinq sources et les six configurations.

PS-ACTU · 2026-12-17 · Suite utilisateur, branche de prévisualisation. Ajout du flux francophone communautaire Pokébip, distinct du calendrier officiel en anglais, avec exclusion Pocket/Live. Bouton Tout afficher et maintien du focus si le contenu ne change pas. Vérifier les liens et captures du flux réel sur six configurations avant validation graphique. Aucune modification des sauvegardes.

PS-ACTU · 2026-12-17 · Relecture des captures 50042671668, 26 liens contrôlés sur six formats. Grille limitée à trois colonnes pour les six cartes, filtres mobiles côte à côte. Masquage des éléments fixes uniquement lors de la capture isolée du bloc. Contrôler à nouveau les aperçus et les tests.

PS-ACTU · 2026-12-17 · Captures 50042958482. Le premier filtre tronquait son libellé à 320 et 390 px. Empilement sous 421 px, contrôle de largeur ajouté. Vérifier les captures isolées.

PS-ACTU · 2026-12-17 · Suite utilisateur, robustesse des actualités. Cache local des seuls titres et métadonnées validés, indépendant des collections, limité à 72 h depuis la collecte. Retour réseau, cadeaux expirés et données corrompues testés avec horloge simulée. Contrôler la CI et le reçu Dev Center avant validation graphique. Pas de publication.

PS-ACTU · 2026-12-17 · Suite utilisateur. Publication isolée de news.json sans changement de branche locale, refus du flux invalide ou entièrement indisponible, contrôle de la référence distante et détection des doublons. Tests Git locaux réussis sur dépôt éphémère. Vérifier la copie réelle en CI sur dépôt temporaire et le reçu Dev Center. La publication sur GitHub reste réservée à main après validation graphique.

PS-ACTU · 2026-12-17 · Suite utilisateur, contrôles après publication. Vérification HTTP anonyme de la même URL que l’accueil, CORS et comparaison exacte avec l’artefact, avec réessais pour la propagation. Surveillance séparée à 02 h 47, 08 h 47, 14 h 47 et 20 h 47 UTC sur main, alerte en cas de panne ou de source sans succès depuis 12 h. Simulations locales réussies, contrôler CI et reçu. La surveillance dépend de GitHub Actions et le premier contrôle peut précéder la première publication. Validation graphique et contrôle en production encore attendus.

PS-ACTU · 2026-12-17 · Premier démarrage. Seul un HTTP 404 avant toute création de feed-public durant les sept premières heures après intégration du collecteur sur main est signalé comme attente. Contrôle après publication inchangé. Vérifier les tests de supervision et le reçu Dev Center. Six captures remises en PDF à la demande de l’utilisateur, validation graphique en attente.

PS-ACTU · 2026-12-17 · Demande utilisateur de couleurs et images. Cartes illustrées par rubrique. Réemploi sans modification de assets/explorer/scenes.webp (atlas interne, SHA-256 9ad1fb4e0ee030f690328f2a6af37ad9436b5a2c77c4f8acd3375c124f897662), pictogrammes SVG originaux intégrés dans index.html. Contrôle du décodage et des icônes dans dashboard.mjs. Vérifier les rendus puis présenter en PDF avant validation, aucune mise en production.

PS-ACTU · 2026-12-17 · L’utilisateur valide les visuels illustrés PC et mobile présentés en PDF (b4910d6, run 50062398744). Première collecte dès intégration sur main puis toutes les six heures. Déclenchement sur les modifications de l’accueil et du collecteur uniquement, aucun déclenchement sur feed-public. Vérifier la publication du flux et le site public.

PS-ACTUS-RECENTES · 2026-12-17 · Demande utilisateur. Afficher la publication la plus récente en premier, toutes sources confondues, sans priorité par source ou cadeau. Dates de publication explicites des articles et listes, conservées en cache. Les dates absentes restent à la fin. Le pack Z-A du 30 septembre 2026 sert de cas de régression. Tests locaux réussis, vérifier les six formats et le flux publié.

PS-AGENDA-ACCUEIL · 2026-12-17 · Demande utilisateur. Trois rubriques automatiques et archives repliées, deux annonces par rubrique en aperçu. Réserver une place à la prochaine sortie JCC. Dates du calendrier officiel, textes JCC francophones et plages horaires locales Pokémon GO. Les cadeaux en UTC restent séparés des heures locales. Sorties disponibles pendant sept jours dans la rubrique en cours. Tester, produire les aperçus PDF et attendre validation avant fusion.

PS-AGENDA-ACCUEIL · 2026-12-17 · Première collecte contrôlée (50081730352, 35 annonces). Sélection de la prochaine sortie indépendamment de la langue, priorité au français à date identique. Vérification automatique de la carte visible, de la chronologie complète et du passage à l’état en cours puis aux archives.

PS-BOOSTER-CLUB · 17/12/2026 · Demande de Mickaël. Renommer la Collection virtuelle, revoir son interface JCC et Pocket, la déchirure, le retournement et le rangement des cartes. Proposition Booster Club sur branche dédiée. Sauvegardes, tirages et ressources inchangés. Tester les ouvertures par dix sur profils locaux vierges puis attendre validation PC/mobile avant fusion.

PS-BOOSTER-CLUB · 17/12/2026 · Utiliser Ubuntu 24.04 compatible avec Chromium après le contrôle 50151593498 et préciser les titres de collection. Vérifier le résultat en CI avant validation graphique.

PS-BOOSTER-CLUB · 17/12/2026 · Stabiliser les cibles tactiles animées, présenter les trois pochettes de départ Pocket et tester la séparation des sauvegardes. Vérifier le résultat en CI avant validation graphique.

PS-BOOSTER-CLUB · 17/12/2026 · Dégager la carte en paysage, sortir le badge du visuel, illustrer les ères et guider la première ouverture. Vérifier le résultat en CI avant validation graphique.

PS-BOOSTER-CLUB · 17/12/2026 · Demande de Mickaël. Booster Club • retirer Retour, harmoniser le thème framboise et conserver les pochettes Oracle de la sélection à l’ouverture. Tests des visuels privés par serveur simulé et validation des aperçus avant fusion.

PS-BOOSTER-CLUB · 17/12/2026 · Mickaël valide la maquette Bleu ciel PC/mobile. Appliquer le thème commun JCC et Pocket et assortir la tuile d’accueil. Vérifier la navigation, les animations, les sauvegardes et Oracle simulé sur la PR #76 avant publication. Le serveur privé réel reste hors réseau de test.

PS-BOOSTER-CLUB · 17/12/2026 · Correctif de test après la publication c73a5b7a. Le contrôle 50160834563 attendait encore .hero. Vérifier le lien des ères dans le nouveau bandeau, ainsi que la visibilité du sachet de tête pour dix boosters. Aucun changement de production.

PS-BOOSTER-CLUB · 17/12/2026 · Test 50161658226. Le parcours mobile arrivait dans l’album après avoir manqué le résumé. Attendre les libellés de chaque face pour les dix cartes et éviter les clics après disparition de la pile. Vérifier les quatre parcours sans modifier le module.

PS-BOOSTER-CLUB · 17/12/2026 · JCC passé sur les quatre formats du contrôle 50162792745. Aligner aussi le parcours Pocket sur le bandeau, les paramètres en haut et la mention de fiabilité présente sur le choix du sachet avant ouverture. Synchroniser les assertions sur chaque carte. Aucun changement de production.

PS-BOOSTER-CLUB-JCC-VISUELS · 17/12/2026 · Demande de Mickaël. Afficher les pochettes JCC côte à côte comme Pocket. Un choix par entrée du manifeste Oracle, édition et quantité indépendantes. Éprouver le deuxième visuel, les piles de 10 et 36 et les écrans de 320 à 1440 px. Attendre la validation graphique avant publication.

PS-BOOSTER-CLUB-JCC-VISUELS · 17/12/2026 · Sur le contrôle 50165498354 les 4 boosters sont bien en 2 rangées, mais le survol décale le sachet mesuré. Mesurer les emplacements fixes. Ajuster les deux rangées en hauteur sur mobile.

PS-BOOSTER-CLUB-JCC-VISUELS · 18/12/2026 · Validation utilisateur PC/mobile, PR #80 publiée (Workers 155013550042). Correction suite au contrôle 50259220764 après fusion : les huit parcours passent mais la restauration involontaire de preserve-3d produit 162 couches pour dix boosters. Rétablir exactement les règles de 95bfb13 pour incliner uniquement pendant le geste, conserver la grille JCC validée. Vérifier le budget graphique sans changer les seuils.

PS-BOOSTER-CLUB-EDITIONS · 18/12/2026 · Demande utilisateur. Progression par édition et par variante, quantités et favoris par clé existante. Cartes hors booster signalées. Le catalogue ne garantit pas les scans par édition. Afficher la sélection du tirage et accepter les références privées explicites. Vérifier les tests sur profil temporaire et faire valider les aperçus avant publication.

PS-BOOSTER-CLUB-EDITIONS · 18/12/2026 · Contrôle 50265836491. Ajuster la fiche mobile pour tenir dans le dialogue, attendre le décodage des visuels et tester des références par édition sur serveur simulé. Recontrôler le PDF.

PS-BOOSTER-CLUB-TIRAGE-MANUEL · 18/12/2026 · Demande utilisateur. Supprimer le résumé automatique des lots JCC et utiliser la pile de Pocket avec compteur et choix de passer. Préserver la préférence explicite de passage des animations, le tirage et les sauvegardes. Vérifier 10 et 36 sur PC et mobile, puis présenter les aperçus.

PS-BOOSTER-CLUB-TIRAGE-MANUEL · 18/12/2026 · Contrôle 50271690127. Les quatre lots sont passés, erreur de chargement sur le parcours général mobile clair. Attendre la vue avant deux rechargements de préparation et tracer les requêtes échouées. Garder le rechargement pendant la scène et la vérification des erreurs JS.

PS-JCC-SCANS-EDITIONS · 18/12/2026 · Signalement utilisateur sur Magnéton 9. Premier lot partiel de 32 scans, 10 extensions. Métadonnées uniquement dans Git, contrôle visuel par clé, aucun changement des sauvegardes. Retirer la mention sans ombre déduite automatiquement de la première édition. Tests locaux ordinateur et mobile réussis. Vérifier CI, contrôles Oracle et validation graphique avant toute intégration.

PS-JCC-SCANS-EDITIONS · 18/12/2026 · Demande utilisateur sur les contrastes. 8 visuels de 670 px utiles ou plus, vérification du tampon sur chaque exemplaire, cadrage CSS sans modification des originaux et référence antérieure conservée lorsque disponible. Tests locaux sur PC et mobile réussis. Vérifier transfert privé, CI et aperçu comparatif avant intégration.

PS-CARTES-SCANS-EDITIONS · 18/12/2026 · Demande utilisateur. Partager le manifeste entre Cartes et Booster Club. Sélecteur pour le visuel seulement, conservation des quantités et de la langue. 103 nouvelles références Set de Base, dont 8 à améliorer et Pikachu 58 exclu du lot faute de concordance. Tests locaux PC/mobile sur profil isolé. Vérifier CI, transfert Oracle sans écrasement et validation du PDF avant publication.

PS-CARTES-SCANS-EDITIONS · 18/12/2026 · Contrôle du n° 58. 104 nouveaux visuels dont un réservé au module physique. 102 premières éditions sur 102 dans Cartes, 101 sur 102 dans Booster Club. Tests locaux sur deux tailles et contrôle de séparation des variantes. Attendre accord graphique et transfert privé.

PS-CARTES-SCANS-EDITIONS · 18/12/2026 · CI 50303081677, décodage anticipé de Pikachu sur mobile. Attendre la visibilité et le chargement du scan avant de contrôler la vignette et son URL. Relancer le parcours complet.

PS-BOOSTER-CLUB-PROMOS · 18/12/2026 · Demande utilisateur. Une seule carte centrée pour les promos Pocket, y compris par lot de dix. Adapter aussi les autres tailles sans toucher aux tirages ni aux sauvegardes. Dix parcours locaux validés, Promo-A/B/C, A1 et Set de Base sur PC et mobile. Proposition à discuter pour les 93 promos hors booster. Attendre la CI et la validation graphique avant publication. Le suivi des scans reste à Claude.

PS-BOOSTER-CLUB-PUZZLES · 02/01/2027 · Demande de Mickaël. Remplacement des énigmes par des puzzles rejouables, extension complète et un gain par partie. Recyclage et effets différés. Contrôles locaux réussis sur 93 références Pocket et 54 JCC, six parcours Chromium et dix ouvertures. Voir docs/booster-club-mysteres.md. Mew antique sans visuel. Contrôler CI, reprise Supabase sur compte de test, dates imprécises et visuels PC/mobile avant publication. Dev Center gh-8296514585.
