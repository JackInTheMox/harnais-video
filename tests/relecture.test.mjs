import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doitArreter, lireReponse, redigerConsigne } from '../lib/relecture.mjs';

const IMAGES = ['planche-01.jpg', 'telephone.jpg'];
const reponse = (ecarts = [], extra = {}) => ({ images_lues: IMAGES, accroche: 'Un outil.', compris: 'Un outil qui écrit moins de code.', ecarts, ...extra });

test('sans écart, le rapport garde ce que le relecteur a compris', () => {
  const r = lireReponse(reponse([], { images_lues: ['/ailleurs/planche-01.jpg', 'C:\\d\\telephone.jpg'] }), IMAGES);
  assert.deepEqual(r.ecarts, []);
  assert.match(r.passes[1], /écrit moins de code/);
});

test('la vérité, le contenu, les refus et la lisibilité bloquent ; l\'attention, le style et le goût jamais', () => {
  const types = ['verite', 'contenu', 'refus', 'lisibilite', 'attention', 'importance', 'style', 'gout', 'inconnu'];
  const { ecarts } = lireReponse(reponse(types.map((type) => ({ type, gravite: 'bloquant', instant_s: 4.5, constat: 'Vu.', attendu: 'Autre.' }))), IMAGES);
  assert.deepEqual(ecarts.map((e) => e.niveau), ['bloquant', 'bloquant', 'bloquant', 'bloquant', 'avertissement', 'avertissement', 'avertissement', 'avertissement', 'avertissement']);
  assert.equal(ecarts[4].controle, 'Attention');
  assert.equal(ecarts[0].message, 'À 4,5 s : Vu. Attendu : Autre.');
  assert.ok(ecarts.slice(4).every((e) => e.correction === 'humain'));
});

test('une réponse incomplète ou une planche non ouverte ne compte pas', () => {
  for (const r of [null, { ecarts: [] }, reponse([], { compris: ' ' }), reponse([], { images_lues: ['planche-01.jpg'] })]) {
    const lu = lireReponse(r, IMAGES);
    assert.equal(lu.ecarts[0].niveau, 'bloquant');
    assert.equal(lu.nulle, true);
  }
});

test('la consigne fait regarder avant de lire, sans rien dire du film ni du code', () => {
  const c = redigerConsigne({ duree: 24.6, images: [{ fichier: 'planche-01.jpg', debut: 0, fin: 2.5 }], sources: ['sources/fiche.json'], charte: { couleurs: ['#14B8A6'] } });
  assert.ok(c.indexOf('planche-01.jpg') < c.indexOf('ensuite/brief.md'));
  assert.match(c, /`ensuite\/sources\/fiche\.json`/);
  assert.match(c, /#14B8A6/);
  assert.match(c, /`attention`.*conseil/);
  assert.match(c, /`importance`.*conseil/);
  assert.match(c, /`style`.*conseil/);
  assert.match(c, /dans la langue de `ensuite\/brief\.md`/);
  assert.doesNotMatch(c, /atelier|film\.json/);
});

test('le rôle du style est rapporté, et son absence ne rend pas la relecture nulle', () => {
  assert.match(lireReponse(reponse([], { style: { niveau: 'porte', element: 'Les traits de case enferment le héros.' } }), IMAGES).passes.join('\n'), /l'image porte le message\. Les traits de case/);
  const sans = lireReponse(reponse([]), IMAGES);
  assert.equal(sans.nulle, false);
  assert.match(sans.passes.join('\n'), /le style et le message : non dit/);
});

test('deux relectures bloquantes de suite arrêtent l\'agent ; une réponse nulle ne compte pas', () => {
  const r = (bloquants, nulle = false) => ({ type: 'relecture', bloquants, nulle });
  assert.equal(doitArreter([r(1)]), false);
  assert.equal(doitArreter([r(1), { type: 'controle' }, r(2)]), true);
  assert.equal(doitArreter([r(1), r(1, true)]), false);
  assert.equal(doitArreter([r(1), r(0), r(1)]), false);
  assert.equal(doitArreter([r(1), { type: 'porte' }, r(1)]), false);
});

test('un film long : une image par seconde et la vue téléphone en plusieurs fichiers', () => {
  const c = redigerConsigne({ duree: 320, images: [{ fichier: 'planche-01.jpg', debut: 0, fin: 7 }], telephone: ['telephone-01.jpg', 'telephone-02.jpg'], sources: [] });
  assert.match(c, /Une image toutes les 1,0 s/);
  assert.match(c, /`telephone-01\.jpg`, `telephone-02\.jpg`/);
  assert.match(redigerConsigne({ duree: 60, images: [], sources: [] }), /Une image toutes les 0,5 s/);
});
