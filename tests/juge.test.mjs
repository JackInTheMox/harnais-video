import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { consigneJuge } from '../lib/affiner.mjs';
import { alleger, arguments_, juger, lireJson, REPLI } from '../lib/juge.mjs';
import { ffmpeg } from '../lib/planches.mjs';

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

test('un lot de planches trop lourd est recompressé, sans changer leurs dimensions ; un lot léger reste intact', () => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'lot-'));
  const image = path.join(d, 'planche-01.jpg');
  ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=640x360,noise=alls=40', '-frames:v', '1', '-q:v', '2', image]);
  const avant = statSync(image).size, taille = () => execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', image], { encoding: 'utf8' }).trim();
  assert.equal(alleger(d, avant), avant);
  assert.ok(alleger(d, avant * 0.7) < avant * 0.7);
  assert.equal(taille(), '640,360');
  assert.deepEqual(readdirSync(d), ['planche-01.jpg']);
  rmSync(d, { recursive: true });
});
