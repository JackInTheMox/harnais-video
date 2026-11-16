// Bande-son du film de bienvenue, calculée hors ligne par lib/pre-rendu-son.mjs.
// temps(n) : seconde du temps n ; image : durée d'une image en secondes.
window.bande = ({ Tone, temps, image, duree }) => {
  const sortie = new Tone.Gain(0.8).toDestination();

  // Nappe : un accord tenu qui porte le volume d'ensemble.
  const nappe = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.3, decay: 0.2, sustain: 0.9, release: 0.9 },
  }).connect(sortie);
  nappe.volume.value = -15;
  nappe.triggerAttackRelease(['A2', 'E3', 'A3', 'C#4'], duree - 0.9, 0);

  // Pulsation : un coup par temps, dont le pic arrive une image après l'impact visuel.
  const coup = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 4 }).connect(sortie);
  coup.volume.value = -11;
  for (let n = 0; temps(n) < duree - 0.4; n++) coup.triggerAttackRelease('C1', 0.15, temps(n) + image);
};
