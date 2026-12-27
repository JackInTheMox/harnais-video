import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lireReponse, redigerConsigne } from '../lib/relecture.mjs';
import { comparerAvantApres, decrireTension, dessinerCourbe, lireChangement, mesurerSignes } from '../lib/tension.mjs';

const FREQ = 16000;
const IPS = 30;

/** Film imaginaire de 12 s. Avant 6 s : à-coups, son étroit et grave. Après : mouvement continu, son large et clair, si `change`. */
function film(change) {
  const image = Float64Array.from({ length: 12 * IPS }, (_, i) => (i >= 6 * IPS && change ? 40 + (i % 3) : i % 10 === 0 ? 120 : 10 + (i % 3)));
  const g = new Float32Array(12 * FREQ), d = new Float32Array(12 * FREQ);
  for (let i = 0; i < g.length; i++) {
    const apres = change && i >= 6 * FREQ, t = i / FREQ, f = apres ? 1800 : 200;
    g[i] = 0.3 * Math.sin(2 * Math.PI * f * t);
    d[i] = 0.3 * Math.sin(2 * Math.PI * f * t + (apres ? 1.5 : 0));
  }
  return mesurerSignes(image, g, d, 12);
}

test("un changement à l'image et au son est décrit en mots", () => {
  const c = comparerAvantApres(film(true), { debut_s: 6 }, 12);
  assert.ok(c.image.includes('gestes plus continus'), c.image.join());
  assert.ok(c.son.includes('son plus large') && c.son.includes('timbre plus clair'), c.son.join());
  assert.deepEqual(decrireTension(film(true), { debut_s: 6, fin_s: 6 }, 12).manque, []);
});

test("un avant et un après identiques manquent à l'image et au son", () => {
  assert.deepEqual(decrireTension(film(false), { debut_s: 6, fin_s: 6 }, 12).manque, ['image', 'son']);
});

test('sans changement déclaré, la courbe est donnée sans conseil', () => {
  const r = decrireTension(film(false), null, 12);
  assert.deepEqual(r.manque, []);
  assert.match(r.mesures.join('\n'), /non mesuré/);
});

test('un film muet se mesure à l\'image seule', () => {
  const s = mesurerSignes(new Float64Array(12 * IPS).fill(5), null, null, 12);
  assert.deepEqual(decrireTension(s, { debut_s: 6, fin_s: 6 }, 12).manque, ['image']);
});

test('la courbe a une marche par seconde et monte avec la valeur', () => {
  assert.equal(dessinerCourbe([0, 0, 1, 1, 2, 2, 3, 3]), '▁▃▆█');
});

test('un changement mal écrit est refusé, son absence est permise', () => {
  assert.equal(lireChangement({}, 12), null);
  assert.deepEqual(lireChangement({ changement: { debut_s: 5 } }, 12), { debut_s: 5, fin_s: 5 });
  for (const c of [{}, { debut_s: 0 }, { debut_s: 8, fin_s: 5 }, { debut_s: 5, fin_s: 12 }]) assert.throws(() => lireChangement({ changement: c }, 12), /changement/);
});

test('le relecteur dit le changement perçu ; ne le voir que dans les textes est un conseil', () => {
  const base = { images_lues: ['a.jpg'], compris: 'Une histoire.', ecarts: [{ type: 'changement', constat: 'Rien ne change à l\'image.' }] };
  const r = lireReponse({ ...base, changement: { niveau: 'visible', instant_s: 12.5, avant: 'Raide.', apres: 'Souple.' } }, ['a.jpg']);
  assert.equal(r.ecarts[0].niveau, 'avertissement');
  assert.equal(r.ecarts[0].controle, 'Changement');
  assert.match(r.passes.join('\n'), /sans lire, vers 12,5 s\. Avant : Raide\. Après : Souple\./);
  assert.match(lireReponse(base, ['a.jpg']).passes.join('\n'), /le changement, sans les textes : non dit/);
  assert.match(redigerConsigne({ duree: 10, images: [], sources: [] }), /`changement`.*conseil/);
});
