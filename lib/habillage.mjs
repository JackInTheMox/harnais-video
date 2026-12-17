#!/usr/bin/env node
// Habillage : la marque d'une entreprise, dans un dossier à part, réutilisée d'un film à l'autre.
// Le harnais ne contient aucune marque. Changer d'habillage ne touche ni au plugin ni aux scènes.
//
//   mon-habillage/
//     habillage.json   { "nom": "ma-marque", "version": "1.0.0" }
//     look.json        couleurs, polices, tailles (même format que celui d'un film)
//     lexique.json     facultatif : prononciation des sigles et des noms, { "SAV": "èss a vé" }
//     consignes.md     facultatif : règles de la marque, lues par l'agent
//     assets/          facultatif : polices .woff2, logos
//
// Usage : node lib/habillage.mjs verifier <dossier>
//         node lib/habillage.mjs choisir <dossier>   (employé par défaut pour les prochains films)
//         node lib/habillage.mjs retirer
//         node lib/habillage.mjs etat
//
// Déclinaison d'entreprise : un dépôt peut livrer le harnais AVEC sa marque. Il ajoute son dossier et un
// fichier entreprise.json à la racine, { "habillage": "habillages/ma-marque" }, sans changer une ligne de code.
// Cette marque sert alors par défaut, sauf si la personne en a choisi une autre.
import { copyFileSync, cpSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { RACINE } from './chemins.mjs';
import { lireJsonFichier } from './grille.mjs';
import { ecrireProfil, lireProfil } from './profil.mjs';

const COULEURS = ['fond', 'encre', 'accent', 'secondaire'];
const POLICES = ['titre', 'texte'];
const FICHIERS = ['lexique.json', 'consignes.md'];

/** Vérifie un dossier d'habillage et rend son contenu. Lève une erreur qui liste tout ce qui manque. */
export function lireHabillage(dossier) {
  const manques = [];
  const lire = (nom) => {
    if (!existsSync(path.join(dossier, nom))) {
      manques.push(`${nom} est absent`);
      return {};
    }
    return lireJsonFichier(path.join(dossier, nom));
  };
  const fiche = lire('habillage.json');
  const look = lire('look.json');
  if (existsSync(path.join(dossier, 'habillage.json'))) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fiche.nom ?? '')) manques.push('habillage.json : « nom » doit être en minuscules, chiffres et tirets');
    if (!/^\d+\.\d+\.\d+$/.test(fiche.version ?? '')) manques.push('habillage.json : « version » doit ressembler à 1.0.0');
  }
  if (existsSync(path.join(dossier, 'look.json'))) {
    for (const c of COULEURS) if (!look.couleurs?.[c]) manques.push(`look.json : la couleur « ${c} » manque`);
    for (const role of POLICES) {
      const p = look.polices?.[role];
      if (!p?.famille) manques.push(`look.json : la police « ${role} » manque`);
      else if (!p.fichier) manques.push(`look.json : la police « ${role} » n'a pas de fichier`);
      // Une police fournie par le gabarit (Outfit) n'a pas à être recopiée dans l'habillage.
      else if (![dossier, path.join(RACINE, 'gabarit')].some((d) => existsSync(path.join(d, p.fichier)))) manques.push(`look.json : le fichier ${p.fichier} est absent`);
    }
  }
  const lexique = existsSync(path.join(dossier, 'lexique.json')) ? lireJsonFichier(path.join(dossier, 'lexique.json')) : {};
  for (const [mot, dit] of Object.entries(lexique)) if (typeof dit !== 'string' || !dit.trim()) manques.push(`lexique.json : « ${mot} » n'a pas de prononciation`);
  if (manques.length) throw new Error(`Habillage incomplet (${dossier}) :\n  - ${manques.join('\n  - ')}`);
  return { nom: fiche.nom, version: fiche.version, look, lexique };
}

/**
 * Copie l'habillage dans un film. Une copie, pas un lien : un film ancien garde la marque avec
 * laquelle il a été validé, même si l'habillage change ensuite.
 */
export function appliquerHabillage(film, dossier) {
  const h = lireHabillage(dossier);
  const actuel = lireJsonFichier(path.join(film, 'look.json'));
  const look = {
    ...actuel,
    ...h.look,
    tailles: { ...actuel.tailles, ...h.look.tailles },
    espaces: { ...actuel.espaces, ...h.look.espaces },
    charte: { ...h.look.charte, source: `habillage ${h.nom} ${h.version}`, nom: h.nom, version: h.version },
  };
  writeFileSync(path.join(film, 'look.json'), JSON.stringify(look, null, 2) + '\n');
  if (existsSync(path.join(dossier, 'assets'))) cpSync(path.join(dossier, 'assets'), path.join(film, 'assets'), { recursive: true });
  for (const f of FICHIERS) if (existsSync(path.join(dossier, f))) copyFileSync(path.join(dossier, f), path.join(film, f));
  return h;
}

/** Habillage livré par une déclinaison d'entreprise (entreprise.json à la racine), ou null. */
export function habillageEntreprise(racine = RACINE) {
  const fichier = path.join(racine, 'entreprise.json');
  if (!existsSync(fichier)) return null;
  const { habillage } = lireJsonFichier(fichier);
  const dossier = path.join(racine, habillage ?? '');
  if (!habillage || !existsSync(dossier)) throw new Error('entreprise.json : « habillage » doit désigner un dossier du dépôt.');
  return dossier;
}

/** Dossier de l'habillage par défaut, ou null. Un habillage choisi puis déplacé est une erreur, pas un silence. */
export function habillageParDefaut(racine = RACINE) {
  const { charte } = lireProfil();
  if (!charte) return habillageEntreprise(racine);
  if (!existsSync(charte)) throw new Error(`L'habillage par défaut n'est plus à sa place : ${charte}. Le choisir à nouveau, ou le retirer.`);
  return charte;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [action, cible] = process.argv.slice(2);
  try {
    if ((action === 'verifier' || action === 'choisir') && cible) {
      const dossier = path.resolve(cible);
      const h = lireHabillage(dossier);
      if (action === 'choisir') ecrireProfil({ charte: dossier });
      console.log(`OK     Habillage « ${h.nom} » ${h.version}, ${Object.keys(h.lexique).length} mot(s) au lexique.`);
      if (action === 'choisir') console.log('Il sera employé pour les prochains films. Les films existants ne changent pas.');
    } else if (action === 'retirer') {
      ecrireProfil({ charte: null });
      const reste = habillageEntreprise();
      console.log(reste ? `Retour à l'habillage de l'entreprise : ${lireHabillage(reste).nom}.` : 'Plus d\'habillage par défaut : les prochains films partent du look neutre.');
    } else if (action === 'etat') {
      const dossier = habillageParDefaut();
      console.log(dossier ? `Habillage par défaut : ${lireHabillage(dossier).nom} (${dossier})` : 'Aucun habillage par défaut : look neutre.');
    } else {
      console.error('Usage : node lib/habillage.mjs <verifier|choisir|retirer|etat> [dossier]');
      process.exit(1);
    }
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
