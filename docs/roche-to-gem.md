# Roche to Gem

Jeu « idle + physique » (15/12/2026). Idée tirée d'un jeu du store montré par l'utilisateur (roches qui tombent, piston,
broyeur, robots, fonderie) : on a repris **la mécanique**, pas le visuel ni les textes. Nom et logo : décidés avec l'utilisateur
(« Gravats » écarté : « c'est des déchets de pierre »).

Fichiers : `jeux/roche-to-gem.html` (page, dessin canvas, interface), `jeux/roche-to-gem.js` (moteur sans DOM, testé),
`jeux/roche-to-gem.webmanifest`, `icons/roche-to-gem-*.png` (+ `roche-to-gem.svg`, le logo, dessiné à la main),
`jeux/img/roche-to-gem/planche.webp` (minerais et textures), `jeux/lib/matter/` (Matter.js 0.20.0, MIT, en local pour le hors ligne).
Sauvegarde : `localStorage['rocheToGemSave']` = `{ v, money, stage, progress, lv:{ore,piston,crush,robot}, earned, stock }` (`stock` : roches prêtes dans le tuyau ; absent des vieilles sauvegardes = 2)
(nettoyée par `RTG.sanitize` au chargement). Pas de gain hors ligne dans cette version.

## Le jeu
Un écran portrait 360 × 720 « unités » mis à l'échelle (`transform: scale`, hauteur recalée sur `innerHeight / zoom` pour le mode
ordinateur de Brave). Tout est en physique Matter.js sauf les robots (déplacement simple au sol).
1. **Tuyau** (haut droite) : une **réserve** de roches se remplit toute seule (5 au départ, une roche prête toutes les 5 s, en pause quand
   elle est pleine). Le joueur **touche l'écran** (hors boutons) pour en lâcher une, et garde le doigt appuyé pour en lâcher une toutes les 0,25 s.
   Rien ne tombe tout seul. Une roche ne tombe que si l'étagère (3 roches) et le puits (4) ont de la place ; sinon le stock n'est pas consommé.
   La jauge à côté du tuyau a un segment par roche, avec un compteur « 3 / 5 ». Le tuyau recule en se comprimant à chaque lâcher, un son
   mécanique synthétisé (WebAudio, sans fichier) est joué, coupable dans les réglages (`rocheToGemSound`).
   La pastille montre la roche la plus haute débloquée, la jauge cyan l'avancement du cycle.
2. **Piston** : sort pour pousser la roche au bord de l'étagère, elle tombe dans le puits.
3. **Broyeur** : deux grandes scies circulaires côte à côte (rayon 30, écart de 10). Celle de gauche tourne dans le sens horaire, celle de droite
   dans l'autre : le haut des deux avance vers le milieu. Les roches (rayon >= 14) se posent dans le creux, une légère force les tire vers le
   milieu quand elles touchent une lame (elles ne restent pas sur le côté), elles s'usent puis se brisent en **gemmes** (éclats de 5,6 de
   diamètre) qui sortent par le bas. Au contact des dents : les lames tremblent et projettent des étincelles orange et jaune. La vitesse de
   rotation visuelle monte avec le niveau du Broyeur (1,4 + 0,5 par niveau, plafonnée à 10 rad/s). L'usure par seconde ne dépend pas du contact
   physique mais de la zone au-dessus des scies.
4. **Robots** : roulent au sol, ramassent l'éclat le plus proche (et ceux d'à côté, selon la capacité), le portent à la **fonderie** (bas droite).
5. Chaque livraison : argent + barre d'étape. Barre pleine : étape suivante (objectif 60 à l'étape 1 puis ×1,5, gemmes +10 % de valeur par étape).
Plus de 60 éclats au sol : les deux plus proches fusionnent en un seul, de valeur cumulée.

## Les 4 améliorations (petits boutons bombés posés sur les machines, niveau dans la pastille blanche)
| Bouton | Effet | Prix (niv. n → n+1) |
|---|---|---|
| Minerai | **réserve du tuyau +1 tous les 2 niveaux, rechargement ×0,92 par niveau (5 s → 0,7 s mini)** ; valeur des gemmes ×1,05 par niveau ; une nouvelle roche tous les 2 niveaux : Fer, Cuivre, Étain, Argent, Or, Mithril, Rubis, Améthyste, Opale, Diamant (valeurs 1, 2, 3, 5, 8, 14, 24, 41, 70, 120) | 20 × 1,9^(n-1) |
| Piston | déplacement plus rapide (2,8 s → 0,35 s, ×0,83 par niveau), jusqu'au niveau 11 ; le repos de 0,6 s reste fixe. Niveau 1 : aller-retour de 6,25 s | 15 × 1,7^(n-1) |
| Broyeur | usure par seconde 1 + 0,35 (n-1) ; gemmes par roche 3 + 1 tous les 4 niveaux (max 8) | 18 × 1,7^(n-1) |
| Robots | 2 robots au départ, +1 tous les 3 niveaux (max 6) ; vitesse ×1,06 par niveau ; capacité 1 + 1 tous les 4 niveaux (max 5) | 25 × 1,9^(n-1) |
Les formules sont dans `roche-to-gem.js` (`BASE`, `GROW`, `GOAL`, `ECO`, `TIERS`).

## Équilibrage (mesuré, robot qui achète toujours la moins chère)
Réglé à la simulation sans interface (`node` + `createGame`), pas au jugé : joueur parfait (doigt toujours appuyé) : étape 2 vers 95 s,
étape 5 vers 6 min, étape 10 vers 13 min. Joueur qui touche 4 s toutes les 20 s : étape 2 vers 2 min, étape 4 vers 6 min. Le jeu récompense donc
là où le joueur touche (1.3.0) ; avant, tout se jouait seul. Pistes de réglage : `GROW` (prix),
`GOAL.g` (objectifs), `ECO` (gains), `TIERS[].v`. **Piège** : quand la valeur d'un achat croît aussi vite que son prix
(roche + valeur ≈ ×1,5 par niveau contre un prix ×1,6), le retour sur investissement reste constant et tout s'emballe
(29 étapes en 16 min) ; il faut un prix qui croît plus vite que le gain.

## Pièges rencontrés
- **Piston rapide = jeu bloqué** (trouvé en simulation, test de non-régression `à tous les niveaux de piston…`). Avec un cycle
  qui raccourcit tout, la roche tombait derrière la tête du piston, se coinçait contre le mur et remplissait l'étagère pour
  toujours. Corrigé : le cycle a un **repos fixe de 0,6 s** piston rentré, seul le déplacement accélère. Garde-fou en plus :
  une roche derrière la tête est retirée.
- Le piston est un corps Matter dynamique piloté en position et en vitesse à chaque pas (filtre de collision : il ne touche que les roches).
- Éclats coincés en équilibre sur une scie : petite poussée au bout de 0,6 s d'immobilité.
- Pas de `shadowBlur` (lent sur téléphone) : ombres dessinées en ellipses.

## Images et licences
Une **planche unique** `planche.webp` (640 × 352, 49 Ko) : 10 minerais du pack **Vol15 Raw Ores & Rough Gemstones** (M-Xing) réduits à
112 px, et 2 textures (béton, briques sombres) du pack **Industrial & Underground 2D Mega Props** (nacl1234). Ces licences interdisent
de redistribuer les fichiers d'origine : on ne publie qu'une planche recomposée, jamais les originaux. Les packs sont dans le dépôt
privé `croquy/assets-packs` (catalogue : `CATALOGUE.md`). Pour la refaire : `python3 -I tools/build-roche-to-gem-planche.py <assets-packs cloné>`.
Les machines, robots, gemmes et le logo sont dessinés en vectoriel (rien de ces packs).

## Tests
`node --test jeux/tests/roche-to-gem.test.js` : formules, sauvegarde abîmée, achats, chaîne complète, piston à tous les niveaux,
partie de 20 min du robot d'équilibrage (≥ étape 8, éclats ≤ 63, pas de blocage). Vérifié à la main (Playwright) : Pixel 7, mode
ordinateur de Brave (980 × 2040, écran 384 × 800), petit écran 360 × 560, fenêtre large.

## Feuille de route (pas fait)
- Gain hors ligne (à acheter, comme le Veilleur du Sable de Minuit).
- Prestige : repartir de zéro contre une monnaie permanente (par ex. « Fusion » qui multiplie la valeur des gemmes).
- Achat par 10 / max, bouton maintenu pour répéter.
- Décor : les sprites du pack nacl1234 (tuyaux, caisses, engrenages) sur les briques sombres ; plusieurs ambiances (égouts, usine).
- Autres machines : trieur par couleur, bonus de gemme rare, commandes.

## Habillage (1.1.0)
Retour de l'utilisateur sur la 1.0.0 : décor gris et terne, gros boutons plats, broyeur illisible (cylindres sans sens de rotation), support du
piston plat. Refait : mur de briques orange et béton clair éclairé par le haut, petits boutons brillants posés sur chaque machine (nom en petit,
prix), deux scies à dents inclinées avec trou d'aération et moyeu bleu / jaune, support du piston en acier bombé avec rivets.
Le dessin de chaque machine est dans `jeux/roche-to-gem.html` (`saw`, `drawPiston`, `drawPipe`, `buildBg`).

## Robots et fonderie (1.2.0)
Robot : chenilles (maillons qui défilent avec le déplacement réel, 3 roues qui tournent), antenne sur le côté dont le voyant pulse, bras
télescopique à aimant en fer à cheval qui monte quand le robot ramasse : les gemmes sont tenues au-dessus de la tête. Fonderie : à chaque
livraison l'ouverture brille (jaune puis orange, halo), le corps s'éclaire, des étincelles sortent et « +$N » monte en s'estompant.
Boutons : texte blanc sans contour, ombre vers le bas seulement, vert émeraude plus profond.

## Réserve, toucher, particules (1.3.0)
Changements de physique : le piston tourne en boucle sans plus rien lâcher ; au retour sa tête n'entre plus en collision avec les roches
(sinon une roche lâchée derrière elle serait écrasée contre le mur) ; le garde-fou ne retire qu'une roche coincée contre le mur.
Particules : à chaque roche broyée, étoiles qui scintillent (halo) et bulles brillantes aux couleurs du cristal, plus quelques éclats qui
brillent sur les gemmes qui tombent. Décor : mur de briques saumon dessinées une à une, béton bleuté, d'après les captures du jeu d'origine.
Tests ajoutés : réserve (capacité, recharge, pause), toucher et doigt maintenu, étagère pleine, vieille sauvegarde.

