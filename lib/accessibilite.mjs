// Les flashs dangereux pour les personnes photosensibles, d'après les WCAG 2.2 (critère 2.3.1).
// Les flashs rouges de la norme ne sont pas mesurés : ce contrôle ne remplace pas un outil certifié.
// Le contraste des textes a été essayé ici puis retiré : sans lire l'image, des vagues ou des sièges passaient pour du texte.
import { brut } from './image-son.mjs';

export const COL = 48, LIG = 27;
const VARIATION = 0.1, SOMBRE = 0.8; // un flash : la luminance monte et redescend d'au moins 10 %, l'image sombre restant sous 80 %
export const FLASHS_MAX = 3; // par seconde
const FEN_C = COL / 3, FEN_L = LIG / 3; // le champ de 10 degrés de la norme : 341 × 256 px sur 1024 × 768, un tiers de l'image de chaque côté
const PART = 0.25; // de ce champ

const lineaire = Float64Array.from({ length: 256 }, (_, v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
const luminance = (o, i) => 0.2126 * lineaire[o[i]] + 0.7152 * lineaire[o[i + 1]] + 0.0722 * lineaire[o[i + 2]];

/**
 * Fonction pure : les passages où une même zone clignote d'un bloc plus de trois fois en une seconde.
 * Deux conditions ensemble, sinon des lettres qui défilent passent pour des flashs :
 * chaque case clignote trop vite, et ces cases varient dans le même sens au même moment.
 * Un motif qui s'inverse sur place (damier, rayures) échappe donc à la mesure.
 * `film` : images COL×LIG en rgb24. Rend [{ t, flashs }].
 */
export function flashs(film, ips) {
  const nb = Math.floor(film.length / (COL * LIG * 3));
  const sens = Array.from({ length: nb }, () => new Int8Array(COL * LIG)); // +1 hausse, -1 baisse, sur les seules cases qui clignotent trop
  for (let c = 0; c < COL * LIG; c++) {
    const instants = [];
    let bas = luminance(film, c * 3), haut = bas, dernier = 0;
    for (let f = 1; f < nb; f++) {
      const l = luminance(film, (f * COL * LIG + c) * 3);
      bas = Math.min(bas, l);
      haut = Math.max(haut, l);
      if (dernier !== 1 && l - bas >= VARIATION && bas < SOMBRE) { instants.push({ f, s: 1 }); dernier = 1; haut = l; }
      else if (dernier !== -1 && haut - l >= VARIATION && l < SOMBRE) { instants.push({ f, s: -1 }); dernier = -1; bas = l; }
    }
    instants.forEach((i, k) => {
      const n = dansLaSeconde(instants.map((j) => j.f), k, ips);
      if (n / 2 > FLASHS_MAX) for (const j of instants.slice(k, k + n)) sens[j.f][c] = j.s;
    });
  }
  const pire = new Float64Array(nb);
  for (let y0 = 0; y0 + FEN_L <= LIG; y0 += 3) {
    for (let x0 = 0; x0 + FEN_C <= COL; x0 += 4) {
      const instants = [];
      let precedent = 0;
      for (let f = 1; f < nb; f++) {
        let somme = 0;
        for (let y = y0; y < y0 + FEN_L; y++) for (let x = x0; x < x0 + FEN_C; x++) somme += sens[f][y * COL + x] || sens[f - 1][y * COL + x]; // à une image près
        const s = Math.abs(somme) >= PART * FEN_C * FEN_L ? Math.sign(somme) : 0;
        if (s && s !== precedent) { instants.push(f); precedent = s; }
      }
      instants.forEach((f, k) => { pire[f] = Math.max(pire[f], dansLaSeconde(instants, k, ips) / 2); });
    }
  }
  const passages = [];
  pire.forEach((n, f) => {
    if (n <= FLASHS_MAX) return;
    const p = passages.at(-1), t = f / ips;
    if (p && t - p.fin < 1) { p.fin = t; p.flashs = Math.max(p.flashs, Math.floor(n)); } else passages.push({ t, fin: t, flashs: Math.floor(n) });
  });
  return passages.map(({ t, flashs: n }) => ({ t, flashs: n }));
}

/** Combien d'instants tombent dans la seconde qui commence au k-ième. Un flash en compte deux : une hausse et une baisse. */
function dansLaSeconde(instants, k, ips) {
  let n = 0;
  while (k + n < instants.length && instants[k + n] - instants[k] < ips) n++;
  return n;
}

/** Les flashs d'un film. */
export function mesurerFlashs(fichier, ips) {
  const cadence = Math.min(60, Math.round(ips));
  return flashs(brut(['-i', fichier, '-map', '0:v:0', '-vf', `fps=${cadence},scale=${COL}:${LIG}:flags=area`, '-pix_fmt', 'rgb24', '-f', 'rawvideo']), cadence);
}
