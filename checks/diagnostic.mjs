#!/usr/bin/env node
// Diagnostic du socle : vérifie ce qu'il faut pour produire un film, et dit comment réparer.
// Usage : node checks/diagnostic.mjs [--json]     Code de sortie : 0 si tout est prêt, 1 sinon.
import { spawnSync } from 'node:child_process';
import { statfsSync, mkdirSync } from 'node:fs';
import { DEPS, DONNEES, NODE_MIN, VERSIONS } from '../lib/chemins.mjs';
import { cheminChrome, hyperframesPret, versionInstallee } from '../lib/hyperframes.mjs';
import { OPTIONS, optionsActives } from '../lib/options.mjs';

const WINDOWS = process.platform === 'win32';
const MAC = process.platform === 'darwin';

function version(cmd, args = ['-version']) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', shell: WINDOWS });
  if (r.error || r.status !== 0) return null;
  return (r.stdout || r.stderr).split(/\r?\n/)[0].trim();
}

function commandeInstallation(outil) {
  const table = {
    node: { mac: 'brew install node', win: 'winget install OpenJS.NodeJS.LTS', autre: 'https://nodejs.org' },
    ffmpeg: { mac: 'brew install ffmpeg', win: 'winget install Gyan.FFmpeg', autre: 'https://ffmpeg.org/download.html' },
  };
  const t = table[outil];
  return MAC ? t.mac : WINDOWS ? t.win : t.autre;
}

const controles = [];
const ajouter = (nom, ok, detail, reparation = null, niveau = 'bloquant') =>
  controles.push({ nom, ok, detail, reparation, niveau });

// Node.js
const majeure = Number(process.versions.node.split('.')[0]);
ajouter('Node.js', majeure >= NODE_MIN, `v${process.versions.node} (minimum ${NODE_MIN})`, commandeInstallation('node'));

// npm (sert à installer les dépendances du harnais)
const npm = version('npm', ['--version']);
ajouter('npm', Boolean(npm), npm ? `v${npm}` : 'introuvable', commandeInstallation('node'));

// ffmpeg et ffprobe
for (const outil of ['ffmpeg', 'ffprobe']) {
  const v = version(outil);
  ajouter(outil, Boolean(v), v ? v.replace(/ Copyright.*/, '') : 'introuvable', commandeInstallation('ffmpeg'));
}

// Dépendances du harnais (HyperFrames à version fixée, Tone.js)
const hf = versionInstallee();
ajouter(
  'HyperFrames',
  hyperframesPret(),
  hf ? `v${hf} (attendue ${VERSIONS.hyperframes})` : `absent de ${DEPS}`,
  '/harnais-video:installer',
);

// Chrome sans interface
let chrome = null;
if (hyperframesPret()) {
  try {
    chrome = cheminChrome();
  } catch {
    chrome = null;
  }
}
ajouter('Chrome', Boolean(chrome), chrome ?? 'introuvable', '/harnais-video:installer');

// Place disque dans le dossier du harnais (un rendu garde des images de travail)
try {
  mkdirSync(DONNEES, { recursive: true });
  const s = statfsSync(DONNEES);
  const go = (s.bavail * s.bsize) / 1e9;
  ajouter('Place disque', go >= 2, `${go.toFixed(1)} Go libres (minimum conseillé 2 Go)`, 'Libérer de la place', 'avertissement');
} catch {
  ajouter('Place disque', true, 'non mesurée', null, 'avertissement');
}

// Git for Windows : les hooks de Claude Code s'en servent
if (WINDOWS) {
  const git = version('git', ['--version']);
  ajouter('Git for Windows', Boolean(git), git ?? 'introuvable', 'winget install Git.Git', 'avertissement');
}

// Options actives : chacune a son propre diagnostic.
for (const nom of optionsActives()) {
  const v = OPTIONS[nom].verifier();
  ajouter(`Option ${nom}`, v.ok, v.detail, `/harnais-video:option ajouter ${nom}`);
}

const pret = controles.every((c) => c.ok || c.niveau !== 'bloquant');

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ pret, plateforme: process.platform, controles }, null, 2));
} else {
  for (const c of controles) {
    const marque = c.ok ? 'OK    ' : c.niveau === 'bloquant' ? 'MANQUE' : 'ALERTE';
    console.log(`${marque}  ${c.nom.padEnd(16)} ${c.detail}`);
    if (!c.ok && c.reparation) console.log(`        → ${c.reparation}`);
  }
  console.log(pret ? '\nLe socle est prêt.' : '\nLe socle n\'est pas prêt : corriger les lignes MANQUE.');
}
process.exit(pret ? 0 : 1);
