#!/usr/bin/env node
// Brique image, facultative : la commande HyperFrames à version fixée, sans télémétrie.
// Usage : node lib/hf.mjs render <dossier> -o image.mp4 --no-browser-gpu     (ou : lint, check, snapshot, …)
import { hyperframes } from './hyperframes.mjs';

try {
  process.exit(hyperframes(process.argv.slice(2), { direct: true }).code);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
