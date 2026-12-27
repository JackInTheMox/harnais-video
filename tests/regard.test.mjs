import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decrireRegard, IPS, reperer, suivreRegard, TIPS } from '../lib/regard.mjs';

/** Film clair de `duree` s. `blocs` : damiers posés à partir de `t`, en parts d'image { t, x, y, l, h }. */
function film(duree, blocs, { ips = IPS, L = 192, H = 108, voies = 3 } = {}) {
  const f = new Uint8Array(duree * ips * L * H * voies).fill(250);
  for (let i = 0; i < duree * ips; i++) {
    for (const b of blocs.filter((x) => i / ips >= x.t)) {
      for (let y = Math.round((b.y - b.h / 2) * H); y < (b.y + b.h / 2) * H; y++) {
        for (let x = Math.round((b.x - b.l / 2) * L); x < (b.x + b.l / 2) * L; x++) {
          if ((Math.floor(x / 2) + Math.floor(y / 2)) % 2) f.fill(20, ((i * H + y) * L + x) * voies, ((i * H + y) * L + x + 1) * voies);
        }
      }
    }
  }
  return f;
}
const gris = { ips: TIPS, L: 384, H: 216, voies: 1 };
const carre = (t, x, y = 0.5) => ({ t, x, y, l: 0.08, h: 0.14 });

test("l'œil saute vers ce qui apparaît, de la distance qui l'en sépare", () => {
  const s = suivreRegard(film(4, [carre(2, 0.9)]));
  assert.equal(s.length, 1);
  assert.ok(Math.abs(s[0].t - 2) < 0.2 && Math.abs(s[0].distance - 0.4) < 0.08, JSON.stringify(s));
});

test('ce qui apparaît au même endroit ne fait pas courir le regard', () => {
  const pres = suivreRegard(film(6, [carre(1, 0.5), carre(3, 0.54)]));
  const loin = suivreRegard(film(6, [carre(1, 0.1), carre(3, 0.9)]));
  const chemin = (l) => l.reduce((n, s) => n + s.distance, 0);
  assert.ok(chemin(pres) < 0.15 && chemin(loin) > 1, `${chemin(pres)} ${chemin(loin)}`);
});

test("une image entière qui change n'est pas un appel", () => {
  assert.deepEqual(suivreRegard(film(3, [{ t: 1, x: 0.5, y: 0.5, l: 0.98, h: 0.98 }])), []);
});

test('une ligne de texte est repérée à sa forme, un petit carré non', () => {
  const t = reperer(film(4, [{ t: 1, x: 0.4, y: 0.2, l: 0.4, h: 0.1 }, carre(2, 0.8, 0.7)], gris));
  assert.equal(t.length, 1);
  assert.ok(Math.abs(t[0].t - 1) < 0.25 && Math.abs(t[0].x - 0.4) < 0.05 && t[0].fin > 3.5 && t[0].mots >= 2, JSON.stringify(t));
});

test("un élément fort et lointain détourne d'un texte, puis l'œil revient lire", () => {
  const texte = { t: 1, fin: 4, x: 0.2, y: 0.2, l: 0.3, h: 0.1, mots: 6 };
  const xs = suivreRegard(film(4, [carre(1.8, 0.9, 0.8)]), [texte]).map((s) => s.x.toFixed(1));
  assert.deepEqual(xs, ['0.2', '0.9', '0.2']);
});

test('la phrase donne le moment dispersé et le moment posé, sans note', () => {
  const p = decrireRegard([{ t: 7.2, distance: 0.5 }, { t: 8, distance: 0.1 }], 10);
  assert.match(p, /2 sauts, dont 1 de plus d'un quart d'écran/);
  assert.match(p, /dispersé de [67] à (9|10) s/);
  assert.match(p, /pas une note/);
  assert.equal(decrireRegard([], 4), null);
  assert.match(decrireRegard([], 10), /reste au même endroit/);
});
