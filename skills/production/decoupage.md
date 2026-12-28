# Découper un film pour l'améliorer au bon niveau

Une boucle qui regarde tout le film ne retient que les défauts communs à tout le film. Ce qui affaiblit une seule partie est signalé, puis écarté. Pour l'améliorer, il faut pouvoir la travailler et la juger seule.

## Quand découper

Quand le film a plusieurs parties qui ont chacune leur sujet : un classement, une visite, plusieurs produits, plusieurs témoignages. La durée ne suffit pas : une seule histoire, même longue, reste un seul film.

## L'arbre

| Niveau | Ce que c'est | La question à lui poser |
|---|---|---|
| Le film | L'idée du brief, l'ordre des parties, la montée, la fin | Retient-on l'ensemble ? Chaque partie arrive-t-elle au bon moment ? |
| Un chapitre | Une partie avec son sujet. Elle tient debout seule | La comprend-on ? Dit-elle une seule chose, et bien ? |
| Un mécanisme | Ce qui relie les parties : ouverture, passages, retours, fin | Sait-on où l'on en est ? S'efface-t-il quand un chapitre commence ? |

Une unité est au bon niveau quand on peut dire en une phrase ce qu'elle doit faire au spectateur, et la juger sans voir le reste. Sinon, elle est trop fine : la garder dans l'unité du dessus.

```
node "${CLAUDE_PLUGIN_ROOT}/lib/unites.mjs" creer "<nom>"
node "${CLAUDE_PLUGIN_ROOT}/lib/unites.mjs" creer "<nom>" --mecanisme
node "${CLAUDE_PLUGIN_ROOT}/lib/unites.mjs" etat
```

Chaque unité est un petit film dans `unites/<nom>/`. Toutes les commandes du harnais y marchent. Écrire son brief à partir de celui que la personne a validé, sans rien y ajouter.

## Le déroulé

1. **Le découpage**, avant de dessiner : les unités, leur rôle en une phrase, ce qu'elles ont en commun, ce qui reste libre. La façon de raconter, le dessin et la musique peuvent changer d'un chapitre à l'autre si le sujet y gagne et si la personne l'accepte. Le lui montrer avec le brief.
2. **Les chapitres**, en même temps si la machine le permet : un agent par chapitre, du modèle de la session. Chacun note sa direction dans un fichier commun avant de commencer, pour ne pas prendre celle d'un autre. Il fait son film, sa boucle, puis sa relecture à froid.
3. **Les mécanismes**, à part : un montage où chaque chapitre est remplacé par un extrait de quelques secondes. On n'y voit plus que l'articulation.
4. **L'assemblage**, puis la boucle du film entier. Une cause qui ne touche qu'une partie redescend dans son unité. Une cause trouvée dans plusieurs unités remonte.
5. Le contrôle, la relecture et le visionnage portent sur le film entier.

La boucle est celle du skill `affiner`. Dans une unité, deux juges tranchent (`affiner.mjs trancher`). Pour le film entier, c'est la personne.

## Une identité par niveau

Quand un chapitre présente un produit, un projet ou une marque qui n'est pas à la personne, il prend l'identité de ce qu'il présente : couleurs, police, motifs, relevés dans les sources ou sur son site. Les mécanismes gardent la charte de la personne. Ainsi on reconnaît le projet, et on reconnaît l'émission. On ne pose une identité que si le sujet n'en a pas.

La charte va dans le `film.json` de chaque unité. Si le projet a un personnage ou un dessin à lui et que sa licence le permet, le montrer tel quel et le créditer : il est presque toujours plus fort qu'une imitation. Un logo de marque demande l'accord de la personne. Ne pas parler au nom du projet : dire une fois d'où viennent les affirmations. Le film entier réunit alors plusieurs chartes : dans son `film.json`, ajouter leurs couleurs à `charte.admises` et leurs polices à `charte.polices`.

## À surveiller en assemblant

- La même information donnée par le mécanisme, puis par le chapitre, puis par la fin.
- Le volume d'une musique à l'autre, et la durée totale : 6 minutes au plus.
- Une unité retouchée après l'assemblage : la refaire passer par son contrôle.
