// Bande-son du film « lancement » : un accord par scène, une pulsation, un impact à chaque coupe,
// une note qui monte à chaque validation. Tout est placé depuis timeline.json.
window.bande = ({ Tone, temps, image, duree, timeline }) => {
  const sortie = new Tone.Gain(0.74).toDestination();
  const salle = new Tone.Reverb({ decay: 2, wet: 0.2 }).connect(sortie);
  const debuts = timeline.scenes.map((s) => s.debut_mesure * 4); // temps du film où chaque scène commence
  const fins = timeline.scenes.map((s) => s.fin_mesure * 4);

  // Nappe : un accord par scène.
  const accords = [
    ["A2", "E3", "A3", "C4"],
    ["F2", "C3", "F3", "A3"],
    ["D3", "A3", "D4", "F4"],
    ["G2", "D3", "G3", "B3"],
    ["C3", "G3", "C4", "E4", "G4"],
  ];
  const nappe = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "triangle" },
    envelope: { attack: 0.25, decay: 0.3, sustain: 0.85, release: 0.8 },
  }).connect(salle);
  nappe.volume.value = -14;
  debuts.forEach((d, i) => {
    const fin = i === debuts.length - 1 ? duree - 0.4 : temps(fins[i]) - 0.08;
    nappe.triggerAttackRelease(accords[i % accords.length], fin - temps(d), temps(d));
  });

  // Pulsation : un coup par temps, deux hauteurs en alternance ; un contretemps léger dès la deuxième scène.
  const coup = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 3 }).connect(sortie);
  coup.volume.value = -13;
  const contre = new Tone.NoiseSynth({ noise: { type: "white" }, envelope: { attack: 0.001, decay: 0.04, sustain: 0 } });
  contre.connect(new Tone.Filter(6000, "highpass").connect(sortie));
  contre.volume.value = -27;
  for (let n = 0; temps(n) < duree - 0.6; n++) {
    coup.triggerAttackRelease(n % 2 === 0 ? "A0" : "E1", 0.12, temps(n) + image);
    if (n >= debuts[1]) contre.triggerAttackRelease(0.04, temps(n + 0.5));
  }

  // Impact à chaque coupe : trois variantes, une image après l'image.
  const impact = new Tone.MembraneSynth({ pitchDecay: 0.06, octaves: 6 }).connect(salle);
  impact.volume.value = -8;
  const variantes = ["G1", "E1", "A1"];
  debuts.slice(1).forEach((d, i) => impact.triggerAttackRelease(variantes[i % variantes.length], 0.35, temps(d) + image));

  // Validations : une note qui monte à chaque coche (scène 3) et à chaque porte (scène 4).
  const note = new Tone.Synth({ oscillator: { type: "sine" }, envelope: { attack: 0.005, decay: 0.25, sustain: 0, release: 0.2 } }).connect(salle);
  note.volume.value = -12;
  ["D5", "F5", "A5", "D6"].forEach((h, i) => note.triggerAttackRelease(h, 0.2, temps(debuts[2] + 2.5 + i) + image));
  ["G4", "B4", "D5", "G5"].forEach((h, i) => note.triggerAttackRelease(h, 0.2, temps(debuts[3] + 2 + i) + image));
};
