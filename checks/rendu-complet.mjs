// Boucle 4 — rendu complet : tous les contrôles image et son sur le MP4 final, comparés à timeline.json.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerFilm } from '../lib/grille.mjs';
import { lireJournal } from '../lib/journal.mjs';
import { hyperframes, lireJson } from '../lib/hyperframes.mjs';
import { flux, sortieFiges, sortieNoirs, sortieSilences, volume } from '../lib/mesures.mjs';
import {
  comparerCoupes, comparerFiges, comparerFormat, comparerNoirs, comparerSilences, comparerVolume,
  ecart, intervallesDeclares, lireSegments,
} from './analyse.mjs';
import { SEUILS } from './seuils.mjs';

const empreinte = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

/** Capture les mêmes instants deux fois et compare les images octet par octet. */
function controleDeterminisme(film, duree) {
  const instants = SEUILS.instantsDeterminisme.map((p) => (p * duree).toFixed(3)).join(',');
  const capture = () => lireJson(hyperframes(['snapshot', '.', '--at', instants, '--json'], { cwd: film }).stdout).frames;
  const a = capture();
  const b = capture();
  const differents = a.filter((img, i) => empreinte(img.path) !== empreinte(b[i].path)).map((img) => img.time);
  return differents;
}

export async function controleRenduComplet(film, { fichier = null, determinisme = true } = {}) {
  const ecarts = [];
  const passes = [];
  const { timeline, harnais } = chargerFilm(film);
  const mp4 = fichier ?? path.join(film, 'renders', 'final.mp4');
  if (!existsSync(mp4)) {
    return { ecarts: [ecart('Rendu', 'bloquant', `Aucun rendu à contrôler : ${mp4} est absent.`)], passes, lectures: [] };
  }
  const duree = harnais.duree;
  const noter = (trouves, ok) => {
    ecarts.push(...trouves);
    if (!trouves.some((e) => e.niveau === 'bloquant') && trouves.length === 0) passes.push(ok);
  };

  const f = flux(mp4);
  noter(comparerFormat(f, harnais), `format ${timeline.format.largeur}×${timeline.format.hauteur}, ${harnais.totalImages} images`);

  try {
    const r = lireJson(hyperframes(['measure', 'cuts', mp4], { cwd: film }).stdout);
    const images = (r.cuts ?? []).map((c) => (Number.isFinite(c.frame) ? c.frame : Math.round((c.t ?? c.time ?? c.start ?? 0) * harnais.ips)));
    noter(comparerCoupes(images, harnais), `coupes sur les débuts de scène (${images.length} coupe(s) franche(s))`);
  } catch (e) {
    ecarts.push(ecart('Coupes', 'avertissement', `Les coupes n'ont pas pu être mesurées : ${e.message}`));
  }

  const tenues = intervallesDeclares(harnais, timeline.tenues);
  noter(
    comparerFiges(lireSegments(sortieFiges(mp4, SEUILS.figeDetection), 'freeze_start', 'freeze_end'), tenues, duree),
    'aucune image figée hors tenue déclarée',
  );
  noter(
    comparerNoirs(lireSegments(sortieNoirs(mp4, SEUILS.noirDetection), 'black_start', 'black_end'), duree),
    'aucune image noire',
  );

  const attendDuSon = existsSync(path.join(film, 'audio', 'bande.js'));
  if (!f.audio) {
    if (attendDuSon) ecarts.push(ecart('Son', 'bloquant', 'Le film a une bande-son mais le rendu n\'a pas de piste audio.'));
    else passes.push('film sans bande-son');
  } else {
    // Si le dernier rendu final a été corrigé automatiquement, le rapport le dit.
    if (!fichier) {
      const journal = lireJournal(film);
      const dernier = journal.findLastIndex((e) => e.type === 'rendu' && !e.brouillon);
      const c = dernier > 0 ? journal[dernier - 1] : null;
      if (c?.type === 'correction-son' && c.etat === 'corrige') {
        const v = (n) => n.toFixed(1).replace('.', ',').replace('-', '−');
        passes.push(`son corrigé automatiquement après le rendu : ${v(c.avant.lufs)} → ${v(c.apres.lufs)} LUFS, pic ${v(c.avant.pic_vrai)} → ${v(c.apres.pic_vrai)} dBTP`);
      }
    }
    noter(comparerVolume(volume(mp4)), `volume entre ${SEUILS.lufsMin} et ${SEUILS.lufsMax} LUFS, pic vrai ≤ ${SEUILS.picVraiMax} dBTP`);
    noter(
      comparerSilences(
        lireSegments(sortieSilences(mp4, SEUILS.silenceDetection), 'silence_start', 'silence_end'),
        intervallesDeclares(harnais, timeline.silences),
        duree,
      ),
      'aucun silence imprévu',
    );
  }

  if (determinisme) {
    try {
      const differents = controleDeterminisme(film, duree);
      noter(
        differents.map((t) => ecart('Déterminisme', 'bloquant', `L'image à ${t} s diffère entre deux captures : une valeur dépend de l'horloge ou du hasard.`)),
        'deux captures des mêmes instants identiques',
      );
    } catch (e) {
      ecarts.push(ecart('Déterminisme', 'avertissement', `La double capture n'a pas pu tourner : ${e.message}`));
    }
  }
  return { ecarts, passes, lectures: [{ titre: 'Rendu final', chemin: mp4 }] };
}
