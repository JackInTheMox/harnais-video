---
name: regles-motion
description: Règles de métier du motion design appliquées à chaque animation d'un film du harnais — tempo et coupes, courbes d'accélération par rôle, ressorts, décalages, transitions, typographie, son, et les règles de déterminisme du code. À utiliser avant d'écrire ou de modifier toute scène (compositions/*.html) ou la bande-son (audio/bande.js).
---

# Règles de métier

Ces valeurs sont les valeurs par défaut. Le brief peut en changer une, jamais les ignorer : un changement se note dans `journal.md`, à « Décisions ».

## Le gabarit d'une scène

Une scène est un fichier `compositions/<id>.html`, entièrement dans `<template>`, avec trois parties : le style, le contenu, le script.

```html
<template>
  <style>
    #root { position: absolute; inset: 0; background: var(--fond); font-family: var(--police-titre); }
    #intro-titre { color: var(--encre); font-size: var(--taille-titre); }
  </style>
  <div id="root" data-composition-id="intro" data-width="1920" data-height="1080">
    <h1 id="intro-titre">Titre</h1>
  </div>
  <script>
    (function () {
      const s = harnais.scene("intro");   // grille locale de la scène
      const c = harnais.courbes;          // courbes par rôle
      const tl = gsap.timeline({ paused: true });
      tl.fromTo("#intro-titre", { x: -80 }, { x: 0, ease: c.entree, duration: s.d(2) }, s.t(0));
      window.__timelines["intro"] = tl;
    })();
  </script>
</template>
```

- L'identifiant de la scène est le même à quatre endroits : nom du fichier, `data-composition-id`, `harnais.scene("…")`, `window.__timelines["…"]`.
- Préfixer chaque identifiant d'élément par celui de la scène (`#intro-titre`) : les scènes partagent la même page.
- Le temps s'écrit sur la grille : `s.t(n)` est la seconde du temps n de la scène, `s.d(n, depuis)` la durée de n temps. Jamais de secondes en dur.

## Déterminisme (bloquant, vérifié avant chaque rendu)

Chaque image est une fonction pure de son numéro. C'est ce qui permet d'extraire n'importe quelle image pour la contrôler.

- Timeline GSAP en pause ; `tl.fromTo()`, jamais `tl.from()`.
- Aucune horloge (`Date.now`, `performance.now`), ni `requestAnimationFrame`, `setTimeout`, `setInterval`.
- Aucun hasard sans graine : `harnais.hasard(graine)` à la place de `Math.random`.
- Aucun appel réseau (`fetch`) : la donnée est dans le film.
- Aucune couleur ni police en dur : uniquement les variables de `look.json` (`var(--fond)`, `var(--police-titre)`…).
- Pas de `repeat: -1`.

## Mouvement

| Domaine | Règle par défaut |
|---|---|
| Tempo | On coupe sur les temps, on change de mise en page sur les mesures |
| Coupe | Au pic de vitesse, même direction et même vitesse de part et d'autre |
| Entrées | Longue décélération : `c.entree` (expo.out), `c.entreeDouce` (power4.out) |
| Mouvements de caméra | Accélération puis décélération : `c.camera` (power2.inOut) |
| Sorties | Accélération : `c.sortie` (power3.in), 40 à 50 % plus courtes que les entrées |
| Courbes | Jamais une seule courbe pour tous les éléments |
| Ressorts | `harnais.ressort(0.7 à 0.85)` ; on fait rebondir position et taille, jamais l'opacité ni la couleur |
| Décalages | Lettres : 1 image (`harnais.decalages.lettres`) ; mots : 60 à 120 ms ; éléments de liste : 40 à 80 ms |
| Enchaînement | L'élément suivant part quand le précédent est fait à 30 à 50 % |
| Mouvements rapides | 0,3 à 0,6 s, avec flou de mouvement : 6 à 12 px sur le texte, 15 à 20 px plein cadre |
| Transitions | 3 à 5 types par film, chacun provoqué par un élément à l'écran ; au plus un tiers de coupes sèches |
| Entrées | Jamais deux fois la même entrée dans un film |

## Texte

| Domaine | Règle par défaut |
|---|---|
| Titres | Un titre posé ne bouge plus : ni flottement, ni pulsation |
| Lecture | Un texte reste immobile pendant qu'on le lit ; compter 0,3 s par mot une fois la ligne complète |
| Polices | Inter, Space Grotesk, Instrument Serif, Geist et JetBrains Mono interdites sauf charte |
| Première image | Elle sert de vignette : le titre ou l'image clé y est déjà visible |
| Cadre | Tout texte reste dans la zone de sécurité du format |

Un passage volontairement immobile (un titre le temps de le lire) se **déclare** dans `timeline.json`, à `tenues`. Sinon le contrôle le signale comme image figée.

## Son

La bande-son s'écrit dans `audio/bande.js` avec Tone.js ; le harnais la calcule hors ligne. `temps(n)` donne la seconde du temps n du film.

| Domaine | Règle par défaut |
|---|---|
| Synchro | Le pic de chaque bruitage arrive une image après l'impact visuel : `temps(n) + image` |
| Niveaux | Impacts 3 à 6 dB au-dessus du fond musical |
| Variété | 2 ou 3 variantes de tout bruitage répété |
| Volume final | −16 à −14 LUFS, pic vrai ≤ −1 dBTP |
| Fin | La musique tient jusqu'à la dernière image ; un silence voulu se déclare dans `timeline.json`, à `silences` |

Le volume se règle par le gain de sortie (`new Tone.Gain(…)`) : c'est une correction mécanique, pas une réécriture.
