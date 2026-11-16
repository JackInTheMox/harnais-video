// Outils communs aux hooks : lecture de l'entrée, reconnaissance des commandes de rendu.
import path from 'node:path';
import { trouverFilm } from '../lib/journal.mjs';

export async function lireEntree() {
  let brut = '';
  for await (const morceau of process.stdin) brut += morceau;
  try {
    return JSON.parse(brut || '{}');
  } catch {
    return {};
  }
}

/** Découpe une ligne de commande en mots, en respectant les guillemets. */
export function mots(commande) {
  return [...commande.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

/**
 * Analyse une commande Bash. Rend null si ce n'est pas un rendu, sinon
 * { direct, brouillon, film } : `direct` vaut true pour un `hyperframes render` hors du harnais.
 */
export function analyserCommande(commande, cwd) {
  if (!commande) return null;
  const m = mots(commande);
  const iRendre = m.findIndex((x) => /(^|[\\/])rendre\.mjs$/.test(x));
  if (iRendre >= 0) {
    const suite = m.slice(iRendre + 1);
    const fin = suite.findIndex((x) => ['&&', '||', ';', '|'].includes(x));
    const args = fin >= 0 ? suite.slice(0, fin) : suite;
    const cible = args.find((x) => !x.startsWith('--'));
    return {
      direct: false,
      brouillon: args.includes('--brouillon'),
      film: trouverFilm(path.resolve(cwd ?? '.', cible ?? '.')),
    };
  }
  if (/\bhyperframes(\.mjs)?\b["']?\s+(\S+\s+)*?render\b/.test(commande) || /\bhyperframes@\S+\s+render\b/.test(commande)) {
    return { direct: true, brouillon: false, film: trouverFilm(cwd ?? '.') };
  }
  return null;
}

/** Réponse d'un hook qui ajoute du contexte pour l'agent. */
export function contexte(evenement, texte) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: evenement, additionalContext: texte } }));
}

/** Blocage : le code 2 renvoie le message à l'agent comme raison du refus. */
export function bloquer(message) {
  process.stderr.write(message + '\n');
  process.exit(2);
}
