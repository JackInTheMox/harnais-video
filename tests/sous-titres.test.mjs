import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { comparerSousTitres } from '../checks/sous-titres.mjs';
import { blocsDuFilm, blocsReplique, enBlocs, enLignes, instantsDesMots, jetons, reglagesSousTitres, sceneSousTitres, versSrt } from '../lib/sous-titres.mjs';

const require = createRequire(import.meta.url);
const { creerHarnais } = require('../gabarit/harnais/harnais.js');

const R = { caracteres: 42, lignes: 2 };
// Mots horodatés réguliers : un mot toutes les 0,3 s.
const horodater = (texte) => jetons(texte).map((m, i) => ({ texte: m, debut: i * 0.3, fin: (i + 1) * 0.3 }));
const film = (texte, extra = {}) => {
  const timeline = {
    format: { largeur: 1920, hauteur: 1080, ips: 30 },
    bpm: 120,
    scenes: [{ id: 'a', debut_mesure: 0, fin_mesure: 4 }],
    voix: { repliques: [{ id: 'r', scene: 'a', debut_temps: 1, texte }] },
    sous_titres: { actifs: true },
    ...extra,
  };
  const mots = horodater(texte);
  const manifeste = { r: { duree_s: mots.at(-1).fin, verifiee: true, entendu: texte, mots } };
  return { timeline, manifeste, harnais: creerHarnais({ look: {}, timeline }) };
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
  const { timeline, manifeste, harnais } = film('Il compare chaque mesure à un seuil, et ne vous montre que les écarts.');
  const blocs = blocsDuFilm(timeline, harnais, manifeste);
  assert.equal(blocs.length, 2);
  assert.equal(blocs[0].debut, 0.5); // temps 1 à 120 BPM
  for (const b of blocs) assert.ok(Math.abs(b.debut * 30 - Math.round(b.debut * 30)) < 1e-6);
  assert.ok(blocs[0].fin <= blocs[1].debut);
  assert.ok(blocs.at(-1).fin <= harnais.duree);
});

test('sans la clé sous_titres, aucun bloc', () => {
  const { timeline, manifeste, harnais } = film('Une phrase.');
  delete timeline.sous_titres;
  assert.deepEqual(blocsDuFilm(timeline, harnais, manifeste), []);
});

test('en format vertical, les sous-titres remontent et les lignes raccourcissent', () => {
  const large = reglagesSousTitres({ format: { largeur: 1920, hauteur: 1080, zone: 'standard' } });
  const haut = reglagesSousTitres({ format: { largeur: 1080, hauteur: 1920, zone: 'reels' } });
  assert.ok(haut.bas / 1920 > large.bas / 1080);
  assert.ok(haut.caracteres < large.caracteres);
});

test('des sous-titres conformes ne donnent aucun écart', () => {
  const { timeline, manifeste, harnais } = film('Il compare chaque mesure à un seuil, et ne vous montre que les écarts.');
  const reglages = reglagesSousTitres(timeline);
  assert.deepEqual(comparerSousTitres(blocsDuFilm(timeline, harnais, manifeste), { timeline, manifeste, reglages }), []);
});

test('un sous-titre qui ne suit pas la voix est bloquant', () => {
  const { timeline, manifeste, harnais } = film('Il compare chaque mesure à un seuil.');
  manifeste.r.entendu = 'Il compare chaque mesure';
  const e = comparerSousTitres(blocsDuFilm(timeline, harnais, manifeste), { timeline, manifeste, reglages: reglagesSousTitres(timeline) });
  assert.equal(e.length, 1);
  assert.equal(e[0].niveau, 'bloquant');
  assert.match(e[0].message, /affiché mais pas dit : .*seuil/);
});

