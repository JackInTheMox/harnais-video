# Harnais vidéo

[English version](README.en.md)

Un plugin Claude Code pour produire des vidéos motion de 5 secondes à 6 minutes, avec pour seul abonnement celui de Claude.

[![Le film de démonstration : des règles graduées enferment le mot « film », puis tombent ; il se met à danser sur la seule règle gardée, celle qui protège](docs/demo/harnais-video.gif)](docs/demo/harnais-video.mp4)

*Ce film a été réalisé avec le harnais, à partir d'un brief. [Le voir avec le son](docs/demo/harnais-video.mp4).*

Claude est le réalisateur : il choisit l'histoire, le dessin, le rythme, la musique et ses outils. Le harnais ne lui dit pas comment faire un bon film. Il tient ce qui vous protège : votre brief, votre charte, la vérité, la lisibilité, les normes du son, et votre accord final.

> Depuis la version 0.8.0, le mode libre remplace l'ancien déroulé en scènes imposées. Un film fait avec la version 0.7 ou plus ancienne ne se rend plus avec celle-ci. Voir le [journal des changements](CHANGELOG.md).

Pour faire un film : [docs/guide-client.md](docs/guide-client.md).

## Ce qu'il faut avant d'installer

| Outil | Mac | Windows |
|---|---|---|
| Claude Code | abonnement Claude | abonnement Claude |
| Node.js 22 ou plus | `brew install node` | `winget install OpenJS.NodeJS.LTS` |
| ffmpeg | `brew install ffmpeg` | `winget install Gyan.FFmpeg` |
| Git | fourni avec macOS | `winget install Git.Git` |

## Installer

Dans Claude Code :

```
/plugin marketplace add JackInTheMox/harnais-video
/plugin install harnais-video@harnais-video
/harnais-video:installer
```

La dernière commande installe les dépendances du harnais dans `~/.harnais-video/` (rien en global), puis fabrique et contrôle un film de bienvenue de 5 secondes. S'il passe, le socle fonctionne sur votre machine.

Pour mettre à jour : `/plugin marketplace update harnais-video`, puis `/harnais-video:installer`.

## Commandes

| Commande | Rôle |
|---|---|
| `/harnais-video:installer` | Installe ou répare le socle, fabrique le film de bienvenue |
| `/harnais-video:nouveau-film <nom>` | Crée le dossier d'un film (formats 16:9, 9:16, 1:1) |
| `/harnais-video:ebauches <sujet>` | Facultatif : trois ébauches muettes d'environ 8 secondes, pour trouver l'histoire avant le film |
| `/harnais-video:porte <brief\|film> <ok\|refus> [motif]` | Enregistre votre décision |
| `/harnais-video:option <lister\|ajouter\|retirer> [nom]` | Gère les options |

Les autres skills se chargent seuls : `production` (le déroulé), `mise-en-scene` et `style-visuel` (deux bibliothèques où Claude peut puiser une façon de raconter et une façon de dessiner), `briques`, `relecture-a-froid`, `affiner` (améliorer un film fini, en cherchant d’abord ce qui le limite en entier), `voix-script`, `sous-titres`.

## Comment ça marche

| Étape | Qui décide |
|---|---|
| 1. Le brief | Vous |
| 2. Le film | Claude, librement |
| 3. Le contrôle et la relecture à froid | Un programme, puis un agent qui n'a rien vu du travail |
| 4. Le visionnage | Vous |

```
mon-film/
├─ brief.md       votre demande, en sept blocs
├─ sources/       documents et images dont le film peut se servir
├─ film.json      format, durée, charte, passages voulus
├─ atelier/       le travail de Claude, à sa façon
├─ film.mp4       le film
├─ journal.md     état, décisions, comment refaire le film
├─ reports/       un rapport par contrôle ou relecture
├─ logs/          journal d'événements, sans contenu du film
└─ livraison/     MP4, affiche, planche contact, dernier contrôle, sous-titres .srt
```

### Ce qui est vérifié

Le contrôle part seul dès que `film.mp4` change après une commande, quel que soit l'outil qui l'a fabriqué.

