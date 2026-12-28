#!/usr/bin/env node
// Découper un film en unités, pour l'améliorer au bon niveau.
// Une unité est un petit film complet, rangé dans <film>/unites/<nom> : son brief, sa fiche, ses contrôles, ses tours.
// Un chapitre raconte une partie. Un mécanisme relie les parties : ouverture, passages, retours, fin.
// Usage : node lib/unites.mjs creer "<nom>" [--mecanisme] [--film <dossier>]
//         node lib/unites.mjs etat [--film <dossier>]
// Code de sortie : 0 fait (etat : toutes les unités sont prêtes), 2 une unité n'est pas prête, 1 erreur.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { AUCUN_FILM, chargerFilm, estUnFilm, mp4DuFilm, trouverFilm } from './film.mjs';
import { lireJournal } from './journal.mjs';
import { flux } from './mesures.mjs';
import { creerFilm, nomDeDossier } from './nouveau-film.mjs';
import { etatVerification } from './portes.mjs';

const dossierUnites = (film) => path.join(film, 'unites');
export const typeUnite = (film) => chargerFilm(film).unite ?? null;

/** Crée une unité avec le format, la charte et les sources du film. Rend son dossier. */
export function creerUnite(film, nom, { type = 'chapitre' } = {}) {
  const titre = String(nom ?? '').trim();
  if (!nomDeDossier(titre)) throw new Error("Donner un nom à l'unité.");
  const parent = chargerFilm(film);
  if (parent.unite) throw new Error('Une unité ne se découpe pas : la créer depuis le film entier.');
  const dossier = path.join(dossierUnites(film), nomDeDossier(titre));
  creerFilm(dossier, { nom: titre });
  const fiche = JSON.parse(readFileSync(path.join(dossier, 'film.json'), 'utf8'));
  writeFileSync(path.join(dossier, 'film.json'), JSON.stringify({ ...fiche, unite: type, format: parent.format, charte: parent.charte ?? null }, null, 2) + '\n');
  if (existsSync(path.join(film, 'sources'))) cpSync(path.join(film, 'sources'), path.join(dossier, 'sources'), { recursive: true });
  return dossier;
}

/** Les unités du film : ce qui est fait, ce qui manque. */
export function etatUnites(film) {
  if (!existsSync(dossierUnites(film))) return [];
  return readdirSync(dossierUnites(film)).sort().map((n) => path.join(dossierUnites(film), n)).filter(estUnFilm).map((d) => {
    const fait = existsSync(mp4DuFilm(d)), type = typeUnite(d), tours = lireJournal(d).filter((e) => e.type === 'affinage');
    const controle = fait ? etatVerification(d, 'controle') : 'absente', relecture = fait ? etatVerification(d, 'relecture') : 'absente';
    return {
      nom: path.basename(d), type, duree: fait ? flux(mp4DuFilm(d)).duree : 0, controle, relecture,
      gardes: tours.filter((t) => t.retenu === 'apres').length, ecartes: tours.filter((t) => t.retenu !== 'apres').length,
      // Un mécanisme est monté avec des extraits : c'est la relecture du film entier qui le juge.
      prete: controle === 'conforme' && (type === 'mecanisme' || relecture === 'conforme'),
    };
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--film');
  const depart = i < 0 ? '.' : args.splice(i, 2)[1];
  const m = args.indexOf('--mecanisme');
  if (m >= 0) args.splice(m, 1);
  const [action, ...reste] = args;
  try {
    const film = trouverFilm(depart);
    if (!film) throw new Error(AUCUN_FILM);
    if (action === 'creer') {
      console.log(`Unité créée : ${creerUnite(film, reste.join(' '), { type: m >= 0 ? 'mecanisme' : 'chapitre' })}`);
      console.log("Remplir son brief.md à partir de celui du film : ce que cette partie doit faire au spectateur, et ce qu'elle ne doit pas prendre aux autres. Ne garder dans sources/ que ce qui la concerne.");
    } else if (action === 'etat') {
      const unites = etatUnites(film);
      if (!unites.length) console.log('Aucune unité : le film se travaille en entier.');
      for (const u of unites) console.log(`${u.prete ? 'prête  ' : 'à faire'}  ${u.nom} (${u.type}) : ${u.duree.toFixed(1).replace('.', ',')} s, contrôle ${u.controle}, relecture ${u.relecture}, tours gardés ${u.gardes}, écartés ${u.ecartes}`);
      process.exit(unites.every((u) => u.prete) ? 0 : 2);
    } else throw new Error('Action inconnue. Actions : creer, etat.');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
