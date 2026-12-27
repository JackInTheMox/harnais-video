import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appliquerLexique, cle, comparerMots, memeMot, mots } from '../checks/analyse-voix.mjs';
import { comparerNiveaux, comparerVoix } from '../checks/voix.mjs';

const fiche = (...repliques) => ({ voix: { repliques } });
const ligne = (duree_s, extra = {}) => ({ duree_s, verifiee: true, manquants: [], ajoutes: [], entendu: '', ...extra });

test('les mots sont découpés sans ponctuation ni apostrophe', () => {
  assert.deepEqual(mots("Comment savoir qu'une vidéo est bonne ?"), ['comment', 'savoir', 'qu', 'une', 'vidéo', 'est', 'bonne']);
});

test('la transcription qui écrit autrement ce qui se prononce pareil ne compte pas comme une faute', () => {
  assert.equal(memeMot('harnais', 'arnais'), true);
  assert.equal(memeMot('écrivez', 'écrivait'), true);
  assert.equal(memeMot('mesures', 'mesure'), true);
  assert.equal(memeMot('seuil', 'film'), false);
  assert.equal(memeMot('et', 'est'), false);
  assert.equal(cle('harnais'), cle('arnais'));
});

test('une phrase bien dite passe, même transcrite avec des variantes', () => {
  const c = comparerMots('Le harnais transforme le film en images fixes, et en mesures.', 'Le Arnais transforme le film en images fixes et en mesure.');
  assert.deepEqual([c.manquants, c.ajoutes], [[], []]);
});

test('un mot manquant et des mots ajoutés sont rapportés', () => {
  const c = comparerMots("Comment savoir qu'une vidéo est bonne", "Commence à voir qu'une vidéo est bonne");
  assert.deepEqual(c.manquants, ['savoir']);
  assert.deepEqual(c.ajoutes, ['à', 'voir']);
  assert.deepEqual(comparerMots('un deux trois', 'un trois').manquants, ['deux']);
});

test('le lexique ne change que les mots entiers, sans toucher à la casse du reste', () => {
  assert.equal(appliquerLexique('Le brief est bref. Briefing.', { brief: 'brif' }), 'Le brif est bref. Briefing.');
  assert.equal(appliquerLexique('Rien à changer', {}), 'Rien à changer');
});

test('voix : mot manquant bloquant, réplique non générée bloquante', () => {
  const f = fiche({ id: 'x', debut_s: 0, texte: 'x' }, { id: 'y', debut_s: 4, texte: 'y' });
  const e = comparerVoix(f, 8, { x: ligne(1, { manquants: ['savoir'], ajoutes: ['voir'], entendu: 'commence à voir' }) });
  assert.equal(e.length, 2);
  assert.match(e[0].message, /manquant\(s\) : savoir ; mot\(s\) ajouté\(s\) : voir/);
  assert.match(e[1].message, /« y » n'a pas été générée/);
});

test('voix : débordement sur la suivante et sur la fin du film', () => {
  const f = fiche({ id: 'x', debut_s: 0, texte: 'x' }, { id: 'y', debut_s: 2, texte: 'y' }, { id: 'z', debut_s: 7, texte: 'z' });
  const e = comparerVoix(f, 8, { x: ligne(2.4), y: ligne(1), z: ligne(2) });
  assert.match(e[0].message, /« x » déborde de 0,40 s sur « y »/);
  assert.match(e[1].message, /« z » dépasse la fin du film de 1,00 s/);
  assert.deepEqual(comparerVoix(f, 8, { x: ligne(1.9), y: ligne(1), z: ligne(0.9) }), []);
});

test('la voix doit dominer la musique de 10 LU', () => {
  assert.deepEqual(comparerNiveaux([{ id: 'x', voix: -15, musique: -30 }]), []);
  const [e] = comparerNiveaux([{ id: 'x', voix: -18.9, musique: -20.1 }]);
  assert.match(e.message, /1,2 LU au-dessus/);
});
