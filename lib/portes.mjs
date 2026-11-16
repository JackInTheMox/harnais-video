// Les quatre portes : l'humain valide avant que l'agent ne continue. Une décision à une porte
// est journalisée par cette commande, pas par un hook.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { journaliser, lireJournal } from './journal.mjs';

export const PORTES = {
  1: { nom: 'brief', retour: 'Reprendre les blocs vagues du brief, avec les questions posées.' },
  2: { nom: 'look', retour: 'Proposer trois nouvelles variantes de look qui tiennent compte du motif.' },
  3: { nom: 'animatique', retour: 'Reprendre seulement les scènes visées par le motif, dans la boucle des images clés.' },
  4: { nom: 'visionnage', retour: 'Corriger les scènes concernées, puis re-rendre ces scènes seulement.' },
};

/** Dernière décision connue pour chaque porte, et nombre de refus consécutifs. */
export function etatPortes(film) {
  const etat = {};
  for (const e of lireJournal(film)) {
    if (e.type !== 'porte') continue;
    const p = (etat[e.porte] ??= { decision: null, refusDeSuite: 0 });
    p.decision = e.decision;
    p.refusDeSuite = e.decision === 'refus' ? p.refusDeSuite + 1 : 0;
  }
  return etat;
}

export function porteValidee(film, n) {
  return etatPortes(film)[n]?.decision === 'ok';
}

/** Empreinte des sources d'un film : sert à repérer une retouche faite après la livraison. */
export function empreinteSources(film) {
  const fichiers = ['look.json', 'timeline.json', 'audio/bande.js'];
  const scenes = path.join(film, 'compositions');
  if (existsSync(scenes)) for (const n of readdirSync(scenes).sort()) fichiers.push(`compositions/${n}`);
  const empreintes = {};
  for (const f of fichiers) {
    const chemin = path.join(film, f);
    if (existsSync(chemin)) empreintes[f] = createHash('sha256').update(readFileSync(chemin)).digest('hex');
  }
  return empreintes;
}

function majJournalMd(film, n, decision, motif, par) {
  const f = path.join(film, 'journal.md');
  if (!existsSync(f)) return;
  let s = readFileSync(f, 'utf8');
  if (decision === 'ok') s = s.replace(/- Dernière porte franchie : .*/, `- Dernière porte franchie : ${n} (${PORTES[n].nom})`);
  const ligne = `- Porte ${n} (${PORTES[n].nom}) : ${decision === 'ok' ? 'validée' : 'refusée'} par ${par}${motif ? ` — ${motif}` : ''}`;
  // Ajout en fin de section : les décisions se lisent dans l'ordre où elles ont été prises.
  s = /\n## Écarts ouverts/.test(s) ? s.replace(/\n*\n## Écarts ouverts/, `\n${ligne}\n\n## Écarts ouverts`) : `${s.trimEnd()}\n${ligne}\n`;
  writeFileSync(f, s);
}

/**
 * Enregistre une décision. Rend { arret, message } : `arret` vaut true après deux refus de suite
 * à la même porte, l'agent doit alors remonter la question sans troisième essai.
 */
export function decider(film, n, decision, { motif = '', par = 'client' } = {}) {
  if (!PORTES[n]) throw new Error('Porte inconnue : choisir 1, 2, 3 ou 4.');
  if (!['ok', 'refus'].includes(decision)) throw new Error('Décision inconnue : écrire ok ou refus.');
  if (decision === 'refus' && !motif.trim()) throw new Error('Un refus demande un motif en une ligne.');
  if (decision === 'ok' && n > 1 && !porteValidee(film, n - 1)) {
    throw new Error(`La porte ${n - 1} (${PORTES[n - 1].nom}) n'est pas validée : elle passe avant la porte ${n}.`);
  }
  journaliser(film, 'porte', { porte: n, nom: PORTES[n].nom, decision, motif: motif.trim(), par });
  majJournalMd(film, n, decision, motif.trim(), par);
  const refus = etatPortes(film)[n].refusDeSuite;
  if (decision === 'ok') return { arret: false, message: `Porte ${n} (${PORTES[n].nom}) validée.` };
  if (refus >= 2) {
    return {
      arret: true,
      message: `Deux refus de suite à la porte ${n} (${PORTES[n].nom}). Arrêt : remonter la question telle quelle, sans troisième essai.`,
    };
  }
  return { arret: false, message: `Porte ${n} (${PORTES[n].nom}) refusée. ${PORTES[n].retour}` };
}
