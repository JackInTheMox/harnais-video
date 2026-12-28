import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { planchesDesEbauches, reconnaitre } from '../lib/ebauches.mjs';
import { ffmpeg } from '../lib/planches.mjs';

const dossier = () => mkdtempSync(path.join(os.tmpdir(), 'ebauches-cerf-volant-'));

test('chaque ébauche a sa planche, et les autres fichiers sont ignorés', () => {
  const d = dossier();
  for (const n of ['ebauche-2.mp4', 'ebauche-1.mp4']) ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=10:duration=1', '-pix_fmt', 'yuv420p', path.join(d, n)]);
  writeFileSync(path.join(d, 'ebauche-1-avant.mp4'), 'ancienne version');
  const e = planchesDesEbauches(d);
  assert.deepEqual(e.map((x) => [x.nom, path.basename(x.planche)]), [['ebauche-1.mp4', 'planche-1.jpg'], ['ebauche-2.mp4', 'planche-2.jpg']]);
  assert.ok(e.every((x) => statSync(x.planche).size > 0));
  assert.throws(() => planchesDesEbauches(dossier()), /Aucune ébauche/);
});

test('chaque juge ne voit qu’une planche, sans rien qui dise le sujet, et le dossier est effacé même en cas d’échec', async () => {
  const d = dossier();
  const ebauches = [1, 2].map((i) => {
    const planche = path.join(d, `planche-${i}.jpg`);
    writeFileSync(planche, `image ${i}`);
    return { nom: `ebauche-${i}.mp4`, planche };
  });
  let vus;
  const r = await reconnaitre(ebauches, { lancer: async (dossiers) => {
    vus = dossiers;
    return dossiers.map((x) => {
      assert.deepEqual(readdirSync(x).sort(), ['consigne.md', 'planche.jpg']);
      assert.ok(!x.includes('cerf-volant') && !readFileSync(path.join(x, 'consigne.md'), 'utf8').includes('ébauche'));
      return { texte: `vu : ${readFileSync(path.join(x, 'planche.jpg'), 'utf8')}` };
    });
  } });
  assert.deepEqual(r, [{ nom: 'ebauche-1.mp4', texte: 'vu : image 1' }, { nom: 'ebauche-2.mp4', texte: 'vu : image 2' }]);
  assert.ok(vus.every((x) => !existsSync(x)));
  await assert.rejects(reconnaitre(ebauches, { lancer: async (x) => { vus = x; throw new Error('non connecté'); } }), /non connecté/);
  assert.ok(vus.every((x) => !existsSync(x)));
});
