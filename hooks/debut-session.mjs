#!/usr/bin/env node
// Début de session dans le dossier d'un film : rappelle où reprendre, et repère une retouche faite
// après la livraison (le signal le plus précieux : un défaut qu'aucun contrôle n'a vu).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { empreinteFichier, estUnAncienFilm, mp4DuFilm, remonter, trouverFilm } from '../lib/film.mjs';
import { journaliser } from '../lib/journal.mjs';
import { contexte, lireEntree } from './commun.mjs';

const entree = await lireEntree();
const depart = entree.cwd ?? '.';
const film = trouverFilm(depart);
if (!film) {
  const ancien = remonter(depart, estUnAncienFilm);
  if (ancien) {
    contexte('SessionStart', `${ancien} est un film fait avec le harnais vidéo 0.7 ou plus ancien. La version installée ne sait plus le rendre : le dire à la personne. Pour le retoucher, il faut la version 0.7.0 du plugin ; sinon, en faire un nouveau film.`);
  }
  process.exit(0);
}

const lignes = [
  `Ce dossier est un film du harnais vidéo : ${film}.`,
  'Charger le skill harnais-video:production. Lire brief.md, film.json et journal.md, puis reprendre à « Prochaine action ».',
];
const livraison = path.join(film, 'logs', 'livraison.json');
if (existsSync(livraison)) {
  try {
    if (JSON.parse(readFileSync(livraison, 'utf8')).film !== empreinteFichier(mp4DuFilm(film))) {
      journaliser(film, 'retouche_apres_livraison');
      lignes.push("Le film a changé depuis sa livraison. Demander à la personne ce qui n'allait pas.");
    }
  } catch {}
}
journaliser(film, 'debut_session', { source: entree.source ?? null });
contexte('SessionStart', lignes.join('\n'));
