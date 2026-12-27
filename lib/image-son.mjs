// Les gestes forts de l'image tombent-ils avec un son ? Une description du film fini, pas une note :
// sur treize films, cet accord ne prédit pas la préférence. Un film préféré à l'aveugle était sous le hasard, un autre loin au-dessus.
import { spawnSync } from 'node:child_process';

const IPS = 30;
const L = 96;
const H = 54;
const FREQ = 16000;
const FENETRE = 1024;
const PAS_SON = 160; // 10 ms
export const TOLERANCE_S = 0.08; // au-delà, l'œil et l'oreille ne les lient plus aussi nettement
// Par seconde de film : au-delà, on compte des détails que personne ne remarque.
const GESTES = 1;
const ATTAQUES = 2;

export function brut(args) {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...args, '-'], { maxBuffer: 1024 * 1024 * 1024 });
  if (r.error) throw new Error(`ffmpeg introuvable : ${r.error.message}`);
  if (r.status !== 0) throw new Error(`ffmpeg : ${String(r.stderr).trim().split('\n').pop()}`);
  return r.stdout;
}

/** Quantité de changement entre chaque image et la précédente. `octets` : images en niveaux de gris. */
export function mouvement(octets, taille = L * H) {
  const n = Math.floor(octets.length / taille);
  const sortie = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    for (let k = i * taille; k < (i + 1) * taille; k++) {
      const d = Math.abs(octets[k] - octets[k - taille]);
      if (d > 4) sortie[i] += d; // sous 4 : bruit de compression
    }
    sortie[i] = Math.sqrt(sortie[i]);
  }
  return sortie;
}

/** Transformée de Fourier rapide, sur place. */
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) [re[i], re[j], im[i], im[j]] = [re[j], re[i], im[j], im[i]];
  }
  for (let t = 2; t <= n; t <<= 1) {
    const w = (-2 * Math.PI) / t;
    for (let i = 0; i < n; i += t) {
      for (let k = 0; k < t / 2; k++) {
        const c = Math.cos(w * k), s = Math.sin(w * k), p = i + k, q = p + t / 2;
        const r = re[q] * c - im[q] * s, m = re[q] * s + im[q] * c;
        re[q] = re[p] - r; im[q] = im[p] - m; re[p] += r; im[p] += m;
      }
    }
  }
}

/** Montée soudaine d'énergie dans le son, toutes les 10 ms (flux spectral). */
export function monteesDuSon(son) {
  const n = Math.max(0, Math.floor((son.length - FENETRE) / PAS_SON));
  const sortie = new Float64Array(n);
  const f = Float64Array.from({ length: FENETRE }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / FENETRE));
  let avant = new Float64Array(FENETRE / 2);
  for (let i = 0; i < n; i++) {
    const re = new Float64Array(FENETRE), im = new Float64Array(FENETRE);
    for (let k = 0; k < FENETRE; k++) re[k] = (son[i * PAS_SON + k] / 32768) * f[k];
    fft(re, im);
    const ici = new Float64Array(FENETRE / 2);
    for (let k = 1; k < FENETRE / 2; k++) {
      ici[k] = Math.log1p(100 * Math.hypot(re[k], im[k]));
      if (i > 0 && ici[k] > avant[k]) sortie[i] += ici[k] - avant[k];
    }
    avant = ici;
  }
  return sortie;
}

