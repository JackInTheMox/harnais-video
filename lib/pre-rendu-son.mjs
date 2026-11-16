#!/usr/bin/env node
// Pré-rend la bande-son d'un film : audio/bande.js (Tone.js) → assets/bande.wav.
// HyperFrames ne capture pas le son produit dans la page : il ne mixe que des fichiers.
// La bande est donc calculée hors ligne (Tone.Offline) dans Chrome sans interface.
// Usage : node lib/pre-rendu-son.mjs <dossier-du-film>
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEPS } from './chemins.mjs';
import { chargerFilm } from './grille.mjs';
import { cheminChrome } from './hyperframes.mjs';

const FREQUENCE = 48000;

export async function preRendreSon(film) {
  const { timeline, harnais } = chargerFilm(film);
  const { ips } = timeline.format;
  const { bpm } = timeline;
  const duree = harnais.duree;
  const source = path.join(film, 'audio', 'bande.js');
  if (!existsSync(source)) throw new Error(`Pas de bande-son à pré-rendre : ${source} est absent.`);

  // puppeteer-core est une dépendance de HyperFrames : on le résout depuis son paquet.
  const require = createRequire(path.join(DEPS, 'node_modules', 'hyperframes', 'package.json'));
  const puppeteer = require('puppeteer-core');
  const chrome = cheminChrome();
  if (!chrome) throw new Error('Chrome introuvable. Lancez /harnais-video:installer.');

  const navigateur = await puppeteer.launch({
    executablePath: chrome,
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });
  let base64;
  try {
    const page = await navigateur.newPage();
    await page.setContent('<!doctype html><html><body></body></html>');
    await page.addScriptTag({ path: path.join(DEPS, 'node_modules', 'tone', 'build', 'Tone.js') });
    await page.addScriptTag({ content: readFileSync(source, 'utf8') });
    base64 = await page.evaluate(
      async (ips, bpm, duree, frequence, timeline) => {
        if (typeof window.bande !== 'function') throw new Error('audio/bande.js doit définir window.bande');
        // Seconde du temps n, calculée depuis son numéro et calée sur une image.
        const temps = (n) => Math.round((n * ips * 60) / bpm) / ips;
        const image = 1 / ips;
        const tampon = await Tone.Offline(
          () => window.bande({ Tone, temps, image, ips, bpm, duree, timeline }),
          duree,
          2,
          frequence,
        );
        const g = tampon.getChannelData(0);
        const d = tampon.getChannelData(1);
        const pcm = new Int16Array(g.length * 2);
        for (let i = 0; i < g.length; i++) {
          pcm[2 * i] = Math.max(-1, Math.min(1, g[i])) * 0x7fff;
          pcm[2 * i + 1] = Math.max(-1, Math.min(1, d[i])) * 0x7fff;
        }
        const octets = new Uint8Array(pcm.buffer);
        let s = '';
        for (let i = 0; i < octets.length; i += 0x8000) {
          s += String.fromCharCode.apply(null, octets.subarray(i, i + 0x8000));
        }
        return btoa(s);
      },
      ips,
      bpm,
      duree,
      FREQUENCE,
      timeline,
    );
  } finally {
    await navigateur.close();
  }

  const pcm = Buffer.from(base64, 'base64');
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
  const sortie = path.join(film, 'assets', 'bande.wav');
  mkdirSync(path.dirname(sortie), { recursive: true });
  writeFileSync(sortie, Buffer.concat([entete, pcm]));
  return sortie;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const film = path.resolve(process.argv[2] ?? '.');
  preRendreSon(film).then(
    (sortie) => console.log(`Bande-son écrite : ${sortie}`),
    (e) => {
      console.error(e.message);
      process.exit(1);
    },
  );
}
