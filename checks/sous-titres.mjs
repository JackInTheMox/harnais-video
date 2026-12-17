// Contrôle des sous-titres : ce qui est affiché est ce que la voix dit, en blocs lisibles,
// un seul à la fois, chacun affiché tant que ses mots sont prononcés.
import { blocsDuFilm, reglagesSousTitres, sousTitresDemandes } from '../lib/sous-titres.mjs';
import { optionActive } from '../lib/options.mjs';
import { lireManifeste, repliques } from '../lib/voix.mjs';
import { ecart } from './analyse.mjs';
import { appliquerLexique, comparerAuScript } from './analyse-voix.mjs';
import { SEUILS } from './seuils.mjs';

const fr = (n, d = 2) => n.toFixed(d).replace('.', ',');
const lisible = (t) => t.replace(/ /g, ' ');

/** Fonction pure : écarts des blocs de sous-titres. `blocs` vient de blocsDuFilm. */
export function comparerSousTitres(blocs, { timeline, manifeste, reglages }) {
  const ecarts = [];
  const s = SEUILS.sousTitres;
  const noter = (niveau, message) => ecarts.push(ecart('Sous-titres', niveau, message, { fichier: 'timeline.json' }));

  // Texte affiché contre ce qui a été entendu, réplique par réplique.
  for (const r of repliques(timeline)) {
    const m = manifeste[r.id];
    if (!m) continue;
    const affiche = blocs.filter((b) => b.replique === r.id).map((b) => b.texte).join(' ');
    if (!affiche) {
      noter('bloquant', `La réplique « ${r.id} » n'a aucun sous-titre.`);
      continue;
    }
    if (!m.verifiee) continue; // déjà signalé par le contrôle de la voix
    const c = comparerAuScript(appliquerLexique(affiche, timeline.voix?.lexique), m.entendu, timeline.voix?.lexique);
    if (c.manquants.length || c.ajoutes.length) {
      const details = [
        c.manquants.length ? `affiché mais pas dit : ${c.manquants.join(', ')}` : null,
        c.ajoutes.length ? `dit mais pas affiché : ${c.ajoutes.join(', ')}` : null,
      ].filter(Boolean).join(' ; ');
      noter('bloquant', `Réplique « ${r.id} » : le sous-titre ne suit pas la voix (${details}).`);
    }
  }

  blocs.forEach((b, i) => {
    const nom = `Sous-titre ${i + 1} (« ${lisible(b.texte)} »)`;
    const duree = b.fin - b.debut;
    if (b.lignes.length > reglages.lignes) {
      noter('bloquant', `${nom} : ${b.lignes.length} lignes (maximum ${reglages.lignes}). Raccourcir la phrase ou la couper en deux répliques.`);
    }
    const longue = b.lignes.find((l) => l.length > reglages.caracteres);
    if (longue) noter('bloquant', `${nom} : une ligne de ${longue.length} caractères (maximum ${reglages.caracteres}). Un mot trop long ne se coupe pas : le remplacer.`);
    if (duree < s.dureeMin_s) {
      noter('bloquant', `${nom} : affiché ${fr(duree)} s (minimum ${fr(s.dureeMin_s, 1)} s). Rallonger la phrase précédente ou ralentir la voix.`);
    } else if (b.texte.length / duree > s.caracteresParSecondeMax) {
      noter(
        'bloquant',
        `${nom} : ${fr(b.texte.length / duree, 0)} caractères par seconde (maximum ${s.caracteresParSecondeMax}). Ralentir la voix (voix.vitesse) ou raccourcir la phrase.`,
      );
    }
    if (b.finMots - b.fin > 0.1) {
      noter('bloquant', `${nom} : disparaît ${fr(b.finMots - b.fin)} s avant la fin de ses mots. La réplique déborde sur la suivante ou sur la fin du film.`);
    }
    const suivant = blocs[i + 1];
    if (suivant && suivant.debut < b.fin - 1e-6) noter('bloquant', `${nom} : encore affiché quand le suivant arrive.`);
  });
  return ecarts;
}

export function controleSousTitres(film, timeline, harnais, look) {
  if (!sousTitresDemandes(timeline)) return { ecarts: [], passes: [] };
  const bloquer = (message) => ({ ecarts: [ecart('Sous-titres', 'bloquant', message, { fichier: 'timeline.json' })], passes: [] });
  if (!optionActive('sous-titres')) {
    return bloquer("Ce film demande des sous-titres, mais l'option n'est pas active : lancer /harnais-video:option ajouter sous-titres.");
  }
  if (repliques(timeline).length === 0) {
    return bloquer('Ce film demande des sous-titres mais n\'a pas de voix : les sous-titres suivent les répliques de "voix".');
  }
  const manifeste = lireManifeste(film);
  const reglages = reglagesSousTitres(timeline, look);
  const blocs = blocsDuFilm(timeline, harnais, manifeste, look);
  const ecarts = comparerSousTitres(blocs, { timeline, manifeste, reglages });
  const passes = ecarts.length ? [] : [`sous-titres : ${blocs.length} bloc(s) conformes à la voix, lisibles, un seul à la fois`];
  return { ecarts, passes };
}
