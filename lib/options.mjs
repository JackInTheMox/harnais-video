// Catalogue des options : ce que chacune apporte, installe et exige. Le socle n'en a besoin d'aucune.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { DONNEES } from './chemins.mjs';
import { ecrireProfil, lireProfil } from './profil.mjs';

const WINDOWS = process.platform === 'win32';

export function dossierOption(nom) {
  return path.join(DONNEES, 'options', nom);
}

/** Python de l'environnement isolé de l'option voix (jamais le Python du système). */
export function pythonVoix() {
  const venv = path.join(dossierOption('voix-synthese'), 'venv');
  return WINDOWS ? path.join(venv, 'Scripts', 'python.exe') : path.join(venv, 'bin', 'python');
}

function lancer(cmd, args, options = {}) {
  return spawnSync(cmd, args, { encoding: 'utf8', ...options });
}

/** Trouve un Python 3 sur la machine, ou rend null. */
export function pythonSysteme() {
  for (const [cmd, args] of [['python3', []], ['python', []], ['py', ['-3']]]) {
    const r = lancer(cmd, [...args, '--version'], { shell: WINDOWS });
    if (!r.error && r.status === 0 && /Python 3\.(\d+)/.test(r.stdout + r.stderr)) {
      return { cmd, args, version: /Python (3\.\d+\.\d+)/.exec(r.stdout + r.stderr)?.[1] };
    }
  }
  return null;
}

export const OPTIONS = {
  'voix-synthese': {
    titre: 'Voix de synthèse',
    besoin: 'Explicatifs narrés : une voix française lit le texte du film.',
    installe: 'Kokoro (voix locale) dans un environnement Python isolé, et un modèle Whisper pour comparer la voix au script.',
    poids: 'environ 1 Go (220 Mo pour Kokoro, 310 Mo de modèle de voix, 490 Mo de modèle Whisper)',
    precautions: 'Aucune. Tout reste sur la machine.',
    prerequis: 'Python 3 (macOS : `brew install python` ; Windows : `winget install Python.Python.3.12`)',
    installee() {
      return existsSync(pythonVoix());
    },
    installer() {
      const py = pythonSysteme();
      if (!py) throw new Error(`Python 3 est introuvable. ${this.prerequis}.`);
      const dossier = dossierOption('voix-synthese');
      mkdirSync(dossier, { recursive: true });
      console.log(`Environnement Python isolé (Python ${py.version}) dans ${dossier}…`);
      let r = lancer(py.cmd, [...py.args, '-m', 'venv', path.join(dossier, 'venv')], { stdio: 'inherit', shell: WINDOWS });
      if (r.status !== 0) throw new Error("L'environnement Python n'a pas pu être créé.");
      console.log('Installation de Kokoro…');
      r = lancer(pythonVoix(), ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', 'kokoro-onnx', 'soundfile'], { stdio: 'inherit' });
      if (r.status !== 0) throw new Error("Kokoro n'a pas pu être installé.");
    },
    retirer() {
      rmSync(dossierOption('voix-synthese'), { recursive: true, force: true });
    },
    verifier() {
      if (!existsSync(pythonVoix())) return { ok: false, detail: 'environnement Python absent' };
      const r = lancer(pythonVoix(), ['-c', 'import kokoro_onnx, soundfile']);
      return r.status === 0 ? { ok: true, detail: 'Kokoro prêt' } : { ok: false, detail: 'Kokoro ne se charge pas' };
    },
  },
  'sous-titres': {
    titre: 'Sous-titres',
    besoin: 'Films vus sans le son : le texte de la voix s\'affiche en blocs courts, calés sur ce qu\'elle dit.',
    installe: 'Rien de plus : les sous-titres réutilisent la voix de synthèse et sa transcription.',
    poids: 'aucun',
    precautions: 'Aucune.',
    prerequis: 'l\'option voix-synthese',
    installee() {
      return true;
    },
    installer() {
      if (!optionActive('voix-synthese')) {
        throw new Error("Les sous-titres suivent la voix : ajouter d'abord l'option voix-synthese (/harnais-video:option ajouter voix-synthese).");
      }
    },
    retirer() {},
    verifier() {
      return optionActive('voix-synthese')
        ? { ok: true, detail: 'prêts (calés sur la voix de synthèse)' }
        : { ok: false, detail: "l'option voix-synthese n'est pas active" };
    },
  },
};

export function optionsActives() {
  return (lireProfil().options ?? []).filter((n) => OPTIONS[n]);
}

export function optionActive(nom) {
  return optionsActives().includes(nom);
}

export function activer(nom) {
  const options = new Set(lireProfil().options ?? []);
  options.add(nom);
  ecrireProfil({ options: [...options].sort() });
}

export function desactiver(nom) {
  ecrireProfil({ options: (lireProfil().options ?? []).filter((n) => n !== nom) });
}
