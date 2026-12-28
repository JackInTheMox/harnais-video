# Harnais vidéo : instructions pour travailler dans ce dépôt

Ce dépôt est un plugin Claude Code, public. Il produit des vidéos motion de 5 secondes à 6 minutes : Claude les réalise librement, des contrôles vérifient ce qui protège la personne.

Ces instructions servent à **modifier le harnais**. Pour **faire un film**, suivre le skill `production`.

## Pourquoi il est fait ainsi

- Le harnais sert à savoir où laisser faire l'agent et où lui imposer une règle. Une règle s'ajoute quand un défaut a été constaté, pas par précaution.
- L'histoire, le dessin, le rythme, la musique et les outils sont laissés à l'agent. Les films faits librement ont été préférés à l'aveugle. Ne pas réintroduire de règle de goût.
- La vérité, la charte, la lisibilité et les normes bloquent. Le goût conseille.
- Un contrôle vaut mieux qu'une consigne : ce qui compte est vérifié par un script ou un hook, pas par la mémoire de l'agent.
- Celui qui écrit ne juge pas son travail. Les relecteurs et les juges tournent dans une session isolée (`lib/juge.mjs`), à qui on ne dit rien : un sous-agent ordinaire reçoit les derniers messages de la personne.
- Les retours d'une personne sur un film servent deux fois : corriger le film, puis chercher pourquoi le harnais ne l'a pas vu. Souvent une consigne trop prudente en est la cause.
- La vérité passe avant l'effet : un film ne fait pas comprendre ce que la source ne dit pas.
- Ne pas figer un seuil mesuré sur un seul film.
- Toute boucle a une sortie. Ce qui rend le film faux ou inutilisable se corrige toujours ; le reste s'arrête quand le gain ne dépasse plus le désaccord des juges, et la personne tranche.
- Vérifier ce que les juges ont réellement vu avant de croire leur avis.

## Où se trouve quoi

| Dossier | Contenu |
|---|---|
| `skills/` | Les consignes données à l'agent, une par étape |
| `agents/` | Le sous-agent `relecteur`, repli quand la session isolée est impossible |
| `lib/` | Les commandes : créer, découper, relire, portes, livrer, et les briques `hf` et `son` |
| `checks/` | Le contrôle de `film.mp4` et ses seuils (`seuils.mjs`) |
| `hooks/` | Ce qui se déclenche seul : contrôle du film, journal, reprise de session |
| `gabarit/` | Le point de départ d'un film |
| `exemples/` | Le film de bienvenue |
| `films/` | Films de travail, hors du dépôt |

## Outils permis

Il n'y a pas d'autre liste que celle-ci. Les autorisations générales de la machine restent dans les réglages de Claude Code.

| Qui | Outils | Où c'est fixé |
|---|---|---|
| Agent qui fait un film | Ceux de la session. Les commandes `node` des skills passent sans confirmation, et `Agent` pour `production` et `relecture-a-froid` | `allowed-tools` de chaque `SKILL.md` : une autorisation d'avance, pas une limite |
| Juge isolé | `Read`, rien d'autre | `lib/juge.mjs` : une vraie limite |
| Sous-agent `relecteur`, en repli | `Read`, `Glob`, `Write`, rien d'autre | `tools` de chaque fichier de `agents/` : une vraie limite |
| Le harnais lui-même | Node 22 ou plus, ffmpeg, et les versions fixées de HyperFrames, Tone.js et GSAP | `lib/chemins.mjs` |
| Options | Voix de synthèse et sous-titres, seulement si la personne les ajoute | `skills/option` |

Dans un film, tous les outils déjà présents sur la machine sont permis. HyperFrames et Tone.js sont proposés, jamais imposés.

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

Si un contrôle ou une brique a changé, refaire aussi le film de bienvenue :

```bash
node lib/bienvenue.mjs
```

Un changement de comportement met à jour : le skill concerné, `production`, `README.md`, `docs/guide-client.md`, `CHANGELOG.md`, et la version dans `lib/chemins.mjs`, `.claude-plugin/plugin.json` et le README.

Travailler sur une branche. Ne pousser ni fusionner sans accord.
