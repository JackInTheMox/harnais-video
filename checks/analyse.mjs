// Fonctions pures des contrôles : aucune commande lancée ici, tout est testable sans film.
import { SEUILS } from './seuils.mjs';

/** Fabrique un écart. `correction` : le niveau le moins cher capable de corriger (script, agent, humain). */
export function ecart(controle, niveau, message, extra = {}) {
  return { controle, niveau, message, correction: 'agent', ...extra };
}

const fr = (n, decimales = 1) => n.toFixed(decimales).replace('.', ',').replace('-', '−');

// ---------- Intervalles ----------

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

/** Passages voulus, déclarés dans film.json avec leur raison : [{ debut_s, fin_s, motif }]. */
export function passagesVoulus(liste = []) {
  return liste.filter((x) => String(x.motif ?? '').trim() && x.fin_s > x.debut_s).map((x) => [x.debut_s, x.fin_s]);
}

export function lireSegments(stderr, cleDebut, cleFin) {
  const debuts = [...stderr.matchAll(new RegExp(`${cleDebut}[:=]\\s*(-?[\\d.]+)`, 'g'))].map((m) => Number(m[1]));
  const fins = [...stderr.matchAll(new RegExp(`${cleFin}[:=]\\s*(-?[\\d.]+)`, 'g'))].map((m) => Number(m[1]));
  return debuts.map((d, i) => [d, fins[i] ?? Infinity]);
}

// ---------- Image ----------

export function comparerFormat(flux, film) {
  const f = film.format;
  if (!flux.video) return [ecart('Format', 'bloquant', 'Le fichier ne contient pas de vidéo.')];
  const ecarts = [];
  if (flux.video.largeur !== f.largeur || flux.video.hauteur !== f.hauteur) {
    ecarts.push(ecart('Format', 'bloquant', `Image en ${flux.video.largeur}×${flux.video.hauteur} au lieu de ${f.largeur}×${f.hauteur}.`));
  }
  if (f.ips && Math.abs(flux.video.ips - f.ips) > 0.01) {
    ecarts.push(ecart('Format', 'bloquant', `${fr(flux.video.ips, 2)} images/s au lieu de ${f.ips}.`));
  }
  const { min, max } = SEUILS.dureeFilm_s;
  if (flux.duree < min - 0.05 || flux.duree > max + 0.05) {
    ecarts.push(ecart('Durée', 'bloquant', `Le film dure ${fr(flux.duree)} s : le harnais produit des films de ${min} à ${max} s.`));
  } else if (film.duree_s && Math.abs(flux.duree - film.duree_s) > film.duree_s * SEUILS.dureeDemandeeTolerance) {
    ecarts.push(ecart('Durée', 'avertissement', `Le film dure ${fr(flux.duree)} s pour ${fr(film.duree_s, 0)} s demandées.`, { correction: 'humain' }));
  }
  return ecarts;
}

export function comparerNoirs(segments, duree, voulus = []) {
  return segments
    .filter(([d, f]) => plusLongueNonCouverte(d, Math.min(f, duree), voulus) >= SEUILS.noirDetection.dureeMin_s)
    .map(([d, f]) =>
      ecart('Image noire', 'bloquant', `Image noire de ${fr(d, 2)} à ${fr(Math.min(f, duree), 2)} s : la remplir, ou la déclarer dans film.json (voulus.noirs) avec sa raison.`),
    );
}

export function comparerFiges(segments, duree, voulus = []) {
  const ecarts = [];
  for (const [d, f] of segments) {
    const fin = Math.min(f, duree);
    const hors = plusLongueNonCouverte(d, fin, voulus);
    if (hors <= SEUILS.figeConseil_s) continue;
    const casse = hors > SEUILS.figeBloquant_s;
    ecarts.push(
      ecart(
        'Image figée',
        casse ? 'bloquant' : 'avertissement',
        `Rien ne bouge de ${fr(d, 2)} à ${fr(fin, 2)} s. ${casse ? 'Rendu cassé ? Le corriger, ou déclarer la tenue dans film.json (voulus.figes) avec sa raison.' : 'À garder si la tenue est voulue.'}`,
      ),
    );
  }
  return ecarts;
}

// ---------- Son ----------

/** Volume intégré et pic vrai. Le contrôle les corrige seul : s'il en reste un, la correction a échoué. */
export function comparerVolume({ lufs, picVrai }) {
  if (!Number.isFinite(lufs)) return [ecart('Volume', 'bloquant', 'La piste audio est muette.')];
  const ecarts = [];
  if (lufs > SEUILS.lufsMax) {
    ecarts.push(ecart('Volume', 'bloquant', `${fr(lufs - SEUILS.lufsMax)} LU trop fort (${fr(lufs)} au lieu de ${fr(SEUILS.lufsMax, 0)} LUFS au plus).`, { correction: 'script' }));
  } else if (lufs < SEUILS.lufsMin) {
    ecarts.push(ecart('Volume', 'bloquant', `${fr(SEUILS.lufsMin - lufs)} LU trop faible (${fr(lufs)} au lieu de ${fr(SEUILS.lufsMin, 0)} LUFS au moins).`, { correction: 'script' }));
  }
  if (picVrai > SEUILS.picVraiMax) {
    ecarts.push(ecart('Pic vrai', 'bloquant', `${fr(picVrai - SEUILS.picVraiMax)} dB au-dessus du plafond (${fr(picVrai)} au lieu de ${fr(SEUILS.picVraiMax, 0)} dBTP au plus).`, { correction: 'script' }));
  }
  return ecarts;
}

