---
name: nouveau-film
description: Crée le dossier d'un nouveau film motion à partir du gabarit du harnais (brief à remplir, look, timeline, scènes de départ, bande-son, journal). À utiliser quand la personne veut démarrer une vidéo, un film, un teaser, un titre animé ou un lancement produit, avant toute écriture de scène.
argument-hint: "<nom du film> [--format 16:9|9:16|1:1] [--habillage <dossier>]"
allowed-tools: Bash(node *)
---

# Créer un nouveau film

Un film ne contient que ses données. La méthode, les contrôles et les scripts restent dans le plugin : ne jamais les copier dans le film.

## 1. Créer le dossier

Si le nom ou le format manque, le demander. Formats : `16:9` (présentation, site), `9:16` (réseaux sociaux verticaux), `1:1` (fil d'actualité). Sans indication, prendre `16:9` et le dire.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/nouveau-film.mjs" "<nom du film>" --format <format>
```

Le dossier est créé dans le dossier courant. Si la commande échoue parce que le socle n'est pas installé, lancer `/harnais-video:installer` d'abord.

### Avec la marque de l'entreprise

Si un habillage par défaut a été choisi, il est appliqué sans rien demander : la commande écrit `Habillage : <nom>`. Pour en employer un autre, ajouter `--habillage <dossier>` ; pour un film neutre, `--sans-habillage`. Si le dossier du film contient `consignes.md`, le lire avant d'écrire une scène : ce sont les règles de la marque. Pour créer un habillage, voir le skill `habillage`.

## 2. Ce que contient le dossier

| Fichier | Rôle | Qui l'écrit |
|---|---|---|
| `brief.md` | La demande, en sept blocs | La personne |
| `look.json` | Couleurs, polices, tailles : la seule source du style | L'agent, après la porte 2 |
| `timeline.json` | Format, tempo, scènes en mesures, tenues, sons : la seule source du temps | L'agent |
| `compositions/<scène>.html` | Une scène par fichier | L'agent |
| `audio/bande.js` | La bande-son, écrite en Tone.js | L'agent |
| `lexique.json`, `consignes.md` | Présents si un habillage en fournit | Copiés de l'habillage |
| `journal.md` | État, décisions, écarts ouverts, prochaine action | L'agent, à chaque tour |
| `index.html`, `harnais/` | Dérivés de `look.json` et `timeline.json` | Le harnais : ne jamais les modifier |

## 3. Rendre le film

```
node "${CLAUDE_PLUGIN_ROOT}/lib/rendre.mjs" "<dossier du film>"
```

Ajouter `--brouillon` pour un rendu rapide. Ne pas appeler `hyperframes render` directement : cette commande prépare le film, recalcule la bande-son si elle a changé et impose le rendu reproductible.

## 4. Passer la main

Dire où est le dossier, puis demander à la personne de remplir `brief.md` (blocs 1, 2 et 5 obligatoires), ou de décrire son film pour le remplir avec elle. N'écrire aucune scène tant que le brief n'est pas validé : la suite du déroulé est dans le skill `production`, et la porte 1 dans `brief-motion`.
