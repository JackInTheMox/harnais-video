// Comparaison de la voix générée à son script, mot par mot. Fonctions pures.
// La transcription automatique écrit autrement ce qui se prononce pareil (« Arnais » pour « harnais »,
// « écrivez » pour « écrivait ») : on compare donc des clés de prononciation approchées, pas l'orthographe.

export function mots(texte) {
  return texte
    .toLowerCase()
    .replace(/[’'`\-–—]/g, ' ')
    .normalize('NFD')
    .replace(/[^a-z0-9̀-ͯ\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((m) => m.normalize('NFC'));
}

/** Clé de prononciation approchée d'un mot français (déjà en minuscules, accents décomposés). */
export function cle(mot) {
  let m = mot.replace(/[̀-ͯ]/g, '');
  m = m.replace(/^h/, '');
  m = m.replace(/ph/g, 'f').replace(/qu/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/y/g, 'i');
  m = m.replace(/(er|ez|ee|ees|es|ai|ais|ait|aient|et)$/, 'e');
  m = m.replace(/(.)\1/g, '$1');
  if (m.length > 2) m = m.replace(/[stxdpe]$/, '');
  return m || mot;
}

export function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}

export function memeMot(attendu, entendu) {
  if (attendu === entendu) return true;
  const a = cle(attendu);
  const b = cle(entendu);
  if (a === b) return true;
  const tolerance = Math.max(a.length, b.length) <= 3 ? 0 : Math.max(a.length, b.length) <= 7 ? 1 : 2;
  return distance(a, b) <= tolerance;
}

/**
 * Aligne les mots attendus et entendus (plus longue sous-suite commune, avec tolérance de prononciation).
 * Rend { manquants, ajoutes } : mots du script non entendus, mots entendus hors script.
 */
export function comparerMots(texteAttendu, texteEntendu) {
  const a = mots(texteAttendu);
  const b = mots(texteEntendu);
  const l = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      l[i][j] = memeMot(a[i], b[j]) ? l[i + 1][j + 1] + 1 : Math.max(l[i + 1][j], l[i][j + 1]);
    }
  }
  const manquants = [];
  const ajoutes = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (memeMot(a[i], b[j])) {
      i++;
      j++;
    } else if (l[i + 1][j] >= l[i][j + 1]) manquants.push(a[i++]);
    else ajoutes.push(b[j++]);
  }
  manquants.push(...a.slice(i));
  ajoutes.push(...b.slice(j));
  return { manquants, ajoutes, attendus: a.length, entendus: b.length };
}

/** Applique le lexique de prononciation au texte envoyé à la voix (le texte affiché ne change pas). */
export function appliquerLexique(texte, lexique = {}) {
  let t = texte;
  for (const [graphie, prononciation] of Object.entries(lexique)) {
    const motif = new RegExp(`(?<![\\p{L}\\p{N}])${graphie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'giu');
    t = t.replace(motif, prononciation);
  }
  return t;
}

/**
 * Compare ce qui a été dit à ce qui a été entendu, lexique compris. Quand la voix dit bien un sigle, la
 * transcription l'écrit comme un sigle (« KYC », « K.Y.C. ») et non comme sa prononciation (« Kéy Ouaï Ci ») :
 * chaque terme du lexique entendu est donc remis dans sa forme dite avant la comparaison.
 */
export function comparerAuScript(dit, entendu, lexique = {}) {
  let e = entendu;
  for (const [graphie, prononciation] of Object.entries(lexique)) {
    const lettres = [...graphie].filter((c) => /[\p{L}\p{N}]/u.test(c));
    if (lettres.length < 2) continue;
    e = e.replace(new RegExp(`(?<![\\p{L}\\p{N}])${lettres.join('[.\\-\\s]*')}(?![\\p{L}\\p{N}])`, 'giu'), prononciation);
  }
  return comparerMots(dit, e);
}
