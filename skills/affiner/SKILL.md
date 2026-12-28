---
name: affiner
description: Améliorer un film déjà fini sans perdre ce qui plaît — chercher ce qui limite le film entier, puis corriger une seule cause par tour et faire comparer l'avant et l'après à l'aveugle par la personne. À utiliser quand la personne trouve le film bon mais veut mieux, demande de le peaufiner, de l'affiner ou d'itérer, ou quand il reste des conseils ouverts qu'elle veut traiter.
allowed-tools: Bash(node *), Agent
---

# Affiner un film

Pour un film fini, contrôlé et relu, dont la personne aime déjà la direction. Si elle refuse le film, ce n'est pas ici : reprendre ce que vise son motif (skill `production`).

## Choisir le niveau

Un film à plusieurs parties s'améliore à plusieurs niveaux : le film entier, chaque chapitre, et les mécanismes qui les relient. Une boucle sur le film entier ne voit que les défauts communs. S'il n'est pas découpé, commencer par là : [decoupage.md](../production/decoupage.md). Les étapes ci-dessous valent à chaque niveau, depuis le dossier du film ou de l'unité.

## 1. Chercher la cause

Si la personne a dit ce qu'elle veut changer, c'est la cause à traiter : passer à l'étape 2.

Sinon, vérifier d'abord que le relecteur a compris l'idée du brief. S'il ne l'a pas comprise, revoir l'histoire avec la personne : la finition n'y changera rien.

Puis demander à trois juges isolés, à qui on ne dit pas les défauts déjà connus :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" causes
```

Chacun propose trois hypothèses sur **ce qui limite le plus le film entier** : une cause, « le spectateur perd… parce que… », jamais un moyen ; les instants qui la soutiennent ou la contredisent ; l'effet du tableau qui devrait basculer. Un sous-agent ordinaire ne convient pas, il reçoit les derniers messages de la personne.

Retenir la cause que plusieurs trouvent et qui explique le plus du film. La construction du récit passe avant un défaut de plan. Si elle ne touche qu'une partie, la traiter dans cette unité. S'ils répondent que plus rien d'important ne limite le film, s'arrêter là.

## 2. Un tour, une cause

Écrire d'avance **comment on saura que c'est mieux** : une question sur ce que le spectateur perçoit, posée devant les deux versions, sans dire ce qui a changé. Celles-ci valent pour tout film ; en préciser une, ou en écrire une autre. Sans question possible, choisir une autre cause.

| Effet | Question |
|---|---|
| Compréhension | Dans laquelle comprend-on le mieux ce qui se passe, et pourquoi ? |
| Cause | Dans laquelle voit-on le mieux, à l'image, ce qui produit le changement ? |
| Suivi | Dans laquelle suit-on le mieux le sujet principal, sans le perdre ? |
| Temps fort | Dans laquelle le moment clé a-t-il le plus de force ? |
| Émotion | Dans laquelle ressent-on le plus ce que le moment doit faire ressentir ? |
| Mémoire | Dans laquelle retient-on le mieux le message ? |
| Progression | Dans laquelle chaque moment apporte-t-il le plus de neuf ? |
| Attention | Laquelle regarderait-on le plus volontiers jusqu'au bout ? |
| Fin | Dans laquelle les dernières secondes concluent-elles le mieux ce que le film a raconté ? |

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" garder "la cause visée" --effet "la question"
```

Traiter cette cause, et rien d'autre. Le moyen est libre, mais demander avant de toucher à l'idée, à l'histoire, au style ou à la musique que la personne aime. Si le tour change ce que le brief demande, mettre le brief à jour d'abord : les juges s'y fient. À l'inverse, si le tour applique une demande du brief, les juges le préfèrent pour cette raison : leur choix dit que rien ne s'est perdu, pas que le film est meilleur. Refaire le film, le contrôle et la relecture à froid, puis :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" comparer
```

Poser la question à un juge isolé, qui voit A et B sans savoir laquelle est la nouvelle. Il répond « inconnu » si elle porte sur le son ou la fluidité.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" juger
```

Si la session isolée est impossible, donner les deux films et la question à un agent neuf, puis `affiner.mjs effet <A|B|egal|inconnu>`.

Puis montrer `comparaison/A.mp4` et `comparaison/B.mp4` à la personne, sans dire laquelle est la nouvelle, ni ce qui a changé, ni ce qu'en pensent les agents. **C'est son choix qui décide.**

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" choisir <A|B|egal> "ses mots"
```

### Dans une unité

Après `garder`, la retouche et le contrôle, puis `comparer`, deux juges isolés tranchent à la place de la personne, chacun dans un ordre différent :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" trancher
```

La nouvelle version est gardée si l'un la préfère et qu'aucun ne préfère l'ancienne. Sinon l'ancienne revient, et un second essai est possible sur la même cause, avec un autre moyen. La commande dit aussi ce que le tour a rapporté et le temps qu'il a pris. Un gain qui ne dépasse pas le désaccord des deux juges ne se distingue pas du hasard. Deux tours de suite écartés ou sans gain net arrêtent l'unité (code 3). La relecture à froid se fait une fois les tours finis.

## 3. S'arrêter

Un relecteur neuf trouve presque toujours quelque chose, et rarement la même chose. Ne pas attendre « zéro défaut ».

- **Ce qui rend le film faux ou inutilisable se corrige toujours** : un fait ou une source fausse, une image qui contredit la phrase, un texte indispensable illisible, une norme ou une contrainte non tenue.
- **Le reste continue tant qu'il rapporte.** À la sortie, donner à la personne le film, les défauts qui restent, le gain et la durée des derniers tours. Elle dit si un tour de plus vaut ce qu'il coûte.

| Réponse | Suite |
|---|---|
| La nouvelle version | Elle est gardée. Un autre tour si la personne en veut un |
| L'ancienne | Elle est remise en place. Arrêt : demander ce qui a été perdu |
| Pas de différence | Arrêt. La finition n'apporte plus rien |

Code de sortie 3 : la boucle s'arrête, ne pas proposer un tour de plus. « C'est suffisant » l'arrête aussi, même s'il reste des défauts.

Après plusieurs tours, faire aussi comparer `versions/1/film.mp4` et le film actuel, copiés sous des noms neutres, sans dire lequel est le nouveau, avec toutes les questions : des tours réussis un par un peuvent ne rien apporter à l'ensemble.

Noter dans `journal.md` la cause, la question, la réponse et le choix. Les versions restent dans `versions/`. Le film retenu passe ensuite par la porte `film` (skill `porte`).
