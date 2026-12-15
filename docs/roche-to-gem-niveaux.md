# Roche to Gem : idées de niveaux et de mécaniques

Fiche d'idées (décidées avec l'utilisateur le 15/12/2026, pas encore faites sauf mention). Elles viennent de captures d'un autre jeu de
l'utilisateur ; **on n'en garde que le principe** (les images d'un autre jeu ne vont pas dans ce dépôt public). Univers : cozy kawaii féerique,
donc chaque mécanique a sa version féerique. Un niveau = un circuit à lui, qui apporte au moins une nouvelle mécanique. On commence par faire
marcher le niveau 1.

| Mécanique | Principe | Version féerique | Statut |
|---|---|---|---|
| Course courte du piston | Le piston s'arrête à mi-chemin (~45 % de l'étagère) : les roches suivantes poussent celles de devant jusqu'au bord | piston coussin étoilé | à faire (niveau 1) |
| Tapis roulant | Palier à bande animée qui emmène lentement les roches vers la gauche, au-dessus des scies ; vitesse améliorable (comme le piston) | rubans de lumière ou liane qui avance | à faire (niveau 1) |
| Toboggan sous le broyeur | Pente qui guide les éclats vers la zone des robots (les robots restent au sol, jamais sur la pente) | pente de mousse | à faire (niveau 1) |
| Portail | Paire fixe entrée → sortie, ouverte ~1 s puis fermée ~1 s ; ne prend que les roches ; fermé, la roche suit le tapis et arrive quand même plus tard. Fréquence et durée d'ouverture améliorables avec le niveau de la machine | cercle de fées : anneau de champignons et de fleurs qui s'illumine (un rose, un turquoise) | à faire |
| Trampoline | En fait un **piston qui vient du bas** : il descend, remonte, et soulève les roches jusqu'à un toboggan de l'autre côté. Pas de rebond libre | champignon rebondissant (chapeau qui s'écrase), mais mû comme un piston | à faire |
| Blocs fixes (bumpers) | Obstacles ronds fixes qui empêchent les roches de tomber droit | bulles d'eau | à faire |
| Portique x2 | Les roches qui le traversent se dédoublent | arc de lumière sous le tuyau | fait (bonus, 15 s) |
| Hélice tournante | Grande croix qui tourne au milieu d'une cavité arrondie ; les roches rebondissent dessus et sont projetées ; c'est une machine améliorable (vitesse de rotation) avec son propre prix | fleur à 4 pétales ou moulin à vent à pétales ; rotation lente, grands espaces entre pétales, test anti-blocage | à faire |
| Circuit en miroir | Certains niveaux inversent le circuit : tuyau à droite, fonderie à gauche, piston qui pousse vers la droite, scies à droite | même univers, côtés inversés | à faire (demande un moteur modulable) |
| Décors par niveau | Chaque niveau a ses couleurs (tube vert, rose, mosaïque bleue…) | biomes : forêt, champignons, cristaux, nuages (mêmes briques et mousse, couleurs changées) | à faire |
| Niveau « difficile » | Un niveau marqué « HARD » avec un cadre rouge | à voir | idée |

## Détails
- Chaque niveau repart de zéro (argent, prix de départ bas, tout au niveau 1) ; seuls les saphirs et les technologies restent.
- **Chaque amélioration de machine** fait gagner en vitesse ou en durée : tapis plus rapides, poussoirs plus rapides, portails ouverts plus
  longtemps et plus souvent.
- Les portails sont **fixes** (A et B) et prévisibles, avec une lueur avant l'ouverture. Pas de position aléatoire.
- Les captures montrent aussi : un compteur de revenu par seconde (« Coin/s »), refusé pour ce jeu ; un bouton de plans d'usine
  (= notre arbre de technologies) ; des étiquettes de prix posées sur les plateformes.
- Un niveau doit pouvoir se décrire par des données (plateformes, pentes, tapis avec leur vitesse, portails avec leur calendrier,
  position du tuyau, du piston, des scies) : le moteur actuel est écrit pour un seul circuit, il faudra le rendre modulable avant le niveau 2.

## Ce qui est fait et ce qui est prévu (15/12/2026)
- **Niveau 1** « Le puits fleuri » : piston à course courte, scies à gauche, forge à droite. Fait.
- **Niveau 2** « Le tapis des lucioles » : deux tapis (le 1 sous le tuyau vers la gauche, le 2 plus bas vers la droite), scies à droite, forge à gauche. Fait (2.3.0). Le moteur lit déjà `mech`, `shaftSide`, `fdir`, `belts`, `btn` et `info` dans la donnée du niveau.
- **Niveau 3** (à construire) : on garde le circuit du niveau 2, mais en inversant les deux mécanismes : **en haut, le piston à course courte** posé sur l'étagère sous le tuyau (qui pousse les roches vers la gauche, comme au niveau 1), puis **en bas, le tapis** qui amène les roches vers les scies, à droite. Il faudra que le moteur accepte un piston et des tapis dans le même niveau (aujourd'hui `mech` est l'un ou l'autre).
- **Niveau 5** : la croix tournante. Remarque de l'utilisateur : elle tourne **en continu**, et son sens est celui qui **remonte** les roches : les bras les soulèvent et leur font faire tout le tour. Elle **ralentit** les roches, elle ne les accélère pas. C'est donc la croix qui entraîne les roches, pas l'inverse (les roches ne la font pas tourner).

