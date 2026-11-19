// Boucle 5 — correction mécanique du son : après le rendu final, si le volume ou le pic vrai sort des seuils,
// la piste audio est ramenée dans la norme par ffmpeg, sans solliciter l'agent. L'image n'est pas réencodée.
// Chaque essai repart de la piste d'origine ; le fichier n'est remplacé que si la mesure finale est conforme.
import { spawnSync } from 'node:child_process';
import { copyFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { SEUILS } from '../checks/seuils.mjs';
import { volume } from './mesures.mjs';

const CIBLE = (SEUILS.lufsMin + SEUILS.lufsMax) / 2;
const MARGE_PIC = 0.3; // sous le plafond, pour absorber l'encodage
export const ESSAIS_MAX = 4;

export function conforme({ lufs, picVrai }) {
  return Number.isFinite(lufs) && lufs >= SEUILS.lufsMin && lufs <= SEUILS.lufsMax && picVrai <= SEUILS.picVraiMax;
}

/**
 * Fonction pure : le réglage à essayer, d'après la mesure de la piste d'origine, puis d'après chaque essai.
 * Un réglage est { gain_dB, plafond_dB } ; plafond_dB vaut null tant qu'un simple gain suffit.
 * `origine` : mesure de la piste d'origine. `precedent` : { reglage, mesure } de l'essai d'avant, ou null.
 */
export function prochainReglage(origine, precedent = null) {
  const plafondVise = SEUILS.picVraiMax - MARGE_PIC;
  if (!precedent) {
    const horsVolume = origine.lufs < SEUILS.lufsMin || origine.lufs > SEUILS.lufsMax;
    const gain = horsVolume ? CIBLE - origine.lufs : 0;
    // Le gain seul suffit si le pic reste sous le plafond : la dynamique n'est pas touchée.
    return { gain_dB: gain, plafond_dB: origine.picVrai + gain > plafondVise ? plafondVise : null };
  }
  const { reglage, mesure } = precedent;
  let plafond = reglage.plafond_dB;
  if (mesure.picVrai > SEUILS.picVraiMax) {
    // Le pic dépasse encore : on pose un limiteur, ou on l'abaisse du dépassement constaté.
    plafond = (plafond ?? plafondVise) - (plafond === null ? 0 : mesure.picVrai - SEUILS.picVraiMax + MARGE_PIC);
  }
  // Le limiteur a mangé du volume, ou le gain était mal estimé : on rattrape l'écart à la cible.
  const gain = reglage.gain_dB + (mesure.lufs < SEUILS.lufsMin || mesure.lufs > SEUILS.lufsMax ? CIBLE - mesure.lufs : 0);
  return { gain_dB: gain, plafond_dB: plafond };
}

export function filtreAudio({ gain_dB, plafond_dB }) {
  const filtres = [`volume=${gain_dB.toFixed(2)}dB`];
  if (plafond_dB !== null) {
    // Limiteur à anticipation, calculé à 192 kHz pour tenir les pics entre les échantillons, puis retour à 48 kHz.
    const limite = Math.min(1, 10 ** (plafond_dB / 20)).toFixed(4);
    filtres.push('aresample=192000', `alimiter=limit=${limite}:level=false:attack=5:release=60`, 'aresample=48000');
  }
  return filtres.join(',');
}

/**
 * Corrige le son d'un MP4 si besoin. Rend { etat, avant, apres?, reglage?, essais }.
 * etat : 'conforme' (rien à faire), 'corrige', 'muet', ou 'echec' (le fichier est laissé tel quel).
 */
export function corrigerSon(mp4) {
  const avant = volume(mp4);
  if (!Number.isFinite(avant.lufs)) return { etat: 'muet', avant, essais: 0 };
  if (conforme(avant)) return { etat: 'conforme', avant, essais: 0 };
  const tmp = path.join(path.dirname(mp4), `.correction-${path.basename(mp4)}`);
  let precedent = null;
  try {
    for (let essai = 1; essai <= ESSAIS_MAX; essai++) {
      const reglage = prochainReglage(avant, precedent);
      const r = spawnSync(
        'ffmpeg',
        ['-hide_banner', '-v', 'error', '-y', '-i', mp4, '-map', '0:v:0', '-map', '0:a:0', '-c:v', 'copy', '-af', filtreAudio(reglage), '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', tmp],
        { encoding: 'utf8' },
      );
      if (r.status !== 0) return { etat: 'echec', avant, essais: essai, erreur: (r.stderr ?? '').trim().split('\n').pop() };
      const mesure = volume(tmp);
      if (conforme(mesure)) {
        copyFileSync(tmp, mp4);
        return { etat: 'corrige', avant, apres: mesure, reglage, essais: essai };
      }
      precedent = { reglage, mesure };
    }
    return { etat: 'echec', avant, apres: precedent.mesure, reglage: precedent.reglage, essais: ESSAIS_MAX };
  } finally {
    rmSync(tmp, { force: true });
  }
}

const fr = (n) => n.toFixed(1).replace('.', ',').replace('-', '−');

/** Une ligne lisible sur ce qui a été fait. */
export function resumeCorrection(c) {
  if (c.etat === 'conforme' || c.etat === 'muet') return null;
  const mesure = (m) => `${fr(m.lufs)} LUFS, pic ${fr(m.picVrai)} dBTP`;
  if (c.etat === 'corrige') {
    const moyen = c.reglage.plafond_dB === null ? `gain de ${fr(c.reglage.gain_dB)} dB` : `gain de ${fr(c.reglage.gain_dB)} dB et limiteur à ${fr(c.reglage.plafond_dB)} dBTP`;
    return `Son corrigé sans toucher à l'image : ${mesure(c.avant)} → ${mesure(c.apres)} (${moyen}).`;
  }
  return `Le son n'a pas pu être corrigé automatiquement (${mesure(c.avant)}${c.apres ? `, au mieux ${mesure(c.apres)}` : ''}) : régler le gain de sortie de audio/bande.js ou le mixage.`;
}
