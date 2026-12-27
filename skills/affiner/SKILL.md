---
name: affiner
description: Améliorer un film déjà fini sans perdre ce qui plaît — vérifier d'abord que l'histoire se raconte, puis corriger un seul défaut par tour et faire comparer l'avant et l'après à l'aveugle par la personne. À utiliser quand la personne trouve le film bon mais veut mieux, demande de le peaufiner, de l'affiner ou d'itérer, ou quand il reste des conseils ouverts qu'elle veut traiter.
allowed-tools: Bash(node *), Agent
---

# Affiner un film

Pour un film fini, contrôlé et relu, dont la personne aime déjà la direction. Si elle refuse le film, ce n'est pas ici : reprendre ce que vise son motif (skill `production`).

## 1. D'abord, l'histoire

Relire « compris après le film » dans la dernière relecture à froid, et le comparer au bloc 2 du brief. Une personne qui n'a rien lu pourrait-elle raconter l'idée ?

- **Non, ou à moitié** : ne pas peaufiner. Revoir l'histoire : moins d'idées, des phrases plus explicites, ou une durée plus longue. Proposer ce choix à la personne, avec la nouvelle histoire en quelques phrases. Un film qui a trop à dire ne s'allège pas.
- **Oui** : passer aux tours.

## 2. Un tour, un défaut

Dire à la personne ce qui ne bougera plus : l'idée, l'histoire, le style, la musique. Puis choisir **un seul** défaut, le plus gênant, dans ses mots à elle ou dans les conseils du relecteur. Pas un score du rapport : une mesure ne dit pas ce qui plaît.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" garder "le défaut visé"
```

Corriger ce défaut, et rien d'autre, même si vous voyez mieux ailleurs. Refaire le film, le contrôle, la vue téléphone, puis la relecture à froid par un agent neuf qui ne sait pas qu'il y a eu une retouche. Ensuite :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" comparer
```

Montrer `comparaison/A.mp4` et `comparaison/B.mp4`. Ne pas dire laquelle est la nouvelle, ni ce qui a changé, ni ce qu'en pense le relecteur. Demander laquelle elle préfère, et pourquoi.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/affiner.mjs" choisir <A|B|egal> "ses mots"
```

## 3. S'arrêter

| Réponse | Suite |
|---|---|
| La nouvelle version | Elle est gardée. Un autre tour si la personne en veut un |
| L'ancienne | Elle est remise en place. Arrêt : demander ce qui a été perdu |
| Pas de différence | Arrêt. La finition n'apporte plus rien |

Le code de sortie 3 dit que la boucle s'arrête. Ne pas proposer un tour de plus.

Noter dans `journal.md` le défaut visé et le choix. Les versions restent dans `versions/`. Le film retenu passe ensuite par la porte `film` (skill `porte`).
