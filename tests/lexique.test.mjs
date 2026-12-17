import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appliquerLexique, comparerAuScript } from '../checks/analyse-voix.mjs';

const LEXIQUE = { SAV: 'Èss A Vé', 'TVA-UE': 'T.V.A. U.E.', backend: 'bac-ennde', IA: 'I.A.' };
const juste = (texte, entendu) => {
  const c = comparerAuScript(appliquerLexique(texte, LEXIQUE), entendu, LEXIQUE);
  return c.manquants.length + c.ajoutes.length === 0;
};

test('un sigle bien dit est accepté, quelle que soit sa graphie à la transcription', () => {
  const texte = 'Le SAV vérifie la TVA-UE.';
  for (const e of ['Le SAV vérifie la TVA-UE.', 'Le S.A.V. vérifie la TVA UE.', 'le S A V vérifie la T.V.A. U.E.']) assert.ok(juste(texte, e), e);
  assert.ok(juste('Le backend répond.', 'Le back-end répond.'));
});

test('un sigle mal dit ou absent reste un écart', () => {
  assert.ok(!juste('Le SAV vérifie.', 'Le savon vérifie.'));
  assert.ok(!juste('Le SAV vérifie.', 'Le vérifie.'));
});

test('« il y a » n\'est pas pris pour un sigle', () => {
  assert.ok(juste('Il y a une IA.', 'Il y a une IA.'));
});
