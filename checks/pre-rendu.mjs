// Boucle 1 — garde de pré-rendu : rien ne part au rendu tant que le code a un écart bloquant.
// Vérifie le déterminisme, les polices et les jetons du look, dans le code, sans rien rendre.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerFilm } from '../lib/grille.mjs';
import { hyperframes, lireJson } from '../lib/hyperframes.mjs';
import { preparer } from '../lib/preparer.mjs';
import { sonAJour } from '../lib/rendre.mjs';
import { analyserLook, analyserScene, depuisHyperframes, ecart } from './analyse.mjs';
import { controlePolices } from './polices.mjs';
import { controleSousTitres } from './sous-titres.mjs';
import { controleVoix } from './voix.mjs';

export async function controlePreRendu(film) {
  const ecarts = [];
  const passes = [];
  let charge;
  try {
    charge = chargerFilm(film);
    preparer(film);
    passes.push('timeline.json et look.json lisibles, scènes présentes');
  } catch (e) {
    return { ecarts: [ecart('Timeline', 'bloquant', e.message, { fichier: 'timeline.json' })], passes, lectures: [] };
  }

  const look = analyserLook(charge.look);
  ecarts.push(...look);
  if (look.length === 0) passes.push('polices admises');

  let propres = 0;
  for (const s of charge.timeline.scenes) {
    const rel = path.join('compositions', `${s.id}.html`);
    const trouves = analyserScene(readFileSync(path.join(film, rel), 'utf8'), rel);
    ecarts.push(...trouves);
    if (trouves.every((e) => e.niveau !== 'bloquant')) propres++;
  }
  if (propres === charge.timeline.scenes.length) passes.push('scènes sans horloge, réseau, couleur ni police en dur');

  const polices = controlePolices(film, charge.look, charge.timeline);
  ecarts.push(...polices.ecarts);
  passes.push(...polices.passes);

  // La bande-son doit exister avant le lint : un <audio> sans fichier donne un rendu muet.
  try {
    await sonAJour(film);
    const voix = controleVoix(film, charge.timeline, charge.harnais);
    ecarts.push(...voix.ecarts);
    passes.push(...voix.passes);
    const st = controleSousTitres(film, charge.timeline, charge.harnais, charge.look);
    ecarts.push(...st.ecarts);
    passes.push(...st.passes);
  } catch (e) {
    ecarts.push(ecart('Son', 'bloquant', `Le son n'a pas pu être préparé : ${e.message}`));
  }

  const bande = path.join(film, 'audio', 'bande.js');
  if (existsSync(bande) && /Math\.random\s*\(/.test(readFileSync(bande, 'utf8'))) {
    ecarts.push(ecart('Déterminisme', 'bloquant', 'Math.random dans la bande-son : la bande change à chaque rendu.', { fichier: 'audio/bande.js' }));
  }

  try {
    const lint = lireJson(hyperframes(['lint', '.', '--json'], { cwd: film }).stdout);
    const trouves = depuisHyperframes(lint.findings, 'Code HyperFrames');
    ecarts.push(...trouves);
    if (lint.errorCount === 0) passes.push('lint HyperFrames sans erreur');
  } catch (e) {
    ecarts.push(ecart('Code HyperFrames', 'bloquant', `Le lint n'a pas pu tourner : ${e.message}`));
  }
  return { ecarts, passes, lectures: [] };
}
