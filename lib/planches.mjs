// Planches d'images tirées d'un MP4 : une image tous les `pas` secondes, rangées en grille.
import { spawnSync } from 'node:child_process';

export function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...args], { encoding: 'utf8' });
  if (r.error) throw new Error(`ffmpeg introuvable : ${r.error.message}`);
  if (r.status !== 0) throw new Error(`ffmpeg : ${r.stderr.trim().split('\n').pop()}`);
}

/** `sortie` contient %02d quand il faut plusieurs planches. La première image du film est toujours prise. */
export function planches(mp4, sortie, { pas, colonnes, lignes, largeur }) {
  const choix = `select='isnan(prev_selected_t)+gte(t-prev_selected_t\\,${pas}-0.001)'`;
  const plusieurs = sortie.includes('%');
  ffmpeg(['-i', mp4, '-map', '0:v:0', '-vf', `${choix},scale=${largeur}:-2,tile=${colonnes}x${lignes}:padding=6:color=gray`, '-fps_mode', 'vfr', ...(plusieurs ? [] : ['-frames:v', '1']), '-q:v', '3', sortie]);
}
