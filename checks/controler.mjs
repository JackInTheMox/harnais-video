#!/usr/bin/env node
// Contrôle film.mp4, quel que soit l'outil qui l'a fabriqué : format, durée, images noires ou figées,
// charte, volume, pic vrai, silences, et la voix si le film en a une. Écrit un rapport d'écarts.
// Usage : node checks/controler.mjs [dossier-du-film] [--json]
// Code de sortie : 0 sans écart bloquant, 2 avec au moins un écart bloquant, 1 si le contrôle n'a pas pu tourner.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { corrigerSon, resumeCorrection } from '../lib/correction-son.mjs';
import { AUCUN_FILM, chargerFilm, empreinteControle, mp4DuFilm, trouverFilm } from '../lib/film.mjs';
import { mesurerImageSon, phraseImageSon } from '../lib/image-son.mjs';
import { journaliser } from '../lib/journal.mjs';
import { flux, pixels, sortieFiges, sortieNoirs, sortieSilences, volume } from '../lib/mesures.mjs';
import { vueTelephone } from '../lib/planches.mjs';
import { FLASHS_MAX, mesurerFlashs } from '../lib/accessibilite.mjs';
import { decrireRegard, mesurerRegard } from '../lib/regard.mjs';
import { decrireTension, lireChangement, mesurerTension } from '../lib/tension.mjs';
import {
  comparerCharte, comparerFiges, comparerFormat, comparerNoirs, comparerPolices, comparerSilences, comparerVolume,
  couleursHorsCharte, ecart, lireHex, lireSegments, passagesVoulus, policesCitees,
} from './analyse.mjs';
import { ecrireRapport } from './rapport.mjs';
import { SEUILS } from './seuils.mjs';
import { controleSousTitres } from './sous-titres.mjs';
import { controleVoix } from './voix.mjs';

const CODE = /\.(html?|css|m?js|jsx|tsx?|svg|swift|py|c|cc|cpp|h|hpp|rs|go|java)$/i;

/** Le code écrit pour le film, sans les bibliothèques. */
function codeDeLAtelier(dossier) {
  if (!existsSync(dossier)) return '';
  let texte = '';
  for (const e of readdirSync(dossier, { withFileTypes: true })) {
    const chemin = path.join(dossier, e.name);
    if (e.isDirectory()) {
      if (!e.name.startsWith('.') && !['node_modules', 'venv', 'vendor'].includes(e.name)) texte += codeDeLAtelier(chemin);
    } else if (CODE.test(e.name) && !/\.min\.js$/.test(e.name) && statSync(chemin).size < 1024 * 1024) texte += readFileSync(chemin, 'utf8') + '\n';
  }
  return texte;
}

/** Toutes les mesures d'un film. Le volume est d'abord ramené dans la norme, sans toucher à l'image. */
export function mesurer(film) {
  const fiche = chargerFilm(film);
  const mp4 = mp4DuFilm(film);
  const ecarts = [];
  const passes = [];
  if (!existsSync(mp4)) return { ecarts: [ecart('Film', 'bloquant', 'film.mp4 est absent : le fabriquer, à la racine du dossier du film.')], passes, correction: null };
  const noter = (trouves, ok) => {
    ecarts.push(...trouves);
    if (trouves.length === 0) passes.push(ok);
  };

  let f = flux(mp4);
  noter(comparerFormat(f, fiche), `format ${fiche.format.largeur}×${fiche.format.hauteur}, ${fiche.format.ips} images/s, ${f.duree.toFixed(1).replace('.', ',')} s`);
  if (!f.video) return { ecarts, passes, correction: null };
  const voulus = fiche.voulus ?? {};
  noter(comparerNoirs(lireSegments(sortieNoirs(mp4, SEUILS.noirDetection), 'black_start', 'black_end'), f.duree, passagesVoulus(voulus.noirs)), 'aucune image noire imprévue');
  noter(comparerFiges(lireSegments(sortieFiges(mp4, SEUILS.figeDetection), 'freeze_start', 'freeze_end'), f.duree, passagesVoulus(voulus.figes)), 'aucune longue image figée');

  const couleurs = [...(fiche.charte?.couleurs ?? []), ...(fiche.charte?.admises ?? [])];
  if (couleurs.length) {
    const illisibles = couleurs.filter((c) => !lireHex(c));
    if (illisibles.length) ecarts.push(ecart('Charte', 'bloquant', `Couleur illisible dans film.json : ${illisibles.join(', ')}. Écrire #RRVVBB.`));
    else noter(comparerCharte(couleursHorsCharte(pixels(mp4, SEUILS.charte), couleurs)), 'teintes conformes à la charte');
  }
  if (fiche.charte?.polices?.length) {
    const citees = policesCitees(codeDeLAtelier(path.join(film, 'atelier')));
    if (citees.length === 0) ecarts.push(ecart('Police', 'avertissement', "Aucune police n'a été trouvée dans le code d'atelier/ : la charte n'est pas vérifiée sur ce point."));
    else noter(comparerPolices(citees, fiche.charte.polices), `polices citées dans le code conformes à la charte (${citees.join(', ')})`);
  }

  let correction = null;
  if (!f.audio) {
    if (fiche.son === false) passes.push('film muet, comme demandé');
    else ecarts.push(ecart('Son', 'bloquant', 'Le film n\'a pas de piste audio. Pour un film muet voulu, écrire "son": false dans film.json.'));
  } else {
    if (fiche.correction_son !== false) {
      correction = corrigerSon(mp4);
      const resume = resumeCorrection(correction);
      if (resume && correction.etat === 'corrige') passes.push(resume);
    }
    noter(comparerVolume(correction?.apres && correction.etat === 'corrige' ? correction.apres : volume(mp4)), `volume entre ${SEUILS.lufsMin} et ${SEUILS.lufsMax} LUFS, pic vrai ≤ ${SEUILS.picVraiMax} dBTP`);
    noter(comparerSilences(lireSegments(sortieSilences(mp4, SEUILS.silenceDetection), 'silence_start', 'silence_end'), f.duree, passagesVoulus(voulus.silences)), 'aucun long silence imprévu');
  }

  for (const r of [controleVoix(film, fiche, f.duree), controleSousTitres(film, fiche, f.duree)]) {
    ecarts.push(...r.ecarts);
    passes.push(...r.passes);
  }
  return { ecarts, passes, correction };
}

