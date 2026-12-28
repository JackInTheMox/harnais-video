// Chemins et versions fixées du harnais. Aucun chemin propre à une machine ici.
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Racine du plugin (lecture seule une fois installé : ne jamais y écrire). */
export const RACINE = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

/** Dossier propre au client, conservé entre les mises à jour du plugin. */
export const DONNEES = process.env.HARNAIS_VIDEO_HOME || path.join(os.homedir(), '.harnais-video');

/** Dépendances Node du harnais (HyperFrames, Tone.js), installées par /harnais-video:installer. */
export const DEPS = path.join(DONNEES, 'deps');

export const PROFIL = path.join(DONNEES, 'profil.json');

/** Versions exactes : changer une version oblige à repasser les films de référence. */
export const VERSIONS = { hyperframes: '0.9.56', tone: '15.1.22', gsap: '3.15.0' };

export const VERSION_SOCLE = '0.13.0';

/** Node minimal exigé par HyperFrames. */
export const NODE_MIN = 22;

/** HyperFrames : pas de télémétrie, pas de mise à jour ni d'installation en arrière-plan. */
export const ENV_HYPERFRAMES = {
  HYPERFRAMES_NO_UPDATE_CHECK: '1',
  HYPERFRAMES_NO_AUTO_INSTALL: '1',
  HYPERFRAMES_NO_TELEMETRY: '1',
  HYPERFRAMES_SKIP_SKILLS: '1',
  DO_NOT_TRACK: '1',
};
