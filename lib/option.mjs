#!/usr/bin/env node
// Gère les options du harnais : lister, ajouter, retirer.
// Usage : node lib/option.mjs lister
//         node lib/option.mjs decrire <nom>      (ce qui sera installé, le poids, les précautions)
//         node lib/option.mjs ajouter <nom>      (installe, vérifie, rend un test court)
//         node lib/option.mjs retirer <nom>
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { comparerMots } from '../checks/analyse-voix.mjs';
import { hyperframes } from './hyperframes.mjs';
import { OPTIONS, activer, desactiver, optionsActives } from './options.mjs';

const [action, nom] = process.argv.slice(2);

function decrire(n) {
  const o = OPTIONS[n];
  console.log(`${n} — ${o.titre}${optionsActives().includes(n) ? '  (active)' : ''}`);
  console.log(`  Pour quoi   : ${o.besoin}`);
  console.log(`  Installe    : ${o.installe}`);
  console.log(`  Poids       : ${o.poids}`);
  console.log(`  Il faut     : ${o.prerequis}`);
  console.log(`  Précautions : ${o.precautions}`);
}

/** Test court de l'option voix : une phrase de 5 secondes, comparée à son script par Whisper. */
function testerVoix() {
  const dossier = mkdtempSync(path.join(os.tmpdir(), 'harnais-option-'));
  try {
    const phrase = 'Bonjour. Cette voix est générée sur votre machine, puis comparée à son texte.';
    const wav = path.join(dossier, 'test.wav');
    console.log('Test : génération d\'une phrase (le modèle de voix est téléchargé au premier lancement)…');
    const tts = hyperframes(['tts', phrase, '-o', wav, '-v', 'ff_siwis', '-l', 'fr-fr', '--json'], { cwd: dossier });
    if (tts.code !== 0 || !existsSync(wav)) return { ok: false, detail: (tts.stderr || tts.stdout).trim().split('\n').pop() };
    console.log('Test : transcription (le modèle Whisper est téléchargé au premier lancement)…');
    const asr = hyperframes(['transcribe', wav, '-d', dossier, '--engine', 'whisper', '--model', 'small', '--language', 'fr', '--json'], { cwd: dossier });
    const mots = (asr.stdout + '\n' + asr.stderr)
      .split(/\r?\n/)
      .filter((l) => l.startsWith('{"type":"words"'))
      .flatMap((l) => JSON.parse(l).words.map((m) => m.text));
    if (asr.code !== 0 || mots.length === 0) return { ok: false, detail: 'la transcription n\'a rien rendu' };
    const c = comparerMots(phrase, mots.join(' '));
    const ok = c.manquants.length === 0 && c.ajoutes.length === 0;
    return { ok, detail: ok ? `${c.attendus} mots dits et reconnus` : `manquants : ${c.manquants.join(', ') || 'aucun'} ; ajoutés : ${c.ajoutes.join(', ') || 'aucun'}` };
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}

const TESTS = { 'voix-synthese': testerVoix };

try {
  if (action === 'lister' || !action) {
    for (const n of Object.keys(OPTIONS)) {
      decrire(n);
      console.log();
    }
    console.log('À venir : sous-titres, clonage de voix, musique fournie calée au rythme, musique générée en local, 3D réaliste.');
  } else if (!OPTIONS[nom]) {
    console.error(`Option inconnue « ${nom ?? ''} ». Options disponibles : ${Object.keys(OPTIONS).join(', ')}.`);
    process.exit(1);
  } else if (action === 'decrire') {
    decrire(nom);
  } else if (action === 'ajouter') {
    const o = OPTIONS[nom];
    o.installer();
    const v = o.verifier();
    console.log(`${v.ok ? 'OK    ' : 'ÉCART '} Diagnostic   ${v.detail}`);
    if (!v.ok) process.exit(1);
    const t = TESTS[nom]?.() ?? { ok: true, detail: 'pas de test' };
    console.log(`${t.ok ? 'OK    ' : 'ÉCART '} Test court   ${t.detail}`);
    if (!t.ok) {
      console.log(`\nL'option ${nom} est installée mais son test ne passe pas : elle n'est pas activée.`);
      process.exit(1);
    }
    activer(nom);
    console.log(`\nL'option ${nom} est active.`);
  } else if (action === 'retirer') {
    OPTIONS[nom].retirer();
    desactiver(nom);
    console.log(`L'option ${nom} est retirée. Les films qui s'en servent ne pourront plus être rendus sans elle.`);
  } else {
    console.error('Action inconnue. Actions : lister, decrire, ajouter, retirer.');
    process.exit(1);
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
