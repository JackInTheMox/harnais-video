#!/usr/bin/env node
// Fin de tour et fin de session : trace l'état du film, sans rien bloquer.
import { trouverFilm } from '../lib/film.mjs';
import { journaliser } from '../lib/journal.mjs';
import { etatPortes, etatVerification } from '../lib/portes.mjs';
import { lireEntree } from './commun.mjs';

const entree = await lireEntree();
const film = trouverFilm(entree.cwd ?? '.');
if (!film) process.exit(0);
journaliser(film, process.argv[2] === 'session' ? 'fin_session' : 'fin_tour', {
  controle: etatVerification(film, 'controle'),
  relecture: etatVerification(film, 'relecture'),
  portes_validees: Object.entries(etatPortes(film)).filter(([, p]) => p.decision === 'ok').map(([n]) => n),
});
