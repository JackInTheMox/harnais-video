// La courbe de tension du film : ce qui bouge et ce qui s'entend, seconde par seconde, puis l'avant et l'après
// du changement déclaré dans film.json. Le programme mesure des signes physiques, il ne ressent rien :
// un silence tendu lui paraît calme, et une dissonance lui échappe. Le relecteur et la personne jugent le reste.
import { brut, fft, monteesDuSon, mouvement } from './image-son.mjs';

const IPS = 30;
const FREQ = 16000;
const PAS_SON = 160;
const FENETRE = 2048;
export const PAS_S = 0.5;
const COTE_S = 5; // on compare au plus ces secondes de chaque côté : ce que le spectateur a encore en tête
const NET = 0.5; // en écarts types du film lui-même : en dessous, le signe varie autant ailleurs dans le film
const SILENCE_DB = -60;

/** Les signes mesurés, et comment dire leur hausse ou leur baisse. */
const SIGNES = {
  mouvement: { ou: 'image', plus: 'plus de mouvement', moins: 'moins de mouvement' },
  acoups: { ou: 'image', plus: 'gestes plus saccadés', moins: 'gestes plus continus' },
  niveau: { ou: 'son', plus: 'son plus fort', moins: 'son plus doux' },
  attaques: { ou: 'son', plus: 'plus de notes et de chocs', moins: 'moins de notes et de chocs' },
  eclat: { ou: 'son', plus: 'timbre plus clair', moins: 'timbre plus sombre' },
  largeur: { ou: 'son', plus: 'son plus large', moins: 'son plus étroit' },
};

const moyenne = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN);
const ecartType = (l) => { const m = moyenne(l); return Math.sqrt(moyenne(l.map((v) => (v - m) ** 2))); };
const connus = (l) => l.filter(Number.isFinite);

/** Fonction pure : hauteur moyenne du spectre, en octaves. NaN dans le silence : il n'a pas de timbre. */
function eclat(son, debut) {
  const re = new Float64Array(FENETRE), im = new Float64Array(FENETRE);
  for (let k = 0; k < FENETRE; k++) re[k] = (son[debut + k] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / FENETRE));
  fft(re, im);
  let somme = 0, poids = 0;
  for (let k = 4; k < FENETRE / 2; k++) {
    const a = Math.hypot(re[k], im[k]);
    somme += a * Math.log2((k * FREQ) / FENETRE);
    poids += a;
  }
  return poids > 0 ? somme / poids : NaN;
}

/** Fonction pure : les signes, un par demi-seconde. `gauche` et `droite` : son entre -1 et 1, ou null pour un film muet. */
export function mesurerSignes(image, gauche, droite, duree) {
  const n = Math.max(1, Math.floor(duree / PAS_S));
  const s = Object.fromEntries(Object.keys(SIGNES).map((k) => [k, new Array(n).fill(NaN)]));
  const mono = gauche ? gauche.map((v, i) => (v + droite[i]) / 2) : null;
  const montees = mono ? monteesDuSon(mono.map((v) => v * 32768)) : null;
  for (let i = 0; i < n; i++) {
    const ici = Array.from(image.slice(Math.round(i * PAS_S * IPS), Math.round((i + 1) * PAS_S * IPS)));
    if (ici.length) {
      s.mouvement[i] = moyenne(ici);
      if (s.mouvement[i] > 1) s.acoups[i] = ecartType(ici) / s.mouvement[i];
    }
    if (!mono) continue;
    const a = Math.round(i * PAS_S * FREQ), b = Math.min(mono.length, a + PAS_S * FREQ);
    let milieu = 0, cote = 0;
    for (let k = a; k < b; k++) { milieu += mono[k] ** 2; cote += ((gauche[k] - droite[k]) / 2) ** 2; }
    s.niveau[i] = Math.max(SILENCE_DB, 10 * Math.log10((milieu + cote) / Math.max(1, b - a) + 1e-12));
    s.attaques[i] = moyenne(Array.from(montees.slice(Math.round(a / PAS_SON), Math.round(b / PAS_SON)))) || 0;
    if (s.niveau[i] > SILENCE_DB + 5) {
      s.eclat[i] = moyenne(connus([0, 1, 2].map((j) => eclat(mono, a + j * FENETRE))));
      s.largeur[i] = cote / (milieu + cote);
    }
  }
  return s;
}

