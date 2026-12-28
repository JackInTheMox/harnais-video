import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { chercherCauses, comparer, consigneCauses, consigneDuel, EFFETS, garder, mesurerGain, trancher, verdict } from '../lib/affiner.mjs';
import { empreinteControle, trouverFilm } from '../lib/film.mjs';
import { journaliser } from '../lib/journal.mjs';
import { creerFilm } from '../lib/nouveau-film.mjs';
import { creerUnite, etatUnites } from '../lib/unites.mjs';

function filmLong() {
  const f = path.join(mkdtempSync(path.join(os.tmpdir(), 'harnais-unites-')), 'film long');
  creerFilm(f, { nom: 'Film long', format: '9:16' });
  writeFileSync(path.join(f, 'sources', 'faits.md'), 'Un fait.');
  const fiche = JSON.parse(readFileSync(path.join(f, 'film.json'), 'utf8'));
  writeFileSync(path.join(f, 'film.json'), JSON.stringify({ ...fiche, charte: { couleurs: ['#14B8A6'] } }));
  return f;
}
function rendre(f, couleur) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=${couleur}:s=64x36:d=2:r=30`, '-pix_fmt', 'yuv420p', path.join(f, 'film.mp4')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  writeFileSync(path.join(f, 'atelier', 'page.html'), couleur);
  journaliser(f, 'controle', { bloquants: 0, empreinte: empreinteControle(f) });
}
function tour(f, tirage) {
  rendre(f, 'red');
  garder(f, 'la fin ne conclut pas', 'Dans laquelle la fin conclut-elle le mieux ?');
  rendre(f, 'blue');
  comparer(f, { tirage });
}
/** Deux juges qui préfèrent toujours la même version, quel que soit l'ordre où ils la voient. */
const juges = (...choix) => async (dossiers) => dossiers.map((d, i) => ({ json: { choix: choix[i], effet: choix[i] } }));

test('une unité reprend le format, la charte et les sources, et les commandes la trouvent seule', () => {
  const f = filmLong(), u = creerUnite(f, 'Le premier chapitre');
  const fiche = JSON.parse(readFileSync(path.join(u, 'film.json'), 'utf8'));
  assert.deepEqual([fiche.unite, fiche.format.largeur, fiche.charte.couleurs], ['chapitre', 1080, ['#14B8A6']]);
  assert.ok(existsSync(path.join(u, 'sources', 'faits.md')));
  assert.equal(trouverFilm(path.join(u, 'atelier')), u);
  assert.throws(() => creerUnite(u, 'Trop fin'), /ne se découpe pas/);
});

test("l'état dit ce qui manque : un mécanisme se passe de relecture, un chapitre non", () => {
  const f = filmLong(), a = creerUnite(f, 'Chapitre'), b = creerUnite(f, 'Passages', { type: 'mecanisme' });
  assert.deepEqual(etatUnites(f).map((u) => u.prete), [false, false]);
  rendre(a, 'red');
  rendre(b, 'red');
  assert.deepEqual(etatUnites(f).map((u) => [u.nom, u.prete]), [['chapitre', false], ['passages', true]]);
});

test("les juges gardent la nouvelle version si aucun ne préfère l'ancienne", () => {
  assert.equal(verdict(['apres', 'apres']), 'apres');
  assert.equal(verdict(['apres', 'egal']), 'apres');
  assert.equal(verdict(['apres', 'avant']), 'avant');
  assert.equal(verdict(['egal', 'egal']), 'egal');
});

test("dans une unité, deux juges tranchent dans deux ordres opposés, quel que soit le tirage", async () => {
  for (const tirage of [0, 1]) {
    const u = creerUnite(filmLong(), 'Chapitre');
    tour(u, tirage);
    // tirage 1 : A est l'ancienne. Le second juge voit l'ordre inverse.
    const r = await trancher(u, { ensemble: juges(...(tirage ? ['B', 'A'] : ['A', 'B'])) });
    assert.deepEqual([r.retenu, r.votes, r.arret], ['apres', ['apres', 'apres'], false]);
    assert.equal(readFileSync(path.join(u, 'atelier', 'page.html'), 'utf8'), 'blue');
  }
});

test("un tour écarté laisse un second essai, deux de suite arrêtent l'unité", async () => {
  const u = creerUnite(filmLong(), 'Chapitre');
  tour(u, 1);
  assert.equal((await trancher(u, { ensemble: juges('A', 'B') })).arret, false);
  assert.equal(readFileSync(path.join(u, 'atelier', 'page.html'), 'utf8'), 'red');
  tour(u, 1);
  assert.equal((await trancher(u, { ensemble: juges('A', 'A') })).arret, true);
});

test('un gain ne compte que s\'il dépasse le désaccord des juges', () => {
  const l = (plus, moins) => [...Array(plus).fill('apres'), ...Array(moins).fill('avant'), ...Array(9 - plus - moins).fill('egal')];
  assert.deepEqual(mesurerGain([l(5, 0), l(4, 0)]), { gain: 4.5, desaccord: 1, faible: false });
  assert.deepEqual(mesurerGain([l(3, 0), l(2, 2)]), { gain: 1.5, desaccord: 3, faible: true });
  assert.equal(mesurerGain([l(0, 0), l(0, 0)]).faible, true);
  for (const nom of Object.keys(EFFETS)) assert.ok(consigneDuel('?').includes(`"${nom}"`));
});

test("deux gains faibles de suite arrêtent l'unité, même si la nouvelle version est gardée ; un vrai gain la relance", async () => {
  const u = creerUnite(filmLong(), 'Chapitre'), noms = Object.keys(EFFETS);
  // Le tirage 1 met l'ancienne en A : le premier juge répond B, le second A.
  const gain = (n) => () => ['B', 'A'].map((x) => ({ json: { choix: x, effet: x, perceptions: Object.fromEntries(noms.map((nom, i) => [nom, i < n ? x : 'egal'])) } }));
  const suite = [];
  for (const n of [0, 4, 0, 0]) {
    tour(u, 1);
    const r = await trancher(u, { ensemble: gain(n) });
    suite.push([r.retenu, r.gain, r.arret]);
  }
  assert.deepEqual(suite, [['apres', 0, false], ['apres', 4, false], ['apres', 0, false], ['apres', 0, true]]);
});

test('le film entier reste au choix de la personne', async () => {
  await assert.rejects(trancher(filmLong()), /montrer A et B à la personne/);
});

test('trois juges cherchent la cause, et savent quand les parties sont des extraits', async () => {
  const u = creerUnite(filmLong(), 'Passages', { type: 'mecanisme' });
  rendre(u, 'red');
  let vus;
  await chercherCauses(u, { ensemble: async (d) => ((vus = d), d.map(() => ({ texte: 'Une cause.' }))) });
  assert.equal(vus.length, 3);
  assert.ok(vus.every((d) => existsSync(path.join(d, 'film-01.jpg')) && existsSync(path.join(d, 'demande.md'))));
  assert.match(consigneCauses('mecanisme'), /courts extraits/);
  assert.match(consigneCauses(null), /ne touche qu'une partie/);
  assert.doesNotMatch(consigneCauses('chapitre'), /ne touche qu'une partie|courts extraits/);
});
