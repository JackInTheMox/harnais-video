// Lance la CLI HyperFrames à version fixée, sans télémétrie ni mise à jour automatique.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DEPS, DONNEES, ENV_HYPERFRAMES, VERSIONS } from './chemins.mjs';

const PAQUET = path.join(DEPS, 'node_modules', 'hyperframes');

/** Version de HyperFrames installée dans le dossier du harnais, ou null. */
export function versionInstallee() {
  try {
    return JSON.parse(readFileSync(path.join(PAQUET, 'package.json'), 'utf8')).version;
  } catch {
    return null;
  }
}

export function hyperframesPret() {
  return versionInstallee() === VERSIONS.hyperframes;
}

/**
 * Exécute `hyperframes <args>` et rend { code, stdout, stderr }.
 * `cwd` est le dossier du film. `direct: true` laisse la sortie s'afficher telle quelle.
 */
/** Environnement des commandes HyperFrames ; l'option voix y ajoute son Python isolé. */
function environnement() {
  const env = { ...process.env, ...ENV_HYPERFRAMES };
  const venv = path.join(DONNEES, 'options', 'voix-synthese', 'venv');
  const python = process.platform === 'win32' ? path.join(venv, 'Scripts', 'python.exe') : path.join(venv, 'bin', 'python');
  if (existsSync(python)) env.HYPERFRAMES_PYTHON = python;
  return env;
}

export function hyperframes(args, { cwd, direct = false } = {}) {
  if (!hyperframesPret()) {
    throw new Error(
      `HyperFrames ${VERSIONS.hyperframes} n'est pas installé dans ${DEPS}. Lancez /harnais-video:installer.`,
    );
  }
  const bin = path.join(PAQUET, 'bin', 'hyperframes.mjs');
  const r = spawnSync(process.execPath, [bin, ...args], {
    cwd,
    env: environnement(),
    encoding: 'utf8',
    stdio: direct ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
  if (r.error) throw r.error;
  return { code: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** Extrait le premier objet JSON d'une sortie qui peut contenir des lignes de progression. */
export function lireJson(texte) {
  const debut = texte.indexOf('{');
  if (debut < 0) throw new Error('Aucun JSON dans la sortie de HyperFrames.');
  let profondeur = 0;
  let dansChaine = false;
  let echappe = false;
  for (let i = debut; i < texte.length; i++) {
    const c = texte[i];
    if (dansChaine) {
      if (echappe) echappe = false;
      else if (c === '\\') echappe = true;
      else if (c === '"') dansChaine = false;
    } else if (c === '"') dansChaine = true;
    else if (c === '{') profondeur++;
    else if (c === '}' && --profondeur === 0) return JSON.parse(texte.slice(debut, i + 1));
  }
  throw new Error('JSON incomplet dans la sortie de HyperFrames.');
}

/** Chemin du Chrome utilisé pour le rendu (Chrome du système, ou celui téléchargé par HyperFrames). */
export function cheminChrome() {
  const r = hyperframes(['browser', 'path']);
  const lignes = r.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const chemin = lignes.reverse().find((l) => existsSync(l));
  return chemin ?? null;
}
