#!/usr/bin/env node
// Journalise chaque modification d'une scène, du look, de la timeline ou de la bande-son d'un film.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { journaliser, trouverFilm } from '../lib/journal.mjs';
import { lireEntree } from './commun.mjs';

const entree = await lireEntree();
const fichier = entree.tool_input?.file_path;
if (!fichier) process.exit(0);
const film = trouverFilm(path.dirname(path.resolve(entree.cwd ?? '.', fichier)));
if (!film) process.exit(0);

const rel = path.relative(film, path.resolve(entree.cwd ?? '.', fichier)).split(path.sep).join('/');
const scene = /^compositions\/([^/]+)\.html$/.exec(rel)?.[1];
const type = scene ? 'scene' : ['look.json', 'timeline.json', 'audio/bande.js'].includes(rel) ? rel : null;
if (!type) process.exit(0);

let iteration = 0;
const dernier = path.join(film, 'reports', 'dernier.json');
if (existsSync(dernier)) {
  try {
    iteration = JSON.parse(readFileSync(dernier, 'utf8')).iteration;
  } catch {}
}
journaliser(film, 'correction', { cible: scene ? 'scene' : type, scene: scene ?? null, apres_iteration: iteration });
process.exit(0);
