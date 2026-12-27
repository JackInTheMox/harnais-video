// Le parcours simulé du regard : où l'œil est appelé par ce qui apparaît, et de combien il saute.
// Une simulation, pas un œil : elle repère les textes à leur forme, ne les lit pas, et ne connaît pas l'histoire.
// Réglée sur six films horizontaux, contre une version qui lit les textes : les moments dispersés et posés d'un film
// concordent (0,52 à 0,87), le total non. Il ne sert donc pas à comparer deux films, et le rapport ne le donne pas. Aucun chiffre n'est une note :
// un regard dispersé peut servir la tension, un regard posé le calme.
import { brut } from './image-son.mjs';
import { dessinerCourbe, PAS_S } from './tension.mjs';

export const IPS = 15;
const L = 192, H = 108; // image réduite : un film vertical y est tassé, `format` rétablit les distances
const CASE = 6, COL = L / CASE, LIG = H / CASE;
const RECUL = 3; // images : on compare avec 0,2 s plus tôt
const CHANGE = 40, CONTRASTE = 30; // somme des écarts sur les trois couleurs
const APPEL = 14; // nouveauté qui attire l'œil, en pixels changés autour d'une case
const POSE_S = 0.3; // l'œil reste au moins ce temps là où il se pose
const CAMERA = 0.35; // au-delà de cette part d'image changée, tout bouge : plan ou caméra, pas un appel
const PROCHE = 0.06; // en largeurs d'image : la zone vue nettement
const GRAND = 0.25;
const FENETRE_S = 3;
const REACTION_S = 0.13;
const MOT_S = 0.3; // comme la règle de lecture du harnais
// Repérage des textes : image grise plus fine, cases carrées.
export const TIPS = 10;
const TL = 384, TH = 216, TC = 8, TCOL = TL / TC, TLIG = TH / TC;
const LARGEUR_MIN = 0.16; // en largeurs d'image : plus court, un texte ne se distingue pas d'un petit dessin

/** Fonction pure : ce qui vient d'apparaître, case par case. L'effacement d'un élément sur un fond uni n'appelle pas. */
function nouveautes(film, f) {
  const compte = new Float32Array(COL * LIG);
  const a = f * L * H * 3, b = (f - RECUL) * L * H * 3;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < L - 1; x++) {
      const i = (y * L + x) * 3;
      let change = 0, contraste = 0;
      for (let c = 0; c < 3; c++) {
        const v = film[a + i + c];
        change += Math.abs(v - film[b + i + c]);
        contraste += Math.abs(v - film[a + i + 3 + c]) + Math.abs(v - film[a + i + L * 3 + c]);
      }
      if (change > CHANGE && contraste > CONTRASTE) compte[Math.floor(y / CASE) * COL + Math.floor(x / CASE)]++;
    }
  }
  return compte.map((_, k) => {
    const x = k % COL, y = Math.floor(k / COL);
    let s = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (x + i >= 0 && x + i < COL && y + j >= 0 && y + j < LIG) s += compte[(y + j) * COL + x + i] * (i || j ? 0.5 : 1);
    return s;
  });
}

/** Fonction pure : les textes qui apparaissent, reconnus à leur forme (une ligne serrée de bords, qui se pose), sans être lus. */
export function reperer(gris) {
  const nb = Math.floor(gris.length / (TL * TH));
  const v = (f, x, y) => gris[(f * TH + y) * TL + x];
  const compter = (cx, cy, vrai) => {
    let n = 0;
    for (let y = cy * TC; y < (cy + 1) * TC; y++) for (let x = cx * TC; x < (cx + 1) * TC; x++) if (vrai(x, y)) n++;
    return n;
  };
  const change = (f, g, k) => compter(k % TCOL, Math.floor(k / TCOL), (x, y) => Math.abs(v(f, x, y) - v(g, x, y)) > 28);
  const serre = (f, k) => {
    const cx = k % TCOL, cy = Math.floor(k / TCOL);
    return compter(cx, cy, (x, y) => x < TL - 1 && Math.abs(v(f, x, y) - v(f, x + 1, y)) > 22) >= 7
      && compter(cx, cy, (x, y) => y < TH - 1 && Math.abs(v(f, x, y) - v(f, x, y + 1)) > 22) >= 3;
  };
  const textes = [];
  for (let f = 1; f < nb - 2; f++) {
    // Un texte arrive : la case a changé depuis 0,4 s, et ne bouge plus. À la première image, tout est nouveau.
    const neuf = Array.from({ length: TCOL * TLIG }, (_, k) => serre(f, k) && (f === 1 || change(f, Math.max(0, f - 4), k) >= 8) && change(f, f + 2, k) <= 3);
    for (let k = 0; k < neuf.length; k++) {
      if (!neuf[k]) continue;
      const cases = [], pile = [k];
      neuf[k] = false;
      while (pile.length) {
        const q = pile.pop(), x = q % TCOL, y = Math.floor(q / TCOL);
        cases.push(q);
        for (const [i, j] of [[1, 0], [-1, 0], [2, 0], [-2, 0], [0, 1], [0, -1]]) { // deux cases de côté : l'espace entre deux mots
          const r = (y + j) * TCOL + x + i;
          if (x + i >= 0 && x + i < TCOL && y + j >= 0 && y + j < TLIG && neuf[r]) { neuf[r] = false; pile.push(r); }
        }
      }
      const xs = cases.map((q) => q % TCOL), ys = cases.map((q) => Math.floor(q / TCOL));
      const x0 = Math.min(...xs), y0 = Math.min(...ys), l = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
      if (l < LARGEUR_MIN * TCOL || l / h < 1.6 || cases.length / (l * h) < 0.55 || h > 7) continue;
      const t = f / TIPS, e = { t, vu: t, x: (x0 + l / 2) / TCOL, y: (y0 + h / 2) / TLIG, l: l / TCOL, h: h / TLIG };
      const deja = textes.find((o) => t - o.vu < 0.45 && Math.abs(o.x - e.x) < (o.l + e.l) / 2 && Math.abs(o.y - e.y) < (o.h + e.h) / 2);
      if (deja) { deja.vu = t; continue; }
      let g = f;
      while (g < nb - 1 && cases.filter((q) => change(f, g + 1, q) > 14).length <= cases.length / 2) g++;
      if ((g - f) / TIPS < 0.25) continue;
      const lignes = Math.max(1, Math.round(h / 3));
      textes.push({ ...e, fin: g / TIPS, mots: Math.max(1, Math.min(8, Math.round((l * lignes) / ((h / lignes) * 3)))) });
    }
  }
  return textes;
}

