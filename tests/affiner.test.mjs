import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { choisir, comparer, garder, verifierEffet } from '../lib/affiner.mjs';
import { empreinteControle, empreinteRelecture } from '../lib/film.mjs';
import { journaliser, lireJournal } from '../lib/journal.mjs';
import { creerFilm } from '../lib/nouveau-film.mjs';
import { decider, manques } from '../lib/portes.mjs';

const teinte = {};
function rendre(f, couleur) {
  teinte[couleur] ??= (() => {
    const s = path.join(mkdtempSync(path.join(os.tmpdir(), 'harnais-teinte-')), 'c.mp4');
    const r = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=${couleur}:s=64x36:d=0.5`, '-pix_fmt', 'yuv420p', s], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return readFileSync(s);
  })();
  writeFileSync(path.join(f, 'film.mp4'), teinte[couleur]);
  writeFileSync(path.join(f, 'atelier', 'page.html'), couleur);
}
function verifier(f) {
  journaliser(f, 'controle', { bloquants: 0, empreinte: empreinteControle(f) });
  journaliser(f, 'relecture', { bloquants: 0, empreinte: empreinteRelecture(f) });
}
const QUESTION = 'Dans laquelle lit-on tout sans effort à 4 s ?';
function tour({ tirage = 1, effet = 'B' } = {}) {
  const f = path.join(mkdtempSync(path.join(os.tmpdir(), 'harnais-affiner-')), 'mon film');
  creerFilm(f, { nom: 'Mon film' });
  decider(f, 'brief', 'ok');
  rendre(f, 'red');
  mkdirSync(path.join(f, 'atelier', 'tmp'));
  writeFileSync(path.join(f, 'atelier', 'tmp', 'image.png'), 'x');
  verifier(f);
  garder(f, 'trop de texte à 4 s', QUESTION);
  rendre(f, 'blue');
  verifier(f);
  comparer(f, { tirage });
  if (effet) verifierEffet(f, effet);
  return f;
}
const page = (f) => readFileSync(path.join(f, 'atelier', 'page.html'), 'utf8');

test('la nouvelle version préférée reste en place et la boucle continue', () => {
  const f = tour();
  const r = choisir(f, 'b');
  assert.deepEqual([r.retenu, r.arret, page(f)], ['apres', false, 'blue']);
  assert.ok(!existsSync(path.join(f, 'versions', '1', 'atelier', 'tmp')));
  garder(f, 'un autre défaut', QUESTION);
});

test("l'ancienne version préférée revient, déjà contrôlée et relue, sans perdre la nouvelle", () => {
  const f = tour({ tirage: 1 });
  const r = choisir(f, 'A', 'plus vivante');
  assert.deepEqual([r.retenu, r.arret, page(f)], ['avant', true, 'red']);
  assert.deepEqual(manques(f), []);
  assert.equal(readFileSync(path.join(f, 'versions', '2', 'atelier', 'page.html'), 'utf8'), 'blue');
});

test("le tirage change l'ordre, et l'égalité arrête la boucle", () => {
  const f = tour({ tirage: 0 });
  const r = choisir(f, 'egal');
  assert.deepEqual([r.retenu, r.arret, page(f)], ['egal', true, 'blue']);
  assert.match(r.message, /A était la version d'après/);
  assert.doesNotMatch(JSON.stringify(lireJournal(f)), /trop de texte|sans effort/);
});

test('un tour refuse ce qui fausserait la comparaison', () => {
  const f = tour();
  assert.throws(() => garder(f, 'autre', QUESTION), /déjà en cours/);
  assert.throws(() => choisir(f, 'C'), /Choix attendu/);
  choisir(f, 'B');
  assert.throws(() => choisir(f, 'A'), /déjà enregistré/);
  assert.throws(() => garder(f, '  ', QUESTION), /Un seul/);
  garder(f, 'autre', QUESTION);
  assert.throws(() => comparer(f), /n'a pas changé/);
  rendre(f, 'green');
  assert.throws(() => comparer(f), /pas prête/);
});

test("un tour dit d'avance comment il sera vérifié, et l'est avant le choix", () => {
  const f = tour({ effet: null });
  assert.throws(() => choisir(f, 'B'), /n'a pas été vérifié/);
  assert.throws(() => verifierEffet(f, 'C'), /Réponse attendue/);
  assert.equal(verifierEffet(f, 'a'), 'non');
  const r = choisir(f, 'B');
  assert.deepEqual([r.retenu, r.effet], ['apres', 'non']);
  assert.match(r.message, /pour une autre raison/);
  assert.equal(lireJournal(f).findLast((e) => e.type === 'affinage').effet, 'non');
  assert.throws(() => garder(f, 'un autre défaut'), /comment on saura/);
});

test("l'effet suit le tirage, et peut rester inconnu", () => {
  assert.equal(verifierEffet(tour({ tirage: 0, effet: null }), 'A'), 'oui');
  assert.equal(verifierEffet(tour({ effet: null }), 'egal'), 'non');
  assert.match(choisir(tour({ effet: 'inconnu' }), 'B').message, /n'a pas pu être vérifié/);
});
