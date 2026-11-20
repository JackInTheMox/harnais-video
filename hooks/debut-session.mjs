#!/usr/bin/env node
// Début de session dans le dossier d'un film : rappelle où reprendre, et repère une retouche faite
// après la livraison (le signal le plus précieux : un défaut qu'aucun contrôle n'a vu).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { modeAccompagnement } from '../lib/accompagnement.mjs';
import { journaliser, trouverFilm } from '../lib/journal.mjs';
import { empreinteSources } from '../lib/portes.mjs';
import { contexte, lireEntree } from './commun.mjs';

const entree = await lireEntree();
const film = trouverFilm(entree.cwd ?? '.');
if (!film) process.exit(0);

const lignes = [
  `Ce dossier est un film du harnais vidéo : ${film}.`,
  'Charger le skill harnais-video:production. Avant toute action : lire journal.md, timeline.json et le dernier rapport de reports/, puis reprendre à « Prochaine action ».',
];

const mode = modeAccompagnement(film);
lignes.push(mode.consigne);

const livraison = path.join(film, 'logs', 'livraison.json');
if (existsSync(livraison)) {
  try {
    const avant = JSON.parse(readFileSync(livraison, 'utf8')).sources;
    const maintenant = empreinteSources(film);
    const changes = [...new Set([...Object.keys(avant), ...Object.keys(maintenant)])].filter((f) => avant[f] !== maintenant[f]);
    if (changes.length) {
      journaliser(film, 'retouche_apres_livraison', { fichiers: changes });
      lignes.push(`Retouche après livraison repérée sur : ${changes.join(', ')}. Demander à la personne ce qui n'allait pas.`);
    }
  } catch {}
}
journaliser(film, 'debut_session', { source: entree.source ?? null, accompagnement: mode.nom });
contexte('SessionStart', lignes.join('\n'));
process.exit(0);
