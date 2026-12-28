# Journal des changements

## 0.15.0

- **Nouveau skill facultatif, `ebauches`**, demandé par la personne : trois ébauches muettes d'environ 8 secondes pour la faire réagir, puis une histoire tirée de ses mots, à valider avant le brief. Constaté sur un seul film : l'histoire est née des réactions à trois ébauches, et la personne a jugé le film « très bien ». Une ébauche n'est ni contrôlée ni relue à froid comme un film. Le skill ne part que sur demande.
- **Le sujet d'une ébauche se reconnaît** (`lib/ebauches.mjs`), accepté par la personne : un juge isolé par ébauche répond à une seule question, « de quoi parle cette vidéo ? ». Constaté au premier essai : la personne n'avait reconnu le sujet que dans une ébauche sur trois. Trois juges ont ensuite donné le même résultat, en 16 secondes. Un seul essai. Jamais sur le goût, et une seule correction.

## 0.14.0

- **Un film à plusieurs parties se découpe en unités**, pour l'améliorer au bon niveau. Demandé par la personne. Constaté sur un film de cinq projets : trois tours sur le film entier ont laissé de côté des défauts propres à un seul chapitre, pourtant signalés par plusieurs juges. Isolés, les passages entre chapitres ont gagné sur trois axes, validés par les juges en quatre essais. Un seul film.
- `lib/unites.mjs` crée les chapitres et les mécanismes (ouverture, passages, fin), chacun comme un petit film avec son brief, son contrôle et ses tours, et dit lesquels sont prêts. La méthode est dans `skills/production/decoupage.md`.
- Chaque chapitre prend l'identité du projet qu'il présente, les mécanismes gardent celle de la personne. Demandé par la personne : la charte commune effaçait celle de deux projets sur cinq.
- `affiner.mjs causes` prépare et lance les trois juges qui cherchent la cause, jusque-là à monter à la main. `affiner.mjs trancher` laisse deux juges choisir dans une unité. Pour le film entier, la personne décide toujours.
- **Les juges voient toutes les images d'un film long.** Le lot de planches est recompressé avant d'être remis, sans changer ses dimensions (`alleger`, dans `lib/juge.mjs`). Constaté sur un film de six minutes : 30 Mo de planches, le relecteur n'avait gardé que les dernières et laissait passer des mentions illisibles. À 12 Mo, il a ouvert les 79 images et trouvé deux textes trop petits.
- **La boucle sait quand sortir.** Demandé par la personne, sans nombre de tours arbitraire. `trancher` mesure le gain d'un tour (effets gagnés moins effets perdus) et le compare au désaccord des deux juges : en dessous, il ne se distingue pas du hasard. Deux tours de suite écartés ou sans gain net arrêtent l'unité. Sur les 11 tours mesurés, 5 étaient sans gain net, jamais deux de suite. Une règle « au moins la moitié du gain précédent » aurait arrêté deux fois juste avant un tour très utile.
- La relecture à froid ne bloque plus sur la taille d'un texte secondaire, seulement sur un texte indispensable (nom, chiffre, source, avertissement). Constaté : trois relectures d’un même film ont chacune bloqué sur un autre texte trop petit.
- **Le relecteur juge l'importance de chaque texte** (écart `importance`, conseil). Constaté par la personne : « non essayé par nous » revenait dans les cinq clips et prenait le haut du tableau final, alors qu'il n'apporte rien au spectateur. Aucun contrôle ne l'avait relevé, et la relecture classait même tout avertissement parmi les textes indispensables. Une précaution se dit désormais une fois, en petit. Essayé deux fois sur ce film : la question posée parmi les autres n'a rien donné ; posée à part, elle a trouvé six répétitions, mais le relecteur a jugé la mention utile par prudence. Tout message dit trois fois ou plus est donc montré à la personne, quel que soit son avis.
- **Le brief demande ce que le spectateur fera ensuite**, et la fin du film lui en donne le moyen. Constaté par la personne : la fin d'un classement laissait lire des noms sans permettre d'aller voir les projets. Trois QR codes et leurs adresses ont remplacé une mention inutile.
- **L'image de fin laisse le bas libre.** Constaté par la personne, capture à l'appui : en pause, la barre du lecteur cachait le dernier rang et un QR code.
- **Partir du visuel original quand sa licence le permet.** Constaté par la personne : un personnage officiel, sous licence MIT, avait été redessiné en moins bien, parce que la consigne écartait toute reprise.
- Un signe déjà expliqué dans le film remplace la phrase : « 1 287 ★/j » au lieu de « étoiles par jour compté ».
- `affiner` demande de mettre le brief à jour avant de juger, quand une correction change la demande. Constaté deux fois le même jour : les juges ont écarté une version parce que l'ancien brief l'interdisait.

