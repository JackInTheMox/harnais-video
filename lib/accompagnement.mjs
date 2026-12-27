#!/usr/bin/env node
// Niveau d'accompagnement : guidé, standard ou autonome. C'est un réglage, pas une installation.
// Il vaut pour tous les films (profil.json) ; un film peut le fixer pour lui seul ("accompagnement" dans timeline.json).
//
// En mode autonome, deux portes deviennent des contrôles automatiques :
//   - porte 2 (look) : l'agent choisit la variante et écrit pourquoi, une fois l'histoire jugée ;
//   - porte 3 (animatique) : le harnais la valide si les images clés et la relecture à froid sont sans écart bloquant.
// La porte 1 (le brief : la commande) et la porte 4 (le visionnage : le ressenti) restent à la personne, dans tous les modes.
//
// Usage : node lib/accompagnement.mjs etat [dossier-du-film]
//         node lib/accompagnement.mjs regler <guide|standard|autonome>
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { lireJournal, trouverFilm } from './journal.mjs';
import { decider, empreinteRelecture, etatHistoire, etatRelecture, HISTOIRE_REQUISE, porteValidee, PORTES } from './portes.mjs';
import { ecrireProfil, lireProfil } from './profil.mjs';

export const MODES = {
  guide: {
    titre: 'guidé',
    portes: [],
    consigne:
      "Mode guidé : avant chaque étape, dire en deux phrases ce qui va être fait et pourquoi ; expliquer chaque écart du rapport en mots simples (ce que c'est, ce que ça change à l'image ou au son, comment il est corrigé). Les quatre portes sont présentées à la personne.",
  },
  standard: {
    titre: 'standard',
    portes: [],
    consigne: 'Mode standard : travailler seul entre les portes ; les quatre portes sont présentées à la personne.',
  },
  autonome: {
    titre: 'autonome',
    portes: [2, 3],
    consigne:
      "Mode autonome : après la porte 1, enchaîner sans s'arrêter jusqu'au rendu final contrôlé. Les portes 2 (look) et 3 (animatique) se valident par la commande porte avec la décision « auto », jamais « ok ». Les portes 1 (brief) et 4 (visionnage) restent à la personne. Le budget et les arrêts ne changent pas.",
  },
};

