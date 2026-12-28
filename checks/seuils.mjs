// Seuils des contrôles. Ce qui bloque est une panne ou une norme de diffusion ; le reste est un conseil.
export const SEUILS = {
  dureeFilm_s: { min: 5, max: 360 },
  // Écart à la durée demandée au-delà duquel on le signale.
  dureeDemandeeTolerance: 0.25,
  // Image figée : une tenue voulue est un choix de rythme (un film préféré à l'aveugle en contient de 1,7 s).
  // On la signale à partir de `conseil` ; au-delà de `bloquant`, c'est probablement un rendu cassé.
  figeConseil_s: 2,
  figeBloquant_s: 5,
  figeDetection: { bruit: 0.001, dureeMin_s: 0.5 },
  // Image noire : pixels quasi noirs sur presque toute l'image.
  noirDetection: { dureeMin_s: 0.1, pixel: 0.05, part: 0.98 },
  // Son.
  lufsMin: -16,
  lufsMax: -14,
  picVraiMax: -1,
  silenceConseil_s: 2,
  silenceDetection: { niveau_dB: -50, dureeMin_s: 0.5 },
  // Voix : elle doit dominer le reste du son d'au moins cet écart pendant qu'elle parle.
  voixDevantMusiqueMin_LU: 10,
  // Sous-titres : vitesse de lecture et durée d'affichage minimale d'un bloc.
  sousTitres: { caracteresParSecondeMax: 20, dureeMin_s: 0.8 },
  // Charte : une couleur vive dont la teinte s'éloigne de toutes celles de la charte est hors charte.
  charte: { imagesParSeconde: 2, largeur: 192, chromaMin: 0.06, ecartTeinte_deg: 25, partConseil: 0.001, partBloquante: 0.005 },
};

/** Relectures de suite avec un écart bloquant avant de s'arrêter et de demander à la personne. */
export const RELECTURES_MAX = 2;
