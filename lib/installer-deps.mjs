#!/usr/bin/env node
// Installe les dépendances Node du harnais dans le dossier du client, à versions fixées,
// puis vérifie que Chrome est disponible pour le rendu. Aucune installation globale.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DEPS, ENV_HYPERFRAMES, VERSIONS } from './chemins.mjs';
import { hyperframes, hyperframesPret } from './hyperframes.mjs';

mkdirSync(DEPS, { recursive: true });
writeFileSync(
  path.join(DEPS, 'package.json'),
  JSON.stringify(
    { name: 'harnais-video-deps', private: true, description: 'Dépendances du harnais vidéo', dependencies: VERSIONS },
    null,
    2,
  ) + '\n',
);

console.log(`Installation dans ${DEPS} : ${Object.entries(VERSIONS).map(([n, v]) => `${n}@${v}`).join(', ')}`);
const npm = spawnSync('npm', ['install', '--no-audit', '--no-fund', '--omit=dev'], {
  cwd: DEPS,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, ...ENV_HYPERFRAMES },
});
if (npm.status !== 0 || !hyperframesPret()) {
  console.error('L\'installation des dépendances a échoué.');
  process.exit(1);
}

console.log('Recherche de Chrome pour le rendu (téléchargé seulement s\'il est absent)…');
const chrome = hyperframes(['browser', 'ensure'], { direct: true });
if (chrome.code !== 0) {
  console.error('Chrome n\'a pas pu être trouvé ni téléchargé.');
  process.exit(1);
}
console.log('Dépendances prêtes.');
