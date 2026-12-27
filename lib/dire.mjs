#!/usr/bin/env node
// Génère les répliques déclarées dans film.json et les compare à leur texte. Avec l'option « sous-titres »,
// écrit aussi sous-titres.srt et voix/sous-titres.json, calés sur la voix.
// Usage : node lib/dire.mjs [dossier-du-film]
// Code de sortie : 0 si chaque réplique dit son texte, 2 sinon, 1 erreur.
import { AUCUN_FILM, chargerFilm, trouverFilm } from './film.mjs';
import { ecrireSousTitres } from './sous-titres.mjs';
import { genererVoix, repliques } from './voix.mjs';

try {
  const film = trouverFilm(process.argv[2] ?? '.');
  if (!film) throw new Error(AUCUN_FILM);
  const fiche = chargerFilm(film);
  if (repliques(fiche).length === 0) throw new Error('film.json ne déclare aucune réplique, à voix.repliques.');
  const manifeste = genererVoix(film, fiche);
  let fautes = 0;
  for (const r of repliques(fiche)) {
    const m = manifeste[r.id];
    const faute = m.manquants.length + m.ajoutes.length > 0;
    if (faute) fautes++;
    console.log(`${faute ? 'ÉCART ' : m.verifiee ? 'OK    ' : '?     '} ${r.id} : ${m.fichier}, ${m.duree_s} s, à placer à ${r.debut_s} s${faute ? `. Entendu : « ${m.entendu} »` : ''}`);
  }
  const blocs = ecrireSousTitres(film, fiche, manifeste);
  if (blocs) console.log(`Sous-titres : ${blocs} bloc(s) dans sous-titres.srt et voix/sous-titres.json.`);
  process.exit(fautes ? 2 : 0);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
