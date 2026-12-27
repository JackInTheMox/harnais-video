---
name: porte
description: Enregistre la décision de la personne à l'une des deux portes d'un film, le brief (avant de fabriquer) ou le film (au visionnage, avant de livrer). À utiliser dès que la personne a répondu, pour valider ou pour refuser avec son motif. La porte « film » validée crée le dossier de livraison.
argument-hint: "<brief|film> <ok|refus> [motif en une ligne]"
allowed-tools: Bash(node *)
---

# Enregistrer une décision

Une porte est une décision de la personne, jamais de l'agent. Attendre sa réponse, puis l'enregistrer dans ses mots, depuis le dossier du film :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/porte.mjs" <brief|film> <ok|refus> "<motif>"
```

- Un refus demande un motif. Reprendre ensuite seulement ce qu'il vise.
- `film ok` est refusé tant que le contrôle et la relecture à froid ne sont pas conformes sur la version actuelle. Si la personne accepte quand même un écart, ajouter son motif et `--malgre-ecarts`.
- `film ok` crée `livraison/` : le MP4, une affiche, une planche contact, le dernier contrôle, et les sous-titres s'il y en a.
- Code de sortie 3, deux refus de suite : s'arrêter, citer les deux motifs, demander à la personne ce qu'elle veut.