## 0.13.0

- **L'image du rythme** (`lib/mouvement.mjs`), proposée par la personne : une case par seconde, où toutes les images de la seconde sont superposées. Gris pour ce qui n'a pas bougé, teal pour le début de la seconde, rose pour la fin. Le relecteur et les juges de `affiner` la reçoivent en plus des planches. Constaté sur un film de cinq minutes : tripler le nombre d'images ne changeait pas l'avis des juges, alors qu'avec elle deux juges sur deux ont vu une différence de rythme qu'ils jugeaient « égale » sans elle. Un seul essai.
- Elle sert au rythme seulement, et ne bloque jamais. Un juge y a vu deux textes se recouvrir alors qu'ils se succédaient : la consigne interdit d'y juger la lisibilité.

## 0.12.0

- **Films jusqu'à 6 minutes**, au lieu de 90 secondes. L'ancien plafond datait du premier jour du dépôt, sans raison notée ni défaut constaté. Demandé par la personne pour un top 5 à une minute par projet. Au-delà de 90 secondes, le relecteur reçoit une image par seconde au lieu de deux, et plus de temps pour lire : il voit donc moins finement la durée des textes. Au-delà de 100 secondes, la vue téléphone est découpée en plusieurs fichiers.
- **Le film de démonstration a ses textes en anglais** dans `README.en.md`.

## 0.11.0

