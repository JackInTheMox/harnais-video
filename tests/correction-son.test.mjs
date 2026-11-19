import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conforme, filtreAudio, prochainReglage, resumeCorrection } from '../lib/correction-son.mjs';

test('une piste dans la norme est conforme, une piste muette ne l\'est pas', () => {
  assert.equal(conforme({ lufs: -15, picVrai: -2 }), true);
  assert.equal(conforme({ lufs: -13.9, picVrai: -2 }), false);
  assert.equal(conforme({ lufs: -15, picVrai: -0.5 }), false);
  assert.equal(conforme({ lufs: -Infinity, picVrai: -Infinity }), false);
});

test('trop faible avec de la marge : un simple gain vers −15 LUFS, sans limiteur', () => {
  assert.deepEqual(prochainReglage({ lufs: -22.5, picVrai: -9.2 }), { gain_dB: 7.5, plafond_dB: null });
});

test('trop fort : un gain négatif suffit', () => {
  const r = prochainReglage({ lufs: -11.8, picVrai: 0 });
  assert.ok(Math.abs(r.gain_dB + 3.2) < 1e-9);
  assert.equal(r.plafond_dB, null);
});

test('trop faible mais avec des pics hauts : gain et limiteur sous le plafond', () => {
  const r = prochainReglage({ lufs: -20, picVrai: -3 });
  assert.equal(r.gain_dB, 5);
  assert.ok(Math.abs(r.plafond_dB + 1.3) < 1e-9);
});

test('volume bon mais pic trop haut : limiteur seul, le gain reste nul', () => {
  const r = prochainReglage({ lufs: -15, picVrai: -0.2 });
  assert.equal(r.gain_dB, 0);
  assert.ok(Math.abs(r.plafond_dB + 1.3) < 1e-9);
});

test('après un essai, le volume perdu au limiteur est rattrapé et le plafond baisse si le pic dépasse encore', () => {
  const origine = { lufs: -20, picVrai: -3 };
  const premier = prochainReglage(origine);
  const second = prochainReglage(origine, { reglage: premier, mesure: { lufs: -16.6, picVrai: -0.8 } });
  assert.ok(Math.abs(second.gain_dB - 6.6) < 1e-9);
  assert.ok(second.plafond_dB < premier.plafond_dB);
  // Un essai déjà dans la norme de volume ne change pas le gain.
  const autre = prochainReglage(origine, { reglage: premier, mesure: { lufs: -15.5, picVrai: -0.9 } });
  assert.equal(autre.gain_dB, premier.gain_dB);
});

test('le filtre ffmpeg ne pose un limiteur que si un plafond est demandé', () => {
  assert.equal(filtreAudio({ gain_dB: -3.2, plafond_dB: null }), 'volume=-3.20dB');
  assert.match(filtreAudio({ gain_dB: 5, plafond_dB: -1.3 }), /^volume=5\.00dB,aresample=192000,alimiter=limit=0\.86\d\d:level=false/);
});

test('le résumé dit ce qui a été fait, ou rien si rien n\'a été fait', () => {
  assert.equal(resumeCorrection({ etat: 'conforme', avant: { lufs: -15, picVrai: -2 } }), null);
  const s = resumeCorrection({ etat: 'corrige', avant: { lufs: -22.5, picVrai: -9.2 }, apres: { lufs: -15, picVrai: -1.7 }, reglage: { gain_dB: 7.5, plafond_dB: null } });
  assert.match(s, /−22,5 LUFS, pic −9,2 dBTP → −15,0 LUFS, pic −1,7 dBTP \(gain de 7,5 dB\)/);
  assert.match(resumeCorrection({ etat: 'echec', avant: { lufs: -30, picVrai: -1 }, apres: { lufs: -17, picVrai: -1.1 } }), /n'a pas pu être corrigé/);
});
