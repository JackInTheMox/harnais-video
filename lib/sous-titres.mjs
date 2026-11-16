// Option « sous-titres » : le texte des répliques, découpé en blocs courts et calé sur la voix.
// Le texte affiché est celui du script (timeline.json) ; les instants viennent des mots horodatés
// par la transcription (audio/voix/manifest.json). Les blocs sont dessinés dans la page du film,
// et exportés à part en .srt. Rien à installer : l'option s'appuie sur la voix de synthèse.
import { debutReplique, repliques } from './voix.mjs';

export function sousTitresDemandes(timeline) {
  return Boolean(timeline.sous_titres) && timeline.sous_titres.actifs !== false;
}

/** Réglages effectifs : ceux de timeline.json, complétés par des valeurs tirées du format. */
export function reglagesSousTitres(timeline, look = {}) {
  const { largeur, hauteur, zone } = timeline.format;
  const st = timeline.sous_titres ?? {};
  const taille = st.taille ?? look.tailles?.['sous-titres'] ?? Math.round(Math.min(largeur, hauteur) * 0.043);
  const utile = largeur * 0.8;
  return {
    taille,
    lignes: st.lignes ?? 2,
    caracteres: st.caracteres_par_ligne ?? Math.max(16, Math.min(42, Math.floor(utile / (taille * 0.56)))),
    // Distance au bas de l'image. En format vertical, le bas est pris par l'interface des réseaux.
    bas: st.bas ?? Math.round(hauteur * (zone && zone !== 'standard' ? 0.24 : 0.07)),
  };
}

/** Découpe en mots affichables : la ponctuation isolée (« ? », « : ») reste collée au mot d'avant. */
export function jetons(texte) {
  const sortie = [];
  for (const j of String(texte).trim().split(/\s+/).filter(Boolean)) {
    if (sortie.length && !/[\p{L}\p{N}]/u.test(j)) sortie[sortie.length - 1] += ` ${j}`;
    else sortie.push(j);
  }
  return sortie;
}

const longueur = (liste) => liste.join(' ').length;

