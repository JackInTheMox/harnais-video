import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { filmDeLaCommande, mots } from '../hooks/commun.mjs';
import { chargerFilm, empreinteControle, empreinteRelecture, estUnAncienFilm, estUnFilm, sourcesTexte, trouverFilm } from '../lib/film.mjs';
import { RACINE } from '../lib/chemins.mjs';
import { journaliser } from '../lib/journal.mjs';
import { creerFilm } from '../lib/nouveau-film.mjs';
import { decider, etatPortes, etatVerification, manques } from '../lib/portes.mjs';

const temporaire = () => mkdtempSync(path.join(os.tmpdir(), 'harnais-film-'));
function film() {
  const f = path.join(temporaire(), 'mon-film');
  creerFilm(f, { nom: 'Mon film' });
  return f;
}
/** Un film fabriqué, contrôlé et relu sans écart. */
function filmPret() {
  const f = film();
  decider(f, 'brief', 'ok');
  writeFileSync(path.join(f, 'film.mp4'), 'v1');
  journaliser(f, 'controle', { bloquants: 0, empreinte: empreinteControle(f) });
  journaliser(f, 'relecture', { bloquants: 0, empreinte: empreinteRelecture(f) });
  return f;
}

test('un film neuf a un brief, une fiche lisible, des sources et un atelier vide', () => {
  const f = film();
  assert.ok(estUnFilm(f));
  assert.deepEqual(chargerFilm(f).format, { largeur: 1920, hauteur: 1080, ips: 30, zone: 'standard' });
  assert.match(readFileSync(path.join(f, 'brief.md'), 'utf8'), /^# Brief : Mon film/);
  assert.equal(trouverFilm(path.join(f, 'atelier')), f);
  assert.throws(() => creerFilm(f), /n'est pas vide/);
  assert.throws(() => creerFilm(path.join(temporaire(), 'x'), { format: '4:3' }), /Format inconnu/);
});

test('une fiche incomplète est refusée avec la clé à corriger', () => {
  const f = film();
  writeFileSync(path.join(f, 'film.json'), '{ "format": { "largeur": 1920 } }');
  assert.throws(() => chargerFilm(f), /format\.hauteur/);
});

test('un film des versions précédentes est reconnu comme tel', () => {
  const f = temporaire();
  writeFileSync(path.join(f, 'timeline.json'), '{}');
  writeFileSync(path.join(f, 'look.json'), '{}');
  assert.ok(estUnAncienFilm(f));
  assert.equal(estUnFilm(f), false);
});

test('le hook retrouve le film depuis le dossier courant ou un chemin de la commande', () => {
  const f = film();
  assert.deepEqual(mots('ffmpeg -i "a b.mp4" \'c d.wav\' x.mp4; ls'), ['ffmpeg', '-i', 'a b.mp4', 'c d.wav', 'x.mp4', 'ls']);
  assert.equal(filmDeLaCommande('swift dessin.swift', path.join(f, 'atelier')), f);
  assert.equal(filmDeLaCommande(`ffmpeg -i a.wav "${path.join(f, 'film.mp4')}"`, os.tmpdir()), f);
  assert.equal(filmDeLaCommande('ls -la', os.tmpdir()), null);
});

test('le visionnage attend le brief, le film, le contrôle et la relecture', () => {
  const f = film();
  assert.throws(() => decider(f, 'film', 'ok'), /brief n'est pas validé/);
  decider(f, 'brief', 'ok');
  assert.throws(() => decider(f, 'film', 'ok'), /film\.mp4 n'existe pas/);
  writeFileSync(path.join(f, 'film.mp4'), 'v1');
  assert.equal(manques(f).length, 2);
  assert.throws(() => decider(f, 'film', 'ok'), /pas été contrôlé[\s\S]*relecture à froid n'a pas été faite/);
  assert.deepEqual(manques(filmPret()), []);
  assert.equal(decider(filmPret(), 'film', 'ok').arret, false);
});

test('une retouche du film périme le contrôle et la relecture ; une source changée, la relecture seule', () => {
  const f = filmPret();
  mkdirSync(path.join(f, 'sources', 'notes'), { recursive: true });
  writeFileSync(path.join(f, 'sources', 'notes', 'fiche.md'), 'un fait');
  assert.deepEqual(sourcesTexte(f), ['sources/notes/fiche.md']);
  assert.equal(etatVerification(f, 'controle'), 'conforme');
  assert.equal(etatVerification(f, 'relecture'), 'perimee');
  writeFileSync(path.join(f, 'film.mp4'), 'v2');
  assert.equal(etatVerification(f, 'controle'), 'perimee');
});

test('la personne peut passer outre un écart, avec son motif', () => {
  const f = filmPret();
  journaliser(f, 'relecture', { bloquants: 1, empreinte: empreinteRelecture(f) });
  assert.throws(() => decider(f, 'film', 'ok'), /écarts bloquants/);
  assert.throws(() => decider(f, 'film', 'ok', { malgre: true }), /motif/);
  assert.equal(decider(f, 'film', 'ok', { malgre: true, motif: 'le relecteur se trompe' }).arret, false);
});

test('un refus demande un motif, deux refus de suite arrêtent l\'agent', () => {
  const f = filmPret();
  assert.throws(() => decider(f, 'film', 'refus'), /motif/);
  assert.equal(decider(f, 'film', 'refus', { motif: 'trop lent' }).arret, false);
  assert.equal(decider(f, 'film', 'refus', { motif: 'toujours trop lent' }).arret, true);
  assert.equal(etatPortes(f).film.refusDeSuite, 2);
  const md = readFileSync(path.join(f, 'journal.md'), 'utf8');
  assert.ok(md.indexOf('(trop lent)') < md.indexOf('(toujours trop lent)'));
  assert.ok(md.indexOf('(toujours trop lent)') < md.indexOf('## Refaire le film'));
});

test('le journal garde sa forme avec des fins de ligne Windows', () => {
  const f = filmPret();
  const journal = path.join(f, 'journal.md');
  writeFileSync(journal, readFileSync(journal, 'utf8').replace(/\r?\n/g, '\r\n'));
  decider(f, 'film', 'refus', { motif: 'trop lent' });
  const md = readFileSync(journal, 'utf8');
  assert.ok(md.indexOf('(trop lent)') < md.indexOf('## Refaire le film'));
  assert.equal(md.match(/## Décisions/g).length, 1);
  assert.doesNotMatch(md, /[^\r]\n/);
});

test('chaque commande se charge et répond hors d\'un film, sans rester bloquée', () => {
  const vide = temporaire();
  for (const [nom, ...args] of [['lib/dire.mjs'], ['lib/relecture.mjs', 'preparer'], ['lib/porte.mjs', 'brief', 'ok'], ['checks/controler.mjs']]) {
    const r = spawnSync(process.execPath, [path.join(RACINE, nom), ...args], { cwd: vide, encoding: 'utf8' });
    assert.equal(r.status, 1, nom);
    assert.match(r.stderr, /Aucun film trouvé ici/, nom);
    assert.doesNotMatch(r.stderr, /await/, nom);
  }
});
