---
name: affiner
description: Améliorer un film déjà fini sans perdre ce qui plaît — chercher ce qui limite le film entier, puis corriger une seule cause par tour et faire comparer l'avant et l'après à l'aveugle par la personne. À utiliser quand la personne trouve le film bon mais veut mieux, demande de le peaufiner, de l'affiner ou d'itérer, ou quand il reste des conseils ouverts qu'elle veut traiter.
allowed-tools: Bash(node *), Agent
---

# Affiner un film

Pour un film fini, contrôlé et relu, dont la personne aime déjà la direction. Si elle refuse le film, ce n'est pas ici : reprendre ce que vise son motif (skill `production`).

## 1. Chercher la cause

Si la personne a dit ce qu'elle veut changer, c'est la cause à traiter : passer à l'étape 2.

Sinon, vérifier d'abord que le relecteur a compris l'idée du brief. S'il ne l'a pas comprise, revoir l'histoire avec la personne : la finition n'y changera rien.

Puis donner le film et la demande à trois juges isolés, sans leur dire les défauts déjà connus : un dossier avec les planches, les images du rythme (`node "${CLAUDE_PLUGIN_ROOT}/lib/mouvement.mjs" <film.mp4> <dossier>`) et `consigne.md`, qui reprend la légende affichée par la commande, puis `node "${CLAUDE_PLUGIN_ROOT}/lib/juge.mjs" <dossier>`. Un sous-agent ordinaire ne convient pas, il reçoit les derniers messages de la personne. Chacun propose trois hypothèses sur **ce qui limite le plus le film entier** : une cause, « le spectateur perd… parce que… », jamais un moyen ; les instants qui la soutiennent ou la contredisent ; la question du tableau qui devrait basculer.

Retenir la cause que plusieurs trouvent et qui explique le plus du film. La construction du récit passe avant un défaut de plan. S'ils répondent que plus rien d'important ne limite le film, s'arrêter là.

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

Traiter cette cause, et rien d'autre. Le moyen est libre, mais demander avant de toucher à l'idée, à l'histoire, au style ou à la musique que la personne aime. Refaire le film, le contrôle et la relecture à froid, puis :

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

## 3. S'arrêter

| Réponse | Suite |
|---|---|
| La nouvelle version | Elle est gardée. Un autre tour si la personne en veut un |
| L'ancienne | Elle est remise en place. Arrêt : demander ce qui a été perdu |
| Pas de différence | Arrêt. La finition n'apporte plus rien |

Code de sortie 3 : la boucle s'arrête, ne pas proposer un tour de plus. « C'est suffisant » l'arrête aussi, même s'il reste des défauts.

Après plusieurs tours, faire aussi comparer `versions/1/film.mp4` et le film actuel, copiés sous des noms neutres, sans dire lequel est le nouveau, avec toutes les questions : des tours réussis un par un peuvent ne rien apporter à l'ensemble.

Noter dans `journal.md` la cause, la question, la réponse et le choix. Les versions restent dans `versions/`. Le film retenu passe ensuite par la porte `film` (skill `porte`).
