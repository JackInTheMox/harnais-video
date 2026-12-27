// Son du film de bienvenue : un accord qui s'ouvre, et une note à chaque arrivée à l'image.
window.bande = ({ Tone, duree, image }) => {
  const sortie = new Tone.Gain(0.8).toDestination();
  const nappe = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.6, decay: 0.3, sustain: 0.8, release: 0.9 },
  }).connect(sortie);
  nappe.volume.value = -15;
  nappe.triggerAttackRelease(['A2', 'E3', 'A3', 'C#4'], duree - 1, 0);
  const note = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 0.8, sustain: 0, release: 0.4 } }).connect(sortie);
  note.volume.value = -12;
  note.triggerAttackRelease('E5', 0.6, image); // le titre se pose
  note.triggerAttackRelease('A5', 0.6, 1 + image); // la phrase arrive
};
