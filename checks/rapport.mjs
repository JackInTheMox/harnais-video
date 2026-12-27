// Rapport d'écarts : ne montre que ce qui demande une action. Chaque ligne donne l'écart au seuil,
// avec une unité réelle. Les contrôles qui passent tiennent en une ligne repliée, en bas.
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const TITRES = { 'pre-rendu': 'garde de pré-rendu', 'images-cles': 'images clés', 'rendu-complet': 'rendu complet', relecture: 'relecture à froid', histoire: "contrôle de l'histoire" };
const CORRECTIONS = { script: 'correction mécanique', agent: "à corriger dans le code", histoire: 'à réécrire dans histoires.json', humain: 'décision humaine' };

// Les chemins des rapports s'écrivent toujours avec des barres obliques, sur Mac comme sur Windows.
const relatif = (film, chemin) => (path.relative(film, chemin) || chemin).split(path.sep).join('/');

export function prochaineIteration(film) {
  const dossier = path.join(film, 'reports');
  if (!existsSync(dossier)) return 1;
  const numeros = readdirSync(dossier).map((n) => /^iteration-(\d+)\.md$/.exec(n)?.[1]).filter(Boolean).map(Number);
  return numeros.length ? Math.max(...numeros) + 1 : 1;
}

function ligne(e, film) {
  const fichier = e.fichier && path.isAbsolute(e.fichier) ? relatif(film, e.fichier) : e.fichier?.split(path.sep).join('/');
  const ou = fichier ? ` — \`${fichier}${e.ligne ? `:${e.ligne}` : ''}\`` : '';
  const code = e.code ? ` [${e.code}]` : '';
  return `- **${e.controle}** : ${e.message}${ou}${code} _(${CORRECTIONS[e.correction] ?? e.correction})_`;
}

export function redigerRapport({ film, etape, iteration, ecarts, passes, lectures }) {
  const bloquants = ecarts.filter((e) => e.niveau === 'bloquant');
  const avertissements = ecarts.filter((e) => e.niveau !== 'bloquant');
  const l = [];
  l.push(`# Rapport d'écarts — itération ${iteration} (${TITRES[etape] ?? etape})`, '');
  l.push(
    bloquants.length
      ? `**${bloquants.length} écart(s) bloquant(s)** : l'étape suivante est interdite tant qu'ils restent.`
      : '**Aucun écart bloquant.**',
    '',
  );
  if (bloquants.length) l.push('## Écarts bloquants', '', ...bloquants.map((e) => ligne(e, film)), '');
  if (avertissements.length) l.push('## Avertissements', '', ...avertissements.map((e) => ligne(e, film)), '');
  if (lectures?.length) {
    l.push('## À lire', '', ...lectures.map((x) => `- ${x.titre} : \`${relatif(film, x.chemin)}\``), '');
  }
  l.push(`<details><summary>${passes.length} contrôle(s) conforme(s)</summary>`, '', ...passes.map((p) => `- ${p}`), '', '</details>', '');
  return l.join('\n');
}

export function ecrireRapport(resultat) {
  const dossier = path.join(resultat.film, 'reports');
  mkdirSync(dossier, { recursive: true });
  const iteration = resultat.iteration ?? prochaineIteration(resultat.film);
  const texte = redigerRapport({ ...resultat, iteration });
  const fichier = path.join(dossier, `iteration-${iteration}.md`);
  writeFileSync(fichier, texte);
  writeFileSync(
    path.join(dossier, 'dernier.json'),
    JSON.stringify({ iteration, etape: resultat.etape, ecarts: resultat.ecarts, passes: resultat.passes }, null, 2) + '\n',
  );
  return { fichier, iteration, texte };
}
