# Harnais vidéo

Un plugin Claude Code pour produire des vidéos motion de 5 à 90 secondes, avec pour seul abonnement celui de Claude.

Claude ne génère pas de vidéo : il écrit le code qui dessine chaque image, [HyperFrames](https://github.com/heygen-com/hyperframes) rend ce code en MP4, et des contrôles automatiques vérifient l'image et le son avant que vous regardiez le résultat.

> État : version 0.1.0, en construction. Le socle s'installe et rend son film de bienvenue. La création de films (`/harnais-video:nouveau-film`), les contrôles complets et les portes de validation arrivent dans les versions suivantes.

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
/plugin marketplace add <compte>/<depot>
/plugin install harnais-video@harnais-video
/harnais-video:installer
```

La dernière commande installe les dépendances du harnais dans `~/.harnais-video/` (rien en global), puis rend et contrôle un film de bienvenue de 5 secondes. S'il passe, le socle fonctionne sur votre machine.

## Ce qui est installé, et où

| Emplacement | Contenu |
|---|---|
| Le plugin | Skills, contrôles et scripts. Mis à jour avec le plugin. |
| `~/.harnais-video/deps/` | HyperFrames et Tone.js, à versions fixées. |
| `~/.harnais-video/profil.json` | Version du socle, options actives, niveau d'accompagnement. |
| `~/.harnais-video/bienvenue/` | Le film de bienvenue rendu sur votre machine. |

HyperFrames est lancé sans télémétrie ni mise à jour automatique.

## Développer le harnais

```bash
claude --plugin-dir .
```

```bash
node checks/diagnostic.mjs
```

```bash
node lib/bienvenue.mjs
```

Tous les scripts sont en Node, sans shell ni Python, pour tourner à l'identique sur Mac et Windows.

## Licences des composants

HyperFrames : Apache-2.0. Tone.js : MIT. GSAP : licence standard gratuite. Police Outfit du film de bienvenue : SIL Open Font License 1.1.