/**
 * Fonction pure : les sauts du regard. `film` : images L×H en rgb24. `textes` : ce que rend `reperer`. `format` : hauteur sur largeur du vrai film.
 * L'œil va lire un texte nouveau, une nouveauté forte et lointaine l'en détourne, sinon il suit ce qui apparaît. Distances en largeurs d'image.
 */
export function suivreRegard(film, textes = [], format = 9 / 16) {
  const sauts = [], attente = [];
  const oeil = { x: 0.5, y: 0.5, depuis: 0 };
  let lu = null, detourne = -9, suivant = 0;
  const loin = (p) => Math.hypot(p.x - oeil.x, (p.y - oeil.y) * format);
  const sauter = (t, p) => {
    if (loin(p) > PROCHE) sauts.push({ t, distance: loin(p), x: p.x, y: p.y });
    Object.assign(oeil, { x: p.x, y: p.y, depuis: t });
  };
  for (let f = 0; f < Math.floor(film.length / (L * H * 3)); f++) {
    const t = f / IPS;
    while (suivant < textes.length && textes[suivant].t + REACTION_S <= t) attente.push({ ...textes[suivant++], lu_s: 0 });
    while (attente.length && attente[0].fin < t) attente.shift();
    if (!lu && attente.length && t - oeil.depuis > 0.2) { lu = attente.shift(); sauter(t, lu); }
    if (lu) lu.lu_s += 1 / IPS;
    let cible = null, force = 0, ici = 0;
    if (f >= RECUL) {
      const n = nouveautes(film, f);
      if (n.filter((v) => v > APPEL / 2).length / n.length <= CAMERA) {
        n.forEach((v, k) => {
          const p = { x: ((k % COL) + 0.5) / COL, y: (Math.floor(k / COL) + 0.5) / LIG };
          const appel = v * Math.exp(-0.8 * loin(p)); // à force égale, le plus proche l'emporte
          if (appel > force) { force = appel; cible = p; }
        });
        ici = n[Math.min(LIG - 1, Math.floor(oeil.y * LIG)) * COL + Math.min(COL - 1, Math.floor(oeil.x * COL))];
      }
    }
    if (lu) {
      const surTexte = cible && textes.some((o) => o.t <= t + 0.2 && o.fin >= t && Math.abs(o.x - cible.x) < o.l / 2 + 0.05 && Math.abs(o.y - cible.y) < 0.1);
      if (cible && !surTexte && force > APPEL * 1.6 && t - oeil.depuis > 0.25 && t - detourne > 0.7 && loin(cible) > 0.15) {
        attente.unshift({ ...lu, lu_s: 0 });
        lu = null;
        detourne = t;
        sauter(t, cible);
      } else if (lu.lu_s >= MOT_S * lu.mots || t > lu.fin) lu = null;
    } else if (cible && force > APPEL && force > ici * 1.4 && t - oeil.depuis > POSE_S && loin(cible) > PROCHE) sauter(t, cible);
  }
  return sauts;
}

export function mesurerRegard(fichier, { largeur, hauteur }) {
  const images = (ips, l, h, pix) => brut(['-i', fichier, '-map', '0:v:0', '-vf', `fps=${ips},scale=${l}:${h}:flags=area`, '-pix_fmt', pix, '-f', 'rawvideo']);
  return suivreRegard(images(IPS, L, H, 'rgb24'), reperer(images(TIPS, TL, TH, 'gray')), hauteur / largeur);
}

/** Fonction pure : la phrase du rapport, ou null si le film est trop court pour comparer ses moments. */
export function decrireRegard(sauts, duree) {
  if (duree < FENETRE_S * 2) return null;
  const chemin = (a, b) => sauts.filter((s) => s.t >= a && s.t < b).reduce((n, s) => n + s.distance, 0);
  const moments = Array.from({ length: Math.floor(duree - FENETRE_S) + 1 }, (_, t) => ({ t, d: chemin(t, t + FENETRE_S) })).sort((a, b) => b.d - a.d);
  const plus = moments[0], moins = moments.at(-1);
  const courbe = dessinerCourbe(Array.from({ length: Math.floor(duree / PAS_S) }, (_, i) => chemin(i * PAS_S, (i + 1) * PAS_S)));
  if (plus.d === 0) return '**Parcours du regard** (simulé) : rien n\'appelle l\'œil ailleurs, il reste au même endroit.';
  return `**Parcours du regard** (simulé), une marche par seconde : \`${courbe}\`. ${sauts.length} sauts, dont ${sauts.filter((s) => s.distance > GRAND).length} de plus d'un quart d'écran. Le plus dispersé de ${plus.t} à ${plus.t + FENETRE_S} s, le plus posé de ${moins.t} à ${moins.t + FENETRE_S} s. Ce n'est pas une note, et deux films ne se comparent pas ainsi : voir si ces moments vont avec l'histoire.`;
}
