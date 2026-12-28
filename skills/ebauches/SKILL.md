---
name: ebauches
description: Fait vite trois ébauches muettes d'environ 8 secondes sur un sujet, pour faire réagir la personne et en tirer l'histoire du film. À utiliser seulement si la personne le demande, par exemple « fais-moi des ébauches », « des maquettes rapides », « je ne sais pas encore quelle histoire raconter ». Ne pas l'utiliser pour une demande de film ordinaire, ni pour retoucher un film.
argument-hint: "<sujet>"
allowed-tools: Bash(node *)
---

# Trois ébauches pour trouver l'histoire

Une ébauche sert à faire réagir, pas à plaire. Ce n'est pas un film : ni porte, ni contrôle du film, ni relecture à froid, ni boucle. Une seule vérification : le sujet se reconnaît-il ? Elle ne porte jamais sur le goût. Aller vite.

## 1. Le sujet

Il suffit d'un sujet et de quelques faits. Si les faits manquent, poser une seule question. Ne rien inventer : un chiffre, une promesse ou une citation vient de la personne ou de ses documents.

Créer `ebauches-<sujet>/` dans le dossier courant, sans `film.json`. Y écrire `sujet.md` : le sujet, le public, et les faits, rien d'autre.

## 2. Trois directions

Écrire dans `sujet.md` une ligne par direction : ce que le spectateur va vivre. Les trois diffèrent par l'idée, pas seulement par le décor. Si deux lignes racontent la même chose, en changer une.

Le moyen, le style et l'outil sont libres. Le plus rapide, si rien d'autre ne s'impose : une page par ébauche avec la brique image (skill `briques`), en 1280 × 720, ou dans le format voulu s'il est connu.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/hf.mjs" render e1 -o ebauche-1.mp4 --no-browser-gpu
```

Résultat : `ebauche-1.mp4`, `ebauche-2.mp4`, `ebauche-3.mp4`, muettes, environ 8 secondes chacune.

Puis une seule commande, avant de montrer. Elle fait `planche-1.jpg` et les suivantes, et demande à trois juges isolés, un par ébauche : « De quoi parle cette vidéo ? »

```
node "${CLAUDE_PLUGIN_ROOT}/lib/ebauches.mjs" ebauches-<sujet>
```

Ouvrir les planches et lire les réponses. Corriger une fois, sans redemander aux juges :

- ce qui est faux, illisible ou cassé ;
- le sujet, s'il n'est pas reconnu : le montrer plus tôt ou plus clairement. Si une ébauche le cache exprès, la garder et le dire en la montrant.

Laisser le reste : la personne le dira. Après une correction, `--sans-juge` refait seulement les planches.

Si la commande dit que le contrôle est impossible, continuer sans lui et le dire à la personne. Ne pas le confier à un sous-agent : il connaît déjà le sujet par ses messages.

## 3. Les réactions

Montrer les trois ensemble, en une ligne chacune, sans dire laquelle vous préférez. Préciser que ce sont des ébauches, sans son, et que rien n'est choisi. Signaler une image qui pourrait passer pour un fait. Demander ce qui a marché, ce qui a gêné, ce qui reste en tête. S'arrêter et attendre.

Écrire `reactions.md` : la date, puis les mots exacts de la personne, ébauche par ébauche. Ne pas interpréter.

## 4. L'histoire

Écrire `histoire-proposee.md`, marquée « pas encore validée » : un titre de travail, une durée, l'histoire en quelques étapes, et la réaction dont vient chaque choix. Elle peut mêler plusieurs ébauches ou n'en garder aucune. Les faits restent ceux de `sujet.md`.

La montrer et attendre l'accord. Si aucune ébauche ne fait réagir, le dire et demander ce qui manque, plutôt que d'en refaire trois.

## 5. Vers le film

Une fois l'histoire validée :

1. Créer le film (skill `nouveau-film`).
2. Remplir `brief.md` avec l'histoire, les faits et les réactions utiles. Demander ce qui manque encore.
3. Copier les ébauches et `reactions.md` dans `reference/`, et l'écrire dans le brief : elles donnent la direction, pas le dessin à reprendre.

La suite est le skill `production`, à partir de la validation du brief. L'accord sur l'histoire ne remplace pas l'accord sur le brief.
