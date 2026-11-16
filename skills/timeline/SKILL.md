---
name: timeline
description: Écrit ou modifie timeline.json, la seule source du temps d'un film — format, tempo, scènes déclarées en mesures, tenues, silences, image d'affiche — puis crée les fichiers de scène correspondants. À utiliser à l'étape 3 d'une production, après le choix du look, et chaque fois qu'il faut ajouter, retirer, allonger ou déplacer une scène.
allowed-tools: Bash(node *)
---

# Timeline

`timeline.json` décide du temps ; `index.html` en est dérivé et ne se modifie jamais à la main. Tout s'y exprime en **mesures** et en **temps**, jamais en secondes : une mesure fait quatre temps.

## Format du fichier

```json
{
  "format": { "largeur": 1920, "hauteur": 1080, "ips": 30, "zone": "standard" },
  "bpm": 120,
  "scenes": [
    { "id": "ouverture", "debut_mesure": 0, "fin_mesure": 2 },
    { "id": "preuve", "debut_mesure": 2, "fin_mesure": 5 }
  ],
  "tenues": [
    { "scene": "ouverture", "debut_temps": 2, "fin_temps": 7, "motif": "titre posé, le temps de le lire" }
  ],
  "silences": [],
  "affiche_temps": 3
}
```

| Champ | Sens |
|---|---|
| `format` | Créé par `/harnais-video:nouveau-film` ; ne pas le changer en cours de film |
| `bpm` | Tempo, déduit de l'énergie du brief |
| `scenes` | Une entrée par scène, avec son début et sa fin en mesures depuis le début du film |
| `tenues` | Passages volontairement immobiles, en temps **de la scène** (0 = début de la scène) |
| `silences` | Silences voulus, même format que les tenues ; sans `scene`, les temps sont ceux du film |
| `affiche_temps` | Temps du film dont l'image sert d'affiche à la livraison |
| `voix`, `mixage` | Répliques et niveaux d'un film avec voix : voir le skill `voix-script` |

## Calculer les durées

La durée d'un temps vaut `60 / bpm` secondes. À 120 BPM, un temps dure 0,5 s et une mesure 2 s : un film de 20 secondes fait 10 mesures.

1. Partir de la durée du brief et la convertir en mesures entières.
2. Découper en scènes qui commencent et finissent sur une mesure : on change de mise en page sur les mesures.
3. Donner à chaque scène le temps de lire son texte : 0,3 s par mot une fois la ligne complète, et au moins 2 s pour la dernière ligne du film.
4. Garder 5 à 90 secondes au total.

## Règles

- Identifiants de scène en minuscules, chiffres et tirets ; `main` est réservé.
- Les scènes se suivent sans trou : la fin d'une scène est le début de la suivante.
- Une scène de moins d'une mesure est presque toujours trop courte pour être lue.
- Tout passage immobile de plus d'une seconde hors `tenues` est signalé comme image figée : soit l'animer, soit le déclarer avec son motif.

## Après une modification

1. Créer `compositions/<id>.html` pour chaque nouvelle scène (gabarit dans le skill `regles-motion`), supprimer le fichier d'une scène retirée.
2. Vérifier la cohérence :

```
node "${CLAUDE_PLUGIN_ROOT}/lib/preparer.mjs" .
```

La commande refuse une timeline invalide ou une scène sans fichier, et dit quoi corriger. Elle affiche le nombre de scènes, la durée et le nombre d'images.

3. Adapter `audio/bande.js` si la durée a changé : la musique doit tenir jusqu'à la dernière image.
