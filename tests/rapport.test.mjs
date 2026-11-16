import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ecart } from '../checks/analyse.mjs';
import { ecrireRapport, prochaineIteration, redigerRapport } from '../checks/rapport.mjs';
import { journaliser, lireJournal, trouverFilm } from '../lib/journal.mjs';
import { nomDeDossier } from '../lib/nouveau-film.mjs';
import { lireJson } from '../lib/hyperframes.mjs';

test('le rapport ne montre que les écarts, les contrôles conformes sont repliés', () => {
  const texte = redigerRapport({
    film: '/f',
    etape: 'rendu-complet',
    iteration: 3,
    ecarts: [
      ecart('Volume', 'bloquant', '2,1 LU trop fort (−11,9 au lieu de −14 LUFS au plus).', { correction: 'script' }),
      ecart('Silences', 'avertissement', 'Silence de 7,35 à 8,00 s non prévu.'),
    ],
    passes: ['aucune image noire', 'format conforme'],
    lectures: [{ titre: 'Rendu final', chemin: '/f/renders/final.mp4' }],
  });
  assert.match(texte, /itération 3 \(rendu complet\)/);
  assert.match(texte, /\*\*1 écart\(s\) bloquant\(s\)\*\*/);
  assert.match(texte, /\*\*Volume\*\* : 2,1 LU trop fort.*correction mécanique/);
  assert.match(texte, /## Avertissements/);
  assert.match(texte, /`renders\/final.mp4`/);
  assert.match(texte, /<summary>2 contrôle\(s\) conforme\(s\)<\/summary>/);
});

test('les itérations se numérotent à la suite et le dernier état est écrit', () => {
  const film = mkdtempSync(path.join(os.tmpdir(), 'harnais-'));
  assert.equal(prochaineIteration(film), 1);
  const a = ecrireRapport({ film, etape: 'pre-rendu', ecarts: [], passes: ['ok'], lectures: [] });
  const b = ecrireRapport({ film, etape: 'images-cles', ecarts: [], passes: [], lectures: [] });
  assert.deepEqual([a.iteration, b.iteration], [1, 2]);
  assert.match(readFileSync(a.fichier, 'utf8'), /Aucun écart bloquant/);
  assert.equal(JSON.parse(readFileSync(path.join(film, 'reports', 'dernier.json'), 'utf8')).iteration, 2);
});

test('le journal est en ajout seul, une ligne par événement', () => {
  const film = mkdtempSync(path.join(os.tmpdir(), 'harnais-'));
  journaliser(film, 'rendu', { secondes: 4.7 });
  journaliser(film, 'porte', { porte: 2, decision: 'ok' });
  const j = lireJournal(film);
  assert.deepEqual(j.map((e) => e.type), ['rendu', 'porte']);
  assert.ok(j.every((e) => e.ts && e.harnais));
  assert.equal(trouverFilm(film), null);
});

test('nom de dossier sans accent ni espace', () => {
  assert.equal(nomDeDossier('Lancement Été 2027 !'), 'lancement-ete-2027');
});

test('le JSON de HyperFrames est lu même entouré de lignes de progression', () => {
  assert.deepEqual(lireJson('[hf] début\n{"ok":true,"a":{"b":"}"}}\n[hf] fin {x}'), { ok: true, a: { b: '}' } });
  assert.throws(() => lireJson('rien'));
});