## Filtre global (1.3.1)
`#cv{filter:saturate(1.25) brightness(1.08)}` en CSS sur le canvas : unifie les couleurs des packs mélangés (minerais Vol15, béton nacl1234,
dessins vectoriels) et donne un rendu plus vif. Choisi en CSS plutôt qu'en `ctx.filter` : une seule fois pour toute l'image, sans coût à chaque
tracé, et pris en charge partout. Ne touche pas aux boutons ni aux textes, qui sont du HTML.

## Univers féerique, phase 1 (1.4.0)
Le décor passe en « cozy kawaii féerique » ; mécaniques, physique, scies métal et minerais Vol15 inchangés.
- **Décor** (`buildBg`) : pavés pêche (`#F4B8A8`) tirés d'un `lcg(7)` fixe, puits dégradé crème `#FFF8F0` → lavande `#F3E8FF`,
  cristaux pâles en fond, bordure de mousse menthe `#A8E6CF` le long de `cavityPoly()`, fleurs et champignons à visage dessinés en vectoriel.
- **Poussière de fée** : particules dorées (`drawDust`, appelée dans `frame()`).
- **Fiole de réserve** : la jauge du tuyau devient une fiole (liquide qui monte avec le stock, bulles, dorée quand pleine) + pastille « n / cap ».
- **Interface** : police Nunito 800/900 embarquée (`jeux/lib/fonts/`, licence OFL dans `NUNITO-OFL.txt`), bordures blanches épaisses,
  boutons de la barre roses, barre d'étape menthe, pastille d'argent dorée, boutons d'amélioration avec médaillon d'icône.
- **Icônes** : `jeux/img/roche-to-gem/icones.webp` (288×288, 7 cellules de 96 px sur une grille de 3 colonnes ; la 7e est le tapis roulant), générée par `tools/build-roche-to-gem-icones.py`
  à partir du pack « Ultimate Game Inventory Items Free Demo » (Sownddddd, licence lue : usage perso/commercial et modification permis,
  originaux non redistribuables). Fichier → source : pièce du royaume féerique (monnaie), pioche en bois (Minerai), tuyaux de cuivre (Piston),
  pierre de gravité (Broyeur), drone assistant (Robots), fiole de lune (réserve). Pack généré par IA puis retouché, d'après sa page.
- Pas de Flux ni d'image générée : tout le reste est du vectoriel. Moss & Magic écarté (« final production use is excluded »).

## Univers féerique, phase 2 (1.5.0)
Machines passées en **violet et argent** (pas d'or, demandé par l'utilisateur). Les scies et les robots restent des machines.
- Palette commune `VIO`, `SIL`, `INK` (contours prune au lieu de noir) ; étoiles `star()`, lierre `ivy()`/`leaf()`.
- **Tuyau** : corps violet, colliers d'argent, lierre et petites fleurs sur les côtés. **Piston** : tige violette, tête et carter d'argent,
  motif d'étoiles à la place des rayures de chantier. **Fonderie** : chaudron violet à anneau d'argent, potion turquoise/rose qui bouillonne ;
  la lueur jaune/orange de livraison est conservée.
- **Scies** : acier teinté lavande, moyeux turquoise et rose. Pas de filtre global de plus : teinter les scies directement est plus
  précis qu'un `filter` sur tout le canvas (qui change aussi le décor). Le filtre reste à `saturate(1.08)`.
- **Robots** (gardés) : têtes pêche / menthe / ciel, chenilles violettes, joues roses, antenne et aimant roses.
- **Pas fait** : slimes à la place des robots (l'utilisateur a choisi de garder les robots).

## Départ très lent, tige pleine, porte féerique (1.6.0)
- **Départ très lent** (demande : « en début de jeu, très très lent ») : piston 2,8 s pour sortir (×0,83/niveau), réserve 5 s par roche (×0,92),
  PV des roches `4 + 0,8 × palier`, robots 40 px/s (×1,07/niveau), rotation des scies 1,4 + 0,5/niveau. Mesuré au robot d'équilibrage (joueur qui
  garde le doigt appuyé, achète toujours le moins cher) : premier achat vers 50 s, étape 2 à 2 min 45, étape 5 à 10 min 30, étape 9 à 20 min.
  Un vrai joueur sera plus lent. Les formules sont dans `jeux/roche-to-gem.js` (`pistonMove`, `pipeReload`, `rockHp`, `robotSpeed`).
- **Tige du piston pleine** : avant, seule la tête avait un corps physique ; la tige (dessinée de la tête au mur) était traversée par les roches
  qui tombaient du tuyau. Maintenant un corps statique `rod` suit la tête (`fitRod`, `Body.setVertices` à chaque pas) : la roche reste posée sur
  la tige, puis tombe devant la tête quand elle rentre. Test : « la tige du piston est pleine ».
