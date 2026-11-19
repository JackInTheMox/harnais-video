#!/usr/bin/env node
// Enregistre la décision d'une porte. La décision vient de la personne ; l'agent la saisit.
// Usage : node lib/porte.mjs <1|2|3|4> <ok|refus> ["motif en une ligne"] [--film <dossier>] [--par <qui>] [--malgre-relecture]
// Code de sortie : 0 décision enregistrée, 3 arrêt après deux refus de suite, 1 erreur.
import { trouverFilm } from './journal.mjs';
import { livrer } from './livrer.mjs';
import { decider } from './portes.mjs';

const args = process.argv.slice(2);
const option = (cle) => {
  const i = args.indexOf(cle);
  return i >= 0 ? args[i + 1] : null;
};
const avecValeur = new Set(['--film', '--par']);
const libres = args.filter((a, i) => !a.startsWith('--') && !avecValeur.has(args[i - 1]));
const [n, decision, ...motif] = libres;

const film = trouverFilm(option('--film') ?? '.');
if (!film) {
  console.error('Aucun film trouvé ici : se placer dans le dossier du film ou passer --film <dossier>.');
  process.exit(1);
}
try {
  const r = decider(film, Number(n), decision, { motif: motif.join(' '), par: option('--par') ?? 'client', malgreRelecture: args.includes('--malgre-relecture') });
  console.log(r.message);
  if (Number(n) === 4 && decision === 'ok') console.log(`Livraison : ${livrer(film)}`);
  process.exit(r.arret ? 3 : 0);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
