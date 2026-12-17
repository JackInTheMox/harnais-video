import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { RACINE } from '../lib/chemins.mjs';
import { chargerFilm } from '../lib/grille.mjs';
import { appliquerHabillage, habillageEntreprise, lireHabillage } from '../lib/habillage.mjs';

const MODELE = path.join(RACINE, 'habillages', 'modele');
const temporaire = (nom) => mkdtempSync(path.join(os.tmpdir(), `harnais-${nom}-`));
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));
const ecrire = (f, v) => writeFileSync(f, JSON.stringify(v));

function copieDuModele(modifier = () => {}) {
  const d = temporaire('habillage');
  cpSync(MODELE, d, { recursive: true });
  modifier(d);
  return d;
}
function film(voix) {
  const f = temporaire('film');
  cpSync(path.join(RACINE, 'gabarit', 'look.json'), path.join(f, 'look.json'));
  ecrire(path.join(f, 'timeline.json'), {
    format: { largeur: 1920, hauteur: 1080, ips: 30 }, bpm: 120, scenes: [{ id: 'a', debut_mesure: 0, fin_mesure: 2 }], ...(voix ? { voix } : {}),
  });
  return f;
}

test('le modèle fourni est complet', () => {
  assert.equal(lireHabillage(MODELE).nom, 'modele');
});

test('un habillage incomplet est refusé, avec tout ce qui manque', () => {
  const d = copieDuModele((d) => {
    ecrire(path.join(d, 'habillage.json'), { nom: 'Ma Marque' });
    const look = json(path.join(d, 'look.json'));
    delete look.couleurs.accent;
    look.polices.titre.fichier = 'assets/fonts/absente.woff2';
    ecrire(path.join(d, 'look.json'), look);
  });
  assert.throws(() => lireHabillage(d), (e) => ['nom', 'version', 'accent', 'absente.woff2'].every((m) => e.message.includes(m)));
});

test('la marque est copiée dans le film, et les tailles absentes gardent celles du gabarit', () => {
  const f = film();
  const d = copieDuModele((d) => {
    mkdirSync(path.join(d, 'assets', 'logo'), { recursive: true });
    writeFileSync(path.join(d, 'assets', 'logo', 'logo.svg'), '<svg/>');
  });
  appliquerHabillage(f, d);
  const look = json(path.join(f, 'look.json'));
  assert.equal(look.couleurs.fond, '#fff4e0');
  assert.equal(look.tailles.titre, 132);
  assert.equal(look.charte.source, 'habillage modele 1.0.0');
  for (const nom of ['assets/logo/logo.svg', 'lexique.json', 'consignes.md']) assert.ok(existsSync(path.join(f, nom)), nom);
});

test('changer l\'habillage ensuite ne change pas le film', () => {
  const f = film();
  const d = copieDuModele();
  appliquerHabillage(f, d);
  const look = json(path.join(d, 'look.json'));
  look.couleurs.fond = '#000000';
  ecrire(path.join(d, 'look.json'), look);
  assert.equal(chargerFilm(f).look.couleurs.fond, '#fff4e0');
});

test('le lexique de la marque sert au film, et celui du film l\'emporte', () => {
  const f = film({ repliques: [], lexique: { brief: 'brif' } });
  appliquerHabillage(f, copieDuModele((d) => ecrire(path.join(d, 'lexique.json'), { SAV: 'èss a vé', brief: 'brièf' })));
  assert.deepEqual(chargerFilm(f).timeline.voix.lexique, { SAV: 'èss a vé', brief: 'brif' });
});

test('sans voix, le lexique n\'ajoute rien à la timeline', () => {
  const f = film();
  appliquerHabillage(f, copieDuModele());
  assert.equal(chargerFilm(f).timeline.voix, undefined);
});

test('une déclinaison d\'entreprise livre sa marque par entreprise.json', () => {
  const racine = temporaire('racine');
  assert.equal(habillageEntreprise(racine), null);
  ecrire(path.join(racine, 'entreprise.json'), { habillage: 'habillages/maison' });
  assert.throws(() => habillageEntreprise(racine), /dossier du dépôt/);
  cpSync(MODELE, path.join(racine, 'habillages', 'maison'), { recursive: true });
  assert.equal(lireHabillage(habillageEntreprise(racine)).nom, 'modele');
});
