// Profil du client : socle installé, options actives, niveau d'accompagnement.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { DONNEES, PROFIL, VERSION_SOCLE } from './chemins.mjs';

const DEFAUT = { socle: null, options: [], charte: null, accompagnement: 'standard' };

export function lireProfil() {
  if (!existsSync(PROFIL)) return { ...DEFAUT };
  return { ...DEFAUT, ...JSON.parse(readFileSync(PROFIL, 'utf8')) };
}

export function ecrireProfil(modifs) {
  mkdirSync(DONNEES, { recursive: true });
  const profil = { ...lireProfil(), ...modifs };
  writeFileSync(PROFIL, JSON.stringify(profil, null, 2) + '\n');
  return profil;
}

export function marquerSocleInstalle() {
  return ecrireProfil({ socle: VERSION_SOCLE });
}
