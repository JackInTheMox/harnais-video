#!/usr/bin/env node
// Boucle 4 — après un rendu final : tous les contrôles image et son, puis le rapport d'écarts
// remis à l'agent. Après un brouillon : rappel de la porte 3.
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { controler } from '../checks/controler.mjs';
import { analyserCommande, contexte, lireEntree } from './commun.mjs';

const entree = await lireEntree();
if (entree.tool_name !== 'Bash') process.exit(0);
const rendu = analyserCommande(entree.tool_input?.command, entree.cwd);
if (!rendu || rendu.direct || !rendu.film) process.exit(0);

const mp4 = path.join(rendu.film, 'renders', rendu.brouillon ? 'brouillon.mp4' : 'final.mp4');
// Le rendu vient d'avoir lieu : on ne contrôle pas un ancien fichier après un rendu échoué.
if (!existsSync(mp4) || Date.now() - statSync(mp4).mtimeMs > 10 * 60 * 1000) process.exit(0);

if (rendu.brouillon) {
  contexte(
    'PostToolUse',
    `Brouillon rendu : ${mp4}. Avant la porte 3, lancer le contrôle des images clés, montrer à la personne la planche contact et ce brouillon, puis enregistrer sa décision avec /harnais-video:porte.`,
  );
  process.exit(0);
}

try {
  const r = await controler('rendu-complet', rendu.film);
  const suite =
    r.bloquants > 0
      ? 'Corriger les écarts bloquants (une correction mécanique d\'abord si elle existe), re-rendre, et ne pas présenter le film à la porte 4 avant.'
      : 'Aucun écart bloquant : le film peut être présenté à la porte 4 (visionnage final).';
  contexte('PostToolUse', `${r.texte}\nRapport : ${r.fichier}\n${suite}`);
} catch (e) {
  contexte('PostToolUse', `Le contrôle du rendu complet n'a pas pu tourner : ${e.message}`);
}
process.exit(0);
