#!/usr/bin/env node
// Boucle 3 — relecture à froid : avant la porte 3, un sous-agent qui n'a pas vu le code relit
// la planche contact contre le brief. Ce script prépare son dossier (le brief, les planches, la consigne,
// rien d'autre), puis enregistre sa réponse comme un rapport d'écarts.
// Usage : node lib/relecture.mjs preparer [dossier-du-film]
//         node lib/relecture.mjs enregistrer [dossier-du-film]     (lit reports/relecture/reponse.json)
// Code de sortie : 0 sans écart bloquant, 2 avec au moins un écart bloquant, 1 si l'étape n'a pas pu tourner.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ecart } from '../checks/analyse.mjs';
import { ecrireRapport } from '../checks/rapport.mjs';
import { chargerFilm } from './grille.mjs';
import { hyperframes, lireJson } from './hyperframes.mjs';
import { journaliser, trouverFilm } from './journal.mjs';
import { empreinteRelecture, etatRelecture } from './portes.mjs';

export { empreinteRelecture, etatRelecture };
import { preparer } from './preparer.mjs';

export const dossierRelecture = (film) => path.join(film, 'reports', 'relecture');

/** Fonction pure : la consigne remise au relecteur. */
export function redigerConsigne({ format, duree, scenes, planches }) {
  return `# Relecture à froid

Vous relisez un film court que vous n'avez pas fabriqué. Vous n'avez que ce dossier : le brief de la personne
qui a commandé le film, et des planches d'images tirées du film. Ne lisez aucun autre fichier.

## Le film

- Format : ${format.largeur}×${format.hauteur}, ${duree.toFixed(1).replace('.', ',')} s.
- Scènes, dans l'ordre : ${scenes.map((s) => `${s.id} (${s.debut.toFixed(1).replace('.', ',')} s à ${s.fin.toFixed(1).replace('.', ',')} s)`).join(' ; ')}.

## À ouvrir

- \`brief.md\` : la demande. Les blocs 2 (l'idée), 5 (le contenu à montrer) et 7 (ce que la personne ne veut pas) comptent le plus.
${planches.map((p) => `- \`${p.fichier}\` : ${p.role}`).join('\n')}

Ouvrez chaque image. Ne déduisez rien que vous n'ayez vu.

## Ce que vous cherchez

Pour chaque scène, comparez ce que vous voyez à ce que le brief demande.

| Question | Gravité si la réponse est non |
|---|---|
| Tout le contenu demandé au bloc 5 apparaît-il, sans faute et sans rien d'inventé ? | bloquant |
| Rien de ce que le bloc 7 refuse n'apparaît-il ? | bloquant |
| L'idée du bloc 2 est-elle ce qu'on retient du film ? | bloquant |
| Tout le texte est-il lisible sur la planche à la taille d'un téléphone ? | bloquant |
| Aucun texte n'est-il coupé, recouvert ou collé au bord ? | bloquant |
| Chaque image a-t-elle un élément dominant, des alignements nets, de l'air ? | avertissement |
| Le style correspond-il au bloc 4 ? | avertissement |
| Autour de chaque coupe, la première image de la scène suivante montre-t-elle déjà quelque chose ? | avertissement |

Vous jugez des images fixes : ne dites rien du mouvement, de la musique ni de la voix.
Un écart doit citer ce que vous voyez sur une image précise. Sans image à citer, ce n'est pas un écart.
Ne proposez pas de correction de code : vous ne l'avez pas vu. Dites ce qui ne va pas, pas comment le réparer.

## Votre réponse

Écrivez \`reponse.json\` dans ce dossier, et rien d'autre :

\`\`\`json
{
  "images_lues": ["review-beats.jpg"],
  "retenu": "Ce que vous retenez du film, en une phrase, avant de relire le brief.",
  "ecarts": [
    { "scene": "identifiant de la scène", "image": "review-beats.jpg", "gravite": "bloquant", "constat": "Ce que vous voyez.", "attendu": "Ce que le brief demande." }
  ]
}
\`\`\`

\`images_lues\` liste toutes les images que vous avez réellement ouvertes. S'il n'y a aucun écart, \`ecarts\` est une liste vide.
`;
}

const ROLES = [
  [/^review-beats/, "une image par scène et par temps fort : la vue d'ensemble"],
  [/^review-seam/, 'cinq images autour d\'une coupe : la continuité'],
  [/^review-phone/, "le film à la taille d'un téléphone : la lisibilité réelle"],
];

/** Prépare le dossier du relecteur. Rend { dossier, planches }. */
export function preparerRelecture(film) {
  if (!existsSync(path.join(film, 'brief.md'))) throw new Error('Ce film n\'a pas de brief.md : la relecture compare les images au brief.');
  const { timeline, harnais } = chargerFilm(film);
  preparer(film);
  const s = lireJson(hyperframes(['snapshot', '.', '--review', '--json'], { cwd: film }).stdout);
  const feuilles = (s.contactSheets ?? []).map((p) => (path.isAbsolute(p) ? p : path.join(film, p))).filter((p) => existsSync(p));
  if (feuilles.length === 0) throw new Error("Les planches n'ont pas pu être produites.");
  const dossier = dossierRelecture(film);
  rmSync(dossier, { recursive: true, force: true });
  mkdirSync(dossier, { recursive: true });
  copyFileSync(path.join(film, 'brief.md'), path.join(dossier, 'brief.md'));
  const planches = feuilles.map((p) => {
    const fichier = path.basename(p);
    copyFileSync(p, path.join(dossier, fichier));
    return { fichier, role: ROLES.find(([m]) => m.test(fichier))?.[1] ?? 'planche' };
  });
  const scenes = timeline.scenes.map((sc) => {
    const g = harnais.scene(sc.id);
    return { id: sc.id, debut: g.debut, fin: g.debut + g.duree };
  });
  writeFileSync(path.join(dossier, 'consigne.md'), redigerConsigne({ format: timeline.format, duree: harnais.duree, scenes, planches }));
  writeFileSync(path.join(dossier, 'etat.json'), JSON.stringify({ empreinte: empreinteRelecture(film), planches: planches.map((p) => p.fichier) }, null, 2) + '\n');
  return { dossier, planches };
}

