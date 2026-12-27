# Faire un film avec le harnais vidéo

Une page pour produire votre première vidéo motion avec Claude Code. Comptez une demi-heure pour un film de 20 secondes.

## Avant de commencer

Le harnais est installé (`/harnais-video:installer` a rendu le film de bienvenue). Ouvrez Claude Code dans le dossier où vous rangez vos films.

## 1. Créer le film

```
/harnais-video:nouveau-film Mon lancement --format 16:9
```

Formats : `16:9` pour une présentation ou un site, `9:16` pour les réseaux sociaux verticaux, `1:1` pour un fil d'actualité.

## 2. Remplir le brief

Ouvrez `brief.md` dans le dossier créé et répondez avec vos mots. Trois blocs sont obligatoires :

- **La demande** : à quoi sert le film, pour qui, où il sera diffusé.
- **L'idée** : ce que le spectateur doit retenir, en une phrase.
- **Le contenu** : les textes, chiffres et logos à montrer.

Pas besoin de codes couleur ni de tempo : dites « sobre, chaleureux » et « énergie vive », Claude traduit. Vous pouvez aussi décrire le film à Claude et le laisser remplir le brief avec vous.

## 3. Valider les quatre portes

Claude travaille seul entre quatre moments où il s'arrête et vous demande votre décision.

| Porte | Ce qu'on vous montre | Ce que vous décidez |
|---|---|---|
| 1. Brief | Le résumé de votre demande et les choix par défaut | C'est bien ce que je veux |
| 2. Look | Les histoires possibles et trois images de style | L'histoire et le style que je retiens |
| 3. Animatique | Une planche d'images et un brouillon vidéo | Le mouvement me convient |
| 4. Visionnage | Le film fini | Je le prends |

Avant la porte 2, Claude écrit au moins trois histoires. Deux lecteurs indépendants les comparent sans savoir qui les a écrites. Une histoire qui promet plus que votre brief est écartée. Pour les autres, leur classement est un avis : c'est vous qui choisissez.

Pour refuser, dites pourquoi en une phrase : Claude reprend seulement ce qui est visé. Après deux refus de suite à la même porte, il s'arrête et vous demande comment continuer.

### Plus ou moins d'arrêts

Vous pouvez régler combien Claude vous sollicite, à tout moment :

| Vous écrivez | Ce qui change |
|---|---|
| `/harnais-video:accompagnement guide` | Claude annonce chaque étape et explique chaque écart en mots simples. |
| `/harnais-video:accompagnement standard` | Le réglage de départ : les quatre portes. |
| `/harnais-video:accompagnement autonome` | Vous validez le brief, puis Claude enchaîne jusqu'au film fini. Il choisit le look et vous dit pourquoi ; l'animatique est validée par les contrôles et par une relecture indépendante. Vous regardez le film à la fin, avec la liste de ce qui a été décidé sans vous. |

En mode autonome, soignez le brief : c'est votre seule occasion de préciser avant le visionnage. Si le look ne vous convient pas à la fin, refusez en le disant : Claude vous proposera trois variantes à choisir.

## 4. Récupérer le film

Après la porte 4, le dossier `livraison/` contient :

- le film en MP4 ;
- une image d'affiche ;
- une planche contact ;
- le dernier rapport de contrôle.

Le dossier du film, lui, permet de le refaire ou de le modifier plus tard.

## Ce que le harnais vérifie pour vous

Avant chaque porte, des contrôles automatiques tournent : texte dans le cadre et lisible, contraste suffisant, coupes calées sur le rythme, aucune image noire ou figée imprévue, volume et pics du son dans les normes. Vous ne voyez que les écarts qui demandent une action.

## Ce qu'il ne vérifie pas

- **Le ressenti** : la fluidité d'un mouvement et l'émotion d'une musique se jugent en regardant le film. C'est le rôle de la porte 4.
- **Le goût du concept** : les histoires sont comparées entre elles, pas notées dans l'absolu. Votre brief et votre choix à la porte 2 décident.

## Limites de cette version

- Films de 5 à 90 secondes. Une voix française est possible avec l'option `voix-synthese` (`/harnais-video:option ajouter voix-synthese`) ; des sous-titres calés sur cette voix avec l'option `sous-titres`.
- La musique et les bruitages sont créés par le code ; on ne peut pas encore caler le film sur une musique fournie.
- Pas de vidéo générée par un modèle, pas de 3D réaliste.

## En cas de problème

| Symptôme | Que faire |
|---|---|
| Un rendu échoue pour une raison technique | Relancer `/harnais-video:installer` : il diagnostique et répare |
| Claude tourne en rond sur un défaut | Il doit s'arrêter après cinq essais par scène ; dites-lui ce qui compte le plus pour vous |
| Vous reprenez un film un autre jour | Ouvrez Claude Code dans le dossier du film : il relit son journal et reprend où il en était |