| Sujet | Bloque | Conseille |
|---|---|---|
| Format et durée | Dimensions, cadence, film hors de 5 s à 6 min | Durée loin de la demande |
| Image | Image noire imprévue, plus de 5 s figées | Plus de 2 s figées |
| Flashs | Une large zone qui clignote plus de trois fois par seconde (norme d'accessibilité WCAG, hors flashs rouges) | |
| Charte, si elle est donnée | Teinte étrangère sur 0,5 % de l'image ou plus | Trace de couleur étrangère, police hors charte citée dans le code |
| Son | Piste absente, volume ou pic hors norme malgré la correction automatique | Plus de 2 s de silence |
| Relecture à froid | Promesse absente des sources, contenu faux ou manquant, élément refusé, texte illisible | Trop de choses à lire à la fois, style qui gêne le message, composition, clarté |

La relecture à froid passe par une session neuve de Claude Code, qui ne reçoit ni vos messages ni votre mémoire. Elle compte dans votre abonnement. Si la commande `claude` est introuvable, un sous-agent la remplace et Claude vous le dit.

Chaque contrôle indique aussi quels gestes forts de l'image tombent sans aucun son, pour information.

Le rapport dessine aussi la courbe de tension du film, image et son. Si le film raconte un changement, il compare l'avant et l'après, et le relecteur dit s'il les perçoit sans lire les textes.

Il simule enfin le parcours du regard : où le film fait courir l'œil, et où il le laisse se poser. C'est une information, jamais une note : un regard dispersé peut servir la tension, un regard posé le calme.

Un film à plusieurs parties est découpé en chapitres et en passages. Chaque partie a sa propre boucle d'amélioration, puis le film entier a la sienne.

Le relecteur reçoit aussi une image du rythme : une case par seconde, où ce qui a bougé est en couleur et le reste en gris. Elle ne donne que des conseils.

Chaque contrôle fabrique aussi une vue du film à la taille d'un téléphone. Claude doit l'ouvrir et agrandir ce qui s'y lit mal, avant la relecture.

Le volume et le pic du son sont corrigés seuls, sans réencoder l'image. Un passage noir, figé ou silencieux voulu se déclare dans `film.json`, avec sa raison.

**Ce qui n'est pas vérifié :** la beauté, la musique et le mouvement. Aucun contrôle n'écoute ni ne regarde le film bouger. C'est le rôle du visionnage. Les polices sont cherchées dans le code, pas lues à l'image.

### Améliorer un film déjà fini

Si le film vous plaît mais peut être meilleur, Claude vérifie d'abord que l'histoire se comprend. Sinon, c'est elle qu'il faut revoir, pas la finition. Ensuite, il cherche ce qui limite le plus le film entier, corrige cette seule cause et vous montre l'avant et l'après, sans dire lequel est lequel. Vous choisissez. La boucle s'arrête dès que vous préférez l'ancien ou ne voyez pas de différence. Aucune version n'est perdue.

### Pourquoi ce choix

Sur trois sujets, la personne qui a commandé les films a comparé à l'aveugle un film fait librement et des films existants, dont un fait avec l'ancien harnais. Elle a préféré le film libre les trois fois. Un quatrième film, libre mais avec sa charte imposée, lui a autant plu. C'est peu : une seule personne, et l'ancien harnais n'était en jeu que sur un sujet.

## Options

Le socle suffit pour un film sans voix. Le reste s'ajoute une option à la fois.

| Option | Pour quel besoin | Installe | État |
|---|---|---|---|
| `voix-synthese` | Explicatifs narrés, en français | Kokoro dans un environnement Python isolé, un modèle Whisper ; environ 1 Go ; demande Python 3 | Disponible |
| `sous-titres` | Films vus sans le son, réseaux sociaux, accessibilité | Rien de plus ; demande `voix-synthese` | Disponible |
| Clonage de voix | Faire parler une personne réelle, avec son consentement écrit | — | À venir |
| Musique générée par un modèle | Musique réaliste | — | À venir |
| 3D réaliste | Scènes rendues dans Blender | — | À venir |

```
/harnais-video:option ajouter voix-synthese
```

L'option est installée dans `~/.harnais-video/options/`, vérifiée, puis testée sur une phrase. Avec une voix, trois contrôles s'ajoutent : chaque réplique dit bien son texte, aucune ne déborde, et la voix domine le reste du son d'au moins 10 LU.

Avec `sous-titres`, le texte des répliques est découpé en blocs courts calés sur la voix. Il sort en fichier `.srt`, et en données que Claude dessine dans le film. Le contrôle vérifie que le texte est celui qui est dit et qu'il se lit à 20 caractères par seconde au plus.

## Ce qui est installé, et où

| Emplacement | Contenu |
|---|---|
| Le plugin | Skills, hooks, contrôles et scripts. Mis à jour avec le plugin. |
| `~/.harnais-video/deps/` | HyperFrames, Tone.js et GSAP, à versions fixées. |
| `~/.harnais-video/options/` | Les options ajoutées, chacune dans son dossier. |
| `~/.harnais-video/profil.json` | Version du socle, options actives. |
| `~/.harnais-video/bienvenue/` | Le film de bienvenue rendu sur votre machine. |

HyperFrames (image) et Tone.js (son) sont des briques fournies, pas des obligations. Elles tournent sur Mac et Windows. HyperFrames est lancé sans télémétrie ni mise à jour automatique.

## Développer le harnais

```bash
claude --plugin-dir .
```

```bash
node --test "tests/*.test.mjs"
```

```bash
node lib/bienvenue.mjs
```

Tous les scripts sont en Node, sans shell ni Python, pour tourner à l'identique sur Mac et Windows. Les hooks sont déclarés en forme `command` + `args`, sans shell.

Les écarts entre cette version et la spécification d'origine sont dans [docs/ecarts-spec.md](docs/ecarts-spec.md).

## Licences des composants

HyperFrames : Apache-2.0. Tone.js : MIT. Kokoro : Apache-2.0. Whisper : MIT. GSAP : licence standard gratuite (interdit de construire un outil visuel d'animation concurrent de Webflow ; l'usage dans un film est libre). Police Outfit : SIL Open Font License 1.1.