- Le conseil sur la musique est plus précis : doser image, son et silence selon le moment, pour que chaque temps fort soit précédé d'un temps plus retenu. Il remplace « oser le silence et les écarts de volume ». Constaté sur un film où la musique appuyait une tension que l'image portait déjà : une fois retirée, la personne a préféré.
- Dans la boucle `affiner`, chaque changement dit d'avance comment on saura que c'est mieux, par une question sur ce que le spectateur perçoit. Un agent neuf y répond à l'aveugle avant le choix de la personne, qui décide toujours. Constaté sur sept tours : chaque version était préférée à la précédente, mais les notes sur 30 bougeaient à peine, et rien ne disait si le changement avait produit l'effet promis.
- `affiner` propose neuf effets généraux, valables d'un film à l'autre, pour écrire cette question : compréhension, cause, suivi du sujet, temps fort, émotion, mémoire, progression, attention, fin. Ils décrivent ce que le spectateur perçoit et laissent le moyen à l'agent. Ils aident à choisir, rien n'est bloqué.
- `affiner` cherche d'abord la cause qui limite le film entier : trois agents neufs proposent des hypothèses, sans connaître les défauts déjà relevés, et l'agent qui corrige choisit le moyen. Constaté sur un film affiné défaut par défaut : les trois regards ont désigné la construction du récit, que presque aucun juge n'avait relevée, et la prédiction a été confirmée à l'aveugle. Un seul essai pour l'instant.
- `affiner` conseille de comparer aussi à la version de départ. Constaté : deux tours préférés à la version précédente n'avaient rien apporté par rapport au départ.
- Consignes allégées : `production` et `relecture-a-froid` perdent environ un quart de leurs mots ; `affiner` s'allonge, car la boucle fait plus. Les conseils sur la façon de faire (musique, choix du modèle, lecture des mesures) sont retirés ou réduits à une ligne. Les questions sur le changement raconté et sur le dosage arrivent une fois le film fait, pour le vérifier, et non plus avant, pour l'orienter. Constaté par un agent neuf qui lisait les consignes : une théorie du bon film était donnée avant que l'agent ait cherché son idée. Aucune protection retirée.
- **Juges isolés.** La relecture à froid (`relecture.mjs relire`) et la question posée avant de montrer A et B (`affiner.mjs juger`) passent par une session neuve de Claude Code, sur une copie du dossier, avec le seul outil de lecture (`lib/juge.mjs`). Constaté : un sous-agent ordinaire reçoit les derniers messages de la personne, et des juges « à l'aveugle » connaissaient donc sa préférence. Si la session isolée est impossible, le sous-agent `relecteur` reste le repli, et la personne en est avertie.
- **Un texte nouveau, le temps de le lire.** L'agent vérifie, texte par texte, que rien de nouveau n'apparaît ou ne bouge ailleurs avant la fin de la lecture. Le relecteur le signale en conseil. Constaté par la personne sur plusieurs films. Sur un film où elle avait eu du mal à lire, le relecteur relève quatre moments, contre un seul avant.
- **Parcours du regard** (`lib/regard.mjs`), pour information : le rapport simule où l'œil est appelé par ce qui apparaît, et donne le moment le plus dispersé et le plus posé du film. Demandé par la personne, dont le préféré de six films est aussi celui qui fait le plus courir l'œil : un saut n'est donc pas un défaut. Réglé sur six films horizontaux ; il ne sert pas à comparer deux films.
- **Deux intentions avant la réalisation** : le spectateur ressent le changement sans avoir à lire ; chaque élément, image, son et silence, sert l'idée du film. L'allègement avait déplacé la première après le film et retiré le conseil sur la musique. Constaté sur deux essais à l'aveugle, où les consignes publiées ont été préférées. Écrites comme des effets à atteindre, sans imposer le moyen. Au troisième essai, avec elles, la version allégée est préférée à l'aveugle. Un seul film de chaque côté : un indice, pas une preuve.
- **Flashs** : le contrôle bloque un film où une large zone clignote plus de trois fois par seconde, d'après la norme d'accessibilité (WCAG 2.2, critère 2.3.1). C'est une norme de sécurité, pas un défaut constaté. Les flashs rouges et les motifs qui s'inversent sur place ne sont pas mesurés. Le contraste des textes a été essayé et retiré : il prenait des dessins pour du texte.
- **Présentation en anglais** : `README.en.md`. Le plugin, ses rapports et son guide restent en français.
- **Le relecteur répond dans la langue du brief**, et cite les textes du film sans les traduire. Constaté sur un film en anglais : il répondait tantôt en français, tantôt en anglais.

## 0.10.0

