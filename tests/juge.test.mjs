import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { consigneJuge } from '../lib/affiner.mjs';
import { arguments_, juger, lireJson, REPLI } from '../lib/juge.mjs';

function dossier() {
  const d = mkdtempSync(path.join(os.tmpdir(), 'harnais-cerf-volant-'));
  writeFileSync(path.join(d, 'consigne.md'), 'Regardez.');
  writeFileSync(path.join(d, 'reponse.json'), '{"ancienne":true}');
  return d;
}

test('le juge travaille sur une copie au nom neutre, en lecture seule, sans ancienne réponse', () => {
  const d = dossier();
  let vu;
  const r = juger(d, { lancer: (commande, args, o) => {
    vu = { commande, args, cwd: o.cwd, fichiers: readdirSync(o.cwd) };
    return { status: 0, stdout: 'Voici : {"reponse":"A"} fin' };
  } });
  assert.equal(vu.commande, 'claude');
  assert.ok(!vu.cwd.includes('cerf-volant') && !vu.args.join(' ').includes('cerf-volant'));
  assert.deepEqual(vu.fichiers, ['consigne.md']);
  assert.ok(vu.args.includes('--safe-mode'));
  assert.equal(vu.args[vu.args.indexOf('--tools') + 1], 'Read');
  assert.deepEqual([r.json, JSON.parse(readFileSync(path.join(d, 'reponse.json'), 'utf8'))], [{ reponse: 'A' }, { reponse: 'A' }]);
  assert.ok(!existsSync(vu.cwd));
});

test('sans Claude Code en ligne de commande, le repli est dit et aucune réponse ancienne ne reste', () => {
  const d = dossier();
  assert.throws(() => juger(d, { lancer: () => ({ error: new Error('introuvable') }) }), (e) => e.message.startsWith(REPLI));
  assert.throws(() => juger(d, { lancer: () => ({ status: 1, stdout: '', stderr: 'non connecté' }) }), /non connecté/);
  assert.ok(!existsSync(path.join(d, 'reponse.json')));
});

test('une réponse sans JSON reste lisible, et la consigne ne dit pas laquelle est la nouvelle', () => {
  assert.equal(lireJson('trois hypothèses'), null);
  assert.equal(lireJson('{cassé}'), null);
  assert.ok(!arguments_().includes('--model'));
  assert.match(consigneJuge('Laquelle est la plus claire ?'), /Laquelle est la plus claire \?/);
});
