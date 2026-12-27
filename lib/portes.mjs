// Les deux portes d'un film : le brief avant de fabriquer, le visionnage avant de livrer.
// Les deux appartiennent à la personne. La seconde exige un contrôle et une relecture sans écart bloquant,
// faits sur la version actuelle du film.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { empreinteControle, empreinteRelecture, mp4DuFilm } from './film.mjs';
import { journaliser, lireJournal } from './journal.mjs';

export const PORTES = { brief: 'brief', film: 'visionnage' };

const EMPREINTES = { controle: empreinteControle, relecture: empreinteRelecture };

/** État d'une vérification ('controle' ou 'relecture') : 'absente', 'perimee', 'ecarts' ou 'conforme'. */
export function etatVerification(film, type) {
  const dernier = lireJournal(film).filter((e) => e.type === type).pop();
  if (!dernier) return 'absente';
  if (dernier.empreinte !== EMPREINTES[type](film)) return 'perimee';
  return dernier.bloquants > 0 ? 'ecarts' : 'conforme';
}

const MANQUES = {
  controle: {
    absente: "Le film n'a pas été contrôlé.",
    perimee: 'Le film ou film.json a changé depuis le dernier contrôle.',
    ecarts: 'Le dernier contrôle a laissé des écarts bloquants.',
  },
  relecture: {
    absente: "La relecture à froid n'a pas été faite.",
    perimee: 'Le film, le brief ou les sources ont changé depuis la relecture à froid.',
    ecarts: 'La relecture à froid a laissé des écarts bloquants.',
  },
};

/** Ce qui manque avant de présenter le film à la personne. */
export function manques(film) {
  if (!existsSync(mp4DuFilm(film))) return ["film.mp4 n'existe pas encore."];
  return Object.entries(MANQUES).map(([type, textes]) => textes[etatVerification(film, type)]).filter(Boolean);
}

/** Dernière décision de chaque porte et nombre de refus de suite. */
export function etatPortes(film) {
  const etat = Object.fromEntries(Object.keys(PORTES).map((n) => [n, { decision: null, refusDeSuite: 0 }]));
  for (const e of lireJournal(film)) {
    if (e.type !== 'porte' || !etat[e.porte]) continue;
    const p = etat[e.porte];
    p.decision = e.decision;
    p.refusDeSuite = e.decision === 'refus' ? p.refusDeSuite + 1 : 0;
  }
  return etat;
}

function noterDansLeJournal(film, ligne) {
  const f = path.join(film, 'journal.md');
  if (!existsSync(f)) return;
  const md = readFileSync(f, 'utf8');
  // Sur Windows, le fichier peut avoir des fins de ligne \r\n : on garde les siennes.
  const nl = md.includes('\r\n') ? '\r\n' : '\n';
  const suite = /(\r?\n## Décisions\r?\n[\s\S]*?)(?=\r?\n## |$)/;
  writeFileSync(f, suite.test(md) ? md.replace(suite, (s) => `${s.trimEnd()}${nl}- ${ligne}${nl}`) : `${md.trimEnd()}${nl}${nl}## Décisions${nl}- ${ligne}${nl}`);
}

/** Enregistre la décision de la personne. Rend { message, arret }. */
export function decider(film, porte, decision, { motif = '', malgre = false } = {}) {
  if (!PORTES[porte]) throw new Error(`Porte inconnue « ${porte ?? ''} ». Portes : ${Object.keys(PORTES).join(', ')}.`);
  if (!['ok', 'refus'].includes(decision)) throw new Error('Décision attendue : ok ou refus.');
  const raison = motif.trim();
  if (decision === 'refus' && !raison) throw new Error('Un refus demande un motif en une ligne, dans les mots de la personne.');
  const manquants = porte === 'film' ? manques(film) : [];
  if (porte === 'film' && decision === 'ok') {
    if (etatPortes(film).brief.decision !== 'ok') throw new Error("Le brief n'est pas validé : enregistrer d'abord la porte brief.");
    if (!existsSync(mp4DuFilm(film))) throw new Error(manquants[0]);
    if (manquants.length && !malgre) {
      throw new Error(`Le film ne peut pas encore être livré :\n- ${manquants.join('\n- ')}\nSi la personne accepte quand même, enregistrer sa décision avec son motif et --malgre-ecarts.`);
    }
    if (manquants.length && !raison) throw new Error('Passer outre un écart demande le motif de la personne.');
  }
  journaliser(film, 'porte', { porte, decision, motif: raison || null, ...(manquants.length && decision === 'ok' ? { malgre_ecarts: true } : {}) });
  const nom = PORTES[porte];
  const jour = new Date().toISOString().slice(0, 10);
  noterDansLeJournal(film, `${jour}, ${nom} : ${decision === 'ok' ? 'validé' : 'refusé'} par la personne${raison ? ` (${raison})` : ''}`);
  const arret = decision === 'refus' && etatPortes(film)[porte].refusDeSuite >= 2;
  const message =
    decision === 'ok'
      ? `Porte « ${nom} » validée.`
      : arret
        ? `Deux refus de suite au ${nom} : s'arrêter, citer les deux motifs et demander à la personne ce qu'elle veut.`
        : `Porte « ${nom} » refusée : reprendre seulement ce que vise le motif.`;
  return { message, arret };
}
