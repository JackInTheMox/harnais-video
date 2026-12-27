import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { manquesPorteAuto } from '../lib/accompagnement.mjs';
import { choisirHistoire, depouiller, ecartsTextes, enregistrerHistoire, lireJuge, ordrePourJuge, preparerHistoire, redigerConsigneJuge, verifierHistoires } from '../lib/histoire.mjs';
import { lireJournal } from '../lib/journal.mjs';
import { decider, etatHistoire } from '../lib/portes.mjs';

const histoire = (id, plus = {}) => ({ id, nom: `Nom ${id}`, scenes: [{ texte: `Accroche ${id}`, image: 'un objet' }, { texte: `Fin ${id}` }], ...plus });
const TROIS = [histoire('un'), histoire('deux'), histoire('trois')];

function film(histoires = TROIS, sources = ['source.md']) {
  const f = mkdtempSync(path.join(os.tmpdir(), 'harnais-histoire-'));
  writeFileSync(path.join(f, 'timeline.json'), JSON.stringify({ accompagnement: 'autonome' }));
  writeFileSync(path.join(f, 'look.json'), '{}');
  writeFileSync(path.join(f, 'brief.md'), '# Brief\n');
  writeFileSync(path.join(f, 'source.md'), 'Ce qui est vrai.\n');
  writeFileSync(path.join(f, 'histoires.json'), JSON.stringify({ sources, histoires }));
  return f;
}

/** Écrit la réponse de chaque juge : { accroche, histoire } en ids, et les histoires dites fausses. */
function repondre(f, avis) {
  const etat = JSON.parse(readFileSync(path.join(f, 'reports/histoire/etat.json'), 'utf8'));
  etat.juges.forEach((j, i) => {
    const lettre = Object.fromEntries(Object.entries(j.cle).map(([l, id]) => [id, l]));
    const { accroche, histoire: ensemble, fausses = [] } = avis[i];
    writeFileSync(
      path.join(f, 'reports/histoire', j.nom, 'reponse.json'),
      JSON.stringify({
        histoires: Object.entries(j.cle).map(([l, id]) => ({ lettre: l, vrai: !fausses.includes(id), ecart_source: fausses.includes(id) ? 'promesse absente' : '', faiblesse: 'un peu longue' })),
        classement_accroche: accroche.map((id) => lettre[id]),
        classement_histoire: ensemble.map((id) => lettre[id]),
      }),
    );
  });
}
const pareil = (accroche, ensemble = accroche, fausses = []) => [0, 1].map(() => ({ accroche, histoire: ensemble, fausses }));
const juge = (accroche, ensemble, fausses = []) => ({ accroche, histoire: ensemble, avis: Object.fromEntries(accroche.map((id) => [id, { vrai: !fausses.includes(id), ecart_source: 'x' }])) });

test('il faut au moins trois histoires complètes, la référence ne compte pas', () => {
  assert.throws(() => verifierHistoires({ histoires: TROIS.slice(0, 2) }), /au moins 3/);
  assert.throws(() => verifierHistoires({ histoires: [...TROIS.slice(0, 2), histoire('ref', { reference: true })] }), /il y en a 2/);
  assert.throws(() => verifierHistoires({ histoires: [...TROIS, histoire('un')] }), /Deux histoires/);
  assert.throws(() => verifierHistoires({ histoires: [...TROIS, histoire('vide', { scenes: [{ texte: ' ' }] })] }), /texte/);
  assert.equal(verifierHistoires({ histoires: TROIS }).length, 3);
});

test('les deux juges lisent dans des ordres opposés', () => {
  const ids = ['a', 'b', 'c', 'd'];
  assert.deepEqual(ordrePourJuge(ids, 2), [...ordrePourJuge(ids, 1)].reverse());
  assert.deepEqual([...ordrePourJuge(ids, 1)].sort(), ids);
});

test('le dossier d\'un juge ne dit ni les noms, ni la référence, ni la clé', () => {
  const f = film([...TROIS, histoire('ancienne', { reference: true })]);
  const { juges } = preparerHistoire(f);
  assert.equal(juges.length, 2);
  for (const d of juges) {
    const texte = readFileSync(path.join(d, 'histoires.md'), 'utf8') + readFileSync(path.join(d, 'consigne.md'), 'utf8');
    assert.doesNotMatch(texte, /Nom un|reference|référence|histoires\.json/);
    assert.match(texte, /source-source\.md/);
    assert.equal(existsSync(path.join(d, 'etat.json')), false);
  }
});

test('une source hors du film est refusée', () => {
  assert.throws(() => preparerHistoire(film(TROIS, ['../ailleurs.md'])), /Source introuvable/);
});

test('la consigne fait juger la compréhension avant d\'ouvrir la source', () => {
  const c = redigerConsigneJuge({ lettres: ['A', 'B', 'C'], sources: [] });
  assert.ok(c.indexOf('Classez les histoires') < c.indexOf('Ouvrez ensuite'));
});

test('une fausse promesse élimine, même première partout et vue par un seul juge', () => {
  const r = depouiller(TROIS, [juge(['un', 'deux', 'trois'], ['un', 'deux', 'trois'], ['un']), juge(['un', 'deux', 'trois'], ['un', 'deux', 'trois'])]);
  assert.deepEqual(r.admises.map((l) => l.id), ['deux', 'trois']);
  assert.equal(r.lignes[0].admise, false);
  assert.equal(r.lignes[0].faux.length, 1);
});

