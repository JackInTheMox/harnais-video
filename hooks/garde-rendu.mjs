#!/usr/bin/env node
// Boucle 1 — garde de pré-rendu. Se déclenche avant toute commande Bash.
// Un rendu ne part pas tant que le code a un écart bloquant ; le rendu final attend la porte 3.
// Le contrôle ne dépend pas de la mémoire de l'agent : c'est la commande de rendu qui le déclenche.
import path from 'node:path';
import { controler } from '../checks/controler.mjs';
import { porteValidee } from '../lib/portes.mjs';
import { analyserCommande, bloquer, lireEntree } from './commun.mjs';

const entree = await lireEntree();
if (entree.tool_name !== 'Bash') process.exit(0);
const rendu = analyserCommande(entree.tool_input?.command, entree.cwd);
if (!rendu) process.exit(0);

if (rendu.direct) {
  if (!rendu.film) process.exit(0); // rendu HyperFrames hors d'un film du harnais : pas notre affaire
  bloquer(
    'Rendu refusé : dans un film du harnais, ne pas appeler `hyperframes render` directement. ' +
      'Utiliser `node "<plugin>/lib/rendre.mjs" "<dossier du film>"` (ajouter --brouillon pour l\'animatique) : ' +
      'il prépare le film, recalcule la bande-son et impose le rendu reproductible.',
  );
}
if (!rendu.film) process.exit(0);

if (!rendu.brouillon && !porteValidee(rendu.film, 3)) {
  bloquer(
    'Rendu final refusé : la porte 3 (animatique) n\'est pas validée. ' +
      'Rendre d\'abord un brouillon (--brouillon), le montrer avec la planche contact, puis enregistrer la décision avec /harnais-video:porte. ' +
      'En mode autonome : `porte.mjs 3 auto`, qui la valide si les images clés et la relecture à froid sont au vert.',
  );
}

let r;
try {
  r = await controler('pre-rendu', rendu.film);
} catch (e) {
  bloquer(`Rendu refusé : la garde de pré-rendu n'a pas pu tourner (${e.message}).`);
}
if (r.bloquants > 0) {
  const lignes = r.ecarts
    .filter((e) => e.niveau === 'bloquant')
    .map((e) => {
      const f = e.fichier && path.isAbsolute(e.fichier) ? path.relative(rendu.film, e.fichier) : e.fichier;
      return `- ${e.controle} : ${e.message}${f ? ` (${f}${e.ligne ? `:${e.ligne}` : ''})` : ''}`;
    });
  bloquer(`Rendu refusé : ${r.bloquants} écart(s) bloquant(s) dans le code.\n${lignes.join('\n')}\nRapport : ${r.fichier}`);
}
process.exit(0);
