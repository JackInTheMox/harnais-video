import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { consigneJuge } from '../lib/affiner.mjs';
import { planchesMouvement, superposer } from '../lib/mouvement.mjs';
import { redigerConsigne } from '../lib/relecture.mjs';

// Quatre images de 2 pixels : le premier ne bouge jamais, le second change une fois.
const sequence = (quand) => Buffer.concat([0, 1, 2, 3].map((f) => Buffer.from([255, 255, 255, ...(f >= quand ? [0, 0, 0] : [255, 255, 255])])));

test('ce qui ne bouge pas reste gris clair, ce qui bouge se colore selon le moment', () => {
  const debut = superposer(sequence(1), 2, 1), fin = superposer(sequence(3), 2, 1);
  assert.deepEqual([...debut.image.subarray(0, 3)], [255, 255, 255]);
  assert.deepEqual([...debut.image.subarray(3)], [20, 184, 166]);
  assert.deepEqual([...fin.image.subarray(3)], [233, 30, 140]);
  assert.equal(debut.part, 0.5);
});

test('le bruit de compression ne compte pas comme un mouvement', () => {
  assert.equal(superposer(Buffer.from([200, 200, 200, 206, 195, 200]), 1, 1).part, 0);
});

test('un film donne une planche par douze secondes, même quand la dernière est incomplète', () => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'harnais-mouvement-'));
  const film = path.join(d, 'film.mp4');
  assert.equal(spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=320x180:rate=30:duration=14', '-pix_fmt', 'yuv420p', film]).status, 0);
  const faites = planchesMouvement(film, path.join(d, 'planches'), 'A-mouvement');
  assert.deepEqual(faites, [{ fichier: 'A-mouvement-01.jpg', debut: 0, fin: 12 }, { fichier: 'A-mouvement-02.jpg', debut: 12, fin: 14 }]);
  assert.ok(faites.every((f) => existsSync(path.join(d, 'planches', f.fichier))));
});

test('le relecteur et le juge savent que ces images ne servent qu\'au rythme', () => {
  const c = redigerConsigne({ duree: 24, images: [{ fichier: 'planche-01.jpg', debut: 0, fin: 2.5 }], mouvement: [{ fichier: 'mouvement-01.jpg', debut: 0, fin: 12 }], sources: [] });
  assert.match(c, /`mouvement-01\.jpg` : de 0,0 à 12,0 s/);
  for (const texte of [c, consigneJuge('Laquelle avance le mieux ?')]) assert.match(texte, /Ne jugez jamais la lisibilité dessus/);
  assert.ok(c.indexOf('mouvement-01.jpg') < c.indexOf('ensuite/brief.md'));
});
