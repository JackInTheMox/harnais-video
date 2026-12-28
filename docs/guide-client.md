# Faire un film avec le harnais vidéo

Une page pour produire votre première vidéo motion avec Claude Code.

## Avant de commencer

Le harnais est installé (`/harnais-video:installer` a fabriqué le film de bienvenue). Ouvrez Claude Code dans le dossier où vous rangez vos films.

## Vous ne savez pas encore quelle histoire raconter ?

Dites « fais-moi des ébauches », avec votre sujet et quelques faits. Claude fait trois ébauches muettes d'environ 8 secondes, dans trois directions différentes. Dites ce qui marche et ce qui gêne, avec vos mots. Il vous propose ensuite une histoire, que vous validez avant de faire le film. Avant de vous les montrer, il vérifie seulement qu'on reconnaît le sujet, auprès d'agents qui ne le connaissent pas (cela compte dans votre abonnement). Les ébauches ne sont ni contrôlées ni relues comme un film : elles servent à réagir, pas à être diffusées. Cette étape est facultative.

## 1. Créer le film

```
/harnais-video:nouveau-film Mon lancement --format 16:9
```

Formats : `16:9` pour une présentation ou un site, `9:16` pour les réseaux sociaux verticaux, `1:1` pour un fil d'actualité.

## 2. Remplir le brief

Ouvrez `brief.md` dans le dossier créé et répondez avec vos mots. Trois blocs sont obligatoires :

- **La demande** : à quoi sert le film, pour qui, où il sera diffusé.
- **L'idée** : ce que le spectateur doit retenir, en une phrase, et ce qu'il doit pouvoir faire ensuite.
- **Le contenu** : les textes, chiffres et logos à montrer.

Vous avez une charte ? Donnez les couleurs exactes et les fichiers de police : elles seront imposées. Sans charte, Claude choisit.

Déposez dans `sources/` les documents et images dont le film peut se servir. Le film ne dira rien qui n'y soit pas.

Vous pouvez aussi décrire le film à Claude et le laisser remplir le brief avec vous.

## 3. Valider le brief

Claude résume votre demande et pose ses questions à ce moment-là. Prenez le temps : ensuite, il ne s'arrête plus avant le film fini.

## 4. Laisser faire

Claude invente l'histoire, dessine, écrit la musique et choisit ses outils. Il dispose de deux bibliothèques, l'une pour raconter et l'autre pour dessiner, où il puise s'il le souhaite. Si vous avez un style en tête, écrivez-le dans le brief. Il peut confier une correction simple à un modèle plus léger ; dites-lui si vous préférez un seul modèle partout. Le film est ensuite contrôlé par un programme, puis relu par un agent qui n'a rien vu du travail. Cet agent dit ce qu'il a compris, puis le compare à votre brief. Si votre film raconte un changement, par exemple un avant et un après, le programme et l'agent vérifient qu'il se perçoit dans l'image et dans le son, sans lire les textes.

## 5. Regarder le film

On vous montre le film, pourquoi son style va avec l'histoire, ce que le relecteur a compris, et les remarques qui restent, par exemple un moment où il y a trop à lire à la fois, ou un passage où plus rien de neuf n'arrive. Regardez-le avec le son : la musique et la fluidité ne sont jugées par personne d'autre que vous.

- Il vous convient : dites-le. Le dossier `livraison/` contient le MP4, une affiche, une planche contact et le dernier contrôle.
- Il vous plaît, mais vous le voulez meilleur : dites-le aussi. Claude cherche ce qui limite le plus le film entier, corrige cette seule cause, puis vous montre deux films, A et B, sans dire lequel est le nouveau. Vous gardez celui que vous préférez. Si vous ne voyez pas de différence, il s'arrête. « C'est suffisant » l'arrête aussi.
- Il ne vous convient pas : dites pourquoi en une phrase. Claude reprend seulement ce qui est visé. Après deux refus de suite, il s'arrête et vous demande comment continuer.

## Limites de cette version

- Films de 5 secondes à 6 minutes. Si le vôtre a plusieurs parties, listez-les dans le brief : Claude vous montre le découpage, puis travaille et améliore chaque partie avant l'ensemble.
- Une voix française est possible avec l'option `voix-synthese` (`/harnais-video:option ajouter voix-synthese`), des sous-titres avec l'option `sous-titres`.
- Pas de clonage de voix, pas de 3D réaliste.
- Un film fait avec la version 0.7 ou plus ancienne ne se retouche plus avec celle-ci.

## En cas de problème

| Symptôme | Que faire |
|---|---|
| Un rendu échoue pour une raison technique | Relancer `/harnais-video:installer` : il diagnostique et répare |
| Claude tourne en rond sur un défaut | Il doit s'arrêter après deux relectures bloquantes, ou deux retouches de suite sans gain net ; dites-lui ce qui compte le plus pour vous |
| Vous reprenez un film un autre jour | Ouvrez Claude Code dans le dossier du film : il relit son journal et reprend où il en était |
