---
name: sous-titres
description: Ajoute des sous-titres à un film qui a une voix — les active dans film.json, les produit calés sur la voix en fichier .srt et en données à dessiner, puis lit leur contrôle. À utiliser quand le brief demande des sous-titres, un film lisible sans le son, une diffusion sur les réseaux sociaux ou de l'accessibilité, et que l'option sous-titres est active.
allowed-tools: Bash(node *)
---

# Sous-titres

Ils viennent des répliques de la voix (skill `voix-script`), en blocs courts calés sur ce qu'elle dit. Dans `film.json` :

```json
"sous_titres": { "actifs": true }
```

Puis relancer `node "${CLAUDE_PLUGIN_ROOT}/lib/dire.mjs"`. Deux fichiers sortent :

- `sous-titres.srt`, livré avec le film ;
- `voix/sous-titres.json` : les lignes, le début et la fin de chaque bloc, la taille conseillée et la distance au bas de l'image. C'est à vous de les dessiner dans le film.

Garder la bande du bas libre sous les sous-titres : 20 % de l'image en 16:9, un quart en vertical.

Réglages facultatifs de `sous_titres` : `taille`, `caracteres_par_ligne`, `lignes`, `bas`. Pour déplacer une coupe, changer la ponctuation de la réplique.

| Écart | Correction |
|---|---|
| Le sous-titre ne suit pas la voix | Corriger d'abord l'écart « Voix contre script » |
| Trop de caractères par seconde | Baisser `voix.vitesse`, ou raccourcir la phrase |
| Affiché trop peu de temps | Éviter une virgule juste avant deux ou trois mots de fin |
| Ligne trop longue | Remplacer le mot, ou monter `caracteres_par_ligne` |

Le contrôle vérifie le texte et le temps, pas le dessin. Celui-ci est jugé à la relecture à froid.
