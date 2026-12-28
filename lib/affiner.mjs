#!/usr/bin/env node
// Affiner un film une cause à la fois : garder la version d'avant, la comparer à l'aveugle avec la nouvelle,
// vérifier que l'effet attendu est là, puis retenir celle que la personne préfère.
// Rien n'est jamais effacé : les deux versions restent dans versions/.
// Usage : node lib/affiner.mjs garder "le défaut visé" --effet "la question qui le vérifiera" [--film <dossier>]
//         node lib/affiner.mjs comparer [--film <dossier>]                    fabrique comparaison/A.mp4 et B.mp4
//         node lib/affiner.mjs juger [--film <dossier>]                       pose la question à un juge isolé et enregistre l'effet
//         node lib/affiner.mjs effet <A|B|egal|inconnu> [--film <dossier>]    réponse obtenue autrement
//         node lib/affiner.mjs choisir <A|B|egal> ["motif"] [--film <dossier>]
// Code de sortie : 0 enregistré, 3 la boucle s'arrête, 1 erreur.
import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { AUCUN_FILM, empreinteControle, empreinteFichier, empreinteRelecture, mp4DuFilm, trouverFilm } from './film.mjs';
import { journaliser, lireJournal } from './journal.mjs';
import { juger } from './juge.mjs';
import { LEGENDE, planchesMouvement } from './mouvement.mjs';
import { planches } from './planches.mjs';
import { manques } from './portes.mjs';

const fichierEtat = (film) => path.join(film, 'logs', 'affinage.json');
const versions = (film) => path.join(film, 'versions');
// Le travail sans les images intermédiaires ni les caches.
const GARDES = ['film.mp4', 'film.json', 'atelier'];
const IGNORES = new Set(['tmp', 'node_modules', 'renders']);
const utile = (source) => !path.basename(source).startsWith('.') && !IGNORES.has(path.basename(source));

function lireEtat(film) {
  if (!existsSync(fichierEtat(film))) throw new Error("Aucun tour en cours : lancer d'abord « affiner.mjs garder ».");
  return JSON.parse(readFileSync(fichierEtat(film), 'utf8'));
}

function ecrireEtat(film, etat) {
  mkdirSync(path.join(film, 'logs'), { recursive: true });
  writeFileSync(fichierEtat(film), JSON.stringify(etat, null, 2) + '\n');
}

/** Copie la version actuelle dans versions/N. Rend N. */
function ranger(film) {
  mkdirSync(versions(film), { recursive: true });
  const n = 1 + Math.max(0, ...readdirSync(versions(film)).map((d) => Number(d)).filter(Number.isInteger));
  copier(film, path.join(versions(film), String(n)));
  return n;
}

function copier(de, vers) {
  mkdirSync(vers, { recursive: true });
  for (const nom of GARDES) {
    const source = path.join(de, nom);
    if (existsSync(source)) cpSync(source, path.join(vers, nom), { recursive: true, filter: utile });
  }
}

/** Avant un tour : met de côté la version actuelle, note le défaut visé et la question qui dira s'il est corrigé. */
export function garder(film, defaut, effet) {
  const vise = String(defaut ?? '').trim();
  const question = String(effet ?? '').trim();
  if (!vise) throw new Error('Dire en une ligne le défaut visé par ce tour. Un seul.');
  if (!question) throw new Error("Dire avec --effet comment on saura que c'est mieux : une question sur ce que le spectateur perçoit, à poser devant les deux versions. Si aucune question ne convient, choisir un autre changement.");
  if (!existsSync(mp4DuFilm(film))) throw new Error("film.mp4 n'existe pas encore : rien à affiner.");
  if (existsSync(fichierEtat(film)) && !lireEtat(film).choix) throw new Error('Un tour est déjà en cours : le comparer et enregistrer le choix avant d’en ouvrir un autre.');
  const avant = ranger(film);
  ecrireEtat(film, { defaut: vise, effet: question, avant });
  return avant;
}

