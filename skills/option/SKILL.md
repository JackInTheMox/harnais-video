---
name: option
description: Liste, ajoute ou retire une option du harnais vidéo (voix de synthèse et sous-titres aujourd'hui ; clonage de voix, musique et 3D à venir). À utiliser quand la personne demande une option par son nom, ou dès qu'une demande dépasse le socle — une voix, une narration, un texte à dire, des sous-titres — au lieu de bricoler une solution hors du harnais.
argument-hint: "<lister|ajouter|retirer> [nom]"
allowed-tools: Bash(node *)
---

# Options du harnais

Le socle suffit pour des films motion avec un son généré par le code. Tout le reste est une option, ajoutée une à la fois, quand le besoin apparaît.

## Voir ce qui existe

```
node "${CLAUDE_PLUGIN_ROOT}/lib/option.mjs" lister
```

| Option | Pour quel besoin | État |
|---|---|---|
| `voix-synthese` | Explicatifs narrés, en français | Disponible |
| `sous-titres` | Films vus sans le son ; demande `voix-synthese`, n'installe rien | Disponible |
| Clonage de voix, musique fournie, musique générée, 3D réaliste | — | À venir : le dire, ne pas les simuler |

## Ajouter une option

1. Afficher ce qui sera installé :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/option.mjs" decrire <nom>
```

2. Donner à la personne, en trois lignes, ce qui sera installé, le poids et les précautions. **Attendre son accord.** Une option télécharge des modèles : ne jamais l'installer sans accord.
3. Si un prérequis manque (Python 3 pour la voix), montrer la commande indiquée et attendre l'accord avant de la lancer : elle installe au niveau du système.
4. Installer :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/option.mjs" ajouter <nom>
```

La commande installe l'option dans `~/.harnais-video/options/`, la vérifie, puis rend un test court : pour la voix, une phrase générée puis comparée à son texte. L'option n'est activée que si ce test passe. Compter quelques minutes au premier lancement.

5. Rendre compte : ce qui est installé, le résultat du test, et le skill à utiliser ensuite (`voix-script` pour la voix, `sous-titres` pour les sous-titres).

## Retirer une option

```
node "${CLAUDE_PLUGIN_ROOT}/lib/option.mjs" retirer <nom>
```

Prévenir avant : un film qui se sert de l'option ne pourra plus être rendu sans elle.

## Quand proposer une option sans qu'on la demande

Si le brief ou une demande contient une voix, une narration ou un texte à dire, et que `voix-synthese` n'est pas active : le signaler, proposer de l'ajouter, et attendre la réponse. Ne pas écrire de film « avec voix » sans l'option.
