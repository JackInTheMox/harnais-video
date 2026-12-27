---
name: relecture-a-froid
description: Fait relire un film fini par un sous-agent qui n'a vu ni le code ni la conversation — prépare son dossier d'images, lance le relecteur, enregistre ce qu'il a compris et ses écarts. À utiliser quand film.mp4 passe le contrôle sans écart bloquant, avant de le montrer à la personne ; le visionnage est refusé tant que cette relecture n'est pas faite sur la version actuelle du film.
allowed-tools: Bash(node *), Agent
---

# Relecture à froid

Celui qui a fait le film voit ce qu'il a voulu dire. Un relecteur neuf dit ce qu'il a compris. C'est le seul contrôle de la vérité et de l'histoire avant la personne.

1. Préparer son dossier, depuis le dossier du film :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/relecture.mjs" preparer
```

2. Lancer un **nouveau** sous-agent `harnais-video:relecteur`, avec cette seule consigne :

```
Dossier à relire : <chemin complet de reports/relecture>
```

3. Enregistrer sa réponse :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/relecture.mjs" enregistrer
```

Ne lui dire ni le sujet du film, ni ce qui vient d'être corrigé, ni ce que vous attendez : il chercherait à le confirmer. Ne pas modifier sa réponse.

## Ce qui en sort

| Écart | Suite |
|---|---|
| Vérité, contenu, refus, lisibilité | Bloquant. Corriger le film, le contrôler, puis relire avec un nouveau relecteur |
| Attention | Un conseil : trop de choses à lire ou à suivre en même temps. Ouvrir l'image citée et alléger ce moment comme vous voulez : espacer, retirer, grouper, effacer ce qui est déjà lu |
| Changement | Un conseil : l'avant et l'après ne se perçoivent qu'en lisant. Chercher ce qui, dans le mouvement ou la forme, les dirait seul |
| Style | Un conseil : l'image contredit le message ou empêche de le suivre |
| Goût | Un conseil. À vous de juger, et à montrer au visionnage |
| Réponse incomplète | Elle ne compte pas. Relancer un nouveau relecteur |

Lire aussi ce qu'il a compris après trois secondes et après tout le film. Si ce n'est pas l'idée du brief, le film a un problème, même sans écart.

Le style est choisi pour le message qu'il porte. Le relecteur dit si l'image le **porte** (on suit sans les textes), l'**accompagne** ou le **gêne**, puis ce que ce style ajoute. Comparer avec la raison notée dans `journal.md` : s'il ne la voit pas, elle n'est pas à l'image. « Accompagne » n'est pas un défaut, un film sobre peut suffire. Si le style devait porter l'idée, chercher l'élément du dessin qui la dirait seul.

Le relecteur dit aussi s'il a perçu, textes cachés, l'avant et l'après du changement raconté, et à quel instant. Comparer avec `changement` dans `film.json`. S'il n'en voit aucun alors que le film en raconte un, il ne se voit pas. Il ne juge que des images : pour le son, lire la mesure du contrôle.

Le relecteur peut se tromper. Ouvrir l'image qu'il cite. S'il a tort, ne pas l'écarter seul : montrer l'image et l'écart à la personne au visionnage. Si elle passe outre, enregistrer son motif avec `--malgre-ecarts` (skill `porte`).

Code de sortie 3 : deux relectures bloquantes de suite. S'arrêter et poser la question à la personne.
