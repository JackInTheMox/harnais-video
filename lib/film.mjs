// Un film du harnais : un brief, un fichier film.json, et film.mp4 quand il est fabriqué.
// Tout le reste (outils, code, son) appartient à l'agent, dans atelier/.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const FORMATS = {
  '16:9': { largeur: 1920, hauteur: 1080, zone: 'standard' },
  '9:16': { largeur: 1080, hauteur: 1920, zone: 'reels' },
  '1:1': { largeur: 1080, hauteur: 1080, zone: 'standard' },
};

export const mp4DuFilm = (film) => path.join(film, 'film.mp4');

export function estUnFilm(dossier) {
  return existsSync(path.join(dossier, 'film.json')) && existsSync(path.join(dossier, 'brief.md'));
}

/** Film fait avec une version 0.7 ou plus ancienne : le harnais actuel ne sait plus le rendre. */
export function estUnAncienFilm(dossier) {
  return !estUnFilm(dossier) && existsSync(path.join(dossier, 'timeline.json')) && existsSync(path.join(dossier, 'look.json'));
}

/** Remonte depuis `depart` jusqu'à un dossier qui répond à `test`, ou rend null. */
export function remonter(depart, test) {
  let d = path.resolve(depart);
  for (;;) {
    if (test(d)) return d;
    const parent = path.dirname(d);
    if (parent === d) return null;
    d = parent;
  }
}

export const trouverFilm = (depart) => remonter(depart, estUnFilm);

export const AUCUN_FILM = 'Aucun film trouvé ici : le dossier doit contenir brief.md et film.json.';

/** Lit film.json et refuse un fichier incomplet, avec un message qui dit quoi corriger. */
export function chargerFilm(film) {
  let f;
  try {
    f = JSON.parse(readFileSync(path.join(film, 'film.json'), 'utf8'));
  } catch (e) {
    throw new Error(`film.json illisible : ${e.message}`);
  }
  for (const cle of ['largeur', 'hauteur', 'ips']) {
    if (!Number.isFinite(f.format?.[cle]) || f.format[cle] <= 0) throw new Error(`film.json : format.${cle} manquant ou invalide.`);
  }
  return f;
}

/** Empreinte d'un fichier, ou null s'il est absent. */
export function empreinteFichier(fichier) {
  return existsSync(fichier) ? createHash('sha256').update(readFileSync(fichier)).digest('hex') : null;
}

function empreinte(film, noms) {
  const h = createHash('sha256');
  for (const nom of noms) h.update(`${nom}\0${empreinteFichier(path.join(film, nom)) ?? 'absent'}\0`);
  return h.digest('hex');
}

/** Ce que le contrôle a mesuré : le film et sa fiche. */
export const empreinteControle = (film) => empreinte(film, ['film.mp4', 'film.json']);

/** Ce que le relecteur a jugé : le film, le brief et les sources. */
export const empreinteRelecture = (film) => empreinte(film, ['film.mp4', 'brief.md', ...sourcesTexte(film)]);

/** Sources en texte, seules à pouvoir être confrontées au film. Chemins depuis le dossier du film. */
export function sourcesTexte(film) {
  const dossier = path.join(film, 'sources');
  if (!existsSync(dossier)) return [];
  return readdirSync(dossier, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(md|txt|json|csv)$/i.test(e.name))
    .map((e) => path.relative(film, path.join(e.parentPath ?? e.path, e.name)).split(path.sep).join('/'))
    .sort();
}
