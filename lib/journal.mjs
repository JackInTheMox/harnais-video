// Journal d'événements d'un film, en ajout seul : logs/evenements.jsonl, une ligne par événement.
// Il est écrit par les scripts et les hooks, jamais par l'agent. Il ne contient aucun contenu
// du client (textes, voix, images) : seulement des mesures, des types d'écart et des motifs.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { VERSION_SOCLE } from './chemins.mjs';

export function fichierJournal(film) {
  return path.join(film, 'logs', 'evenements.jsonl');
}

export function journaliser(film, type, champs = {}) {
  mkdirSync(path.join(film, 'logs'), { recursive: true });
  const ligne = { ts: new Date().toISOString(), type, harnais: VERSION_SOCLE, ...champs };
  appendFileSync(fichierJournal(film), JSON.stringify(ligne) + '\n');
  return ligne;
}

export function lireJournal(film) {
  const f = fichierJournal(film);
  if (!existsSync(f)) return [];
  return readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

/** Un dossier est un film du harnais s'il a une timeline et un look. */
export function estUnFilm(dossier) {
  return existsSync(path.join(dossier, 'timeline.json')) && existsSync(path.join(dossier, 'look.json'));
}

/** Remonte depuis `depart` jusqu'au dossier d'un film, ou rend null. */
export function trouverFilm(depart) {
  let d = path.resolve(depart);
  for (;;) {
    if (estUnFilm(d)) return d;
    const parent = path.dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}