test('le lexique ne fausse pas la comparaison', () => {
  const { timeline, manifeste, harnais } = film('Le brief est prêt.');
  timeline.voix.lexique = { brief: 'brif' };
  manifeste.r.entendu = 'Le brif est prêt';
  assert.deepEqual(comparerSousTitres(blocsDuFilm(timeline, harnais, manifeste), { timeline, manifeste, reglages: reglagesSousTitres(timeline) }), []);
});

test('un bloc trop rapide à lire ou coupé par la fin du film est signalé', () => {
  const blocs = [
    { replique: 'r', texte: 'Un texte beaucoup trop long pour une seconde', lignes: ['Un texte beaucoup trop', 'long pour une seconde'], debut: 0, fin: 1, finMots: 1 },
    { replique: 'r', texte: 'coupé net', lignes: ['coupé net'], debut: 1, fin: 2, finMots: 2.6 },
  ];
  const timeline = { voix: { repliques: [] } };
  const e = comparerSousTitres(blocs, { timeline, manifeste: {}, reglages: R });
  assert.match(e[0].message, /caractères par seconde/);
  assert.match(e[1].message, /avant la fin de ses mots/);
});

test('le fichier .srt est numéroté et horodaté', () => {
  const srt = versSrt([{ lignes: ['Bonjour,', 'tout le monde !'], debut: 1.5, fin: 3.25 }, { lignes: ['Fin.'], debut: 3661.004, fin: 3662 }]);
  assert.equal(srt, '1\n00:00:01,500 --> 00:00:03,250\nBonjour,\ntout le monde !\n\n2\n01:01:01,004 --> 01:01:02,000\nFin.\n');
});

test('la scène générée échappe le texte et ne contient aucune horloge', () => {
  const html = sceneSousTitres([{ lignes: ['A < B & "C"'], debut: 1, fin: 2 }], { bas: 76, taille: 46 }, { largeur: 1920, hauteur: 1080 });
  assert.match(html, /A &lt; B &amp; &quot;C&quot;/);
  assert.match(html, /tl\.set\("#sous-titre-1", \{ visibility: "visible" \}, 1\)/);
  assert.doesNotMatch(html, /setTimeout|Date\.now|Math\.random/);
});

// Polices : couverture des caractères.
import { comparerPolices, texteAffiche } from '../checks/polices.mjs';
import { caracteresAbsents, caracteresDeLaPolice } from '../lib/police.mjs';
import { fileURLToPath } from 'node:url';

const OUTFIT = fileURLToPath(new URL('../gabarit/assets/fonts/Outfit-latin.woff2', import.meta.url));

test('la police du gabarit contient les caractères du français', () => {
  const points = caracteresDeLaPolice(OUTFIT);
  assert.ok(points && points.size > 200);
  assert.deepEqual(caracteresAbsents('àâçéèêëîïôùûüœæ ÀÂÉÈÊÇÔŒ « » ’ … – — € ° ?!:;', points), []);
  assert.deepEqual(caracteresAbsents('Ж et 中', points), ['Ж', '中']);
});

test('un fichier qui n\'est pas une police rend null', () => {
  assert.equal(caracteresDeLaPolice(fileURLToPath(import.meta.url)), null);
});

test('le texte affiché d\'une scène exclut styles, scripts et balises, et décode les entités', () => {
  const html = '<template><style>#a{color:red}</style><h1 id="a">Déjà&nbsp;prêt&nbsp;?</h1><!-- note --><script>const x = "Ж";</script></template>';
  assert.equal(texteAffiche(html), 'Déjà prêt ?');
});

test('un caractère absent de la police est un écart bloquant, avec le fichier', () => {
  const e = comparerPolices([{ fichier: 'compositions/a.html', texte: 'Déjà' }], [{ famille: 'Test', points: new Set([...'Dj'].map((c) => c.codePointAt(0))) }]);
  assert.equal(e.length, 1);
  assert.equal(e[0].niveau, 'bloquant');
  assert.match(e[0].message, /« é », « à »/);
  assert.equal(e[0].fichier, 'compositions/a.html');
});
