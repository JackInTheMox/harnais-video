// Outils communs aux hooks : lecture de l'entrée, film visé par une commande, réponse à l'agent.
import path from 'node:path';
import { trouverFilm } from '../lib/film.mjs';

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
  return [...String(commande ?? '').matchAll(/"([^"]*)"|'([^']*)'|([^\s;&|<>]+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

/** Film visé par une commande : celui du dossier courant, sinon celui d'un chemin cité. */
export function filmDeLaCommande(commande, cwd) {
  const depart = path.resolve(cwd ?? '.');
  const ici = trouverFilm(depart);
  if (ici) return ici;
  for (const m of mots(commande)) {
    if (!/[\\/.]/.test(m) || m.startsWith('-')) continue;
    const film = trouverFilm(path.resolve(depart, m));
    if (film) return film;
  }
  return null;
}

/** Réponse d'un hook qui ajoute du contexte pour l'agent. */
export function contexte(evenement, texte) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: evenement, additionalContext: texte } }));
}
