import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COL, flashs, LIG } from '../lib/accessibilite.mjs';

const IPS = 30;
/** Film de 2 s : `gris(t, x, y)` donne la clarté de chaque case, de 0 à 255. */
function film(gris) {
  const f = new Uint8Array(2 * IPS * COL * LIG * 3);
  for (let i = 0; i < 2 * IPS; i++) for (let y = 0; y < LIG; y++) for (let x = 0; x < COL; x++) f.fill(gris(i / IPS, x, y), ((i * LIG + y) * COL + x) * 3, ((i * LIG + y) * COL + x + 1) * 3);
  return flashs(f, IPS);
}
const eclat = (parSeconde, haut = 255, bas = 0) => (t) => ((t * parSeconde) % 1 < 0.5 ? bas : haut);

test('cinq éclats par seconde sont signalés, deux ne le sont pas', () => {
  const p = film(eclat(5));
  assert.equal(p.length, 1);
  assert.ok(p[0].flashs >= 4 && p[0].t < 0.5, JSON.stringify(p));
  assert.deepEqual(film(eclat(2)), []);
});

test('un éclat faible, ou sur une petite zone, passe', () => {
  assert.deepEqual(film(eclat(5, 120, 110)), []);
  assert.deepEqual(film((t, x, y) => (x < 4 && y < 4 ? eclat(5)(t) : 0)), []);
});

test('des formes qui défilent ne sont pas des flashs', () => {
  assert.deepEqual(film((t, x) => ((x + Math.floor(t * IPS)) % 6 < 3 ? 20 : 240)), []);
});
