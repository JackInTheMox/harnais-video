#!/usr/bin/env node
// Brique son, facultative : calcule un WAV à partir d'un script Tone.js, hors ligne, dans Chrome sans interface.
// Le script définit window.bande = ({ Tone, duree, image }) => { … } et programme tout en secondes.
// Usage : node lib/son.mjs <bande.js> <sortie.wav> --duree <secondes> [--ips 30]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEPS } from './chemins.mjs';
import { cheminChrome } from './hyperframes.mjs';

const FREQUENCE = 48000;

function enWav(pcm) {
  const entete = Buffer.alloc(44);
  entete.write('RIFF', 0);
  entete.writeUInt32LE(36 + pcm.length, 4);
  entete.write('WAVEfmt ', 8);
  entete.writeUInt32LE(16, 16);
  entete.writeUInt16LE(1, 20); // PCM
  entete.writeUInt16LE(2, 22); // stéréo
  entete.writeUInt32LE(FREQUENCE, 24);
  entete.writeUInt32LE(FREQUENCE * 4, 28);
  entete.writeUInt16LE(4, 32);
  entete.writeUInt16LE(16, 34);
  entete.write('data', 36);
  entete.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([entete, pcm]);
}

export async function rendreSon(source, sortie, { duree, ips = 30 }) {
  // puppeteer-core est une dépendance de HyperFrames : on le résout depuis son paquet.
  const puppeteer = createRequire(path.join(DEPS, 'node_modules', 'hyperframes', 'package.json'))('puppeteer-core');
  const chrome = cheminChrome();
  if (!chrome) throw new Error('Chrome introuvable. Lancer /harnais-video:installer.');
  const navigateur = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  let base64;
  try {
    const page = await navigateur.newPage();
    page.on('console', (m) => /Tone\.js v/.test(m.text()) || console.log(m.text())); // les messages du script, sans la bannière
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ path: path.join(DEPS, 'node_modules', 'tone', 'build', 'Tone.js') });
    await page.addScriptTag({ content: readFileSync(source, 'utf8') });
    base64 = await page.evaluate(
      async (duree, image, frequence) => {
        if (typeof window.bande !== 'function') throw new Error('Le script doit définir window.bande.');
        const tampon = await Tone.Offline(() => window.bande({ Tone, duree, image }), duree, 2, frequence);
        const g = tampon.getChannelData(0);
        const d = tampon.getChannelData(1);
        const pcm = new Int16Array(g.length * 2);
        for (let i = 0; i < g.length; i++) {
          pcm[2 * i] = Math.max(-1, Math.min(1, g[i])) * 0x7fff;
          pcm[2 * i + 1] = Math.max(-1, Math.min(1, d[i])) * 0x7fff;
        }
        const octets = new Uint8Array(pcm.buffer);
        let s = '';
        for (let i = 0; i < octets.length; i += 0x8000) s += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
        return btoa(s);
      },
      duree,
      1 / ips,
      FREQUENCE,
    );
  } finally {
    await navigateur.close();
  }
  mkdirSync(path.dirname(path.resolve(sortie)), { recursive: true });
  writeFileSync(sortie, enWav(Buffer.from(base64, 'base64')));
  return sortie;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const nombre = (cle) => (args.includes(cle) ? Number(args[args.indexOf(cle) + 1]) : undefined);
  const [source, sortie] = args.filter((a, i) => !a.startsWith('--') && !['--duree', '--ips'].includes(args[i - 1]));
  const duree = nombre('--duree');
  if (!source || !sortie || !(duree > 0)) {
    console.error('Usage : node lib/son.mjs <bande.js> <sortie.wav> --duree <secondes> [--ips 30]');
    process.exit(1);
  }
  rendreSon(source, sortie, { duree, ips: nombre('--ips') }).then(
    (s) => console.log(`Son écrit : ${s}`),
    (e) => {
      console.error(e.message);
      process.exit(1);
    },
  );
}
