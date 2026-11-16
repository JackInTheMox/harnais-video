// Bande-son du film « explicatif » : une nappe calme et une pulsation discrète, pensées pour passer
// sous une voix. Le harnais baisse cette musique pendant chaque réplique.
window.bande = ({ Tone, temps, image, duree, timeline }) => {
  const sortie = new Tone.Gain(0.35).toDestination();
  const salle = new Tone.Reverb({ decay: 3, wet: 0.25 }).connect(sortie);
  const debuts = timeline.scenes.map((s) => s.debut_mesure * 4);
  const fins = timeline.scenes.map((s) => s.fin_mesure * 4);

  const accords = [
    ["D3", "A3", "D4", "F4"],
    ["Bb2", "F3", "Bb3", "D4"],
    ["G2", "D3", "G3", "Bb3"],
    ["F3", "C4", "F4", "A4"],
  ];
  const nappe = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: "sine" },
    envelope: { attack: 0.8, decay: 0.4, sustain: 0.9, release: 1.4 },
  }).connect(salle);
  nappe.volume.value = -10;
  debuts.forEach((d, i) => {
    const fin = i === debuts.length - 1 ? duree - 0.5 : temps(fins[i]) - 0.1;
    nappe.triggerAttackRelease(accords[i % accords.length], fin - temps(d), temps(d));
  });

  // Pulsation : un coup léger un temps sur deux.
  const coup = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 2.5 }).connect(sortie);
  coup.volume.value = -16;
  for (let n = 0; temps(n) < duree - 0.8; n += 2) coup.triggerAttackRelease(n % 4 === 0 ? "D1" : "A0", 0.14, temps(n) + image);

  // Une note claire à chaque changement de scène, trois hauteurs.
  const cloche = new Tone.Synth({ oscillator: { type: "triangle" }, envelope: { attack: 0.005, decay: 0.6, sustain: 0, release: 0.4 } }).connect(salle);
  cloche.volume.value = -9;
  ["A5", "F5", "C6"].forEach((h, i) => cloche.triggerAttackRelease(h, 0.4, temps(debuts[i + 1]) + image));
};
