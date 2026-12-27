---
name: installer
description: Installe ou répare le socle du harnais vidéo sur cette machine (dépendances à versions fixées, Chrome sans interface), puis rend et contrôle le film de bienvenue de 5 secondes qui prouve que tout fonctionne. À utiliser à la première installation, après une mise à jour du plugin, ou quand un rendu échoue pour une raison d'environnement.
disable-model-invocation: true
allowed-tools: Bash(node *)
---

# Installer le socle du harnais vidéo

Le socle est le même pour tout le monde et ne pose aucune question. Il demande Node.js 22 ou plus et ffmpeg ; tout le reste s'installe dans le dossier du client (`~/.harnais-video/`), jamais en global.

Suivre ces étapes dans l'ordre, et s'arrêter à la première qui échoue.

## 1. Diagnostic

```
node "${CLAUDE_PLUGIN_ROOT}/checks/diagnostic.mjs"
```

- Si `Node.js`, `npm`, `ffmpeg` ou `ffprobe` est marqué `MANQUE` : afficher à la personne la commande indiquée sous la ligne, expliquer en une phrase ce qu'elle installe, et **attendre son accord** avant de la lancer. Ces outils s'installent au niveau du système ; ne jamais les installer sans accord.
- `HyperFrames` et `Chrome` marqués `MANQUE` sont normaux à la première installation : l'étape 2 les règle.
- Une ligne `ALERTE` n'empêche pas de continuer ; la signaler.

## 2. Dépendances du harnais

```
node "${CLAUDE_PLUGIN_ROOT}/lib/installer-deps.mjs"
```

Installe HyperFrames, Tone.js et GSAP à versions fixées dans `~/.harnais-video/deps/`, puis trouve Chrome (ou télécharge un Chrome sans interface s'il n'y en a pas). Annoncer avant de lancer : environ 300 Mo, une à deux minutes.

## 3. Film de bienvenue

```
node "${CLAUDE_PLUGIN_ROOT}/lib/bienvenue.mjs"
```

Fabrique un film de 5 secondes avec les briques fournies, contrôle l'image et le son, et prépare une relecture. Chaque ligne est `OK` ou `ÉCART`.

- Tout est `OK` : dire que le socle fonctionne et donner le chemin du MP4 pour que la personne le regarde.
- Une ligne `ÉCART` : la citer telle quelle, relancer le diagnostic de l'étape 1, et ne pas déclarer le socle installé. Ne pas modifier le film de bienvenue pour le faire passer.

## Compte rendu

Terminer par trois lignes au plus : ce qui a été installé, le résultat du film de bienvenue, et la prochaine commande à utiliser.
