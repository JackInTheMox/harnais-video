// Livraison d'un film : MP4 final, image d'affiche, planche contact, dernier rapport d'écarts,
// et l'empreinte des sources prise à ce moment (pour repérer une retouche ultérieure).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chargerFilm } from './grille.mjs';
import { journaliser } from './journal.mjs';
import { empreinteSources } from './portes.mjs';

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg : ${r.stderr.trim().split('\n').pop()}`);
}

export function livrer(film) {
  const mp4 = path.join(film, 'renders', 'final.mp4');
  if (!existsSync(mp4)) throw new Error('Aucun rendu final à livrer.');
  const { timeline, harnais } = chargerFilm(film);
  const dossier = path.join(film, 'livraison');
  mkdirSync(dossier, { recursive: true });
  const nom = path.basename(film);

  copyFileSync(mp4, path.join(dossier, `${nom}.mp4`));
  const srt = path.join(film, 'renders', 'final.srt');
  if (existsSync(srt)) copyFileSync(srt, path.join(dossier, `${nom}.srt`));

  // Affiche : l'instant déclaré dans timeline.json (affiche_temps, en temps du film), sinon le milieu.
  const instant = Number.isFinite(timeline.affiche_temps) ? harnais.seconde(timeline.affiche_temps) : harnais.duree / 2;
  ffmpeg(['-ss', instant.toFixed(3), '-i', mp4, '-frames:v', '1', path.join(dossier, `${nom}-affiche.png`)]);

  // Planche contact : une image par seconde, en grille.
  const images = Math.max(1, Math.ceil(harnais.duree));
  const colonnes = Math.min(6, images);
  const lignes = Math.ceil(images / colonnes);
  ffmpeg(['-i', mp4, '-vf', `fps=1,scale=480:-1,tile=${colonnes}x${lignes}`, '-frames:v', '1', path.join(dossier, `${nom}-planche.jpg`)]);

  const rapports = path.join(film, 'reports');
  const dernier = existsSync(rapports)
    ? readdirSync(rapports).filter((n) => /^iteration-\d+\.md$/.test(n)).sort((a, b) => parseInt(a.slice(10)) - parseInt(b.slice(10))).pop()
    : null;
  if (dernier) copyFileSync(path.join(rapports, dernier), path.join(dossier, `${nom}-rapport.md`));

  writeFileSync(path.join(film, 'logs', 'livraison.json'), JSON.stringify({ sources: empreinteSources(film) }, null, 2) + '\n');
  journaliser(film, 'livraison', { duree_film_s: harnais.duree, scenes: timeline.scenes.length });
  return dossier;
}
