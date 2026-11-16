---
name: voix-script
description: Ajoute une voix de synthèse française à un film — écrit les répliques dans timeline.json, les cale sur les scènes, règle le lexique de prononciation et le mixage voix et musique, puis lit le contrôle voix contre script. À utiliser quand le brief demande une voix, une narration ou un texte à dire, et que l'option voix-synthese est active.
allowed-tools: Bash(node *)
---

# Voix de synthèse

La voix est générée sur la machine (Kokoro), puis retranscrite (Whisper) et comparée à son texte. Si l'option n'est pas active, passer d'abord par le skill `option`.

## Déclarer les répliques

Dans `timeline.json` :

```json
"voix": {
  "voix": "ff_siwis",
  "vitesse": 0.9,
  "langue": "fr",
  "lexique": { "brief": "brif" },
  "repliques": [
    { "id": "accroche", "scene": "accroche", "debut_temps": 1.5, "texte": "Une phrase courte, dite par la voix." }
  ]
},
"mixage": { "voix": 1.45, "musique": 1, "musique_sous_voix": 0.2 }
```

| Champ | Sens |
|---|---|
| `id` | Minuscules, chiffres, tirets ; unique |
| `scene`, `debut_temps` | Où la réplique commence, en temps de sa scène |
| `texte` | Ce que la voix dit. Écrit comme on parle : phrases courtes, une idée par phrase |
| `vitesse` | 1 par défaut ; 0,9 pour un explicatif posé |
| `lexique` | Prononciation des mots mal dits. Ne change que ce que la voix lit, pas le texte affiché |

## Écrire pour la voix

- Une réplique par scène, deux au plus. La voix dit environ trois mots par seconde à vitesse 0,9.
- Laisser au moins un temps de silence avant et après chaque réplique : elle ne commence pas sur la coupe.
- La voix et l'écran ne disent pas la même phrase mot pour mot : l'écran montre l'idée, la voix l'explique.
- Sigles, mots anglais et noms propres sont les premiers mal prononcés : les prévoir au lexique.

## Générer et contrôler

```
node "${CLAUDE_PLUGIN_ROOT}/checks/controler.mjs" pre-rendu
```

La première fois, chaque réplique est générée puis retranscrite (quelques secondes chacune). Ensuite, seules les répliques modifiées sont refaites. Trois contrôles sont bloquants :

| Contrôle | Écart type | Correction |
|---|---|---|
| Voix contre script | « mot manquant : savoir ; mots ajoutés : à, voir » | Reformuler la phrase, ou ajouter le mot au lexique |
| Débordement | « déborde de 0,40 s sur la suivante » | Raccourcir le texte, ou décaler la réplique suivante |
| Voix devant la musique | « la voix n'est que 1,2 LU au-dessus de la musique » | Monter `mixage.voix`, baisser `mixage.musique_sous_voix` |

Le rapport cite ce qui a été entendu. Un mot dit correctement mais écrit autrement par la transcription (« Arnais » pour « harnais ») ne compte pas comme une faute.

## Régler le mixage

La musique baisse d'elle-même pendant chaque réplique. Trois réglages, tous mécaniques :

- `mixage.voix` : niveau de la voix (1 = inchangé ; 1,4 ≈ +3 dB).
- `mixage.musique_sous_voix` : niveau de la musique pendant la voix (0,2 à 0,35).
- Le gain de sortie de `audio/bande.js` : niveau de la musique seule.

Viser une voix au moins 10 LU au-dessus de la musique, et un film entre −16 et −14 LUFS. Régler d'abord l'écart voix et musique, puis le volume d'ensemble.

## Ce que les contrôles ne jugent pas

Que la voix soit agréable, bien rythmée, et que ses intonations tombent juste : cela s'écoute à la porte 4. Le dire à la personne, et lui demander d'écouter en particulier les mots du lexique.
