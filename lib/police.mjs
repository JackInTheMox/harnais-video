// Lit la liste des caractères qu'un fichier de police sait dessiner (table cmap), sans dépendance.
// Sert à repérer avant le rendu un caractère absent : Chrome le dessine alors dans une police de secours,
// d'une autre graisse et d'un autre dessin, sans rien signaler.
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';

function base128(buf, pos) {
  let n = 0;
  for (let i = 0; i < 5; i++) {
    const o = buf[pos++];
    n = n * 128 + (o & 0x7f);
    if (!(o & 0x80)) return [n, pos];
  }
  throw new Error('nombre illisible');
}

/** Rend la table cmap d'un fichier .woff2, .ttf ou .otf (Buffer), ou null si le format n'est pas pris en charge. */
function tableCmap(buf) {
  const signature = buf.toString('latin1', 0, 4);
  if (signature === 'wOF2') {
    if (buf.toString('latin1', 4, 8) === 'ttcf') return null;
    const nTables = buf.readUInt16BE(12);
    let pos = 48;
    let decalage = 0;
    let cmap = null;
    for (let i = 0; i < nTables; i++) {
      const drapeaux = buf[pos++];
      const index = drapeaux & 0x3f;
      const version = drapeaux >> 6;
      if (index === 63) pos += 4;
      let origine;
      [origine, pos] = base128(buf, pos);
      let longueur = origine;
      const glyphes = index === 10 || index === 11; // glyf, loca : transformées quand la version vaut 0
      if (glyphes ? version === 0 : version !== 0) [longueur, pos] = base128(buf, pos);
      if (index === 0) cmap = [decalage, longueur];
      decalage += longueur;
    }
    if (!cmap) return null;
    const donnees = brotliDecompressSync(buf.subarray(pos, pos + buf.readUInt32BE(20)));
    return donnees.subarray(cmap[0], cmap[0] + cmap[1]);
  }
  if (signature === '\x00\x01\x00\x00' || signature === 'OTTO' || signature === 'true') {
    const nTables = buf.readUInt16BE(4);
    for (let i = 0; i < nTables; i++) {
      const p = 12 + i * 16;
      if (buf.toString('latin1', p, p + 4) === 'cmap') return buf.subarray(buf.readUInt32BE(p + 8), buf.readUInt32BE(p + 8) + buf.readUInt32BE(p + 12));
    }
  }
  return null;
}

/** Ensemble des points de code dessinés par la police, ou null si le fichier n'a pas pu être lu. */
export function caracteresDeLaPolice(fichier) {
  try {
    const cmap = tableCmap(readFileSync(fichier));
    if (!cmap) return null;
    const sousTables = [];
    for (let i = 0; i < cmap.readUInt16BE(2); i++) {
      const decalage = cmap.readUInt32BE(4 + i * 8 + 4);
      sousTables.push({ decalage, format: cmap.readUInt16BE(decalage) });
    }
    const points = new Set();
    for (const { decalage: d, format } of sousTables) {
      if (format === 12) {
        const groupes = cmap.readUInt32BE(d + 12);
        for (let g = 0; g < groupes; g++) {
          const p = d + 16 + g * 12;
          const debut = cmap.readUInt32BE(p);
          const fin = cmap.readUInt32BE(p + 4);
          const glyphe = cmap.readUInt32BE(p + 8);
          for (let c = debut; c <= fin && c - debut < 0x20000; c++) if (glyphe + (c - debut) !== 0) points.add(c);
        }
      } else if (format === 4) {
        const n = cmap.readUInt16BE(d + 6) / 2;
        const fins = d + 14;
        const debuts = fins + n * 2 + 2;
        const deltas = debuts + n * 2;
        const renvois = deltas + n * 2;
        for (let s = 0; s < n; s++) {
          const debut = cmap.readUInt16BE(debuts + s * 2);
          const fin = cmap.readUInt16BE(fins + s * 2);
          const delta = cmap.readUInt16BE(deltas + s * 2);
          const renvoi = cmap.readUInt16BE(renvois + s * 2);
          for (let c = debut; c <= fin && c !== 0xffff; c++) {
            let glyphe;
            if (renvoi === 0) glyphe = (c + delta) & 0xffff;
            else {
              const p = renvois + s * 2 + renvoi + (c - debut) * 2;
              glyphe = p + 2 <= cmap.length ? cmap.readUInt16BE(p) : 0;
              if (glyphe !== 0) glyphe = (glyphe + delta) & 0xffff;
            }
            if (glyphe !== 0) points.add(c);
          }
        }
      }
    }
    return points.size ? points : null;
  } catch {
    return null;
  }
}

/** Caractères du texte que la police ne dessine pas (espaces et caractères de contrôle ignorés). */
export function caracteresAbsents(texte, points) {
  const absents = new Set();
  for (const c of String(texte).normalize('NFC')) {
    const p = c.codePointAt(0);
    if (p <= 0x20 || p === 0xa0 || p === 0x202f || p === 0x2009 || (p >= 0xfe00 && p <= 0xfe0f)) continue;
    if (!points.has(p)) absents.add(c);
  }
  return [...absents];
}
