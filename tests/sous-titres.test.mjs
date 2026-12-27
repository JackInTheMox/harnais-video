import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comparerSousTitres } from '../checks/sous-titres.mjs';
import { blocsDuFilm, blocsReplique, enBlocs, enLignes, instantsDesMots, jetons, reglagesSousTitres, versSrt } from '../lib/sous-titres.mjs';

const R = { caracteres: 42, lignes: 2 };
// Mots horodatés réguliers : un mot toutes les 0,3 s.
const horodater = (texte) => jetons(texte).map((m, i) => ({ texte: m, debut: i * 0.3, fin: (i + 1) * 0.3 }));
const film = (texte, extra = {}) => {
  const fiche = {
    format: { largeur: 1920, hauteur: 1080, ips: 30 },
    voix: { repliques: [{ id: 'r', debut_s: 0.5, texte }] },
    sous_titres: { actifs: true },
    ...extra,
  };
  const mots = horodater(texte);
  const manifeste = { r: { duree_s: mots.at(-1).fin, verifiee: true, entendu: texte, mots } };
  return { fiche, manifeste };
};

test('la ponctuation isolée reste collée au mot précédent', () => {
  assert.deepEqual(jetons('La regarder ? Oui : toujours.'), ['La', 'regarder ?', 'Oui :', 'toujours.']);
});

test('une phrase courte tient sur une ligne, une longue sur deux lignes équilibrées', () => {
  assert.deepEqual(enLignes(jetons('quand il est prêt.'), 42), ['quand il est prêt.']);
  const lignes = enLignes(jetons('Le harnais transforme chaque film en images fixes et en mesures'), 42);
  assert.equal(lignes.length, 2);
  assert.ok(lignes.every((l) => l.length <= 42));
});

