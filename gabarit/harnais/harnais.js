// Bibliothèque partagée du harnais : grille de temps, courbes par rôle, ressorts, décalages, hasard à graine.
// Fichier copié par le harnais : ne pas le modifier dans un film (il est remplacé à chaque préparation).
// Chargé dans la page (window.harnais) et utilisable depuis Node (module.exports).
(function (global) {
  'use strict';

  function creerHarnais(film) {
    var ips = film.timeline.format.ips;
    var bpm = film.timeline.bpm;

    // Image du temps n. Toujours calculée depuis le numéro du temps, jamais par addition :
    // additionner des durées arrondies dérive (2 images sur 32 temps à 128 BPM et 30 images/s).
    function image(n) {
      return Math.round((n * ips * 60) / bpm);
    }
    function imageMesure(n) {
      return image(n * 4);
    }
    function seconde(n) {
      return image(n) / ips;
    }

    var scenes = film.timeline.scenes || [];
    var finMesures = scenes.reduce(function (m, s) { return Math.max(m, s.fin_mesure); }, 0);
    var totalImages = imageMesure(finMesures);

    // Grille locale d'une scène : l'horloge d'une scène repart à 0 à son début.
    function scene(id) {
      var s = scenes.find(function (x) { return x.id === id; });
      if (!s) throw new Error('Scène inconnue dans timeline.json : ' + id);
      var debut = imageMesure(s.debut_mesure);
      var fin = imageMesure(s.fin_mesure);
      var tempsDebut = s.debut_mesure * 4;
      return {
        id: id,
        debutImage: debut,
        finImage: fin,
        debut: debut / ips,
        duree: (fin - debut) / ips,
        temps: (s.fin_mesure - s.debut_mesure) * 4,
        // Seconde locale du temps n de la scène (n = 0 au début de la scène).
        t: function (n) { return (image(tempsDebut + n) - debut) / ips; },
        // Durée en secondes de n temps à partir du temps `depuis` de la scène.
        d: function (n, depuis) {
          var a = depuis || 0;
          return (image(tempsDebut + a + n) - image(tempsDebut + a)) / ips;
        },
        // Seconde locale de la mesure n de la scène.
        mesure: function (n) { return (image(tempsDebut + n * 4) - debut) / ips; },
      };
    }

    // Courbes par rôle (règles de métier) : jamais une seule courbe pour tous les éléments.
    var courbes = {
      entree: 'expo.out',        // entrées : longue décélération
      entreeDouce: 'power4.out',
      camera: 'power2.inOut',    // mouvements de caméra : accélération puis décélération
      sortie: 'power3.in',       // sorties : accélération, 40 à 50 % plus courtes que les entrées
    };

    // Décalages en secondes.
    var decalages = {
      lettres: 1 / ips,          // 1 image
      mots: 0.09,                // 60 à 120 ms
      liste: 0.06,               // 40 à 80 ms
    };

    // Ressort amorti, utilisable comme courbe GSAP (ease: harnais.ressort(0.8)).
    // Amortissement 0,7 à 0,85 pour un rendu premium. À appliquer à la position et à la taille,
    // jamais à l'opacité ni à la couleur.
    function ressort(amortissement) {
      var z = Math.min(0.99, Math.max(0.1, amortissement == null ? 0.8 : amortissement));
      var w = 9 / z; // pulsation choisie pour que le ressort soit posé à p = 1
      var wd = w * Math.sqrt(1 - z * z);
      return function (p) {
        if (p <= 0) return 0;
        if (p >= 1) return 1;
        return 1 - Math.exp(-z * w * p) * (Math.cos(wd * p) + ((z * w) / wd) * Math.sin(wd * p));
      };
    }

    // Hasard reproductible : Math.random est interdit dans une scène.
    function hasard(graine) {
      var a = (graine == null ? 1 : graine) >>> 0;
      return function () {
        a = (a + 0x6d2b79f5) >>> 0;
        var t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    return {
      film: film,
      ips: ips,
      bpm: bpm,
      image: image,
      imageMesure: imageMesure,
      seconde: seconde,
      totalImages: totalImages,
      duree: totalImages / ips,
      scene: scene,
      courbes: courbes,
      decalages: decalages,
      ressort: ressort,
      hasard: hasard,
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { creerHarnais: creerHarnais };
  if (global && global.FILM) global.harnais = creerHarnais(global.FILM);
})(typeof window !== 'undefined' ? window : globalThis);