- Nouveau skill `affiner` et commande `lib/affiner.mjs` : améliorer un film fini, un défaut par tour. La version d'avant est mise de côté, puis la personne compare l'avant et l'après à l'aveugle. La boucle s'arrête si elle préfère l'ancienne ou ne voit pas de différence. L'histoire est vérifiée d'abord : lors du seul essai fait, sur un film de 15 secondes, la personne n'avait pas vu de différence après la retouche, alors que l'histoire restait trop peu claire.
- La relecture à froid a un point de contrôle de plus, `style` : le relecteur dit si l'image porte le message sans l'aide des textes, l'accompagne ou le gêne, puis ce que le style choisi y ajoute. C'est un conseil, il ne bloque pas.
- Nouvelle règle : le changement raconté doit se lire dans le mouvement et dans le son, pas seulement dans les textes. Elle vaut avec ou sans personnage. Constaté sur un film dont l'histoire se comprenait par les phrases, alors que la personne ne sentait ni la contrainte ni la libération.
- Nouveau contrôle, la courbe de tension : le rapport dessine le mouvement et le son seconde par seconde, puis compare l'avant et l'après du changement noté dans `film.json` (`changement`). Le relecteur dit s'il les perçoit sans lire. C'est un conseil, il ne bloque pas : la mesure voit des signes physiques, pas l'émotion.
- L'agent note pourquoi le style choisi sert l'idée du film, et le dit au visionnage. Constaté sur quatre films qui racontent la même histoire : dans les deux préférés, une simple ligne du style suffisait à dire « règle ».
- Six rendus de plus dans `style-visuel` : 3D à facettes peinte (avec Blender, s'il est déjà installé), manga, pantins raides, plans de verre, fil de fer en 3D, personnage dessiné sur décor en 3D. Chacun a été essayé en images avant d'écrire sa fiche.

## 0.9.0

- Nouveau skill `mise-en-scene` : une bibliothèque de 29 styles (metteurs en scène, animés, mouvements de cinéma), décrits par leur récit, leur montage, leur cadre, leur musique et leur rythmique. L'agent y puise s'il le souhaite et choisit lui-même. Aucun contrôle ne porte sur ce choix.
- Nouveau skill `style-visuel` : une bibliothèque de 26 rendus (silhouette, papier découpé, typographie, isométrie…). Chaque fiche dit ce que le style anime bien, ce qu'il anime mal et comment le fabriquer. Facultative elle aussi : la charte passe avant.
- Chaque contrôle écrit une vue du film à la taille d'un téléphone, `reports/telephone.jpg`. L'agent doit la regarder avant la relecture : deux relecteurs de suite y avaient trouvé des textes trop petits.
- Le rapport de contrôle décrit l'accord entre l'image et le son : les gestes forts qui tombent avec un son, et les instants de ceux qui n'en ont pas. Sans seuil : sur treize films, cet accord ne prédit pas la préférence.
- Conseil de dosage des modèles selon l'étape : le plus fort pour l'idée, l'histoire et la musique, un plus léger pour les corrections vérifiables. Le relecteur garde le modèle de la session.
- La relecture à froid regarde aussi l'attention : tout ce qui s'affiche en même temps doit pouvoir être lu et suivi. C'est un conseil, le temps de l'essayer sur plusieurs films.
- Les planches montrées aux relecteurs gardent les couleurs exactes du film. Le teal et le rose y étaient légèrement décalés.
- Un film de démonstration en tête du README, réalisé avec le harnais.

## 0.8.0

Le mode libre remplace l'ancien déroulé. **Rupture : un film fait avec la version 0.7 ou plus ancienne ne se rend plus.** Pour le retoucher, garder la version 0.7.0.

- L'agent est libre de l'histoire, du dessin, du rythme, de la musique et des outils. Dans des essais à l'aveugle, les films faits librement ont été préférés trois fois sur trois.
- Deux portes au lieu de quatre : `brief` avant de fabriquer, `film` au visionnage. Les deux restent à la personne.
- Un seul contrôle, sur `film.mp4`, quel que soit l'outil qui l'a fabriqué. Il part seul quand le film change.
- Nouveau contrôle de charte : les teintes étrangères sont mesurées dans l'image, les polices cherchées dans le code.
- Une image figée ne bloque qu'au-delà de 5 s. L'ancien seuil d'une seconde aurait refusé un film apprécié.
- La relecture à froid porte sur le film fini. Le relecteur dit ce qu'il comprend, puis lit le brief et les sources. La vérité, le contenu, les refus et la lisibilité bloquent ; le goût conseille.
- HyperFrames et Tone.js deviennent des briques facultatives (skill `briques`).
- La voix et les sous-titres se déclarent dans `film.json`, en secondes. Les sous-titres sont dessinés par l'agent.
- Retirés : `timeline.json`, `look.json`, les règles de motion, les variantes de look, le contrôle de l'histoire, les niveaux d'accompagnement, trois films d'exemple.

## 0.7.0

Le contrôle de l'histoire, entre le brief et l'écriture des scènes.

- L'agent écrit au moins trois histoires dans `histoires.json`. Deux sous-agents `juge` neufs les lisent à l'aveugle, dans un ordre différent, et disent d'abord ce qu'ils comprennent.
- La vérité d'abord : une histoire qui fait comprendre une chose que la source ne dit pas est écartée, quel que soit son rang.
- L'accroche et l'histoire entière sont classées séparément. Ce classement est un avis : il propose une histoire et n'en écarte aucune. Aucune note, aucun seuil chiffré. Une histoire de référence peut servir de repère.
- La porte 2 est refusée sans histoire admise sur la version actuelle du brief, en mode autonome aussi. La personne peut passer outre avec un motif (`--malgre-histoire`), et c'est journalisé.
- Les images clés signalent un texte de l'histoire retenue qui n'est dans aucune scène.
- Deux jugements de suite sans histoire admise arrêtent l'agent.
- Skill `histoire`, et `CLAUDE.md` pour travailler dans le dépôt, avec la liste des outils permis.

## 0.6.0

Les niveaux d'accompagnement, dont le mode autonome. La version 2 de la spécification est complète.

- `/harnais-video:accompagnement <guide|standard|autonome>` règle le niveau pour tous les films ; `"accompagnement"` dans `timeline.json` le fixe pour un seul film. Le mode en vigueur est rappelé à l'agent au début de chaque session.
- Mode autonome : les portes 2 (look) et 3 (animatique) deviennent des contrôles automatiques, enregistrés par `porte.mjs <2|3> auto`. La porte 2 demande une raison écrite ; la porte 3 demande des images clés et une relecture à froid sans écart bloquant, sur la version actuelle du film. Les portes 1 et 4 restent à la personne.
- Ces décisions sont journalisées « par le harnais » et listées par `accompagnement.mjs etat`, pour être montrées à la porte 4.
- Chaque contrôle journalise la version du film qu'il a vue : un contrôle fait avant une retouche ne compte plus.
- Mode guidé : l'agent annonce chaque étape et explique chaque écart. C'est une consigne, sans contrôle.

## 0.5.0

La correction mécanique du son (boucle 5 de la spécification).

- Après chaque rendu final, si le volume sort de −16 à −14 LUFS ou si le pic vrai dépasse −1 dBTP, la piste audio est corrigée par ffmpeg : un simple gain quand il suffit, un limiteur en plus quand les pics l'exigent. L'image n'est pas réencodée.
- Quatre essais au plus, chacun depuis la piste d'origine ; le fichier n'est remplacé que si la mesure finale est conforme. Sinon il reste tel quel et l'écart apparaît au rapport.
- La correction est journalisée (mesures avant et après, réglage) et rappelée dans le rapport du rendu complet.
- Désactivable par film : `"mixage": { "correction_auto": false }`.
- Ne corrige pas l'écart entre la voix et la musique : il reste un réglage de mixage.

## 0.4.0

La relecture à froid (boucle 3 de la spécification).

- Avant la porte 3, un sous-agent `relecteur` qui n'a vu ni le code ni la conversation relit les planches contre le brief. Il ne reçoit qu'un dossier : la consigne, le brief, les planches.
- `lib/relecture.mjs preparer` puis `enregistrer` : ses écarts entrent dans un rapport comme les autres contrôles. Une réponse illisible, ou qui n'a pas ouvert toutes les planches, ne compte pas.
- La porte 3 est refusée tant que la relecture n'est pas faite, sans écart bloquant, sur la version actuelle du film et du brief. La personne peut passer outre avec un motif (`--malgre-relecture`), et c'est journalisé.
- Skill `relecture-a-froid`.

## 0.3.0

Deuxième option : les sous-titres.

- Option `sous-titres` : le texte des répliques s'affiche en blocs d'une ou deux lignes, calés sur les mots prononcés. Rien à installer ; demande l'option `voix-synthese`.
- Activation par `"sous_titres": { "actifs": true }` dans `timeline.json` ; taille, largeur de ligne et position réglables, avec des valeurs par défaut tirées du format (plus haut en vertical).
- Fichier `.srt` écrit au rendu final et joint à la livraison.
- Contrôle bloquant : texte affiché contre ce qui est dit, deux lignes au plus, 20 caractères par seconde au plus, 0,8 s d'affichage au moins, un seul bloc à la fois. Aux images clés, chaque bloc est inspecté au milieu de son affichage.
- Skill `sous-titres` ; le film de référence `explicatif` est sous-titré.
- Correction : la police Outfit fournie n'avait pas les lettres « é », « è », « à », « ç », ni les guillemets français ; Chrome les dessinait dans une police de secours. Le fichier est remplacé par le sous-ensemble latin complet.
- Nouveau contrôle bloquant en pré-rendu : tout caractère affiché (scènes et sous-titres) doit exister dans les polices du look.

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