/** Sommets d'une courbe qui dépassent nettement ce qui les entoure. Rend [{ t, force }]. */
export function sommets(courbe, parSeconde, { ecart_s = 0.12, voisinage_s = 1.5, facteur = 2.5 } = {}) {
  const max = courbe.reduce((a, b) => Math.max(a, b), 0);
  const v = Math.round(voisinage_s * parSeconde), e = Math.max(1, Math.round(ecart_s * parSeconde)), trouves = [];
  for (let i = 0; i < courbe.length; i++) {
    if (courbe[i] < max * 0.04) continue;
    let sommet = true;
    for (let k = Math.max(0, i - e); k <= Math.min(courbe.length - 1, i + e); k++) if (courbe[k] > courbe[i] || (courbe[k] === courbe[i] && k < i)) { sommet = false; break; }
    if (!sommet) continue;
    const autour = Array.from(courbe.slice(Math.max(0, i - v), i + v + 1)).sort((a, b) => a - b);
    const moyenne = autour.reduce((a, b) => a + b, 0) / autour.length;
    if (courbe[i] > facteur * Math.max(autour[autour.length >> 1], moyenne * 0.5)) trouves.push({ t: i / parSeconde, force: courbe[i] });
  }
  return trouves;
}

/** Un geste : un départ, un arrêt net ou une apparition. C'est la variation du mouvement, pas le mouvement. */
export function gestes(courbe) {
  return sommets(courbe.map((v, i) => (i ? Math.abs(v - courbe[i - 1]) : 0)), IPS);
}

/** Les plus forts, dans l'ordre du film : `parSeconde` en moyenne. Le reste est du détail que personne ne remarque. */
export function plusForts(liste, duree, parSeconde) {
  return [...liste].sort((a, b) => b.force - a.force).slice(0, Math.max(3, Math.round(duree * parSeconde))).sort((a, b) => a.t - b.t);
}

/** Gestes accompagnés d'un son, comparés à ce que donnerait le même son décalé au hasard. */
export function accord(gestesImage, attaques, duree) {
  if (!gestesImage.length || !attaques.length) return null;
  const seul = (g, decalage) => !attaques.some((a) => {
    const d = Math.abs(((a.t + decalage) % duree) - g.t);
    return Math.min(d, duree - d) <= TOLERANCE_S;
  });
  const avec = (decalage) => gestesImage.filter((g) => !seul(g, decalage)).length;
  let somme = 0, essais = 0;
  for (let d = 0.37; d < duree - 0.3; d += 0.173, essais++) somme += avec(d);
  return { gestes: gestesImage.length, avecSon: avec(0), hasard: essais ? somme / essais : 0, sansSon: gestesImage.filter((g) => seul(g, 0)) };
}

export function mesurerImageSon(fichier, duree) {
  const image = brut(['-i', fichier, '-map', '0:v:0', '-vf', `fps=${IPS},scale=${L}:${H}:flags=area`, '-pix_fmt', 'gray', '-f', 'rawvideo']);
  const o = brut(['-i', fichier, '-map', '0:a:0', '-ac', '1', '-ar', String(FREQ), '-f', 's16le']);
  const son = new Int16Array(o.buffer.slice(o.byteOffset, o.byteOffset + (o.length & ~1)));
  // La fenêtre voit une attaque avant son milieu : on la replace là où elle s'entend.
  const attaques = sommets(monteesDuSon(son), FREQ / PAS_SON, { facteur: 2 }).map((a) => ({ ...a, t: a.t + (FENETRE / FREQ) * 0.75 }));
  return accord(plusForts(gestes(mouvement(image)), duree, GESTES), plusForts(attaques, duree, ATTAQUES), duree);
}

const fr = (n) => n.toFixed(1).replace('.', ',');

/** Une phrase pour le rapport, ou null s'il n'y a rien à comparer. Les gestes seuls les plus forts d'abord retenus. */
export function phraseImageSon(m) {
  if (!m) return null;
  const seuls = [...m.sansSon].sort((a, b) => b.force - a.force).slice(0, 5).sort((a, b) => a.t - b.t);
  return `**Image et son** : gestes forts qui tombent avec un son : ${m.avecSon} sur ${m.gestes} (le hasard en donnerait ${Math.round(m.hasard)}).${seuls.length ? ` Les plus forts sans son : ${seuls.map((g) => `${fr(g.t)} s`).join(', ')}. Un silence voulu se garde.` : ''} Ce n'est pas une note : des films appréciés en ont peu.`;
}
