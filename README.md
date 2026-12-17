# Harnais vidéo

Un plugin Claude Code pour produire des vidéos motion de 5 à 90 secondes, avec pour seul abonnement celui de Claude.

Claude ne génère pas de vidéo : il écrit le code qui dessine chaque image, [HyperFrames](https://github.com/heygen-com/hyperframes) rend ce code en MP4, et des contrôles automatiques vérifient l'image et le son avant que vous regardiez le résultat. Quatre portes vous laissent valider avant chaque étape chère.

> Version 0.7.0 : socle complet, habillage de marque, relecture à froid, correction automatique du son, trois niveaux d'accompagnement dont un mode autonome, et deux options, la voix de synthèse et les sous-titres. Vérifié sur macOS ; la vérification Windows passe par GitHub Actions.

Pour faire un film : [docs/guide-client.md](docs/guide-client.md).

## Ce qu'il faut avant d'installer

| Outil | Mac | Windows |
|---|---|---|
| Claude Code | abonnement Claude | abonnement Claude |
| Node.js 22 ou plus | `brew install node` | `winget install OpenJS.NodeJS.LTS` |
| ffmpeg | `brew install ffmpeg` | `winget install Gyan.FFmpeg` |
| Git | fourni avec macOS | `winget install Git.Git` |

Le dépôt est privé : git doit être connecté à votre compte GitHub (`gh auth login`, puis `gh auth setup-git`).

## Installer

Dans Claude Code :

```
/plugin marketplace add JackInTheMox/harnais-video
/plugin install harnais-video@harnais-video
/harnais-video:installer
```

La dernière commande installe les dépendances du harnais dans `~/.harnais-video/` (rien en global), puis crée, contrôle et rend un film de bienvenue de 5 secondes. S'il passe, le socle fonctionne sur votre machine.

Pour mettre à jour : `/plugin marketplace update harnais-video`, puis `/harnais-video:installer`.

## Commandes

| Commande | Rôle |
|---|---|
| `/harnais-video:installer` | Installe ou répare le socle, rend le film de bienvenue |
| `/harnais-video:nouveau-film <nom>` | Crée le dossier d'un film (formats 16:9, 9:16, 1:1) |
| `/harnais-video:porte <1-4> <ok\|refus> [motif]` | Enregistre la décision d'une porte |
| `/harnais-video:option <lister\|ajouter\|retirer> [nom]` | Gère les options |
| `/harnais-video:accompagnement [guide\|standard\|autonome]` | Règle le niveau d'accompagnement |
| `/harnais-video:habillage <verifier\|choisir\|retirer\|etat> [dossier]` | Emploie la marque d'une entreprise |

Les autres skills se chargent seuls selon l'étape : `production` (le déroulé), `brief-motion`, `regles-motion`, `timeline`, `controle-rendu`, `revue-planche`, `relecture-a-froid`, `voix-script`, `sous-titres`.

## Comment ça marche

Un film est un dossier de données. La méthode, les contrôles et les scripts restent dans le plugin : une mise à jour profite à tous les films.

```
mon-film/
├─ brief.md          la demande, en sept blocs
├─ look.json         couleurs, polices, tailles : la seule source du style
├─ timeline.json     format, tempo, scènes en mesures, tenues : la seule source du temps
├─ compositions/     une scène par fichier
├─ audio/bande.js    la bande-son, écrite en Tone.js
├─ journal.md        état, décisions, écarts ouverts, prochaine action
├─ reports/          un rapport d'écarts par itération
├─ logs/             journal d'événements, écrit par les hooks
├─ renders/          brouillon et rendu final
└─ livraison/        MP4, affiche, planche contact, dernier rapport, sous-titres .srt
```

`index.html` et `harnais/` sont dérivés de `look.json` et `timeline.json` : ils ne se modifient pas à la main.

### Les contrôles

| Boucle | Déclencheur | Ce qu'elle vérifie |
|---|---|---|
| Garde de pré-rendu | Hook avant toute commande de rendu | Déterminisme, couleurs et polices en dur, polices interdites, caractères absents de la police, lint. Le rendu est bloqué tant qu'un écart reste. |
| Images clés | Fin d'écriture d'une scène | Texte hors cadre ou superposé, contraste, temps de lecture ; planches à lire |
| Relecture à froid | Avant la porte 3 | Un sous-agent qui n'a vu ni le code ni la conversation relit les planches contre le brief : contenu manquant, élément refusé, texte illisible, idée qui ne passe pas |
| Correction du son | Dans le rendu final | Volume et pic vrai ramenés dans la norme par ffmpeg (gain, limiteur si besoin), sans réencoder l'image et sans solliciter l'agent |
| Rendu complet | Hook après le rendu final | Format, coupes sur les temps, images noires ou figées, volume, pic vrai, silences, déterminisme |

Chaque contrôle écrit un rapport qui ne montre que les écarts, avec leur valeur au seuil : « Coupe à l'image 153 : 33 images de retard sur la mesure 2,00 (≈ 1100 ms) ».

### Les portes

1. **Brief** — la demande et les valeurs par défaut.
2. **Look** — une variante parmi trois.
3. **Animatique** — la planche contact et un brouillon vidéo, avant le rendu final.
4. **Visionnage** — le film fini, puis la livraison.

La porte 3 n'est validée qu'après la relecture à froid ; la personne peut passer outre, avec un motif. Le rendu final est refusé tant que la porte 3 n'est pas validée. Deux refus de suite à la même porte arrêtent l'agent.

### Niveau d'accompagnement

| Mode | Ce qui change |
|---|---|
| `guide` | L'agent annonce chaque étape et explique chaque écart en mots simples. |
| `standard` | Par défaut : l'agent travaille seul entre les quatre portes. |
| `autonome` | Après la porte 1, l'agent enchaîne jusqu'au film fini. La porte 2 (look) est validée par l'agent, qui écrit pourquoi ; la porte 3 (animatique) par le harnais, si les images clés et la relecture à froid sont sans écart bloquant. Les portes 1 et 4 restent à la personne, qui voit à la porte 4 ce qui a été décidé sans elle. |

Le réglage vaut pour tous les films ; un film peut fixer le sien avec `"accompagnement"` dans `timeline.json`.

## L'habillage : votre marque, à part

Le harnais ne contient aucune marque. La vôtre tient dans un dossier, rangé où vous voulez :

```
mon-habillage/
├─ habillage.json    nom et version
├─ look.json         couleurs, polices, tailles
├─ lexique.json      facultatif : prononciation des sigles
├─ consignes.md      facultatif : règles de la marque, lues par l'agent
└─ assets/           facultatif : polices .woff2, logos
```

Copiez `habillages/modele/`, remplacez les valeurs, puis :

```
/harnais-video:habillage choisir <dossier>
```

Les prochains films partent de cette marque. Elle est copiée dans chaque film : un film ancien ne change pas quand l'habillage change.

### Une déclinaison pour une entreprise

Une entreprise peut cloner ce dépôt sur son propre serveur et y ajouter sa marque, sans changer une ligne de code : un dossier dans `habillages/`, un fichier `entreprise.json` (`{ "habillage": "habillages/ma-marque" }`), et un nom de catalogue différent dans `.claude-plugin/marketplace.json`. Ses collaborateurs ont alors la marque par défaut, et le dépôt continue de recevoir les mises à jour d'ici par un simple `git merge`.

## Options

Le socle suffit pour des films motion avec un son généré par le code. Le reste s'ajoute une option à la fois.

| Option | Pour quel besoin | Installe | État |
|---|---|---|---|
| `voix-synthese` | Explicatifs narrés, en français | Kokoro dans un environnement Python isolé, un modèle Whisper ; environ 1 Go ; demande Python 3 | Disponible |
| `sous-titres` | Films vus sans le son, réseaux sociaux, accessibilité | Rien de plus ; demande `voix-synthese` | Disponible |
| Clonage de voix | Faire parler une personne réelle, avec son consentement écrit | — | À venir |
| Musique fournie ou générée | Monter sur une piste existante, musique réaliste | — | À venir |
| 3D réaliste | Scènes rendues dans Blender | — | À venir |

```
/harnais-video:option ajouter voix-synthese
```

L'option est installée dans `~/.harnais-video/options/`, vérifiée, puis testée sur une phrase. Avec une voix, trois contrôles s'ajoutent : chaque réplique dit bien son texte, aucune ne déborde, et la voix domine la musique d'au moins 10 LU. La musique baisse d'elle-même pendant que la voix parle.

Avec `sous-titres`, le texte des répliques s'affiche en blocs courts calés sur la voix, et sort aussi en fichier `.srt` à la livraison. Le contrôle vérifie que le texte affiché est celui qui est dit, que chaque bloc tient en deux lignes et se lit à 20 caractères par seconde au plus, et qu'aucun ne sort du cadre.

## Ce qui est installé, et où

| Emplacement | Contenu |
|---|---|
| Le plugin | Skills, hooks, contrôles et scripts. Mis à jour avec le plugin. |
| `~/.harnais-video/deps/` | HyperFrames, Tone.js et GSAP, à versions fixées. |
| `~/.harnais-video/options/` | Les options ajoutées, chacune dans son dossier. |
| `~/.harnais-video/profil.json` | Version du socle, options actives, niveau d'accompagnement. |
| `~/.harnais-video/bienvenue/` | Le film de bienvenue rendu sur votre machine. |

HyperFrames est lancé sans télémétrie ni mise à jour automatique. Le rendu se fait sans réseau : GSAP et les polices sont servis en local.

## Films d'exemple

`exemples/` contient les sources de quatre films : `bienvenue` (5 s), `titre` (9 s, un carton-titre), `lancement` (22 s, cinq scènes) et `explicatif` (30 s, avec voix). Les trois derniers servent de films de référence pour étalonner les seuils.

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
