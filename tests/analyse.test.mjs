import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import {
  analyserLook, analyserScene, comparerCoupes, comparerFiges, comparerFormat, comparerSilences, comparerVolume,
  depuisHyperframes, imagesDeCoupe, intervallesDeclares, lireSegments, plusLongueNonCouverte,
} from '../checks/analyse.mjs';

const require = createRequire(import.meta.url);
const { creerHarnais } = require('../gabarit/harnais/harnais.js');

const film = (bpm = 120, ips = 30) =>
  creerHarnais({
    look: {},
    timeline: {
      format: { largeur: 1920, hauteur: 1080, ips },
      bpm,
      scenes: [
        { id: 'a', debut_mesure: 0, fin_mesure: 2 },
        { id: 'b', debut_mesure: 2, fin_mesure: 4 },
      ],
    },
  });

test('la grille se calcule depuis le numéro du temps, sans dérive', () => {
  const h = film(128, 30);
  // À 128 BPM et 30 images/s, additionner 32 fois un temps arrondi (14 images) donne 448 : la grille donne 450.
  assert.equal(h.image(32), 450);
  assert.equal(h.image(1) * 32, 448);
});

test('la grille locale d\'une scène repart à zéro', () => {
  const h = film();
  const b = h.scene('b');
  assert.equal(b.debutImage, 120);
  assert.equal(b.debut, 4);
  assert.equal(b.t(0), 0);
  assert.equal(b.t(2), 1);
  assert.equal(b.d(1, 7), 0.5);
  assert.equal(h.totalImages, 240);
  assert.throws(() => h.scene('inconnue'));
});

test('le ressort part de 0, arrive à 1 et dépasse légèrement', () => {
  const r = film().ressort(0.7);
  assert.equal(r(0), 0);
  assert.equal(r(1), 1);
  assert.ok(Math.max(...Array.from({ length: 99 }, (_, i) => r((i + 1) / 100))) > 1);
});