/** Après la retouche : fabrique deux films dans un ordre tiré au sort. Refuse une version non contrôlée ou non relue. */
export function comparer(film, { tirage = randomInt(2) } = {}) {
  const etat = lireEtat(film);
  if (etat.choix) throw new Error('Ce tour est terminé : « affiner.mjs garder » en ouvre un autre.');
  const avant = path.join(versions(film), String(etat.avant), 'film.mp4');
  if (empreinteFichier(avant) === empreinteFichier(mp4DuFilm(film))) throw new Error("Le film n'a pas changé depuis le début du tour.");
  const manquants = manques(film);
  if (manquants.length) throw new Error(`La nouvelle version n'est pas prête à être montrée :\n- ${manquants.join('\n- ')}`);
  const dossier = path.join(film, 'comparaison');
  mkdirSync(dossier, { recursive: true });
  const ordre = tirage ? ['avant', 'apres'] : ['apres', 'avant'];
  ['A', 'B'].forEach((lettre, i) => {
    const source = ordre[i] === 'avant' ? avant : mp4DuFilm(film);
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', source, '-map', '0', '-c', 'copy', '-map_metadata', '-1', '-movflags', '+faststart', path.join(dossier, `${lettre}.mp4`)], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`Comparaison impossible : ${r.stderr || r.error?.message}`);
  });
  ecrireEtat(film, { ...etat, apres: ranger(film), cle: { A: ordre[0], B: ordre[1] } });
  return dossier;
}

/** Remet en place la version d'avant, avec ses vérifications déjà passées. */
function retablir(film, n) {
  copier(path.join(versions(film), String(n)), film);
  const journal = lireJournal(film);
  for (const [type, empreinte] of [['controle', empreinteControle(film)], ['relecture', empreinteRelecture(film)]]) {
    const { ts, harnais, ...ancien } = journal.findLast((e) => e.type === type && e.empreinte === empreinte) ?? {};
    if (ancien.type) journaliser(film, type, { ...ancien, retablie: true });
  }
}

/** L'effet attendu est-il là ? Réponse d'un agent neuf qui ne sait pas laquelle est la nouvelle. Rend oui, non ou inconnu. */
export function verifierEffet(film, reponse) {
  const etat = lireEtat(film);
  if (!etat.cle) throw new Error("Rien à vérifier : lancer d'abord « affiner.mjs comparer ».");
  if (etat.choix) throw new Error('Ce tour est terminé.');
  const mot = String(reponse ?? '').trim();
  const version = etat.cle[mot.toUpperCase()];
  if (!version && !['egal', 'inconnu'].includes(mot.toLowerCase())) throw new Error('Réponse attendue : A, B, egal ou inconnu.');
  const obtenu = mot.toLowerCase() === 'inconnu' ? 'inconnu' : version === 'apres' ? 'oui' : 'non';
  ecrireEtat(film, { ...etat, obtenu });
  return obtenu;
}

/** Fonction pure : la consigne du juge. Elle ne dit ni ce qui a changé, ni laquelle est la nouvelle. */
export const consigneJuge = (question) => `# Comparer deux versions d'un film

L'ordre A et B est tiré au hasard. Ne supposez pas que l'une est la nouvelle.

1. Ouvrez toutes les planches \`A-…\`, puis \`B-…\` : une image par seconde, de gauche à droite puis de haut en bas. Une case grise unie, à la fin, est vide.
2. Ouvrez ensuite \`mouvement-A-…\` et \`mouvement-B-…\` : les mêmes films, une case par seconde. ${LEGENDE}
3. Répondez à cette question : ${question}

« egal » est une bonne réponse si la différence ne changerait rien pour un spectateur. Répondez « inconnu » si la question porte sur le son ou la fluidité, que des images fixes ne montrent pas.

Écrivez \`reponse.json\` : { "reponse": "A, B, egal ou inconnu", "instant_s": 0, "raison": "ce que vous voyez" }
`;

/** Pose la question de l'effet à un juge isolé, puis enregistre sa réponse. Rend { obtenu, reponse }. */
export function jugerEffet(film, options) {
  const etat = lireEtat(film);
  if (!etat.cle) throw new Error("Rien à juger : lancer d'abord « affiner.mjs comparer ».");
  const dossier = path.join(film, 'comparaison', 'juge');
  rmSync(dossier, { recursive: true, force: true });
  mkdirSync(dossier, { recursive: true });
  for (const v of ['A', 'B']) planches(path.join(film, 'comparaison', `${v}.mp4`), path.join(dossier, `${v}-%02d.jpg`), { pas: 1, colonnes: 3, lignes: 4, largeur: 640 });
  for (const v of ['A', 'B']) planchesMouvement(path.join(film, 'comparaison', `${v}.mp4`), dossier, `mouvement-${v}`);
  writeFileSync(path.join(dossier, 'consigne.md'), consigneJuge(etat.effet));
  const reponse = juger(dossier, { delai: Math.max(5, readdirSync(dossier).length / 4) * 60 * 1000, ...options }).json;
  if (!reponse?.reponse) throw new Error('Réponse illisible : relancer « affiner.mjs juger ».');
  return { obtenu: verifierEffet(film, reponse.reponse), reponse };
}

