# Journal des changements

## 0.2.0

Première option : la voix de synthèse.

- `/harnais-video:option` : lister, ajouter, retirer une option ; chaque option est vérifiée puis testée avant d'être activée.
- Option `voix-synthese` : voix française locale (Kokoro), répliques déclarées dans `timeline.json`, calées sur les scènes, générées une fois puis reprises du cache.
- Lexique de prononciation, qui ne change que ce que la voix lit.
- La musique baisse d'elle-même pendant chaque réplique.
- Trois contrôles bloquants : voix contre script (transcription Whisper, tolérante aux homophones), débordement d'une réplique, voix devant la musique d'au moins 10 LU.
- Skills `option` et `voix-script` ; film de référence `explicatif` (30 s, quatre répliques).
- Correction : la commande de tests fonctionne sous Windows.

## 0.1.0

Première version : le socle de la spécification, sans voix ni sous-titres.

- Installation : diagnostic de la machine, dépendances à versions fixées dans `~/.harnais-video/`, film de bienvenue rendu et contrôlé.
- Création d'un film depuis un gabarit, en 16:9, 9:16 ou 1:1 ; `look.json` et `timeline.json` comme seules sources du style et du temps.
- Bande-son Tone.js pré-rendue en WAV, placée sur la même grille de temps que l'image.
- Trois contrôles : garde de pré-rendu, images clés, rendu complet ; rapport d'écarts par itération.
- Quatre portes de validation, livraison à la porte 4.
- Hooks : blocage d'un rendu fautif, contrôle après le rendu final, journal d'événements.
- Neuf skills : `installer`, `nouveau-film`, `porte`, `production`, `brief-motion`, `regles-motion`, `timeline`, `controle-rendu`, `revue-planche`.
- Trois films d'exemple, dont deux films de référence.
