---
name: revue-planche
description: Lit la planche contact et les images clés d'un film contre le brief, le look et la timeline, pour repérer ce que les contrôles automatiques ne voient pas — composition, hiérarchie, répétition, lisibilité réelle, continuité des coupes. À utiliser dans la boucle des images clés après chaque contrôle `images-cles`, et avant de présenter la porte 3.
---

# Lire la planche

Les contrôles mesurent ; ils ne regardent pas. Cette lecture est le seul moment où l'agent voit réellement le film avant la personne. Ouvrir les images : ne pas déduire leur contenu du code.

## Quoi ouvrir

Le rapport `images-cles` liste, sous « À lire » :

| Fichier | Ce qu'il montre |
|---|---|
| `review-beats.jpg` | Une image par scène et par temps fort : la vue d'ensemble |
| `review-seam-NN.jpg` | Cinq images autour de chaque coupe : la continuité |
| `review-phone.jpg` | Le film à la taille d'un téléphone : la lisibilité réelle |

Ouvrir les trois avec l'outil de lecture d'image. Pour un détail, relire une image seule dans le même dossier.

## Grille de lecture

Relire `brief.md` avant. Pour chaque scène, répondre par oui ou non :

| Question | Si non |
|---|---|
| L'idée du brief (bloc 2) est-elle ce qu'on retient de cette image ? | Revoir la hiérarchie : un seul élément dominant par image |
| Tout le contenu demandé (bloc 5) apparaît-il, sans rien d'inventé ? | Ajouter ce qui manque, retirer ce qui n'a pas été demandé |
| Rien de ce que la personne refuse (bloc 7) n'apparaît-il ? | Le retirer |
| Le texte est-il lisible sur la planche téléphone ? | Grossir ou raccourcir le texte, pas l'image |
| L'image respecte-t-elle le look : couleurs, polices, marges ? | Revenir aux variables de `look.json` |
| L'image est-elle composée (alignements, respiration, rien de collé au bord) ? | Reprendre la mise en page |
| Cette entrée est-elle différente de celles des autres scènes ? | Changer l'entrée : jamais deux fois la même |
| Un titre posé reste-t-il immobile d'une image à l'autre ? | Retirer le flottement |

Pour chaque coupe (`review-seam`) :

| Question | Si non |
|---|---|
| Le mouvement garde-t-il la même direction de part et d'autre ? | Inverser ou aligner le sens d'une des deux scènes |
| L'image juste avant la coupe est-elle en mouvement, pas déjà vide ? | Raccourcir la sortie pour qu'elle finisse sur la coupe |
| La première image de la scène suivante a-t-elle déjà quelque chose à voir ? | Avancer l'entrée |

La première image du film sert de vignette : elle doit déjà montrer le titre ou l'image clé.

## Rendre compte

Lister chaque « non » avec la scène, ce qui est vu sur l'image, et la correction prévue. Ajouter ces écarts à « Écarts ouverts » dans `journal.md`. S'il n'y a aucun « non », le dire en une ligne, en citant les images lues.

Ne pas confondre : cette lecture juge des images fixes. La fluidité du mouvement et l'émotion de la musique ne se jugent qu'au visionnage, par la personne.
