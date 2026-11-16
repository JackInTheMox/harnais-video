// Bande-son du film, calculée hors ligne par le harnais (Tone.js → assets/bande.wav).
// temps(n) : seconde du temps n du film ; image : durée d'une image ; duree : durée du film.
// Règles : le pic d'un bruitage arrive une image après l'impact visuel ; les impacts sont
// 3 à 6 dB au-dessus du fond ; volume final entre −16 et −14 LUFS, pic vrai ≤ −1 dBTP.
window.bande = ({ Tone, temps, image, duree, timeline }) => {
  const sortie = new Tone.Gain(0.8).toDestination();

  // Fond : un accord tenu.
  const nappe = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 0.3, decay: 0.2, sustain: 0.9, release: 0.9 },
  }).connect(sortie);
  nappe.volume.value = -15;
  nappe.triggerAttackRelease(["A2", "E3", "A3", "C#4"], duree - 0.9, 0);

  // Pulsation : un coup par temps.
  const coup = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 4 }).connect(sortie);
  coup.volume.value = -11;
  for (let n = 0; temps(n) < duree - 0.4; n++) coup.triggerAttackRelease("C1", 0.15, temps(n) + image);
};
