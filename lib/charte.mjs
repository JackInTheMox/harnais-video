#!/usr/bin/env node
// Import de charte : relève les couleurs et les polices d'un site, à recopier dans film.json.
// Le site est fourni par la personne (bloc 4 du brief). Rien d'autre n'est envoyé nulle part.
// Usage : node lib/charte.mjs <film> <adresse du site>
import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { hyperframes, lireJson } from './hyperframes.mjs';
import { trouverFilm } from './film.mjs';
import { journaliser } from './journal.mjs';

const [cible, adresse] = process.argv.slice(2);
const film = trouverFilm(cible ?? '.');
if (!film || !/^https?:\/\//.test(adresse ?? '')) {
  console.error('Usage : node lib/charte.mjs <film> <adresse du site, commençant par http>');
  process.exit(1);
}

const dossier = path.join(film, 'charte');
rmSync(dossier, { recursive: true, force: true });
const r = hyperframes(['capture', adresse, '-o', dossier, '--json', '--skip-vision', '--max-screenshots', '3'], { cwd: film });
let resultat;
try {
  resultat = lireJson(r.stdout);
} catch {
  resultat = { ok: false };
}
if (r.code !== 0 || !resultat.ok) {
  console.error(`Le site n'a pas pu être lu : ${adresse}. Demander à la personne ses couleurs et ses polices, ou un fichier de charte.`);
  process.exit(1);
}

// La capture dépose des fichiers d'instructions pour agents : ils ne font pas partie de la charte.
for (const f of ['CLAUDE.md', 'AGENTS.md', '.cursorrules']) rmSync(path.join(dossier, f), { force: true });

const jetons = JSON.parse(readFileSync(path.join(dossier, 'extracted', 'tokens.json'), 'utf8'));
const stats = jetons.colorStats ?? [];
const role = (c) => (c.areaBg > 0 ? 'fond' : c.interactiveBg > 0 ? 'accent (bouton)' : c.textCount > 0 ? 'texte' : 'autre');
console.log(`Charte relevée sur ${adresse} — ${jetons.title ?? ''}`);
console.log('\nCouleurs (les plus employées d\'abord) :');
for (const c of [...stats].sort((a, b) => b.count - a.count).slice(0, 10)) {
  console.log(`  ${c.hex}  ${role(c).padEnd(16)} ${c.count} emploi(s)`);
}
const polices = resultat.fontsDetailed?.length ? resultat.fontsDetailed : (jetons.fonts ?? []).map((f) => (typeof f === 'string' ? { family: f } : f));
console.log('\nPolices :');
if (polices.length === 0) console.log('  aucune police propre relevée (le site emploie les polices du système)');
for (const p of polices.slice(0, 6)) console.log(`  ${p.family ?? p.name ?? JSON.stringify(p)}`);
const fichiers = path.join(dossier, 'assets', 'fonts');
console.log(`\nCapture d'écran : ${path.join(dossier, 'screenshots')}`);
if (existsSync(fichiers)) console.log(`Fichiers de police relevés : ${fichiers} (vérifier le droit de les employer avant de les copier dans atelier/)`);
console.log('\nRecopier dans film.json, à "charte", les couleurs et les polices que la personne confirme.');
journaliser(film, 'charte_importee', { couleurs: stats.length, polices: polices.length });