test('le hasard à graine est reproductible', () => {
  const h = film();
  const a = h.hasard(7);
  const b = h.hasard(7);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('une scène propre ne lève aucun écart', () => {
  const code = `
    #root { background: var(--fond); font-family: var(--police-titre); }
    #a-titre { color: var(--encre); }
    tl.fromTo("#a-titre", { x: -80 }, { x: 0, ease: c.entree, duration: s.d(2) }, s.t(0));`;
  assert.deepEqual(analyserScene(code, 'x.html'), []);
});

test('les fautes de scène sont attrapées avec leur ligne', () => {
  const code = [
    '#a { color: #ff0000; }',
    '#b { background: rgba(0,0,0,0.5); }',
    '#c { font-family: Arial; }',
    'setTimeout(() => {}, 10);',
    'fetch("/x");',
    'tl.from("#a", { opacity: 0 });',
    'tl.to("#a", { duration: 0.5 });',
    '// setTimeout( dans un commentaire',
  ].join('\n');
  const e = analyserScene(code, 'x.html');
  assert.deepEqual(e.map((x) => [x.ligne, x.controle, x.niveau]), [
    [1, 'Look', 'bloquant'],
    [2, 'Look', 'bloquant'],
    [3, 'Look', 'bloquant'],
    [4, 'Déterminisme', 'bloquant'],
    [5, 'Déterminisme', 'bloquant'],
    [6, 'Déterminisme', 'bloquant'],
    [7, 'Grille de temps', 'avertissement'],
  ]);
});

test('un sélecteur d\'identifiant n\'est pas pris pour une couleur', () => {
  assert.deepEqual(analyserScene('#fade { opacity: 1; }\ntl.to("#abc", {});', 'x.html'), []);
});

test('polices interdites hors charte, admises avec charte', () => {
  const polices = { titre: { famille: 'Inter' } };
  assert.equal(analyserLook({ polices }).length, 1);
  assert.equal(analyserLook({ polices, charte: { source: 'https://exemple.fr' } }).length, 0);
  assert.equal(analyserLook({ polices: { titre: { famille: 'Outfit' } } }).length, 0);
});

test('coupes attendues : le début de chaque scène sauf la première', () => {
  assert.deepEqual(imagesDeCoupe(film()), [120]);
});

test('une coupe à une image près passe, au-delà elle bloque avec l\'écart en images et en millisecondes', () => {
  const h = film();
  assert.deepEqual(comparerCoupes([120, 121, 119], h), []);
  const [e] = comparerCoupes([123], h);
  assert.equal(e.niveau, 'bloquant');
  assert.match(e.message, /3 images de retard/);
  assert.match(e.message, /100 ms/);
  assert.match(comparerCoupes([116], h)[0].message, /4 images d'avance/);
});

test('tenues déclarées en temps de scène, converties en secondes absolues', () => {
  const h = film();
  assert.deepEqual(intervallesDeclares(h, [{ scene: 'b', debut_temps: 2, fin_temps: 6 }]), [[5, 7]]);
  assert.deepEqual(intervallesDeclares(h, [{ debut_temps: 2, fin_temps: 4 }]), [[1, 2]]);
});

test('portion non couverte la plus longue', () => {
  assert.equal(plusLongueNonCouverte(0, 10, []), 10);
  assert.equal(plusLongueNonCouverte(0, 10, [[2, 8]]), 2);
  assert.equal(plusLongueNonCouverte(0, 10, [[0, 4], [3, 10]]), 0);
  assert.equal(plusLongueNonCouverte(1, 5, [[0, 2], [4.5, 9]]), 2.5);
});

test('image figée : tolérée dans une tenue, bloquante hors tenue', () => {
  assert.deepEqual(comparerFiges([[1.4, 4.3]], [[2, 4]], 5), []);
  assert.equal(comparerFiges([[1.4, 4.3]], [], 5).length, 1);
  assert.match(comparerFiges([[0.5, 3.6]], [], 8)[0].message, /3,10 s hors tenue/);
});

test('volume : écart au seuil en unités réelles, correction mécanique', () => {
  assert.deepEqual(comparerVolume({ lufs: -14.8, picVrai: -3 }), []);
  const [fort] = comparerVolume({ lufs: -11.9, picVrai: -3 });
  assert.match(fort.message, /2,1 LU trop fort \(−11,9 au lieu de −14 LUFS/);
  assert.equal(fort.correction, 'script');
  assert.match(comparerVolume({ lufs: -17.4, picVrai: -3 })[0].message, /1,4 LU trop faible/);
  assert.match(comparerVolume({ lufs: -15, picVrai: 0.2 })[0].message, /1,2 dB au-dessus/);
  assert.match(comparerVolume({ lufs: -Infinity, picVrai: -Infinity })[0].message, /muette/);
});

test('silences : avertissement hors silence déclaré', () => {
  assert.equal(comparerSilences([[7.3, 8]], [], 8).length, 1);
  assert.equal(comparerSilences([[7.3, 8]], [[7, 8]], 8).length, 0);
  assert.equal(comparerSilences([[7.3, 8]], [], 8)[0].niveau, 'avertissement');
});

test('format : dimensions, nombre d\'images, cadence', () => {
  const h = film();
  assert.deepEqual(comparerFormat({ video: { largeur: 1920, hauteur: 1080, images: 240, ips: 30 } }, h), []);
  assert.match(comparerFormat({ video: { largeur: 1920, hauteur: 1080, images: 238, ips: 30 } }, h)[0].message, /2 images manquantes/);
  assert.equal(comparerFormat({ video: { largeur: 1280, hauteur: 720, images: 240, ips: 25 } }, h).length, 2);
});

test('lecture des segments de ffmpeg', () => {
  const sortie = '[freezedetect] lavfi.freezedetect.freeze_start: 1.433333\n[x] lavfi.freezedetect.freeze_end: 4.333333\n[x] lavfi.freezedetect.freeze_start: 6';
  assert.deepEqual(lireSegments(sortie, 'freeze_start', 'freeze_end'), [[1.433333, 4.333333], [6, Infinity]]);
  assert.deepEqual(lireSegments('silence_start: 7.35\nsilence_end: 8 | silence_duration: 0.65', 'silence_start', 'silence_end'), [[7.35, 8]]);
});

test('constats HyperFrames : erreurs bloquantes, contraste et texte hors cadre toujours bloquants, infos ignorées', () => {
  const e = depuisHyperframes(
    [
      { severity: 'error', code: 'non_deterministic_code', message: 'x' },
      { severity: 'warning', code: 'contrast_aa_failure', message: 'y', selector: '#a', time: 5.3 },
      { severity: 'warning', code: 'line_unread', message: 'z' },
      { severity: 'info', code: 'transient', message: 'w' },
    ],
    'Test',
  );
  assert.deepEqual(e.map((x) => x.niveau), ['bloquant', 'bloquant', 'avertissement']);
  assert.match(e[1].message, /#a à 5,30 s/);
});
