---
name: sous-titres
description: Ajoute des sous-titres à un film qui a une voix — les active dans timeline.json, règle leur taille, leur position et leur découpage, garde le bas de l'image libre dans les scènes, puis lit le contrôle des sous-titres. À utiliser quand le brief demande des sous-titres, un film lisible sans le son, une diffusion sur les réseaux sociaux ou de l'accessibilité, et que l'option sous-titres est active.
allowed-tools: Bash(node *)
---

# Sous-titres

Les sous-titres affichent le texte des répliques, en blocs courts, calés sur ce que la voix dit. Ils ne s'écrivent pas : ils sont tirés de `voix.repliques` dans `timeline.json`. Il faut donc une voix (skill `voix-script`) et l'option `sous-titres` active (skill `option`).

## Activer

Dans `timeline.json`, au même niveau que `voix` :

```json
"sous_titres": { "actifs": true }
```

Rien d'autre à écrire. À la préparation, le harnais découpe chaque réplique, cale chaque bloc sur les mots prononcés, et dessine les blocs au-dessus des scènes. Au rendu final, il écrit aussi `renders/final.srt`, livré avec le film.

## Régler

Tous les réglages sont facultatifs ; les valeurs par défaut viennent du format du film.

| Champ de `sous_titres` | Sens | Par défaut |
|---|---|---|
| `taille` | Taille du texte, en pixels | 4,3 % du petit côté (46 px en 1080p) |
| `caracteres_par_ligne` | Largeur maximale d'une ligne | 42 en 16:9, moins en vertical |
| `lignes` | Lignes par bloc | 2 |
| `bas` | Distance au bas de l'image, en pixels | 7 % de la hauteur ; 24 % en vertical, au-dessus de l'interface des réseaux |

Les couleurs viennent du look : texte en `encre` sur un cartouche `fond`. Pour d'autres couleurs, ajouter `sous-titres-encre` et `sous-titres-fond` aux couleurs de `look.json`. La police est celle du rôle `texte`.

## Garder le bas de l'image libre

Les sous-titres passent au-dessus des scènes. Dans chaque scène où la voix parle :

- Ne rien poser d'important dans la bande du bas : le quart inférieur en vertical, les 20 % du bas en 16:9.
- Ne pas afficher à l'écran la même phrase que le sous-titre : l'écran montre l'idée, le sous-titre porte la phrase.

## Contrôler

```
node "${CLAUDE_PLUGIN_ROOT}/checks/controler.mjs" pre-rendu
node "${CLAUDE_PLUGIN_ROOT}/checks/controler.mjs" images-cles
```

La garde de pré-rendu vérifie le texte et le temps ; les images clés inspectent chaque bloc au milieu de son affichage (hors cadre, contraste, texte recouvert).

| Écart | Correction |
|---|---|
| « le sous-titre ne suit pas la voix » | Corriger d'abord l'écart « Voix contre script » : le sous-titre affiche le script |
| « N caractères par seconde (maximum 20) » | Baisser `voix.vitesse`, ou raccourcir la phrase |
| « affiché 0,60 s (minimum 0,8 s) » | Éviter une virgule juste avant deux ou trois mots de fin ; reformuler |
| « une ligne de N caractères » | Un mot trop long : le remplacer, ou monter `caracteres_par_ligne` si la taille le permet |
| « disparaît avant la fin de ses mots » | La réplique déborde : c'est l'écart de débordement de la voix à corriger |
| Texte hors cadre ou recouvert, aux images clés | Baisser `taille`, ou libérer le bas de la scène |

Le découpage ne se règle pas bloc par bloc. Pour déplacer une coupe, changer la ponctuation du texte de la réplique : le harnais coupe de préférence après une virgule ou un point.

## Ce que les contrôles ne jugent pas

Que les coupes tombent à un endroit naturel de la phrase, et que le cartouche ne gêne pas l'image : cela se regarde sur la planche contact et à la porte 4.