test('le classement propose la plus équilibrée, sans écarter les autres', () => {
  const j = juge(['un', 'deux', 'trois'], ['trois', 'deux', 'un']);
  const r = depouiller(TROIS, [j, j]);
  assert.equal(r.retenue.id, 'deux');
  assert.equal(r.admises.length, 3);
  assert.match(r.lignes[0].remarques.join(), /dernière sur l'histoire entière/);
});

test('une histoire moins bonne que la référence reste admise avec une remarque, et la référence n\'est jamais retenue', () => {
  const j = juge(['deux', 'ref', 'un', 'trois'], ['deux', 'un', 'ref', 'trois']);
  const r = depouiller([...TROIS, histoire('ref', { reference: true })], [j, j]);
  assert.deepEqual(r.admises.map((l) => l.id), ['deux', 'un', 'trois']);
  assert.match(r.lignes[0].remarques.join(), /référence sur l'accroche/);
});

test('un désaccord sur la première place est signalé', () => {
  const r = depouiller(TROIS, [juge(['un', 'deux', 'trois'], ['un', 'deux', 'trois']), juge(['deux', 'un', 'trois'], ['un', 'deux', 'trois'])]);
  assert.deepEqual(r.desaccords, ["l'accroche"]);
});

test('une réponse incomplète ne compte pas', () => {
  const cle = { A: 'un', B: 'deux' };
  const bonne = { histoires: [{ lettre: 'A', vrai: true }, { lettre: 'B', vrai: false, ecart_source: 'x' }], classement_accroche: ['B', 'A'], classement_histoire: ['A', 'B'] };
  assert.deepEqual(lireJuge(bonne, cle).accroche, ['deux', 'un']);
  assert.equal(lireJuge(null, cle), null);
  assert.equal(lireJuge({ ...bonne, classement_accroche: ['A', 'A'] }, cle), null);
  assert.equal(lireJuge({ ...bonne, histoires: [bonne.histoires[0], { lettre: 'B', vrai: false }] }, cle), null);
  assert.equal(lireJuge({ ...bonne, histoires: [bonne.histoires[0], { lettre: 'B', vrai: 'oui' }] }, cle), null);
});

test('la porte 2 attend une histoire admise, puis se rouvre si le brief change', () => {
  const f = film();
  decider(f, 1, 'ok');
  assert.throws(() => decider(f, 2, 'ok'), /pas été jugée/);
  assert.match(manquesPorteAuto(f, 2, { motif: 'un motif assez long pour passer' }).join(), /pas été jugée/);
  preparerHistoire(f);
  assert.throws(() => enregistrerHistoire(f), /relancer ce juge/);
  assert.equal(etatHistoire(f), 'absente'); // un juge muet n'est pas un jugement
  repondre(f, pareil(['un', 'deux', 'trois'], undefined, ['trois']));
  const juge1 = enregistrerHistoire(f);
  assert.equal(juge1.retenue.id, 'un');
  assert.match(juge1.texte, /« Nom deux », vu par un juge/); // les faiblesses de toutes les histoires admises
  assert.doesNotMatch(juge1.texte, /à réécrire/);
  assert.equal(etatHistoire(f), 'conforme');
  assert.equal(JSON.parse(readFileSync(path.join(f, 'histoire.json'), 'utf8')).id, 'un');
  assert.deepEqual(manquesPorteAuto(f, 2, { motif: 'un motif assez long pour passer' }), []);
  choisirHistoire(f, 'deux');
  assert.equal(JSON.parse(readFileSync(path.join(f, 'histoire.json'), 'utf8')).id, 'deux');
  assert.throws(() => choisirHistoire(f, 'trois'), /pas une histoire admise/);
  writeFileSync(path.join(f, 'source.md'), 'Autre vérité.\n');
  assert.equal(etatHistoire(f), 'perimee');
  assert.throws(() => decider(f, 2, 'ok'), /ont changé/);
  assert.throws(() => enregistrerHistoire(f), /ont changé/);
});

test('sans histoire admise la porte 2 reste fermée, deux fois de suite arrête, la personne peut passer outre', () => {
  const f = film();
  decider(f, 1, 'ok');
  for (const arret of [false, true]) {
    preparerHistoire(f);
    repondre(f, pareil(['un', 'deux', 'trois'], undefined, ['un', 'deux', 'trois']));
    const r = enregistrerHistoire(f);
    assert.equal(r.retenue, null);
    assert.equal(r.arret, arret);
  }
  assert.throws(() => decider(f, 2, 'ok'), /Aucune histoire/);
  assert.throws(() => decider(f, 2, 'ok', { malgreHistoire: true }), /motif/);
  decider(f, 2, 'ok', { malgreHistoire: true, motif: 'les juges se trompent' });
  assert.equal(lireJournal(f).pop().malgre_histoire, true);
});

test('le journal ne contient aucun texte des histoires', () => {
  const f = film();
  preparerHistoire(f);
  repondre(f, pareil(['un', 'deux', 'trois']));
  enregistrerHistoire(f);
  assert.doesNotMatch(readFileSync(path.join(f, 'logs/evenements.jsonl'), 'utf8'), /Accroche|Nom un|un peu longue/);
});

test('un texte retenu absent des scènes est signalé, un texte découpé en balises ne l\'est pas', () => {
  const f = film();
  assert.deepEqual(ecartsTextes(f), []);
  writeFileSync(path.join(f, 'histoire.json'), JSON.stringify({ scenes: [{ texte: 'Deux mots\nL\'autre ligne' }, { texte: 'Jamais filmé' }] }));
  mkdirSync(path.join(f, 'compositions'));
  writeFileSync(path.join(f, 'compositions/a.html'), '<style>.x{}</style><p><span>Deux</span>&nbsp;<span>mots</span></p><p>L’autre ligne</p>');
  const e = ecartsTextes(f);
  assert.equal(e.length, 1);
  assert.match(e[0].message, /Jamais filmé/);
  assert.equal(e[0].niveau, 'avertissement');
});