/** Ramène « guidé », « Guide », « AUTONOME » au nom du mode, ou rend null. */
export function nomDeMode(texte) {
  const nom = String(texte ?? '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return MODES[nom] ? nom : null;
}

/** Mode en vigueur : celui du film s'il en fixe un, sinon celui du profil, sinon standard. */
export function modeAccompagnement(film = null, profil = lireProfil()) {
  let duFilm = null;
  if (film) {
    try {
      duFilm = nomDeMode(JSON.parse(readFileSync(path.join(film, 'timeline.json'), 'utf8')).accompagnement);
    } catch {}
  }
  const nom = duFilm ?? nomDeMode(profil.accompagnement) ?? 'standard';
  return { nom, ...MODES[nom], source: duFilm ? 'film' : 'profil' };
}

/** Ce qui manque pour que le harnais valide seul la porte `n`. Liste vide : rien ne manque. */
export function manquesPorteAuto(film, n, { motif = '', mode = modeAccompagnement(film) } = {}) {
  if (mode.nom !== 'autonome') {
    return [`Le mode d'accompagnement est « ${mode.titre} » : la porte ${n} se présente à la personne. La décision « auto » n'existe qu'en mode autonome.`];
  }
  if (!mode.portes.includes(n)) {
    return [`La porte ${n} (${PORTES[n]?.nom ?? 'inconnue'}) reste à la personne, même en mode autonome : la lui présenter et enregistrer sa réponse (ok ou refus).`];
  }
  const manques = [];
  if (!porteValidee(film, n - 1)) manques.push(`La porte ${n - 1} (${PORTES[n - 1].nom}) n'est pas validée.`);
  if (n === 2) {
    const histoire = etatHistoire(film);
    if (histoire !== 'conforme') manques.push(HISTOIRE_REQUISE[histoire]);
    if (!existsSync(path.join(film, 'look.json'))) manques.push('look.json manque.');
    if (motif.trim().length < 20) manques.push('Écrire en une phrase pourquoi ce look répond au brief (il sera montré à la personne au visionnage).');
  }
  if (n === 3) {
    const empreinte = empreinteRelecture(film);
    const controle = lireJournal(film).filter((e) => e.type === 'controle' && e.etape === 'images-cles').pop();
    if (!controle) manques.push("Le contrôle des images clés n'a pas été lancé.");
    else if (controle.empreinte !== empreinte) manques.push('Le film a changé depuis le dernier contrôle des images clés : le relancer.');
    else if (controle.bloquants > 0) manques.push(`Le contrôle des images clés laisse ${controle.bloquants} écart(s) bloquant(s).`);
    const relecture = etatRelecture(film);
    if (relecture === 'absente') manques.push("La relecture à froid n'a pas été faite.");
    if (relecture === 'perimee') manques.push('Le film ou le brief a changé depuis la relecture à froid : la refaire.');
    if (relecture === 'ecarts') manques.push('La relecture à froid a laissé des écarts bloquants : les corriger, puis relire.');
  }
  return manques;
}

/** Valide une porte sans la personne, si le mode le permet et que les contrôles sont au vert. */
export function validerAuto(film, n, { motif = '' } = {}) {
  const manques = manquesPorteAuto(film, n, { motif });
  if (manques.length) throw new Error(`Porte ${n} non validée automatiquement.\n- ${manques.join('\n- ')}`);
  const raison = n === 3 ? motif.trim() || 'images clés et relecture à froid sans écart bloquant' : motif.trim();
  return decider(film, n, 'ok', { motif: raison, par: 'harnais', auto: true });
}

/** Décisions prises sans la personne dans ce film : à lui montrer à la porte 4. */
export function decisionsAutomatiques(film) {
  const journal = lireJournal(film);
  const decisions = journal.filter((e) => e.type === 'porte' && e.auto).map((e) => ({ porte: e.porte, nom: e.nom, motif: e.motif, ts: e.ts }));
  const relecture = journal.filter((e) => e.type === 'relecture').pop();
  return { decisions, avertissementsRelecture: relecture?.avertissements ?? 0 };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [action, valeur] = process.argv.slice(2);
  if (action === 'regler') {
    const nom = nomDeMode(valeur);
    if (!nom) {
      console.error(`Mode inconnu « ${valeur ?? ''} ». Modes : guide, standard, autonome.`);
      process.exit(1);
    }
    ecrireProfil({ accompagnement: nom });
    console.log(`Accompagnement : ${MODES[nom].titre}.\n${MODES[nom].consigne}`);
  } else if (action === 'etat' || !action) {
    const film = trouverFilm(valeur ?? '.');
    const mode = modeAccompagnement(film);
    console.log(`Accompagnement : ${mode.titre}${mode.source === 'film' ? ' (fixé par ce film)' : ''}.\n${mode.consigne}`);
    if (film) {
      const { decisions, avertissementsRelecture } = decisionsAutomatiques(film);
      if (decisions.length) {
        console.log('\nDécisions prises sans la personne, à lui montrer au visionnage (porte 4) :');
        for (const d of decisions) console.log(`- Porte ${d.porte} (${d.nom}) : ${d.motif}`);
        const retenue = path.join(film, 'histoire.json');
        if (existsSync(retenue)) console.log(`- Histoire retenue après jugement à l'aveugle : « ${JSON.parse(readFileSync(retenue, 'utf8')).nom} ».`);
        if (avertissementsRelecture) console.log(`- Relecture à froid : ${avertissementsRelecture} remarque(s) non bloquante(s), dans reports/relecture/.`);
      }
    }
  } else {
    console.error('Action inconnue. Actions : etat, regler.');
    process.exit(1);
  }
}
