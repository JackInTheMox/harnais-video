// Fonctions pures des contrôles : aucune commande lancée ici, tout est testable sans rendu.
import { POLICES_INTERDITES, SEUILS } from './seuils.mjs';

/** Fabrique un écart. `correction` : niveau le moins cher capable de corriger (script, agent, humain). */
export function ecart(controle, niveau, message, extra = {}) {
  return { controle, niveau, message, correction: 'agent', ...extra };
}

const fr = (n, decimales = 1) => n.toFixed(decimales).replace('.', ',').replace('-', '−');

// ---------- Règles statiques sur le code d'une scène ----------

const REGLES_SCENE = [
  {
    controle: 'Déterminisme',
    motif: /\b(setTimeout|setInterval|requestIdleCallback)\s*\(/,
    message: (m) => `${m[1]} pilote le temps hors de la timeline : positionner l'animation dans la timeline GSAP.`,
  },
  {
    controle: 'Déterminisme',
    motif: /\b(fetch|XMLHttpRequest|WebSocket)\s*\(/,
    message: (m) => `${m[1]} appelle le réseau pendant le rendu : embarquer la donnée dans le film.`,
  },
  {
    controle: 'Déterminisme',
    motif: /\.\s*from\s*\(/,
    message: () => 'tl.from() dérive quand la scène est repositionnée : utiliser tl.fromTo().',
  },
  {
    controle: 'Look',
    motif: /:\s*[^;{}\n]*?(#[0-9a-fA-F]{3,8})\b(?![-\w])/,
    message: (m) => `Couleur ${m[1]} écrite en dur : utiliser une variable de look.json (var(--…)).`,
  },
  {
    controle: 'Look',
    motif: /\b(rgba?|hsla?)\s*\(/,
    message: (m) => `Couleur ${m[1]}(…) écrite en dur : utiliser une variable de look.json (var(--…)).`,
  },
  {
    controle: 'Look',
    motif: /font-family\s*:\s*(?!\s*var\()/,
    message: () => 'Police écrite en dur : utiliser var(--police-titre) ou var(--police-texte).',
  },
  {
    controle: 'Grille de temps',
    niveau: 'avertissement',
    motif: /\bduration\s*:\s*\d/,
    message: () => 'Durée écrite en secondes : la calculer sur la grille avec s.d(n).',
  },
];

/** Applique les règles propres au harnais au code d'une scène. */
export function analyserScene(code, fichier) {
  const ecarts = [];
  code.split(/\r?\n/).forEach((ligne, i) => {
    const utile = ligne.replace(/\/\/.*$/, '').replace(/<!--.*?-->/g, '');
    for (const r of REGLES_SCENE) {
      const m = r.motif.exec(utile);
      if (m) ecarts.push(ecart(r.controle, r.niveau ?? 'bloquant', r.message(m), { fichier, ligne: i + 1 }));
    }
  });
  return ecarts;
}

/** Polices de look.json : interdites par défaut, admises si la charte du client les impose. */
export function analyserLook(look) {
  if (look.charte) return [];
  const ecarts = [];
  for (const [role, p] of Object.entries(look.polices ?? {})) {
    if (POLICES_INTERDITES.some((x) => x.toLowerCase() === String(p.famille).toLowerCase())) {
      ecarts.push(
        ecart('Polices', 'bloquant', `Police « ${p.famille} » (${role}) interdite hors charte : en choisir une autre.`, {
          fichier: 'look.json',
        }),
      );
    }
  }
  return ecarts;
}

// ---------- Timeline : instants attendus ----------

/** Images où une coupe est attendue : le début de chaque scène, hors début du film. */
export function imagesDeCoupe(harnais) {
  return harnais.film.timeline.scenes.map((s) => harnais.scene(s.id).debutImage).filter((i) => i > 0 && i < harnais.totalImages);
}

/** Intervalles en secondes déclarés dans timeline.json (tenues ou silences), en temps absolu. */
export function intervallesDeclares(harnais, liste = []) {
  return liste.map((x) => {
    if (x.scene) {
      const s = harnais.scene(x.scene);
      return [s.debut + s.t(x.debut_temps), s.debut + s.t(x.fin_temps)];
    }
    return [harnais.seconde(x.debut_temps), harnais.seconde(x.fin_temps)];
  });
}

/** Plus longue portion continue de [debut, fin] qui n'est couverte par aucun intervalle. */
export function plusLongueNonCouverte(debut, fin, intervalles) {
  const tries = intervalles
    .map(([a, b]) => [Math.max(a, debut), Math.min(b, fin)])
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  let curseur = debut;
  let max = 0;
  for (const [a, b] of tries) {
    if (a > curseur) max = Math.max(max, a - curseur);
    curseur = Math.max(curseur, b);
  }
  return Math.max(max, fin - curseur);
}

// ---------- Lecture des sorties de ffmpeg ----------

export function lireSegments(stderr, cleDebut, cleFin) {
  const debuts = [...stderr.matchAll(new RegExp(`${cleDebut}[:=]\\s*(-?[\\d.]+)`, 'g'))].map((m) => Number(m[1]));
  const fins = [...stderr.matchAll(new RegExp(`${cleFin}[:=]\\s*(-?[\\d.]+)`, 'g'))].map((m) => Number(m[1]));
  return debuts.map((d, i) => [d, fins[i] ?? Infinity]);
}

// ---------- Comparaisons mesure / attendu ----------

/** Coupes franches détectées dans le rendu, comparées aux débuts de scène. */
export function comparerCoupes(coupesDetectees, harnais) {
  const attendues = imagesDeCoupe(harnais);
  const ips = harnais.ips;
  const ecarts = [];
  for (const image of coupesDetectees) {
    let proche = null;
    for (const a of attendues) if (proche === null || Math.abs(a - image) < Math.abs(proche - image)) proche = a;
    const delta = proche === null ? null : image - proche;
    if (delta === null) {
      ecarts.push(ecart('Coupes', 'bloquant', `Coupe à l'image ${image} (${fr(image / ips, 2)} s) alors qu'aucun changement de scène n'est prévu.`));
    } else if (Math.abs(delta) > SEUILS.coupeToleranceImages) {
      const sens = delta > 0 ? 'de retard' : "d'avance";
      const mesure = fr((proche * harnais.bpm) / (ips * 60) / 4, 2);
      ecarts.push(
        ecart(
          'Coupes',
          'bloquant',
          `Coupe à l'image ${image} : ${Math.abs(delta)} images ${sens} sur la mesure ${mesure} (≈ ${Math.round((Math.abs(delta) / ips) * 1000)} ms).`,
        ),
      );
    }
  }
  return ecarts;
}

/** Images figées : écart si une portion hors tenue déclarée dépasse le seuil. */
export function comparerFiges(segments, tenues, duree) {
  const ecarts = [];
  for (const [d, f] of segments) {
    const fin = Math.min(f, duree);
    const hors = plusLongueNonCouverte(d, fin, tenues);
    if (hors > SEUILS.figeHorsTenueMax_s) {
      ecarts.push(
        ecart(
          'Images figées',
          'bloquant',
          `Image figée de ${fr(d, 2)} à ${fr(fin, 2)} s, dont ${fr(hors, 2)} s hors tenue déclarée (maximum ${fr(SEUILS.figeHorsTenueMax_s)} s) : animer ce passage ou déclarer la tenue dans timeline.json.`,
        ),
      );
    }
  }
  return ecarts;
}

export function comparerNoirs(segments, duree) {
  return segments.map(([d, f]) =>
    ecart('Images noires', 'bloquant', `Image noire de ${fr(d, 2)} à ${fr(Math.min(f, duree), 2)} s : rien n'est affiché.`),
  );
}

/** Volume intégré et pic vrai. Correction mécanique possible : niveau « script ». */
export function comparerVolume({ lufs, picVrai }) {
  const ecarts = [];
  if (!Number.isFinite(lufs)) {
    ecarts.push(ecart('Volume', 'bloquant', 'La piste audio est muette.'));
    return ecarts;
  }
  if (lufs > SEUILS.lufsMax) {
    ecarts.push(
      ecart('Volume', 'bloquant', `${fr(lufs - SEUILS.lufsMax)} LU trop fort (${fr(lufs)} au lieu de ${fr(SEUILS.lufsMax, 0)} LUFS au plus).`, {
        correction: 'script',
      }),
    );
  } else if (lufs < SEUILS.lufsMin) {
    ecarts.push(
      ecart('Volume', 'bloquant', `${fr(SEUILS.lufsMin - lufs)} LU trop faible (${fr(lufs)} au lieu de ${fr(SEUILS.lufsMin, 0)} LUFS au moins).`, {
        correction: 'script',
      }),
    );
  }
  if (picVrai > SEUILS.picVraiMax) {
    ecarts.push(
      ecart('Pic vrai', 'bloquant', `${fr(picVrai - SEUILS.picVraiMax)} dB au-dessus du plafond (${fr(picVrai)} au lieu de ${fr(SEUILS.picVraiMax, 0)} dBTP au plus).`, {
        correction: 'script',
      }),
    );
  }
  return ecarts;
}

export function comparerSilences(segments, silencesDeclares, duree) {
  const ecarts = [];
  for (const [d, f] of segments) {
    const fin = Math.min(f, duree);
    const hors = plusLongueNonCouverte(d, fin, silencesDeclares);
    if (hors >= SEUILS.silenceDetection.dureeMin_s) {
      ecarts.push(
        ecart('Silences', 'avertissement', `Silence de ${fr(d, 2)} à ${fr(fin, 2)} s non prévu dans timeline.json.`),
      );
    }
  }
  return ecarts;
}

export function comparerFormat(flux, harnais) {
  const f = harnais.film.timeline.format;
  const ecarts = [];
  if (!flux.video) return [ecart('Format', 'bloquant', 'Le fichier rendu ne contient pas de vidéo.')];
  if (flux.video.largeur !== f.largeur || flux.video.hauteur !== f.hauteur) {
    ecarts.push(ecart('Format', 'bloquant', `Image en ${flux.video.largeur}×${flux.video.hauteur} au lieu de ${f.largeur}×${f.hauteur}.`));
  }
  if (flux.video.images !== harnais.totalImages) {
    const delta = flux.video.images - harnais.totalImages;
    ecarts.push(
      ecart('Format', 'bloquant', `${Math.abs(delta)} images ${delta > 0 ? 'en trop' : 'manquantes'} (${flux.video.images} au lieu de ${harnais.totalImages}).`),
    );
  }
  if (Math.abs(flux.video.ips - f.ips) > 0.01) {
    ecarts.push(ecart('Format', 'bloquant', `${fr(flux.video.ips, 2)} images/s au lieu de ${f.ips}.`));
  }
  return ecarts;
}

// Constats que HyperFrames peut classer en simple avertissement mais que le harnais tient pour
// bloquants : texte hors cadre ou superposé, contraste insuffisant.
const TOUJOURS_BLOQUANTS = new Set([
  'contrast_aa_failure', 'canvas_overflow', 'content_overlap', 'escaped_container',
  'panel_out_of_canvas', 'outside_safe_zone', 'motion_off_frame',
]);

/** Constats de HyperFrames (lint, check) convertis en écarts du harnais. */
export function depuisHyperframes(constats, controle) {
  return (constats ?? [])
    .filter((c) => c.severity === 'error' || c.severity === 'warning')
    .map((c) => {
      const ou = [c.selector, c.time != null ? `à ${fr(Number(c.time), 2)} s` : null].filter(Boolean).join(' ');
      const bloquant = c.severity === 'error' || TOUJOURS_BLOQUANTS.has(c.code);
      return ecart(controle, bloquant ? 'bloquant' : 'avertissement', `${c.message}${ou ? ` (${ou})` : ''}`, {
        code: c.code,
        fichier: c.file ?? undefined,
        ligne: c.line ?? undefined,
      });
    });
}
