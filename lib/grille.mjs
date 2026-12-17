// Grille de temps côté Node : la même bibliothèque que celle chargée dans la page du film.
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { RACINE } from './chemins.mjs';

const require = createRequire(import.meta.url);
const { creerHarnais } = require(path.join(RACINE, 'gabarit', 'harnais', 'harnais.js'));

export const FORMATS = {
  '16:9': { largeur: 1920, hauteur: 1080, zone: 'standard' },
  '9:16': { largeur: 1080, hauteur: 1920, zone: 'reels' },
  '1:1': { largeur: 1080, hauteur: 1080, zone: 'standard' },
};

export function lireJsonFichier(fichier) {
  try {
    return JSON.parse(readFileSync(fichier, 'utf8'));
  } catch (e) {
    throw new Error(`${path.basename(fichier)} illisible : ${e.message}`);
  }
}

/** Charge look.json et timeline.json d'un film, et rend { look, timeline, harnais }. */
export function chargerFilm(film) {
  const look = lireJsonFichier(path.join(film, 'look.json'));
  const timeline = lireJsonFichier(path.join(film, 'timeline.json'));
  validerTimeline(timeline);
  // Lexique de l'habillage : il vaut pour tous les films de la marque ; celui du film l'emporte.
  const lexique = path.join(film, 'lexique.json');
  if (timeline.voix && existsSync(lexique)) timeline.voix.lexique = { ...lireJsonFichier(lexique), ...timeline.voix.lexique };
  return { look, timeline, harnais: creerHarnais({ look, timeline }) };
}

/** Refuse une timeline incomplète avec un message qui dit quoi corriger. */
export function validerTimeline(t) {
  const f = t.format ?? {};
  for (const cle of ['largeur', 'hauteur', 'ips']) {
    if (!Number.isFinite(f[cle]) || f[cle] <= 0) throw new Error(`timeline.json : format.${cle} manquant ou invalide.`);
  }
  if (!Number.isFinite(t.bpm) || t.bpm <= 0) throw new Error('timeline.json : bpm manquant ou invalide.');
  if (!Array.isArray(t.scenes) || t.scenes.length === 0) throw new Error('timeline.json : au moins une scène est requise.');
  const ids = new Set();
  for (const s of t.scenes) {
    if (!/^[a-z][a-z0-9-]*$/.test(s.id ?? '')) {
      throw new Error(`timeline.json : identifiant de scène invalide « ${s.id} » (minuscules, chiffres, tirets).`);
    }
    if (s.id === 'main') throw new Error('timeline.json : « main » est réservé à la composition racine.');
    if (s.id === 'sous-titres') throw new Error('timeline.json : « sous-titres » est réservé à la scène générée des sous-titres.');
    if (ids.has(s.id)) throw new Error(`timeline.json : scène « ${s.id} » déclarée deux fois.`);
    ids.add(s.id);
    if (!(Number.isFinite(s.debut_mesure) && Number.isFinite(s.fin_mesure) && s.fin_mesure > s.debut_mesure)) {
      throw new Error(`timeline.json : la scène « ${s.id} » doit avoir debut_mesure < fin_mesure.`);
    }
  }
}
