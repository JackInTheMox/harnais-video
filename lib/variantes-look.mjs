#!/usr/bin/env node
// Porte 2 — variantes de look : rend une image de style par variante, à partir du même film,
// pour que la personne choisisse au lieu de dépendre du premier tirage.
// Les variantes sont des fichiers looks/<nom>.json, au même format que look.json.
// Usage : node lib/variantes-look.mjs <film> [--temps <n>]      (temps du film où prendre l'image)
//         node lib/variantes-look.mjs <film> --choisir <nom>     (la variante retenue devient look.json)
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chargerFilm } from './grille.mjs';
import { hyperframes, lireJson } from './hyperframes.mjs';
import { journaliser, trouverFilm } from './journal.mjs';
import { preparer } from './preparer.mjs';
import { sonAJour } from './rendre.mjs';

const args = process.argv.slice(2);
const option = (cle) => {
  const i = args.indexOf(cle);
  return i >= 0 ? args[i + 1] : null;
};
const film = trouverFilm(args.find((a, i) => !a.startsWith('--') && !['--temps', '--choisir'].includes(args[i - 1])) ?? '.');
if (!film) {
  console.error('Aucun film trouvé ici.');
  process.exit(1);
}
const dossier = path.join(film, 'looks');
const variantes = existsSync(dossier) ? readdirSync(dossier).filter((n) => n.endsWith('.json')).map((n) => n.slice(0, -5)).sort() : [];
const lookJson = path.join(film, 'look.json');

const choix = option('--choisir');
if (choix) {
  if (!variantes.includes(choix)) {
    console.error(`Variante inconnue « ${choix} ». Variantes : ${variantes.join(', ') || 'aucune'}.`);
    process.exit(1);
  }
  copyFileSync(path.join(dossier, `${choix}.json`), lookJson);
  preparer(film);
  journaliser(film, 'look_choisi', { variante: choix, parmi: variantes.length });
  console.log(`La variante « ${choix} » est maintenant look.json.`);
  process.exit(0);
}

if (variantes.length === 0) {
  console.error(`Aucune variante : écrire trois fichiers looks/<nom>.json (même format que look.json).`);
  process.exit(1);
}

const { harnais } = chargerFilm(film);
const temps = option('--temps');
const instant = (temps !== null ? harnais.seconde(Number(temps)) : harnais.duree * 0.3).toFixed(3);
const origine = readFileSync(lookJson);
const images = [];
try {
  await sonAJour(film);
  for (const v of variantes) {
    copyFileSync(path.join(dossier, `${v}.json`), lookJson);
    preparer(film);
    const r = lireJson(hyperframes(['snapshot', '.', '--at', instant, '--json'], { cwd: film }).stdout);
    const image = path.join(dossier, `${v}.png`);
    copyFileSync(r.frames[0].path, image);
    images.push(image);
    console.log(`Variante ${v} : ${image}`);
  }
} finally {
  writeFileSync(lookJson, origine); // look.json ne change qu'au choix de la personne
  preparer(film);
}

if (images.length > 1) {
  const planche = path.join(dossier, 'variantes.png');
  const entrees = images.flatMap((i) => ['-i', i]);
  const r = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-v', 'error', '-y', ...entrees, '-filter_complex', `${images.map((_, i) => `[${i}]scale=960:-1[v${i}]`).join(';')};${images.map((_, i) => `[v${i}]`).join('')}hstack=inputs=${images.length}`, '-frames:v', '1', planche],
    { encoding: 'utf8' },
  );
  if (r.status === 0) console.log(`Planche de comparaison : ${planche}`);
}
