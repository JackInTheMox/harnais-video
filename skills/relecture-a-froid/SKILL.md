---
name: relecture-a-froid
description: Fait relire l'animatique d'un film par un sous-agent qui n'a vu ni le code ni la conversation — prépare son dossier (brief et planches), lance le relecteur, enregistre ses écarts au rapport, corrige et relit. À utiliser une fois la boucle des images clés sans écart bloquant, avant de présenter la porte 3 ; la porte 3 est refusée tant que cette relecture n'est pas faite sur la version actuelle du film.
allowed-tools: Bash(node *), Agent
---

# Relecture à froid

Celui qui a écrit une scène voit ce qu'il a voulu faire, pas ce qui est à l'image. Un relecteur qui n'a que le brief et les planches voit ce que verra la personne. C'est la dernière vérification avant de lui montrer l'animatique.

## Quand

Après la boucle des images clés (`controle-rendu`, `revue-planche`) sans écart bloquant, et avant la porte 3. Toute retouche d'une scène, de la timeline, du look ou du brief périme la relecture : elle est à refaire.

## Déroulé

1. Préparer le dossier du relecteur, depuis le dossier du film :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/relecture.mjs" preparer
```

Le dossier `reports/relecture/` contient la consigne, une copie du brief et les planches. Rien d'autre.

2. Lancer le sous-agent `harnais-video:relecteur` avec l'outil Agent. Sa consigne tient en une ligne : le chemin complet du dossier.

```
Dossier à relire : <chemin complet de reports/relecture>
```

3. Quand il a fini, enregistrer sa réponse :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/relecture.mjs" enregistrer
```

La commande écrit un rapport d'écarts comme les autres contrôles. Code de sortie 2 s'il reste un écart bloquant.

4. S'il y a des écarts bloquants : les corriger dans les scènes, repasser `images-cles`, puis reprendre à l'étape 1 avec un **nouveau** relecteur.

## Garder le relecteur à froid

La valeur de cette étape tient à ce que le relecteur ignore. Dans sa consigne :

| Ne pas écrire | Pourquoi |
|---|---|
| Ce que le film est censé montrer | Il le lit dans le brief, puis vérifie qu'il le voit |
| Ce qui vient d'être corrigé | Il chercherait à confirmer la correction |
| « Vérifie que tout est bon » | Il confirmerait |
| Le chemin du film ou d'une scène | Il n'a pas à voir le code |

Ne pas reprendre un relecteur déjà lancé pour la relecture suivante : il n'est plus à froid. Ne pas modifier `reponse.json`.

## Lire ses écarts

- **Bloquant** : un contenu du brief absent ou faux, un élément refusé qui apparaît, un texte illisible ou coupé, une idée qui ne passe pas. À corriger.
- **Avertissement** : composition, style, première image après une coupe. À corriger si c'est peu coûteux ; sinon le dire à la porte 3.
- « Le relecteur n'a pas ouvert… » ou « réponse illisible » : la relecture ne compte pas. La relancer.

Le relecteur peut se tromper. Si un écart bloquant paraît faux, ouvrir l'image qu'il cite. S'il a raison, corriger. S'il a tort, ne pas l'écarter seul : montrer l'image et l'écart à la personne à la porte 3. Si elle valide quand même, enregistrer sa décision avec son motif :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/porte.mjs" 3 ok "motif donné par la personne" --malgre-relecture
```

## Budget

Deux relectures au plus par animatique. Si la deuxième laisse encore un écart bloquant, s'arrêter et poser la question à la personne, avec les images citées.

## Ce que la relecture ne juge pas

Des images fixes seulement : ni le mouvement, ni la musique, ni la voix. Ils se jugent sur le brouillon et au visionnage, par la personne.
