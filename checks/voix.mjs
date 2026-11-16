// Contrôle de la voix : chaque réplique dit son script, ne déborde ni sur la suivante ni sur la fin du film.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { volume } from '../lib/mesures.mjs';
import { debutReplique, lireManifeste, repliques } from '../lib/voix.mjs';
import { ecart } from './analyse.mjs';
import { SEUILS } from './seuils.mjs';

const fr = (n) => n.toFixed(2).replace('.', ',');

/** Fonction pure : écarts de la voix à partir de la timeline, de la grille et du manifeste. */
export function comparerVoix(timeline, harnais, manifeste) {
  const ecarts = [];
  const lignes = repliques(timeline);
  const places = [];
  for (const r of lignes) {
    const m = manifeste[r.id];
    if (!m) {
      ecarts.push(ecart('Voix', 'bloquant', `La réplique « ${r.id} » n'a pas été générée.`, { fichier: 'timeline.json' }));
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
          fichier: 'timeline.json',
        }),
      );
    }
    const debut = debutReplique(r, harnais);
    places.push({ r, debut, fin: debut + m.duree_s });
  }
  places.sort((a, b) => a.debut - b.debut);
  places.forEach((p, i) => {
    const suivante = places[i + 1];
    if (suivante && p.fin > suivante.debut + 0.02) {
      ecarts.push(
        ecart('Voix', 'bloquant', `La réplique « ${p.r.id} » déborde de ${fr(p.fin - suivante.debut)} s sur « ${suivante.r.id} » : raccourcir le texte ou décaler la suivante.`, {
          fichier: 'timeline.json',
        }),
      );
    }
    if (p.fin > harnais.duree + 0.02) {
      ecarts.push(
        ecart('Voix', 'bloquant', `La réplique « ${p.r.id} » dépasse la fin du film de ${fr(p.fin - harnais.duree)} s : allonger la dernière scène ou raccourcir le texte.`, {
          fichier: 'timeline.json',
        }),
      );
    } else if (p.r.scene) {
      const s = harnais.scene(p.r.scene);
      const finScene = s.debut + s.duree;
      if (p.fin > finScene + 0.3) {
        ecarts.push(
          ecart('Voix', 'avertissement', `La réplique « ${p.r.id} » parle encore ${fr(p.fin - finScene)} s après la fin de la scène « ${p.r.scene} ».`, {
            fichier: 'timeline.json',
          }),
        );
      }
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
        `Réplique « ${n.id} » : la voix n'est que ${(n.voix - n.musique).toFixed(1).replace('.', ',')} LU au-dessus de la musique (minimum ${SEUILS.voixDevantMusiqueMin_LU}). Monter mixage.voix ou baisser mixage.musique_sous_voix.`,
        { fichier: 'timeline.json', correction: 'script' },
      ),
    );
}

/** Mesure, pour chaque réplique, le niveau de la voix et celui de la musique pendant qu'elle parle. */
export function mesurerNiveaux(film, timeline, harnais) {
  const manifeste = lireManifeste(film);
  const musique = path.join(film, 'assets', 'bande-voix.wav');
  if (!existsSync(musique)) return [];
  const gain = (v) => 20 * Math.log10(v);
  return repliques(timeline)
    .filter((r) => manifeste[r.id])
    .map((r) => {
      const m = manifeste[r.id];
      return {
        id: r.id,
        voix: volume(path.join(film, m.fichier)).lufs + gain(timeline.mixage?.voix ?? 1),
        musique: volume(musique, { debut: debutReplique(r, harnais), duree: m.duree_s }).lufs + gain(timeline.mixage?.musique ?? 1),
      };
    });
}

export function controleVoix(film, timeline, harnais) {
  if (repliques(timeline).length === 0) return { ecarts: [], passes: [] };
  const ecarts = comparerVoix(timeline, harnais, lireManifeste(film));
  try {
    ecarts.push(...comparerNiveaux(mesurerNiveaux(film, timeline, harnais)));
  } catch (e) {
    ecarts.push(ecart('Voix devant la musique', 'avertissement', `Les niveaux n'ont pas pu être mesurés : ${e.message}`));
  }
  const passes = ecarts.some((e) => e.niveau === 'bloquant')
    ? []
    : [`voix : ${repliques(timeline).length} réplique(s) conformes à leur script, sans débordement, devant la musique`];
  return { ecarts, passes };
}
