# Inventaire du serveur d'images privé (Oracle, `/srv/pokespheria`)

Étape PS-TCGV-P2.4. Inventaire **en lecture seule**, le 16/12/2026, par l'agent Dev Center de la machine Oracle (actions `fs.list` et `files.inventory`, niveau 1) : aucun fichier créé, déplacé ni supprimé pour cet inventaire. Les tailles sont celles renvoyées par l'agent (1 Go = 10⁹ octets). L'adresse privée du serveur n'est pas écrite dans ce dépôt public.

## Dossiers de premier niveau

| Dossier | Fichiers | Taille | Contenu |
|---|---:|---:|---|
| `originals/` | 184 367 | 44,22 Go | Copies privées d'origine (images), par module |
| `optimized/` | 255 837 | 16,95 Go | Versions optimisées servies par Nginx sous `/images/...` |
| `downloads/` | 1 069 | 5,38 Go | Archives et dépôts téléchargés (dont 6 fichiers `.part` et 20 fichiers vides) |
| `manifests/` | 158 | 127,2 Mo | Manifestes SHA-256 et inventaires JSON |
| `devcenter-transfers/` | 3 | 13,3 Mo | Fichiers reçus par le relais Dev Center et fichiers de contrôle |
| `logs/` | 40 | 11,8 Mo | Journaux des scripts de copie |
| `scripts/` | 64 | 0,3 Mo | Scripts Python de copie (avec fichiers `.lock`, `.bak` et `__pycache__`) |
| `devcenter-essai-p11/` | 1 | 9 octets | Fichier d'essai de l'agent Dev Center |

## Images optimisées (`optimized/`)

| Sous-dossier | Fichiers | Taille |
|---|---:|---:|
| `pokeapi/` | 215 549 | 15,06 Go |
| `tcg/` | 39 801 | 1,77 Go |
| `tcg-live/` | 460 | 0,01 Go |
| `regions/` | 15 | 0,01 Go |
| `consoles/` | 12 | 0,10 Go |
| `games/`, `items/`, `logos/`, `maps/`, `pokemon/`, `shiny/`, `tcg-pocket/` | 0 | — |

## Images d'origine (`originals/`)

| Sous-dossier | Fichiers | Taille |
|---|---:|---:|
| `pokeapi/` | 107 769 | 28,77 Go |
| `tcg/` | 44 922 | 4,49 Go |
| `tcg-pocket/` | 16 559 | 0,93 Go |
| `maps/` | 9 527 | 5,44 Go |
| `games/` | 2 202 | 1,29 Go |
| `tcg-live/` | 1 676 | 0,09 Go |
| `logos/` | 709 | 0,20 Go |
| `consoles/` | 561 | 2,86 Go |
| `characters/` | 348 | 0,08 Go |
| `accessories/` | 79 | 0,03 Go |
| `regions/` | 15 | 0,04 Go |
| `items/`, `pokemon/`, `shiny/` | 0 | — |

## Détail TCG (`tcg/`)

| Sous-dossier | `optimized/tcg` | `originals/tcg` | Utilisé par le jeu PS-TCGV |
|---|---:|---:|---|
| `boosters/` | 519 WebP (46,3 Mo) | 519 PNG (484,1 Mo) | Oui : vrais boosters (Poképédia, copie privée) |
| `logos/` | 12 WebP (0,2 Mo) | 12 PNG (9,6 Mo) | Oui : logos d'ères et d'extensions manquants |
| `backs/` | 1 WebP (0,1 Mo) | 1 PNG (1,0 Mo) | Oui : dos des cartes |
| `tcgdex/` | 37 074 (708,2 Mo) | 37 074 (708,2 Mo) | Non (images de cartes du module TCG existant) |
| `pokemontcg-cdn/` | 1 145 (862,3 Mo) | 1 145 (862,3 Mo) | Non |
| `limitless/` | 454 (64,2 Mo) | 454 (64,2 Mo) | Non |
| `manuel/` | 594 (90,5 Mo) | — | Non |
| `ptcg-assets/` | 2 (0,5 Mo) | 4 341 (2 196,0 Mo) | Non |
| `pokeos/` | — | 1 239 (155,5 Mo) | Non |
| `fr/` | — | 137 (10,0 Mo) | Non |

Les copies du jeu sont contrôlées par `manifests/tcg/pokepedia-{boosters,logos,backs}-{optimized,originals}.sha256` (`manifest.verify` : 100 % conforme) et décrites par `manifests/tcg/pokepedia-visuals.manifest.json`.

## Observations (aucune action faite)

- `downloads/` contient 6 téléchargements interrompus (`.part`) et 20 fichiers vides.
- `scripts/` contient 5 sauvegardes `.bak`/`.bak2` et 14 verrous `.lock`.
- Ces fichiers ne concernent pas le jeu PS-TCGV ; leur nettoyage éventuel relève d'une décision de l'utilisateur.
