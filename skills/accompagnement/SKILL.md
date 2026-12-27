---
name: accompagnement
description: Règle ou affiche le niveau d'accompagnement du harnais vidéo — guidé (l'agent explique chaque étape et chaque écart), standard, ou autonome (l'agent enchaîne du brief validé au film fini, les portes 2 et 3 devenant des contrôles automatiques). À utiliser quand la personne demande plus d'explications, moins d'arrêts, « fais tout d'une traite », « ne me dérange qu'à la fin », ou veut savoir ce que l'agent a décidé seul.
argument-hint: "[guide|standard|autonome]"
allowed-tools: Bash(node *)
---

# Niveau d'accompagnement

C'est un réglage, pas une installation. Il ne change ni les contrôles ni les seuils : seulement qui valide quoi, et combien l'agent explique.

| Mode | L'agent | Portes présentées à la personne |
|---|---|---|
| `guide` | Annonce chaque étape en deux phrases et explique chaque écart en mots simples | 1, 2, 3, 4 |
| `standard` (par défaut) | Travaille seul entre les portes | 1, 2, 3, 4 |
| `autonome` | Enchaîne du brief validé jusqu'au film fini et contrôlé | 1 et 4 |

## Commandes

```
node "${CLAUDE_PLUGIN_ROOT}/lib/accompagnement.mjs" etat
node "${CLAUDE_PLUGIN_ROOT}/lib/accompagnement.mjs" regler <guide|standard|autonome>
```

- `regler` vaut pour tous les films (`~/.harnais-video/profil.json`). Changer de mode est une décision de la personne : ne pas le faire sans qu'elle le demande.
- Pour un seul film, écrire `"accompagnement": "autonome"` à la racine de son `timeline.json` : il prime sur le profil.
- `etat`, lancé dans le dossier d'un film, liste aussi les décisions prises sans la personne.

## Mode autonome

Deux portes deviennent des contrôles automatiques. Elles s'enregistrent avec la décision `auto`, jamais `ok` : `ok` veut dire que la personne a répondu.

| Porte | Qui valide | Condition |
|---|---|---|
| 1 — brief | La personne | Inchangé : c'est sa commande. Poser toutes les questions ici, il n'y aura plus d'arrêt avant la fin. |
| 2 — look | Le harnais | Une histoire a passé le contrôle (skill `histoire`) ; l'agent garde celle qui est proposée. L'agent rend les trois variantes, choisit celle qui répond le mieux au brief et écrit pourquoi en une phrase. Avec une charte importée, il n'y a pas de choix : le motif le dit. |
| 3 — animatique | Le harnais | Images clés sans écart bloquant et relecture à froid sans écart bloquant, toutes deux sur la version actuelle du film. |
| 4 — visionnage | La personne | Inchangé : le ressenti ne se contrôle pas. |

```
node "${CLAUDE_PLUGIN_ROOT}/lib/porte.mjs" 2 auto "<pourquoi ce look répond au brief>"
node "${CLAUDE_PLUGIN_ROOT}/lib/porte.mjs" 3 auto
```

Si la commande refuse, elle liste ce qui manque : le corriger, puis la relancer. Ne jamais contourner un refus avec `ok`, `--malgre-histoire` ou `--malgre-relecture` : ce sont des décisions de la personne.

Le brouillon vidéo n'est pas nécessaire en mode autonome : il sert à montrer l'animatique, et personne ne la regarde.

### Ce qui ne change pas

- Le budget : 5 tours par scène, arrêt si deux tours laissent les mêmes écarts. Dans ces cas l'agent s'arrête et pose la question, comme dans les autres modes.
- Les accords : installer une option, publier, envoyer ou supprimer quelque chose demande toujours l'accord de la personne.
- Un écart étiqueté « décision humaine » n'est pas tranché par l'agent : il est noté dans `journal.md` et posé à la porte 4.

### À la porte 4

Lancer `etat` et montrer à la personne, avec le film : l'histoire retenue et les autres admises, le look retenu et sa raison, et les remarques non bloquantes de la relecture à froid. Si son refus vise le look, repartir de trois nouvelles variantes et, cette fois, lui présenter la porte 2.

## Mode guidé

Avant chaque étape : ce qui va être fait, et pourquoi, en deux phrases. Pour chaque écart du rapport : ce que c'est, ce que ça change à l'image ou au son, comment il est corrigé. Pas de jargon : « volume moyen » avant « LUFS », « image » avant « frame ».