export function comparerSilences(segments, duree, voulus = []) {
  return segments
    .filter(([d, f]) => plusLongueNonCouverte(d, Math.min(f, duree), voulus) >= SEUILS.silenceConseil_s)
    .map(([d, f]) => ecart('Silence', 'avertissement', `Silence de ${fr(d, 2)} à ${fr(Math.min(f, duree), 2)} s. À garder s'il est voulu.`));
}

// ---------- Charte ----------

export function lireHex(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const enHex = (c) => `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;

/** Couleur en OKLab, rendue en { chroma, teinte } : ce que l'œil appelle vivacité et teinte. */
export function teinte([r, v, b]) {
  const l = (x) => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  const [R, V, B] = [l(r), l(v), l(b)];
  const L = Math.cbrt(0.4122214708 * R + 0.5363325363 * V + 0.0514459929 * B);
  const M = Math.cbrt(0.2119034982 * R + 0.6806995451 * V + 0.1073969566 * B);
  const S = Math.cbrt(0.0883024619 * R + 0.2817188376 * V + 0.6299787005 * B);
  const A = 1.9779984951 * L - 2.428592205 * M + 0.4505937099 * S;
  const Bb = 0.0259040371 * L + 0.7827717662 * M - 0.808675766 * S;
  return { chroma: Math.hypot(A, Bb), teinte: (Math.atan2(Bb, A) * 180) / Math.PI };
}

/**
 * Part des pixels dont la teinte n'appartient pas à la charte. `pixels` : suite d'octets rouge, vert, bleu.
 * Les nuances d'une couleur de la charte (plus claire, plus sombre, plus pâle) sont admises, les gris aussi.
 */
export function couleursHorsCharte(pixels, couleurs, seuils = SEUILS.charte) {
  const teintes = couleurs.map(lireHex).filter(Boolean).map(teinte).filter((t) => t.chroma >= 0.03).map((t) => t.teinte);
  const comptes = new Map(); // regroupées par 8 niveaux : assez fin pour l'œil, assez gros pour être rapide
  for (let i = 0; i + 2 < pixels.length; i += 3) {
    const cle = ((pixels[i] >> 3) << 10) | ((pixels[i + 1] >> 3) << 5) | (pixels[i + 2] >> 3);
    comptes.set(cle, (comptes.get(cle) ?? 0) + 1);
  }
  let hors = 0;
  const exemples = [];
  for (const [cle, n] of comptes) {
    const c = [cle >> 10, (cle >> 5) & 31, cle & 31].map((x) => (x << 3) | 4);
    const t = teinte(c);
    if (t.chroma < seuils.chromaMin) continue;
    const proche = teintes.some((h) => Math.abs(((t.teinte - h + 540) % 360) - 180) <= seuils.ecartTeinte_deg);
    if (proche) continue;
    hors += n;
    exemples.push([n, c]);
  }
  const total = Math.floor(pixels.length / 3);
  return { part: total ? hors / total : 0, exemples: exemples.sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, c]) => enHex(c)) };
}

export function comparerCharte({ part, exemples }) {
  if (part < SEUILS.charte.partConseil) return [];
  const bloque = part >= SEUILS.charte.partBloquante;
  return [
    ecart('Charte', bloque ? 'bloquant' : 'avertissement', `${fr(part * 100, 2)} % de l'image, en moyenne, est dans une teinte absente de la charte (${exemples.join(', ')}). La corriger, ou ajouter la couleur à charte.admises si la personne l'accepte.`),
  ];
}

const GENERIQUES = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'system-ui', 'inherit', 'initial', 'unset']);
const cleFamille = (nom) => nom.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Polices citées dans un code source : CSS, canevas, SVG, Swift (CoreText, AppKit) et fichiers de police. */
export function policesCitees(code) {
  const noms = new Set();
  const ajouter = (n) => {
    const propre = String(n).trim().replace(/^["'\\]+|["'\\]+$/g, '').trim();
    if (propre && !GENERIQUES.has(propre.toLowerCase()) && !/^(var\(|\$|--)/.test(propre)) noms.add(propre);
  };
  for (const m of code.matchAll(/font-?family\s*[:=]\s*(?:"([^"\n]+)"|'([^'\n]+)'|([^;}"'\n]+))/gi)) (m[1] ?? m[2] ?? m[3]).split(',').slice(0, 1).forEach(ajouter);
  for (const m of code.matchAll(/\.font\s*=\s*[`"'][^`"'\n]*?\d(?:px|pt|em)\s+["']?([^,"'`\n]+)/g)) ajouter(m[1]);
  for (const m of code.matchAll(/(?:CTFontCreateWithName\(\s*|NSFont\(\s*name:\s*)"([^"]+)"/g)) ajouter(m[1]);
  for (const m of code.matchAll(/([\w-]+)\.(?:woff2?|ttf|otf)\b/g)) ajouter(m[1]);
  return [...noms];
}

/** Une police du code fait-elle partie de la charte ? « DMSans-Medium » compte pour « DM Sans ». */
export function comparerPolices(citees, admises) {
  const cles = admises.map(cleFamille);
  const hors = citees.filter((n) => !cles.some((c) => cleFamille(n).startsWith(c)));
  if (hors.length === 0) return [];
  return [ecart('Police', 'avertissement', `Police(s) hors charte citée(s) dans atelier/ : ${hors.join(', ')}. Vérifier dans le code qu'aucun texte du film ne s'en sert.`)];
}
