#!/usr/bin/env node
// Rend un film : préparation, pré-rendu de la bande-son si elle a changé, puis rendu HyperFrames.
// Le rendu logiciel (--no-browser-gpu) est imposé : même résultat d'un rendu à l'autre et d'une machine à l'autre.
// Usage : node lib/rendre.mjs <dossier-du-film> [--brouillon]
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { hyperframes } from './hyperframes.mjs';
import { journaliser } from './journal.mjs';
import { preparer } from './preparer.mjs';
import { preRendreSon } from './pre-rendu-son.mjs';
import { chargerFilm } from './grille.mjs';
import { optionActive } from './options.mjs';
import { blocsDuFilm, versSrt } from './sous-titres.mjs';
import { baisserMusique, genererVoix, intervallesVoix, lireManifeste, repliques } from './voix.mjs';

const date = (f) => (existsSync(f) ? statSync(f).mtimeMs : 0);

/** Pré-rend la bande-son si elle est absente ou plus ancienne que ses sources. */
async function bandeAJour(film) {
  const source = path.join(film, 'audio', 'bande.js');
  if (!existsSync(source)) return { bande: false, recalculee: false };
  const wav = path.join(film, 'assets', 'bande.wav');
  if (date(wav) > Math.max(date(source), date(path.join(film, 'timeline.json')))) return { bande: true, recalculee: false };
  await preRendreSon(film);
  return { bande: true, recalculee: true };
}

/**
 * Met à jour tout le son d'un film : la bande-son, puis, si le film a une voix, les répliques
 * (générées une fois, reprises du cache ensuite) et la musique baissée sous la voix.
 */
export async function sonAJour(film) {
  const etat = await bandeAJour(film);
  const { timeline, harnais } = chargerFilm(film);
  if (repliques(timeline).length === 0) return { ...etat, voix: 0 };
  const manifeste = genererVoix(film, timeline);
  if (etat.bande) {
    baisserMusique(film, intervallesVoix(timeline, harnais, manifeste), { niveau: timeline.mixage?.musique_sous_voix ?? 0.35 });
  }
  preparer(film); // l'index dépend des durées des répliques
  return { ...etat, voix: Object.keys(manifeste).length };
}

export async function rendre(film, { brouillon = false } = {}) {
  const prepa = preparer(film);
  const son = await sonAJour(film);
  mkdirSync(path.join(film, 'renders'), { recursive: true });
  const sortie = path.join(film, 'renders', brouillon ? 'brouillon.mp4' : 'final.mp4');
  const args = ['render', '.', '-o', sortie, '--no-browser-gpu'];
  if (brouillon) args.push('-q', 'draft');
  // Les sous-titres sortent aussi en fichier .srt, à côté du film.
  if (!brouillon) {
    const { look, timeline, harnais } = chargerFilm(film);
    const blocs = optionActive('sous-titres') ? blocsDuFilm(timeline, harnais, lireManifeste(film), look) : [];
    const srt = path.join(film, 'renders', 'final.srt');
    if (blocs.length) writeFileSync(srt, versSrt(blocs));
    else rmSync(srt, { force: true });
  }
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
