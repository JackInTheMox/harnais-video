#!/usr/bin/env node
// Film de bienvenue : crée, contrôle et rend un film de 5 secondes sur la machine du client,
// avec les mêmes étapes qu'un vrai film. S'il passe, le socle fonctionne.
// Code de sortie : 0 si tout passe, 1 sinon.
import { rmSync } from 'node:fs';
import path from 'node:path';
import { controler } from '../checks/controler.mjs';
import { DONNEES } from './chemins.mjs';
import { creerFilm } from './nouveau-film.mjs';
import { marquerSocleInstalle } from './profil.mjs';
import { rendre } from './rendre.mjs';

const film = path.join(DONNEES, 'bienvenue');
let passe = true;
const noter = (nom, ok, detail) => {
  if (!ok) passe = false;
  console.log(`${ok ? 'OK    ' : 'ÉCART '} ${nom.padEnd(24)} ${detail}`);
};

async function etape(nom, id) {
  try {
    const r = await controler(id, film);
    noter(nom, r.bloquants === 0, r.bloquants === 0 ? `${r.passes.length} contrôles conformes` : `${r.bloquants} écart(s) bloquant(s)`);
    for (const e of r.ecarts) console.log(`         ${e.niveau === 'bloquant' ? '✗' : '!'} ${e.controle} : ${e.message}`);
  } catch (e) {
    noter(nom, false, e.message);
  }
}

try {
  rmSync(film, { recursive: true, force: true });
  creerFilm(film, { nom: 'Bienvenue', format: '16:9', exemple: 'bienvenue' });
  noter('Création du film', true, film);
} catch (e) {
  noter('Création du film', false, e.message);
}

if (passe) await etape('Code (avant rendu)', 'pre-rendu');
if (passe) await etape('Images clés', 'images-cles');

let sortie = null;
if (passe) {
  try {
    const r = await rendre(film);
    sortie = r.sortie;
    noter('Rendu', r.ok, r.ok ? `${r.duree} s de film en ${r.secondes} s` : String(r.erreur).split('\n').pop());
  } catch (e) {
    noter('Rendu', false, e.message);
  }
}
if (passe) await etape('Rendu complet (image, son)', 'rendu-complet');

if (passe) {
  marquerSocleInstalle();
  console.log(`\nLe socle fonctionne. Film de bienvenue : ${sortie}`);
} else {
  console.log(`\nLe film de bienvenue ne passe pas : le socle n'est pas validé. Rapports : ${path.join(film, 'reports')}`);
}
process.exit(passe ? 0 : 1);
