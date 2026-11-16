// Contrôle des polices : chaque caractère affiché doit exister dans les polices du look.
// Un caractère absent est dessiné par Chrome dans une police de secours, sans avertissement.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { caracteresAbsents, caracteresDeLaPolice } from '../lib/police.mjs';
import { sousTitresDemandes } from '../lib/sous-titres.mjs';
import { repliques } from '../lib/voix.mjs';
import { ecart } from './analyse.mjs';

const ENTITES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", laquo: '«', raquo: '»', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', euro: '€' };

/** Fonction pure : le texte qu'une scène affiche (balises, styles et scripts retirés, entités décodées). */
export function texteAffiche(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, nom) => ENTITES[nom.toLowerCase()] ?? ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Fonction pure : écarts à partir des textes [{ fichier, texte }] et des polices [{ famille, points }]. */
export function comparerPolices(textes, polices) {
  const ecarts = [];
  for (const { fichier, texte } of textes) {
    for (const { famille, points } of polices) {
      const absents = caracteresAbsents(texte, points);
      if (absents.length === 0) continue;
      ecarts.push(
        ecart(
          'Police',
          'bloquant',
          `La police « ${famille} » ne contient pas ${absents.length > 1 ? 'les caractères' : 'le caractère'} ${absents.map((c) => `« ${c} »`).join(', ')} : ${absents.length > 1 ? 'ils seraient dessinés' : 'il serait dessiné'} dans une autre police. Fournir un fichier de police complet, ou changer le texte.`,
          { fichier },
        ),
      );
    }
  }
  return ecarts;
}

export function controlePolices(film, look, timeline) {
  const polices = [];
  const vus = new Set();
  for (const p of Object.values(look.polices ?? {})) {
    if (!p.fichier || vus.has(p.fichier)) continue;
    vus.add(p.fichier);
    const points = existsSync(path.join(film, p.fichier)) ? caracteresDeLaPolice(path.join(film, p.fichier)) : null;
    if (points) polices.push({ famille: p.famille, points });
  }
  if (polices.length === 0) return { ecarts: [], passes: [] };
  const textes = timeline.scenes.map((s) => {
    const rel = `compositions/${s.id}.html`;
    return { fichier: rel, texte: texteAffiche(readFileSync(path.join(film, rel), 'utf8')) };
  });
  if (sousTitresDemandes(timeline)) {
    textes.push({ fichier: 'timeline.json', texte: repliques(timeline).map((r) => r.texte).join(' ') });
  }
  const ecarts = comparerPolices(textes, polices);
  return { ecarts, passes: ecarts.length ? [] : ['tous les caractères affichés existent dans les polices du look'] };
}
