// Bande-son du film « titre » : une nappe posée, une pulsation légère, un impact sur la coupe.
window.bande = ({ Tone, temps, image, duree, timeline }) => {
  const sortie = new Tone.Gain(0.62).toDestination();
  const salle = new Tone.Reverb({ decay: 2.4, wet: 0.22 }).connect(sortie);

  // Nappe : deux accords, le second sur la signature.
  const nappe = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 0.5, decay: 0.3, sustain: 0.85, release: 1.2 },
  }).connect(salle);
  nappe.volume.value = -13;
  const coupe = temps(12); // début de la signature (mesure 3)
  nappe.triggerAttackRelease(["D3", "A3", "D4", "F#4"], coupe - 0.1, 0);
  nappe.triggerAttackRelease(["G2", "D3", "G3", "B3", "D4"], duree - coupe - 0.3, coupe);

  // Pulsation : un coup doux sur chaque temps, deux variantes en alternance.
  const coup = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 3 }).connect(sortie);
  coup.volume.value = -14;
  for (let n = 0; temps(n) < duree - 0.6; n++) {
    coup.triggerAttackRelease(n % 2 === 0 ? "D1" : "A0", 0.12, temps(n) + image);
  }

  // Tracé du trait : un souffle qui monte du temps 1 au temps 4.
  const souffle = new Tone.NoiseSynth({ noise: { type: "pink" }, envelope: { attack: 1.2, decay: 0.3, sustain: 0 } });
  souffle.connect(new Tone.Filter(1800, "bandpass").connect(salle));
  souffle.volume.value = -22;
  souffle.triggerAttackRelease(1.5, temps(1));

  // Impact sur la coupe : 3 à 6 dB au-dessus du fond, une image après l'image.
  const impact = new Tone.MembraneSynth({ pitchDecay: 0.06, octaves: 6 }).connect(salle);
  impact.volume.value = -7;
  impact.triggerAttackRelease("G1", 0.4, coupe + image);
};
