// Planches d'images tirées d'un MP4 : une image tous les `pas` secondes, rangées en grille.
import { spawnSync } from 'node:child_process';

export function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', ...args], { encoding: 'utf8' });
  if (r.error) throw new Error(`ffmpeg introuvable : ${r.error.message}`);
  if (r.status !== 0) throw new Error(`ffmpeg : ${r.stderr.trim().split('\n').pop()}`);
}

/** `sortie` contient %02d quand il faut plusieurs planches. La première image du film est toujours prise.
 * Un JPEG se lit en BT.601 : sans conversion, les couleurs d'un film BT.709 y sont décalées. */
export function planches(mp4, sortie, { pas, colonnes, lignes, largeur }) {
  const choix = `select='isnan(prev_selected_t)+gte(t-prev_selected_t\\,${pas}-0.001)'`;
  const plusieurs = sortie.includes('%');
  ffmpeg(['-i', mp4, '-map', '0:v:0', '-vf', `${choix},scale=${largeur}:-2:out_color_matrix=bt601:out_range=full,tile=${colonnes}x${lignes}:padding=6:color=gray`, '-fps_mode', 'vfr', ...(plusieurs ? [] : ['-frames:v', '1']), '-q:v', '3', sortie]);
}

/** Une image par seconde, à la taille où le film est vu sur un téléphone : ce qui ne s'y lit pas est trop petit. */
export function vueTelephone(mp4, sortie, { duree, vertical }) {
  const t = vertical ? { colonnes: 10, largeur: 180 } : { colonnes: 5, largeur: 320 };
  planches(mp4, sortie, { pas: 1, ...t, lignes: Math.max(1, Math.ceil(Math.ceil(duree) / t.colonnes)) });
}