export function controler(film) {
  const { ecarts, passes, correction } = mesurer(film);
  const mp4 = mp4DuFilm(film);
  const lectures = [{ titre: 'Film', chemin: mp4 }];
  const f = existsSync(mp4) ? flux(mp4) : null;
  if (f?.video) {
    const rapports = path.join(film, 'reports');
    mkdirSync(rapports, { recursive: true });
    const vues = vueTelephone(mp4, rapports, { duree: f.duree, vertical: f.video.hauteur > f.video.largeur });
    for (const vue of vues) lectures.push({ titre: "Vue téléphone, à ouvrir : chaque texte doit s'y lire sans effort, et aucun bout de texte ne doit traîner au bord", chemin: path.join(rapports, vue) });
  }
  const mesures = f?.video && f.audio ? [phraseImageSon(mesurerImageSon(mp4, f.duree))].filter(Boolean) : [];
  if (f?.video) {
    const tension = decrireTension(mesurerTension(mp4, f.duree, { audio: Boolean(f.audio) }), lireChangement(chargerFilm(film), f.duree), f.duree);
    mesures.push(...tension.mesures, ...[decrireRegard(mesurerRegard(mp4, f.video), f.duree)].filter(Boolean));
    if (tension.manque.length) ecarts.push(ecart('Changement', 'avertissement', `Le film déclare un changement, mais rien de net ne le distingue ${tension.manque.map((k) => (k === 'image' ? 'dans le mouvement' : 'dans le son')).join(' ni ')} : l'avant et l'après se ressemblent. Un changement de forme ou d'harmonie échappe à cette mesure.`));
  }
  if (f?.video) {
    const eclats = mesurerFlashs(mp4, f.video.ips);
    for (const e of eclats) ecarts.push(ecart('Flashs', 'bloquant', `Vers ${e.t.toFixed(1).replace('.', ',')} s, une large zone clignote ${e.flashs} fois en une seconde ; la norme d'accessibilité s'arrête à ${FLASHS_MAX}, car au-delà une personne photosensible risque une crise. Ralentir, adoucir ou réduire la zone.`));
    if (!eclats.length) passes.push(`pas plus de ${FLASHS_MAX} flashs par seconde`);
  }
  const rapport = ecrireRapport({ film, etape: 'controle', ecarts, passes, lectures, mesures });
  const bloquants = ecarts.filter((e) => e.niveau === 'bloquant').length;
  if (correction && correction.etat !== 'conforme') {
    const m = (x) => (x ? { lufs: x.lufs, pic_vrai: x.picVrai } : null);
    journaliser(film, 'correction-son', { etat: correction.etat, essais: correction.essais, avant: m(correction.avant), apres: m(correction.apres), reglage: correction.reglage ?? null });
  }
  journaliser(film, 'controle', {
    iteration: rapport.iteration,
    bloquants,
    avertissements: ecarts.length - bloquants,
    // Version contrôlée : le visionnage refuse un contrôle fait sur une autre version du film.
    empreinte: empreinteControle(film),
    // Types d'écart et niveau de correction seulement : jamais le contenu du film.
    ecarts: ecarts.map((e) => ({ controle: e.controle, niveau: e.niveau, correction: e.correction })),
  });
  return { ...rapport, ecarts, passes, bloquants };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const film = trouverFilm(args.find((a) => !a.startsWith('--')) ?? '.');
  if (!film) {
    console.error(AUCUN_FILM);
    process.exit(1);
  }
  try {
    const r = controler(film);
    if (args.includes('--json')) console.log(JSON.stringify({ rapport: r.fichier, iteration: r.iteration, bloquants: r.bloquants, ecarts: r.ecarts }, null, 2));
    else console.log(`${r.texte}\nRapport : ${r.fichier}`);
    process.exit(r.bloquants > 0 ? 2 : 0);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
