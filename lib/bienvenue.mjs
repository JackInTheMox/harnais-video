#!/usr/bin/env node
// Film de bienvenue : rend et contrôle un film de 5 secondes sur la machine du client.
// S'il passe, le socle fonctionne (rendu, son, contrôles). Code de sortie : 0 si tout passe.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { DONNEES, RACINE } from './chemins.mjs';
import { hyperframes, lireJson } from './hyperframes.mjs';
import { flux, volume } from './mesures.mjs';
import { preRendreSon } from './pre-rendu-son.mjs';
import { marquerSocleInstalle } from './profil.mjs';

const SEUILS = { lufsMin: -16, lufsMax: -14, picVraiMax: -1 };

const film = path.join(DONNEES, 'bienvenue');
const lignes = [];
const noter = (nom, ok, detail) => {
  lignes.push({ nom, ok, detail });
  console.log(`${ok ? 'OK    ' : 'ÉCART '} ${nom.padEnd(22)} ${detail}`);
};

rmSync(film, { recursive: true, force: true });
cpSync(path.join(RACINE, 'exemples', 'bienvenue'), film, { recursive: true });

try {
  await preRendreSon(film);
  noter('Bande-son', true, 'pré-rendue en WAV');
} catch (e) {
  noter('Bande-son', false, e.message);
}

const lint = hyperframes(['lint', '.', '--json'], { cwd: film });
try {
  const r = lireJson(lint.stdout);
  noter('Code de la scène', r.errorCount === 0, `${r.errorCount} erreur(s), ${r.warningCount} avertissement(s)`);
} catch (e) {
  noter('Code de la scène', false, e.message);
}

const check = hyperframes(['check', '.', '--json'], { cwd: film });
try {
  const r = lireJson(check.stdout);
  noter('Image et texte', r.ok === true, r.ok ? 'mise en page, contraste et lecture conformes' : 'voir hyperframes check');
} catch (e) {
  noter('Image et texte', false, e.message);
}

mkdirSync(path.join(film, 'renders'), { recursive: true });
const sortie = path.join(film, 'renders', 'bienvenue.mp4');
const debut = Date.now();
const rendu = hyperframes(['render', '.', '-o', sortie, '--no-browser-gpu'], { cwd: film });
const secondes = ((Date.now() - debut) / 1000).toFixed(1);
noter('Rendu', rendu.code === 0, rendu.code === 0 ? `MP4 produit en ${secondes} s` : rendu.stderr.trim().split('\n').pop());

if (rendu.code === 0) {
  try {
    const f = flux(sortie);
    const imagesAttendues = 150;
    noter(
      'Format',
      f.video?.largeur === 1920 && f.video?.hauteur === 1080 && f.video?.images === imagesAttendues,
      `${f.video?.largeur}×${f.video?.hauteur}, ${f.video?.images} images (attendu ${imagesAttendues})`,
    );
    if (!f.audio) {
      noter('Son', false, 'aucune piste audio dans le MP4');
    } else {
      const v = volume(sortie);
      const ecartVolume =
        v.lufs < SEUILS.lufsMin ? `${(SEUILS.lufsMin - v.lufs).toFixed(1)} LU trop faible`
        : v.lufs > SEUILS.lufsMax ? `${(v.lufs - SEUILS.lufsMax).toFixed(1)} LU trop fort`
        : null;
      noter('Volume', !ecartVolume, ecartVolume ? `${ecartVolume} (${v.lufs} LUFS)` : `${v.lufs} LUFS`);
      const ecartPic = v.picVrai > SEUILS.picVraiMax;
      noter(
        'Pic vrai',
        !ecartPic,
        ecartPic ? `${(v.picVrai - SEUILS.picVraiMax).toFixed(1)} dB au-dessus de ${SEUILS.picVraiMax} dBTP` : `${v.picVrai} dBTP`,
      );
    }
  } catch (e) {
    noter('Mesures', false, e.message);
  }
}

const passe = lignes.every((l) => l.ok);
if (passe) {
  marquerSocleInstalle();
  console.log(`\nLe socle fonctionne. Film de bienvenue : ${sortie}`);
} else {
  console.log('\nLe film de bienvenue ne passe pas : le socle n\'est pas validé.');
}
process.exit(passe ? 0 : 1);
