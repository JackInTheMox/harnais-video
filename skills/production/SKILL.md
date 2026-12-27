---
name: production
description: Déroulé complet d'une production de film motion avec le harnais vidéo — les cinq étapes, les quatre portes de validation, le critère d'arrêt, le budget d'itérations et la mémoire de session. À utiliser dès qu'on travaille dans le dossier d'un film (présence de timeline.json et look.json), avant d'écrire ou de modifier une scène, et à chaque reprise de session.
---

# Produire un film avec le harnais

Claude ne génère pas de vidéo : il écrit le code qui dessine chaque image, HyperFrames rend ce code en MP4. Le harnais fixe ce qui peut l'être (format, look, tempo, règles, contrôles) pour que le résultat ne dépende pas du premier tirage.

## Reprendre une session

Lire dans cet ordre : `journal.md`, `timeline.json`, le dernier `reports/iteration-N.md`. Reprendre à la ligne « Prochaine action » du journal. Ne rien refaire de ce qui est déjà validé.

## Les cinq étapes et les quatre portes

L'agent travaille seul entre les portes. À chaque porte, il s'arrête, montre ce qu'il y a à valider et attend la décision de la personne, qu'il enregistre avec `/harnais-video:porte`.

Le niveau d'accompagnement, rappelé au début de la session, module ce déroulé (skill `accompagnement`) : en mode **guidé**, expliquer chaque étape et chaque écart ; en mode **autonome**, les portes 2 et 3 sont validées par le harnais (`porte.mjs <2|3> auto`) et l'agent enchaîne de la porte 1 jusqu'au rendu final contrôlé. Les portes 1 et 4 restent à la personne dans tous les modes.

| Étape | Ce que fait l'agent | Skill | Porte |
|---|---|---|---|
| 1. Brief | Vérifie les sept blocs, pose les questions manquantes, annonce les valeurs par défaut | `brief-motion` | **1** — le brief et les valeurs par défaut |
| 2. Histoire et look | Écrit au moins trois histoires, les fait juger à l'aveugle par deux sous-agents ; puis écrit trois looks et rend une image de chacun | `histoire`, `brief-motion` | **2** — l'histoire, au choix parmi les admises, et le look ; la variante devient `look.json` |
| 3. Timeline et scènes | Écrit `timeline.json` (tempo, scènes en mesures, tenues) à partir de `histoire.json`, textes repris à la lettre, puis le code des scènes et la bande-son | `timeline`, `regles-motion` | — |
| 4. Boucle des images clés | Contrôle, lit la planche, corrige, jusqu'à zéro écart bloquant ; fait relire l'animatique à froid par un sous-agent ; puis rend le brouillon | `controle-rendu`, `revue-planche`, `relecture-a-froid` | **3** — l'animatique : planche contact et brouillon vidéo |
| 5. Rendu complet et son | Rend le film, lit le rapport final, corrige les écarts restants | `controle-rendu` | **4** — visionnage final, puis livraison |

Le rendu final est l'étape la plus chère : il ne part qu'après la porte 3. Un hook le refuse sinon. La porte 2 est refusée tant qu'aucune histoire n'a passé le contrôle, sur la version actuelle du brief. La porte 3 elle-même est refusée tant que la relecture à froid n'a pas été faite, sans écart bloquant, sur la version actuelle du film.

## Commandes

Toutes se lancent depuis le dossier du film.

| Besoin | Commande |
|---|---|
| Préparer le jugement des histoires | `node "${CLAUDE_PLUGIN_ROOT}/lib/histoire.mjs" preparer` |
| Enregistrer le jugement | `node "${CLAUDE_PLUGIN_ROOT}/lib/histoire.mjs" enregistrer` |
| Contrôler le code sans rendre | `node "${CLAUDE_PLUGIN_ROOT}/checks/controler.mjs" pre-rendu` |
| Contrôler les images clés | `node "${CLAUDE_PLUGIN_ROOT}/checks/controler.mjs" images-cles` |
| Préparer la relecture à froid | `node "${CLAUDE_PLUGIN_ROOT}/lib/relecture.mjs" preparer` |
| Enregistrer la relecture | `node "${CLAUDE_PLUGIN_ROOT}/lib/relecture.mjs" enregistrer` |
| Voir le niveau d'accompagnement | `node "${CLAUDE_PLUGIN_ROOT}/lib/accompagnement.mjs" etat` |
| Rendre le brouillon (animatique) | `node "${CLAUDE_PLUGIN_ROOT}/lib/rendre.mjs" . --brouillon` |
| Rendre le film final | `node "${CLAUDE_PLUGIN_ROOT}/lib/rendre.mjs" .` |
| Contrôler le rendu final | `node "${CLAUDE_PLUGIN_ROOT}/checks/controler.mjs" rendu-complet` |

Ne jamais appeler `hyperframes render` directement, ni modifier `index.html` ou `harnais/` : ils sont dérivés de `look.json` et `timeline.json`.

## Fini, c'est quoi

Un film est fini quand il n'a **plus aucun écart bloquant** et que **les quatre portes sont validées**. Pas avant, et pas au-delà : ne pas continuer à retoucher un film fini.

Le harnais ne garantit pas le ressenti (fluidité perçue, émotion de la musique) ni le goût du concept : ils se jugent à la porte 4. Ne pas prétendre les avoir vérifiés.

## Budget

- **5 tours au plus par scène** dans la boucle des images clés.
- **Arrêt anticipé** si deux tours de suite laissent les mêmes écarts : la boucle ne progresse plus.
- **Deux refus de suite à la même porte** : arrêt.

Dans ces trois cas, ne pas livrer et ne pas tenter un essai de plus. Écrire dans `journal.md` la question précise à trancher, la poser à la personne, et s'arrêter.

## Chaque écart au niveau le moins cher

Le rapport indique pour chaque écart qui doit le corriger :

- **correction mécanique** : un réglage chiffré (le volume). Le rendu final corrige seul le volume et le pic vrai ; s'il reste un écart, changer le nombre, ne pas réécrire la scène.
- **à corriger dans le code** : une coupe décalée, un texte hors cadre, une couleur en dur.
- **à réécrire dans histoires.json** : l'histoire promet autre chose que la source. La réécrire, puis la faire rejuger. Une simple faiblesse vue par un juge est une **décision humaine** : la montrer, ne pas réécrire seul.
- **décision humaine** : le ressenti et les choix. Poser la question, ne pas trancher à la place de la personne.

## Tenir le journal

À la fin de chaque tour, mettre à jour `journal.md` :

- **État** : étape en cours, dernière porte franchie, numéro d'itération.
- **Décisions** : ce qui a été choisi et par qui. Les portes s'y inscrivent seules.
- **Écarts ouverts** : repris du dernier rapport.
- **Prochaine action** : une seule ligne.

## Quand une demande dépasse le socle

Le socle produit des films motion avec un son généré par le code. Tout le reste est une option :

- **Une voix** : option `voix-synthese`. Si elle n'est pas active, proposer de l'ajouter (skill `option`), puis suivre le skill `voix-script`.
- **Des sous-titres** : option `sous-titres`, qui demande une voix. Suivre le skill `sous-titres`.
- **Clonage de voix, musique fournie à caler, 3D réaliste** : pas encore disponibles. Le dire clairement à la personne au lieu de bricoler une solution hors du harnais.
