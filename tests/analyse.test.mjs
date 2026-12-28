import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  comparerCharte, comparerFiges, comparerFormat, comparerNoirs, comparerPolices, comparerSilences, comparerVolume,
  couleursHorsCharte, lireHex, lireSegments, passagesVoulus, plusLongueNonCouverte, policesCitees,
} from '../checks/analyse.mjs';

const FILM = { format: { largeur: 1920, hauteur: 1080, ips: 30 }, duree_s: 20 };
const flux = (extra = {}, duree = 20) => ({ duree, video: { largeur: 1920, hauteur: 1080, ips: 30, ...extra } });

test('format et durée : dimensions, cadence et bornes bloquent, un écart à la durée demandée se signale', () => {
  assert.deepEqual(comparerFormat(flux(), FILM), []);
  assert.equal(comparerFormat(flux({ largeur: 1280, ips: 25 }), FILM).length, 2);
  assert.equal(comparerFormat({ duree: 20, video: null }, FILM)[0].niveau, 'bloquant');
  assert.equal(comparerFormat(flux({}, 24.6), FILM).length, 0);
  assert.equal(comparerFormat(flux({}, 40), FILM)[0].niveau, 'avertissement');
  assert.deepEqual(comparerFormat(flux({}, 320), { ...FILM, duree_s: 320 }), []);
  assert.equal(comparerFormat(flux({}, 400), FILM)[0].niveau, 'bloquant');
});

test('portion non couverte la plus longue', () => {
  assert.equal(plusLongueNonCouverte(0, 10, []), 10);
  assert.equal(plusLongueNonCouverte(0, 10, [[2, 8]]), 2);
  assert.equal(plusLongueNonCouverte(0, 10, [[0, 4], [3, 10]]), 0);
  assert.equal(plusLongueNonCouverte(1, 5, [[0, 2], [4.5, 9]]), 2.5);
});

test('un passage voulu ne compte que s\'il a une raison', () => {
  assert.deepEqual(passagesVoulus([{ debut_s: 1, fin_s: 2, motif: 'respiration' }, { debut_s: 3, fin_s: 4 }]), [[1, 2]]);
});

test('image noire : bloquante, sauf passage voulu', () => {
  assert.equal(comparerNoirs([[2, 3]], 20)[0].niveau, 'bloquant');
  assert.deepEqual(comparerNoirs([[2, 3]], 20, [[2, 3]]), []);
});

test('image figée : libre si courte, conseil si longue, bloquante si le rendu semble cassé', () => {
  assert.deepEqual(comparerFiges([[19.3, 20.97]], 24), []); // tenue d'un film préféré à l'aveugle
  assert.equal(comparerFiges([[4, 7]], 24)[0].niveau, 'avertissement');
  assert.equal(comparerFiges([[4, Infinity]], 24)[0].niveau, 'bloquant');
  assert.deepEqual(comparerFiges([[4, 12]], 24, [[4, 12]]), []);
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

test('silence : jamais bloquant, signalé seulement quand il est long', () => {
  assert.deepEqual(comparerSilences([[7, 8]], 20), []);
  assert.equal(comparerSilences([[7, 10]], 20)[0].niveau, 'avertissement');
  assert.deepEqual(comparerSilences([[7, 10]], 20, [[7, 10]]), []);
});

test('lecture des segments de ffmpeg', () => {
  const sortie = '[freezedetect] lavfi.freezedetect.freeze_start: 1.433333\n[x] lavfi.freezedetect.freeze_end: 4.333333\n[x] lavfi.freezedetect.freeze_start: 6';
  assert.deepEqual(lireSegments(sortie, 'freeze_start', 'freeze_end'), [[1.433333, 4.333333], [6, Infinity]]);
  assert.deepEqual(lireSegments('silence_start: 7.35\nsilence_end: 8 | silence_duration: 0.65', 'silence_start', 'silence_end'), [[7.35, 8]]);
});

// ---------- Charte ----------

const CHARTE = ['#F8FCFB', '#1A2E2A', '#14B8A6', '#E91E8C'];
const image = (...couleurs) => Buffer.from(couleurs.flatMap(([hex, n]) => Array(n).fill(lireHex(hex)).flat()));

test('la charte admet ses couleurs, leurs nuances et les gris', () => {
  assert.equal(couleursHorsCharte(image(['#F8FCFB', 50], ['#14B8A6', 20], ['#E91E8C', 10], ['#8fdcd3', 10], ['#808080', 10]), CHARTE).part, 0);
});

test('une teinte étrangère à la charte est mesurée et nommée', () => {
  const r = couleursHorsCharte(image(['#F8FCFB', 990], ['#3b5bdb', 10]), CHARTE);
  assert.ok(Math.abs(r.part - 0.01) < 1e-9);
  const [e] = comparerCharte(r);
  assert.equal(e.niveau, 'bloquant');
  assert.match(e.message, /1,00 % .*#3c5cdc/);
  assert.equal(couleursHorsCharte(image(['#3b5bdb', 10]), [...CHARTE, '#3b5bdb']).part, 0);
});

test('une trace de couleur due à l\'encodage ne bloque pas', () => {
  assert.deepEqual(comparerCharte({ part: 0.0004, exemples: ['#fcc4fc'] }), []);
  assert.equal(comparerCharte({ part: 0.002, exemples: ['#fcc4fc'] })[0].niveau, 'avertissement');
});

test('les polices sont lues dans le CSS, le canevas, Swift et les noms de fichier', () => {
  const code = `
    h1 { font-family: "DM Sans", sans-serif; }
    p { font-family: var(--police); }
    ctx.font = "700 40px Lobster";
    let f = CTFontCreateWithName("DMMono-Regular" as CFString, 40, nil)
    src: url("polices/InstrumentSerif-400.woff2")`;
  const citees = policesCitees(code);
  assert.deepEqual(citees.sort(), ['DM Sans', 'DMMono-Regular', 'InstrumentSerif-400', 'Lobster']);
  const e = comparerPolices(citees, ['Instrument Serif', 'DM Sans', 'DM Mono']);
  assert.equal(e.length, 1);
  assert.match(e[0].message, /: Lobster\./);
});
