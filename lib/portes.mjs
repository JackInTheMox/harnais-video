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

/** Empreinte de ce que la relecture à froid juge : les sources du film et le brief. */
export function empreinteRelecture(film) {
  const brief = path.join(film, 'brief.md');
  const sources = { ...empreinteSources(film), 'brief.md': existsSync(brief) ? createHash('sha256').update(readFileSync(brief)).digest('hex') : null };
  return createHash('sha256').update(JSON.stringify(sources)).digest('hex');
}

/** État de la relecture à froid pour la version actuelle du film : 'absente', 'perimee', 'ecarts' ou 'conforme'. */
export function etatRelecture(film) {
  const derniere = lireJournal(film).filter((e) => e.type === 'relecture').pop();
  if (!derniere) return 'absente';
  if (derniere.empreinte !== empreinteRelecture(film)) return 'perimee';
  return derniere.bloquants > 0 ? 'ecarts' : 'conforme';
}

const RELECTURE_REQUISE = {
  absente: "La relecture à froid n'a pas été faite : la lancer avant de présenter la porte 3 (skill relecture-a-froid).",
  perimee: 'Le film ou le brief a changé depuis la relecture à froid : la refaire avant de présenter la porte 3.',
  ecarts: 'La relecture à froid a laissé des écarts bloquants : les corriger, puis relire.',
};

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
export function decider(film, n, decision, { motif = '', par = 'client', malgreRelecture = false, auto = false } = {}) {
  if (!PORTES[n]) throw new Error('Porte inconnue : choisir 1, 2, 3 ou 4.');
  if (!['ok', 'refus'].includes(decision)) throw new Error('Décision inconnue : écrire ok ou refus.');
  if (decision === 'refus' && !motif.trim()) throw new Error('Un refus demande un motif en une ligne.');
  if (decision === 'ok' && n > 1 && !porteValidee(film, n - 1)) {
    throw new Error(`La porte ${n - 1} (${PORTES[n - 1].nom}) n'est pas validée : elle passe avant la porte ${n}.`);
  }
  // Porte 3 : l'animatique a d'abord été relue à froid, sur cette version du film.
  // La personne peut passer outre, en le disant : c'est sa décision, avec un motif.
  let outre = false;
  if (n === 3 && decision === 'ok') {
    const etat = etatRelecture(film);
    if (etat !== 'conforme') {
      if (!malgreRelecture) throw new Error(`${RELECTURE_REQUISE[etat]} Si la personne valide quand même, repasser la commande avec --malgre-relecture et son motif.`);
      if (!motif.trim()) throw new Error('Valider malgré la relecture demande un motif en une ligne.');
      outre = true;
    }
  }
  journaliser(film, 'porte', { porte: n, nom: PORTES[n].nom, decision, motif: motif.trim(), par, ...(outre ? { malgre_relecture: true } : {}), ...(auto ? { auto: true } : {}) });
  majJournalMd(film, n, decision, motif.trim(), auto ? 'le harnais (mode autonome)' : par);
  const refus = etatPortes(film)[n].refusDeSuite;
  if (decision === 'ok') return { arret: false, message: `Porte ${n} (${PORTES[n].nom}) validée${auto ? ' par le harnais (mode autonome)' : ''}.` };
  if (refus >= 2) {
    return {
      arret: true,
      message: `Deux refus de suite à la porte ${n} (${PORTES[n].nom}). Arrêt : remonter la question telle quelle, sans troisième essai.`,
    };
  }
  return { arret: false, message: `Porte ${n} (${PORTES[n].nom}) refusée. ${PORTES[n].retour}` };
}
