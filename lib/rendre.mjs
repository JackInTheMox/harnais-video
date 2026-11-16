#!/usr/bin/env node
// Rend un film : préparation, pré-rendu de la bande-son si elle a changé, puis rendu HyperFrames.
// Le rendu logiciel (--no-browser-gpu) est imposé : même résultat d'un rendu à l'autre et d'une machine à l'autre.
// Usage : node lib/rendre.mjs <dossier-du-film> [--brouillon]
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { hyperframes } from './hyperframes.mjs';
import { journaliser } from './journal.mjs';
import { preparer } from './preparer.mjs';
import { preRendreSon } from './pre-rendu-son.mjs';

const date = (f) => (existsSync(f) ? statSync(f).mtimeMs : 0);

/** Pré-rend la bande-son si elle est absente ou plus ancienne que ses sources. */
export async function sonAJour(film) {
  const source = path.join(film, 'audio', 'bande.js');
  if (!existsSync(source)) return { bande: false, recalculee: false };
  const wav = path.join(film, 'assets', 'bande.wav');
  if (date(wav) > Math.max(date(source), date(path.join(film, 'timeline.json')))) return { bande: true, recalculee: false };
  await preRendreSon(film);
  return { bande: true, recalculee: true };
}

export async function rendre(film, { brouillon = false } = {}) {
  const prepa = preparer(film);
  const son = await sonAJour(film);
  mkdirSync(path.join(film, 'renders'), { recursive: true });
  const sortie = path.join(film, 'renders', brouillon ? 'brouillon.mp4' : 'final.mp4');
  const args = ['render', '.', '-o', sortie, '--no-browser-gpu'];
  if (brouillon) args.push('-q', 'draft');
  const debut = Date.now();
  const r = hyperframes(args, { cwd: film });
  const secondes = Number(((Date.now() - debut) / 1000).toFixed(1));
  journaliser(film, 'rendu', { ok: r.code === 0, brouillon, duree_film_s: prepa.duree, images: prepa.images, scenes: prepa.scenes, secondes });
  return {
    ok: r.code === 0,
    sortie,
    secondes,
    erreur: r.code === 0 ? null : (r.stderr.trim() || r.stdout.trim()).split('\n').slice(-5).join('\n'),
    ...prepa,
    son,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const film = path.resolve(args.find((a) => !a.startsWith('--')) ?? '.');
  rendre(film, { brouillon: args.includes('--brouillon') }).then(
    (r) => {
      if (!r.ok) {
        console.error(`Le rendu a échoué :\n${r.erreur}`);
        process.exit(1);
      }
      console.log(`Rendu ${r.sortie} : ${r.duree} s de film, ${r.images} images, en ${r.secondes} s.`);
    },
    (e) => {
      console.error(e.message);
      process.exit(1);
    },
  );
}
