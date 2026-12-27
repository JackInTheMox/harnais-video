import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { journaliser, lireJournal } from '../lib/journal.mjs';
import { decider, empreinteHistoire, empreinteRelecture, etatRelecture } from '../lib/portes.mjs';
import { lireReponse, redigerConsigne } from '../lib/relecture.mjs';

/** Une histoire admise sur la version actuelle du brief : la porte 2 la demande. */
const jugerHistoire = (f) => journaliser(f, 'histoire', { admises: 1, empreinte: empreinteHistoire(f) });

const CADRE = { planches: ['review-beats.jpg', 'review-phone.jpg'], scenes: ['accroche', 'preuve'] };

function film() {
  const f = mkdtempSync(path.join(os.tmpdir(), 'harnais-relecture-'));
  writeFileSync(path.join(f, 'timeline.json'), '{}');
  writeFileSync(path.join(f, 'look.json'), '{}');
  writeFileSync(path.join(f, 'brief.md'), '# Brief\n');
  mkdirSync(path.join(f, 'compositions'));
  writeFileSync(path.join(f, 'compositions', 'accroche.html'), '<template></template>');
  decider(f, 1, 'ok');
  jugerHistoire(f);
  decider(f, 2, 'ok');
  return f;
}
const relire = (f, bloquants = 0) => journaliser(f, 'relecture', { bloquants, avertissements: 0, empreinte: empreinteRelecture(f) });

test('une relecture sans écart passe, et dit combien de planches ont été relues', () => {
  const r = lireReponse({ images_lues: ['review-beats.jpg', '/ailleurs/review-phone.jpg'], ecarts: [] }, CADRE);
  assert.deepEqual(r.ecarts, []);
  assert.match(r.passes[0], /2 planche\(s\)/);
});

test('les écarts du relecteur gardent leur gravité, leur scène et leur image', () => {
  const r = lireReponse(
    {
      images_lues: CADRE.planches,
      ecarts: [
        { scene: 'preuve', image: 'review-phone.jpg', gravite: 'bloquant', constat: 'Le chiffre est illisible.', attendu: 'Le chiffre du bloc 5.' },
        { scene: 'inconnue', gravite: 'important', constat: 'Texte collé au bord.' },
        { scene: 'accroche', constat: '   ' },
      ],
    },
    CADRE,
  );
  assert.equal(r.ecarts.length, 2);
  assert.equal(r.ecarts[0].niveau, 'bloquant');
  assert.equal(r.ecarts[0].fichier, 'compositions/preuve.html');
  assert.match(r.ecarts[0].message, /Scène « preuve » \(review-phone\.jpg\) : Le chiffre est illisible\. Attendu : Le chiffre du bloc 5\./);
  assert.equal(r.ecarts[1].niveau, 'avertissement'); // gravité inconnue : jamais bloquant par défaut
  assert.match(r.ecarts[1].message, /^Film : /);
  assert.deepEqual(r.passes, []);
});

test('une réponse illisible ou une planche non ouverte invalide la relecture', () => {
  assert.equal(lireReponse(null, CADRE).ecarts[0].niveau, 'bloquant');
  assert.equal(lireReponse({ ecarts: [] }, CADRE).ecarts[0].niveau, 'bloquant');
  const r = lireReponse({ images_lues: ['review-beats.jpg'], ecarts: [] }, CADRE);
  assert.match(r.ecarts[0].message, /n'a pas ouvert `review-phone\.jpg`/);
  assert.equal(r.ecarts[0].niveau, 'bloquant');
});

test('la consigne cite les scènes et les planches, sans rien du code', () => {
  const c = redigerConsigne({
    format: { largeur: 1920, hauteur: 1080 },
    duree: 9,
    scenes: [{ id: 'accroche', debut: 0, fin: 4.5 }],
    planches: [{ fichier: 'review-beats.jpg', role: "la vue d'ensemble" }],
  });
  assert.match(c, /accroche \(0,0 s à 4,5 s\)/);
  assert.match(c, /`review-beats\.jpg` : la vue d'ensemble/);
  assert.doesNotMatch(c, /compositions|timeline\.json|look\.json/);
});

test('la porte 3 est refusée sans relecture, puis acceptée après une relecture conforme', () => {
  const f = film();
  assert.equal(etatRelecture(f), 'absente');
  assert.throws(() => decider(f, 3, 'ok'), /relecture à froid n'a pas été faite/);
  relire(f);
  assert.equal(etatRelecture(f), 'conforme');
  assert.equal(decider(f, 3, 'ok').arret, false);
});

test('une retouche du film ou du brief périme la relecture', () => {
  const f = film();
  relire(f);
  writeFileSync(path.join(f, 'compositions', 'accroche.html'), '<template><p>retouche</p></template>');
  assert.equal(etatRelecture(f), 'perimee');
  assert.throws(() => decider(f, 3, 'ok'), /a changé depuis la relecture/);
  relire(f);
  writeFileSync(path.join(f, 'brief.md'), '# Brief modifié\n');
  assert.equal(etatRelecture(f), 'perimee');
});

test('des écarts bloquants ferment la porte 3, sauf décision motivée de la personne', () => {
  const f = film();
  relire(f, 2);
  assert.equal(etatRelecture(f), 'ecarts');
  assert.throws(() => decider(f, 3, 'ok'), /écarts bloquants/);
  assert.throws(() => decider(f, 3, 'ok', { malgreRelecture: true }), /motif/);
  decider(f, 3, 'ok', { malgreRelecture: true, motif: 'le relecteur se trompe sur le logo' });
  const porte = lireJournal(f).filter((e) => e.type === 'porte').pop();
  assert.equal(porte.malgre_relecture, true);
});

test('un refus à la porte 3 ne demande pas de relecture', () => {
  const f = film();
  assert.equal(decider(f, 3, 'refus', { motif: 'trop lent' }).arret, false);
});
