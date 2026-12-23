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
  `KAW`/`genPal` : pastel kawaii en cinq familles (licorne, galaxie, turquoise et cyan, rose et pourpre, fleurs), sans couleur sombre.
  Pour changer l'ambiance, c'est `KAW` qu'on modifie.
- Arc-en-ciel : ce n'est plus un bloc du générateur (supprimé du niveau 181) mais un bonus du joueur. Chaque niveau difficile réussi (≥ 4 ★,
  une fois par niveau) donne 1 création (`sc2-cred`) et 1 arc-en-ciel (`sc2-rb`). Le bouton à côté du compteur de bonus pose un bloc joker
  d'une case sur une case libre (`placeRb`, capacité = sable de départ / nombre de blocs). Aucune étoile perdue ; rendu si on recommence le niveau
  sans l'avoir fini ; désactivé en mode infini. Les anciens niveaux avec un bloc arc-en-ciel du générateur n'existent plus (le bloc `glu` reste dans le moteur).
- Niveaux « faibles » (sans garantie de finir) : plus d'essai en dernier recours. Après 200 essais ratés, `RELAX` passe à 3 et le générateur
  ne pose plus aucun bloc spécial (`SPc` renvoie faux), ce qui rend la solvabilité bien plus facile à trouver. Vécu : le niveau 175 (interne 174)
  se rabattait sur un niveau faible avec cadenas, clé et blocs mystère. Mesure : 0 niveau faible sur 47 niveaux entre 52 et 419.
- Tuyau (`releasePipe`) : un bloc n'en sort que si la case devant la bouche est libre et s'il peut bouger. Si sa forme tient contre le bord,
  il sort à la bouche et doit pouvoir s'en dégager en glissant ; sinon (bord coupé, encoche) il prend la place libre la plus proche. Sinon il attend
  et réessaie dès que la place se libère. Vécu (niveau 222) : exiger que la forme tienne toujours à la bouche bloquait le niveau (barres verticales
  de 4 cases dans une colonne coupée) ; le tuyau retombe donc sur la place la plus proche.
- Fin de niveau bloquée : si les derniers grains sont hors de portée des blocs restants (ex. un L de 3 cases de haut ne passe pas
  un couloir d'une case), le niveau se termine tout seul, sans pénalité d'étoiles, quand il reste au plus max(24, 3 % du sable de départ)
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
1.3.0 : dessin limité à 60 images/s, 30 avec « Économie d'énergie » (bas de l'accueil, réglage commun aux jeux, `Jeu.cadence()`). Seul `draw()` est limité : `update()` aspire le sable
à chaque image, le limiter ralentirait l'aspiration.
