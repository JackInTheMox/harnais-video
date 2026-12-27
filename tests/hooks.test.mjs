import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { analyserCommande, mots } from '../hooks/commun.mjs';
import { journaliser } from '../lib/journal.mjs';
import { decider, empreinteHistoire, empreinteSources, etatPortes, porteValidee } from '../lib/portes.mjs';

/** Une histoire admise sur la version actuelle du brief : la porte 2 la demande. */
const jugerHistoire = (f) => journaliser(f, 'histoire', { admises: 1, empreinte: empreinteHistoire(f) });

function filmVide() {
  const film = mkdtempSync(path.join(os.tmpdir(), 'harnais-film-'));
  writeFileSync(path.join(film, 'timeline.json'), '{}');
  writeFileSync(path.join(film, 'look.json'), '{}');
  writeFileSync(path.join(film, 'journal.md'), '# Journal\n\n## État\n- Dernière porte franchie : aucune\n\n## Décisions\n_Ce qui a été choisi._\n\n## Écarts ouverts\n');
  mkdirSync(path.join(film, 'compositions'));
  writeFileSync(path.join(film, 'compositions', 'a.html'), '<template></template>');
  return film;
}

test('les mots d\'une commande respectent les guillemets', () => {
  assert.deepEqual(mots('node "/a b/rendre.mjs" \'mon film\' --brouillon'), ['node', '/a b/rendre.mjs', 'mon film', '--brouillon']);
});

test('reconnaît le rendu du harnais, le brouillon et le film visé', () => {
  const film = filmVide();
  const r = analyserCommande(`node "/plugin avec espace/lib/rendre.mjs" "${film}" --brouillon`, '/');
  assert.deepEqual(r, { direct: false, brouillon: true, film });
  assert.equal(analyserCommande('node /p/lib/rendre.mjs .', film).film, film);
  assert.equal(analyserCommande('node /p/lib/rendre.mjs . && echo --brouillon', film).brouillon, false);
  // Chemin Windows
  assert.equal(analyserCommande('node "C:\\\\plugin\\\\lib\\\\rendre.mjs" .', film).direct, false);
});

test('reconnaît un rendu HyperFrames direct, ignore le reste', () => {
  const film = filmVide();
  assert.equal(analyserCommande('npx hyperframes render . -o x.mp4', film).direct, true);
  assert.equal(analyserCommande('npx --yes hyperframes@0.9.56 render', film).direct, true);
  assert.equal(analyserCommande('hyperframes lint .', film), null);
  assert.equal(analyserCommande('ls -la', film), null);
  assert.equal(analyserCommande('', film), null);
});

test('les portes se valident dans l\'ordre', () => {
  const film = filmVide();
  assert.throws(() => decider(film, 2, 'ok'), /porte 1/);
  decider(film, 1, 'ok');
  assert.equal(porteValidee(film, 1), true);
  assert.equal(porteValidee(film, 2), false);
});

test('un refus exige un motif, deux refus de suite arrêtent l\'agent', () => {
  const film = filmVide();
  decider(film, 1, 'ok');
  assert.throws(() => decider(film, 2, 'refus'), /motif/);
  assert.equal(decider(film, 2, 'refus', { motif: 'trop sombre' }).arret, false);
  assert.equal(decider(film, 2, 'refus', { motif: 'encore trop sombre' }).arret, true);
  assert.equal(etatPortes(film)[2].refusDeSuite, 2);
  jugerHistoire(film);
  assert.equal(decider(film, 2, 'ok').arret, false);
  assert.equal(etatPortes(film)[2].refusDeSuite, 0);
});

test('le journal du film garde les décisions dans l\'ordre', () => {
  const film = filmVide();
  decider(film, 1, 'ok', { par: 'Camille' });
  decider(film, 2, 'refus', { motif: 'trop sombre' });
  const md = readFileSync(path.join(film, 'journal.md'), 'utf8');
  assert.match(md, /Dernière porte franchie : 1 \(brief\)/);
  assert.ok(md.indexOf('Porte 1 (brief) : validée par Camille') < md.indexOf('Porte 2 (look) : refusée par client — trop sombre'));
  assert.ok(md.indexOf('Porte 2') < md.indexOf('## Écarts ouverts'));
});

test('l\'empreinte des sources change quand une scène est retouchée', () => {
  const film = filmVide();
  const avant = empreinteSources(film);
  writeFileSync(path.join(film, 'compositions', 'a.html'), '<template>retouche</template>');
  const apres = empreinteSources(film);
  assert.notEqual(avant['compositions/a.html'], apres['compositions/a.html']);
  assert.equal(avant['look.json'], apres['look.json']);
});
