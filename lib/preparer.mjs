#!/usr/bin/env node
// Prépare un film pour le rendu : look.json et timeline.json sont la source de vérité,
// index.html et le dossier harnais/ en sont dérivés et réécrits à chaque préparation.
// Usage : node lib/preparer.mjs <dossier-du-film>
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEPS, RACINE } from './chemins.mjs';
import { chargerFilm } from './grille.mjs';
import { optionActive } from './options.mjs';
import { blocsDuFilm, reglagesSousTitres, sceneSousTitres } from './sous-titres.mjs';
import { debutReplique, lireManifeste, repliques } from './voix.mjs';

const AVIS = 'Fichier généré par le harnais à partir de look.json et timeline.json : ne pas le modifier.';

const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const arrondi = (n) => Number(n.toFixed(6));

function cssDuLook(look) {
  const lignes = [];
  const polices = look.polices ?? {};
  const dejaVues = new Set();
  for (const p of Object.values(polices)) {
    if (!p.fichier || dejaVues.has(p.famille + p.fichier)) continue;
    dejaVues.add(p.famille + p.fichier);
    lignes.push(
      `@font-face { font-family: "${p.famille}"; src: url("${p.fichier}") format("woff2"); ` +
        `font-weight: ${p.graisses ?? '400'}; font-style: normal; }`,
    );
  }
  const vars = [];
  for (const [nom, valeur] of Object.entries(look.couleurs ?? {})) vars.push(`--${nom}: ${valeur};`);
  for (const [nom, p] of Object.entries(polices)) vars.push(`--police-${nom}: "${p.famille}", ${p.secours ?? 'sans-serif'};`);
  for (const [nom, px] of Object.entries(look.tailles ?? {})) vars.push(`--taille-${nom}: ${px}px;`);
  for (const [nom, px] of Object.entries(look.espaces ?? {})) vars.push(`--espace-${nom}: ${px}px;`);
  lignes.push(`:root { ${vars.join(' ')} }`);
  return lignes.join('\n      ');
}

export function preparer(film) {
  const { look, timeline, harnais } = chargerFilm(film);
  const { largeur, hauteur, ips } = timeline.format;
  const duree = arrondi(harnais.duree);

  for (const s of timeline.scenes) {
    const fichier = path.join(film, 'compositions', `${s.id}.html`);
    if (!existsSync(fichier)) throw new Error(`La scène « ${s.id} » est dans timeline.json mais compositions/${s.id}.html n'existe pas.`);
  }

  // Dossier harnais/ : bibliothèque partagée, données du film, GSAP en local (rendu sans réseau).
  const dossier = path.join(film, 'harnais');
  mkdirSync(dossier, { recursive: true });
  copyFileSync(path.join(RACINE, 'gabarit', 'harnais', 'harnais.js'), path.join(dossier, 'harnais.js'));
  writeFileSync(
    path.join(dossier, 'donnees.js'),
    `// ${AVIS}\nwindow.FILM = ${JSON.stringify({ look, timeline }, null, 2)};\n`,
  );
  const gsap = path.join(DEPS, 'node_modules', 'gsap', 'dist', 'gsap.min.js');
  if (!existsSync(gsap)) throw new Error('GSAP est absent des dépendances. Lancez /harnais-video:installer.');
  copyFileSync(gsap, path.join(dossier, 'gsap.min.js'));

  const hotes = timeline.scenes
    .map((s, i) => {
      const g = harnais.scene(s.id);
      return `      <div
        id="${s.id}"
        data-composition-id="${s.id}"
        data-composition-src="compositions/${s.id}.html"
        data-start="${arrondi(g.debut)}"
        data-duration="${arrondi(g.duree)}"
        data-track-index="${i + 1}"
        data-track-kind="graphics"
        data-width="${largeur}"
        data-height="${hauteur}"
        style="z-index: ${i + 1}"
      ></div>`;
    })
    .join('\n');

  const aBande = existsSync(path.join(film, 'audio', 'bande.js'));
  // Avec une voix, la musique jouée est la version baissée sous la voix.
  const manifeste = lireManifeste(film);
  const lignesVoix = repliques(timeline).filter((r) => manifeste[r.id]);
  const musique = lignesVoix.length ? 'assets/bande-voix.wav' : 'assets/bande.wav';
  let audio = aBande
    ? `      <audio id="musique" src="${musique}" data-start="0" data-duration="${duree}" data-volume="${timeline.mixage?.musique ?? 1}" data-timeline-role="music" data-track-index="0"></audio>\n`
    : '';
  for (const r of lignesVoix) {
    const debut = arrondi(debutReplique(r, harnais));
    const dureeVoix = arrondi(Math.min(manifeste[r.id].duree_s, Math.max(0.1, duree - debut)));
    audio += `      <audio id="voix-${r.id}" src="${manifeste[r.id].fichier}" data-start="${debut}" data-duration="${dureeVoix}" data-volume="${timeline.mixage?.voix ?? 1}" data-track-index="${timeline.scenes.length + 1}"></audio>\n`;
  }

  // Sous-titres : dessinés au-dessus des scènes, un bloc à la fois, calés sur la voix.
  const blocs = optionActive('sous-titres') ? blocsDuFilm(timeline, harnais, manifeste, look) : [];
  const fichierSt = path.join(dossier, 'sous-titres.html');
  let hoteSt = '';
  if (blocs.length) {
    writeFileSync(fichierSt, sceneSousTitres(blocs, reglagesSousTitres(timeline, look), { largeur, hauteur }));
    hoteSt = `      <div
        id="sous-titres"
        data-composition-id="sous-titres"
        data-composition-src="harnais/sous-titres.html"
        data-start="0"
        data-duration="${duree}"
        data-track-index="${timeline.scenes.length + 2}"
        data-track-kind="graphics"
        data-width="${largeur}"
        data-height="${hauteur}"
        style="z-index: 1000"
      ></div>\n`;
  } else rmSync(fichierSt, { force: true });

  const html = `<!doctype html>
<!-- ${AVIS} -->
<html lang="${echapper(look.langue ?? 'fr')}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${largeur}, height=${hauteur}" />
    <script src="harnais/gsap.min.js"></script>
    <script src="harnais/donnees.js"></script>
    <script src="harnais/harnais.js"></script>
    <style>
      ${cssDuLook(look)}
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${largeur}px; height: ${hauteur}px; overflow: hidden; background: var(--fond); }
      #root { width: 100%; height: 100%; position: relative; }
      #root > [data-composition-id] { position: absolute; inset: 0; }
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="${duree}"
      data-fps="${ips}"
      data-width="${largeur}"
      data-height="${hauteur}"
    >
${hotes}
${audio}${hoteSt}    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;
  writeFileSync(path.join(film, 'index.html'), html);
  return { duree, images: harnais.totalImages, scenes: timeline.scenes.length, bande: aBande, repliques: lignesVoix.length, sousTitres: blocs.length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    const r = preparer(path.resolve(process.argv[2] ?? '.'));
    console.log(`Film préparé : ${r.scenes} scène(s), ${r.duree} s, ${r.images} images.`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
