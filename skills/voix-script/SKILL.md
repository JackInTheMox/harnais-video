---
name: voix-script
description: Ajoute une voix de synthèse française à un film — écrit les répliques dans film.json, les génère, vérifie qu'elles disent leur texte et règle la prononciation. À utiliser quand le brief demande une voix, une narration ou un texte à dire, et que l'option voix-synthese est active.
allowed-tools: Bash(node *)
---

# Voix de synthèse

La voix est générée sur la machine (Kokoro), puis retranscrite (Whisper) et comparée à son texte. Si l'option n'est pas active, passer d'abord par le skill `option`.

## Déclarer, générer, placer

Dans `film.json` :

```json
"voix": {
  "voix": "ff_siwis",
  "vitesse": 0.9,
  "langue": "fr",
  "lexique": { "brief": "brif" },
  "repliques": [
    { "id": "accroche", "debut_s": 0.8, "texte": "Une phrase courte, dite par la voix." }
  ],
  "pistes": { "voix": "atelier/voix.wav", "reste": "atelier/reste.wav" }
}
```

```
node "${CLAUDE_PLUGIN_ROOT}/lib/dire.mjs"
```

Chaque réplique sort dans `voix/<id>.wav`, avec sa durée ; `voix/manifest.json` donne l'instant de chaque mot. Seules les répliques modifiées sont refaites. Les placer dans le mixage à leur `debut_s`.

`pistes` : exporter deux fichiers du mixage, aux niveaux du film, la voix seule et tout le reste. Le contrôle s'en sert pour vérifier que la voix domine d'au moins 10 LU quand elle parle.

## À savoir

- Environ trois mots par seconde à vitesse 0,9.
- Sigles, mots anglais et noms propres sont les premiers mal prononcés : les prévoir au `lexique`. Il ne change que ce que la voix lit.
- L'écran et la voix gagnent à ne pas dire la même phrase.

## Écarts

| Écart | Correction |
|---|---|
| Mot manquant ou ajouté | Reformuler, ou ajouter le mot au lexique |
| Déborde sur la suivante ou sur la fin | Raccourcir le texte, ou décaler |
| Voix trop proche de la musique | Monter la voix, ou baisser le reste pendant qu'elle parle |

Personne n'a écouté cette voix. Le dire au visionnage, et demander d'écouter les mots du lexique.
