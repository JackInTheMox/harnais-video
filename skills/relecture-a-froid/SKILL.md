---
name: relecture-a-froid
description: Fait relire un film fini par un agent isolé, qui n'a vu ni le code ni la conversation — prépare son dossier d'images, lance le relecteur, enregistre ce qu'il a compris et ses écarts. À utiliser quand film.mp4 passe le contrôle sans écart bloquant, avant de le montrer à la personne ; le visionnage est refusé tant que cette relecture n'est pas faite sur la version actuelle du film.
allowed-tools: Bash(node *), Agent
---

# Relecture à froid

C'est le seul contrôle de la vérité et de l'histoire avant la personne.

Depuis le dossier du film :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/relecture.mjs" relire
```

La commande prépare les images, les confie à une session neuve et enregistre sa réponse. Compter une à trois minutes. Un sous-agent ordinaire ne convient pas : il reçoit les derniers messages de la personne, donc ce qu'elle attend.

Si la session isolée est impossible, lancer `relecture.mjs preparer`, puis un **nouveau** sous-agent `harnais-video:relecteur` avec le seul chemin de `reports/relecture`, puis `relecture.mjs enregistrer`. Le dire à la personne au visionnage.

Ne lui dire ni le sujet du film, ni ce qui vient d'être corrigé, ni ce que vous attendez : il chercherait à le confirmer. Ne pas modifier sa réponse.

## Ce qui en sort

| Écart | Suite |
|---|---|
| Vérité, contenu, refus, lisibilité | Bloquant. Corriger le film, le contrôler, puis relire avec un nouveau relecteur |
| Attention | Un conseil : trop à lire ou à suivre en même temps. Ouvrir l'image citée et alléger ce moment, comme vous voulez |
| Changement, style, goût | Un conseil. À vous de juger, et à montrer au visionnage |
| Réponse incomplète | Elle ne compte pas. Relancer un nouveau relecteur |

Lire aussi ce qu'il a compris après trois secondes et après tout le film. Si ce n'est pas l'idée du brief, le film a un problème, même sans écart.

Il ne juge que des images fixes : ni la fluidité, ni le son. Ne pas appauvrir l'un ou l'autre pour lui plaire.

Pour le rythme, il reçoit aussi `mouvement-01.jpg` et suivantes : une case par seconde, gris pour ce qui n'a pas bougé, en couleur pour ce qui a bougé. Il s'en sert pour signaler, en conseil, une attention qui retombe. Une tenue voulue se garde. Deux textes qui s'y recouvrent se succèdent peut-être dans le film : regarder le film avant de corriger.

Le relecteur peut se tromper. Ouvrir l'image qu'il cite. S'il a tort, ne pas l'écarter seul : montrer l'image et l'écart à la personne au visionnage. Si elle passe outre, enregistrer son motif avec `--malgre-ecarts` (skill `porte`).

Code de sortie 3 : deux relectures bloquantes de suite. S'arrêter et poser la question à la personne, même si la correction paraît simple. Lui montrer le film, ce qui bloque et ce qui reste.
