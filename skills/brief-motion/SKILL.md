---
name: brief-motion
description: Vérifie le brief d'un film (les sept blocs de brief.md), pose les questions manquantes, annonce les valeurs par défaut et prépare les portes 1 (brief) et 2 (choix entre trois variantes de look, avec import possible de la charte depuis le site du client). À utiliser dès qu'un brief.md vient d'être rempli ou modifié, quand la personne décrit le film qu'elle veut, ou quand il faut proposer un style.
allowed-tools: Bash(node *)
---

# Brief et look

Le brief est écrit par la personne, avec ses mots : ni code couleur, ni BPM. L'agent traduit ; il n'invente pas la demande.

## Porte 1 — le brief

### Vérifier les blocs

| Bloc | Obligatoire | Valeur par défaut si vide |
|---|---|---|
| 1. La demande | oui | — poser la question |
| 2. L'idée | oui | — poser la question |
| 3. Durée et énergie | non | 20 secondes, énergie « posée » |
| 4. Le style | non | trois variantes proposées à la porte 2 |
| 5. Le contenu à montrer | oui | — poser la question |
| 6. Le son | non | musique créée pour le film, aucune voix |
| 7. Ce que vous ne voulez pas | non | seulement les interdits généraux du harnais |

- Un bloc obligatoire vide ou vague (« une vidéo sympa ») : poser une question précise, une par manque. Ne pas remplir à la place de la personne.
- L'idée (bloc 2) doit tenir en une phrase. Si elle en fait trois, demander laquelle prime.
- Une voix demandée : c'est l'option `voix-synthese` (skill `option`). Si elle n'est pas active, proposer de l'ajouter avant de valider le brief.
- Durée hors de 5 à 90 secondes, sous-titres, clonage de voix, musique fournie ou 3D réaliste : pas disponible. Le dire, et proposer ce qui est faisable.

### Traduire l'énergie en tempo

| Énergie | BPM | Usage |
|---|---|---|
| calme | 80 à 90 | institutionnel, contemplatif |
| posée | 100 à 110 | explicatif, présentation |
| vive | 118 à 126 | lancement, réseaux sociaux |
| percutante | 132 à 140 | teaser court |

Choisir un tempo dont le temps tombe sur un nombre entier d'images quand c'est possible (120 BPM à 30 images/s = 15 images par temps) : les coupes sont plus nettes.

### Présenter la porte 1

Résumer en cinq lignes : à quoi sert le film, l'idée, la durée et le tempo retenus, le contenu, le son. Lister à part chaque valeur par défaut appliquée. Attendre la décision, puis l'enregistrer avec `/harnais-video:porte 1 ok` (ou `refus` avec le motif).

Les interdits généraux s'appliquent toujours, sans les redemander : pas d'image figée non prévue, pas deux fois la même entrée, texte immobile pendant sa lecture, pas de police par défaut sauf charte.

## Porte 2 — trois variantes de look

Proposer trois variantes réellement différentes (pas trois nuances de la même), pour que la personne choisisse au lieu de dépendre du premier tirage.

### Si le film a déjà un habillage

`look.json` contient alors `"charte": { "source": "habillage …" }`. Les trois variantes emploient ses couleurs et ses polices, sans en ajouter : fond clair, fond sombre, couleur d'accent dominante. Recopier le bloc `charte` dans chaque variante, et suivre `consignes.md` s'il existe.

### Si la personne a un site ou une charte

```
node "${CLAUDE_PLUGIN_ROOT}/lib/charte.mjs" . <adresse du site>
```

La commande relève les couleurs et les polices du site et les affiche. S'en servir pour les trois variantes (trois façons d'employer la même charte : fond clair, fond sombre, couleur d'accent dominante) et ajouter `"charte": { "source": "<adresse>" }` dans chaque look. Une police de la charte doit être fournie en fichier `.woff2` dans `assets/fonts/` : la demander à la personne, ne pas la télécharger ailleurs.

### Écrire les variantes

Écrire trois fichiers `looks/<nom>.json`, au même format que `look.json`, avec des noms parlants (`sobre`, `chaleureux`, `contraste`). Contraintes :

- Contraste du texte sur le fond : au moins 4,5:1 (3:1 pour les grands titres).
- Polices interdites hors charte : Inter, Space Grotesk, Instrument Serif, Geist, JetBrains Mono.
- Chaque police a son fichier dans `assets/fonts/`. Le gabarit fournit Outfit.

### Rendre et présenter

```
node "${CLAUDE_PLUGIN_ROOT}/lib/variantes-look.mjs" . --temps <temps du film>
```

Produit une image par variante et une planche `looks/variantes.png`. Choisir un temps où le titre est posé. Montrer la planche, décrire chaque variante en une ligne, attendre le choix.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/variantes-look.mjs" . --choisir <nom>
```

Puis `/harnais-video:porte 2 ok`. Après un refus, écrire trois **nouvelles** variantes qui tiennent compte du motif ; ne pas reproposer les mêmes.
