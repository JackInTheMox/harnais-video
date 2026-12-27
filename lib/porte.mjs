#!/usr/bin/env node
// Enregistre la décision de la personne à l'une des deux portes. La décision vient d'elle ; l'agent la saisit.
// Usage : node lib/porte.mjs <brief|film> <ok|refus> ["motif en une ligne"] [--film <dossier>] [--malgre-ecarts]
// Code de sortie : 0 décision enregistrée, 3 arrêt après deux refus de suite, 1 erreur.
import { AUCUN_FILM, trouverFilm } from './film.mjs';
import { livrer } from './livrer.mjs';
import { decider } from './portes.mjs';

const args = process.argv.slice(2);
const iFilm = args.indexOf('--film');
const [porte, decision, ...motif] = args.filter((a, i) => !a.startsWith('--') && (iFilm < 0 || i !== iFilm + 1));
const film = trouverFilm(iFilm >= 0 ? args[iFilm + 1] : '.');
if (!film) {
  console.error(AUCUN_FILM);
  process.exit(1);
}
try {
  const r = decider(film, porte, decision, { motif: motif.join(' '), malgre: args.includes('--malgre-ecarts') });
  console.log(r.message);
  if (porte === 'film' && decision === 'ok') console.log(`Livraison : ${livrer(film)}`);
  process.exit(r.arret ? 3 : 0);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
