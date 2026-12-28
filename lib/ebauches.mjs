#!/usr/bin/env node
// Planches des ébauches, puis une seule question à un juge isolé par planche : de quoi parle cette vidéo ?
// Les juges tournent ensemble et ne voient chacun qu'une ébauche : l'une donnerait le sujet des autres.
// Usage : node lib/ebauches.mjs <dossier des ébauches> [--sans-juge]
// Code de sortie : 0 réponses reçues, 1 erreur ou contrôle impossible.
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { jugerEnsemble } from './juge.mjs';
import { flux } from './mesures.mjs';
import { planches } from './planches.mjs';

const DELAI = 2 * 60 * 1000;
const PAS = 0.5;
export const SANS_JUGE = 'Contrôle du sujet impossible. Ne pas le confier à un sous-agent : il reçoit les messages de la personne, donc il connaît le sujet. Montrer les ébauches, et dire que ce contrôle n’a pas été fait.';
export const CONSIGNE = `Ouvrez planche.jpg : des images d'une vidéo muette, une toutes les demi-secondes, de gauche à droite puis de haut en bas.
De quoi parle cette vidéo ? Répondez en trois phrases au plus, en français. Si vous hésitez, dites entre quoi et quoi.
`;

/** Une planche par ébauche, à côté du film. Rend [{ nom, planche }]. */
export function planchesDesEbauches(dossier) {
  const noms = readdirSync(dossier).filter((n) => /^ebauche-\d+\.mp4$/.test(n)).sort();
  if (!noms.length) throw new Error(`Aucune ébauche dans ${dossier}. Noms attendus : ebauche-1.mp4, ebauche-2.mp4…`);
  return noms.map((n) => {
    const mp4 = path.join(dossier, n);
    const planche = path.join(dossier, n.replace('ebauche', 'planche').replace('.mp4', '.jpg'));
    planches(mp4, planche, { pas: PAS, colonnes: 4, lignes: Math.max(1, Math.ceil(flux(mp4).duree / PAS / 4)), largeur: 480 });
    return { nom: n, planche };
  });
}

/** Rend [{ nom, texte }] dans le même ordre. `lancer` se remplace dans les tests. */
export async function reconnaitre(ebauches, { lancer = jugerEnsemble } = {}) {
  const racine = mkdtempSync(path.join(os.tmpdir(), 'sujet-'));
  try {
    const dossiers = ebauches.map((e, i) => {
      const d = path.join(racine, String(i + 1));
      mkdirSync(d);
      copyFileSync(e.planche, path.join(d, 'planche.jpg'));
      writeFileSync(path.join(d, 'consigne.md'), CONSIGNE);
      return d;
    });
    const reponses = await lancer(dossiers, { delai: DELAI });
    return ebauches.map((e, i) => ({ nom: e.nom, texte: reponses[i].texte }));
  } finally {
    rmSync(racine, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  try {
    const ebauches = planchesDesEbauches(path.resolve(args.find((a) => !a.startsWith('--')) ?? '.'));
    for (const e of ebauches) console.log(`Planche : ${e.planche}`);
    if (!args.includes('--sans-juge')) {
      const vus = await reconnaitre(ebauches).catch((e) => {
        throw new Error(`${SANS_JUGE}\n${e.message.split('\n').pop()}`);
      });
      for (const v of vus) console.log(`\n${v.nom}, vue par quelqu'un qui ne connaît pas le sujet :\n${v.texte}`);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
