// Boucle 2 — images clés : la page est chargée dans Chrome et inspectée aux coupes et le long du film,
// sans rendu complet. Mise en page, texte hors cadre ou superposé, contraste, temps de lecture.
import { chargerFilm } from '../lib/grille.mjs';
import { ecartsTextes } from '../lib/histoire.mjs';
import { hyperframes, lireJson } from '../lib/hyperframes.mjs';
import { sonAJour } from '../lib/rendre.mjs';
import { optionActive } from '../lib/options.mjs';
import { blocsDuFilm } from '../lib/sous-titres.mjs';
import { lireManifeste } from '../lib/voix.mjs';
import { preparer } from '../lib/preparer.mjs';
import { depuisHyperframes, ecart } from './analyse.mjs';

const NOMS = {
  lint: 'Code HyperFrames',
  runtime: 'Exécution de la page',
  layout: 'Mise en page et texte',
  motion: 'Mouvement',
  contrast: 'Contraste',
  craft: 'Lecture et rythme',
  audio: 'Son du film',
};

export async function controleImagesCles(film) {
  const ecarts = [];
  const passes = [];
  const lectures = [];
  const { look, timeline, harnais } = chargerFilm(film);
  preparer(film);
  try {
    await sonAJour(film);
  } catch (e) {
    ecarts.push(ecart('Bande-son', 'bloquant', `La bande-son n'a pas pu être calculée : ${e.message}`, { fichier: 'audio/bande.js' }));
  }

  const args = ['check', '.', '--json', '--at-transitions'];
  if (timeline.format.zone && timeline.format.zone !== 'standard') args.push('--safe-zone', timeline.format.zone);
  // Chaque sous-titre est inspecté au milieu de son affichage : hors cadre, contraste, texte recouvert.
  const blocs = optionActive('sous-titres') ? blocsDuFilm(timeline, harnais, lireManifeste(film), look) : [];
  if (blocs.length) args.push('--at', blocs.map((b) => ((b.debut + b.fin) / 2).toFixed(3)).join(','));
  try {
    const r = lireJson(hyperframes(args, { cwd: film }).stdout);
    for (const [cle, bloc] of Object.entries(r)) {
      if (cle === 'lint' || !bloc || typeof bloc !== 'object') continue;
      const constats = bloc.findings ?? bloc.issues;
      if (!Array.isArray(constats)) continue;
      const trouves = depuisHyperframes(constats, NOMS[cle] ?? cle);
      ecarts.push(...trouves);
      if (!trouves.some((e) => e.niveau === 'bloquant')) passes.push(`${NOMS[cle] ?? cle} : conforme`);
    }
  } catch (e) {
    ecarts.push(ecart('Images clés', 'bloquant', `L'inspection n'a pas pu tourner : ${e.message}`));
  }

  ecarts.push(...ecartsTextes(film));

  try {
    const s = lireJson(hyperframes(['snapshot', '.', '--review', '--json'], { cwd: film }).stdout);
    for (const p of s.contactSheets ?? []) lectures.push({ titre: 'Planche contact', chemin: p });
    if (s.outputDir) lectures.push({ titre: 'Images aux coupes et aux temps forts', chemin: s.outputDir });
  } catch (e) {
    ecarts.push(ecart('Planche contact', 'avertissement', `La planche n'a pas pu être produite : ${e.message}`));
  }
  return { ecarts, passes, lectures };
}
