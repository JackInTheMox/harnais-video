import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { decisionsAutomatiques, manquesPorteAuto, modeAccompagnement, nomDeMode, validerAuto } from '../lib/accompagnement.mjs';
import { journaliser, lireJournal } from '../lib/journal.mjs';
import { decider, empreinteHistoire, empreinteRelecture, porteValidee } from '../lib/portes.mjs';

/** Une histoire admise sur la version actuelle du brief : la porte 2 la demande. */
const jugerHistoire = (f) => journaliser(f, 'histoire', { admises: 1, empreinte: empreinteHistoire(f) });

const POURQUOI = 'Le look sobre sert le ton sérieux demandé au bloc 3 du brief.';

function film(mode = 'autonome') {
  const f = mkdtempSync(path.join(os.tmpdir(), 'harnais-accompagnement-'));
  writeFileSync(path.join(f, 'timeline.json'), JSON.stringify(mode ? { accompagnement: mode } : {}));
  writeFileSync(path.join(f, 'look.json'), '{}');
  writeFileSync(path.join(f, 'brief.md'), '# Brief\n');
  mkdirSync(path.join(f, 'compositions'));
  writeFileSync(path.join(f, 'compositions', 'accroche.html'), '<template></template>');
  return f;
}
const controler = (f, bloquants = 0) => journaliser(f, 'controle', { etape: 'images-cles', bloquants, empreinte: empreinteRelecture(f) });
const relire = (f, bloquants = 0, avertissements = 0) => journaliser(f, 'relecture', { bloquants, avertissements, empreinte: empreinteRelecture(f) });

test('le mode vient du film, sinon du profil, sinon il est standard', () => {
  assert.equal(nomDeMode('Guidé'), 'guide');
  assert.equal(nomDeMode('n\'importe quoi'), null);
  assert.equal(modeAccompagnement(null, {}).nom, 'standard');
  assert.equal(modeAccompagnement(null, { accompagnement: 'autonome' }).nom, 'autonome');
  assert.equal(modeAccompagnement(null, { accompagnement: 'inconnu' }).nom, 'standard');
  const m = modeAccompagnement(film('guide'), { accompagnement: 'autonome' });
  assert.equal(m.nom, 'guide');
  assert.equal(m.source, 'film');
  assert.deepEqual(modeAccompagnement(film(null), { accompagnement: 'autonome' }).portes, [2, 3]);
});

test('hors du mode autonome, aucune porte ne se valide seule', () => {
  for (const mode of ['standard', 'guide']) {
    const f = film(mode);
    decider(f, 1, 'ok');
    assert.throws(() => validerAuto(f, 2, { motif: POURQUOI }), /n'existe qu'en mode autonome/);
    assert.equal(porteValidee(f, 2), false);
  }
});

test('les portes 1 et 4 restent à la personne, même en mode autonome', () => {
  const f = film();
  assert.throws(() => validerAuto(f, 1), /reste à la personne/);
  assert.throws(() => validerAuto(f, 4), /reste à la personne/);
  assert.equal(lireJournal(f).filter((e) => e.type === 'porte').length, 0);
});

test('la porte 2 automatique attend la porte 1 et une raison écrite', () => {
  const f = film();
  assert.throws(() => validerAuto(f, 2, { motif: POURQUOI }), /porte 1/);
  decider(f, 1, 'ok');
  jugerHistoire(f);
  assert.throws(() => validerAuto(f, 2, { motif: 'ok' }), /pourquoi ce look/);
  assert.match(validerAuto(f, 2, { motif: POURQUOI }).message, /validée par le harnais/);
  const porte = lireJournal(f).filter((e) => e.type === 'porte').pop();
  assert.equal(porte.auto, true);
  assert.equal(porte.par, 'harnais');
});

test('la porte 3 automatique exige des images clés et une relecture au vert, sur la version actuelle', () => {
  const f = film();
  decider(f, 1, 'ok');
  jugerHistoire(f);
  validerAuto(f, 2, { motif: POURQUOI });
  assert.deepEqual(manquesPorteAuto(f, 3).length, 2); // ni contrôle ni relecture
  controler(f, 1);
  relire(f);
  assert.throws(() => validerAuto(f, 3), /1 écart\(s\) bloquant\(s\)/);
  controler(f);
  relire(f, 2);
  assert.throws(() => validerAuto(f, 3), /relecture à froid a laissé des écarts bloquants/);
  relire(f);
  writeFileSync(path.join(f, 'compositions', 'accroche.html'), '<template><p>retouche</p></template>');
  const manques = manquesPorteAuto(f, 3).join(' ');
  assert.match(manques, /changé depuis le dernier contrôle/);
  assert.match(manques, /changé depuis la relecture/);
  controler(f);
  relire(f, 0, 2);
  assert.equal(validerAuto(f, 3).arret, false);
  assert.equal(porteValidee(f, 3), true);
});

test('les décisions prises sans la personne sont listées pour la porte 4', () => {
  const f = film();
  decider(f, 1, 'ok');
  jugerHistoire(f);
  validerAuto(f, 2, { motif: POURQUOI });
  controler(f);
  relire(f, 0, 2);
  validerAuto(f, 3);
  const r = decisionsAutomatiques(f);
  assert.deepEqual(r.decisions.map((d) => d.porte), [2, 3]);
  assert.equal(r.decisions[0].motif, POURQUOI);
  assert.equal(r.avertissementsRelecture, 2);
  // La porte 4 reste une décision de la personne, enregistrée comme telle.
  decider(f, 4, 'ok');
  assert.equal(lireJournal(f).filter((e) => e.type === 'porte').pop().auto, undefined);
});
