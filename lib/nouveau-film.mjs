#!/usr/bin/env node
// Crée le dossier d'un film : le brief, sa fiche film.json, un dossier de sources et un atelier vide.
// La méthode et les contrôles restent dans le plugin.
// Usage : node lib/nouveau-film.mjs "<nom du film>" [--format 16:9|9:16|1:1] [--dans <dossier parent>]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RACINE } from './chemins.mjs';
import { FORMATS } from './film.mjs';

const TEXTE = /\.(md|json)$/;

export function nomDeDossier(nom) {
  return nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function remplacer(dossier, valeurs) {
  for (const nom of readdirSync(dossier)) {
    const chemin = path.join(dossier, nom);
    if (statSync(chemin).isDirectory()) remplacer(chemin, valeurs);
    else if (TEXTE.test(nom)) {
      const avant = readFileSync(chemin, 'utf8');
      const apres = avant.replace(/\{\{([A-Z]+)\}\}/g, (tout, cle) => (cle in valeurs ? String(valeurs[cle]) : tout));
      if (apres !== avant) writeFileSync(chemin, apres);
    }
  }
}

/** Crée un film dans `destination`. `exemple` y ajoute les fichiers d'un dossier de exemples/. */
export function creerFilm(destination, { nom, format = '16:9', exemple = null } = {}) {
  const f = FORMATS[format];
  if (!f) throw new Error(`Format inconnu « ${format} ». Formats possibles : ${Object.keys(FORMATS).join(', ')}.`);
  if (existsSync(destination) && readdirSync(destination).length > 0) {
    throw new Error(`Le dossier ${destination} existe déjà et n'est pas vide.`);
  }
  mkdirSync(destination, { recursive: true });
  cpSync(path.join(RACINE, 'gabarit'), destination, { recursive: true });
  if (exemple) {
    const source = path.join(RACINE, 'exemples', exemple);
    if (!existsSync(source)) throw new Error(`Exemple inconnu : ${exemple}`);
    cpSync(source, destination, { recursive: true });
  }
  remplacer(destination, { NOM: nom ?? path.basename(destination), LARGEUR: f.largeur, HAUTEUR: f.hauteur, ZONE: f.zone });
  for (const d of ['sources', 'atelier', 'reports', 'logs']) mkdirSync(path.join(destination, d), { recursive: true });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const option = (cle) => {
    const i = args.indexOf(cle);
    return i >= 0 ? args[i + 1] : null;
  };
  const avecValeur = new Set(['--format', '--dans']);
  const libres = args.filter((a, i) => !a.startsWith('--') && !avecValeur.has(args[i - 1]));
  const nom = libres.join(' ').trim();
  if (!nom) {
    console.error('Usage : node lib/nouveau-film.mjs "<nom du film>" [--format 16:9|9:16|1:1] [--dans <dossier>]');
    process.exit(1);
  }
  try {
    const destination = path.resolve(option('--dans') ?? '.', nomDeDossier(nom));
    creerFilm(destination, { nom, format: option('--format') ?? '16:9' });
    console.log(`Film créé : ${destination}`);
    console.log('Prochaine étape : remplir brief.md, et déposer dans sources/ ce que le film doit dire.');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