test('une ligne ne se termine pas sur un petit mot quand une autre coupe existe', () => {
  const lignes = enLignes(jetons('Vous ne regardez vraiment le film qu\'une seule fois'), 30);
  assert.ok(!/ (le|qu'une)$/.test(lignes[0]), lignes[0]);
});

test('les blocs respectent le nombre de lignes et coupent après la virgule', () => {
  const blocs = enBlocs(jetons('Il compare chaque mesure à un seuil, et ne vous montre que les écarts.'), R);
  assert.deepEqual(blocs.map((b) => b.join(' ')), ['Il compare chaque mesure à un seuil,', 'et ne vous montre que les écarts.']);
  for (const b of blocs) assert.ok(enLignes(b, R.caracteres).length <= 2);
});

test('aucun mot du script n\'est perdu au découpage', () => {
  const texte = 'Une phrase assez longue pour être découpée en plusieurs blocs, avec une virgule, puis une fin : voilà.';
  const blocs = blocsReplique(texte, horodater(texte), 6, R);
  assert.equal(blocs.map((b) => b.texte).join(' '), jetons(texte).join(' '));
});

test('les instants viennent de la transcription quand elle a le même nombre de mots', () => {
  const texte = 'Un deux trois ?';
  const mots = [{ texte: 'Un', debut: 0.1, fin: 0.4 }, { texte: 'deux', debut: 0.4, fin: 0.9 }, { texte: 'trois', debut: 0.9, fin: 1.5 }, { texte: '?', debut: 1.5, fin: 1.6 }];
  assert.deepEqual(instantsDesMots(jetons(texte), mots, 1.7), [{ debut: 0.1, fin: 0.4 }, { debut: 0.4, fin: 0.9 }, { debut: 0.9, fin: 1.6 }]);
});

test('sans correspondance mot à mot, les mots sont répartis sur la durée parlée', () => {
  const instants = instantsDesMots(['Aujourd\'hui', 'oui'], [{ texte: 'Aujourd', debut: 0.2, fin: 0.5 }, { texte: 'hui', debut: 0.5, fin: 0.8 }, { texte: 'oui', debut: 0.8, fin: 1.2 }], 1.3);
  assert.equal(instants.length, 2);
  assert.equal(instants[0].debut, 0.2);
  assert.ok(Math.abs(instants[1].fin - 1.2) < 1e-9);
  assert.ok(instants[0].fin > instants[0].debut && instants[1].debut === instants[0].fin);
});

test('les blocs du film sont en secondes du film, sur des images entières, sans chevauchement', () => {
  const { fiche, manifeste } = film('Il compare chaque mesure à un seuil, et ne vous montre que les écarts.');
  const blocs = blocsDuFilm(fiche, manifeste, 8);
  assert.equal(blocs.length, 2);
  assert.equal(blocs[0].debut, 0.5);
  for (const b of blocs) assert.ok(Math.abs(b.debut * 30 - Math.round(b.debut * 30)) < 1e-6);
  assert.ok(blocs[0].fin <= blocs[1].debut);
  assert.ok(blocs.at(-1).fin <= 8);
});

test('sans la clé sous_titres, aucun bloc', () => {
  const { fiche, manifeste } = film('Une phrase.');
  delete fiche.sous_titres;
  assert.deepEqual(blocsDuFilm(fiche, manifeste, 8), []);
});

test('en format vertical, les sous-titres remontent et les lignes raccourcissent', () => {
  const large = reglagesSousTitres({ format: { largeur: 1920, hauteur: 1080, zone: 'standard' } });
  const haut = reglagesSousTitres({ format: { largeur: 1080, hauteur: 1920, zone: 'reels' } });
  assert.ok(haut.bas / 1920 > large.bas / 1080);
  assert.ok(haut.caracteres < large.caracteres);
});

test('des sous-titres conformes ne donnent aucun écart', () => {
  const { fiche, manifeste } = film('Il compare chaque mesure à un seuil, et ne vous montre que les écarts.');
  const reglages = reglagesSousTitres(fiche);
  assert.deepEqual(comparerSousTitres(blocsDuFilm(fiche, manifeste, 8), { fiche, manifeste, reglages }), []);
});

test('un sous-titre qui ne suit pas la voix est bloquant', () => {
  const { fiche, manifeste } = film('Il compare chaque mesure à un seuil.');
  manifeste.r.entendu = 'Il compare chaque mesure';
  const e = comparerSousTitres(blocsDuFilm(fiche, manifeste, 8), { fiche, manifeste, reglages: reglagesSousTitres(fiche) });
  assert.equal(e.length, 1);
  assert.equal(e[0].niveau, 'bloquant');
  assert.match(e[0].message, /affiché mais pas dit : .*seuil/);
});

test('le lexique ne fausse pas la comparaison', () => {
  const { fiche, manifeste } = film('Le brief est prêt.');
  fiche.voix.lexique = { brief: 'brif' };
  manifeste.r.entendu = 'Le brif est prêt';
  assert.deepEqual(comparerSousTitres(blocsDuFilm(fiche, manifeste, 8), { fiche, manifeste, reglages: reglagesSousTitres(fiche) }), []);
});

test('un bloc trop rapide à lire ou coupé par la fin du film est signalé', () => {
  const blocs = [
    { replique: 'r', texte: 'Un texte beaucoup trop long pour une seconde', lignes: ['Un texte beaucoup trop', 'long pour une seconde'], debut: 0, fin: 1, finMots: 1 },
    { replique: 'r', texte: 'coupé net', lignes: ['coupé net'], debut: 1, fin: 2, finMots: 2.6 },
  ];
  const fiche = { voix: { repliques: [] } };
  const e = comparerSousTitres(blocs, { fiche, manifeste: {}, reglages: R });
  assert.match(e[0].message, /caractères par seconde/);
  assert.match(e[1].message, /avant la fin de ses mots/);
});

test('le fichier .srt est numéroté et horodaté', () => {
  const srt = versSrt([{ lignes: ['Bonjour,', 'tout le monde !'], debut: 1.5, fin: 3.25 }, { lignes: ['Fin.'], debut: 3661.004, fin: 3662 }]);
  assert.equal(srt, '1\n00:00:01,500 --> 00:00:03,250\nBonjour,\ntout le monde !\n\n2\n01:01:01,004 --> 01:01:02,000\nFin.\n');
});
