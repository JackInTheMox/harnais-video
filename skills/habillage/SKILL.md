---
name: habillage
description: Emploie ou crée un habillage, c'est-à-dire la marque d'une entreprise (couleurs, polices, logos, prononciation des sigles, règles) rangée dans un dossier à part et réutilisée d'un film à l'autre. À utiliser quand la personne parle de sa charte, de sa marque ou de son logo pour plusieurs films, ou veut changer la marque d'une série.
argument-hint: "<verifier|choisir|retirer|etat> [dossier]"
allowed-tools: Bash(node *)
---

# Habillage

Le harnais ne contient aucune marque. Un habillage vit hors du plugin, dans le dossier de la personne ou dans son propre dépôt. Ne jamais en écrire un dans le plugin installé : une mise à jour l'effacerait.

Une entreprise peut livrer sa propre déclinaison du harnais, marque comprise (`entreprise.json` à la racine du dépôt). Sa marque sert alors par défaut, sans rien choisir ; `retirer` y ramène.

## Employer un habillage

```
node "${CLAUDE_PLUGIN_ROOT}/lib/habillage.mjs" <verifier|choisir|retirer|etat> [dossier]
```

`choisir` le retient pour les prochains films. Les films existants ne changent pas : chacun garde sa copie.

## En créer un

1. Copier `${CLAUDE_PLUGIN_ROOT}/habillages/modele/` là où la personne veut le ranger.
2. Demander ce qui manque : un nom court, quatre couleurs (fond, encre, accent, secondaire), les polices en fichier `.woff2`, le logo. Ne pas inventer une couleur de marque, ni télécharger une police : demander le fichier, et le droit de l'employer.
3. Remplir `habillage.json` et `look.json`. Supprimer `lexique.json` ou `consignes.md` s'ils ne servent pas.
4. Lancer `verifier`, corriger ce qui est signalé, puis `choisir`.
5. Créer un film d'essai et montrer une image avant de s'en servir pour de vrai.

## Ce qui va où

| Réglage | Où |
|---|---|
| Vaut pour toute la marque | l'habillage |
| Vaut pour un seul sujet | `look.json` ou `timeline.json` du film |
| Vaudrait pour n'importe quelle entreprise | le harnais : le signaler, ne pas le bricoler |

Après un changement, augmenter `version` dans `habillage.json` : le film garde trace de celle qu'il a employée.
