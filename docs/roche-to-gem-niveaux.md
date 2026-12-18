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

## Plan des 10 niveaux (proposition, 15/12/2026)
Règle : une mécanique nouvelle tous les deux niveaux au plus ; entre les deux, on reprend les mêmes machines avec une autre disposition (piston ou tapis, souvent en miroir). Une pente (toboggan) est de la géométrie du niveau, pas une mécanique : elle peut apparaître dans n'importe quel circuit.

| Niveau | Mécanique | Disposition |
|---|---|---|
| 1 | Piston | fait |
| 2 | Tapis | fait (un bouton par tapis) |
| 3 | Piston + tapis | fait |
| 4 | rien de nouveau | miroir du 3, pente à la place du tapis |
| 5 | **Croix tournante** (continue, remonte les roches et les ralentit) | avec un piston |
| 6 | Croix | avec un tapis, en miroir, avec des pentes |
| 18 (fait) | **Portails** (cercles de fées, ouverts ~1 s puis fermés ~1 s, de A vers B ; si on rate, on prend le chemin long) | avec un tapis |
| 8 | Portails | avec un piston, en miroir |
| 9 | **Champignon rebondissant** (piston qui remonte les roches depuis le bas) | avec un piston ou un tapis |
| 10 | Finale | mélange de ce qui précède (4 à 6 éléments) |

Réduction des éléments **progressive, niveau par niveau** (décidé le 16/12/2026) : les niveaux 1 à 4 gardent la taille actuelle, puis roches et scies rétrécissent au fur et à mesure que les circuits se remplissent (environ -10 % aux niveaux 5-6, -18 % aux niveaux 7-8, -25 % aux niveaux 9-10), avec une échelle par niveau dans les données du niveau. Bulles (bumpers) et trappe à bascule : mises de côté, à reprendre après le niveau 10.

## Ce qui a vraiment été fait (16/12/2026)
Le plan ci-dessus a bougé en route : 7 = le circuit (piston, croix, tapis, pente), 8 = **ventilateur** (nouveau), 9 = « le grand Z »
(piston, tapis, croix : rien de nouveau), 10 = **trappe** (nouveau : deux battants qui s'ouvrent et se ferment tout seuls ; améliorée,
elle s'ouvre plus souvent et plus longtemps ; elle ne se referme jamais sur une roche). 11 = la cheminée (tapis, ventilateur, trappe), 12 = **champignon rebondissant** (nouveau : il fait sauter le tas en cloche vers un point visé), 13 = le grand saut (piston, champignon, tapis). 14 = le monte-charge (piston vertical, que l'utilisateur ne compte pas comme une nouvelle machine ; îlot en losange). À venir : 15 sans machine nouvelle (formes différentes), portails ensuite.

## Pour les niveaux suivants (demande du 16/12/2026)
Les niveaux 1 à 10 se ressemblent trop (murs droits, étagère + colonne + scies). Pour la suite, **varier vraiment les formes** :
- murs en travers, en biais, blocs au milieu du puits (pas seulement des rectangles accrochés aux murs) ;
- pistons qui ne sont pas horizontaux (en biais, vers le haut : voir le champignon), et pas forcément dès le départ du circuit ;
- départ du tuyau ailleurs, circuits qui remontent, plusieurs chemins qui se rejoignent.
Toujours : schéma + capture avant de publier, murs fermés, rien ne passe sans les scies.
Scies toujours le plus bas possible, juste au-dessus du couloir de la forge : la place va au-dessus des scies, où les roches s'entassent en attendant (demande du 18/12/2026). Boutons sur une brique à côté de leur machine. Les corrections de niveau aussi : capture avant de publier.

## Idée : ventilateur à l'horizontale (16/12/2026)
Vu dans le jeu modèle (stage 6) : un ventilateur posé contre un mur souffle de côté et pousse les roches vers le broyeur.
Ce n'est pas une nouvelle machine, juste une variante du ventilateur (comme le piston vertical) : à utiliser après le niveau 15.
