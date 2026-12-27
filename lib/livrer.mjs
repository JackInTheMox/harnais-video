// Livraison d'un film : le MP4, une affiche, une planche contact, les sous-titres s'il y en a, le dernier contrôle,
// et l'empreinte du film à ce moment (pour repérer une retouche ultérieure).
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chargerFilm, empreinteFichier, mp4DuFilm } from './film.mjs';
import { journaliser, lireJournal } from './journal.mjs';
import { flux } from './mesures.mjs';
import { ffmpeg, planches } from './planches.mjs';

export function livrer(film) {
  const mp4 = mp4DuFilm(film);
  if (!existsSync(mp4)) throw new Error('Aucun film à livrer.');
  const { duree } = flux(mp4);
  const dossier = path.join(film, 'livraison');
  mkdirSync(dossier, { recursive: true });
  const nom = path.basename(film);
  const vers = (suffixe) => path.join(dossier, `${nom}${suffixe}`);

  copyFileSync(mp4, vers('.mp4'));
  // Affiche : l'instant choisi dans film.json, sinon le milieu.
  const instant = Math.min(chargerFilm(film).affiche_s ?? duree / 2, duree - 0.1);
  ffmpeg(['-ss', instant.toFixed(3), '-i', mp4, '-frames:v', '1', vers('-affiche.png')]);
  planches(mp4, vers('-planche.jpg'), { pas: 1, colonnes: 6, lignes: Math.ceil(Math.ceil(duree) / 6), largeur: 320 });
  const srt = path.join(film, 'sous-titres.srt');
  if (existsSync(srt)) copyFileSync(srt, vers('.srt'));
  const controle = lireJournal(film).filter((e) => e.type === 'controle').pop();
  const rapport = controle && path.join(film, 'reports', `iteration-${controle.iteration}.md`);
  if (rapport && existsSync(rapport)) copyFileSync(rapport, vers('-rapport.md'));

  writeFileSync(path.join(film, 'logs', 'livraison.json'), JSON.stringify({ film: empreinteFichier(mp4) }, null, 2) + '\n');
  journaliser(film, 'livraison', { duree_film_s: duree });
  return dossier;
}
