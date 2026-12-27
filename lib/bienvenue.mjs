#!/usr/bin/env node
// Film de bienvenue : fabrique un film de 5 secondes avec les deux briques fournies, le contrôle,
// et prépare sa relecture. S'il passe, le socle fonctionne sur cette machine.
// Code de sortie : 0 si tout passe, 1 sinon.
import { copyFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { controler } from '../checks/controler.mjs';
import { DEPS, DONNEES } from './chemins.mjs';
import { mp4DuFilm } from './film.mjs';
import { hyperframes } from './hyperframes.mjs';
import { creerFilm } from './nouveau-film.mjs';
import { marquerSocleInstalle } from './profil.mjs';
import { preparerRelecture } from './relecture.mjs';
import { rendreSon } from './son.mjs';

const film = path.join(DONNEES, 'bienvenue');
const atelier = path.join(film, 'atelier');
const derniereLigne = (r) => (r.stderr.trim() || r.stdout.trim()).split('\n').pop();

const ETAPES = {
  'Création du film': () => {
    rmSync(film, { recursive: true, force: true });
    creerFilm(film, { nom: 'Bienvenue', exemple: 'bienvenue' });
    copyFileSync(path.join(DEPS, 'node_modules', 'gsap', 'dist', 'gsap.min.js'), path.join(atelier, 'gsap.min.js'));
    return film;
  },
  'Son (Tone.js)': () => rendreSon(path.join(atelier, 'bande.js'), path.join(atelier, 'son.wav'), { duree: 5 }),
  'Image (HyperFrames)': () => {
    const r = hyperframes(['render', '.', '-o', mp4DuFilm(film), '--no-browser-gpu'], { cwd: atelier });
    if (r.code !== 0) throw new Error(derniereLigne(r));
    return mp4DuFilm(film);
  },
  Contrôle: () => {
    const r = controler(film);
    for (const e of r.ecarts) console.log(`         ${e.niveau === 'bloquant' ? '✗' : '!'} ${e.controle} : ${e.message}`);
    if (r.bloquants) throw new Error(`${r.bloquants} écart(s) bloquant(s)`);
    return `${r.passes.length} contrôles conformes`;
  },
  'Planches de relecture': () => `${preparerRelecture(film).fichiers.length} image(s)`,
};

for (const [nom, faire] of Object.entries(ETAPES)) {
  try {
    console.log(`OK     ${nom.padEnd(24)} ${await faire()}`);
  } catch (e) {
    console.log(`ÉCART  ${nom.padEnd(24)} ${e.message}`);
    console.log(`\nLe socle n'est pas validé. Dossier : ${film}`);
    process.exit(1);
  }
}
marquerSocleInstalle();
console.log(`\nLe socle fonctionne. Film de bienvenue : ${mp4DuFilm(film)}`);
