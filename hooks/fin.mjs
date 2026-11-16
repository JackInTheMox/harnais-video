#!/usr/bin/env node
// Fin de tour et fin de session : trace l'état du film, sans rien bloquer.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { journaliser, trouverFilm } from '../lib/journal.mjs';
import { etatPortes } from '../lib/portes.mjs';
import { lireEntree } from './commun.mjs';

const entree = await lireEntree();
const film = trouverFilm(entree.cwd ?? '.');
if (!film) process.exit(0);

let dernier = null;
try {
  const f = path.join(film, 'reports', 'dernier.json');
  if (existsSync(f)) dernier = JSON.parse(readFileSync(f, 'utf8'));
} catch {}
const portes = etatPortes(film);
journaliser(film, process.argv[2] === 'session' ? 'fin_session' : 'fin_tour', {
  iteration: dernier?.iteration ?? 0,
  bloquants: dernier ? dernier.ecarts.filter((e) => e.niveau === 'bloquant').length : null,
  portes_validees: Object.entries(portes).filter(([, p]) => p.decision === 'ok').map(([n]) => Number(n)),
});
process.exit(0);