/** Enregistre le choix de la personne. Rend { retenu, message, arret }. */
export function choisir(film, choix, motif = '') {
  const etat = lireEtat(film);
  if (!etat.cle) throw new Error("Rien à choisir : lancer d'abord « affiner.mjs comparer ».");
  if (etat.choix) throw new Error('Le choix de ce tour est déjà enregistré.');
  if (!etat.obtenu) throw new Error("L'effet attendu n'a pas été vérifié : lancer d'abord « affiner.mjs juger ».");
  const reponse = String(choix ?? '').toLowerCase() === 'egal' ? 'egal' : String(choix ?? '').toUpperCase();
  if (!['A', 'B', 'egal'].includes(reponse)) throw new Error('Choix attendu : A, B ou egal.');
  const retenu = reponse === 'egal' ? 'egal' : etat.cle[reponse];
  if (retenu === 'avant') retablir(film, etat.avant);
  ecrireEtat(film, { ...etat, choix: reponse });
  // Au journal : le sort du tour, jamais le défaut ni le motif, qui parlent du contenu.
  journaliser(film, 'affinage', { retenu, effet: etat.obtenu });
  const cle = `A était la version ${etat.cle.A === 'avant' ? "d'avant" : "d'après"}, B celle ${etat.cle.B === 'avant' ? "d'avant" : "d'après"}.`;
  const suite = {
    apres: 'La nouvelle version est gardée. Un autre tour est possible, sur un autre défaut.',
    avant: "La version d'avant est remise en place. La boucle s'arrête : demander à la personne ce qui a été perdu.",
    egal: "La personne ne voit pas de différence : la boucle s'arrête. Ce qui reste à gagner n'est pas dans la finition, regarder l'histoire et la durée.",
  }[retenu];
  const lecon = {
    oui: retenu === 'apres' ? "L'effet attendu est là, et il plaît." : "L'effet attendu est là, mais il n'a pas fait préférer la version : ce n'était pas ce qui comptait.",
    non: retenu === 'apres' ? "L'effet attendu n'est pas là : la version plaît pour une autre raison. La demander et la noter." : "L'effet attendu n'est pas là : le changement n'a pas fait ce qu'il promettait.",
    inconnu: "L'effet attendu n'a pas pu être vérifié : le demander à la personne, maintenant qu'elle a choisi.",
  }[etat.obtenu];
  return { retenu, effet: etat.obtenu, message: `${cle}\n${suite}\n${lecon}${motif ? `\nMotif à noter dans journal.md : ${motif}` : ''}`, arret: retenu !== 'apres' };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const option = (nom) => {
    const i = args.indexOf(nom);
    return i < 0 ? undefined : args.splice(i, 2)[1];
  };
  const dossier = option('--film') ?? '.';
  const effet = option('--effet');
  const [action, ...reste] = args;
  try {
    const film = trouverFilm(dossier);
    if (!film) throw new Error(AUCUN_FILM);
    if (action === 'garder') console.log(`Version actuelle gardée dans versions/${garder(film, reste.join(' '), effet)}. Corriger maintenant ce seul défaut.`);
    else if (action === 'comparer') {
      console.log(`À montrer à la personne : A.mp4 et B.mp4, dans ${comparer(film)}\nNe pas lui dire laquelle est la nouvelle, ni ce qui a changé.`);
      console.log('Puis, avant de les montrer : affiner.mjs juger');
    } else if (action === 'juger') {
      const { obtenu, reponse } = jugerEffet(film);
      console.log(`Effet attendu : ${obtenu}. ${reponse.raison ?? ''}\nNe pas le dire à la personne avant son choix.`);
    } else if (action === 'effet') console.log(`Effet attendu : ${verifierEffet(film, reste[0])}. Ne pas le dire à la personne avant son choix.`);
    else if (action === 'choisir') {
      const r = choisir(film, reste[0], reste.slice(1).join(' '));
      console.log(r.message);
      process.exit(r.arret ? 3 : 0);
    } else throw new Error('Action inconnue. Actions : garder, comparer, juger, effet, choisir.');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
