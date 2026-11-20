#!/usr/bin/env node
// Lance une étape de contrôle sur un film, écrit le rapport d'écarts et journalise le résultat.
// Usage : node checks/controler.mjs <pre-rendu|images-cles|rendu-complet> [dossier-du-film] [--json]
// Code de sortie : 0 sans écart bloquant, 2 avec au moins un écart bloquant, 1 si le contrôle n'a pas pu tourner.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { journaliser, trouverFilm } from '../lib/journal.mjs';
import { empreinteRelecture } from '../lib/portes.mjs';
import { controleImagesCles } from './images-cles.mjs';
import { controlePreRendu } from './pre-rendu.mjs';
import { ecrireRapport } from './rapport.mjs';
import { controleRenduComplet } from './rendu-complet.mjs';

const ETAPES = { 'pre-rendu': controlePreRendu, 'images-cles': controleImagesCles, 'rendu-complet': controleRenduComplet };

export async function controler(etape, film, options = {}) {
  const fonction = ETAPES[etape];
  if (!fonction) throw new Error(`Étape inconnue « ${etape} ». Étapes : ${Object.keys(ETAPES).join(', ')}.`);
  const { ecarts, passes, lectures } = await fonction(film, options);
  const rapport = ecrireRapport({ film, etape, ecarts, passes, lectures });
  const bloquants = ecarts.filter((e) => e.niveau === 'bloquant');
  journaliser(film, 'controle', {
    etape,
    iteration: rapport.iteration,
    bloquants: bloquants.length,
    avertissements: ecarts.length - bloquants.length,
    // Version du film contrôlée : la porte 3 automatique refuse un contrôle fait sur une autre version.
    empreinte: empreinteRelecture(film),
    // Types d'écart et niveau de correction seulement : jamais le contenu du film.
    ecarts: ecarts.map((e) => ({ controle: e.controle, niveau: e.niveau, correction: e.correction, code: e.code })),
  });
  return { ...rapport, ecarts, passes, lectures, bloquants: bloquants.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const libres = args.filter((a) => !a.startsWith('--'));
  const etape = libres[0];
  const film = trouverFilm(libres[1] ?? '.');
  if (!film) {
    console.error('Aucun film trouvé ici : le dossier doit contenir timeline.json et look.json.');
    process.exit(1);
  }
  try {
    const r = await controler(etape, film);
    if (args.includes('--json')) console.log(JSON.stringify({ rapport: r.fichier, iteration: r.iteration, bloquants: r.bloquants, ecarts: r.ecarts }, null, 2));
    else console.log(r.texte + `\nRapport : ${r.fichier}`);
    process.exit(r.bloquants > 0 ? 2 : 0);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
