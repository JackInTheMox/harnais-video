---
name: porte
description: Enregistre la décision d'une des quatre portes de validation d'un film (1 brief, 2 look, 3 animatique, 4 visionnage final) dans le journal du film. À utiliser à chaque porte, dès que la personne a répondu : valider, ou refuser avec son motif. La porte 4 validée déclenche la livraison.
argument-hint: "<1|2|3|4> <ok|refus|auto> [motif en une ligne]"
allowed-tools: Bash(node *)
---

# Enregistrer une porte

Une porte est une décision de la personne, jamais de l'agent. Présenter ce qu'il y a à valider, attendre sa réponse, puis l'enregistrer telle qu'elle l'a donnée.

| Porte | Ce que la personne valide | Ce qu'on lui montre |
|---|---|---|
| 1 — brief | Les blocs obligatoires et les valeurs par défaut annoncées | Le résumé du brief |
| 2 — look | L'histoire, et une variante parmi trois | Toutes les histoires admises, celle qui est proposée, les trois images de style |
| 3 — animatique | Le mouvement, avant l'étape la plus chère | La planche contact et le brouillon vidéo |
| 4 — visionnage | Le ressenti du film fini | Le rendu final, sans écart bloquant |

## Commande

Depuis le dossier du film :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/porte.mjs" <1|2|3|4> <ok|refus> "<motif>"
```

- `auto` à la place de `ok` : en mode autonome seulement, pour les portes 2 et 3, validées par le harnais si ses contrôles sont au vert (skill `accompagnement`). `ok` reste réservé à une réponse de la personne.
- Un refus exige un motif en une ligne, dans les mots de la personne.
- Les portes se valident dans l'ordre : la commande refuse la porte 3 si la porte 2 n'est pas validée.
- La porte 2 est refusée sans histoire jugée conforme (skill `histoire`), la porte 3 sans relecture à froid conforme. La personne peut passer outre avec son motif : `--malgre-histoire`, `--malgre-relecture`.
- Porte 4 validée : la commande crée `livraison/` (MP4, affiche, planche contact, dernier rapport).

## Après un refus

Reprendre au plus près, sans tout refaire :

| Porte refusée | Reprendre |
|---|---|
| 1 | Les blocs vagues du brief, avec des questions précises |
| 2 | Trois nouvelles variantes qui tiennent compte du motif |
| 3 | Seulement les scènes visées par le motif |
| 4 | Les scènes concernées, puis leur re-rendu |

## Deux refus de suite

Si la commande sort avec le code 3 (« Deux refus de suite »), s'arrêter. Rapporter à la personne les deux motifs tels quels et lui demander ce qu'elle veut, sans proposer de troisième essai.