/** Fonction pure : ce qui change nettement entre avant `debut_s` et après `fin_s`. Rend { image, son }, listes de phrases courtes. */
export function comparerAvantApres(signes, { debut_s, fin_s = debut_s }, duree) {
  const rang = (t) => Math.round(t / PAS_S);
  const change = { image: [], son: [] };
  for (const [nom, d] of Object.entries(SIGNES)) {
    const avant = connus(signes[nom].slice(rang(Math.max(0, debut_s - COTE_S)), rang(debut_s)));
    const apres = connus(signes[nom].slice(rang(fin_s), rang(Math.min(duree, fin_s + COTE_S))));
    const varie = ecartType(connus(signes[nom]));
    if (avant.length < 2 || apres.length < 2 || !(varie > 1e-6)) continue;
    const ecart = (moyenne(apres) - moyenne(avant)) / varie;
    if (Math.abs(ecart) >= NET) change[d.ou].push({ force: Math.abs(ecart), dit: ecart > 0 ? d.plus : d.moins });
  }
  for (const k of ['image', 'son']) change[k] = change[k].sort((a, b) => b.force - a.force).map((c) => c.dit);
  return change;
}

/** Fonction pure : une courbe en caractères, un par seconde, de ▁ (le plus calme du film) à █ (le plus fort). */
export function dessinerCourbe(valeurs) {
  const parSeconde = [];
  for (let i = 0; i < valeurs.length; i += 1 / PAS_S) parSeconde.push(moyenne(connus(valeurs.slice(i, i + 1 / PAS_S))));
  const tri = connus(parSeconde).sort((a, b) => a - b);
  const bas = tri[Math.floor(tri.length * 0.05)], haut = tri[Math.ceil(tri.length * 0.95) - 1];
  return parSeconde.map((v) => (Number.isFinite(v) ? '▁▂▃▄▅▆▇█'[Math.max(0, Math.min(7, Math.floor(((v - bas) / (haut - bas || 1)) * 8)))] : ' ')).join('');
}

/** `changement` de film.json : { debut_s, fin_s }, ou null. Lève une erreur s'il est écrit de travers. */
export function lireChangement(fiche, duree) {
  const c = fiche.changement;
  if (c === undefined || c === null) return null;
  const fin_s = c.fin_s ?? c.debut_s;
  if (!Number.isFinite(c.debut_s) || !Number.isFinite(fin_s) || c.debut_s < 1 || fin_s < c.debut_s || fin_s > duree - 1) {
    throw new Error('film.json : changement doit s\'écrire { "debut_s", "fin_s" }, dans la durée du film, avec au moins une seconde avant et après.');
  }
  return { debut_s: c.debut_s, fin_s };
}

export function mesurerTension(fichier, duree, { audio = true } = {}) {
  const image = mouvement(brut(['-i', fichier, '-map', '0:v:0', '-vf', `fps=${IPS},scale=96:54:flags=area`, '-pix_fmt', 'gray', '-f', 'rawvideo']));
  if (!audio) return mesurerSignes(image, null, null, duree);
  const o = brut(['-i', fichier, '-map', '0:a:0', '-ac', '2', '-ar', String(FREQ), '-f', 's16le']);
  const son = new Int16Array(o.buffer.slice(o.byteOffset, o.byteOffset + (o.length & ~3)));
  const voie = (v) => Float32Array.from({ length: son.length / 2 }, (_, i) => son[2 * i + v] / 32768);
  return mesurerSignes(image, voie(0), voie(1), duree);
}

const fr = (n) => n.toFixed(1).replace('.', ',');
const liste = (l) => (l.length ? l.join(', ') : 'rien de net');

/** Rend { mesures, manque } : les phrases du rapport, et ce qui manque au changement déclaré ('image', 'son'). */
export function decrireTension(signes, changement, duree) {
  const mesures = [`**Courbe de tension**, une marche par seconde. Mouvement : \`${dessinerCourbe(signes.mouvement)}\`${connus(signes.niveau).length ? ` · Son : \`${dessinerCourbe(signes.niveau)}\`` : ''}. Un silence tendu y paraît calme.`];
  if (!changement) return { mesures: [...mesures, '**Avant et après** : non mesuré. Si le film raconte un changement, noter ses instants dans `film.json` : `"changement": { "debut_s", "fin_s" }`.'], manque: [] };
  const c = comparerAvantApres(signes, changement, duree);
  const muet = connus(signes.niveau).length === 0;
  mesures.push(`**Avant ${fr(changement.debut_s)} s et après ${fr(changement.fin_s)} s** : à l'image, ${liste(c.image)}${muet ? '' : ` ; au son, ${liste(c.son)}`}.`);
  return { mesures, manque: ['image', ...(muet ? [] : ['son'])].filter((k) => c[k].length === 0) };
}
