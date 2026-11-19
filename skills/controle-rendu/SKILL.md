---
name: controle-rendu
description: Lance les contrôles automatiques d'un film (code avant rendu, images clés, rendu complet), lit le rapport d'écarts et conduit la boucle de correction jusqu'à zéro écart bloquant, dans la limite du budget. À utiliser après l'écriture ou la modification d'une scène, après chaque rendu, et avant de présenter une porte 3 ou 4.
allowed-tools: Bash(node *)
---

# Contrôler un rendu

L'agent ne voit pas une vidéo et n'entend pas un son. Chaque contrôle transforme le film en images fixes ou en mesures, comparées à `timeline.json` et au brief. Un écart bloquant interdit l'étape suivante.

## Les trois contrôles

Depuis le dossier du film :

```
node "${CLAUDE_PLUGIN_ROOT}/checks/controler.mjs" <étape>
```

| Étape | Quand | Ce qui est vérifié | Coût |
|---|---|---|---|
| `pre-rendu` | Après avoir écrit du code | Déterminisme, couleurs et polices en dur, polices interdites, lint | Quelques secondes |
| `images-cles` | Fin d'écriture d'une scène, avant la porte 3 | Texte hors cadre ou superposé, contraste, temps de lecture, exécution de la page ; produit les planches | Moins d'une minute |
| `rendu-complet` | Après le rendu final | Format, coupes sur les temps, images noires ou figées, volume, pic vrai, silences, déterminisme | Lancé seul après chaque rendu final |

Code de sortie : `0` sans écart bloquant, `2` avec, `1` si le contrôle n'a pas pu tourner. Chaque lancement écrit `reports/iteration-N.md`.

Deux contrôles se déclenchent seuls, sans que l'agent y pense : la garde de pré-rendu avant toute commande de rendu, et le contrôle complet après un rendu final.

## Lire le rapport

Le rapport ne montre que ce qui demande une action. Chaque ligne donne l'écart au seuil avec une unité réelle : « Coupe à l'image 153 : 33 images de retard sur la mesure 2,00 (≈ 1100 ms) ».

Traiter dans cet ordre :

1. **Correction mécanique** : le volume et le pic vrai du rendu final sont corrigés tout seuls, juste après le rendu, sans réencoder l'image ; le rendu l'annonce en une ligne et le rapport le rappelle. Si un écart de volume reste au rapport, la correction automatique a échoué : changer alors le nombre en cause (gain de sortie de `audio/bande.js`, ou `mixage`). Ne pas réécrire la scène. L'écart entre la voix et la musique n'est jamais corrigé automatiquement.
2. **À corriger dans le code** : corriger la cause, pas le symptôme. Un texte hors cadre se corrige dans la mise en page, pas en le rétrécissant jusqu'à l'illisible.
3. **Avertissements** : les corriger s'ils sont peu coûteux, sinon les noter dans `journal.md` avec la raison.

Ne jamais faire passer un contrôle en relâchant un seuil, en retirant un élément demandé par le brief, ou en déclarant une tenue qui n'est pas voulue.

## La boucle des images clés

Pour chaque scène :

1. Écrire ou corriger la scène.
2. `pre-rendu`, puis `images-cles`.
3. Lire les planches avec le skill `revue-planche` : les contrôles automatiques ne jugent pas la composition.
4. Corriger, recommencer.

**Budget : 5 tours au plus par scène.** S'arrêter plus tôt si deux tours de suite laissent les mêmes écarts : la boucle ne progresse plus. Dans les deux cas, écrire dans `journal.md` la question précise à trancher, la poser à la personne, et ne pas tenter un tour de plus.

## Avant une porte

- **Porte 3** : `images-cles` sans écart bloquant, planche lue, puis `node "${CLAUDE_PLUGIN_ROOT}/lib/rendre.mjs" . --brouillon`. Montrer la planche contact et le brouillon.
- **Porte 4** : rendu final, rapport `rendu-complet` sans écart bloquant. Dire à la personne ce que les contrôles ne jugent pas : le ressenti du mouvement et de la musique.

## Rendre compte

Citer les écarts tels que le rapport les donne, avec leurs chiffres. Ne pas écrire « tout est bon » si un avertissement reste ouvert : le nommer.
