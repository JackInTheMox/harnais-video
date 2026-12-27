---
name: briques
description: Mode d'emploi des deux briques techniques fournies avec le harnais vidéo, HyperFrames pour l'image (une page HTML animée rendue en MP4) et Tone.js pour le son (un script rendu en WAV), et de leur assemblage avec ffmpeg. À utiliser pendant la fabrication d'un film quand on choisit ses outils, ou quand le film doit pouvoir être refait sur Mac et sur Windows. Facultatif.
allowed-tools: Bash(node *)
---

# Briques fournies

Elles sont installées, à versions fixées, et tournent sur Mac et Windows. Un autre outil de la machine convient aussi, y compris un moteur écrit pour le film. À savoir avant de choisir : ce qui est écrit en Swift ne se refait que sur un Mac.

## Image : HyperFrames

Une page HTML dont une timeline GSAP, en pause, dessine chaque instant.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/hf.mjs" render atelier -o atelier/image.mp4 --no-browser-gpu
```

- Modèle minimal qui marche : `${CLAUDE_PLUGIN_ROOT}/exemples/bienvenue/atelier/index.html`.
- La racine porte `data-composition-id`, `data-duration`, `data-fps`, `data-width`, `data-height`. La timeline va dans `window.__timelines["main"]`.
- GSAP est dans `~/.harnais-video/deps/node_modules/gsap/dist/gsap.min.js` : le copier à côté de la page. Pas de réseau pendant le rendu.
- Chaque image se calcule depuis l'instant demandé. `Math.random`, `setTimeout` et l'horloge donnent des images incohérentes.
- `lint`, `check` et `snapshot` existent aussi ; `--help` les décrit.

## Son : Tone.js

Un script qui définit `window.bande = ({ Tone, duree, image }) => { … }` et programme tout en secondes. `image` est la durée d'une image.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/son.mjs" atelier/bande.js atelier/son.wav --duree 20
```

Le calcul est hors ligne : il faut donner l'instant de chaque événement, et ne pas compter sur `Tone.now()`. Tone.js n'impose ni boucle ni tempo régulier.

## Assembler

```
ffmpeg -y -i atelier/image.mp4 -i atelier/son.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -ar 48000 -movflags +faststart film.mp4
```
