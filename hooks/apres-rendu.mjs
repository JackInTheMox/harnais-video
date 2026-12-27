#!/usr/bin/env node
// Après chaque commande : si film.mp4 est nouveau, il est contrôlé et le rapport est remis à l'agent.
// Peu importe l'outil qui l'a fabriqué. Le contrôle ne dépend pas de la mémoire de l'agent.
import { existsSync, statSync } from 'node:fs';
import { controler } from '../checks/controler.mjs';
import { mp4DuFilm } from '../lib/film.mjs';
import { lireJournal } from '../lib/journal.mjs';
import { flux } from '../lib/mesures.mjs';
import { contexte, filmDeLaCommande, lireEntree } from './commun.mjs';

const entree = await lireEntree();
if (entree.tool_name !== 'Bash') process.exit(0);
const film = filmDeLaCommande(entree.tool_input?.command, entree.cwd);
if (!film || !existsSync(mp4DuFilm(film))) process.exit(0);

const dernier = lireJournal(film).filter((e) => e.type === 'controle').pop();
if (dernier && statSync(mp4DuFilm(film)).mtimeMs <= Date.parse(dernier.ts)) process.exit(0);
try {
  flux(mp4DuFilm(film));
} catch {
  process.exit(0); // fichier encore en cours d'écriture : le prochain passage s'en chargera
}

try {
  const r = controler(film);
  const suite =
    r.bloquants > 0
      ? 'Corriger les écarts bloquants, puis refaire film.mp4.'
      : "Aucun écart bloquant. Ouvrir reports/telephone.jpg et agrandir ce qui s'y lit mal. Une fois le film à votre goût : relecture à froid (skill relecture-a-froid), puis visionnage par la personne.";
  contexte('PostToolUse', `film.mp4 a été contrôlé.\n${r.texte}\nRapport : ${r.fichier}\n${suite}`);
} catch (e) {
  contexte('PostToolUse', `Le contrôle de film.mp4 n'a pas pu tourner : ${e.message}`);
}
