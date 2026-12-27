// Mesures d'un fichier rendu avec ffmpeg et ffprobe : volume, pic vrai, flux.
import { spawnSync } from 'node:child_process';

function lancer(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`${cmd} introuvable : ${r.error.message}`);
  return { code: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

/** Flux d'un fichier : { duree, video: {largeur, hauteur, images, ips}, audio: {frequence, canaux} | null }. */
export function flux(fichier) {
  const r = lancer('ffprobe', [
    '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', '-count_packets', fichier,
  ]);
  if (r.code !== 0) throw new Error(`ffprobe a échoué sur ${fichier} : ${r.stderr.trim()}`);
  const d = JSON.parse(r.stdout);
  const v = d.streams.find((s) => s.codec_type === 'video');
  const a = d.streams.find((s) => s.codec_type === 'audio');
  const [num, den] = (v?.r_frame_rate ?? '0/1').split('/').map(Number);
  return {
    duree: Number(d.format.duration),
    video: v
      ? { largeur: v.width, hauteur: v.height, images: Number(v.nb_read_packets ?? v.nb_frames), ips: num / (den || 1) }
      : null,
    audio: a ? { frequence: Number(a.sample_rate), canaux: a.channels } : null,
  };
}

/** Volume intégré (LUFS) et pic vrai (dBTP) d'un fichier, mesurés par le filtre ebur128. */
export function volume(fichier, { debut = null, duree = null } = {}) {
  const fenetre = debut === null ? [] : ['-ss', debut.toFixed(3), '-t', duree.toFixed(3)];
  const r = lancer('ffmpeg', [
    '-hide_banner', '-nostats', ...fenetre, '-i', fichier, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-',
  ]);
  if (r.code !== 0) throw new Error(`ffmpeg n'a pas pu mesurer le son de ${fichier}.`);
  const resume = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  const lufs = /I:\s+(-?[\d.]+|-inf) LUFS/.exec(resume);
  const pic = /Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(resume);
  const nombre = (m) => (m && m[1] !== '-inf' ? Number(m[1]) : -Infinity);
  return { lufs: nombre(lufs), picVrai: nombre(pic) };
}

/** Pixels d'un film, en octets rouge, vert, bleu : quelques images par seconde, réduites sans mélanger les couleurs. */
export function pixels(fichier, { imagesParSeconde, largeur }) {
  const r = spawnSync(
    'ffmpeg',
    ['-v', 'error', '-i', fichier, '-map', '0:v:0', '-vf', `fps=${imagesParSeconde},scale=${largeur}:-2:flags=neighbor`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
    { maxBuffer: 1024 * 1024 * 1024 },
  );
  if (r.status !== 0) throw new Error(`ffmpeg n'a pas pu lire les couleurs de ${fichier}.`);
  return r.stdout;
}

function filtre(fichier, args) {
  const r = lancer('ffmpeg', ['-hide_banner', '-nostats', '-i', fichier, ...args, '-f', 'null', '-']);
  if (r.code !== 0) throw new Error(`ffmpeg a échoué sur ${fichier}.`);
  return r.stderr;
}

/** Sortie brute de freezedetect (images figées). */
export function sortieFiges(fichier, { bruit, dureeMin_s }) {
  return filtre(fichier, ['-map', '0:v:0', '-vf', `freezedetect=n=${bruit}:d=${dureeMin_s}`, '-an']);
}

/** Sortie brute de blackdetect (images noires). */
export function sortieNoirs(fichier, { dureeMin_s, pixel, part }) {
  return filtre(fichier, ['-map', '0:v:0', '-vf', `blackdetect=d=${dureeMin_s}:pix_th=${pixel}:pic_th=${part}`, '-an']);
}

/** Sortie brute de silencedetect (silences). */
export function sortieSilences(fichier, { niveau_dB, dureeMin_s }) {
  return filtre(fichier, ['-map', '0:a:0', '-af', `silencedetect=noise=${niveau_dB}dB:d=${dureeMin_s}`, '-vn']);
}
