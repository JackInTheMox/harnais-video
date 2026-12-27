---
name: histoire
description: Écrit au moins trois histoires pour un film, les fait juger à l'aveugle par deux sous-agents qui ne les ont pas écrites, puis écarte celles qui font comprendre quelque chose de faux et classe les autres pour aider la personne à choisir. À utiliser juste après la porte 1 (brief validé), avant les variantes de look et l'écriture des scènes, ou quand l'accroche ou le récit d'un film ne convainc pas ; la porte 2 est refusée tant que ce contrôle n'est pas passé.
allowed-tools: Bash(node *), Agent
---

# Contrôler l'histoire

Un film peut passer tous les contrôles d'image et de son et raconter la mauvaise chose. Ce contrôle a lieu avant les scènes, quand réécrire ne coûte qu'une phrase.

## 1. Écrire au moins trois histoires

Dans `histoires.json`, à la racine du film :

```json
{
  "sources": ["source.md"],
  "histoires": [
    {
      "id": "nom-court",
      "nom": "Nom lisible",
      "scenes": [
        { "texte": "Texte exact à l'écran", "image": "Ce qu'on voit, en une phrase" }
      ]
    }
  ]
}
```

- Trois angles réellement différents, pas trois formulations du même. Chacune porte l'idée du bloc 2 et le contenu du bloc 5.
- La première scène est l'accroche. Elle doit rester vraie lue seule, avec son image.
- `sources` : les fichiers du film qui disent ce qui est vrai (fiche, page du produit). Sans source, les juges comparent au brief seul.
- S'il existe un film de référence à égaler, ajouter son histoire avec `"reference": true`. Elle est jugée avec les autres sans être signalée ; une histoire moins bonne qu'elle porte une remarque, sans être écartée.

Une méthode ou une grille peut servir à écrire. **Elle ne sert pas à juger** : une histoire notée avec la grille qui l'a produite sort toujours bien notée. Ne la donner ni aux juges, ni dans `histoires.json`.

## 2. Faire juger

```
node "${CLAUDE_PLUGIN_ROOT}/lib/histoire.mjs" preparer
```

La commande crée un dossier par juge, avec les mêmes histoires sans nom et dans un ordre différent. Lancer **deux** sous-agents `harnais-video:juge` neufs, en parallèle, avec pour seule consigne :

```
Dossier à juger : <chemin complet de reports/histoire/juge-1>
```

Ne dire ni qui a écrit, ni laquelle est préférée, ni ce qui a été corrigé. Ne pas modifier `reponse.json`.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/histoire.mjs" enregistrer
```

## 3. La vérité bloque, le goût conseille

| Règle | Effet |
|---|---|
| Un juge comprend une chose que la source ne dit pas | Écartée, même si elle est première partout |
| Dernière sur l'accroche ou sur l'histoire entière | Une remarque, rien de plus |
| Moins bonne que la référence sur l'un des deux | Une remarque, rien de plus |

Les juges lisent un texte, pas un film : leur classement ne prédit pas ce que la personne préférera à l'écran. Il n'y a ni note ni seuil chiffré.

Parmi les histoires admises, la plus équilibrée est proposée et écrite dans `histoire.json`. La personne peut en prendre n'importe quelle autre. Les scènes reprennent ses textes à la lettre ; le contrôle des images clés signale un texte qui manque.

## 4. Selon le résultat

- **Code 0** : au moins une histoire est admise. À la porte 2, les montrer **toutes**, avec leurs remarques, et dire laquelle est proposée sans présenter les autres comme des échecs. Si la personne en préfère une autre : `histoire.mjs choisir <id>`.
- **Les juges ne mettent pas la même en tête** : le choix est serré, le dire à la personne.
- **Code 2** : toutes font comprendre quelque chose de faux. Lire les motifs, réécrire, puis reprendre à l'étape 2 avec de **nouveaux** juges.
- **Code 3** : deux jugements de suite sans histoire admise. S'arrêter et montrer les histoires et les motifs à la personne.
- **Code 1, réponse incomplète** : relancer ce juge seulement.

Toute retouche du brief, des histoires ou d'une source périme le jugement.

Un juge peut se tromper. Ne pas l'écarter seul : montrer à la personne la phrase et le motif. Si elle valide quand même :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/porte.mjs" 2 ok "motif donné par la personne" --malgre-histoire
```

## Ce que ce contrôle ne juge pas

Le rythme, la musique et l'émotion du film fini. Des juges ne sont pas le public : la personne garde le dernier mot aux portes 2 et 4.
