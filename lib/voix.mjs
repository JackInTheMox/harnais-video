// Option « voix de synthèse » : génère chaque réplique avec Kokoro, la retranscrit avec Whisper et la compare
// à son script. Les répliques sont déclarées dans film.json, à "voix". L'agent les place dans son mixage.
// Rien ne sort de la machine. La commande est lib/dire.mjs.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appliquerLexique, comparerMots } from '../checks/analyse-voix.mjs';
import { hyperframes } from './hyperframes.mjs';
import { flux } from './mesures.mjs';
import { optionActive } from './options.mjs';

const VERSION_CHAINE = 1; // à incrémenter si la façon de générer change : toutes les répliques sont refaites

export function repliques(fiche) {
  return fiche.voix?.repliques ?? [];
}

export function dossierVoix(film) {
  return path.join(film, 'voix');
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
export function genererVoix(film, fiche) {
  const liste = repliques(fiche);
  if (liste.length === 0) return {};
  if (!optionActive('voix-synthese')) {
    throw new Error("Ce film a une voix, mais l'option n'est pas installée : lancer /harnais-video:option ajouter voix-synthese.");
  }
  const reglages = {
    voix: fiche.voix.voix ?? 'ff_siwis',
    vitesse: fiche.voix.vitesse ?? 1,
    lexique: fiche.voix.lexique ?? {},
    langue: fiche.voix.langue ?? 'fr',
  };
  const dossier = dossierVoix(film);
  mkdirSync(dossier, { recursive: true });
  const ancien = lireManifeste(film);
  const manifeste = {};
  const ids = new Set();
  for (const r of liste) {
    if (!/^[a-z][a-z0-9-]*$/.test(r.id ?? '') || ids.has(r.id)) throw new Error(`film.json : identifiant de réplique invalide ou en double « ${r.id} ».`);
    ids.add(r.id);
    if (!String(r.texte ?? '').trim()) throw new Error(`film.json : la réplique « ${r.id} » n'a pas de texte.`);
    if (!Number.isFinite(r.debut_s) || r.debut_s < 0) throw new Error(`film.json : la réplique « ${r.id} » n'a pas de debut_s (seconde du film où elle commence).`);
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
    const comparaison = asr.code === 0 && mots.length ? comparerMots(dit, entendu) : null;
    manifeste[r.id] = {
      empreinte: h,
      fichier: `voix/${r.id}.wav`,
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
