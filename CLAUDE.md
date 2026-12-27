# Harnais vidéo : instructions pour travailler dans ce dépôt

Ce dépôt est un plugin Claude Code, public. Il produit des vidéos motion de 5 à 90 secondes : Claude écrit le code des images, HyperFrames le rend en MP4, des contrôles vérifient le résultat.

Ces instructions servent à **modifier le harnais**. Pour **faire un film**, suivre le skill `production`.

## Pourquoi il est fait ainsi

- Le harnais sert à savoir où laisser faire l'agent et où lui imposer une règle. Une règle s'ajoute quand un défaut a été constaté, pas par précaution.
- Un contrôle vaut mieux qu'une consigne : ce qui compte est vérifié par un script ou un hook, pas par la mémoire de l'agent.
- Celui qui écrit ne juge pas son travail. Les relecteurs et les juges sont des sous-agents neufs, à qui on ne dit rien.
- La vérité passe avant l'effet : un film ne fait pas comprendre ce que la source ne dit pas.
- Ne pas figer un seuil mesuré sur un seul film.

## Où se trouve quoi

| Dossier | Contenu |
|---|---|
| `skills/` | Les consignes données à l'agent, une par étape |
| `agents/` | Les sous-agents : `juge` (histoire), `relecteur` (animatique) |
| `lib/` | Les commandes : créer, préparer, rendre, portes, histoire, relecture |
| `checks/` | Les contrôles et leurs seuils (`seuils.mjs`) |
| `hooks/` | Ce qui se déclenche seul : garde de rendu, journal, reprise de session |
| `gabarit/` | Le point de départ d'un film |
| `exemples/` | Les films de référence |
| `films/` | Films de travail, hors du dépôt |

## Outils permis

Il n'y a pas d'autre liste que celle-ci. Les autorisations générales de la machine restent dans les réglages de Claude Code.

| Qui | Outils | Où c'est fixé |
|---|---|---|
| Agent qui fait un film | Ceux de la session. Les commandes `node` des skills passent sans confirmation, et `Agent` pour `histoire` et `relecture-a-froid` | `allowed-tools` de chaque `SKILL.md` : une autorisation d'avance, pas une limite |
| Sous-agents `juge` et `relecteur` | `Read`, `Glob`, `Write`, rien d'autre | `tools` de chaque fichier de `agents/` : une vraie limite |
| Le harnais lui-même | Node 22 ou plus, ffmpeg, et les versions fixées de HyperFrames, Tone.js et GSAP | `lib/chemins.mjs` |
| Options | Voix de synthèse et sous-titres, seulement si la personne les ajoute | `skills/option` |

Interdit dans un film : appeler `hyperframes render` directement (un hook le refuse), modifier `index.html` ou `harnais/`.

Demander d'abord : installer ou télécharger quoi que ce soit (sons, polices, modèles), pousser, publier, supprimer.

## Règles de code

- Node seulement, modules ES, sans shell ni Python dans le socle : tout doit tourner sur Mac et Windows.
- Aucun chemin propre à une machine, aucun nom de client, aucun secret. Le dépôt est public.
- `logs/evenements.jsonl` ne contient jamais le contenu d'un film : des comptes, des types d'écart, des motifs.
- Codes de sortie : 0 conforme, 2 écart bloquant, 3 arrêt, 1 erreur.
- Textes en français, phrases courtes, sans tirets cadratins dans les nouveaux textes.

## Avant de dire que c'est fini

```bash
node --test "tests/*.test.mjs"
```

Si le rendu ou un contrôle d'image a changé, rendre aussi le film de bienvenue :

```bash
node lib/bienvenue.mjs
```

Un changement de comportement met à jour : le skill concerné, `production`, `README.md`, `docs/guide-client.md`, `CHANGELOG.md`, et la version dans `lib/chemins.mjs`, `.claude-plugin/plugin.json` et le README.

Travailler sur une branche. Ne pousser ni fusionner sans accord.