- **Fonderie = porte féerique** (le chaudron n'avait pas de sens : les robots entrent par le côté) : maison de pierre violette, corniche d'argent,
  arche à gauche éclairée turquoise/rose avec des bulles, cadre d'argent, étoile en clé de voûte. La lueur jaune/orange de livraison remplit l'arche.

## Niveaux, saphirs, technologies (2.0.0, refonte)
(Idées de circuits et de mécaniques pour les niveaux suivants : `docs/roche-to-gem-niveaux.md`.)
Un **niveau** = une partie complète. À la fin, tout repart de zéro ; seuls les **saphirs** et les **technologies** restent. Plus de sauvegarde
compatible avec la 1.x (reset complet, voulu : le jeu était en test) : `sanitize` rejette tout ce qui n'est pas `v: 2`.
- **Objectif** : argent gagné, `stageGoal(n) = 260 × levelMult(n)` (niveau 1 : 260). `levelMult` = valeur moyenne d'une roche du niveau ;
  les **prix** (`cost(kind, lvl, stage)`) suivent le même facteur, sinon l'économie explose dès le niveau 4 (mesuré : sans ça, le robot
  d'équilibrage finit le niveau 8 en 2 minutes). Réglé pour que le robot d'équilibrage (doigt tenu, achète le moins cher) finisse en
  10-11 minutes, aux niveaux 1, 2, 3, 5 et 8 ; un vrai joueur sera plus lent (cible : 10 à 15 min). Remarque : la réserve du tuyau limite le débit
  (5 roches max), donc toucher 4 s toutes les 20 s donne presque le même rythme qu'un doigt tenu.
- **Minerais** : le niveau n débloque le palier n−1 (les précédents tombent aussi, 55 % du plus précieux). 10 paliers pour l'instant.
- **Améliorations** (coût ×1,16 par niveau, bases 20/15/18/25) : Minerai = valeur +20 % du départ par niveau, +1 gemme par roche tous les 4 niveaux,
  réserve +1 tous les 2 niveaux, recharge ×0,96 ; Piston, Broyeur, Robots = +5 % de vitesse par niveau. **Un seul robot au départ**, un de plus
  tous les 3 niveaux (jusqu'à 6). Pause de 0,5 s au ramassage et au dépôt.
- **Saphirs** : `gemsFor(n) = 2 + n % 2` à la fin de chaque niveau. Image : saphir de Vol15 dans la planche (x 256, y 224) avec un halo CSS
  (`.sap`). La tourmaline (x 384) est dans la planche mais pas encore utilisée : réservée à un effet spécial.
- **Technologies** (23 saphirs en tout) : Plan de Minage 2 (+25 pièces au départ de chaque niveau), Réservoir Étendu 3 (+1 place), Équipe Agile 3
  (robots +5 %), Piston Renforcé 4 (+5 %), Lames Enchantées 5 (+10 % de chance d'une gemme de plus au broyage), Alchimie Pure 6 (+15 % de valeur).
- **Fin de niveau** : le jeu se fige (`state.done`), fenêtre « Niveau N terminé » avec les saphirs gagnés, boutons Technologies et Niveau suivant.
  Fermer la page à ce moment rouvre la fenêtre au retour. Le bouton étoile (haut gauche) ouvre les technologies à tout moment.
- **Pas fait (étapes suivantes)** : moteur modulable + circuit du niveau 1 (course courte du piston à 45 %, tapis roulant, toboggan), portails
  intermittents (entrée et sortie fixes, durée et fréquence améliorables), montgolfières (pièces, 3 roches, portique ×2 de 15 s), variante de roche
  « brillante » (halo + étincelles, rare, valeur ×3).

## Visiteurs, bonus, roche brillante (2.1.0)
- **Visiteurs** (au lieu de la montgolfière du texte d'origine) : une **fée** qui traverse le puits en volant, ou un **champignon** qui saute
  en bas de l'écran, toutes les 45 à 60 s (premier après 25-40 s), 9 s à l'écran. Le toucher (un bouton `#visitor` invisible suit le
  dessin, donc ça marche aussi en mode « site pour ordinateur ») déclenche un bonus au hasard :
  1. **Pièces** : 12 gemmes vendues (`12 × shardValue` du plus beau minerai du niveau), compte dans l'objectif ;
  2. **3 grosses roches** qui tombent tout de suite, sans réserve, 1 ou 2 d'un palier de plus que le niveau ;
  3. **Portique x2** 15 s sous le tuyau : une roche qui le traverse se dédouble (une seule fois).
  (Plus de saphir donné par les visiteurs depuis 2.18.0 : remplacé par la roche-saphir.) Un visiteur non touché repart sans rien. Logique dans `tickVisit`/`claimVisit` (moteur).
- **Roche brillante** : 8 % des roches, halo doré et étincelles, valeur ×3 pour les mêmes PV (donc elle rapporte plus pour le même effort).
  Une roche d'un palier supérieur vaut plus mais a aussi plus de PV (`4 + 0,8 × palier`) : elle rapporte plus et se broie plus lentement.
  Les brillantes font monter le revenu d'environ 16 % : objectif du niveau 1 passé de 260 à 300 pour garder 10-11 minutes au robot d'équilibrage.
- Pas fait : la variante « taillée » (gemme à facettes dessinée) pour les minerais qui sont des gemmes.

## Moteur modulable, course courte, piston corrigé (2.2.0)
- **Niveaux en données** : `LEVELS` dans `jeux/roche-to-gem.js` ; un niveau = `{ id, name, G, cavity, rects(G) }` (géométrie lue par le moteur et le
  dessin, forme du puits pour le décor, murs). `G` est un objet partagé où l'on recopie la géométrie du niveau courant (`applyLevel`) ; changer
  de niveau retire l'ancienne géométrie, rebâtit murs et scies, replace le piston et lance l'événement `layout` (le dessin refait le décor).
  Le tableau boucle (`levelOf`). **Le niveau 1 garde sa forme d'origine** ; les niveaux 2 (tapis roulant), 3 (toboggan)… s'ajoutent à
  `LEVELS` (idées : `docs/roche-to-gem-niveaux.md`). Pas encore modulaires côté dessin : le tuyau, le piston, la fonderie et les scies sont
  dessinés à leurs positions de `G` mais leur style est écrit pour ce circuit. Test : « niveaux en données ».
- **Course courte du piston** : la tête s'arrête à 45 % de l'étagère (`xRet` 312 → `xExt` 225). La première roche tombée s'arrête au milieu,
  les suivantes la poussent petit à petit jusqu'au bord : il en faut environ 3. Étagère portée de 3 à 5 roches (sinon blocage).
- **Bug du piston qui clignote et projette les roches** (signalé sur la 2.1.0) : la tête était un corps dynamique repoussé par les roches ;
  elle rebondissait, clignotait et les envoyait voler (mesuré : jusqu'à 40 px par pas, contre 1,9 maintenant). Elle est maintenant un
  corps statique déplacé à la main, comme la tige : elle pousse par correction de pénétration, sans choc. Le dessin lit `headX`.
  Tests : « la tête pousse sans projeter les roches », « course courte », « la tige du piston est pleine ».

## 2.2.1 : boutons non achetables, fleurs du x2, piston
- **Boutons d'amélioration** : quand on n'a pas assez d'argent, le bouton devient gris lavande, l'icône est désaturée, le texte est prune, et un petit trait jaune sous le bouton se remplit selon argent / prix (variable CSS `--f`). Vert et animé quand on peut payer.
- **Portique x2** : les deux fleurs des extrémités sont plus grandes (rayon 9) et dépassent la hauteur de la barre.
- **Piston** : pour la physique, la tête est plus haute que son dessin (`G.plateH` = 74 px, dessin inchangé à 36 px). Avant, une roche poussée pouvait monter sur le bout de la tête et passer derrière ; mesuré : 48 passages en 6 parties de 2,5 min, 0 maintenant (test `piston : une roche poussée ne passe jamais par-dessus…`). Une roche lâchée pile sur la tête peut encore s'y poser un instant, puis glisse : voulu.

## 2.2.2 : roches qui disparaissent, jumelles du x2, liseré gris, roches dans le décor
- **Roches qui disparaissaient** : une roche qui passait derrière la tête du piston (ou sortait de la carte) était effacée, environ 3 % des roches lâchées (11 sur 345 en 6 parties de 2,5 min). Or le jeu repose sur des roches qui se bloquent et s'entrechoquent : il en tombait encore moins. Elle est maintenant remise en l'air devant la tête, au-dessus de la pile (`sim.relocated` compte les cas). Seul le broyeur supprime une roche (test : lâchées = broyées + roches sur la carte).
- **Portique x2** : la jumelle apparaît à côté de l'originale (écart de 2 rayons + 4 px) au lieu de 11 px, ce qui les enfonçait l'une dans l'autre. En simulation je n'ai pas vu d'éjection marquée (vitesse horizontale max 1,7 px/pas avant comme après) : à surveiller sur l'appareil.
- **Liseré gris** : les deux traits de contour du puits (une ombre épaisse et un fin trait prune, qui paraissaient gris sur le rose) sont supprimés. Il reste la mousse menthe.
- **Roches dans le décor** : la collision tenait (pénétration médiane 0,06 px, max 1 px, mesurée sur les sommets de la forme), c'est le dessin qui débordait : l'image faisait 2,8 rayons alors que la forme fait 2. Le dessin est maintenant ajusté par palier (`ROCK_K`, mesuré sur la planche) et la forme est 10 % plus grosse (`r = (14 + 0,9 × palier) × 1,1`). La mousse du bord est décalée vers le mur : ses bosses n'entrent plus dans le puits.
- Équilibrage vérifié au robot : niveau 1 en 11 min, niveau 3 en 10 min, niveau 5 en 12 min.

## 2.3.0 : niveau 2, les tapis
- **Niveau 2 « Le tapis des lucioles »** : s'ouvre quand on termine le niveau 1 (le tableau `LEVELS` boucle : le niveau 3 est pour l'instant le niveau 1). Le niveau 1 n'a pas changé. Deux tapis posés sur des blocs de brique accrochés aux murs : tapis 1 sous le tuyau (vers la gauche), tapis 2 plus bas (vers la droite), puis le puits des scies, à droite, qui remplit toute sa largeur (rien ne peut passer à côté). Les éclats tombent en bas à droite, les robots les portent à la forge, en bas à gauche (la forme du niveau 1 en miroir).
- **Mécanisme** : un tapis est un corps statique sans friction (`G.belts`), et à chaque pas le moteur donne la vitesse du tapis aux roches posées dessus (`beltSpeed(L) = 36 px/s × 1,05^(L-1)`), avec une rotation « qui roule ». Pas de piston sur ce niveau : sa tête et sa tige sont rangées hors de la carte.
- **Une donnée par niveau** : `mech` (`piston` ou `belt`), `mover` (nom du bouton : Piston ou Tapis), `shaftSide` (puits des scies à gauche ou à droite), `fdir` (forge à droite ou à gauche), `homeX/homeStep` (coin des robots), `btn` (position des boutons) et `info` (position du panneau). `applyLevel` vide `G` avant de la remplir : un niveau ne garde rien du précédent.
- **Le bouton « Piston » devient « Tapis »** et accélère les deux tapis (+5 % par niveau, comme les autres machines).
- **Retraits demandés** : plus de secousse du tuyau (à vide ou étagère pleine), plus de secousse de tout l'écran quand une roche est broyée, plus d'ombre sous les roches. **Plus de limite de roches** : elles ont le droit de s'entasser, c'est le principe du jeu (avant : 5 sur l'étagère et 4 dans le puits, d'où du stock qui ne sortait pas). Seul un garde-fou de performance reste (60 roches en jeu, `ROCK_CAP`), avec un texte « Trop de roches ». Le robot d'équilibrage met toujours 11 min aux niveaux 1 et 2 (le stock du tuyau limite le débit, pas l'étagère).
- **Niveau 2, boutons** : le Broyeur est sous les scies et le panneau d'infos sur le bloc du tapis 2.
- Équilibrage : le robot met 11 min pour le niveau 2. Tests : le niveau 2 broie tout, rien n'arrive en bas sans être broyé, rien ne disparaît.

## 2.4.0 : niveau 3, recharge plus rapide, boutons réduits
- **Niveau 3 « Le poussoir et le tapis »** (inversion du niveau 2, à la demande) : en haut, sous le tuyau, le piston à course courte pousse les roches vers la gauche, où elles tombent du bord de l'étagère (x = 110). En dessous, un tapis les amène vers la droite, dans les scies. Robots et forge comme au niveau 2 (forge en bas à gauche).
- **Moteur** : un niveau peut maintenant avoir un piston ET des tapis (`G.hasPiston`, `G.belts`) ; les données `mech`/`mover` ont disparu. Le bouton « Tapis » est un 5e type d'amélioration (`state.lv.belt`) ; les boutons sont placés par niveau (`G.btn`, `G.info`) et un bouton absent de `G.btn` est caché. `G.shelfL` est le bord gauche de l'étagère.
- **Recharge du tuyau** : 3 s au niveau 1 (au lieu de 5), -4 % par niveau, minimum 0,5 s.
- **Objectif du niveau 1** : 360 (au lieu de 300), pour que le robot d'équilibrage reste autour de 9-11 min par niveau malgré la recharge plus rapide.
- Tests : 61 (le niveau 3 broie tout, rien n'arrive en bas sans être broyé, le piston parcourt bien 207-312).
- **Boutons et panneau d'infos plus petits** (scale .78 pour les boutons, panneau plus étroit) et calés au bord de leur machine : Piston sous le piston à droite, Tapis au bout du tapis ou sur son bloc, Broyeur contre les scies, panneau d'infos en bas du bloc de brique, juste au-dessus de la forge (niveaux 2 et 3).
- **Un bouton par tapis au niveau 2** : « Tapis 1 » (en haut, au bord droit de son bloc) et « Tapis 2 » (en bas, au bout gauche), chacun avec son niveau et son prix (`belt` et `belt2`, `k` dans chaque tapis de `G.belts`). Au niveau 3, un seul « Tapis ». Équilibrage du robot : niveau 1 en 9 min, niveau 2 en 11, niveau 3 en 11.

## 2.5.0 : niveaux 4, 5 et 6, niveaux plus longs
- **Niveau 4 « La pente »** : le niveau 3 en miroir (piston à gauche, qui pousse vers la droite ; les roches tombent sur une pente qui descend vers les scies, à gauche ; forge à droite). Pas de nouveau bouton.
- **Niveau 5 « La croix »** : piston en haut à droite, les roches tombent sur une **croix tournante** (deux barres, sens horaire) qui les porte vers la droite et les dépose sur une pente jusqu'aux scies, à droite. Nouveau bouton **Croix** (+5 % de vitesse de rotation par niveau).
- **Niveau 6 « La croix et le tapis »** : miroir du 5, tapis à la place du piston, croix dans l'autre sens, pente vers la gauche.
- **Moteur** : `G.pdir = 1` pour un piston collé au mur gauche (le dessin est retourné par un miroir du canvas) ; `level.polys(G)` pour les blocs à dessus incliné (corps statiques à friction très basse) et `G.slopes` pour leur dessin ; `G.cross = { x, y, r, w, dir }` : corps statique à deux barres que le moteur fait tourner à chaque pas, avec un entraînement des roches posées sur un bras (comme les tapis).
- **Boutons** : le type `cross` est un 6e type d'amélioration (`state.lv.cross`), icône « moteur céleste » du pack Sownddddd (8e case de `icones.webp`, 3 colonnes).
- **Équilibrage** (robot qui achète le moins cher) : niveau 4 en 11 min, niveau 5 en 11, niveau 6 en 12. Le tableau `LEVELS` a maintenant 6 niveaux, puis revient au niveau 1.
- **Tests** : 62 (les niveaux 4 à 6 broient tout, rien ne disparaît, rien n'arrive en bas sans être broyé, la croix tourne).
- **Niveaux plus longs** (à la demande) : objectif du niveau 1 passé de 360 à 500, les suivants suivent la valeur des roches. Robot d'équilibrage : 11, 13, 12, 12, 13 et 15 min pour les niveaux 1 à 6 (un vrai joueur est plus lent).

## 2.6.0 : niveau 7, en-tête condensé, menu test
- **Niveau 7 « Le circuit »** (`id: 'circuit'`, plafond 140, sol 690, roches à 90 % via `G.rockK`) : piston sur un bloc, puis une **croix-porte** qui remplit toute la largeur d'un puits étroit (aucun coin mort : une roche doit passer par elle), un tapis vers la droite, une pente jusqu'aux scies, puis robots et une forge longue (le couloir du bas est vide). Test de non-blocage : aucune roche ne reste plus de 40 s au-dessus de la croix (`jeux/tests`).
- **Règle de conception retenue** : une croix qui sert à faire monter ou passer des roches doit couvrir **toute** la largeur de son puits, sinon les roches s'entassent dans le coin hors de portée (défaut vu dans le jeu modèle).
- **En-tête condensé** (tous les niveaux) : ↻, titre et réglages en rangée 1 ; avancée en rangée 2 ; pièces, saphirs et technologies en rangée 3, du côté opposé au tuyau (`G.pipeX < 180` → à droite). Le plafond peut donc monter pour les niveaux suivants.
- **Tuyau** : plus de fiole. Un rond posé sur le tuyau se remplit avec la réserve (doré quand il est plein, compteur dedans) ; le bouton Minerai est posé sur le tuyau. Le tuyau se dessine pour un plafond à 170 et suit `G.ceil`.
- Le bouton Robots est centré sur le corps de la forge (hors porte). Plus d'ombre derrière les scies ni de fente sombre sous elles.
- **Menu test (bugs)** : réglages, « Menu test (bugs) ». Saute à n'importe quel niveau, argent illimité, réserve toujours pleine ; ni objectif, ni saphirs, rien n'est sauvegardé (`game.test`, `sim.gotoStage`) ; fond rouge pétant et titre « TEST » ; « Quitter » recharge la vraie sauvegarde.
- Les niveaux 2 à 6 gardent leur plafond à 170 (bande de briques vide sous l'en-tête) ; à recaler si on veut les agrandir.

## 2.7.0 : toboggan amélioré, boutons sans icône
- **Toboggan = machine améliorable** (`lv.slope`, bouton « Toboggan », prix de base 15 comme les autres). Une roche posée sur une pente est entraînée vers le bas à `slopeSpeed(L) = 62 × 1,05^(L-1)` px/s (jamais freinée ; +5 % de Piston Renforcé comme les tapis). Le frottement des pentes est nul : c'est le moteur qui pilote les roches (comme les tapis). Mesuré : environ 46 roches broyées en 150 s aux niveaux 4 et 5 contre environ 33 avant (la pente freinait trop).
- Boutons Toboggan sur les niveaux 4, 5, 6 et 7. Niveau 5 : bouton Croix sur le bloc d'étagère, au-dessus de la croix ; niveau 6 : bouton Croix sur le bloc du tapis. Résumé du niveau 5 remonté.
- **Boutons d'amélioration sans médaillon** : les petites icônes rondes ne correspondaient pas à la machine, on les retire (nom, prix et niveau suffisent). La planche `icones.webp` ne sert plus qu'à la pièce.
- À faire : la fée qui traverse l'écran est dessinée avec des cercles et des formes géométriques, trop « rond et rouge » ; l'utilisateur cherche une vraie image pour la remplacer.
- Position de la croix du niveau 5 : l'utilisateur la trouve mal placée ; en simulation 33 roches sur 54 passent près d'elle sans rester coincées. Question posée, pas de changement tant qu'il n'a pas précisé.

## 2.7.1 : croix du niveau 5
La croix du niveau 5 est recentrée sur le passage (x 63, y 360, r 45) : elle touche les deux murs, comme au niveau 7. Elle était sous le coin de l'étagère et ne servait à rien.

## 2.7.2 : croix et boutons
- Niveaux 5, 6, 7 : sens des croix inversés (elles freinent les roches). Niveau 6 : la croix est entre le bout du muret et le mur (x 297, y 360). Boutons Croix des niveaux 5 et 6 collés au bout du muret.
- Boutons d'amélioration : le prix est centré sous le nom, la pièce est à gauche du chiffre.

## 2.8.0 : niveau 8 (ventilateur), variantes de minerai, nouvelle fée
- Niveau 8 « Le courant d'air » (`courant-d-air`) : puits de gauche, tapis vers le pied de la colonne, **ventilateur** (nouvelle machine `fan`,
  +5 %/niveau, base 30 px/s : la vitesse visée compense la gravité du moteur, sinon les roches retombent), croix qui couvre toute la colonne
  (sens horaire), toboggan coupé au ras des murs, scies un peu plus bas et plus petites (r 20), forge courte (`furnaceW`). Roches à 82 %.
- `G.furnaceW` (facultatif) : longueur de la forge ; sinon elle va jusqu'au mur.
- Décor : la mousse est dessinée seulement sur les murs (clip evenodd) et jamais sous un toboggan ; les toboggans sont coupés net aux deux bouts.
- Minerais : 4 variantes par palier (`img/roche-to-gem/variantes.webp`, 4 colonnes x 10 lignes, 112 px), une par roche (champ `v`, tiré
  d'un hachage du numéro de roche, pas du générateur aléatoire). Fée du bonus : `img/roche-to-gem/fee.webp`. Les deux viennent des planches
  générées par l'utilisateur (`croquy/assets-packs`, dossier `croquy-generes/`), reconstruites par `tools/build-roche-to-gem-variantes.py`.

## 2.8.1 : nettoyage
- Code mort retiré : tremblement du tuyau (`pipeWobble`), `shakeT`, `drawCrusherBack` vide, chemin inutilisé dans `buildBg`.
- Taille du dessin des variantes **mesurée au chargement** de `variantes.webp` (`VAR_K` : 90 % du rayon qui contient 95 % des pixels
  visibles = bord du corps physique), au lieu d'un tableau calé à la main. `ROCK_K` ne sert plus qu'à l'ancienne planche, en secours le
  temps que les variantes chargent. La jauge du tuyau montre la variante 1 du minerai.
- Les sprites des variantes et de la fée ont été découpés avec `snippets/decoupe-planche.py` (Ref_coding), qui donne le même résultat.

## 2.8.3 : éclats et scies
- Les éclats ne sont plus des petites gemmes toutes pareilles : chacun est un morceau irrégulier découpé dans l'image de la roche broyée (sa variante), forme et coin tirés au hasard (`s.rv`, `s.sd`, hors du hasard du jeu). Deux éclats fusionnés gardent l'apparence du plus précieux. Les robots portent les mêmes morceaux.
- Les scies sont dessinées à la taille de leur corps (`rollerR / 30`) : au niveau 8 (rayon 20) la paire remplit pile le couloir au lieu de déborder.

## 2.8.4 : niveau 8, broyeur à mi-hauteur
- Scies descendues de y 380 à 500 (mi-hauteur du couloir), bouton Broyeur à côté ; bouton Croix remonté juste sous le départ du toboggan, au plus près de la croix ; Toboggan dessous.

## 2.8.5 : toboggans arrondis
- Les toboggans ont des bouts arrondis ; chaque bout recule juste assez pour que l'arrondi touche le mur sans le dépasser (plus de découpe droite).

## 2.8.6 : niveau 8, bouton Croix au plafond
- Le bouton Croix est au plafond, juste au-dessus de la croix (à côté de Minerai) ; Toboggan remonté sous le toboggan.

## 2.9.0 : niveaux 9 et 10
- **Niveau 9 « Le grand Z »** (`grand-z`) : piston sur l'étagère, colonne de gauche, tapis vers la droite sous l'étagère, colonne de droite avec la croix (toute la largeur, sens horaire depuis 2.39.2), scies (rayon 24) en bas, forge en bas à gauche. Rien de nouveau.
- **Niveau 10 « La trappe »** (`trappe`) : nouvelle machine `trap` (`G.trap = {x0, x1, y, h}`). Deux battants statiques glissent dans les murs : fermée `trapShut(L)` s (4 s au niveau 1, ÷1,05 par niveau, mini 1,2 s), ouverte `trapOpen(L)` s (0,9 s, ×1,04, maxi 2,5 s), mouvement 0,3 s ; elle attend qu'aucune roche ne soit dans le passage pour se refermer. `sim.trapK` = ouverture (0 à 1) pour le dessin. Puis toboggan vers les scies, forge en bas à gauche.
- Le tableau des niveaux boucle maintenant après le 10.
- `goalK` (facultatif, dans `G`) multiplie l'objectif d'un niveau : le niveau 8 se finissait en 8 minutes au robot d'équilibrage, il a `goalK: 1.6` (11 minutes). Robot : niveaux 1, 5, 7, 9, 10 en 11, 13, 12, 14 et 15 minutes.

## 2.10.0 : niveaux 11 à 13, le champignon
- **Niveau 11 « La cheminée »** (`cheminee`) : tapis → ventilateur (colonne étroite, muret suspendu pour que les roches ne retombent pas sur le tapis) → plafond en biais et mur mince à sommet en biais → trappe → scies (rayon 18). Rien de nouveau.
- **Niveau 12 « Le champignon »** (`champignon`) : nouvelle machine `mush` (`G.mush = {x0, x1, y, tx, ty, apex}`), un champignon **rebondissant** fixe au fond d'un puits. Rechargé (`mushCharge(L)` : 2 s au niveau 1, ÷1,05 par niveau, mini 0,35 s), il fait sauter **tout le tas** posé sur lui, en cloche : `jump()` calcule la vitesse pour passer par le sommet `apex` et retomber sur (`tx`, `ty`), gravité et freinage de l'air compris. `sim.mushK` = recharge (0 à 1), `sim.mushSquash` = écrasement après un saut (dessin), évènement `bounce`. Au niveau 12, il renvoie les roches sous l'étagère, par-dessus la marche, dans la colonne des scies.
- **Niveau 13 « Le grand saut »** (`grand-saut`) : piston collé au mur gauche sur un plateau suspendu au bout en biais → puits du champignon à droite → tapis vers la gauche → colonne des scies à gauche ; forge à droite. `goalK: .65` (le robot mettait 20 minutes).
- Robot d'équilibrage : niveaux 11 et 12 en 16 et 12 minutes.

## 2.11.0 : niveau 14, le piston vertical
- **Niveau 14 « Le monte-charge »** (`monte-charge`) : toboggan en biais sous le tuyau → puits du **piston vertical** (`lift`, `G.lift = {x0, x1, yBot, yTop, dir}` : plateau statique penché de 0,1 rad vers la sortie ; attente en bas 1,2 s, montée `liftMove(L)` 2,4 s au niveau 1 (÷1,05 par niveau, mini 0,45 s), en haut 0,8 s avec une petite poussée vers la sortie, descente ; les roches posées dessus prennent sa vitesse ; `sim.liftY` pour le dessin) → marche en biais → **îlot en losange** au milieu → entonnoir en biais → scies. `goalK: .7` (le robot mettait 17 minutes). Bouton « Piston ».
- Nouveau dans la donnée d'un niveau : `holes` (îlots de mur au milieu du puits, dans le sens inverse du contour) : le décor les dessine en brique avec leur mousse ; leur forme physique va dans `polys`. Un bloc concave doit être coupé en morceaux convexes (Matter.js n'a pas poly-decomp).

## 2.12.0 : niveau 15
- **Niveau 15 « Les deux chemins »** (`deux-chemins`) : rien de nouveau. Tuyau au milieu au-dessus d'un pilier au toit pointu (un `holes`) qui partage les roches : à gauche colonne puis tapis vers le centre, à droite croix (sens antihoraire) puis toboggan vers le centre ; entonnoir et scies au milieu, forge en bas à droite. `goalK: .5` (le robot mettait 19 minutes : au-delà du niveau 12, l'objectif monte de ×1,5 par niveau, plus vite que les gains ; chaque nouveau niveau devra être recalé au robot).
- Tuyau au milieu : la barre pièces / saphirs / technologies se coupe en deux (pièces à gauche, saphirs et technologies à droite).

## 2.13.0 : rejouer un niveau, bulles d'achat, panneau d'infos
- **Rejouer un niveau** (réglages, ou fin du dernier niveau) : grille des niveaux déjà atteints. Le niveau choisi repart de zéro,
  vise son objectif d'origine et **ne rapporte rien** (ni saphir de fin, ni saphir des visiteurs) : c'est pour le plaisir.
  La sauvegarde n'est pas écrite pendant ce temps ; « Reprendre ma partie » recharge la page et la vraie partie revient telle quelle.
  Moteur : `game.replayStage(n)`, drapeau `game.replay`, événement `replayDone`.
- **Après le dernier niveau** (15) : plus de boucle vers le niveau 1. La fin affiche « D'autres niveaux arrivent bientôt » et un bouton
  Rejouer un niveau ; `nextLevel()` refuse. Une vieille sauvegarde au-delà est ramenée au 15 (terminé). Quand on ajoutera le 16,
  le bouton Niveau suivant reviendra tout seul.
- **Bulle après un achat**, au-dessus du bouton : ce qu'on vient de gagner (« +5 % vitesse », « +20 % valeur », « +1 robot ! »,
  « +1 morceau porté », « +1 morceau / roche »…). Entre deux paliers, on croyait qu'il ne se passait rien.
- **Panneau d'infos** : « Gemmes / roche » retiré (on confondait avec les saphirs) ; à la place « Valeur / roche » (valeur d'un morceau
  du meilleur minerai × morceaux par roche) et une ligne « Vitesse » des robots (+x %). Le panneau compact n'a pas la ligne Recharge.

## 2.13.1 : progression gardée, libellés
- Bug de la 2.13.0 : à la relecture de la sauvegarde (retour de veille, rechargement), la progression du niveau repartait à zéro
  (la ligne qui la relit s'était retrouvée en commentaire). Corrigé, avec un test.
- Libellés : plus de « gemme » ni de « fiole » (on parle de morceaux et de la réserve du tuyau) dans les technologies et l'aide.

## 2.14.0 : machines deux fois plus lentes, piston
- `SLOW = 2` : piston, tapis, ventilateur, croix, trappe, champignon, monte-charge et scies vont deux fois moins vite. Les robots et
  le tuyau gardent leur vitesse ; les objectifs ne changent pas (voulu : les niveaux durent plus longtemps). Le toboggan n'est pas
  ralenti : à moitié, il glissait moins vite que la gravité seule et son amélioration ne servait plus à rien.
- Piston : le tuyau lâche au-dessus de la tête ; une roche tombée sur la tige, derrière la tête, glissait jusqu'au mur et était
  remise devant d'un coup (on la voyait traverser le piston puis revenir). Elle glisse maintenant doucement vers l'avant
  et retombe devant la tête. En lâchant des roches sans arrêt sur le niveau 5 : 1 008 remises d'un coup avant, 15 après.

## Tests (16/12/2026)
- `jeux/tests/roche-to-gem.test.js` : tests rapides (moins d'une seconde), lancés à chaque publication.
- `jeux/tests/physique/roche-to-gem-physique.test.js` : simulations des niveaux (environ une minute en tout). Pas lancés à la
  publication : à la main quand on touche à la physique ou qu'on crée un niveau, en filtrant (`--test-name-pattern="niveau 8"`).

## 2.14.1 : recharge du tuyau
- Une roche prête toutes les 5 s au niveau 1 du Minerai (au lieu de 3 s) ; -4 % par niveau, plancher 0,5 s.

## 2.15.0 : slime gourmand (bonus rare)
- Toutes les 3 à 4 min (premier passage entre 2 et 3 min), un slime vert arrive au fond, du côté opposé à la forge, et attend 12 s.
  **Il faut le toucher** : sinon il repart. Touché, il file vers la forge en avalant jusqu'à 15 morceaux au sol (pas ceux qu'un
  robot a déjà visés), grossit un peu, plonge dans la forge et les vend d'un coup. Version rare (15 %) : le slime irisé, qui vend x2.
- Images : `jeux/img/roche-to-gem/slime-vert.webp` et `slime-irise.webp`, tirées de la planche de personnages de l'utilisateur
  (`croquy/assets-packs`, `croquy-generes/personnages/`).
- Moteur : `game.slime` (`st` wait/leave/eat, `x`, `eaten`, `iris`), `game.claimSlime()`, réglages `SLIME_*`.

## 2.16.0 : technologies à niveaux
- Les saphirs s'accumulaient (6 technologies, 23 saphirs en tout : tout acheté vers le niveau 7). Chaque technologie a maintenant
  plusieurs niveaux (`max`), le niveau L coûte `cost × L`, et les effets se cumulent. `state.tech[id]` = niveau (les vieilles
  sauvegardes avec `true` valent 1). Helpers `techLv(t, id)`, `techCost(id, L)`.
- Nouvelles : Atelier Préparé (chaque niveau commence avec Broyeur et Robots +1, max 3), Slime Apprivoisé (slime 20 % plus
  souvent, max 3), Visiteurs Fidèles (fée et champignon 10 % plus souvent, max 3). « Piston Renforcé » devient « Mécanique Huilée » :
  elle accélérait déjà toutes les machines, le libellé le dit maintenant.

## 2.17.0 : niveaux 16 et 17, Piston Allongé
- **Niveau 16 `serpentin`** : pas de piston. Deux tapis vers la droite (y 230 et 420) et deux toboggans vers la gauche s'enchaînent. Trappe sous les scies (y 618). Objectif `goalK .15` (environ 28 000, à peu près 25 min au robot).
- **Niveau 17 `souffle`** : piston en haut. Ventilateur **horizontal** dans le couloir (`fan.side = 1`, souffle vers la gauche, compense 60 % de la gravité). Une **porte verticale** (`trap.vertical`) le coupe de temps en temps. Objectif `goalK .15` (environ 42 000, à peu près 24 min).
- Techno **Piston Allongé** (`reach`, coût 4 × niveau, 3 niveaux max) : la course du piston grandit de 22 % par niveau. Elle s'arrête toujours à 20 px du bord de l'étagère (`pistonExt()`).
- Roches posées sur le piston : elles restent dessus, avancent avec lui à l'aller et retombent devant la tête au retour (plus de glissade automatique).
- 2.17.1 : la fée, le champignon et le slime sont dessinés sur un canevas à part (`#fx`, z-index 7) : ils passent devant les boutons et le panneau.

## 2.18.0 : roche-saphir, slime plus fréquent
- **Roche-saphir** (`SAPH_P = 1/150` des roches lâchées par le tuyau) : dessinée avec le saphir de la planche (x 256, y 224) et un halo bleu.
  Une fois broyée, elle donne ses morceaux normaux et **+1 saphir**. Rien en mode test ni en rejouant un niveau. Elle remplace le saphir des visiteurs (fée, champignon), supprimé.
- Slime gourmand plus fréquent (il mange peu) : premier passage entre 1 min et 1 min 30, puis toutes les 1 min 30 à 2 min.
- 2.18.1 : au moins 5 saphirs par niveau. En plus de la fin de niveau (2 ou 3), trois roches-saphirs sûres tombent à 25, 50 et 75 % de l'objectif (`SAPH_SURE`, compteur `state.sapRocks`, sauvegardé). La roche sur 150 au hasard reste en bonus.
- 2.18.2 : robots moins chers (base 25 -> 15, hausse par niveau 16 % -> 14 %).
- 2.19.0 : il fallait pouvoir acheter une ou deux technos par niveau. **5 roches-saphirs sûres** (à 1/6, 2/6… 5/6 de l'objectif) et fin de niveau `gemsFor(n) = 3 + floor(n/2)` (3, 4, 4, 5, 5…). Total : 8 au niveau 1, à peu près 13 au niveau 10.
- Robots : 3 morceaux portés au départ (`robotCap = min(8, 3 + floor((R-1)/3))`). Ils visent les morceaux qui valent le plus (valeur / distance, un peu de hasard) et ramassent les plus chers dans un rayon de 50 px.
- 2.19.1 : **piston refait**. La tête fait 36 px de haut comme son dessin : plus de mur invisible de 74 px. Tête et tige restent toujours solides, il n'y a plus de passage à travers au retour.
  Une roche posée dessus avance avec lui à l'aller et retombe devant quand il rentre. La remise en place « derrière la tête » ne vise plus que les roches coincées à hauteur de tige.
  Test physique remplacé : « une roche derrière la tête est toujours posée sur la tige, jamais dedans ». Broyage ×1,5 (`crushDps`).
- 2.19.2 : niveau 11, muret suspendu raccourci (fin à y 200 au lieu de 240) et mur mince abaissé de 40 px (sommet à y 290 / 276).
- 2.19.3 : niveau 12, marche abaissée de 50 px (sommet à y 430 / 455) et coin gauche de l'étagère coupé en biais. En simulation : 38 roches broyées sur 52 au lieu de 27.

## 2.20.0 : le portail, niveaux 18 et 19
- **Portail** (nouvelle machine, `G.portal = { ax, ay, bx, by, r }`, amélioration `portal`) : il est fermé pendant `portalShut` s (2 s au niveau 1), puis ouvert pendant `portalOpen` s (1 s au niveau 1, 3 s au plus).
  L'amélioration et la techno Mécanique Huilée l'ouvrent plus souvent et plus longtemps. Ouvert, une roche qui touche A (à moins de `r`) ressort en B, sans vitesse, si B est libre (une roche par pas).
  Fermé, la roche suit son chemin normal. Une lueur monte 0,6 s avant l'ouverture (`game.portalGlow`). Dessin : `drawPortal` (anneaux violets, tourbillon quand c'est ouvert, étincelles au passage).
- **Niveau 18 `portail`** : tuyau à droite, tapis du haut vers la gauche avec A posé dessus, B au-dessus des scies (en bas à droite). Fermé : bout du tapis, toboggan vers la droite, scies. Forge à gauche.
- **Niveau 19 `portail-souffle`** : ventilateur couché sur l'étagère, qui souffle vers A. B au-dessus des scies (en bas à gauche). Fermé : chute au bout de l'étagère, tapis vers la gauche. Forge à droite.
- Objectifs (`goalK .15`) : environ 64 000 et 95 000, atteints en 15 et 17 min par le robot de test. Stabilité : aucune roche échappée ni coincée.
- 2.20.1 : grandes croix (rayon 45-51 -> 68 : deux roches tiennent entre deux bras) aux niveaux 5, 6, 7, 9 et 15. L'étagère, le bloc ou le pilier voisin est raccourci (5 et 7 : étagère à partir de x 158 ; 6 : tapis jusqu'à x 202 ; 9 : bloc du tapis jusqu'à x 202, avec un rebord en biais au-dessus des scies ; 15 : pilier rogné à x 202). Niveau 8 inchangé (colonne de 78 px). Débit égal ou meilleur en simulation (niveau 15 : 40 broyées sur 52 au lieu de 31).
- 2.20.2 : niveau 9, croix remontée (y 482 -> 440) pour dégager les scies.
- 2.20.3 : niveau 8, croix plus grande (rayon 39 -> 51), remontée et décalée vers la droite (133, 215 -> 147, 193). Elle frôle le pilier, le plafond et le coin du toboggan.
- 2.20.4 : le menu « Rejouer un niveau » suit la partie en direct. Avant, il était figé au chargement de la page : les niveaux finis depuis n'y apparaissaient pas.
- 2.20.5 : niveau 8, toboggan retiré (machine, bouton et amélioration). Le mur en pente reste, les roches y roulent seules.
- 2.21.0 : nouveau bonus de la fée et du champignon, **Machines x2** pendant 15 s (`TURBO`, 1 tirage sur 4). Piston, tapis, toboggan, ventilateur, croix, trappe, monte-charge, champignon, portail (attente) et broyeur vont deux fois plus vite. Robots et tuyau ne changent pas. En simulation avec le turbo permanent : aucune roche échappée.
- 2.21.1 : niveau 10, trappe « à coups » (`trap.pulse` : 0,3 s d'ouverture toutes les 1,2 s, battants deux fois plus rapides ; l'amélioration rapproche et allonge les coups). Coins en biseau au-dessus de la trappe, panneau d'infos remonté au milieu du bloc.
- 2.21.2 : niveau 10, coin du grand bloc sous la trappe coupé en biais ; bouton Trappe déplacé. Test physique : seuil du niveau 13 abaissé à 8 roches broyées en 150 s (pas un recul : 23/52 contre 18/52 avant le piston refait).

## 2.21.3 : trappe moins souvent ouverte, roches moins dures
- Trappe en impulsions (niveau 10) : fermée environ 3 s (mini 1,2 s avec les améliorations) pour 0,3 s ouverte.
- `rockHp = 4 + .25 × palier` (avant `4 + .8 ×`) : le diamant passe de 11,2 à 6,25 PV, le broyeur ne s'essouffle plus aux derniers niveaux.

## 2.22.0 : niveau 20, l'aiguillage
- Nouveau mécanisme `G.switch = {x, y, len}` : clapet statique sur la pointe d'un pilier, sous le tuyau. Il bascule (angle −π/4 ↔ −3π/4,
  5 rad/s, ×2 en turbo) chaque fois qu'une roche passe sous le pivot (`rock.swDone`). Automatique, pas de bouton. Dessin : `drawSwitch()`.
- Niveau 20 : à gauche une croix, à droite un tapis, deux toboggans vers les scies au centre, forge à gauche. Simulation : 28 à gauche,
  24 à droite, 0 échappée, 48/52 broyées en 4 min.

## 2.22.1 : objectifs doublés
- `GOAL1 = 1000` (avant 500) : tous les objectifs de niveau doublent (ils en dépendent tous), les 5 roches-saphir sûres restent réparties sur l'objectif.

## 2.22.2 : niveau 12, tapis à la place du piston
- L'étagère du haut porte un tapis vers la gauche (x 180 à 344, y 228) au lieu du piston. Simulation : 0 échappée, 40/52 broyées (38 avant).

## 2.22.3 : niveau 12, trappe déplacée
- La trappe passe en haut du puits de gauche (x 16 à 140, y 285), sous le bout de l'étagère : elle retient les roches au-dessus du champignon.
  Simulation : 0 échappée, 41/52 broyées.

## 2.22.4 : niveau 12, tapis sur toute l'étagère
- Le tapis va de x 140 à 344 (avant 180) : plus de bout plat où les roches restaient posées. Simulation : 0 échappée, 45/52 broyées.

## 2.22.5 : niveau 12, boutons rangés
- Trappe et Tapis sur l'étagère (le bouton Trappe flottait dans le puits), Champignon sur la marche à côté de Broyeur, infos sur le socle du champignon.

## 2.22.6 : niveau 13, le champignon passe enfin
- Problème : le saut part en biais et les roches frottaient contre le flanc gauche du puits (mur du tapis), puis retombaient (24 roches passées sur
  environ 660 lancées en 4 min). Le flanc est maintenant en biais (de (200,372) à (262,520)), le tapis va de 100 à 200, le chapeau de 262 à 344.
- `mush.chargeK` (nouveau, facultatif) : multiplie le temps de recharge du champignon sur un niveau. Niveau 13 : 0,5, pour que le tas ne grossisse pas.
- Simulation : 42/52 broyées (26 avant), 0 échappée.

## 2.22.7 : niveau 13, tapis à la place du piston
- Le plateau du haut porte un tapis vers la droite (x 16 à 250, y 238, « Tapis 1 ») ; le tapis du bas devient « Tapis 2 ».
  Simulation : 50 sauts sur 50 passent, 47/52 broyées, 0 échappée.

## 2.22.8 : objectifs encore doublés
- `GOAL1 = 2000` (500 au départ, puis 1000) : tous les objectifs de niveau doublent encore.

## 2.23.0 : le Minerai donne des roches, plus de la valeur
- Cycle de 3 niveaux : recharge −10 % (niveaux 2, 5, 8…), +1 morceau par roche (3, 6, 9…, 8 au plus), +1 roche en réserve (4, 7, 10…).
- Plus de bonus de valeur (`oreMult` vaut toujours 1). Niveau 22 de Minerai : 25 roches/min (12 au départ), argent ×5,6.
- Texte d'achat : « Recharge −10 % », « +1 morceau / roche » ou « +1 roche en réserve ».

## 2.23.1 : panneau d'infos revu
- Lignes : Roche, Recharge (une roche toutes les x s), Morceaux (par roche), Machines (bonus de « Mécanique Huilée », +5 % par niveau).
  Retirés : Valeur / roche et Robots (on voit les robots). L'ancienne ligne « Vitesse » était la vitesse des robots.

## 2.24.0 : cycle des robots, panneau « Vitesse robots »
- Robots : +1 robot aux niveaux 5, 10, 15… (6 au plus) ; les autres niveaux alternent +1 morceau porté (8 au plus) et +5 % de vitesse ;
  plafonds atteints : +5 % de vitesse à chaque niveau. Le texte d'achat dit ce qui a été gagné.
- Panneau : la ligne « Machines » redevient « Vitesse robots » (les bonus des technologies se voient dans l'arbre).

## 2.24.1 : robots, jusqu'à 10 morceaux portés
- `robotCap` plafonne à 10 (avant 8), atteint au niveau 17 de Robots.

## 2.24.2 : réserve du tuyau bien affichée
- Le compteur du tuyau oubliait la technologie « Réservoir Étendu » (+1 roche) : il affichait par exemple 12/11 alors que le vrai maximum était 12.

## 2.24.3 : 10 morceaux par roche, croix du niveau 15 en sens horaire
- `shardsPer` plafonne à 10 (niveau 21 de Minerai). Croix du niveau 15 : `dir: 1` (horaire). Simulation : 47/52 broyées (40 avant), 0 échappée.

## 2.24.4 : jauge du tuyau
- La vague du remplissage s'arrêtait 4 px avant le bord droit et retombait en biais vers le fond : le liquide paraissait penché. Elle va maintenant d'un bord à l'autre.

## 2.24.5 : recharge du Minerai −20 %
- Chaque palier de recharge (niveaux 2, 5, 8…) retire 20 % au lieu de 10 % : 2,6 s au niveau 8, 1,3 s au niveau 17 (plancher 0,5 s).

## 2.24.6 : niveau 16, tapis 2 raccourci
- Tapis 2 et son étagère s'arrêtent à x 200 (avant 250) : les grosses roches coinçaient entre leur bout et le second toboggan.
  Elles tombent maintenant directement vers les scies. Simulation : 46/52 broyées (20 avant), 0 échappée.

## 2.24.7 : niveau 16, deux coins coupés
- Coin bas-droit de l'étagère du tapis 1 et coin bas-gauche du premier toboggan coupés en biais : les roches entassées dessous ne s'y accrochent plus.

## 2.25.0 : vrai arbre des technologies, Clic automatique
- `TECH[].req` : une case s'ouvre quand celle du dessus a au moins 1 niveau (`techOpen`) ; celle du dessus reste achetable jusqu'à son max.
  Racine Plan de Minage ; branches Réservoir Étendu ; Mécanique Huilée → Piston Allongé ; Équipe Agile → Atelier Préparé ;
  Lames Enchantées → Alchimie Pure ; Visiteurs Fidèles → Slime Apprivoisé. Les achats déjà faits restent, même dans le désordre.
- Clic automatique (`all: true`, 10/20/30 saphirs) : ouvert quand tout le reste est au max ; le tuyau lâche une roche toutes les
  `AUTO_GAP` = 3, 2 puis 1 s s'il y a du stock. Arbre complet : 435 saphirs, vers le niveau 28.
- Fenêtre : cases décalées selon la profondeur, 🔒 « Après … » sur les cases fermées, case finale dorée.

## 2.25.1 : Clic automatique par paliers
- 3 s : toutes les cases de l'arbre à au moins 1 niveau (vers le niveau 6). 2 s : en plus, la case du bas de chaque branche au maximum
  (Réservoir Étendu, Piston Allongé, Atelier Préparé, Alchimie Pure, Slime Apprivoisé ; vers le niveau 19). 1 s : tout l'arbre au maximum (vers le 28).
  La case fermée affiche la condition du palier suivant.

## 2.25.2 : niveau 17, coin coupé
- Le sol du couloir a son coin bas-droit coupé parallèlement au toboggan (de (290,415) à (223,450)). Simulation : 42/52 broyées, 0 échappée.

## 2.25.3 : Plan de Minage utile
- Pièces de départ = 25 × `levelMult(niveau)` × niveau de la techno (avant 25 fixes) : 25 au niveau 1, 140 au 5, 1 860 du 10 au 20 par niveau
  de techno, soit 1 à 2 premières améliorations chacun.

## 2.26.0 : niveaux 21, 22, 23 et petits champignons sauteurs
- Niveau 21 « le fer à cheval » : voûte arrondie, pilier central. Le tuyau lâche dans la colonne de gauche, le ventilateur remonte les
  roches jusqu'à la croix (sens horaire) qui les passe par-dessus le pilier, dans la colonne des scies. Version simple validée : tuyau au
  plafond et robots en bas (le schéma d'origine les mettait à mi-hauteur, ce que le moteur ne sait pas faire).
- Niveau 22 « le grand S » : tapis, croix de coin (antihoraire), ventilateur couché. Sol en pente jusqu'à la scie, sans coin.
  Bande de la croix penchée vers la gauche pour que rien n'y reste.
- Niveau 23 « les dents » : piston, tapis, toboggan à picots, croix au bout de la 3e dent ; le portail mène à une réserve fermée par
  une trappe au-dessus des scies (pas de raccourci gratuit).
- `G.bumpers: [{ x, y, r, push, v }]` : petits champignons sauteurs fixes (chapeau = cercle statique) ; une roche qui tombe dessus repart
  à la vitesse `v`, penchée de `push` vers la droite. Dessinés par `drawBumpers()`. Pas un bouton, pas d'amélioration.
- Coins arrondis : un polygone creux ne passe pas dans Matter (`fromVertices` sans poly-decomp) : on les découpe en triangles.
- Simulation 240 s (broyeur niveau 1) : 21 → 49/52 broyées, 22 → 37/52, 23 → 38/52, aucune échappée.

## 2.26.1 : retouches 22 et 23
- 22 : croix remontée (300, 350), coin en biais contre le mur droit sous la croix (une roche s'y calait), 4 petits champignons sauteurs
  sur le sol du ventilateur.
- 23 : plus de croix ni de réserve à trappe (la trappe viendra sur un autre niveau). Portail A sous le bout de l'étagère, B à gauche
  au-dessus de la 3e dent. Toboggan raccourci (bout à x 190). Simulation : 22 → 39/52, 23 → 34/52, aucune échappée ni roche bloquée.

## 2.26.2 : toboggan sans amélioration, niveau 23 refait
- Plus de bouton d'amélioration pour les toboggans (tous les niveaux) : la pente glisse seule, à sa vitesse de base (`lv.slope` reste à 1).
- 23 : portail A au bout de l'étagère du piston, B sous le toboggan au-dessus des scies ; une trappe (du mur gauche à la 2e dent)
  remplace la croix, qui faisait bouchon (15/52) ; 3e dent plus plate, la fiche d'infos va dans la place gagnée.
  Simulation : 30/52, aucune échappée ni roche bloquée.

## 2.26.3 : niveau 18 refait, portails plus sages
- 18 : en haut, un toboggan peu incliné vers la gauche, le portail à son bout ; fermé, la roche tombe sur un tapis lent qui la porte
  aux scies ; ouvert, il l'envoie juste au-dessus des scies (vrai gain de temps). Simulation 3 min : 8 par le portail, 32 par le tapis.
- Portails : ouverts 0,8 s (au lieu de 1 s), fermés 4 s (au lieu de 2 s) au niveau 1 ; l'amélioration les ouvre plus souvent et plus
  longtemps. Plus de lettres A et B.
- Moteur : plusieurs ventilateurs par niveau (`G.fans`), ventilateur couché vers la gauche (`side: -1`), coupé par moments (`pulse`),
  portance réglable (`lift`). Pour les niveaux 24 et 25, en attente de validation.

## 2.27.0 : niveaux 24 et 25, retouches 20 à 23
- 24 « le manège d'air » : trois ventilateurs en boucle autour d'un îlot (haut vers la droite dès la sortie du tuyau, bas vers la gauche,
  coupé 1,5 s toutes les 4 s, gauche vers le haut). Porte verticale juste avant le trou des scies : fermée, les roches butent et tombent ;
  ouverte, elles survolent le trou et refont un tour. Simulation 4 min : 39/52, des roches font vraiment le tour.
- 25 « le ping-pong » : tapis du haut vers la droite, puis deux tapis face à face, la trappe entre les deux : trappe fermée, la roche
  passe sur l'autre tapis qui la renvoie. Pas de champignon (retiré à la demande). Simulation : 46/52.
- 20 : à droite, toboggan court en haut (le tapis coinçait), tapis à plat en bas ; pilier raccourci, coin coupé. 48/52 (27 avant).
- 21 : le tuyau (à gauche) lâche sur un mini-tapis hors du courant, qui fait tomber les roches dans une colonne d'air étroite ; plus de
  pile en haut à gauche. 47/52.
- 22 : plus de croix (bouchon) : un tapis sur l'étagère du milieu ramène les roches à gauche ; la fiche d'infos monte sur cette étagère.
  45/52.
- 23 : plus de picots sur le toboggan (ils bloquaient tout). 36/52, rien de bloqué.

## 2.27.1 : boutons du niveau 19
- Ventilateur et Portail posés sur l'étagère (ils flottaient dans le vide).

## 2.28.0 : niveaux 26 et 27
- Niveau 26 « L'escalier » : quatre marches-tapis en zigzag, sans étagère dessous ; trois petits champignons sauteurs là où la roche atterrit (poussée ±1,6, vitesse 4). Scies en bas à gauche, forge à droite.
- Niveau 27 « Le pachinko » : deux petits tapis dos à dos sous le tuyau répartissent les roches ; champ de gros picots (rayon 13) très écartés, symétriques, deux collés aux murs (un espace entre picot et mur coinçait les roches) ; toboggans vers une trappe au-dessus des scies. Forge à gauche.
- Simulation 4 min : 26 → 47/52 broyées, 27 → 49/52, aucune coincée.

## 2.29.0 : broyeur, dureté, filons
- Diagnostic : le broyeur cassait deux fois moins vite que le tuyau ne lâchait (niveau 10 d'amélioration : une roche / 2,6 s contre 5,4 s
  pour casser un diamant). Tout s'entassait devant les scies : seules ses améliorations servaient, jamais tapis ni croix.
- `rockHp` = 4 pour tous les minerais ; `crushDps` = 2 × 1,08^(C−1) / SLOW (une roche en 4 s au niveau 1, +8 % par niveau, le tuyau gagne ~7,7 %).
- Filons : à partir du niveau 11, `oreMix(n)` donne 3 minerais (vedette 50 %, deux autres 25 %), en boucle sur `MIXES`. Prix et objectifs
  gardent leur courbe : chaque morceau est payé `valueK(n)` fois sa valeur pour garder la même moyenne. Bannière « Filon : … ».
- Niveau 20 : croix agrandie de 2 px (r 58), des roches passaient au bout des bras.

## 2.30.0 : 14 nouveaux minerais
- Planche de l'utilisateur (18/12) découpée en 56 sprites (assets-packs, `croquy-generes/minerais/21-…` à `34-…`) ; `variantes.webp`
  passe à 24 lignes (`tools/build-roche-to-gem-variantes.py`).
- Paliers 10 à 23 après le diamant : quartz rose, agate, turquoise, citrine, pierre de venin, pépite, spinelle, labradorite,
  cristal de glace, géode, obsidienne, pierre de lune, magma, prisme. Un nouveau minerai vedette par niveau du 11 au 24 (puis en boucle),
  avec deux anciens tirés au hasard, fixes pour le niveau. Bannière « Nouveau minerai : X (avec A et B) ».

## 2.30.1 : taille des nouveaux minerais
La taille des roches montait avec le palier (14 + 0,9 × palier) : les minerais d'après le diamant étaient bien plus gros. Plafonnée au diamant.

## 2.31.0 : un nouveau minerai par niveau, mélange de tous les débloqués
- 20 minerais après le diamant (paliers 10 à 29) : les 14 de la planche du 18/12 et 6 inutilisés de la première (topaze, émeraude, grenat,
  aigue-marine, tourmaline, fer noir ; zinc, plomb, nickel et saphir laissés de côté). Un nouveau par niveau jusqu'au 30.
- Plus de filon à 3 minerais : comme avant le niveau 11, le nouveau tombe 55 % du temps, le reste au hasard parmi tous les débloqués.

## 2.32.0 : niveaux 28 et 29
- Niveau 28 « L'escalier qui monte » : aiguillage sous le tuyau ; à droite, tapis (arrêté à 44 px du mur) puis trappe au-dessus des scies ;
  à gauche, toboggan (arrêté avant le mur) vers le pied de trois marches qui montent : un sauteur par marche (poussée .8, vitesse 6) fait
  monter la roche. Forge à gauche. Simulation 4 min : 44/52, aucune coincée.
- Niveau 29 « L'ascenseur » : tapis du haut vers le puits du monte-charge ; il remonte les roches sur une étagère en pente au-dessus des scies,
  qui les verse sur le champignon ; saut bas (apex 466) sous l'étagère et par-dessus le muret (500). Simulation : 39/52, aucune coincée ;
  le monte-charge est le goulot au départ.
- Usage des machines au 18/12 : monte-charge et aiguillage 1 niveau chacun avant ceux-ci, champignon et sauteurs 2, portail 3.

## 2.32.1 : niveau 21, mini-tapis en bas
Le mini-tapis passe de y 300 à y 560, juste au-dessus du ventilateur : la roche descend toute la colonne avant que le courant la remonte (avant, elle remontait tout de suite). Pas de cloison entre la chute et le courant : elle coinçait les roches au coin. Simulation : 44/52, aucune coincée.

## 2.32.2 : niveau 21 remonté
Tapis, base du ventilateur et bas du pilier remontés de 30 px : le couloir de la forge est plus haut, les robots ne passent plus sur le mur.

## 2.33.0 : corrections des niveaux 24, 25, 26, 28
- 24 : plafond arrondi en haut à droite ; sol de droite en pente douce vers le trou (ventilateur coupé, les roches s'arrêtaient) ;
  trou élargi (225 au lieu de 200) ; scies baissées (y 600) ; boutons Porte sur l'îlot, Broyeur près des scies. Simulation : 48/52.
- 25 : tuyau à x 90 et aiguillage dessous : une roche sur le tapis du haut, la suivante droit sur le tapis du bas à gauche (passage le
  long du mur). Boutons Trappe et Broyeur près de leur machine. Simulation : 49/52.
- 26 : plus de champignons ; un bouton par marche (nouveaux boutons `belt3`, `belt4`, « Tapis 3 » et « Tapis 4 ») sur des petits blocs
  côté mur ; scies au plus bas (y 612). Simulation : 45/52.
- 28 : sauteurs bien plus forts (poussée .6, vitesse 10) : les roches volent. Simulation : 51/52.
- Règle (18/12) : scies toujours le plus bas possible, la place va au-dessus (voir `roche-to-gem-niveaux.md`).

## 2.33.1 : niveau 29
Tapis du haut remonté de 60 px (le plateau du monte-charge, en haut, coinçait les roches dessous), muret du champignon abaissé à 540, saut visé plus bas (560), fiche d'infos à droite sous le tapis. Simulation : 46/52.

## 2.34.0 : scies baissées
Niveaux 1, 2, 3, 4, 8, 18, 19, 21 et 25 : scies au plus bas, juste au-dessus du couloir de la forge (la place va au-dessus), boutons Broyeur et fiches recalés. Simulation 4 min : 41 à 48/52 selon le niveau, aucune roche coincée. Le 16 garde ses scies : sa trappe est en dessous.

## 2.35.0 : flipper et boutons
- Niveau 27 « Le flipper » remplace le pachinko : 6 champignons-rebonds symétriques, deux tapis qui ramènent vers une trappe au-dessus des scies.
- Niveau 1 : fiche d'infos descendue (elle cachait le bouton Piston).
- Niveau 16 : bouton Tapis 1 sur un petit bloc contre le mur de gauche.
- Niveau 20 : bouton Croix sur le pilier du milieu.

## 2.35.1 : trappes des niveaux 24 et 25
- Niveau 24 : trappe jumelle sur le trou des scies (`trap.twin`), toujours dans l'état inverse de la porte : porte ouverte, trou fermé ; porte fermée, trou ouvert. Elle ne se referme pas sur une roche.
- Niveau 25 : trappe élargie de 64 à 92 px (les roches s'y coinçaient), puits et scies élargis d'autant (rollerR 22), boutons Trappe et Broyeur décalés.

## 2.35.2 : couleurs des robots
Six couleurs dans l'ordre d'arrivée : rose, violet, bleu clair, puis pêche, menthe, ciel (`ROBOT_COL`, `hue` = numéro du robot).

## 2.36.0 : Atelier Préparé coupé en trois
- Forge Préparée (`start`, sous Équipe Agile) : Robots +1 niveau au départ de chaque niveau, par niveau de techno.
- Broyeur Préparé (`startC`, sous Lames Enchantées) : Broyeur +1.
- Tuyau Préparé (`startP`, sous Réservoir Étendu) : Minerai +1.
- 6 saphirs par niveau, max 3 chacune. Vieille sauvegarde : l'ancien Atelier Préparé donne aussi le même niveau de Broyeur Préparé.
- Le palier 2 du clic automatique (bas de chaque branche au max) compte ces nouvelles cases.

## 2.36.1 : arbre sur un écran, saphirs de fin de niveau
- Arbre des technologies : textes courts (champ `s` de `TECH`, `d` garde la version longue), lignes resserrées, cadenas seul sur les cases fermées (le clic automatique affiche sa condition) : tout tient dans la fenêtre sur un téléphone.
- Roche-saphir pas encore broyée quand le niveau se termine : le saphir est donné tout de suite (avant, la roche disparaissait au niveau suivant).

## 2.36.2 : croix de fermeture
Croix en haut à droite de la fenêtre des technologies (collante si la fenêtre défile), en plus du bouton Retour.

## 2.36.3 : niveau 23
Toboggan sur la 3e dent, plus pentue (les roches s'y arrêtaient). Boutons replacés selon le croquis : Piston à droite de l'étagère, Portail à gauche de l'étagère, Broyeur sous le toboggan à droite de la forge ; fiche en haut à gauche.

## 2.36.4 : pastille des améliorations
La pastille dorée des boutons compte les améliorations achetées : 0 au départ (avant, elle montrait le niveau, 1 au départ).

## 2.37.0 : compteurs des bonus
Pastille dorée (sablier + secondes restantes) sous les pièces pendant un bonus à durée : « Machines x2 » (turbo) et « Portique x2 ». Du côté opposé au tuyau, comme les pièces.
Essai en cours (non activé, `window.statsOn`) : vitesses des machines écrites en fond, à la place du panneau d'infos (`drawStats`).

## 2.37.1 : vitesses en fond (essai activé)
`SHOW_STATS = true` : les vitesses sont écrites en fond près de chaque machine (tuyau à côté de sa sortie, robots en clair sur la brique sous le couloir, avec les morceaux portés). Le panneau d'infos est masqué mais son code reste : `SHOW_STATS = false` le remet. En test chez l'utilisateur.

## 2.37.2 : niveau 24
Porte surtout ouverte (`trap.swap` : fermée `trapOpen`, ouverte `trapShut`), le trou ne s'ouvre que brièvement ; ventilateur de gauche raccourci (y0 236) : il renvoyait les roches dans le tuyau.

## 2.37.3 : niveau 24
Porte (swap) fermée de force au bout de 1,5 s d'attente : le flot de roches la gardait ouverte et le trou ne s'ouvrait plus. Ventilateur de gauche remonté à y0 214.

## 2.37.4 : texte d'achat du broyeur
« +8 % broyage » (le broyeur gagne 8 % par niveau ; le texte disait 5 %).

## 2.37.5 : objectifs après le niveau 20
Objectif ×1,5 par niveau du 13 au 20, puis ×1,2 (au lieu de ×1,5 jusqu'au bout) : la valeur des morceaux et les prix ne montent plus après le 10, l'objectif du 25 (4,34 M) était hors de portée. Nouveaux objectifs : 21 → 686 k, 25 → 1,42 M, 29 → 2,95 M (niveaux 1 à 20 inchangés).

## 2.37.6 : toutes les trappes se ferment de force
Toutes les trappes et portes (et la trappe jumelle du 24) attendent au plus `TRAP_FORCE` = 1,5 s qu'aucune roche ne soit dans le passage ; ensuite elles se ferment quand même, en poussant les roches du passage du côté où elles sont déjà (dessous ou dessus, gauche ou droite). Avant, le flot de roches pouvait les garder ouvertes.

## 2.38.0 : trappe toujours ouverte au bout, Max du Minerai
- Trappe : temps fermé = (4 s / 1,05^(niveau−1) / 1,05^Mécanique − 0,04 × (niveau−1)) × 2 ; sous 0,1 s il vaut 0 : la trappe reste ouverte pour de bon (vers le niveau 27 sans techno), et le bouton passe à « Max ». La porte du 24 (inversée) finit toujours fermée, donc le trou toujours ouvert. La trappe à coups du 10 ne change pas. Texte en fond : « toujours ouverte ».
- Minerai : « Max » au niveau 32 (`ORE_MAX`) : recharge au plancher de 0,5 s et 10 morceaux, la réserve ne grandit plus au-delà.

## 2.38.1 : robots aux achats 5, 10, 15
Un robot de plus au 5e, 10e, 15e… achat (la pastille compte les achats) ; il arrivait au 4e, 9e, 14e depuis que la pastille part de 0.

## 2.38.2 : fin du Minerai
Recharge à 0,5 s pile dès l'achat 28 (avant : 0,54 s affiché « 0,5 », plancher atteint seulement à l'achat 31). Ensuite, achats 29 et 30 : +10 % de valeur des morceaux chacun (`oreMult`), puis « Max » (`ORE_MAX` = 31, soit 30 achats). Texte en fond : « … · +20 % valeur ».

## 2.38.3 : slime du niveau 8
Le slime arrive du bout du couloir, à l'opposé de l'entrée de la forge (`fdir`), et non plus du côté opposé à la forge sur l'écran : au niveau 8 (forge au milieu), il sortait du mur de gauche. Seul le niveau 8 change.

## 2.38.4 : texte du tuyau centré
Le texte en fond du tuyau est centré sous sa sortie et ne sort jamais des murs du niveau (il sortait de l'écran au 25 une fois « +20 % valeur » ajouté). Reste à faire (mardi) : niveaux à colonne étroite comme le 8, où il déborde sur la brique.

## 2.39.0 : placement automatique des boutons et des chiffres de fond
- `layGrid()` (html) : grille de 2 px puits / brique, tirée de `cavity` et `holes`. `layOpen(rect)` donne la part du rectangle dans le puits.
- `autoButtons()` : chaque bouton entièrement sur la brique, au plus près de `machineAnchor(k)`, sans chevauchement, sous le bandeau du haut.
  Rien à moins de 190 px : on garde `G.btn[k]` (cas des tapis 1 et 2 du niveau 26, et du tapis, du monte-charge et du broyeur du niveau 29).
  `G.btn` reste donc nécessaire : il dit quelles machines ont un bouton et sert de secours. Minerai et Robots gardent leur calcul à part.
- `layStats()` : chaque chiffre entièrement dans le puits, hors des machines (`machineBoxes()`) et des autres chiffres ; sur plusieurs lignes si le puits est étroit.
  Nouvelle machine : l'ajouter dans `machineAnchor`, `machineBoxes` et `statTexts`.
- Chiffres : `RTG.gain(k, L, t)` et `RTG.times(kind, L, t)` viennent des formules du moteur, plafonds compris, hors bonus x2.

## 2.39.1 : le champignon des niveaux 12 et 13 fait vraiment passer les roches
Chaque roche du tas visait le même point : elles se rentraient dedans en l'air et retombaient (niveau 12 : 20 % de passées par saut ;
niveau 13 très amélioré : 0 %, 60 roches entassées). `mush.lip: [x, y]` et `glide` (facultatifs) : tout le tas monte droit à la même vitesse,
puis chaque roche file de côté (`glide` px/pas) dès qu'elle dépasse `lip[1]`. Simulation : 12 = 93 % au départ, 13 = 100 %, aucune coincée.
Le niveau 29 garde l'ancien saut (il passait déjà bien).

## 2.39.2 : niveau 9, croix inversée
`cross.dir` passe de -1 à 1 (demande du 22/12) : la croix tourne dans le sens où arrivent les roches.

## 2.39.3 : portique x2 collé au tuyau
Bandeau x2 juste sous la bouche du tuyau (`ringY` = `ceil` + 23), à la largeur du tuyau, sans halo, ni fleurs, ni trait de temps (le compteur du haut suffit).
Le chiffre du tuyau est masqué pendant le bonus.

## 2.40.0 : images par seconde et économie d'énergie (23/12/2026)
- `Jeu.cadence()` (`jeu-mobile.js`) : 60 images/s pour tout le monde (avant : autant que l'écran, 120 sur le S23 Ultra). Physique inchangée (60 pas/s).
- Réglage « Économie d'énergie » (commun à tous les jeux, non par défaut) : 30 images/s, dessin à 1,75 pixel par point au plus (3 sinon), 10 poussières
  au lieu de 30, boutons sans pulsation. Vitesse du jeu et gains identiques.
