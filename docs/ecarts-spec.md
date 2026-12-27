# Écarts avec la spécification

> **Depuis la version 0.8.0, le harnais s'écarte de la spécification sur le fond.** Le montage imposé (scènes, tempo, look, portes 2 et 3, contrôle de l'histoire, niveaux d'accompagnement) est retiré. Les tableaux ci-dessous décrivent les versions 0.1 à 0.7 et sont gardés comme historique. Ce qui en reste : la correction du son, la voix, les sous-titres, la relecture à froid et le journal d'événements.

Ce que la version 0.1.0 fait autrement que la spécification « Harnais vidéo motion », et pourquoi. À reprendre quand la spécification sera réécrite.

## Ce qui a changé

| Sujet | Spécification | Version 0.1.0 | Raison |
|---|---|---|---|
| Son Tone.js | Généré dans la page, « synchronisé par construction » | Pré-rendu en WAV hors ligne, puis monté comme piste | HyperFrames ne capture pas le son de la page : il ne mixe que des fichiers audio. La synchro reste calculée sur la même grille. |
| Chrome sans interface | Playwright | Le Chrome piloté par HyperFrames | Une dépendance de moins ; HyperFrames télécharge un Chrome si la machine n'en a pas. |
| Contrôles image et texte | Scripts à écrire | `hyperframes check` et `lint`, enveloppés | HyperFrames couvre déjà mise en page, contraste, temps de lecture et déterminisme statique. Le harnais ajoute ses règles et ses seuils. |
| Contraste et texte hors cadre | Bloquants | Bloquants, même quand HyperFrames les classe en avertissement | Fidèle à la spécification. |
| `CLAUDE.md` du film | Méthode, arrêt et budget dans `CLAUDE.md` | Skill `production`, rappelé par un hook de début de session | Un plugin ne peut pas imposer de `CLAUDE.md` ; un skill se met à jour avec le plugin. |
| Commandes | `commands/` | Skills | Recommandation actuelle de Claude Code. |
| `index.html` | Écrit par l'agent | Généré depuis `timeline.json` et `look.json` | Les débuts de scène ne peuvent plus dériver de la timeline. |
| GSAP | Chargé depuis un CDN | Installé à version fixée et servi en local | Rendu sans réseau, version stable. |
| Images figées | « Aucune hors segments déclarés » | Au plus 1 s hors tenue déclarée | Les fins de décélération sont presque immobiles ; sans tolérance, tout film serait en écart. Valeur à étalonner. |
| Déterminisme | Même image rendue deux fois | Trois instants capturés deux fois et comparés à l'octet | Moins cher qu'un double rendu complet. |
| Rendu | Non précisé | Rendu logiciel imposé (`--no-browser-gpu`) | Même résultat d'un rendu à l'autre et d'une machine à l'autre. |

## Ce qui n'est pas fait

| Sujet | État |
|---|---|
| Brouillon basse résolution pour la porte 3 | HyperFrames n'a pas d'option de basse résolution. Le brouillon est en qualité réduite, à la taille du film ; sur les films de référence il n'est pas plus rapide que le rendu final (9,7 s pour 22 s de film). |
| Flou de mouvement | La règle est écrite dans `regles-motion`, mais le harnais ne l'active pas et ne la contrôle pas. HyperFrames le propose (`data-motion-blur`). |
| Re-rendu des seules scènes en écart | Tout le film est re-rendu. À ces durées, le gain serait de quelques secondes. |
| Synchro des bruitages | Placée par construction (`temps(n) + image`), non mesurée dans le rendu. |
| Coupes et transitions | Seules les coupes franches sont comparées aux débuts de scène. Les transitions progressives ne sont pas mesurées. |
| Temps de lecture | Seuils de HyperFrames, non étalonnés. |
| Clonage de voix, musique fournie, Blender | À venir. `/option`, la voix de synthèse (0.2.0) et les sous-titres (0.3.0) sont faits. |
| Sous-titres incrustés par ffmpeg | Dessinés dans la page du film, pas par ffmpeg : le ffmpeg courant n'a pas toujours `libass`, et la page garde la police et les couleurs du look. Un `.srt` est livré à part. |
| Mode autonome | Fait en 0.6.0. La spécification laissait ouvert « quelles portes deviennent des contrôles automatiques » : le choix retenu est les portes 2 (look) et 3 (animatique) ; les portes 1 (brief) et 4 (visionnage) restent à la personne. Le mode guidé n'est qu'une consigne donnée à l'agent : rien ne contrôle qu'il explique. |
| Contrôle de l'histoire | Ajouté en 0.7.0, hors spécification. Un film d'essai avait passé tous les contrôles avec une accroche qui faisait comprendre une fonction inexistante. Seule une fausse promesse élimine. Au départ, le classement éliminait aussi ; il est devenu un avis après un essai où il écartait l'histoire du film préféré à l'aveugle. Un seul essai : à confirmer sur d'autres sujets. |
| Mode dream, banc d'essai, `/mettre-a-jour` | Version 3. Le journal d'événements qui les alimentera est en place. |

## Mesures relevées sur les films de référence (Mac mini M6)

| Film | Durée | Scènes | Rendu final | Tours de boucle | Écarts au rendu complet |
|---|---|---|---|---|---|
| bienvenue | 5 s | 1 | 4,7 s | — | aucun |
| titre | 9 s | 2 | 5,1 s | 1 | aucun |
| lancement | 22 s | 5 | 9,7 s | 3 | volume 2,4 LU trop faible, corrigé par le gain |

Sur le film « lancement », la lecture des planches a trouvé deux défauts que les contrôles automatiques n'avaient pas signalés : la première image de trois scènes était vide juste après la coupe, et un titre débordait du cadre pendant son entrée.

## Voix de synthèse (version 0.2.0)

| Sujet | Spécification | Version 0.2.0 | Raison |
|---|---|---|---|
| Voix contre script | « 0 mot manquant ou ajouté » | Comparaison tolérante aux homophones | Whisper écrit autrement ce qui se prononce pareil (« Arnais » pour « harnais ») ; une comparaison stricte signalerait des fautes qui n'existent pas. |
| Régénération | « Régénérée si un mot diffère » | L'écart est rapporté, l'agent reformule ou complète le lexique | Régénérer la même phrase redonne la même erreur. |
| Voix devant la musique | Non prévu | Contrôle bloquant : au moins 10 LU d'écart | Sur le film de référence, la voix n'était que 1,2 LU au-dessus de la musique avant réglage ; sans mesure, le défaut passait. |
| Transcription | whisper.cpp | `hyperframes transcribe`, qui s'appuie sur whisper.cpp | Déjà fourni par HyperFrames. |
| Python | « Pas de Python » dans le socle | Python 3 requis par l'option seulement, dans un environnement isolé | Kokoro est distribué en Python. Le socle reste sans Python. |

Mesures sur le film `explicatif` (30 s, 4 scènes, 4 répliques) : rendu final en 11,6 s, 3 tours de boucle, une réplique reformulée après le contrôle voix contre script, mixage réglé en deux corrections mécaniques.

## Messages en anglais

Les constats repris de HyperFrames gardent leur texte d'origine, en anglais, avec leur code. Les écarts propres au harnais sont en français.