/**
 * Fonction pure : transforme la réponse du relecteur en écarts.
 * Une réponse mal formée, ou qui n'a pas ouvert toutes les planches, est elle-même un écart bloquant.
 */
export function lireReponse(reponse, { planches, scenes }) {
  const ecarts = [];
  const passes = [];
  if (!reponse || typeof reponse !== 'object' || !Array.isArray(reponse.ecarts) || !Array.isArray(reponse.images_lues)) {
    return { ecarts: [ecart('Relecture à froid', 'bloquant', 'La réponse du relecteur est illisible (il faut "images_lues" et "ecarts") : relancer la relecture.')], passes };
  }
  const lues = new Set(reponse.images_lues.map((i) => path.basename(String(i))));
  const oubliees = planches.filter((p) => !lues.has(p));
  if (oubliees.length) {
    ecarts.push(ecart('Relecture à froid', 'bloquant', `Le relecteur n'a pas ouvert ${oubliees.map((p) => `\`${p}\``).join(', ')} : relancer la relecture.`));
  }
  for (const e of reponse.ecarts) {
    const constat = String(e?.constat ?? '').trim();
    if (!constat) continue;
    const scene = scenes.includes(e.scene) ? e.scene : null;
    const niveau = e.gravite === 'bloquant' ? 'bloquant' : 'avertissement';
    const attendu = String(e.attendu ?? '').trim();
    ecarts.push(
      ecart('Relecture à froid', niveau, `${scene ? `Scène « ${scene} »` : 'Film'}${e.image ? ` (${path.basename(String(e.image))})` : ''} : ${constat}${attendu ? ` Attendu : ${attendu}` : ''}`, {
        fichier: scene ? `compositions/${scene}.html` : undefined,
        scene,
      }),
    );
  }
  if (!ecarts.some((e) => e.niveau === 'bloquant')) passes.push(`relecture à froid : ${lues.size} planche(s) relues contre le brief, sans écart bloquant`);
  return { ecarts, passes };
}

/** Enregistre la réponse du relecteur : rapport d'écarts et journal. */
export function enregistrerRelecture(film) {
  const dossier = dossierRelecture(film);
  const fichierEtat = path.join(dossier, 'etat.json');
  if (!existsSync(fichierEtat)) throw new Error('Aucune relecture préparée : lancer d\'abord « relecture.mjs preparer ».');
  const etat = JSON.parse(readFileSync(fichierEtat, 'utf8'));
  if (etat.empreinte !== empreinteRelecture(film)) {
    throw new Error('Le film ou le brief a changé depuis la préparation : les planches ne sont plus à jour. Relancer « relecture.mjs preparer », puis la relecture.');
  }
  const fichierReponse = path.join(dossier, 'reponse.json');
  if (!existsSync(fichierReponse)) throw new Error(`Le relecteur n'a pas écrit ${fichierReponse}.`);
  let reponse = null;
  try {
    reponse = JSON.parse(readFileSync(fichierReponse, 'utf8'));
  } catch {}
  const { timeline } = chargerFilm(film);
  const { ecarts, passes } = lireReponse(reponse, { planches: etat.planches, scenes: timeline.scenes.map((s) => s.id) });
  const lectures = etat.planches.map((p) => ({ titre: 'Planche relue', chemin: path.join(dossier, p) }));
  const rapport = ecrireRapport({ film, etape: 'relecture', ecarts, passes, lectures });
  const bloquants = ecarts.filter((e) => e.niveau === 'bloquant').length;
  // Au journal : des comptes et l'empreinte, jamais ce que le relecteur a écrit sur le contenu.
  journaliser(film, 'relecture', { iteration: rapport.iteration, bloquants, avertissements: ecarts.length - bloquants, empreinte: etat.empreinte });
  return { ...rapport, ecarts, bloquants };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [action, depart] = process.argv.slice(2);
  const film = trouverFilm(depart ?? '.');
  if (!film) {
    console.error('Aucun film trouvé ici : le dossier doit contenir timeline.json et look.json.');
    process.exit(1);
  }
  try {
    if (action === 'preparer') {
      const r = preparerRelecture(film);
      console.log(`Dossier du relecteur : ${r.dossier}`);
      console.log(`Contenu : consigne.md, brief.md, ${r.planches.map((p) => p.fichier).join(', ')}`);
      console.log('Confier ce dossier au sous-agent « relecteur », sans rien lui dire du film. Puis : relecture.mjs enregistrer');
    } else if (action === 'enregistrer') {
      const r = enregistrerRelecture(film);
      console.log(r.texte + `\nRapport : ${r.fichier}`);
      process.exit(r.bloquants > 0 ? 2 : 0);
    } else if (action === 'etat') {
      console.log(etatRelecture(film));
    } else {
      console.error('Action inconnue. Actions : preparer, enregistrer, etat.');
      process.exit(1);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
