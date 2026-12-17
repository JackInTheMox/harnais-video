// Option « voix de synthèse » : génère chaque réplique avec Kokoro, la retranscrit avec Whisper,
// la compare à son script, et baisse la musique pendant que la voix parle.
// Les répliques sont déclarées dans timeline.json, à "voix". Rien ne sort de la machine.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appliquerLexique, comparerAuScript } from '../checks/analyse-voix.mjs';
import { hyperframes } from './hyperframes.mjs';
import { flux } from './mesures.mjs';
import { optionActive } from './options.mjs';

const VERSION_CHAINE = 1; // à incrémenter si la façon de générer change : toutes les répliques sont refaites

export function repliques(timeline) {
  return timeline.voix?.repliques ?? [];
}

export function dossierVoix(film) {
  return path.join(film, 'audio', 'voix');
}

export function lireManifeste(film) {
  const f = path.join(dossierVoix(film), 'manifest.json');
  if (!existsSync(f)) return {};
  try {
    return JSON.parse(readFileSync(f, 'utf8'));
  } catch {
    return {};
  }
}

/** Début d'une réplique en secondes du film (temps de sa scène, ou temps du film sans scène). */
export function debutReplique(r, harnais) {
  if (r.scene) {
    const s = harnais.scene(r.scene);
    return s.debut + s.t(r.debut_temps ?? 0);
  }
  return harnais.seconde(r.debut_temps ?? 0);
}

function empreinte(r, reglages) {
  return createHash('sha1')
    .update(JSON.stringify([VERSION_CHAINE, appliquerLexique(r.texte, reglages.lexique), reglages.voix, reglages.vitesse]))
    .digest('hex');
}

function motsEntendus(sortie) {
  const mots = [];
  for (const ligne of sortie.split(/\r?\n/)) {
    if (!ligne.startsWith('{"type":"words"')) continue;
    try {
      mots.push(...JSON.parse(ligne).words);
    } catch {}
  }
  return mots;
}

/** Génère (ou reprend du cache) chaque réplique. Rend le manifeste. */
export function genererVoix(film, timeline) {
  const liste = repliques(timeline);
  if (liste.length === 0) return {};
  if (!optionActive('voix-synthese')) {
    throw new Error("Ce film a une voix, mais l'option n'est pas installée : lancer /harnais-video:option ajouter voix-synthese.");
  }
  const reglages = {
    voix: timeline.voix.voix ?? 'ff_siwis',
    vitesse: timeline.voix.vitesse ?? 1,
    lexique: timeline.voix.lexique ?? {},
    langue: timeline.voix.langue ?? 'fr',
  };
  const dossier = dossierVoix(film);
  mkdirSync(dossier, { recursive: true });
  const ancien = lireManifeste(film);
  const manifeste = {};
  const ids = new Set();
  for (const r of liste) {
    if (!/^[a-z][a-z0-9-]*$/.test(r.id ?? '') || ids.has(r.id)) throw new Error(`timeline.json : identifiant de réplique invalide ou en double « ${r.id} ».`);
    ids.add(r.id);
    if (!String(r.texte ?? '').trim()) throw new Error(`timeline.json : la réplique « ${r.id} » n'a pas de texte.`);
    const wav = path.join(dossier, `${r.id}.wav`);
    const h = empreinte(r, reglages);
    if (ancien[r.id]?.empreinte === h && existsSync(wav)) {
      manifeste[r.id] = ancien[r.id];
      continue;
    }
    const dit = appliquerLexique(r.texte, reglages.lexique);
    const lang = reglages.langue === 'fr' ? 'fr-fr' : reglages.langue;
    const tts = hyperframes(['tts', dit, '-o', wav, '-v', reglages.voix, '-s', String(reglages.vitesse), '-l', lang, '--json'], { cwd: film });
    if (tts.code !== 0 || !existsSync(wav)) {
      throw new Error(`La voix de la réplique « ${r.id} » n'a pas pu être générée : ${(tts.stderr || tts.stdout).trim().split('\n').pop()}`);
    }
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'harnais-voix-'));
    const asr = hyperframes(['transcribe', wav, '-d', tmp, '--engine', 'whisper', '--model', 'small', '--language', reglages.langue, '--json'], { cwd: film });
    rmSync(tmp, { recursive: true, force: true });
    const mots = motsEntendus(asr.stdout + '\n' + asr.stderr);
    const entendu = mots.map((m) => m.text).join(' ');
    const comparaison = asr.code === 0 && mots.length ? comparerAuScript(dit, entendu, reglages.lexique) : null;
    manifeste[r.id] = {
      empreinte: h,
      fichier: `audio/voix/${r.id}.wav`,
      duree_s: Number(flux(wav).duree.toFixed(3)),
      entendu,
      verifiee: Boolean(comparaison),
      manquants: comparaison?.manquants ?? [],
      ajoutes: comparaison?.ajoutes ?? [],
      mots: mots.map((m) => ({ texte: m.text, debut: m.start, fin: m.end })),
    };
  }
  writeFileSync(path.join(dossier, 'manifest.json'), JSON.stringify(manifeste, null, 2) + '\n');
  return manifeste;
}

/** Intervalles [début, fin] en secondes où une voix parle. */
export function intervallesVoix(timeline, harnais, manifeste) {
  return repliques(timeline)
    .filter((r) => manifeste[r.id])
    .map((r) => {
      const d = debutReplique(r, harnais);
      return [d, d + manifeste[r.id].duree_s];
    });
}

/**
 * Baisse la musique pendant la voix : assets/bande.wav → assets/bande-voix.wav.
 * Le niveau descend en `rampe` secondes avant chaque réplique et remonte après.
 */
export function baisserMusique(film, intervalles, { niveau = 0.35, rampe = 0.25 } = {}) {
  const source = path.join(film, 'assets', 'bande.wav');
  const sortie = path.join(film, 'assets', 'bande-voix.wav');
  if (!existsSync(source)) return null;
  const creux = intervalles
    .map(([a, b]) => `clip(min((t-${(a - rampe).toFixed(3)})/${rampe},(${(b + rampe).toFixed(3)}-t)/${rampe}),0,1)`)
    .reduce((acc, e) => (acc ? `max(${acc},${e})` : e), '');
  const volume = creux ? `1-(1-${niveau})*${creux}` : '1';
  const r = spawnSync('ffmpeg', ['-hide_banner', '-v', 'error', '-y', '-i', source, '-af', `volume=eval=frame:volume='${volume}'`, sortie], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`La musique n'a pas pu être baissée sous la voix : ${r.stderr.trim().split('\n').pop()}`);
  return sortie;
}
