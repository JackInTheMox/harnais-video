// Contrôle de la voix : chaque réplique dit son script, ne déborde ni sur la suivante ni sur la fin du film.
import path from 'node:path';
import { volume } from '../lib/mesures.mjs';
import { lireManifeste, repliques } from '../lib/voix.mjs';
import { ecart } from './analyse.mjs';
import { SEUILS } from './seuils.mjs';

const fr = (n) => n.toFixed(2).replace('.', ',');

/** Fonction pure : écarts de la voix à partir de film.json, de la durée du film et du manifeste. */
export function comparerVoix(fiche, duree, manifeste) {
  const ecarts = [];
  const lignes = repliques(fiche);
  const places = [];
  for (const r of lignes) {
    const m = manifeste[r.id];
    if (!m) {
      ecarts.push(ecart('Voix', 'bloquant', `La réplique « ${r.id} » n'a pas été générée.`, { fichier: 'film.json' }));
      continue;
    }
    if (!m.verifiee) {
      ecarts.push(ecart('Voix contre script', 'avertissement', `La réplique « ${r.id} » n'a pas pu être retranscrite : elle n'est pas vérifiée.`));
    } else if (m.manquants.length || m.ajoutes.length) {
      const details = [
        m.manquants.length ? `mot(s) manquant(s) : ${m.manquants.join(', ')}` : null,
        m.ajoutes.length ? `mot(s) ajouté(s) : ${m.ajoutes.join(', ')}` : null,
      ].filter(Boolean).join(' ; ');
      ecarts.push(
        ecart('Voix contre script', 'bloquant', `Réplique « ${r.id} » : ${details}. Entendu : « ${m.entendu} ». Corriger la prononciation dans le lexique ou reformuler.`, {
          fichier: 'film.json',
        }),
      );
    }
    const debut = r.debut_s;
    places.push({ r, debut, fin: debut + m.duree_s });
  }
  places.sort((a, b) => a.debut - b.debut);
  places.forEach((p, i) => {
    const suivante = places[i + 1];
    if (suivante && p.fin > suivante.debut + 0.02) {
      ecarts.push(
        ecart('Voix', 'bloquant', `La réplique « ${p.r.id} » déborde de ${fr(p.fin - suivante.debut)} s sur « ${suivante.r.id} » : raccourcir le texte ou décaler la suivante.`, {
          fichier: 'film.json',
        }),
      );
    }
    if (p.fin > duree + 0.02) {
      ecarts.push(
        ecart('Voix', 'bloquant', `La réplique « ${p.r.id} » dépasse la fin du film de ${fr(p.fin - duree)} s : allonger le film ou raccourcir le texte.`, {
          fichier: 'film.json',
        }),
      );
    }
  });
  return ecarts;
}

/** Fonction pure : la voix domine-t-elle la musique ? `niveaux` : [{ id, voix, musique }] en LUFS. */
export function comparerNiveaux(niveaux) {
  return niveaux
    .filter((n) => Number.isFinite(n.voix) && Number.isFinite(n.musique) && n.voix - n.musique < SEUILS.voixDevantMusiqueMin_LU)
    .map((n) =>
      ecart(
        'Voix devant la musique',
        'bloquant',
        `Réplique « ${n.id} » : la voix n'est que ${(n.voix - n.musique).toFixed(1).replace('.', ',')} LU au-dessus de la musique (minimum ${SEUILS.voixDevantMusiqueMin_LU}). Monter la voix ou baisser le reste pendant qu'elle parle.`,
        { correction: 'agent' },
      ),
    );
}

/** Mesure, pour chaque réplique, le niveau de la voix et celui du reste du son, sur les pistes du mixage. */
function mesurerNiveaux(film, fiche, manifeste) {
  const { voix, reste } = fiche.voix.pistes ?? {};
  if (!voix || !reste) return null;
  return repliques(fiche)
    .filter((r) => manifeste[r.id])
    .map((r) => {
      const fenetre = { debut: r.debut_s, duree: manifeste[r.id].duree_s };
      return { id: r.id, voix: volume(path.join(film, voix), fenetre).lufs, musique: volume(path.join(film, reste), fenetre).lufs };
    });
}

export function controleVoix(film, fiche, duree) {
  if (repliques(fiche).length === 0) return { ecarts: [], passes: [] };
  const manifeste = lireManifeste(film);
  const ecarts = comparerVoix(fiche, duree, manifeste);
  try {
    const niveaux = mesurerNiveaux(film, fiche, manifeste);
    if (niveaux) ecarts.push(...comparerNiveaux(niveaux));
    else ecarts.push(ecart('Voix devant la musique', 'avertissement', 'Niveaux non mesurés : exporter deux pistes du mixage, la voix seule et le reste, et les déclarer dans film.json (voix.pistes).'));
  } catch (e) {
    ecarts.push(ecart('Voix devant la musique', 'avertissement', `Les niveaux n'ont pas pu être mesurés : ${e.message}`));
  }
  const passes = ecarts.length ? [] : [`voix : ${repliques(fiche).length} réplique(s) conformes à leur script, sans débordement, devant la musique`];
  return { ecarts, passes };
}
