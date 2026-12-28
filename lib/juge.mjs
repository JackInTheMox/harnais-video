#!/usr/bin/env node
// Juge isolé : une session neuve de Claude Code, lancée sur une copie du dossier, avec le seul outil Read.
// Un sous-agent ordinaire reçoit les derniers messages de la personne, sa mémoire et le CLAUDE.md du dossier :
// il connaît donc la réponse attendue. Ici, le juge ne reçoit que consigne.md et les images.
// Usage : node lib/juge.mjs <dossier> [--model <modele>] [--delai <secondes>]      (le dossier contient consigne.md)
// La réponse va dans <dossier>/reponse.json si c'en est une, et à l'écran sinon.
// Code de sortie : 0 réponse reçue, 1 erreur.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ffmpeg } from './planches.mjs';

const DELAI = 5 * 60 * 1000;
export const REPLI = "Session isolée impossible. Repli : lancer un sous-agent neuf sur ce dossier, et dire à la personne qu'il a pu voir ses messages.";
const DEMANDE = "Lisez consigne.md dans le dossier courant, puis suivez-la dans l'ordre. Ouvrez chaque image avant d'en parler. Vous ne pouvez pas écrire de fichier : si la consigne en demande un, donnez son contenu comme seule réponse, sans rien autour. Si tout est conforme, dites-le sans chercher un défaut pour la forme.";

export const arguments_ = (modele) => ['-p', DEMANDE, '--safe-mode', '--tools', 'Read', '--no-session-persistence', ...(modele ? ['--model', modele] : [])];

/** Fonction pure : l'objet JSON contenu dans la réponse, ou null si elle n'en contient pas. */
export function lireJson(texte) {
  const debut = texte.indexOf('{');
  const fin = texte.lastIndexOf('}');
  if (debut < 0 || fin < debut) return null;
  try {
    return JSON.parse(texte.slice(debut, fin + 1));
  } catch {
    return null;
  }
}

const PLAFOND = 18 * 1024 * 1024;
/**
 * Un film de six minutes donne plus de 30 Mo de planches : au-delà d'une certaine taille, le juge perd les premières images sans le dire.
 * Tant que le lot dépasse le plafond, les planches sont recompressées, sans changer leurs dimensions : les textes gardent leur taille.
 */
export function alleger(dossier, plafond = PLAFOND) {
  const images = readdirSync(dossier, { recursive: true }).map((n) => path.join(dossier, String(n))).filter((f) => /\.jpe?g$/i.test(f));
  const poids = () => images.reduce((total, f) => total + statSync(f).size, 0);
  for (const qualite of [6, 10, 16]) {
    if (poids() <= plafond) break;
    for (const f of images) {
      const mince = `${f}.mince.jpg`;
      ffmpeg(['-i', f, '-q:v', String(qualite), mince]);
      if (statSync(mince).size < statSync(f).size) renameSync(mince, f);
      else rmSync(mince);
    }
  }
  return poids();
}

/** Fait juger un dossier. Rend { texte, json }. `lancer` se remplace dans les tests. */
export function juger(dossier, { modele, delai = DELAI, lancer = spawnSync } = {}) {
  if (!existsSync(path.join(dossier, 'consigne.md'))) throw new Error(`Pas de consigne.md dans ${dossier}.`);
  // Une copie sous un nom neutre : le chemin du film en dirait déjà le sujet.
  const copie = mkdtempSync(path.join(os.tmpdir(), 'juge-'));
  try {
    cpSync(dossier, copie, { recursive: true, filter: (source) => path.basename(source) !== 'reponse.json' });
    rmSync(path.join(dossier, 'reponse.json'), { force: true });
    alleger(copie);
    const r = lancer('claude', arguments_(modele), { cwd: copie, input: '', encoding: 'utf8', timeout: delai, maxBuffer: 16 * 1024 * 1024 });
    const texte = String(r.stdout ?? '').trim();
    if (r.error || r.status !== 0 || !texte) throw new Error(`${REPLI}\n${r.error?.message ?? String(r.stderr || texte).trim().slice(-300)}`);
    const json = lireJson(texte);
    if (json) writeFileSync(path.join(dossier, 'reponse.json'), JSON.stringify(json, null, 2) + '\n');
    return { texte, json };
  } finally {
    rmSync(copie, { recursive: true, force: true });
  }
}

/** Plusieurs juges en même temps, un par dossier. Rend [{ texte, json }] dans le même ordre ; un juge qui échoue arrête tout. */
export function jugerEnsemble(dossiers, { delai = DELAI } = {}) {
  return Promise.all(dossiers.map((d) => new Promise((ok, non) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), d, '--delai', String(Math.round(delai / 1000))], { stdio: ['ignore', 'pipe', 'pipe'] });
    let texte = '', erreur = '';
    p.stdout.setEncoding('utf8').on('data', (x) => (texte += x));
    p.stderr.setEncoding('utf8').on('data', (x) => (erreur += x));
    p.on('error', non);
    p.on('close', (code) => (code === 0 ? ok({ texte: texte.trim(), json: lireJson(texte) }) : non(new Error(erreur.trim() || REPLI))));
  })));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--model');
  const modele = i < 0 ? undefined : args.splice(i, 2)[1];
  const k = args.indexOf('--delai');
  const delai = k < 0 ? undefined : Number(args.splice(k, 2)[1]) * 1000;
  try {
    if (!args[0]) throw new Error('Usage : node lib/juge.mjs <dossier> [--model <modele>]');
    console.log(juger(path.resolve(args[0]), { modele, delai }).texte);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
