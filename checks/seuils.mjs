// Seuils des contrôles. Valeurs de départ issues de la spécification, à étalonner sur les films de référence.
export const SEUILS = {
  // Une coupe franche doit tomber sur un début de scène, à une image près.
  coupeToleranceImages: 1,
  // Image figée : durée maximale hors des tenues déclarées dans timeline.json.
  // Les queues de décélération et les débuts d'accélération sont presque immobiles : on les tolère.
  figeHorsTenueMax_s: 1.0,
  figeDetection: { bruit: 0.001, dureeMin_s: 0.5 },
  // Image noire : pixels quasi noirs sur presque toute l'image.
  noirDetection: { dureeMin_s: 0.1, pixel: 0.05, part: 0.98 },
  // Son.
  lufsMin: -16,
  lufsMax: -14,
  picVraiMax: -1,
  silenceDetection: { niveau_dB: -50, dureeMin_s: 0.5 },
  // Voix : elle doit dominer la musique d'au moins cet écart pendant qu'elle parle.
  voixDevantMusiqueMin_LU: 10,
  // Sous-titres : vitesse de lecture et durée d'affichage minimale d'un bloc.
  sousTitres: { caracteresParSecondeMax: 20, dureeMin_s: 0.8 },
  // Déterminisme : instants (part de la durée) capturés deux fois puis comparés.
  instantsDeterminisme: [0.25, 0.5, 0.75],
};

// Polices interdites sauf si la charte du client les impose (look.json : "charte").
export const POLICES_INTERDITES = ['Inter', 'Space Grotesk', 'Instrument Serif', 'Geist', 'JetBrains Mono'];

// Budget de la boucle des images clés.
export const BUDGET = { toursParScene: 5, toursSansProgres: 2 };