/** Répartit des mots sur le moins de lignes possible, de longueurs voisines. */
export function enLignes(liste, caracteres) {
  if (longueur(liste) <= caracteres) return [liste.join(' ')];
  // Deux lignes : la coupe qui équilibre le mieux, sans dépasser la largeur.
  let meilleure = null;
  for (let i = 1; i < liste.length; i++) {
    const a = longueur(liste.slice(0, i));
    const b = longueur(liste.slice(i));
    if (a > caracteres || b > caracteres) continue;
    // On évite de finir la première ligne sur un petit mot (« le », « de », « qu'une ») ; on préfère couper après une virgule.
    const fin = liste[i - 1];
    const malus = /[,;:.!?…]$/.test(fin) ? -6 : fin.replace(/^.*['’]/, '').length <= 3 ? 8 : 0;
    const ecart = Math.abs(a - b) + malus;
    if (!meilleure || ecart < meilleure.ecart) meilleure = { i, ecart };
  }
  if (meilleure) return [liste.slice(0, meilleure.i).join(' '), liste.slice(meilleure.i).join(' ')];
  // Sinon, remplissage ligne à ligne (le contrôle signalera une ligne trop longue ou en trop).
  const lignes = [];
  let ligne = [];
  for (const mot of liste) {
    if (ligne.length && longueur([...ligne, mot]) > caracteres) {
      lignes.push(ligne.join(' '));
      ligne = [];
    }
    ligne.push(mot);
  }
  if (ligne.length) lignes.push(ligne.join(' '));
  return lignes;
}

/** Regroupe les mots en blocs : au plus `lignes` lignes, coupe de préférence après une ponctuation. */
export function enBlocs(liste, { caracteres, lignes }) {
  const capacite = caracteres * lignes - Math.max(0, lignes - 1) * 4; // marge : la coupe de ligne perd de la place
  const blocs = [];
  let bloc = [];
  const tient = (b) => longueur(b) <= capacite && enLignes(b, caracteres).length <= lignes;
  liste.forEach((mot, i) => {
    if (bloc.length && !tient([...bloc, mot])) {
      blocs.push(bloc);
      bloc = [];
    }
    bloc.push(mot);
    const reste = liste.length - i - 1;
    // Fin de phrase ou virgule : on coupe là si le bloc est déjà bien rempli et qu'il reste de quoi faire un bloc.
    if (reste >= 2 && /[,;:.!?…]$/.test(mot.replace(/ /g, '')) && longueur(bloc) >= capacite * 0.4) {
      blocs.push(bloc);
      bloc = [];
    }
  });
  if (bloc.length) blocs.push(bloc);
  // Pas de dernier bloc d'un seul mot : il prend le dernier mot du bloc d'avant.
  const n = blocs.length;
  if (n >= 2 && blocs[n - 1].length === 1 && blocs[n - 2].length >= 3) blocs[n - 1].unshift(blocs[n - 2].pop());
  return blocs;
}

/**
 * Instants de début et de fin de chaque mot du script, en secondes de la réplique.
 * Si la transcription a entendu le même nombre de mots, on reprend ses instants ;
 * sinon on répartit les mots sur la durée parlée, au prorata de leur longueur.
 */
export function instantsDesMots(liste, mots = [], duree) {
  const entendus = [];
  for (const m of mots) {
    if (entendus.length && !/[\p{L}\p{N}]/u.test(m.texte)) entendus[entendus.length - 1].fin = m.fin;
    else entendus.push({ debut: m.debut, fin: m.fin });
  }
  if (entendus.length === liste.length) return entendus;
  const debut = entendus[0]?.debut ?? 0;
  const fin = entendus.at(-1)?.fin ?? duree;
  const total = liste.reduce((s, m) => s + m.length + 1, 0);
  let cumul = 0;
  return liste.map((m) => {
    const a = debut + ((fin - debut) * cumul) / total;
    cumul += m.length + 1;
    return { debut: a, fin: debut + ((fin - debut) * cumul) / total };
  });
}

/** Blocs d'une réplique : [{ lignes, texte, debut, fin }] en secondes de la réplique. */
export function blocsReplique(texte, mots, duree, reglages, { queue = 0.3 } = {}) {
  const liste = jetons(texte);
  const instants = instantsDesMots(liste, mots, duree);
  let i = 0;
  const blocs = enBlocs(liste, reglages).map((bloc) => {
    const premier = instants[i];
    const dernier = instants[i + bloc.length - 1];
    i += bloc.length;
    return { lignes: enLignes(bloc, reglages.caracteres), texte: bloc.join(' '), debut: premier.debut, fin: dernier.fin, finMots: dernier.fin };
  });
  // Un bloc reste affiché jusqu'au suivant ; le dernier tient un court instant après la voix.
  blocs.forEach((b, k) => {
    if (blocs[k + 1]) b.fin = blocs[k + 1].debut;
    else {
      // Le temps de le lire : une demi-seconde, plus 0,3 s par mot.
      const lecture = 0.5 + 0.3 * b.texte.split(/[\s\u00a0]+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
      b.fin = Math.max(b.fin + queue, b.debut + lecture + 0.1);
    }
  });
  return blocs;
}

/** Tous les blocs du film, en secondes du film, dans l'ordre. */
export function blocsDuFilm(timeline, harnais, manifeste, look = {}) {
  if (!sousTitresDemandes(timeline)) return [];
  const reglages = reglagesSousTitres(timeline, look);
  const ips = harnais.ips ?? timeline.format.ips;
  const surImage = (s) => Math.round(s * ips) / ips;
  const blocs = [];
  for (const r of repliques(timeline)) {
    const m = manifeste[r.id];
    if (!m) continue;
    const debut = debutReplique(r, harnais);
    for (const b of blocsReplique(r.texte, m.mots, m.duree_s, reglages)) {
      blocs.push({ replique: r.id, lignes: b.lignes, texte: b.texte, debut: surImage(debut + b.debut), fin: surImage(debut + b.fin), finMots: debut + b.finMots });
    }
  }
  blocs.sort((a, b) => a.debut - b.debut);
  // Jamais deux blocs à la fois, jamais après la fin du film.
  blocs.forEach((b, k) => {
    const limite = Math.min(blocs[k + 1]?.debut ?? Infinity, harnais.duree);
    if (b.fin > limite) b.fin = limite;
  });
  return blocs;
}

const horodatage = (s) => {
  const ms = Math.round(s * 1000);
  const p = (n, l = 2) => String(n).padStart(l, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

/** Fichier .srt des blocs (pour les lecteurs et les réseaux qui affichent leurs propres sous-titres). */
export function versSrt(blocs) {
  return blocs.map((b, i) => `${i + 1}\n${horodatage(b.debut)} --> ${horodatage(b.fin)}\n${b.lignes.join('\n').replace(/ /g, ' ')}\n`).join('\n');
}

const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/ /g, '&nbsp;');

/**
 * Scène générée des sous-titres (harnais/sous-titres.html) : fond transparent, posée au-dessus des autres.
 * Chaque bloc est rendu visible puis caché à des instants fixes : aucun mouvement, aucune horloge.
 */
export function sceneSousTitres(blocs, reglages, { largeur, hauteur }) {
  const arrondi = (n) => Number(n.toFixed(6));
  const paragraphes = blocs.map((b, i) => `    <p id="sous-titre-${i + 1}" class="sous-titre">${b.lignes.map(echapper).join('<br />')}</p>`).join('\n');
  const instants = blocs
    .map((b, i) => `      tl.set("#sous-titre-${i + 1}", { visibility: "visible" }, ${arrondi(b.debut)});\n      tl.set("#sous-titre-${i + 1}", { visibility: "hidden" }, ${arrondi(b.fin)});`)
    .join('\n');
  return `<!-- Fichier généré par le harnais à partir des répliques de timeline.json : ne pas le modifier. -->
<template>
  <style>
    #root { position: absolute; inset: 0; pointer-events: none; }
    .sous-titre {
      position: absolute; left: 0; right: 0; bottom: ${reglages.bas}px; margin: 0 auto; width: fit-content; visibility: hidden;
      background: var(--sous-titres-fond, var(--fond)); color: var(--sous-titres-encre, var(--encre));
      font-family: var(--police-texte, sans-serif); font-size: ${reglages.taille}px; font-weight: 500; line-height: 1.28;
      text-align: center; white-space: nowrap; padding: 0.3em 0.75em 0.36em; border-radius: 0.3em;
    }
  </style>
  <div id="root" data-composition-id="sous-titres" data-width="${largeur}" data-height="${hauteur}">
${paragraphes}
  </div>
  <script>
    (function () {
      const tl = gsap.timeline({ paused: true });
${instants}
      window.__timelines["sous-titres"] = tl;
    })();
  </script>
</template>
`;
}
