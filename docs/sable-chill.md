# Sable chill (puzzle de blocs qui aspirent le sable)

Page : `jeux/sable.html` · appli installable : `jeux/sable-chill.webmanifest`.

- Un tableau de sable coloré ; on fait glisser des blocs qui aspirent le sable de leur couleur.
- Écran d'accueil, ouvert à chaque chargement (le bouton ↻ est dedans) : niveau du jour, calendrier (le mois précédent reste
  jouable les premiers jours), mode infini, création de niveau à partir d'une image, tous les niveaux par pages de 20.
- 5 ★ par niveau ; les bonus en font perdre (1 / 2 / 3) ; 4 ★ minimum pour débloquer le suivant (sauf calendrier et niveaux perso).
- Un nouveau type de bloc ou de mécanisme tous les 20 niveaux environ ; la notice les liste dans l'ordre d'apparition.
- Courbe de difficulté du générateur (`LVR`, `pentoP`, `emptyF`, `mkHoles`, `SPc`/`XC` dans `build`/`genTry`) : blocs de 5 cases à partir
  du niveau 51 (de plus en plus nombreux), formes miroir dès le 31, remplissage qui monte, plateaux avec escaliers, encoches, îlots (dès 121)
  plus de blocs spéciaux à la fois (les murs sous le tableau, « sorties d'aspiration réduites », ont été retirés le 23/12 : des trous contre le tableau, jugés absurdes). Après 60 essais ratés, `RELAX` allège (sans îlots, moins de
  pentominos) pour toujours finir par un niveau jouable ; `gen0x` refuse les niveaux « faibles » au-delà du 50 (jusqu'à 320 essais).
  Les niveaux du jour gardent un réglage moyen (`LVR` = 120).
- Un niveau difficile (flamme) tous les 10 niveaux (`BOSS`) : dessin plus grand, plateau plus serré, plus de blocs spéciaux. Le réussir
  (4 ★ minimum, une seule fois par niveau) donne 1 crédit de création (`sc2-cred`, `sc2-boss`) ; importer une image en coûte 1.
- `sc2-ver` : quand la courbe change, mettre une nouvelle valeur pour remettre la progression des niveaux à zéro une fois (le calendrier et les niveaux créés sont gardés).
- Couleurs : les dessins prédéfinis (abeille, soleil, herbe…) gardent leurs couleurs naturelles, y compris quand on les retrouve plus loin
  (`variant` ne fait que retourner l'image). Tout ce qui est abstrait (motifs, ornements, mandalas, vitraux, carreaux) vient de
  `KAW`/`genPal` : pastel kawaii en dix ambiances (licorne, galaxie, turquoise et cyan, rose et pourpre, fleurs, coucher de soleil, forêt de fées, lagon, fête foraine, aurore), sans couleur sombre.
  Pour changer l'ambiance, c'est `KAW` qu'on modifie.
- Arc-en-ciel : ce n'est plus un bloc du générateur (supprimé du niveau 181) mais un bonus du joueur. Chaque niveau difficile réussi (≥ 4 ★,
  une fois par niveau) donne 1 création (`sc2-cred`) et 1 arc-en-ciel (`sc2-rb`). Le bouton à côté du compteur de bonus pose un bloc joker
  d'une case sur une case libre (`placeRb`, capacité = sable de départ / nombre de blocs). Aucune étoile perdue ; rendu si on recommence le niveau
  sans l'avoir fini ; désactivé en mode infini. Les anciens niveaux avec un bloc arc-en-ciel du générateur n'existent plus (le bloc `glu` reste dans le moteur).
- Niveaux « faibles » (sans garantie de finir) : plus d'essai en dernier recours. Après 200 essais ratés, `RELAX` passe à 3 et le générateur
  ne pose plus aucun bloc spécial (`SPc` renvoie faux), ce qui rend la solvabilité bien plus facile à trouver. Vécu : le niveau 175 (interne 174)
  se rabattait sur un niveau faible avec cadenas, clé et blocs mystère. Mesure : 0 niveau faible sur 47 niveaux entre 52 et 419.
- Tableaux détaillés (`jeux/sable-tableaux.js` + `jeux/img/sable/*.webp`, fabriqués par `tools/build-sable-tableaux.py`) : l'image affichée garde
  toutes ses nuances, mais chaque grain appartient à une « famille » (5 au plus), et c'est elle que le bloc aspire. La carte des familles
  est volontairement simple (grosses zones) : trop fine, le générateur ne trouve plus de niveau faisable. Un niveau sur trois dès le 100,
  plus tous les niveaux difficiles (`isTab`), dans l'ordre de la liste. Ajouter une image : `docs/images-flux.md`, puis relancer le script
  avec **toutes** les images. Sur ces niveaux le sable est plus fin (`GS` = 32 grains par case au lieu de 14 ; `GK` = facteur sur le nombre de grains),
  et `gs` contient la vraie couleur de chaque grain (≥ `HI`) au lieu d'un numéro de nuance. Image introuvable : couleurs unies.
- Motifs calculés (`jeux/sable-motifs.js` + `jeux/img/sable/m*.webp`, fabriqués par `tools/build-sable-motifs.py`, sans génération d'image) : 40 motifs
  (mandalas, dentelles, spirales, perles, agates, écailles, kaléidoscopes, rosaces, parterres, étoiles), avec relief et filets dorés. Ils remplacent les
  motifs abstraits à bandes (`PATS`, `ornament`, jugés moches et répétitifs) dès le 9 (`isMot`). Même moteur que les tableaux détaillés. Ajouter ou
  changer un motif ou une image décale les suivants : refaire la table `SAUT`.
- Tuyau (`pipeSpots`, `releasePipe`, `drawPipe`) : une bouche dessinée dans la marge, à gauche ou à droite, à n'importe quelle hauteur ; elle ne
  prend aucune case. Elle montre la couleur du prochain bloc et le nombre restant. Le bloc sort dès que sa place contre le bord est libre et
  qu'il pourra bouger ensuite. Le générateur exige que cette place soit libre au départ (vécu : niveau 241, bouche condamnée par une ficelle).
- Blocs bicolores : si plus aucun bloc ne peut atteindre sa couleur, où qu'il aille, sauf un bicolore qui la veut en deuxième, il inverse son ordre
  tout seul (`swapSeq`). Vécu : niveaux 115 et 301, coincés avec 10 % de sable.
- Table des tirages (`SAUT`) : le bon essai de chaque niveau de 1 à 380, écrit dans la page, donc niveaux et vignettes calculés du premier coup.
  Au-delà, le téléphone cherche (en arrière-plan). Refaite à chaque changement du générateur : `SAUTS=1 ESSAIS=5 node jeux/tests/outils/sable-chill-robot.js 21,22…`
  joue les niveaux dans le vrai moteur et propose un autre tirage pour ceux qu'il ne finit pas (4 processus en parallèle, environ 25 min en tout).
- Drapeau « niveau bloqué » (`#sg`, `autreVersion`) : deux tapes et le niveau est remplacé par une autre version (même dessin, autres blocs), sans perte
  d'étoile. Les versions sont les essais 1000+, 2000+… ; le choix est gardé dans `sable-gen`, donc oublié si le générateur change. Rien n'est envoyé :
  le signalement reste dans le téléphone. Grâce à lui, plus besoin de rejouer tous les niveaux au robot à chaque réglage : quelques dizaines suffisent.
- **Niveaux changés = à refaire** (demandé le 23/12/2026) : un niveau dont le contenu change ne doit plus être marqué terminé. À chaque changement du générateur
  ou des images : comparer avant / après avec `jeux/tests/outils/sable-chill-generateur.js`, mettre les niveaux identiques dans `PAREILS` et donner une nouvelle
  valeur à `REFAIRE`. Au premier lancement, les autres perdent coche et étoiles (`oublier`) ; ce qui était ouvert le reste (`sc2-ouvert`), l'accueil affiche
  « N à refaire ». Le calendrier n'est pas touché, et un niveau difficile refait ne redonne pas de création ni d'arc-en-ciel. Le drapeau fait pareil.
  Le même outil avec l'option `sans` refait la table `SAUT` en quelques minutes ; le robot ne joue ensuite qu'un échantillon.
- Fin de niveau bloquée : si les derniers grains sont hors de portée des blocs restants (ex. un L de 3 cases de haut ne passe pas
  un couloir d'une case), le niveau se termine tout seul, sans pénalité d'étoiles, quand il reste au plus 3 % du sable de départ (au moins 24)
  grains et que rien ne bouge depuis 7 s (anneau doré dès 60 grains restants). Le générateur ne modélise pas la physique du sable, d'où ce filet.
- Dessins qui arrivent plus tard : `CANDY` (6 bonbons : sucette, bonbon, donut, sucette cœur, barbe à papa, bocal) dès le niveau 151,
  puis `SPACE` (6 dessins d'espace sur fond violet : planète à anneau, lune, étoile filante, galaxie, deux planètes, soucoupe) dès le 201.
  Un niveau à dessin sur trois est tiré de ces listes (à partir de 200, bonbons et espace alternent) ; les niveaux difficiles gardent
  les dessins classiques. Pour en ajouter : `DR(nom,[5 couleurs],(X,Y,x,y)=>indice)` dans la liste, avant `DPOOL`.
- Les blocs ont une bouille (endormis tant qu'on ne les a pas touchés, repus, ennuyés…).
- Génération des niveaux dans un Worker, avec une file (le niveau ouvert passe devant les vignettes), un cache dans le
  `localStorage` (`sable-gen`, effacé tout seul quand le générateur change) et la préparation à l'avance du niveau
  suivant, du jour et du lendemain.
- Progression en `localStorage`.

## Images par seconde (23/12/2026)
1.3.1 : dessin limité à 60 images/s, 30 avec « Économie d'énergie » (bas de l'accueil, réglage commun aux jeux, `Jeu.cadence()`). Seul `draw()` est limité :
`update()` aspire le sable à chaque image, le limiter ralentirait l'aspiration.
