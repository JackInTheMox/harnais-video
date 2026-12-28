---
name: nouveau-film
description: Crée le dossier d'un nouveau film motion (brief à remplir, fiche film.json, sources, atelier, journal). À utiliser quand la personne veut démarrer une vidéo, un film, un teaser, un titre animé ou un lancement produit, avant de dessiner quoi que ce soit.
argument-hint: "<nom du film> [--format 16:9|9:16|1:1]"
allowed-tools: Bash(node *)
---

# Créer un nouveau film

Si le nom manque, le demander. Formats : `16:9` (présentation, site ; par défaut), `9:16` (réseaux verticaux), `1:1` (fil d'actualité).

```
node "${CLAUDE_PLUGIN_ROOT}/lib/nouveau-film.mjs" "<nom du film>" --format <format>
```

Le dossier est créé dans le dossier courant.

| Élément | Rôle |
|---|---|
| `brief.md` | La demande, en sept blocs, dans les mots de la personne |
| `sources/` | Documents et images dont le film peut se servir |
| `film.json` | Format, durée, charte, passages voulus |
| `atelier/` | Le travail de l'agent, à sa façon |
| `film.mp4` | Le film |
| `journal.md` | État, décisions, comment refaire le film |
| `reports/`, `logs/` | Écrits par le harnais |

Dire où est le dossier. Demander à la personne de remplir le brief, ou de décrire son film pour le remplir avec elle. La suite est dans le skill `production`. Si elle demande des ébauches avant de choisir son histoire : skill `ebauches`.
