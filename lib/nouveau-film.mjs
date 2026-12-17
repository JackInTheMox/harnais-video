#!/usr/bin/env node
// Crée le dossier d'un film à partir du gabarit. Un film ne contient que ses données :
// la méthode, les contrôles et les scripts restent dans le plugin.
// Usage : node lib/nouveau-film.mjs "<nom du film>" [--format 16:9|9:16|1:1] [--dans <dossier parent>]
//                              [--habillage <dossier> | --sans-habillage]
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RACINE } from './chemins.mjs';
import { FORMATS } from './grille.mjs';
import { appliquerHabillage, habillageParDefaut, lireHabillage } from './habillage.mjs';
import { preparer } from './preparer.mjs';

const TEXTE = /\.(md|json|html|js)$/;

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

/**
 * Crée un film dans `destination`. `exemple` remplace les scènes, la timeline et le son du
 * gabarit par ceux d'un dossier de exemples/ (utilisé pour le film de bienvenue).
 * `habillage` est un dossier de marque (voir habillage.mjs), copié dans le film.
 */
export function creerFilm(destination, { nom, format = '16:9', exemple = null, habillage = null } = {}) {
  const f = FORMATS[format];
  if (!f) throw new Error(`Format inconnu « ${format} ». Formats possibles : ${Object.keys(FORMATS).join(', ')}.`);
  if (existsSync(destination) && readdirSync(destination).length > 0) {
    throw new Error(`Le dossier ${destination} existe déjà et n'est pas vide.`);
  }
  if (habillage) lireHabillage(habillage); // un habillage incomplet est refusé avant de créer quoi que ce soit
  mkdirSync(destination, { recursive: true });
  cpSync(path.join(RACINE, 'gabarit'), destination, {
    recursive: true,
    filter: (src) => path.basename(src) !== 'harnais', // harnais/ est généré à la préparation
  });
  if (exemple) {
    const source = path.join(RACINE, 'exemples', exemple);
    if (!existsSync(source)) throw new Error(`Exemple inconnu : ${exemple}`);
    for (const d of ['compositions', 'audio']) {
      if (existsSync(path.join(source, d))) rmSync(path.join(destination, d), { recursive: true, force: true });
    }
    cpSync(source, destination, { recursive: true });
  }
  remplacer(destination, { NOM: nom ?? path.basename(destination), LARGEUR: f.largeur, HAUTEUR: f.hauteur, ZONE: f.zone });
  if (habillage) appliquerHabillage(destination, habillage);
  for (const d of ['renders', 'reports', 'logs']) mkdirSync(path.join(destination, d), { recursive: true });
  return preparer(destination);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const option = (cle) => {
    const i = args.indexOf(cle);
    return i >= 0 ? args[i + 1] : null;
  };
  const avecValeur = new Set(['--format', '--dans', '--habillage']);
  const libres = args.filter((a, i) => !a.startsWith('--') && !avecValeur.has(args[i - 1]));
  const nom = libres.join(' ').trim();
  if (!nom) {
    console.error('Usage : node lib/nouveau-film.mjs "<nom du film>" [--format 16:9|9:16|1:1] [--dans <dossier>] [--habillage <dossier> | --sans-habillage]');
    process.exit(1);
  }
  try {
    const destination = path.resolve(option('--dans') ?? '.', nomDeDossier(nom));
    const choisi = option('--habillage');
    const habillage = args.includes('--sans-habillage') ? null : choisi ? path.resolve(choisi) : habillageParDefaut();
    const r = creerFilm(destination, { nom, format: option('--format') ?? '16:9', habillage });
    console.log(`Film créé : ${destination}`);
    if (habillage) console.log(`Habillage : ${lireHabillage(habillage).nom}`);
    console.log(`Gabarit de départ : ${r.scenes} scènes, ${r.duree} s. Prochaine étape : remplir brief.md.`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
