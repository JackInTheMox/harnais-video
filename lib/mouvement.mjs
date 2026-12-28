#!/usr/bin/env node
// L'image du rythme : une case par seconde, où toutes les images de la seconde sont superposées.
// Gris clair : rien n'a bougé. Teal : ce qui a bougé au début de la seconde. Rose : à la fin.
// Pour le rythme seulement : superposer fait croire à des textes qui se recouvrent alors qu'ils se succèdent.
// Usage : node lib/mouvement.mjs <film.mp4> <dossier> [préfixe]      (préfixe : « mouvement » par défaut)
// Code de sortie : 0 écrit, 1 erreur.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { flux } from './mesures.mjs';

export const IPS = 15;
const SEUIL = 10; // écart d'une image à l'autre, sur 255 : en dessous, c'est la compression
const PLEIN = 60; // écart cumulé à partir duquel la couleur couvre tout
const DEBUT = [20, 184, 166], FIN = [233, 30, 140];
const MARGE = 6;

/**
 * Fonction pure : superpose les images d'une seconde. `images` : RVB à la suite ; la première sert de point de départ,
 * les suivantes sont la seconde elle-même. Rend l'image RVB, et la part de la surface qui a bougé (0 à 1).
 */
export function superposer(images, largeur, hauteur) {
  const surface = largeur * hauteur, taille = surface * 3, n = Math.floor(images.length / taille);
  const sortie = Buffer.alloc(taille);
  let bouge = 0;
  for (let i = 0; i < surface; i++) {
    let somme = 0, quand = 0;
    for (let f = 1; f < n; f++) {
      const a = f * taille + i * 3, b = a - taille;
      const ecart = Math.max(Math.abs(images[a] - images[b]), Math.abs(images[a + 1] - images[b + 1]), Math.abs(images[a + 2] - images[b + 2]));
      if (ecart <= SEUIL) continue;
      somme += ecart;
      quand += (ecart * (f - 1)) / Math.max(1, n - 2);
    }
    const d = (n - 1) * taille + i * 3;
    const gris = 205 + ((images[d] + images[d + 1] + images[d + 2]) / 3) * 0.196;
    const force = Math.min(1, somme / PLEIN), moment = somme ? quand / somme : 0;
    if (force > 0.3) bouge++;
    for (let c = 0; c < 3; c++) sortie[i * 3 + c] = Math.round(gris * (1 - force) + (DEBUT[c] + (FIN[c] - DEBUT[c]) * moment) * force);
  }
  return { image: sortie, part: bouge / surface };
}

function ffmpeg(args, options) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...args], { maxBuffer: 2 ** 30, ...options });
  if (r.error) throw new Error(`ffmpeg introuvable : ${r.error.message}`);
  if (r.status !== 0) throw new Error(`ffmpeg : ${String(r.stderr).trim().split('\n').pop()}`);
  return r.stdout;
}

/** Fabrique les planches : douze secondes chacune.
 * Rend [{ fichier, debut, fin }]. Lit le film planche par planche, pour ne pas charger un film long en mémoire. */
export function planchesMouvement(mp4, dossier, prefixe = 'mouvement') {
  const { duree, video } = flux(mp4);
  const vertical = video.hauteur > video.largeur;
  const [colonnes, lignes, largeur] = vertical ? [6, 2, 240] : [3, 4, 480];
  const hauteur = 2 * Math.round((largeur * video.hauteur) / video.largeur / 2);
  const cases = colonnes * lignes, taille = largeur * hauteur * 3, secondes = Math.max(1, Math.floor(duree + 0.05));
  const L = colonnes * largeur + (colonnes - 1) * MARGE, H = lignes * hauteur + (lignes - 1) * MARGE;
  mkdirSync(dossier, { recursive: true });
  const faites = [];
  for (let debut = 0; debut < secondes; debut += cases) {
    const n = Math.min(cases, secondes - debut);
    const avant = debut ? 1 : 0; // une image de plus, pour voir ce qui change juste au passage d'une planche à l'autre
    const brut = ffmpeg(['-ss', String(debut - avant / IPS), '-i', mp4, '-map', '0:v:0', '-vf', `fps=${IPS},scale=${largeur}:${hauteur}:flags=area,format=rgb24`, '-frames:v', String(n * IPS + avant), '-f', 'rawvideo', '-']);
    const planche = Buffer.alloc(L * H * 3, 128);
    for (let k = 0; k < n; k++) {
      const premiere = Math.max(0, k * IPS + avant - 1);
      const { image } = superposer(brut.subarray(premiere * taille, ((k + 1) * IPS + avant) * taille), largeur, hauteur);
      const x = (k % colonnes) * (largeur + MARGE), y = Math.floor(k / colonnes) * (hauteur + MARGE);
      for (let l = 0; l < hauteur; l++) image.copy(planche, ((y + l) * L + x) * 3, l * largeur * 3, (l + 1) * largeur * 3);
    }
    const fichier = `${prefixe}-${String(faites.length + 1).padStart(2, '0')}.jpg`;
    ffmpeg(['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${L}x${H}`, '-i', '-', '-frames:v', '1', '-q:v', '3', path.join(dossier, fichier)], { input: planche });
    faites.push({ fichier, debut, fin: debut + n });
  }
  return faites;
}

/** Le mode d'emploi donné aux juges et au relecteur. Un seul texte, pour que tous lisent l'image de la même façon. */
export const LEGENDE = "Chaque case superpose toutes les images d'une seconde. Gris clair : rien n'a bougé. Teal : ce qui a bougé au début de la seconde. Rose : à la fin. Une petite trace est une ondulation, une grande une action. Ces images ne servent qu'au rythme : des textes qui s'y recouvrent se succèdent peut-être dans le film. Ne jugez jamais la lisibilité dessus.";

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [mp4, dossier, prefixe] = process.argv.slice(2);
  try {
    if (!mp4 || !dossier) throw new Error('Usage : node lib/mouvement.mjs <film.mp4> <dossier> [préfixe]');
    console.log(`${planchesMouvement(mp4, dossier, prefixe).length} planche(s) dans ${dossier}\nÀ écrire dans la consigne : ${LEGENDE}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
