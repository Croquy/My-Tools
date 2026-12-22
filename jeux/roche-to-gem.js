/* Roche to Gem : moteur du jeu (physique Matter.js, machines, robots, économie), sans DOM.
   Le dessin et l'interface sont dans jeux/roche-to-gem.html. Fiche : docs/roche-to-gem.md.
   Chargé dans la page (global RTG) et dans les tests Node (require). Repère : 360 x 720, y vers le bas. */
(function (root) {
  'use strict';
  const Matter = (typeof module !== 'undefined' && module.exports) ? require('./lib/matter/matter.min.js') : root.Matter;
  const { Engine, Bodies, Body, Composite, Vertices } = Matter;

  const W = 360, H = 720;
  /* Un niveau est une donnée : sa géométrie `G` (tout ce que le moteur et le dessin lisent), la forme du puits `cavity` (pour le décor)
     et la liste de ses murs `rects(G)`. Le niveau 1 est le puits d'origine. Les niveaux suivants (tapis, toboggan, portails… voir
     docs/roche-to-gem-niveaux.md) s'ajoutent ici sans toucher au moteur. `G` est un objet partagé : on y recopie la géométrie du niveau courant. */
  const LEVELS = [{
    id: 'puits-fleuri', name: 'Le puits fleuri',
    G: {
      wallL: 16, wallR: 344, ceil: 170, shelfY: 300, ledgeX: 150, floorY: 650,
      pipeX: 250, pipeW: 48, spawnY: 178, ringY: 214,
      pistonY: 280, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 225, rodX: 322,    // course courte : la tête s'arrête à 45 % de l'étagère, les roches suivantes poussent celles de devant
      crushY: 544, rollerR: 30, sawX: [48, 118], nipX: 83,   // deux scies côte à côte ; nipX : milieu, là où elles se rejoignent
      furnaceX: 232, furnaceTop: 580, entryX: 222,
      hasPiston: true, shaftSide: -1, fdir: 1, homeX: 40, homeStep: 30,   // le broyeur est à gauche, la fonderie à droite
      btn: { ore: [160, 136], piston: [276, 308], crush: [176, 530], robot: [262, 598] }, info: [176, 384]
    },
    cavity: [[16, 170], [344, 170], [344, 300], [150, 300], [150, 580], [344, 580], [344, 650], [16, 650]],
    rects: g => [
      [-40, 100, g.wallL, 780],                                    // mur gauche
      [g.wallR, 100, 400, 780],                                    // mur droit
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil],                   // plafond, de part et d'autre du tuyau
      [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.ledgeX, g.shelfY, 400, g.furnaceTop],                     // étagère du piston et brique en dessous
      [g.furnaceX, g.furnaceTop, 400, 780],                        // fonderie
      [-40, g.floorY, 400, 780]                                    // sol
    ]
  }, {
    /* Niveau 2 : deux tapis roulants posés sur des blocs de brique, pas de piston. Les roches tombent du tuyau sur le tapis 1 (vers la gauche),
       puis sur le tapis 2 (vers la droite), puis dans le puits des scies, à droite : elles ne peuvent pas passer à côté. Les éclats tombent
       en bas à droite, les robots les portent vers la forge, en bas à gauche (le niveau 1 en miroir). */
    id: 'tapis-lucioles', name: 'Le tapis des lucioles',
    G: {
      wallL: 16, wallR: 344, ceil: 170, ledgeX: 212, floorY: 650,
      pipeX: 250, pipeW: 48, spawnY: 178, ringY: 214,
      crushY: 544, rollerR: 30, sawX: [244, 314], nipX: 279,
      furnaceX: 112, furnaceTop: 580, entryX: 122,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 110, x1: 344, y: 300, dir: -1, k: 'belt' }, { x0: 16, x1: 212, y: 430, dir: 1, k: 'belt2' }],
      btn: { ore: [160, 136], belt: [276, 318], belt2: [22, 448], crush: [140, 540], robot: [14, 598] }, info: [20, 512]
    },
    cavity: [[16, 170], [344, 170], [344, 300], [110, 300], [110, 350], [344, 350], [344, 650], [112, 650], [112, 580], [212, 580], [212, 430], [16, 430]],
    rects: g => [
      [-40, 100, g.wallL, 780],                                    // mur gauche
      [g.wallR, 100, 400, 780],                                    // mur droit
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil],                   // plafond, de part et d'autre du tuyau
      [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [110, 312, g.wallR, 350],                                    // bloc du tapis 1, accroché au mur de droite
      [g.wallL, 442, g.ledgeX, 580],                               // bloc du tapis 2, accroché au mur de gauche
      [-40, g.furnaceTop, g.furnaceX, 780],                        // forge
      [-40, g.floorY, 400, 780]                                    // sol
    ]
  }, {
    /* Niveau 3 : le piston du niveau 1 en haut (course courte, sur l'étagère sous le tuyau : il pousse les roches vers la gauche où elles
       tombent), puis le tapis du niveau 2 en bas (vers la droite) jusqu'aux scies. Même puits, mêmes scies et même forge que le niveau 2. */
    id: 'poussoir-et-tapis', name: 'Le poussoir et le tapis',
    G: {
      wallL: 16, wallR: 344, ceil: 170, shelfY: 300, shelfL: 110, ledgeX: 212, floorY: 650,
      pipeX: 250, pipeW: 48, spawnY: 178, ringY: 214,
      pistonY: 280, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 207, rodX: 322,   // étagère de 110 à 344 : la tête s'arrête à 45 % de sa longueur
      crushY: 544, rollerR: 30, sawX: [244, 314], nipX: 279,
      furnaceX: 112, furnaceTop: 580, entryX: 122,
      hasPiston: true, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 16, x1: 212, y: 430, dir: 1 }],
      btn: { ore: [160, 136], piston: [276, 308], belt: [22, 448], crush: [140, 540], robot: [14, 598] }, info: [20, 512]
    },
    cavity: [[16, 170], [344, 170], [344, 300], [110, 300], [110, 350], [344, 350], [344, 650], [112, 650], [112, 580], [212, 580], [212, 430], [16, 430]],
    rects: g => [
      [-40, 100, g.wallL, 780],                                    // mur gauche
      [g.wallR, 100, 400, 780],                                    // mur droit
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil],                   // plafond, de part et d'autre du tuyau
      [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.shelfL, g.shelfY, g.wallR, 350],                          // étagère du piston : bloc de brique accroché au mur de droite
      [g.wallL, 442, g.ledgeX, 580],                               // bloc du tapis, accroché au mur de gauche
      [-40, g.furnaceTop, g.furnaceX, 780],                        // forge
      [-40, g.floorY, 400, 780]                                    // sol
    ]
  }, {
    /* Niveau 4 : le niveau 3 en miroir, avec une pente à la place du tapis. Le piston est à gauche et pousse vers la droite ; les roches
       tombent du bord de l'étagère sur la pente, qui descend vers la gauche jusqu'aux scies. La forge est à droite. */
    id: 'pente-miroir', name: 'La pente',
    G: {
      wallL: 16, wallR: 344, ceil: 170, shelfY: 300, shelfL: 16, shelfR: 250, ledgeX: 148, floorY: 650,
      pipeX: 110, pipeW: 48, spawnY: 178, ringY: 214,
      pdir: 1, pistonY: 280, pistonH: 36, headW: 14, plateH: 74, xRet: 48, xExt: 153, rodX: 38,   // piston collé au mur gauche : même course (45 % de l'étagère), dans l'autre sens
      crushY: 544, rollerR: 30, sawX: [46, 116], nipX: 81,
      furnaceX: 248, furnaceTop: 580, entryX: 238,
      hasPiston: true, compact: true, shaftSide: -1, fdir: 1, homeX: 40, homeStep: 30,
      slopes: [{ x0: 344, y0: 412, x1: 148, y1: 455 }],
      btn: { ore: [142, 136], piston: [24, 308], crush: [156, 530], robot: [262, 598] }, info: [156, 460]
    },
    cavity: [[344, 170], [16, 170], [16, 300], [250, 300], [250, 350], [16, 350], [16, 650], [248, 650], [248, 580], [148, 580], [148, 455], [344, 412]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, g.shelfY, g.shelfR, 350],                          // étagère du piston, accrochée au mur de gauche
      [g.furnaceX, g.furnaceTop, 400, 780],                        // forge
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[148, 455], [344, 412], [344, 580], [148, 580]]]  // le bloc sous la pente
  }, {
    /* Niveau 5 : la croix. Le piston du haut pousse les roches vers la gauche ; elles tombent sur une croix qui tourne en continu, qui les
       porte vers la droite, les dépose sur une pente jusqu'aux scies (à droite). La forge est en bas à gauche. */
    id: 'croix-et-piston', name: 'La croix',
    G: {
      wallL: 16, wallR: 344, ceil: 170, shelfY: 300, shelfL: 158, ledgeX: 214, floorY: 650,
      pipeX: 250, pipeW: 48, spawnY: 178, ringY: 214,
      pistonY: 280, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 207, rodX: 322,
      crushY: 540, rollerR: 30, sawX: [244, 314], nipX: 279,
      furnaceX: 112, furnaceTop: 580, entryX: 122,
      hasPiston: true, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      slopes: [{ x0: 16, y0: 470, x1: 214, y1: 505 }],
      cross: { x: 86, y: 360, r: 68, w: .7, dir: -1 },              // dir -1 : sens antihoraire ; grande croix (2 roches entre deux bras)
      btn: { ore: [160, 136], piston: [276, 308], cross: [166, 308], crush: [152, 540], robot: [14, 598] }, info: [20, 512]
    },
    cavity: [[16, 170], [344, 170], [344, 300], [158, 300], [158, 350], [344, 350], [344, 650], [112, 650], [112, 580], [214, 580], [214, 505], [16, 470]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.shelfL, g.shelfY, g.wallR, 350],
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[16, 470], [214, 505], [214, 580], [16, 580]]]
  }, {
    /* Niveau 6 : le niveau 5 en miroir, avec un tapis à la place du piston. Le tapis du haut va vers la droite, les roches tombent sur la croix
       (qui tourne dans l'autre sens), puis sur la pente qui descend vers la gauche jusqu'aux scies. La forge est à droite. */
    id: 'croix-et-tapis', name: 'La croix et le tapis',
    G: {
      wallL: 16, wallR: 344, ceil: 170, shelfY: 300, shelfL: 16, shelfR: 202, ledgeX: 146, floorY: 650,
      pipeX: 110, pipeW: 48, spawnY: 178, ringY: 214,
      crushY: 540, rollerR: 30, sawX: [46, 116], nipX: 81,
      furnaceX: 248, furnaceTop: 580, entryX: 238,
      hasPiston: false, compact: true, shaftSide: -1, fdir: 1, homeX: 40, homeStep: 30,
      belts: [{ x0: 16, x1: 202, y: 300, dir: 1, k: 'belt' }],
      slopes: [{ x0: 344, y0: 470, x1: 146, y1: 505 }],
      cross: { x: 274, y: 360, r: 68, w: .7, dir: 1 },             // grande croix (2 roches entre deux bras)
      btn: { ore: [142, 136], belt: [24, 316], cross: [116, 316], crush: [149, 546], robot: [262, 598] }, info: [228, 514]
    },
    cavity: [[344, 170], [16, 170], [16, 300], [202, 300], [202, 350], [16, 350], [16, 650], [248, 650], [248, 580], [146, 580], [146, 505], [344, 470]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 312, g.shelfR, 350],                               // bloc du tapis, accroché au mur de gauche
      [g.furnaceX, g.furnaceTop, 400, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[146, 505], [344, 470], [344, 580], [146, 580]]]
  }, {
    /* Niveau 7 : un vrai circuit, plus haut que les autres (plafond à 150, sol à 690). Chaque machine fait un travail que les autres ne
       font pas, et les roches n'ont qu'un chemin : le piston les pousse hors de l'étagère, elles tombent dans un puits étroit dont la
       croix est la porte tournante (une roche à la fois), puis un tapis les emmène à droite, elles glissent sur une pente jusqu'aux
       scies, et les robots portent les éclats à la fonderie. Roches, scies et boutons sont un peu plus petits (rockK). */
    id: 'circuit', name: 'Le circuit',
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 250, shelfL: 158, shelfR: 344, ledgeX: 136, floorY: 690, rockK: .9,
      pipeX: 250, pipeW: 48, spawnY: 148, ringY: 184,
      pistonY: 230, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 207, rodX: 322,
      crushY: 600, rollerR: 26, sawX: [46, 106], nipX: 76,
      furnaceX: 200, furnaceTop: 640, entryX: 190,       // forge longue : le couloir du bas est vide
      hasPiston: true, compact: true, shaftSide: -1, fdir: 1, homeX: 40, homeStep: 30,
      belts: [{ x0: 16, x1: 250, y: 420, dir: 1, k: 'belt' }],
      slopes: [{ x0: 344, y0: 545, x1: 136, y1: 580 }],
      cross: { x: 86, y: 305, r: 68, w: .7, dir: -1 },               // grande croix (2 roches entre deux bras), remplit le puits (142)
      btn: { ore: [158, 108], piston: [284, 256], cross: [164, 258], belt: [24, 436], crush: [150, 600], robot: [268, 596] }, info: [226, 300]
    },
    cavity: [[16, 140], [344, 140], [344, 250], [158, 250], [158, 350], [344, 350], [344, 545], [136, 580], [136, 640], [200, 640], [200, 690], [16, 690], [16, 470], [250, 470], [250, 420], [16, 420]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.shelfL, g.shelfY, g.wallR, 350],                          // bloc A : l'étagère du piston
      [g.wallL, 432, 250, 470],                                    // bloc B : porte le tapis (dessus à y 420)
      [g.furnaceX, g.furnaceTop, 400, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[136, 580], [344, 545], [344, 640], [136, 640]]]   // bloc C : la pente vers les scies
  }, {
    /* Niveau 8 : le courant d'air. Les roches tombent dans le puits de gauche, un tapis les amène au pied du ventilateur (le courant les
       fait monter doucement), la croix, qui remplit toute la largeur de la colonne, les renvoie à droite sur un toboggan jusqu'aux scies.
       Roches, scies et boutons sont plus petits (rockK .82). */
    id: 'courant-d-air', name: "Le courant d'air",
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 244, shelfL: 172, shelfR: 344, ledgeX: 262, floorY: 690, rockK: .82, goalK: 1.6,
      pipeX: 40, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 610, rollerR: 20, sawX: [282, 322], nipX: 302,     // les scies restent dans le couloir, sans toucher les murs
      furnaceX: 260, furnaceW: 112, furnaceTop: 640, entryX: 270,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 16, x1: 94, y: 562, dir: 1, k: 'belt' }],
      // pas de toboggan (retiré le 16/12 : les roches roulaient seules, l'améliorer ne servait à rien) ; le mur en pente reste
      cross: { x: 147, y: 193, r: 51, w: .7, dir: 1 },                // plus grande, remontée et décalée à droite (16/12) : elle frôle le pilier, le plafond et le coin du toboggan
      fan: { x0: 94, x1: 172, y0: 238, y1: 562 },                      // la colonne d'air : les roches y montent doucement
      btn: { ore: [158, 108], belt: [20, 574], fan: [96, 574], cross: [100, 98], crush: [188, 590], robot: [268, 596] }, info: [26, 612]
    },
    cavity: [[16, 140], [64, 140], [64, 500], [94, 500], [94, 140], [344, 140], [344, 690], [260, 690], [260, 322], [172, 244], [172, 562], [16, 562]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [64, g.ceil, 94, 500],                                       // le mur mince entre le puits et la colonne d'air
      [94, 562, 260, 780],                                         // sol de la colonne, bloc sous le toboggan et forge
      [g.wallL, 574, 94, 780],                                     // bloc qui porte le tapis (dessus à y 562)
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[172, 244], [260, 322], [260, 562], [172, 562]]]   // bloc du toboggan
  }, {
    /* Niveau 9 : le grand Z, sans machine nouvelle. Le piston pousse les roches vers la gauche hors de l'étagère, elles tombent dans la
       colonne de gauche sur un tapis qui les emmène à droite sous l'étagère ; au bout, elles tombent dans la colonne de droite, où la croix
       (toute la largeur, sens horaire depuis le 22/12 : elle accompagne les roches) les fait passer vers les scies. Forge en bas à gauche, sous le bloc du tapis. */
    id: 'grand-z', name: 'Le grand Z',
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 244, shelfL: 120, shelfR: 344, ledgeX: 202, floorY: 690, rockK: .9,
      pipeX: 250, pipeW: 48, spawnY: 148, ringY: 184,
      pistonY: 224, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 212, rodX: 322,
      crushY: 610, rollerR: 24, sawX: [268, 316], nipX: 292,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: true, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 16, x1: 202, y: 420, dir: 1, k: 'belt' }],
      cross: { x: 274, y: 440, r: 68, w: .7, dir: 1 },              // grande croix (2 roches entre deux bras), couvre la colonne (142) ; remontée le 16/12 pour dégager les scies
      btn: { ore: [158, 108], piston: [200, 262], belt: [24, 440], cross: [126, 440], crush: [126, 590], robot: [24, 592] }, info: [24, 488]
    },
    cavity: [[16, 140], [344, 140], [344, 244], [120, 244], [120, 330], [344, 330], [344, 690], [110, 690], [110, 640], [240, 640], [240, 580], [202, 555], [202, 420], [16, 420]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.shelfL, g.shelfY, g.wallR, 330],                          // bloc A : l'étagère du piston
      [g.wallL, 432, 202, 640],                                    // bloc B : porte le tapis (dessus à y 420)
      [-40, g.furnaceTop, g.furnaceX, 780],                        // forge
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[202, 555], [240, 580], [240, 640], [202, 640]]]   // sous la croix : rebord en biais qui ramène les roches sur les scies
  }, {
    /* Niveau 10 : la trappe. Le piston pousse les roches dans la colonne de gauche ; une trappe à deux battants la ferme et s'ouvre toute
       seule par moments : les roches s'entassent dessus puis tombent ensemble sur le toboggan, qui les mène aux scies (en bas à droite).
       Améliorer la trappe : elle s'ouvre plus souvent et reste ouverte plus longtemps. */
    id: 'trappe', name: 'La trappe',
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 244, shelfL: 150, shelfR: 344, ledgeX: 240, floorY: 690, rockK: .9,
      pipeX: 250, pipeW: 48, spawnY: 148, ringY: 184,
      pistonY: 224, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 224, rodX: 322,
      crushY: 612, rollerR: 24, sawX: [268, 316], nipX: 292,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: true, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      slopes: [{ x0: 16, y0: 480, x1: 240, y1: 580 }],
      trap: { x0: 16, x1: 150, y: 372, h: 10, pulse: true },        // trappe à coups : brève ouverture toutes les 1,2 s
      btn: { ore: [158, 108], piston: [200, 262], trap: [214, 404], crush: [168, 598], robot: [24, 592] }, info: [184, 322]
    },
    cavity: [[16, 140], [344, 140], [344, 244], [150, 244], [150, 330], [120, 372], [150, 372], [150, 400], [220, 470], [344, 470], [344, 690], [110, 690], [110, 640], [240, 640], [240, 580], [16, 480], [16, 372], [40, 372], [16, 340]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.shelfL, g.shelfY, g.wallR, 400],                          // grand bloc : l'étagère du piston
      [220, 400, g.wallR, 470],
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[16, 480], [240, 580], [240, 640], [16, 640]],   // bloc du toboggan
      [[150, 400], [220, 400], [220, 470]],                          // coin du grand bloc sous la trappe coupé en biais (16/12)
      [[16, 340], [40, 372], [16, 372]], [[150, 330], [150, 372], [120, 372]]]   // coins en biseau au-dessus de la trappe : les roches ne restent plus coincées dans l'angle

  }, {
    /* Niveau 11 : la cheminée (tapis, ventilateur, trappe ; rien de nouveau). Le tapis amène les roches au pied du ventilateur ; le courant
       les monte sous un plafond en biais, elles basculent par-dessus le mur mince dans la colonne de droite, où la trappe les retient
       avant les scies. Forge en bas à gauche. */
    id: 'cheminee', name: 'La cheminée',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 270, floorY: 690, rockK: .82,
      pipeX: 60, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 590, rollerR: 18, sawX: [289, 325], nipX: 307,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 16, x1: 180, y: 300, dir: 1, k: 'belt' }],
      fan: { x0: 180, x1: 250, y0: 160, y1: 460 },
      trap: { x0: 270, x1: 344, y: 470, h: 10 },
      btn: { ore: [0, 0], belt: [24, 318], fan: [100, 440], trap: [194, 474], crush: [194, 566], robot: [0, 0] }, info: [24, 490]
    },
    cavity: [[16, 140], [166, 140], [166, 200], [180, 200], [180, 140], [250, 140], [344, 168], [344, 690], [110, 690], [110, 640], [270, 640], [270, 276], [250, 290], [250, 460], [180, 460], [180, 300], [16, 300]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 312, 180, 640],                                    // bloc du tapis (dessus à y 300)
      [180, 460, 270, 640],                                        // pied du ventilateur
      [166, 100, 180, 200],                                        // muret suspendu (raccourci le 16/12) : les roches qui montent ne retombent pas sur le tapis
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[250, 140], [344, 140], [344, 168]],             // plafond en biais au-dessus de la colonne des scies
      [[250, 290], [270, 276], [270, 460], [250, 460]]]               // mur mince, sommet en biais (abaissé de 40 px le 16/12)
  }, {
    /* Niveau 12 : le champignon rebondissant (nouveau). Le tapis (à la place du piston depuis le 16/12) emmène les roches dans le puits de gauche ; le champignon, au fond, les
       fait sauter en cloche par-dessus la marche, sous l'étagère, jusque dans la colonne de droite ; la trappe les retient, puis les scies.
       Forge en bas à gauche. */
    id: 'champignon', name: 'Le champignon',
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 240, shelfL: 140, shelfR: 344, ledgeX: 230, floorY: 690, rockK: .85,
      pipeX: 290, pipeW: 48, spawnY: 148, ringY: 184,
      crushY: 600, rollerR: 26, sawX: [260, 314], nipX: 287,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      belts: [{ x0: 140, x1: 344, y: 228, dir: -1, k: 'belt' }],     // toute l'étagère : vers la gauche, les roches tombent au bout dans le puits
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      mush: { x0: 16, x1: 140, y: 560, tx: 262, ty: 445, apex: 352, lip: [140, 430], glide: 3 },   // chapeau fixe (surface à y 560) : il renvoie les roches en cloche, sous l'étagère, vers la colonne des scies
      trap: { x0: 16, x1: 140, y: 285, h: 10 },                     // en haut du puits de gauche (déplacée le 16/12) : retient les roches, les lâche sur le champignon
      btn: { ore: [0, 0], belt: [216, 256], mush: [152, 548], trap: [150, 250], crush: [152, 586], robot: [0, 0] }, info: [12, 578]   // trappe et tapis sur l'étagère, infos sur le socle du champignon
    },
    cavity: [[16, 140], [344, 140], [344, 240], [140, 240], [140, 290], [180, 322], [344, 322], [344, 690], [110, 690], [110, 640], [230, 640], [230, 455], [140, 430], [140, 576], [16, 576]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [180, g.shelfY, g.wallR, 322],                               // étagère du tapis (son coin gauche est en biais, voir polys)
      [g.wallL, 576, 140, 640],                                    // fond du puits du champignon
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[140, 430], [230, 455], [230, 640], [140, 640]],   // la marche en biais, entre le puits et la colonne des scies (abaissée de 50 px le 16/12)
      [[140, 240], [180, 240], [180, 322], [140, 290]]]               // coin gauche de l'étagère coupé en biais : les roches qui sautent glissent dessous
  }, {
    /* Niveau 13 : le grand saut (tapis, champignon, tapis). Le tapis du plateau suspendu (à la place du piston depuis le 16/12) emmène les roches
       à droite : elles tombent dans le puits du champignon (à droite), qui les fait sauter jusque sur le tapis ; le tapis les emmène à gauche et les lâche
       dans la colonne des scies. Forge en bas à droite. */
    id: 'grand-saut', name: 'Le grand saut',
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 250, shelfL: 16, shelfR: 260, ledgeX: 100, floorY: 690, rockK: .82, goalK: .65,
      pipeX: 120, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 600, rollerR: 20, sawX: [38, 78], nipX: 58,
      furnaceX: 250, furnaceTop: 640, entryX: 240,
      hasPiston: false, compact: true, shaftSide: -1, fdir: 1, homeX: 40, homeStep: 30,
      mush: { x0: 262, x1: 344, y: 520, tx: 150, ty: 340, apex: 310, chargeK: .5, lip: [200, 420], glide: 4.5 },  // chapeau fixe : il renvoie les roches en cloche sur le tapis, sous le plateau
      belts: [{ x0: 16, x1: 250, y: 238, dir: 1, k: 'belt' },        // sur le plateau, à la place du piston (16/12) : vers la droite, jusque dans le puits
        { x0: 100, x1: 200, y: 360, dir: -1, k: 'belt2' }],
      btn: { ore: [0, 0], belt: [110, 260], mush: [250, 584], belt2: [116, 380], crush: [116, 586], robot: [0, 0] }, info: [104, 470]
    },
    cavity: [[16, 140], [344, 140], [344, 536], [262, 536], [262, 520], [200, 372], [200, 360], [100, 360], [100, 640], [250, 640], [250, 690], [16, 690], [16, 300], [220, 300], [260, 250], [16, 250]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, g.shelfY, 220, 300],                               // plateau suspendu du tapis
      [100, 372, 200, 640],                                        // bloc du tapis (dessus à y 360)
      [220, 536, 400, 640],                                        // fond du puits du champignon
      [g.furnaceX, g.furnaceTop, 400, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[220, 250], [260, 250], [220, 300]],              // bout du plateau en biais
      [[200, 372], [262, 520], [262, 640], [200, 640]]]               // flanc du puits en biais (16/12) : il s'écarte de la trajectoire du saut, les roches ne s'y cognent plus

  }, {
    /* Niveau 14 : le monte-charge (piston vertical). Les roches tombent du tuyau sur un toboggan qui les envoie à gauche, dans le puits du
       piston vertical ; il les remonte, penché vers la sortie, jusqu'à une marche en biais ; un îlot en losange les fait passer d'un côté
       ou de l'autre, un entonnoir les amène aux scies. Forge en bas à gauche, sous le puits. */
    id: 'monte-charge', name: 'Le monte-charge',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 200, floorY: 690, rockK: .82, goalK: .7,
      pipeX: 290, pipeW: 48, spawnY: 148, ringY: 184,
      crushY: 612, rollerR: 21, sawX: [251, 293], nipX: 272,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      slopes: [{ x0: 344, y0: 250, x1: 130, y1: 300 }],
      lift: { x0: 16, x1: 130, yBot: 596, yTop: 430, dir: 1 },      // surface du plateau : en bas 596, en haut 430 (au-dessus de la marche, 440)
      btn: { ore: [0, 0], lift: [132, 584], crush: [134, 500], robot: [0, 0] }, info: [234, 288]
    },
    cavity: [[16, 140], [344, 140], [344, 250], [130, 300], [130, 362], [344, 332], [344, 560], [316, 600], [316, 640], [344, 640], [344, 690], [110, 690], [110, 640],
      [228, 640], [228, 600], [200, 560], [200, 466], [130, 440], [130, 612], [16, 612]],
    holes: [[[272, 480], [250, 512], [272, 544], [294, 512]]],         // îlot en losange au milieu (sens inverse du contour)
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 612, 130, 640],                                    // fond du puits du piston vertical
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[130, 300], [344, 250], [344, 332], [130, 362]],    // bloc du toboggan, accroché au mur de droite
      [[130, 440], [200, 466], [200, 640], [130, 640]],                // marche en biais
      [[200, 560], [228, 600], [228, 640], [200, 640]],                // bord gauche de l'entonnoir
      [[344, 560], [344, 640], [316, 640], [316, 600]],                // bord droit de l'entonnoir
      [[272, 480], [294, 512], [272, 544], [250, 512]]]                // îlot

  }, {
    /* Niveau 15 : les deux chemins (rien de nouveau). Sous le tuyau, un pilier au toit pointu partage les roches : à gauche, elles descendent
       une colonne et un tapis les ramène au centre ; à droite, la croix les freine et un toboggan les ramène au centre. Les deux chemins se
       rejoignent dans un entonnoir, scies au milieu. Forge en bas à droite. */
    id: 'deux-chemins', name: 'Les deux chemins',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 130, floorY: 690, rockK: .82, goalK: .5,
      pipeX: 180, pipeW: 48, spawnY: 148, ringY: 184,
      crushY: 612, rollerR: 21, sawX: [158, 202], nipX: 180,
      furnaceX: 250, furnaceTop: 640, entryX: 240,
      hasPiston: false, compact: true, shaftSide: 1, fdir: 1, homeX: 40, homeStep: 30,
      belts: [{ x0: 16, x1: 160, y: 430, dir: 1, k: 'belt' }],
      slopes: [{ x0: 344, y0: 470, x1: 214, y1: 530 }],
      cross: { x: 274, y: 335, r: 68, w: .7, dir: 1 },               // grande croix, sens horaire (17/12), entre le pilier et le mur
      btn: { ore: [0, 0], cross: [118, 322], belt: [24, 452], crush: [24, 562], robot: [0, 0] }, info: [24, 492]
    },
    cavity: [[16, 140], [344, 140], [344, 470], [214, 530], [224, 600], [224, 640], [250, 640], [250, 690], [16, 690], [16, 640], [136, 640], [136, 600], [160, 500], [160, 430], [16, 430]],
    holes: [[[180, 232], [110, 300], [110, 370], [202, 370], [202, 254]]],   // le pilier au toit pointu (sens inverse du contour)
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 442, 160, 500],                                    // bloc du tapis (dessus à y 430)
      [g.wallL, 600, 136, 640],
      [224, 600, 400, 640],                                        // sous le toboggan
      [g.furnaceX, g.furnaceTop, 400, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[180, 232], [202, 254], [202, 370], [110, 370], [110, 300]],   // pilier (rogné à droite pour la grande croix)
      [[16, 500], [160, 500], [136, 600], [16, 600]],                  // bord gauche de l'entonnoir
      [[344, 470], [214, 530], [224, 600], [344, 600]]]                // bloc du toboggan, bord droit de l'entonnoir
  }, {
    /* Niveau 16 : le serpentin (rien de nouveau). Tapis vers la droite, toboggan vers la gauche, tapis 2 vers la droite, second toboggan
       vers les scies au centre. Sous les scies, une trappe garde les morceaux et les lâche par paquets aux robots. Forge en bas à gauche.
       Les deux toboggans partagent le bouton Toboggan. */
    id: 'serpentin', name: 'Le serpentin',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 230, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 60, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 530, rollerR: 20, sawX: [170, 210], nipX: 190,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: -1, fdir: -1, homeX: 330, homeStep: -30,   // shaftSide -1 : zone des scies = x < 230 (pas le toboggan)
      belts: [{ x0: 16, x1: 250, y: 230, dir: 1, k: 'belt' }, { x0: 16, x1: 200, y: 420, dir: 1, k: 'belt2' }],   // tapis 2 raccourci (17/12) : les grosses roches coinçaient entre son bout et le toboggan
      slopes: [{ x0: 344, y0: 290, x1: 100, y1: 335 }, { x0: 344, y0: 458, x1: 230, y1: 496 }],
      trap: { x0: 150, x1: 230, y: 618, h: 10 },
      btn: { ore: [0, 0], belt: [18, 266], belt2: [24, 458], trap: [24, 600], crush: [250, 520], robot: [0, 0] }, info: [24, 512]
    },
    cavity: [[16, 140], [344, 140], [344, 290], [100, 335], [140, 358], [344, 320], [344, 458], [230, 496], [230, 640], [344, 640], [344, 690],
      [110, 690], [110, 640], [150, 640], [150, 452], [200, 452], [200, 432], [16, 432], [16, 290], [86, 290], [86, 262], [220, 262], [250, 242], [16, 242]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 262, 86, 290],                                     // petit bloc contre le mur sous le tapis 1 : son bouton (18/12)
      [g.wallL, 432, 200, 452],                                    // étagère du tapis 2
      [g.wallL, 452, 150, 640],                                    // bloc de gauche, bord gauche du puits des scies
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[344, 290], [100, 335], [140, 358], [344, 320]],   // premier toboggan, accroché au mur de droite ; coin du bas coupé (17/12)
      [[16, 242], [250, 242], [220, 262], [16, 262]],                // étagère du tapis 1 (dessus à y 230), coin du bas coupé (17/12)
      [[344, 458], [230, 496], [230, 640], [344, 640]]]                // second toboggan, bord droit du puits
  }, {
    /* Niveau 17 : le souffle (variantes, pas de nouvelle machine). Le piston pousse les roches au bord de son étagère ; elles tombent
       dans un couloir où un ventilateur couché les souffle vers la droite. Une porte (trappe verticale) coupe le couloir par moments.
       Au bout, un toboggan les ramène aux scies. Forge en bas à gauche. */
    id: 'souffle', name: 'Le souffle',
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 244, shelfL: 110, shelfR: 344, ledgeX: 214, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 250, pipeW: 48, spawnY: 148, ringY: 184,
      pistonY: 224, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 207, rodX: 322,
      crushY: 600, rollerR: 22, sawX: [148, 192], nipX: 170,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: true, compact: true, shaftSide: -1, fdir: -1, homeX: 330, homeStep: -30,
      fan: { x0: 16, x1: 290, y0: 330, y1: 400, side: 1 },
      trap: { vertical: true, x: 200, w: 12, y0: 320, y1: 400 },
      slopes: [{ x0: 344, y0: 466, x1: 210, y1: 536 }],
      btn: { ore: [0, 0], piston: [196, 262], fan: [24, 412], trap: [176, 412], crush: [24, 560], robot: [0, 0] }, info: [24, 462]
    },
    cavity: [[16, 140], [344, 140], [344, 244], [110, 244], [110, 320], [344, 320], [344, 466], [210, 536], [220, 640], [344, 640], [344, 690],
      [110, 690], [110, 640], [120, 640], [150, 520], [150, 450], [223, 450], [290, 415], [290, 400], [16, 400]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.shelfL, g.shelfY, 400, 320],                              // étagère du piston (le plafond du couloir)
      [g.wallL, 450, 150, 520],
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[16, 520], [150, 520], [120, 640], [16, 640]],      // bord gauche de l'entonnoir
      [[344, 466], [210, 536], [220, 640], [344, 640]],                // toboggan, bord droit de l'entonnoir
      [[16, 400], [290, 400], [290, 415], [223, 450], [16, 450]]]      // sol du couloir, coin du bas coupé parallèle au toboggan (17/12)
  }, {
    /* Niveau 18 : le portail (nouveau ; refait le 17/12). Un toboggan doux emmène les roches vers la gauche ; à son bout, le portail. Ouvert,
       il les envoie juste au-dessus des scies ; fermé, la roche tombe sur le tapis lent de l'étage du dessous, qui la porte vers la droite
       jusqu'au puits des scies. Passer par le portail fait vraiment gagner du temps. Forge à gauche. */
    id: 'portail', name: 'Le portail',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 250, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 300, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 612, rollerR: 22, sawX: [275, 319], nipX: 297,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      slopes: [{ x0: 344, y0: 240, x1: 90, y1: 278 }],
      portal: { ax: 80, ay: 292, bx: 297, by: 350, r: 18 },
      belts: [{ x0: 16, x1: 250, y: 410, dir: 1, k: 'belt' }],
      btn: { ore: [0, 0], portal: [110, 428], belt: [30, 428], crush: [168, 576], robot: [0, 0] }, info: [24, 474]
    },
    cavity: [[16, 140], [344, 140], [344, 240], [90, 278], [90, 296], [344, 256], [344, 690], [110, 690], [110, 640], [16, 640], [16, 600],
      [250, 600], [250, 422], [16, 422]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 422, 250, 600],                                    // bloc du tapis lent (dessus à y 410), bord gauche du puits des scies
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[344, 240], [90, 278], [90, 296], [344, 256]]]     // étagère du toboggan, peu inclinée
  }, {
    /* Niveau 19 : le portail et le ventilateur (rien de nouveau). Un ventilateur couché souffle les roches de l'étagère vers la droite, dans
       le portail A. Ouvert, A les envoie en B, au-dessus des scies (en bas à gauche) ; fermé, elles tombent au bout de l'étagère sur un
       tapis qui les ramène aux scies. Forge à droite. */
    id: 'portail-souffle', name: 'Le portail soufflé',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 100, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 100, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 596, rollerR: 20, sawX: [38, 78], nipX: 58,
      furnaceX: 250, furnaceTop: 640, entryX: 240,
      hasPiston: false, compact: true, shaftSide: -1, fdir: 1, homeX: 40, homeStep: 30,
      fan: { x0: 16, x1: 250, y0: 240, y1: 298, side: 1 },
      portal: { ax: 205, ay: 278, bx: 58, by: 390, r: 18 },
      belts: [{ x0: 100, x1: 344, y: 430, dir: -1, k: 'belt' }],
      btn: { ore: [0, 0], fan: [24, 306], portal: [180, 306], belt: [180, 470], crush: [110, 570], robot: [0, 0] }, info: [190, 516]
    },
    cavity: [[16, 140], [344, 140], [344, 442], [100, 442], [100, 600], [344, 600], [344, 640], [250, 640], [250, 690], [16, 690], [16, 340],
      [250, 340], [250, 300], [16, 300]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 300, 250, 340],                                    // étagère soufflée
      [100, 442, 400, 600],                                        // bloc du tapis (dessus à y 430)
      [g.furnaceX, g.furnaceTop, 400, 780],                        // forge
      [-40, g.floorY, 400, 780]
    ]
  }, {
    /* Niveau 20 : l'aiguillage (nouveau, automatique). Sous le tuyau, un clapet sur la pointe d'un pilier bascule à chaque roche :
       une roche part à gauche (croix), la suivante à droite (tapis). Deux toboggans ramènent tout aux scies au centre. Forge à gauche. */
    id: 'aiguillage', name: 'L\'aiguillage',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 0, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 180, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 585, rollerR: 20, sawX: [160, 200], nipX: 180,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      switch: { x: 180, y: 250, len: 44 },                          // clapet : pivot sur la pointe du pilier
      cross: { x: 80, y: 330, r: 58, w: .7, dir: -1 },     // +2 px (18/12) : des roches passaient entre le bout des bras et le mur
      slopes: [{ x0: 16, y0: 440, x1: 146, y1: 500 }, { x0: 210, y0: 330, x1: 276, y1: 348 }],   // à droite (17/12) : toboggan court en haut, tapis à plat en bas
      belts: [{ x0: 214, x1: 344, y: 470, dir: -1, k: 'belt' }],
      btn: { ore: [0, 0], cross: [151, 292], belt: [222, 490], crush: [282, 490], robot: [0, 0] }, info: [230, 548]
    },
    cavity: [[16, 140], [344, 140], [344, 482], [214, 482], [214, 610], [344, 610], [344, 690], [110, 690], [110, 640], [16, 640], [16, 610],
      [146, 610], [146, 500], [16, 440]],
    holes: [[[150, 280], [150, 400], [190, 400], [210, 380], [210, 362], [276, 362], [276, 348], [210, 330], [210, 280], [180, 250]]],   // pilier (raccourci, coin coupé) + toboggan court
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [-40, g.furnaceTop, g.furnaceX, 780],                        // forge
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[180, 250], [210, 280], [210, 380], [190, 400], [150, 400], [150, 280]],   // pilier au toit pointu, raccourci et coin coupé (17/12) : les roches du tapis ne s'y coincent plus
      [[16, 440], [146, 500], [146, 610], [16, 610]],                  // toboggan gauche
      [[210, 330], [276, 348], [276, 362], [210, 362]],                // toboggan court, sous le clapet
      [[344, 482], [214, 482], [214, 610], [344, 610]]]                // bloc du tapis à plat (dessus à y 470)
  }, {
    /* Niveau 21 : le fer à cheval (rien de nouveau). Le tuyau lâche les roches sur un mini-tapis, hors du courant, qui les fait tomber dans la colonne
       de gauche, où le ventilateur les remonte
       jusqu'à la croix (sens horaire), sous la voûte arrondie ; elle les fait passer par-dessus le pilier central, dans la colonne de droite
       qui mène aux scies. Forge en bas à gauche, sous le pilier. */
    id: 'fer-a-cheval', name: 'Le fer à cheval',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 260, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 42, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 590, rollerR: 20, sawX: [282, 322], nipX: 302,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 16, x1: 72, y: 530, dir: 1, k: 'belt' }],          // mini-tapis tout en bas (18/12) : la roche descend toute la colonne avant que le courant la reprenne
      fan: { x0: 72, x1: 130, y0: 150, y1: 570 },
      cross: { x: 170, y: 215, r: 58, w: .7, dir: 1 },
      btn: { ore: [0, 0], belt: [10, 576], fan: [78, 576], cross: [150, 104], crush: [190, 566], robot: [0, 0] }, info: [140, 360]
    },
    cavity: [[16, 140], [274, 140], [292, 142], [309, 149], [323, 161], [335, 175], [342, 192], [344, 210], [344, 690], [110, 690], [110, 610],
      [260, 610], [260, 340], [130, 300], [130, 570], [70, 570], [70, 542], [16, 542]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 570, 130, 610], [g.wallL, 610, 110, 640],          // remonté de 30 px le 18/12 : plus de place pour la forge
                                    // fond de la colonne du ventilateur
      [g.wallL, 542, 70, 570],                                     // bloc sous le mini-tapis
      [-40, g.furnaceTop, g.furnaceX, 780],                        // forge
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[130, 300], [260, 340], [260, 610], [130, 610]],   // pilier central, toit penché vers les scies
      ...[[274, 140], [292, 142], [309, 149], [323, 161], [335, 175], [342, 192], [344, 210]].map((q, i, a) => i ? [[344, 140], a[i - 1], q] : null).filter(Boolean)]
  }, {
    /* Niveau 22 : le grand S (rien de nouveau, sauf les petits champignons sauteurs). Le tapis du haut porte les roches à droite ; elles
       tombent sur le tapis de l'étagère du milieu, qui les ramène à gauche ; elles tombent dans le couloir du bas, où le ventilateur couché
       les souffle vers les scies, en bas à droite, par-dessus les petits champignons. Forge à gauche. */
    id: 'grand-s', name: 'Le grand S',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 225, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 80, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 600, rollerR: 21, sawX: [264, 310], nipX: 287,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 16, x1: 240, y: 272, dir: 1, k: 'belt' }, { x0: 130, x1: 344, y: 430, dir: -1, k: 'belt2' }],   // la croix du coin faisait bouchon (17/12) : un tapis la remplace
      fan: { x0: 16, x1: 220, y0: 510, y1: 580, side: 1 },
      bumpers: [{ x: 70, y: 589, r: 9, push: .5, v: 4.5 }, { x: 120, y: 595, r: 9, push: .5, v: 4.5 }, { x: 170, y: 600, r: 9, push: .5, v: 4.5 }, { x: 215, y: 605, r: 9, push: .5, v: 4.5 }],
      btn: { ore: [0, 0], belt: [30, 288], belt2: [140, 452], fan: [24, 604], crush: [150, 612], robot: [0, 0] }, info: [226, 446]   // infos sur l'étagère, plus sur le broyeur
    },
    cavity: [[16, 140], [344, 140], [344, 442], [130, 442], [110, 470], [130, 506], [344, 506], [344, 560], [332, 600], [332, 640], [344, 640],
      [344, 690], [110, 690], [110, 640], [246, 640], [246, 606], [16, 580], [16, 450], [50, 450], [16, 330], [16, 318], [240, 318], [260, 300],
      [240, 282], [16, 282]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[16, 282], [240, 282], [260, 300], [240, 318], [16, 318]],   // bande du tapis, bout arrondi
      [[16, 330], [50, 450], [16, 450]],                                          // mur gauche en biais
      [[344, 442], [130, 442], [110, 470], [130, 506], [344, 506]],   // coin en biais : une roche ne se cale plus contre le mur               // bande de la croix, penchée vers la gauche : rien ne reste dessus
      [[16, 580], [246, 606], [246, 640], [16, 640]],                             // sol en pente jusqu'à la scie
      [[344, 560], [332, 600], [332, 640], [344, 640]]]
  }, {
    /* Niveau 23 : les dents (rien de nouveau). Le piston pousse les roches hors de l'étagère sur le tapis de la 1re dent ; elles tombent sur
       la 2e dent, un toboggan, puis sur une trappe ; ouverte, elle les lâche sur la 3e dent qui mène aux scies.
       Ouvert, le portail (A au bout de l'étagère) les envoie en B, sous le toboggan, au-dessus des scies. Forge à gauche. */
    id: 'les-dents', name: 'Les dents',
    G: {
      wallL: 16, wallR: 344, ceil: 140, shelfY: 262, shelfL: 120, shelfR: 344, ledgeX: 215, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 290, pipeW: 46, spawnY: 148, ringY: 184,
      pistonY: 242, pistonH: 36, headW: 14, plateH: 74, xRet: 312, xExt: 200, rodX: 322,
      crushY: 626, rollerR: 20, sawX: [262, 306], nipX: 284,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: true, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      belts: [{ x0: 16, x1: 220, y: 342, dir: 1, k: 'belt' }],
      slopes: [{ x0: 344, y0: 430, x1: 190, y1: 462 }, { x0: 18, y0: 568, x1: 240, y1: 626 }],   // 2e toboggan sur la 3e dent (18/12 : les roches s'y arrêtaient)
      trap: { x0: 16, x1: 190, y: 494, h: 10 },                      // sous le bout du toboggan, du mur gauche à la 2e dent (la croix y faisait bouchon)
      portal: { ax: 106, ay: 282, bx: 290, by: 535, r: 18 },          // A au bout de l'étagère du piston, B sous le toboggan, au-dessus des scies          // A sous le bout de l'étagère, B à gauche au-dessus de la 3e dent
      btn: { ore: [0, 0], piston: [276, 268], belt: [30, 358], portal: [138, 268], trap: [230, 455], crush: [100, 616], robot: [0, 0] }, info: [24, 152]   // placés selon le croquis du 18/12
    },
    cavity: [[16, 140], [344, 140], [344, 262], [120, 262], [140, 300], [344, 300], [344, 430], [190, 462], [170, 478], [190, 492], [344, 492], [344, 600], [328, 626], [328, 640], [344, 640], [344, 690], [110, 690], [110, 640],
      [242, 640], [242, 628], [16, 570], [16, 388], [220, 388], [240, 370], [220, 352], [16, 352]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[120, 262], [344, 262], [344, 300], [140, 300]],   // étagère du piston
      [[16, 352], [220, 352], [240, 370], [220, 388], [16, 388]],               // 1re dent (tapis)
      [[344, 430], [190, 462], [170, 478], [190, 492], [344, 492]],             // 2e dent (toboggan)
      [[16, 570], [242, 628], [242, 640], [16, 640]],                            // 3e dent, plus pentue (18/12), jusqu'à la scie ; bouton Broyeur sous son bout gauche
      [[344, 600], [328, 626], [328, 640], [344, 640]]]   // plus de picots (17/12) : ils bloquaient tout
    }, {
    /* Niveau 24 : le manège d'air (plusieurs ventilateurs). Trois courants font tourner les roches autour d'un îlot : vers la droite en haut
       (dès la sortie du tuyau), on retombe à droite, vers la gauche en bas, on remonte à gauche. Dans le couloir du bas, une porte : fermée,
       les roches butent dessus et tombent dans le trou des scies ; ouverte, elles survolent le trou et refont un tour. Le courant du bas se
       coupe par moments : les roches qui passaient au-dessus du trou y tombent. Forge à gauche. */
    id: 'manege-d-air', name: 'Le manège d\'air',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 130, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 50, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 600, rollerR: 18, sawX: [158, 192], nipX: 175,     // scies baissées (18/12) : plus de place pour les roches au-dessus
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      fans: [{ x0: 16, x1: 344, y0: 150, y1: 232, side: 1 },               // en haut, vers la droite : il prend les roches à la sortie du tuyau
        { x0: 84, x1: 344, y0: 360, y1: 444, side: -1, pulse: [4, 1.5] },  // en bas, vers la gauche, coupé par moments
        { x0: 16, x1: 84, y0: 214, y1: 444 }],                             // à gauche, vers le haut ; s'arrête juste sous la sortie du tuyau (18/12 : il renvoyait les roches dedans ; remonté d'une demi-brique)
      trap: { vertical: true, x: 140, w: 10, y0: 356, y1: 444, swap: true,   // porte juste avant le trou ; swap (18/12) : ouverte longtemps, le trou s'ouvre peu
        twin: { x0: 145, x1: 225, y: 444, h: 10 } },                    // trappe sur le trou, inverse de la porte (18/12 : tout tombait dans le trou)
      btn: { ore: [0, 0], fan: [24, 456], trap: [110, 286], crush: [222, 592], robot: [0, 0] }, info: [226, 466]
    },
    cavity: [[16, 140], [304, 140], [314, 141], [324, 145], [332, 152], [339, 160], [343, 170], [344, 180], [344, 434], [225, 444], [210, 500], [210, 640], [344, 640], [344, 690], [110, 690], [110, 640], [140, 640],
      [140, 520], [145, 444], [16, 444]],
    holes: [[[96, 236], [264, 236], [276, 248], [276, 344], [264, 356], [96, 356], [84, 344], [84, 248]]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[96, 236], [264, 236], [276, 248], [276, 344], [264, 356], [96, 356], [84, 344], [84, 248]],   // îlot central
      [[16, 444], [145, 444], [140, 520], [16, 520]], [[344, 434], [225, 444], [210, 500], [210, 520], [344, 520]],   // sol au-dessus des scies ; à droite, en pente douce vers le trou (18/12 : ventilateur coupé, les roches s'arrêtaient), trou élargi (225 au lieu de 200 : ça bouchait)
      ...[[304, 140], [314, 141], [324, 145], [332, 152], [339, 160], [343, 170], [344, 180]].map((q, i, a) => i ? [[344, 140], a[i - 1], q] : null).filter(Boolean),   // plafond arrondi en haut à droite (les roches se coinçaient dans l'angle)
      [[16, 520], [140, 520], [140, 640], [16, 640]], [[210, 520], [344, 520], [344, 640], [210, 640]]]   // (en morceaux convexes : un polygone creux ne passe pas)
  }, {
    /* Niveau 25 : le ping-pong (tapis, trappe, champignon sauteur). Le tapis du haut porte les roches à droite ; elles tombent sur deux tapis
       face à face, la trappe entre les deux. Trappe fermée, une roche passe sur l'autre tapis, qui la renvoie ; ouverte, elle tombe sur les
       scies. Forge à gauche. */
    id: 'ping-pong', name: 'Le ping-pong',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 140, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 90, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 612, rollerR: 22, sawX: [159, 205], nipX: 182,     // trou élargi (18/12) : scies plus grosses
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      switch: { x: 90, y: 232, len: 44 },                           // 18/12 : une roche sur le tapis du haut, la suivante droit sur le tapis du bas à gauche
      belts: [{ x0: 74, x1: 250, y: 290, dir: 1, k: 'belt' }, { x0: 16, x1: 136, y: 442, dir: 1, k: 'belt2' }, { x0: 228, x1: 344, y: 442, dir: -1, k: 'belt2' }],
      trap: { x0: 136, x1: 228, y: 452, h: 10 },                    // élargie (18/12) : les roches s'y coinçaient
      btn: { ore: [0, 0], belt: [110, 306], belt2: [18, 500], trap: [74, 462], crush: [232, 596], robot: [0, 0] }, info: [24, 560]
    },
    cavity: [[16, 140], [344, 140], [344, 452], [228, 452], [228, 640], [344, 640], [344, 690], [110, 690], [110, 640], [136, 640], [136, 452],
      [16, 452]],
    holes: [[[90, 244], [74, 262], [74, 326], [250, 326], [266, 313], [250, 300], [106, 300], [106, 262]]],   // pilier de l'aiguillage et étage du tapis du haut
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 454, 136, 640], [228, 454, g.wallR, 640],                // blocs des deux tapis (dessus à y 442) et puits des scies
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[74, 300], [250, 300], [266, 313], [250, 326], [74, 326]],   // étage du tapis du haut (il ne touche plus le mur : passage à gauche)
      [[90, 244], [106, 262], [106, 300], [74, 300], [74, 262]]]       // pilier de l'aiguillage
  }, {
    /* Niveau 26 : l'escalier (rien de nouveau). Quatre marches-tapis descendent en zigzag, chacune dans le sens inverse de la précédente ;
       là où la roche atterrit sur les trois marches du bas, un petit champignon la fait sauter. Pas d'étagère sous les
       marches, juste les tapis. Les marches 1 et 3 partagent le bouton Tapis, 2 et 4 le bouton Tapis 2. Scies en bas à gauche, forge à droite. */
    id: 'escalier', name: 'L\'escalier',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 176, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 40, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 612, rollerR: 20, sawX: [110, 150], nipX: 130,     // scies au plus bas (18/12) : la place va au-dessus
      furnaceX: 250, furnaceTop: 640, entryX: 240,
      hasPiston: false, compact: true, shaftSide: -1, fdir: 1, homeX: 40, homeStep: 30,
      belts: [{ x0: 16, x1: 200, y: 250, dir: 1, k: 'belt' }, { x0: 140, x1: 344, y: 330, dir: -1, k: 'belt2' }, { x0: 16, x1: 220, y: 410, dir: 1, k: 'belt3' }, { x0: 130, x1: 344, y: 490, dir: -1, k: 'belt4' }],
      btn: { ore: [0, 0], belt: [18, 266], belt2: [278, 346], belt3: [18, 426], belt4: [278, 506], crush: [250, 584], robot: [0, 0] }, info: [228, 150]   // un bouton par marche (18/12), sur un petit bloc côté mur ; plus de champignons (ils n'apportaient rien)
    },
    cavity: [[16, 140], [344, 140], [344, 342], [274, 342], [274, 370], [344, 370], [344, 502], [274, 502], [274, 545], [172, 566], [172, 640], [250, 640], [250, 690], [16, 690], [16, 640], [88, 640], [88, 566], [16, 520], [16, 450], [86, 450], [86, 422], [16, 422], [16, 290], [86, 290], [86, 262], [16, 262]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [16, 262, 86, 290], [274, 342, 344, 370], [16, 422, 86, 450], [274, 502, 344, 530],   // petits blocs sous les marches, côté mur : les boutons
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.furnaceX, g.furnaceTop, 400, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[16, 520], [88, 566], [88, 640], [16, 640]], [[344, 530], [172, 566], [172, 640], [344, 640]]]   // fond en pente vers les scies
  }, {
    /* Niveau 27 : le flipper (rien de nouveau ; remplace le pachinko le 18/12 : avec des roches aussi grosses, les picots écartés les
       laissaient tomber tout droit, et rapprochés ils les coinçaient). Sous le tuyau, un petit toit pointu envoie la roche à gauche ou
       à droite ; six sauteurs forts, en quinconce, la font rebondir d'un côté à l'autre ; deux tapis la ramènent sur une trappe au-dessus
       des scies. Forge à gauche. */
    id: 'flipper', name: 'Le flipper',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 140, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 180, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 612, rollerR: 20, sawX: [160, 200], nipX: 180,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      bumpers: [{ x: 60, y: 330, r: 11, push: .6, v: 9 }, { x: 300, y: 330, r: 11, push: -.6, v: 9 },
        { x: 130, y: 400, r: 11, push: .6, v: 9 }, { x: 230, y: 400, r: 11, push: -.6, v: 9 },
        { x: 60, y: 470, r: 11, push: .6, v: 9 }, { x: 300, y: 470, r: 11, push: -.6, v: 9 }],
      belts: [{ x0: 16, x1: 140, y: 540, dir: 1, k: 'belt' }, { x0: 220, x1: 344, y: 540, dir: -1, k: 'belt2' }],
      trap: { x0: 140, x1: 220, y: 552, h: 10 },
      btn: { ore: [0, 0], belt: [20, 566], trap: [20, 604], belt2: [276, 566], crush: [276, 604], robot: [0, 0] }, info: [230, 160]
    },
    cavity: [[16, 140], [344, 140], [344, 552], [220, 552], [220, 640], [344, 640], [344, 690], [110, 690], [110, 640], [140, 640], [140, 552],
      [16, 552]],
    holes: [[[180, 250], [146, 280], [214, 280]]],                     // petit toit pointu sous le tuyau
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 552, 140, 640], [220, 552, g.wallR, 640],            // blocs des tapis (dessus à y 552) et puits des scies
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[180, 250], [214, 280], [146, 280]]]
  }, {
    /* Niveau 28 : l'escalier qui monte (rien de nouveau). Sous le tuyau, l'aiguillage partage : à droite, un tapis (qui s'arrête avant le
       mur) lâche les roches sur une trappe au-dessus des scies ; à gauche, un toboggan les jette au fond, au pied de trois marches qui
       montent vers les scies : un petit champignon sur chaque marche fait sauter la roche sur la suivante. Forge en bas à droite. */
    id: 'escalier-monte', name: 'L\'escalier qui monte',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 196, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 180, pipeW: 46, spawnY: 148, ringY: 184,
      crushY: 600, rollerR: 20, sawX: [216, 256], nipX: 236,
      furnaceX: 110, furnaceTop: 640, entryX: 120,
      hasPiston: false, compact: true, shaftSide: 1, fdir: -1, homeX: 330, homeStep: -30,
      switch: { x: 180, y: 250, len: 44 },
      slopes: [{ x0: 164, y0: 330, x1: 62, y1: 372 }],                // s'arrête à 46 px du mur : la roche tombe le long du mur
      belts: [{ x0: 196, x1: 300, y: 380, dir: 1, k: 'belt' }],     // s'arrête à 44 px du mur : la roche tombe sans se coincer
      trap: { x0: 196, x1: 276, y: 520, h: 10 },
      bumpers: [{ x: 40, y: 612, r: 9, push: .6, v: 10 }, { x: 95, y: 572, r: 9, push: .6, v: 10 }, { x: 150, y: 532, r: 9, push: .6, v: 10 }],   // forts (18/12) : ils font voler les roches
      btn: { ore: [0, 0], belt: [206, 396], trap: [282, 538], crush: [282, 600], robot: [0, 0] }, info: [24, 160]
    },
    cavity: [[16, 140], [344, 140], [344, 470], [290, 500], [276, 520], [276, 640], [344, 640], [344, 690], [110, 690], [110, 640], [196, 640], [196, 540],
      [120, 540], [120, 580], [70, 580], [70, 620], [16, 620]],
    holes: [[[180, 250], [164, 272], [164, 330], [196, 330], [196, 272]], [[164, 330], [62, 372], [62, 390], [164, 348]],
      [[196, 392], [196, 420], [300, 420], [300, 392]]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [196, 392, 300, 420],                                        // bloc du tapis (dessus à y 392)
      [g.wallL, 620, 70, 640], [70, 580, 120, 640], [120, 540, 196, 640],   // les trois marches
      [-40, g.furnaceTop, g.furnaceX, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[180, 250], [196, 272], [196, 330], [164, 330], [164, 272]],   // pilier de l'aiguillage
      [[164, 330], [164, 348], [62, 390], [62, 372]],                  // toboggan vers le fond gauche
      [[276, 520], [290, 500], [344, 470], [344, 640], [276, 640]]]    // mur de droite, en biais vers la trappe
  }, {
    /* Niveau 29 : l'ascenseur (rien de nouveau). Le tuyau, à droite, lâche sur un toboggan qui mène au puits du monte-charge (à gauche) ;
       (depuis le 18/12, un tapis remplace le toboggan du haut) ; il remonte les roches sur une étagère en pente qui passe au-dessus des scies et les verse dans le puits du champignon (en bas à
       droite) ; le champignon les renvoie par-dessus le muret, dans les scies. Forge en bas à gauche. */
    id: 'ascenseur', name: 'L\'ascenseur',
    G: {
      wallL: 16, wallR: 344, ceil: 140, ledgeX: 150, floorY: 690, rockK: .82, goalK: .15,
      pipeX: 290, pipeW: 48, spawnY: 148, ringY: 184,
      crushY: 604, rollerR: 20, sawX: [173, 213], nipX: 193,
      furnaceX: 250, furnaceTop: 640, entryX: 240,
      hasPiston: false, compact: true, shaftSide: 1, fdir: 1, homeX: 40, homeStep: 30,
      belts: [{ x0: 130, x1: 344, y: 230, dir: -1, k: 'belt' }],     // remonté (18/12) : le plateau du monte-charge, en haut, coinçait les roches dessous
      lift: { x0: 16, x1: 130, yBot: 596, yTop: 368, dir: 1 },      // en haut, le plateau dépasse le départ de l'étagère (380)
      mush: { x0: 250, x1: 344, y: 560, tx: 193, ty: 560, apex: 470 },   // saut bas : il passe sous l'étagère (442) et au-dessus du muret (abaissé à 540 le 18/12)
      btn: { ore: [0, 0], belt: [270, 244], lift: [18, 614], crush: [82, 614], mush: [262, 584], robot: [0, 0] }, info: [226, 296]
    },
    cavity: [[16, 140], [344, 140], [344, 240], [130, 240], [130, 270], [344, 270], [344, 572], [250, 572], [250, 540], [236, 540], [236, 640], [250, 640],
      [250, 690], [16, 690], [16, 640], [150, 640], [150, 404], [250, 442], [250, 430], [130, 380], [130, 612], [16, 612]],
    rects: g => [
      [-40, 100, g.wallL, 780], [g.wallR, 100, 400, 780],
      [-40, 100, g.pipeX - g.pipeW / 2, g.ceil], [g.pipeX + g.pipeW / 2, 100, 400, g.ceil],
      [g.wallL, 612, 150, 640],                                    // fond du puits du monte-charge
      [130, 397, 150, 640],                                        // paroi entre le monte-charge et les scies
      [236, 540, 250, 640],                                        // muret entre les scies et le champignon
      [250, 572, g.wallR, 640],                                    // fond du puits du champignon
      [g.furnaceX, g.furnaceTop, 400, 780],
      [-40, g.floorY, 400, 780]
    ],
    polys: () => [[[130, 240], [344, 240], [344, 270], [130, 270]],    // bloc du tapis du haut (dessus à y 240)
      [[130, 380], [250, 430], [250, 442], [130, 397]]]                // étagère en pente au-dessus des scies
}];
  const levelOf = stage => LEVELS[(stage - 1) % LEVELS.length];
  const G = Object.assign({}, LEVELS[0].G);
  const inShaft = x => G.shaftSide < 0 ? x < G.ledgeX : x > G.ledgeX;   // le puits des scies est à gauche (niveau 1) ou à droite (niveau 2)
  const SAPH_P = 1 / 150, SAPH_SURE = 5;             // roche-saphir (+1 saphir une fois broyée) : 5 sûres, réparties sur l'objectif (1/6, 2/6… 5/6), plus une roche sur 150 au hasard
  const SHINY_P = .08, SHINY_MULT = 3;                 // roche brillante : rare, vaut 3 fois plus (mêmes PV : elle rapporte plus pour le même effort)
  const VISIT_FIRST = 25, VISIT_GAP = [45, 60], VISIT_LIFE = 9, RING_LIFE = 15, TURBO_LIFE = 15, COIN_GEMS = 12;   // visiteurs et bonus
  /* Slime gourmand : bonus rare (toutes les 1 min 30 à 2 min). Il attend au fond ; touché, il avale jusqu'à SLIME_EAT morceaux au sol en
     allant vers la forge, grossit, plonge dedans et les vend d'un coup. Le slime irisé (rare) les vend deux fois plus cher. */
  const SLIME_FIRST = [60, 90], SLIME_GAP = [90, 120], SLIME_WAIT = 12, SLIME_EAT = 15, SLIME_SPEED = 40, SLIME_IRIS_P = .15, SLIME_IRIS_MULT = 2;
  const PAUSE = .5;                                   // pause des robots au ramassage et au dépôt
  const SHARD_R = 2.8, SHARD_MAX = 60;
  const ROCK_CAP = 60;                                 // garde-fou de performance seulement : les roches ont le droit de s'entasser, c'est le principe du jeu

  /* Dix paliers de roche : de la roche brute à la gemme. */
  const TIERS = [
    { n: 'Fer',       v: 1,   gem: '#b58a63' },
    { n: 'Cuivre',    v: 2,   gem: '#e8803f' },
    { n: 'Étain',     v: 3,   gem: '#9fb2c6' },
    { n: 'Argent',    v: 5,   gem: '#dfe5ec' },
    { n: 'Or',        v: 8,  gem: '#f6c62f' },
    { n: 'Mithril',   v: 14,  gem: '#58aaff' },
    { n: 'Rubis',     v: 24,  gem: '#e8334f' },
    { n: 'Améthyste', v: 41,  gem: '#a45ce0' },
    { n: 'Opale',     v: 70, gem: '#7fe8d6' },
    { n: 'Diamant',   v: 120, gem: '#d9f7ff' },
    /* Après le diamant (18/12/2026) : un nouveau minerai par niveau du 11 au 30 (planches de l'utilisateur ; zinc, plomb, nickel et saphir
       de la première planche laissés de côté : ternes, ou confondu avec le saphir des technologies). */
    { n: 'Quartz rose', v: 150, gem: '#f4a3b5' },
    { n: 'Topaze', v: 180, gem: '#f7b84a' },
    { n: 'Agate', v: 220, gem: '#e8c9a8' },
    { n: 'Émeraude', v: 270, gem: '#2fbf71' },
    { n: 'Turquoise', v: 330, gem: '#3fc9b8' },
    { n: 'Citrine', v: 400, gem: '#f5a623' },
    { n: 'Grenat', v: 490, gem: '#9e1b32' },
    { n: 'Pierre de venin', v: 600, gem: '#7ddc3a' },
    { n: 'Pépite', v: 730, gem: '#f2c230' },
    { n: 'Aigue-marine', v: 890, gem: '#6fd3e8' },
    { n: 'Spinelle', v: 1090, gem: '#b0203f' },
    { n: 'Labradorite', v: 1330, gem: '#3a9ad0' },
    { n: 'Tourmaline', v: 1620, gem: '#e0508a' },
    { n: 'Cristal de glace', v: 1980, gem: '#8fd0ff' },
    { n: 'Géode', v: 2420, gem: '#8a4fe0' },
    { n: 'Fer noir', v: 2950, gem: '#4a4a5a' },
    { n: 'Obsidienne', v: 3600, gem: '#5a3a8a' },
    { n: 'Pierre de lune', v: 4390, gem: '#e6e0ff' },
    { n: 'Magma', v: 5360, gem: '#ff6a1a' },
    { n: 'Prisme', v: 6540, gem: '#c9b8ff' }
  ];

  /* ---------- Économie (formules pures, testées) ---------- */
  /* Un niveau = une partie complète : tout repart de zéro à chaque niveau, seules les technologies (payées en saphirs) restent.
     Les courbes viennent de la demande : coût ×1,16 par niveau d'amélioration, +5 % de vitesse, +20 % de valeur. */
  const BASE = { ore: 20, piston: 15, belt: 15, belt2: 15, belt3: 15, belt4: 15, slope: 15, fan: 15, cross: 15, trap: 15, mush: 15, lift: 15, portal: 15, crush: 18, robot: 15 };
  const GROW = { ore: 1.16, piston: 1.16, belt: 1.16, belt2: 1.16, belt3: 1.16, belt4: 1.16, slope: 1.16, fan: 1.16, cross: 1.16, trap: 1.16, mush: 1.16, lift: 1.16, portal: 1.16, crush: 1.16, robot: 1.14 };
  const PISTON_MAX = 30;                                           // au-delà, le déplacement n'accélère plus
  /* Chaque niveau a des roches plus précieuses : prix et objectif suivent la valeur moyenne d'une roche du niveau, sinon on achèterait tout en 2 minutes. */
  /* Minerais d'un niveau : le nouveau (55 %) et, au hasard, n'importe lequel des minerais déjà débloqués (18/12/2026 : avant le niveau 11,
     c'était déjà comme ça ; au-delà du dernier minerai, c'est le dernier qui reste le nouveau). */
  const oreMix = n => {
    const top = Math.min(TIERS.length - 1, n - 1); if (top === 0) return [[0, 1]];
    return [[top, .55]].concat(Array.from({ length: top }, (_, i) => [i, .45 / top]));
  };
  const mixValue = n => oreMix(n).reduce((a, [t, w]) => a + w * TIERS[t].v, 0);   // valeur moyenne d'un morceau du niveau
  /* Prix et objectifs gardent leur courbe (celle du diamant après le niveau 10) ; après le niveau 10, chaque morceau est payé valueK fois
     sa valeur de base pour que la moyenne reste la même : sinon l'objectif ferait le yo-yo (22 k au 16 après 238 k au 15). */
  const levelMult = n => mixValue(Math.min(n, 10));
  const valueK = n => n >= 11 ? levelMult(n) / mixValue(n) : 1;
  const cost = (kind, lvl, stage) => Math.floor(BASE[kind] * levelMult(stage || 1) * Math.pow(GROW[kind], lvl - 1));
  const maxed = (kind, lvl, t) => (kind === 'piston' && lvl >= PISTON_MAX) || (kind === 'trap' && !(G.trap && G.trap.pulse) && trapShutRaw(lvl, t) < .1)
    || (kind === 'ore' && lvl >= ORE_MAX);   // Minerai : recharge à 0,5 s et 10 morceaux, il ne reste plus rien à gagner (20/12)   // trappe toujours ouverte : plus rien à acheter
  /* Technologies permanentes : achetées avec des saphirs, conservées d'un niveau à l'autre. */
  /* Technologies (payées en saphirs, gardées d'un niveau à l'autre). Chacune a plusieurs niveaux (max) : le niveau L coûte cost × L.
     state.tech[id] = niveau acquis (0 ou absent : pas acquise ; les vieilles sauvegardes avec true valent 1). d : effet par niveau. */
  /* Arbre (17/12/2026) : une case s'ouvre dès que celle du dessus (req) a au moins 1 niveau ; celle du dessus reste achetable jusqu'à son max.
     Le Clic automatique (all) s'ouvre par paliers : 3 s quand toutes les cases ont 1 niveau, 2 s quand la case du bas de chaque branche
     est au maximum, 1 s quand tout l'arbre est au maximum. L'ordre du tableau est celui de l'affichage. */
  const TECH = [
    { id: 'plan',   n: 'Plan de Minage',     cost: 2, max: 5, s: 'Pièces au départ de chaque niveau', d: 'Chaque niveau commence avec des pièces, de quoi acheter 1 à 2 améliorations de plus par niveau de techno' },
    { id: 'tank',   n: 'Réservoir Étendu',   cost: 3, max: 3, req: 'plan',   s: '+1 roche en réserve dans le tuyau', d: '+1 roche en réserve dans le tuyau' },
    { id: 'startP', n: 'Tuyau Préparé',      cost: 6, max: 3, req: 'tank',   s: 'Minerai +1 au départ', d: 'Chaque niveau commence avec le Minerai un niveau plus haut' },
    { id: 'piston', n: 'Mécanique Huilée',   cost: 4, max: 5, req: 'plan',   s: 'Machines +5 % de vitesse', d: 'Toutes les machines +5 % de vitesse' },
    { id: 'reach',  n: 'Piston Allongé',     cost: 4, max: 3, req: 'piston', s: 'Piston plus long', d: 'Le piston pousse plus loin sur son étagère' },
    { id: 'team',   n: 'Équipe Agile',       cost: 3, max: 5, req: 'plan',   s: 'Robots +5 % de vitesse', d: 'Robots +5 % de vitesse' },
    { id: 'start',  n: 'Forge Préparée',     cost: 6, max: 3, req: 'team',   s: 'Robots +1 au départ', d: 'Chaque niveau commence avec les Robots un niveau plus haut' },   // 18/12 : l'Atelier Préparé coupé en trois
    { id: 'blades', n: 'Lames Enchantées',   cost: 5, max: 3, req: 'plan',   s: '+10 % de morceaux en plus', d: '+10 % de chance d\'un morceau en plus au broyage' },
    { id: 'startC', n: 'Broyeur Préparé',    cost: 6, max: 3, req: 'blades', s: 'Broyeur +1 au départ', d: 'Chaque niveau commence avec le Broyeur un niveau plus haut' },
    { id: 'pure',   n: 'Alchimie Pure',      cost: 6, max: 5, req: 'blades', s: '+15 % de valeur des morceaux', d: '+15 % de valeur sur tous les morceaux' },
    { id: 'visits', n: 'Visiteurs Fidèles',  cost: 3, max: 3, req: 'plan',   s: 'Fée, champignon +10 %', d: 'La fée et le champignon passent 10 % plus souvent' },
    { id: 'slime',  n: 'Slime Apprivoisé',   cost: 4, max: 3, req: 'visits', s: 'Slime +20 %', d: 'Le slime gourmand passe 20 % plus souvent' },
    { id: 'auto',   n: 'Clic automatique',   cost: 10, max: 3, all: true,    s: 'Le tuyau lâche tout seul : 3 s, 2 s, 1 s', d: 'Le tuyau lâche une roche tout seul : toutes les 3 s, puis 2 s, puis 1 s' }
  ];
  const AUTO_GAP = [3, 2, 1];
  const techLv = (t, id) => (t && +t[id]) || 0;                      // niveau d'une technologie (true des vieilles sauvegardes = 1)
  const techCost = (id, L) => { const x = TECH.find(y => y.id === id); return x ? x.cost * L : Infinity; };
  const TECH_IDS = TECH.map(x => x.id);
  const techOpen = (t, id) => {                                       // la case est-elle ouverte ?
    const x = TECH.find(y => y.id === id); if (!x) return false;
    if (x.all) {
      const L = techLv(t, id), rest = TECH.filter(y => !y.all);
      const leaves = rest.filter(y => !rest.some(z => z.req === y.id));        // case du bas de chaque branche
      if (L === 0) return rest.every(y => techLv(t, y.id) >= 1);
      if (L === 1) return rest.every(y => techLv(t, y.id) >= 1) && leaves.every(y => techLv(t, y.id) >= y.max);
      return rest.every(y => techLv(t, y.id) >= y.max);
    }
    return !x.req || techLv(t, x.req) >= 1;
  };
  const gemsFor = n => 3 + Math.floor(n / 2);                      // saphirs gagnés en finissant le niveau n : 3, 4, 4, 5, 5… (les technos coûtent de plus en plus)
  /* Cycle du piston : sortie (mv), pause sortie, retour (mv), repos fixe REST (la roche tombe pendant ce temps, piston rentré).
   L'amélioration ne raccourcit que le déplacement : à tout niveau, la roche a le temps de tomber devant la tête. */
/* SLOW : toutes les machines (piston, tapis, toboggans, ventilateur, croix, trappe, champignon, monte-charge, scies) vont deux fois
   moins vite que leur réglage d'origine (demande du 16/12/2026). Les robots et le tuyau gardent leur vitesse, les objectifs ne changent pas
   (les niveaux durent donc plus longtemps). Le toboggan n'est pas ralenti (voir slopeSpeed). */
const SLOW = 2;
let TURBO = 1;                   // bonus « machines x2 » (fée ou champignon) : 2 pendant TURBO_LIFE s, sinon 1. Mis à jour à chaque pas.
const REST = .6, HOLD = .05;
const pistonMove = (L, t) => SLOW * Math.max(.35, 2.8 / Math.pow(1.05, L - 1) / Math.pow(1.05, techLv(t, 'piston'))) / TURBO;   // niveau 1 : 5,6 s pour sortir (cycle de 11,9 s)
const pistonPeriod = (L, t) => REST + HOLD + 2 * pistonMove(L, t);   // secondes pour un aller-retour du piston
  /* Réserve du tuyau : les roches s'accumulent toutes seules, le joueur les lâche au toucher (une toutes les DROP_GAP s en maintenant).
     L'amélioration Minerai suit un cycle de 3 niveaux (17/12/2026) : recharge −20 %, puis +1 morceau par roche, puis +1 roche dans la réserve.
     Elle n'augmente plus la valeur des morceaux : elle donne surtout des roches. */
  const DROP_GAP = .25;
  const ORE_MAX = 31;                                                  // achat 30 : le Minerai s'arrête là (0,5 s, 10 morceaux, +20 % de valeur)
  const pipeCap = (L, t) => 5 + Math.floor((Math.min(L, ORE_MAX) - 1) / 3) + techLv(t, 'tank');   // niveaux 4, 7, 10…
  const pipeReload = L => L >= 29 ? .5 : Math.max(.5, 5 * Math.pow(.8, Math.floor((L + 1) / 3)));   // 0,5 s pile dès l'achat 28 (21/12 : 0,54 s affiché « 0,5 »)   // secondes pour une roche prête : 5 s au départ, −20 % aux niveaux 2, 5, 8…
  const oreTier = stage => oreMix(stage)[0][0];                     // nouveau minerai du niveau (les précédents tombent aussi)
  const oreMult = L => 1 + .1 * Math.max(0, Math.min(L, ORE_MAX) - 29);   // une fois à 0,5 s et 10 morceaux, les derniers achats (29 et 30) : +10 % de valeur chacun (21/12)
  const BELT_BASE = 36;                                              // px/s au niveau 1 du tapis ; +5 % par niveau comme les autres machines
  const beltSpeed = (L, t) => BELT_BASE / SLOW * Math.pow(1.05, L - 1) * Math.pow(1.05, techLv(t, 'piston')) * TURBO;
  const SLOPE_BASE = 62;                                             // px/s au niveau 1 du toboggan : il aide la roche à glisser, +5 % par niveau
  const FAN_BASE = 30;                                                  // px/s : levitation douce, les roches flottent
  /* Portail : fermé portalShut s, puis ouvert portalOpen s. L'amélioration l'ouvre plus longtemps et plus souvent. */
  const portalOpen = (L, t) => Math.min(2, .8 * Math.pow(1.05, L - 1) * Math.pow(1.05, techLv(t, 'piston')));   // ouvert moins longtemps (17/12) : tout passait par le portail
  const portalShut = (L, t) => SLOW * Math.max(.6, 2 / Math.pow(1.05, L - 1) / Math.pow(1.05, techLv(t, 'piston'))) / TURBO;
  const fanSpeed = (L, t) => FAN_BASE / SLOW * Math.pow(1.05, L - 1) * Math.pow(1.05, techLv(t, 'piston')) * TURBO;
  /* Trappe : fermée trapShut s, ouverte trapOpen s ; l'amélioration raccourcit l'attente et allonge l'ouverture. */
  /* Fermée : −5 % par niveau (et par Mécanique Huilée) et −0,04 s par niveau ; à 0, la trappe reste ouverte pour de bon (20/12 : à force
     d'améliorer, elle doit finir toujours ouverte ; avant, plancher à 2,4 s et achats inutiles au-delà du niveau 26). */
  const trapShutRaw = (L, t) => 4 / Math.pow(1.05, L - 1) / Math.pow(1.05, techLv(t, 'piston')) - .04 * (L - 1);
  const trapShut = (L, t) => { const v = trapShutRaw(L, t); return v < .1 ? 0 : SLOW * v / TURBO; };
  const trapOpen = L => SLOW * Math.min(2.5, .9 * Math.pow(1.04, L - 1));
  const TRAP_MOVE = .3, TRAP_FORCE = 1.5;                            // TRAP_FORCE : attente maximale avant de fermer une trappe sur des roches (en les poussant)
  /* Trappe « à coups » (trap.pulse, niveau 10, demande du 16/12) : elle s'ouvre brièvement (0,3 s) toutes les 3 s environ (bien plus souvent fermée qu'ouverte) ;
     l'amélioration rapproche les coups et les allonge un peu. Les battants bougent deux fois plus vite. */
  const pulseShut = (L, t) => Math.max(1.2, 3 / Math.pow(1.05, L - 1) / Math.pow(1.05, techLv(t, 'piston'))) / TURBO;
  const pulseOpen = L => Math.min(.8, .3 * Math.pow(1.04, L - 1));
  /* Champignon rebondissant : fixe ; une fois rechargé (mushCharge s), il fait sauter les roches posées sur lui, en cloche, vers un point
     visé (tx, ty) en passant par le sommet apex. L'amélioration raccourcit la recharge : entre deux sauts, les roches s'entassent dessus. */
  /* Piston vertical (monte-charge) : attend en bas LIFT_WAIT s (les roches tombent dessus), monte en liftMove s, reste en haut LIFT_HOLD s
     (penché vers la sortie, petite poussée), redescend. L'amélioration le rend plus rapide. */
  const LIFT_WAIT = 1.2, LIFT_HOLD = .8;
  const liftMove = (L, t) => SLOW * Math.max(.45, 2.4 / Math.pow(1.05, L - 1) / Math.pow(1.05, techLv(t, 'piston'))) / TURBO;
  const mushCharge = (L, t) => SLOW * Math.max(.35, 2 / Math.pow(1.05, L - 1) / Math.pow(1.05, techLv(t, 'piston'))) / TURBO;                                         // secondes pour que les battants s'ouvrent ou se ferment
  const slopeSpeed = (L, t) => SLOPE_BASE *   // pas ralenti par SLOW : à moitié, il glissait moins vite que la gravité seule et l'amélioration ne servait plus à rien
     Math.pow(1.05, L - 1) * Math.pow(1.05, techLv(t, 'piston')) * TURBO;
  /* Broyeur (18/12/2026) : il suit le tuyau. Niveau 1 : une roche en 4 s (le tuyau en donne une toutes les 5 s), +8 % par niveau
     (le tuyau gagne ~7,7 % par niveau). Avant, il cassait deux fois moins vite que le tuyau ne lâchait : tout s'entassait devant les
     scies et seules ses améliorations servaient, jamais celles des tapis ou de la croix. */
  const crushDps = C => 2 * Math.pow(1.08, C - 1) / SLOW * TURBO;
  const rockHp = t => 4;                                          // même dureté pour tous les minerais (18/12 : le diamant bloquait le broyeur)
  const shardsPer = O => Math.min(10, 3 + Math.floor(O / 3));         // +1 morceau par roche aux niveaux 3, 6, 9… de Minerai (10 au plus)
  /* Amélioration Robots (17/12/2026) : +1 robot aux niveaux 5, 10, 15… (6 au plus). Les autres niveaux alternent +1 morceau porté
     (10 au plus) et +5 % de vitesse ; une fois les plafonds atteints, chaque niveau donne +5 % de vitesse. */
  // un robot de plus aux achats 5, 10, 15… (la pastille compte les achats, R − 1 : 20/12, ils arrivaient aux achats 4, 9, 14)
  const robotCount = R => Math.min(6, 1 + Math.floor((R - 1) / 5));
  const robotOthers = R => R - 1 - Math.floor((R - 1) / 5);            // achats qui ne donnent pas de robot
  const robotCap = R => 3 + Math.min(7, Math.ceil(robotOthers(R) / 2));   // morceaux portés par voyage : 3 au départ
  const robotSteps = R => robotOthers(R) - (robotCap(R) - 3) + Math.max(0, Math.floor((R - 1) / 5) - 5);   // paliers de +5 % de vitesse
  const robotSpeed = (R, t) => 40 * Math.pow(1.05, robotSteps(R)) * Math.pow(1.05, techLv(t, 'team'));
  /* Objectif d'argent gagné par niveau, réglé au robot d'équilibrage pour 10 à 15 minutes de jeu actif (docs/roche-to-gem.md). */
  const GOAL1 = 2000;                                                 // objectif du niveau 1 (500, doublé deux fois le 16/12 : les niveaux finissaient trop vite)
  /* goalK (dans G) : réglage d'un niveau trop rapide ou trop lent pour le robot d'équilibrage (le niveau 8 se finissait en 8 minutes). */
  /* ×1,5 par niveau du 13 au 20, puis ×1,2 seulement (20/12 : la valeur des morceaux ne monte plus après le 10, l'objectif du 25 était inatteignable). */
  const stageGoal = n => Math.round(GOAL1 * levelMult(Math.min(n, 12)) * Math.pow(1.5, Math.max(0, Math.min(n, 20) - 12)) * Math.pow(1.2, Math.max(0, n - 20)) * (levelOf(n).G.goalK || 1) / 10) * 10;
  const shardValue = (tier, lv, t, stage) => Math.max(.5, Math.round(TIERS[tier].v * valueK(stage || 1) * oreMult(lv.ore) * (1 + .15 * techLv(t, 'pure')) * 10) / 10);

  function fmt(n) {
    n = Math.floor(n);
    if (n < 1000) return String(n);
    const u = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'K']];
    for (const [d, s] of u) if (n >= d) return (n / d).toFixed(n / d < 10 ? 2 : n / d < 100 ? 1 : 0).replace(/\.?0+$/, '') + s;
    return String(n);
  }

  function newState() {
    return { v: 2, money: 0, stage: 1, progress: 0, sapRocks: 0, lv: { ore: 1, piston: 1, belt: 1, belt2: 1, belt3: 1, belt4: 1, slope: 1, fan: 1, cross: 1, trap: 1, mush: 1, lift: 1, portal: 1, crush: 1, robot: 1 }, earned: 0, stock: 2, gems: 0, tech: {}, done: false };
  }
  function sanitize(d) {
    const s = newState();
    if (!d || typeof d !== 'object' || d.v !== 2) return s;          // anciennes sauvegardes (avant les niveaux) : on repart de zéro
    const num = (x, def) => (typeof x === 'number' && isFinite(x) && x >= 0) ? x : def;
    s.money = num(d.money, 0); s.stage = Math.max(1, Math.floor(num(d.stage, 1)));
    if (s.stage > LEVELS.length) { s.stage = LEVELS.length; d.done = true; }   // le tableau ne boucle plus : au-delà du dernier niveau, on s'y arrête
    s.progress = num(d.progress, 0); s.earned = num(d.earned, 0); s.sapRocks = Math.max(0, Math.min(SAPH_SURE, Math.floor(num(d.sapRocks, 0))));
    s.gems = Math.floor(num(d.gems, 0)); s.done = d.done === true;
    for (const k of Object.keys(s.lv)) s.lv[k] = Math.max(1, Math.floor(num(d.lv && d.lv[k], 1)));
    s.lv.piston = Math.min(s.lv.piston, PISTON_MAX);
    for (const t of TECH) { const v = d.tech && d.tech[t.id]; const L = v === true ? 1 : Math.floor(num(v, 0)); if (L > 0) s.tech[t.id] = Math.min(t.max, L); }
    if (s.tech.start && !(d.tech && 'startC' in d.tech)) s.tech.startC = s.tech.start;   // l'ancien Atelier Préparé montait aussi le Broyeur (18/12)
    s.stock = Math.min(num(d.stock, s.stock), pipeCap(s.lv.ore, s.tech));
    return s;
  }

  /* ---------- Simulation ---------- */
  const CAT = { STATIC: 1, ROCK: 2, SHARD: 4, PISTON: 8 };
  const FIXED = 1 / 60;

  function createGame(opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random; TURBO = 1;
    const state = opts.state ? sanitize(opts.state) : newState();
    const engine = Engine.create({ enableSleeping: false });
    engine.gravity.y = 1; 
    const world = engine.world;

    const solid = { isStatic: true, friction: .8, frictionStatic: 1, restitution: .1, collisionFilter: { category: CAT.STATIC, mask: CAT.ROCK | CAT.SHARD } };
    /* Broyeur : deux grandes scies circulaires côte à côte (rayon 30, écart de 10 entre elles). Les roches (rayon >= 14) restent
       dans le creux au-dessus ; les éclats (diamètre 5,6) passent dans l'écart. Celle de gauche tourne dans le sens horaire,
       celle de droite dans l'autre : le haut des deux avance vers le milieu et happe la roche. */
    const rollers = [];
    let statics = [], curLevel = null;
    let crossBody = null, crossAng = 0;
    let swBody = null, swAng = 0;                                       // aiguillage : clapet et son angle
    let trapL = null, trapR = null, twinL = null, twinR = null, trapT = 0, trapPhase = 0;
    let liftB = null, liftT = 0, liftPhase = 0;                         // piston vertical : 0 attente en bas, 1 montée, 2 en haut, 3 descente
    let mushB = null, mushT = 0;                                        // champignon : temps depuis le dernier saut          // trappe : phase 0 fermée, 1 ouverte ; sim.trapK = ouverture (0 à 1)
    function applyLevel(level) {                                      // charge la géométrie d'un niveau : murs, scies ; l'ancienne est retirée
      for (const b of statics) Composite.remove(world, b);
      for (const k of Object.keys(G)) delete G[k];                // la géométrie d'un niveau ne doit rien garder du précédent
      Object.assign(G, level.G); curLevel = level; sim.level = level;
      statics = level.rects(G).map(r => Bodies.rectangle((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, r[2] - r[0], r[3] - r[1], solid));
      for (const pts of (level.polys ? level.polys(G) : [])) {        // blocs à dessus incliné (pentes)
        const vs = pts.map(q => ({ x: q[0], y: q[1] })), c = Vertices.centre(vs);
        statics.push(Bodies.fromVertices(c.x, c.y, [vs], { isStatic: true, friction: 0, frictionStatic: 0, restitution: .04, collisionFilter: { category: CAT.STATIC, mask: CAT.ROCK | CAT.SHARD } }));
      }
      crossBody = null;
      if (G.cross) {                                                   // croix tournante : deux barres, corps statique que le moteur fait tourner
        const k = G.cross, bar = (w, h) => Bodies.rectangle(k.x, k.y, w, h, solid);
        crossBody = Body.create({ parts: [bar(2 * k.r, 8), bar(8, 2 * k.r)], isStatic: true, friction: .6, restitution: .02, collisionFilter: { category: CAT.STATIC, mask: CAT.ROCK } });
        crossBody.parts.forEach(q => { q.collisionFilter = { category: CAT.STATIC, mask: CAT.ROCK }; });
        crossAng = 0; statics.push(crossBody);
      }
      swBody = null; sim.swSide = -1;
      if (G.switch) {                                                  // aiguillage : barre statique qui pivote sur la pointe du pilier
        const k = G.switch; swAng = -Math.PI / 4;
        swBody = Bodies.rectangle(k.x, k.y, k.len, 7, solid); swBody.friction = .05; swBody.frictionStatic = .1;
        Body.setAngle(swBody, swAng); Body.setPosition(swBody, { x: k.x + Math.cos(swAng) * k.len / 2, y: k.y + Math.sin(swAng) * k.len / 2 });
        statics.push(swBody); sim.swAng = swAng;
      }
      trapL = trapR = twinL = twinR = null; sim.trapK = 0; trapT = 0; trapPhase = 0;
      if (G.trap) {                                                    // trappe : deux battants statiques qui glissent dans les murs
        const k = G.trap, hw = (k.x1 - k.x0) / 2;
        if (k.vertical) {                                              // porte : deux battants qui rentrent dans le plafond et le sol
          const hh = (k.y1 - k.y0) / 2;
          trapL = Bodies.rectangle(k.x + k.w / 2, k.y0 + hh / 2, k.w, hh, solid);
          trapR = Bodies.rectangle(k.x + k.w / 2, k.y1 - hh / 2, k.w, hh, solid);
        } else {
        trapL = Bodies.rectangle(k.x0 + hw / 2, k.y + k.h / 2, hw, k.h, solid);
        trapR = Bodies.rectangle(k.x1 - hw / 2, k.y + k.h / 2, hw, k.h, solid);
        }
        statics.push(trapL, trapR);
        if (k.twin) {                                                  // trappe jumelle (niveau 24, 18/12) : ouverte quand la porte est fermée, et inversement
          const t = k.twin, tw = (t.x1 - t.x0) / 2;
          twinL = Bodies.rectangle(t.x0 - tw / 2, t.y + t.h / 2, tw, t.h, solid);   // au départ la porte est fermée : la jumelle est ouverte (rentrée dans les murs)
          twinR = Bodies.rectangle(t.x1 + tw / 2, t.y + t.h / 2, tw, t.h, solid);
          statics.push(twinL, twinR);
        }
      }
      liftB = null; liftT = 0; liftPhase = 0;
      if (G.lift) {                                                    // piston vertical : plateau statique penché vers la sortie, déplacé à la main
        const k = G.lift;
        liftB = Bodies.rectangle((k.x0 + k.x1) / 2, k.yBot + 7, k.x1 - k.x0 - 4, 14, solid);
        Body.setAngle(liftB, k.dir * .1);
        sim.liftY = k.yBot; statics.push(liftB);
      }
      mushB = null; mushT = 0; sim.mushK = 0; sim.mushSquash = 0; sim.portalT = 0; sim.portalOn = false; sim.portalGlow = 0;
      if (G.mush) {                                                    // champignon : chapeau statique au fond du puits
        const k = G.mush;
        mushB = Bodies.rectangle((k.x0 + k.x1) / 2, k.y + 7, k.x1 - k.x0 - 4, 14, solid);
        statics.push(mushB);
      }
      sim.bumpers = (G.bumpers || []).map(k => ({ k, squash: 0 }));   // petits champignons sauteurs : chapeaux fixes qui font rebondir les roches
      for (const k of (G.bumpers || [])) statics.push(Bodies.circle(k.x, k.y, k.r, solid));
      rollers.length = 0;
      G.sawX.forEach((x, i) => { const b = Bodies.circle(x, G.crushY, G.rollerR, solid); rollers.push({ x, body: b, ang: i * .5 }); statics.push(b); });
      /* Tapis : un corps statique sans friction ; c'est le moteur qui donne leur vitesse aux roches posées dessus (voir tickBelts). */
      for (const b of (G.belts || [])) statics.push(Bodies.rectangle((b.x0 + b.x1) / 2, b.y + 6, b.x1 - b.x0, 12, { isStatic: true, friction: 0, frictionStatic: 0, restitution: .02, collisionFilter: { category: CAT.STATIC, mask: CAT.ROCK | CAT.SHARD } }));
      Composite.add(world, statics);
    }
    const sim0 = { shardSeq: 0 }; const sim = sim0;
    applyLevel(levelOf(state.stage));

    /* La tête est un corps statique déplacé à la main (comme la tige) : un corps dynamique repoussé par les roches rebondissait, clignotait
       et les envoyait voler. Statique, elle pousse les roches par la correction de pénétration : doucement, sans choc. */
    /* Tête et tige font exactement la taille de leur dessin (36 px de haut) et restent toujours solides. Avant, la tête faisait 74 px
       (un mur invisible au-dessus) et devenait traversable au retour : les roches tombées pendant que le piston était sorti
       se cognaient dans le vide ou le traversaient (refait le 16/12). Une roche posée dessus avance avec lui et retombe devant au retour. */
    const plateY = () => !G.hasPiston ? -300 : G.pistonY;
    const head = Bodies.rectangle(G.xRet || -300, plateY(), G.headW || 14, G.pistonH || 36, {
      isStatic: true, friction: .3, restitution: 0,
      collisionFilter: { category: CAT.PISTON, mask: CAT.ROCK }
    });
    Composite.add(world, head);
    /* Tige : de la tête au support du mur. Elle est pleine : une roche qui tombe dessus y reste posée (elle ne la traverse plus),
       puis tombe devant la tête quand celle-ci rentre. Sa longueur suit la tête à chaque pas. */
    const rod = Bodies.rectangle((G.xRet || -300) + 14, G.pistonY || -300, 14, G.pistonH || 36, { isStatic: true, friction: .8, restitution: .05, collisionFilter: { category: CAT.STATIC, mask: CAT.ROCK } });
    Composite.add(world, rod);
    function fitRod() {
      if (!G.hasPiston) return;                                         // pas de piston sur ce niveau
      const rodTop = G.pistonY - G.pistonH / 2;
      const left = G.pdir > 0;                                           // piston collé au mur gauche : la tige va du mur à la tête
      const rx0 = left ? G.rodX : Math.min(head.position.x + G.headW / 2, G.rodX - 3), rx1 = left ? Math.max(head.position.x - G.headW / 2, G.rodX + 3) : G.rodX;
      Body.setVertices(rod, Vertices.fromPath([rx0, rodTop, rx1, rodTop, rx1, rodTop + G.pistonH, rx0, rodTop + G.pistonH].join(' ')));
      Body.setPosition(rod, { x: (rx0 + rx1) / 2, y: G.pistonY });
    }
    fitRod();

    Object.assign(sim, {
      state, engine, W, H, G, TIERS, rollers, head, rocks: [], shards: [], robots: [], events: [], bites: [],
      mv: pistonMove(state.lv.piston, state.tech), period: pistonPeriod(state.lv.piston, state.tech), cyc: 2 * pistonMove(state.lv.piston, state.tech) + HOLD, phase: 0, spawnedThis: false, hold: false, cool: 0, spawned: 0, delivered: 0, time: 0, acc: 0, crushedRocks: 0, shake: 0
    });

    function refreshRobots() {
      const n = robotCount(state.lv.robot);
      while (sim.robots.length < n) {
        const i = sim.robots.length;
        sim.robots.push({ i, x: G.homeX + G.homeStep * i, st: 'idle', target: null, carry: [], t: 0, face: G.fdir, hue: i });
      }
    }
    refreshRobots();

    /* --- apparition d'une roche au bout du tuyau --- */
    /* Vitesse (px par pas) pour qu'une roche partie de p passe par le sommet k.apex et retombe sur (k.tx, k.ty), en tenant compte de la
       gravité et du freinage de l'air du moteur (v <- v * (1 - 0,008) + g à chaque pas). */
    function jump(p, k) {
      const g = engine.gravity.y * engine.gravity.scale * (1000 / 60) * (1000 / 60), d = 1 - .008;
      let lo = -40, hi = 0;
      for (let it = 0; it < 30; it++) {                                  // vitesse verticale qui monte juste jusqu'à apex
        const vy = (lo + hi) / 2; let y = p.y, v = vy;
        while (v < 0) { y += v; v = v * d + g; }
        if (y > k.apex) hi = vy; else lo = vy;
      }
      let y = p.y, v = lo, n = 0, S = 0, f = 1;
      while ((v < 0 || y < k.ty) && n < 600) { y += v; v = v * d + g; S += f; f *= d; n++; }
      return { x: (k.tx - p.x) / Math.max(1, S), y: lo };
    }
    function makeRock(tier, x, y, shiny) {
      const r = (14 + Math.min(tier, 9) * .9) * 1.1 * (G.rockK || 1);   // un peu plus grosses qu'avant : le dessin est maintenant calé sur la forme, il paraissait trop petit sinon ; plafonnée à la taille du diamant (18/12 : les minerais d'après grossissaient encore)
      const body = Bodies.polygon(x, y, 7, r, {
        friction: .7, frictionStatic: 1, restitution: .15, density: .002, frictionAir: .008,
        collisionFilter: { category: CAT.ROCK, mask: CAT.STATIC | CAT.ROCK | CAT.PISTON }
      });
      Body.setAngle(body, rng() * 6.28);
      Body.setAngularVelocity(body, (rng() - .5) * .1);
      Composite.add(world, body);
      const hp = rockHp(tier), v = Math.floor((((Math.sin(sim.spawned * 12.9898 + tier * 78.233) * 43758.5453) % 1) + 1) % 1 * 4), rk = { body, tier, r, hp, hpMax: hp, shiny: !!shiny, dup: false, py: y, v };
      sim.rocks.push(rk);
      sim.spawned++;
      return rk;
    }
    function pickTier() { let x = rng(); for (const [t, w] of oreMix(state.stage)) { if ((x -= w) < 0) return t; } return oreTier(state.stage); }
    function trySpawn() {
      if (sim.rocks.length >= ROCK_CAP) return false;
      const rk = makeRock(pickTier(), G.pipeX + (rng() - .5) * 14, G.spawnY, rng() < SHINY_P);
      const due = Math.min(SAPH_SURE, Math.floor(state.progress / stageGoal(state.stage) * (SAPH_SURE + 1)));
      if (!sim.test && !sim.replay && (state.sapRocks < due || rng() < SAPH_P)) { if (state.sapRocks < due) state.sapRocks++; rk.sap = true; rk.shiny = false; }
      return true;
    }


    /* Lâcher une roche : il faut du stock et de la place sur l'étagère. Renvoie vrai si elle est tombée. */
    function release() {
      if (state.done) return false;
      if (state.stock < 1) { sim.events.push({ k: 'empty' }); return false; }
      if (!trySpawn()) { sim.events.push({ k: 'full' }); return false; }
      state.stock -= 1; sim.cool = DROP_GAP;
      sim.events.push({ k: 'drop' });
      return true;
    }
    sim.press = function () { sim.hold = true; if (sim.cool <= 0) release(); };     // toucher : une roche tout de suite, puis au rythme si on garde le doigt
    sim.unpress = function () { sim.hold = false; };

    function addShard(x, y, tier, value, merged, rv) {
      const b = Bodies.circle(x, y, SHARD_R, {
        restitution: .35, friction: .2, density: .002, frictionAir: .004,
        collisionFilter: { category: CAT.SHARD, mask: CAT.STATIC | CAT.SHARD }
      });
      Composite.add(world, b);
      const sd = ((Math.sin(++sim.shardSeq * 91.345) * 43758.5453) % 1 + 1) % 1;      // forme et morceau de roche du dessin (pas le hasard du jeu)
      const s = { body: b, tier, v: value, m: merged || 1, claimed: null, still: 0, rv: rv || 0, sd };
      sim.shards.push(s);
      return s;
    }
    function removeShard(s) {
      Composite.remove(world, s.body);
      const i = sim.shards.indexOf(s); if (i >= 0) sim.shards.splice(i, 1);
    }

    function crush(rock) {
      const p = rock.body.position;
      const n = shardsPer(state.lv.ore) + (rng() < .1 * techLv(state.tech, 'blades') ? 1 : 0);
      const val = shardValue(rock.tier, state.lv, state.tech, state.stage) * (rock.shiny ? SHINY_MULT : 1);
      for (let k = 0; k < n; k++) {
        const s = addShard(G.nipX + (rng() - .5) * 14, G.crushY + G.rollerR + 5 + rng() * 4, rock.tier, val, 1, rock.v);
        Body.setVelocity(s.body, { x: (rng() - .5) * 2.4, y: .5 + rng() * 1.2 });
      }
      Composite.remove(world, rock.body);
      sim.rocks.splice(sim.rocks.indexOf(rock), 1);
      sim.crushedRocks++;
      if (rock.sap) { state.gems += 1; sim.events.push({ k: 'float', x: p.x, y: G.crushY - 30, text: '+1 saphir', gain: 0, blue: true }); }
      sim.shake = .25;
      sim.events.push({ k: 'crush', x: p.x, y: G.crushY, tier: rock.tier, shiny: rock.shiny });
    }

    /* --- le piston : va-et-vient, plateau en position rentrée pour laisser tomber la roche --- */
    /* Bout de course de la tête : la technologie Piston Allongé la prolonge de 22 % par niveau (45 % de l'étagère -> 55, 65, 75 %),
       sans jamais dépasser le bord de l'étagère (20 px de marge). */
    function pistonExt() {
      const x = G.xRet + (G.xExt - G.xRet) * (1 + .22 * techLv(state.tech, 'reach'));
      return G.pdir > 0 ? Math.min(x, (G.shelfR || W) - 20) : Math.max(x, (G.shelfL || G.ledgeX) + 20);
    }
    function pistonX(c, mv) {                                          // c : secondes écoulées dans le cycle
      const s = c < mv ? c / mv : c < mv + HOLD ? 1 : c < 2 * mv + HOLD ? 1 - (c - mv - HOLD) / mv : 0;
      const e = .5 - .5 * Math.cos(Math.PI * s);
      return G.xRet + (pistonExt() - G.xRet) * e;
    }

    function addIncome(gain) {
      state.money += gain; sim.delivered += gain;
      if (sim.test) return;                                          // mode test : ni objectif, ni saphirs
      state.earned += gain; state.progress += gain;
      if (sim.replay) {                                              // niveau rejoué pour le plaisir : on vise l'objectif, sans rien gagner
        if (!state.done && state.progress >= stageGoal(state.stage)) { state.done = true; sim.events.push({ k: 'replayDone', stage: state.stage }); }
        return;
      }
      if (!state.done && state.progress >= stageGoal(state.stage)) {
        state.done = true; const g = gemsFor(state.stage); state.gems += g;
        for (const r of sim.rocks) if (r.sap) {                        // roches-saphirs pas encore broyées : données tout de suite (18/12 : on les perdait au niveau suivant)
          r.sap = false; state.gems += 1; const q = r.body.position;
          sim.events.push({ k: 'float', x: q.x, y: q.y - 20, text: '+1 saphir', gain: 0, blue: true });
        }
        sim.events.push({ k: 'levelDone', stage: state.stage, gems: g });
      }
    }

    /* --- visiteurs et bonus : une fée qui vole ou un champignon qui saute passe toutes les 45 à 60 s ; le toucher donne un bonus au hasard --- */
    sim.visit = null; sim.nextVisit = VISIT_FIRST + rng() * 15; sim.ring = 0; sim.turbo = 0; sim.queue = [];
    function tickVisit(dt) {
      sim.ring = Math.max(0, sim.ring - dt);
      sim.turbo = Math.max(0, (sim.turbo || 0) - dt); TURBO = sim.turbo > 0 ? 2 : 1;
      if (sim.visit) {
        sim.visit.t += dt;
        if (sim.visit.t >= sim.visit.dur) { sim.visit = null; sim.nextVisit = (VISIT_GAP[0] + rng() * (VISIT_GAP[1] - VISIT_GAP[0])) / (1 + .1 * techLv(state.tech, 'visits')); }
      } else if ((sim.nextVisit -= dt) <= 0) {
        sim.visit = { kind: rng() < .5 ? 'fairy' : 'mush', t: 0, dur: VISIT_LIFE, id: sim.time };
      }
      for (const q of sim.queue) q.t -= dt;                              // roches du bonus : une toutes les 0,3 s, sans passer par la réserve
      while (sim.queue.length && sim.queue[0].t <= 0) { const q = sim.queue.shift(); makeRock(q.tier, G.pipeX + (rng() - .5) * 16, G.spawnY, false); }
    }
    /* --- slime gourmand --- */
    sim.slime = null; sim.nextSlime = SLIME_FIRST[0] + rng() * (SLIME_FIRST[1] - SLIME_FIRST[0]);
    const slimeGap = () => (SLIME_GAP[0] + rng() * (SLIME_GAP[1] - SLIME_GAP[0])) / (1 + .2 * techLv(state.tech, 'slime'));
    function tickSlime(dt) {
      const sl = sim.slime;
      if (!sl) {
        if (!state.done && (sim.nextSlime -= dt) <= 0) {
          const fromRight = G.fdir < 0;                                  // il arrive du bout du couloir, à l'opposé de l'entrée de la forge (21/12 : au niveau 8, forge au milieu, il sortait du mur)
          sim.slime = { st: 'wait', t: 0, x: fromRight ? G.wallR - 24 : G.wallL + 24, dir: fromRight ? -1 : 1, iris: rng() < SLIME_IRIS_P, eaten: 0, value: 0 };
          sim.events.push({ k: 'slime', iris: sim.slime.iris });
        }
        return;
      }
      sl.t += dt;
      if (sl.st === 'wait') {
        if (sl.t >= SLIME_WAIT) { sl.st = 'leave'; sl.t = 0; }
      } else if (sl.st === 'leave') {                                    // pas touché : il repart par où il est venu
        sl.x -= sl.dir * SLIME_SPEED * dt;
        if (sl.x < -30 || sl.x > W + 30) { sim.slime = null; sim.nextSlime = slimeGap(); }
      } else if (sl.st === 'eat') {
        const d = G.entryX - sl.x;
        if (Math.abs(d) <= 3) {
          const gain = Math.round(sl.value * (sl.iris ? SLIME_IRIS_MULT : 1) * 10) / 10;
          if (gain > 0) { addIncome(gain); sim.events.push({ k: 'float', x: G.entryX + 2, y: G.floorY - 46, text: '+$' + fmt(gain), gain }); sim.events.push({ k: 'furnace' }); }
          sim.slime = null; sim.nextSlime = slimeGap();
          return;
        }
        sl.x += Math.sign(d) * Math.min(Math.abs(d), SLIME_SPEED * dt);
        if (sl.eaten < SLIME_EAT) for (const sh of floorShards()) {       // avale les morceaux qu'il touche (pas ceux qu'un robot vise)
          if (sh.claimed || Math.abs(sh.body.position.x - sl.x) > 20) continue;
          sl.eaten++; sl.value += sh.v; removeShard(sh);
          sim.events.push({ k: 'gulp', x: sl.x });
          if (sl.eaten >= SLIME_EAT) break;
        }
      }
    }
    sim.claimSlime = function () {
      const sl = sim.slime;
      if (!sl || sl.st !== 'wait' || state.done) return false;
      sl.st = 'eat'; sl.t = 0;
      sim.events.push({ k: 'float', x: sl.x, y: G.floorY - 50, text: sl.iris ? 'Slime irisé : x2 !' : 'Miam !', gain: 0 });
      return true;
    };
    sim.claimVisit = function () {
      if (!sim.visit || state.done) return null;
      const kind = sim.visit.kind; sim.visit = null; sim.nextVisit = (VISIT_GAP[0] + rng() * (VISIT_GAP[1] - VISIT_GAP[0])) / (1 + .1 * techLv(state.tech, 'visits'));
      const pick = Math.floor(rng() * 4), top = oreTier(state.stage), res = { kind, bonus: ['coins', 'rocks', 'ring', 'turbo'][pick] };
      if (pick === 0) {
        const gain = Math.round(COIN_GEMS * shardValue(top, state.lv, state.tech, state.stage) * 10) / 10;
        addIncome(gain); res.gain = gain;
        sim.events.push({ k: 'float', x: 180, y: 300, text: '+$' + fmt(gain), gain });
      } else if (pick === 1) {
        const up = Math.min(TIERS.length - 1, top + 1), n = rng() < .5 ? 1 : 2;      // 3 grosses roches : 1 ou 2 d'un palier de plus que le niveau
        const tiers = [up, n === 2 ? up : top, top]; if (up === top) tiers.fill(top);
        tiers.forEach((tr, i) => sim.queue.push({ t: i * .3, tier: tr }));
        sim.events.push({ k: 'float', x: 180, y: 300, text: '3 grosses roches !', gain: 0 });
      } else if (pick === 3) {
        sim.turbo = TURBO_LIFE;
        sim.events.push({ k: 'float', x: 180, y: 300, text: 'Machines x2 pendant ' + TURBO_LIFE + ' s', gain: 0 });
      } else {
        sim.ring = RING_LIFE;
        sim.events.push({ k: 'float', x: 180, y: 300, text: 'x2 pendant ' + RING_LIFE + ' s', gain: 0 });
      }
      sim.events.push({ k: 'bonus', bonus: res.bonus });
      return res;
    };

    /* --- les robots --- */
    const floorShards = () => sim.shards.filter(s => !s.claimed && s.body.position.y > G.floorY - 12 && (G.fdir > 0 ? s.body.position.x < G.furnaceX - 4 : s.body.position.x > G.furnaceX + 4));
    function tickRobots(dt) {
      const R = state.lv.robot, speed = robotSpeed(R, state.tech), cap = robotCap(R);
      for (const r of sim.robots) {
        r.t += dt;
        if (r.st === 'idle') {
          let best = null, bd = 1e9;
          // vise les morceaux qui valent le plus, sans trop s'éloigner (valeur / distance), avec un peu de hasard
          for (const s of floorShards()) { const d = (Math.abs(s.body.position.x - r.x) + 60) / (s.v * (.8 + .4 * rng())); if (d < bd) { bd = d; best = s; } }
          if (best) { best.claimed = r; r.target = best; r.st = 'go'; }
          else {                                                      // sans éclat : retour au coin
            const home = G.homeX + G.homeStep * r.i, d = home - r.x;
            if (Math.abs(d) > 1) { r.x += Math.sign(d) * Math.min(Math.abs(d), speed * .5 * dt); r.face = Math.sign(d); }
          }
        } else if (r.st === 'go') {
          const s = r.target;
          if (!s || sim.shards.indexOf(s) < 0) { r.st = 'idle'; r.target = null; continue; }
          const d = s.body.position.x - r.x;
          if (Math.abs(d) <= 4) {
            r.carry = [s]; removeShard(s);                            // ramasse l'éclat, puis ceux d'à côté (capacité)
            const near = floorShards().filter(o => Math.abs(o.body.position.x - r.x) < 50)
              .sort((a, b) => b.v - a.v || Math.abs(a.body.position.x - r.x) - Math.abs(b.body.position.x - r.x)).slice(0, cap - 1);
            for (const o of near) { r.carry.push(o); removeShard(o); }
            r.target = null; r.st = 'load'; r.t = 0;                  // petite pause au ramassage
          } else { r.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt); r.face = Math.sign(d); }
        } else if (r.st === 'load') {
          if (r.t >= PAUSE) { r.st = 'deliver'; r.t = 0; }
        } else if (r.st === 'deliver') {
          const d = G.entryX - r.x;
          if (Math.abs(d) <= 3) { r.st = 'drop'; r.t = 0; }
          else { r.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt); r.face = Math.sign(d); }
        } else if (r.st === 'drop') {                                 // brève pause devant la fonderie, puis on encaisse
          r.face = G.fdir;
          if (r.t >= PAUSE) {
            let gain = 0;
            for (const s of r.carry) gain += s.v;
            r.carry = []; r.st = 'idle'; r.t = 0;
            gain = Math.round(gain * 10) / 10;
            addIncome(gain);
            sim.events.push({ k: 'float', x: G.entryX + 2, y: G.floorY - 34, text: '+$' + fmt(gain), gain });
            sim.events.push({ k: 'furnace' });
          }
        }
      }
    }

    /* --- trop d'éclats au sol : on fusionne les deux plus proches en un éclat de valeur cumulée --- */
    function mergeShards() {
      const c = sim.shards.filter(s => !s.claimed && s.body.position.y > G.floorY - 12);
      let bi = null, bj = null, bd = 1e9;
      for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
        const d = Math.hypot(c[i].body.position.x - c[j].body.position.x, c[i].body.position.y - c[j].body.position.y);
        if (d < bd) { bd = d; bi = c[i]; bj = c[j]; }
      }
      if (!bi) return;
      const x = (bi.body.position.x + bj.body.position.x) / 2, y = (bi.body.position.y + bj.body.position.y) / 2;
      const big = bi.tier >= bj.tier ? bi : bj, tier = big.tier, v = bi.v + bj.v, m = bi.m + bj.m;
      removeShard(bi); removeShard(bj);
      addShard(x, y, tier, v, m, big.rv);
    }

    function tick(dt) {
      if (state.done) return;                                            // niveau terminé : tout est figé jusqu'au niveau suivant
      sim.time += dt;
      tickVisit(dt); tickSlime(dt);
      // piston : les durées du cycle sont fixées au début de chaque cycle
      sim.cyc += dt;
      if (sim.cyc >= sim.period) { sim.cyc -= sim.period; sim.mv = pistonMove(state.lv.piston, state.tech); sim.period = pistonPeriod(state.lv.piston, state.tech); sim.spawnedThis = false; }
      sim.phase = sim.cyc / sim.period;
      // réserve du tuyau : se remplit seule, en pause quand elle est pleine
      const cap = pipeCap(state.lv.ore, state.tech);
      state.stock = state.stock < cap ? Math.min(cap, state.stock + dt / pipeReload(state.lv.ore)) : cap;
      if (sim.test) state.stock = cap;                                   // mode test : la réserve est toujours pleine
      sim.cool = Math.max(0, sim.cool - dt);
      if (sim.hold && sim.cool <= 0) release();
      const autoLv = techLv(state.tech, 'auto');                       // Clic automatique : lâche une roche toute seule à son rythme
      if (autoLv > 0 && !state.done) {
        sim.autoT = (sim.autoT || 0) + dt;
        const gap = AUTO_GAP[Math.min(autoLv, AUTO_GAP.length) - 1];
        if (sim.autoT >= gap && state.stock >= 1) { if (release()) sim.autoT = 0; else sim.autoT = gap - .25; }
      }
      if (!G.hasPiston) {                                                // pas de piston : tête et tige rangées hors de la carte
        head.collisionFilter.mask = 0; rod.collisionFilter.mask = 0;
        Body.setPosition(head, { x: -300, y: -300 }); Body.setPosition(rod, { x: -300, y: -300 }); sim.headX = -300;
      } else {
        const nx = pistonX(sim.cyc, sim.mv);
        // tête et tige toujours solides (voir plus haut)
        head.collisionFilter.mask = CAT.ROCK; rod.collisionFilter.mask = CAT.ROCK;
        Body.setPosition(head, { x: nx, y: plateY() });
        fitRod(); sim.headV = sim.headX === undefined || sim.headX < -200 ? 0 : nx - sim.headX; sim.headX = nx;
      }
      if (swBody) {                                                     // aiguillage : bascule après chaque roche passée sous le pivot
        const k = G.switch;
        for (const rock of sim.rocks) if (!rock.swDone && rock.body.position.y > k.y + 14) { rock.swDone = true; sim.swSide = -sim.swSide; }
        const goal = sim.swSide < 0 ? -Math.PI / 4 : -3 * Math.PI / 4, st = 5 * dt * TURBO;
        swAng += Math.max(-st, Math.min(st, goal - swAng));
        Body.setAngle(swBody, swAng); Body.setPosition(swBody, { x: k.x + Math.cos(swAng) * k.len / 2, y: k.y + Math.sin(swAng) * k.len / 2 });
        sim.swAng = swAng;
      }
      if (crossBody) {                                                  // croix : tourne en continu, entraîne les roches qui reposent sur un bras
        const k = G.cross, w = k.w / SLOW * Math.pow(1.05, state.lv.cross - 1) * Math.pow(1.05, techLv(state.tech, 'piston')) * k.dir * TURBO;
        crossAng += w * dt; Body.setAngle(crossBody, crossAng); sim.crossAng = crossAng;
        for (const rock of sim.rocks) {
          const q = rock.body.position, dx = q.x - k.x, dy = q.y - k.y, d = Math.hypot(dx, dy);
          if (d > k.r + rock.r + 3 || d < 8) continue;
          // distance au bras le plus proche (deux barres perpendiculaires, tournées de crossAng)
          const ca = Math.cos(crossAng), sa = Math.sin(crossAng), u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
          const near = Math.min(Math.abs(u), Math.abs(v));
          if (near > rock.r + 5) continue;
          const vx = -w * dy / 60, vy = w * dx / 60;                      // vitesse du bras à cet endroit (px par pas)
          Body.setVelocity(rock.body, { x: rock.body.velocity.x + (vx - rock.body.velocity.x) * .18, y: rock.body.velocity.y + (vy - rock.body.velocity.y) * .08 });
        }
      }
      if (trapL) {
        const k = G.trap, hw = (k.x1 - k.x0) / 2;
        trapT += dt;
        const inH = (t, r, q) => q.x > t.x0 - r.r && q.x < t.x1 + r.r && q.y > t.y - r.r - 2 && q.y < t.y + t.h + r.r + 2;
        const tShut = k.swap ? trapOpen(state.lv.trap) : (k.pulse ? pulseShut : trapShut)(state.lv.trap, state.tech);   // swap : la porte reste surtout ouverte (niveau 24)
        const tOpen = k.swap ? trapShut(state.lv.trap, state.tech) : (k.pulse ? pulseOpen : trapOpen)(state.lv.trap);
        // on ne referme pas sur une roche : on attend que le passage soit libre ; au bout de TRAP_FORCE s, on ferme quand même en poussant
        // les roches du passage du côté où elles sont déjà (20/12 : le flot de roches bloquait les trappes ouvertes)
        const inV = (r, q) => q.x > k.x - r.r - 2 && q.x < k.x + k.w + r.r + 2 && q.y > k.y0 - r.r && q.y < k.y1 + r.r;
        const shove = (t, vert) => { for (const r of sim.rocks) { const q = r.body.position;
          if (vert ? !inV(r, q) : !inH(t, r, q)) continue;
          if (vert) Body.setPosition(r.body, { x: q.x < t.x + t.w / 2 ? t.x - r.r - 1 : t.x + t.w + r.r + 1, y: q.y });
          else Body.setPosition(r.body, { x: q.x, y: q.y > t.y + t.h / 2 ? t.y + t.h + r.r + 1 : t.y - r.r - 1 });
        } };
        if (trapPhase === 0 && trapT >= tShut && tOpen > 0) {                // tOpen 0 (porte du 24 au bout) : reste dans cet état
          const busy = k.twin && sim.rocks.some(r => inH(k.twin, r, r.body.position));   // la jumelle va se fermer
          if (!busy || trapT >= tShut + TRAP_FORCE) { if (busy) shove(k.twin, false); trapPhase = 1; trapT = 0; }
        } else if (trapPhase === 1 && trapT >= tOpen && tShut > 0) {        // tShut 0 : améliorée au bout, elle reste ouverte
          const busy = sim.rocks.some(r => k.vertical ? inV(r, r.body.position) : inH(k, r, r.body.position));
          if (!busy || trapT >= tOpen + TRAP_FORCE) { if (busy) shove(k, k.vertical); trapPhase = 0; trapT = 0; }
        }
        sim.trapK = Math.max(0, Math.min(1, sim.trapK + (trapPhase ? 1 : -1) * dt / (k.pulse ? TRAP_MOVE / 2 : TRAP_MOVE)));
        if (k.vertical) {
          const hh = (k.y1 - k.y0) / 2, off = sim.trapK * hh;
          Body.setPosition(trapL, { x: k.x + k.w / 2, y: k.y0 + hh / 2 - off });
          Body.setPosition(trapR, { x: k.x + k.w / 2, y: k.y1 - hh / 2 + off });
        } else {
        const off = sim.trapK * hw;
        Body.setPosition(trapL, { x: k.x0 + hw / 2 - off, y: k.y + k.h / 2 });
        Body.setPosition(trapR, { x: k.x1 - hw / 2 + off, y: k.y + k.h / 2 });
        }
        if (twinL) {
          const t = k.twin, tw = (t.x1 - t.x0) / 2, off = (1 - sim.trapK) * tw;
          Body.setPosition(twinL, { x: t.x0 + tw / 2 - off, y: t.y + t.h / 2 });
          Body.setPosition(twinR, { x: t.x1 - tw / 2 + off, y: t.y + t.h / 2 });
        }
      }
      if (liftB) {
        const k = G.lift, mv = liftMove(state.lv.lift, state.tech), span = k.yBot - k.yTop, y0 = sim.liftY;
        liftT += dt;
        if (liftPhase === 0 && liftT >= LIFT_WAIT) { liftPhase = 1; liftT = 0; }
        else if (liftPhase === 1 && liftT >= mv) { liftPhase = 2; liftT = 0; }
        else if (liftPhase === 2 && liftT >= LIFT_HOLD) { liftPhase = 3; liftT = 0; }
        else if (liftPhase === 3 && liftT >= mv * .8) { liftPhase = 0; liftT = 0; }
        const f = liftPhase === 0 ? 0 : liftPhase === 2 ? 1 : liftPhase === 1 ? Math.min(1, liftT / mv) : 1 - Math.min(1, liftT / (mv * .8));
        const e = f * f * (3 - 2 * f), y = k.yBot - span * e, vy = y - y0;   // départ et arrivée en douceur
        sim.liftY = y; Body.setPosition(liftB, { x: (k.x0 + k.x1) / 2, y: y + 7 });
        // les roches posées sur le plateau montent avec lui (sinon il les traverserait) ; en haut, une petite poussée vers la sortie
        for (const rock of sim.rocks) {
          const q = rock.body.position, v = rock.body.velocity;
          if (q.x < k.x0 || q.x > k.x1 || q.y > y + 4 || q.y < y - rock.r * 2 - 40) continue;
          if (vy < 0 && q.y + rock.r > y - 8 && v.y > vy) Body.setVelocity(rock.body, { x: v.x, y: vy });
          if (liftPhase === 2) Body.setVelocity(rock.body, { x: v.x + (k.dir * 1.6 - v.x) * .12, y: rock.body.velocity.y });
        }
      }
      if (mushB) {
        const k = G.mush, ch = mushCharge(state.lv.mush, state.tech) * (k.chargeK || 1);   // chargeK : champignon plus rapide sur un niveau (moins de tas à faire sauter)
        mushT += dt; sim.mushK = Math.min(1, mushT / ch); sim.mushSquash = Math.max(0, sim.mushSquash - dt * 4);
        if (mushT >= ch) {
          const inPit = r => { const q = r.body.position; return q.x > k.x0 && q.x < k.x1 && q.y < k.y && q.y > k.apex; };
          const on = sim.rocks.some(r => inPit(r) && r.body.position.y + r.r > k.y - 8) ? sim.rocks.filter(inPit) : [];   // tout le tas saute d'un coup
          if (on.length) {
            /* lip (22/12) : tout le tas monte droit, à la même vitesse (en visant toutes le même point, les roches se rentraient dedans en
               l'air et retombaient : 19 % passaient), puis chaque roche file de côté dès qu'elle dépasse le bord du mur (voir plus bas). */
            if (k.lip) { const vy = jump({ x: k.tx, y: k.y - 14 }, k).y; for (const r of on) { r.fly = 1.6; Body.setVelocity(r.body, { x: 0, y: vy }); Body.setAngularVelocity(r.body, (rng() - .5) * .1); } }
            else for (const r of on) { const v = jump(r.body.position, k); Body.setVelocity(r.body, { x: v.x * (.97 + rng() * .06), y: v.y }); Body.setAngularVelocity(r.body, (rng() - .5) * .2); }
            mushT = 0; sim.mushSquash = 1; sim.events.push({ k: 'bounce', x: (k.x0 + k.x1) / 2, y: k.y });
          }
        }
      }
      if (mushB && G.mush.lip) {
        const k = G.mush, dir = Math.sign(k.tx - (k.x0 + k.x1) / 2);
        for (const r of sim.rocks) {
          if (!(r.fly > 0)) continue;
          r.fly -= dt; const q = r.body.position, v = r.body.velocity;
          if ((q.x - k.lip[0]) * dir > r.r || (v.y > 0 && q.y > k.lip[1])) { r.fly = 0; continue; }   // passée, ou retombée dans le puits
          Body.setVelocity(r.body, { x: q.y < k.lip[1] - r.r * .8 ? v.x + (dir * k.glide - v.x) * .25 : v.x * .8, y: v.y });
        }
      }
      for (const b of sim.bumpers) {                                   // champignon sauteur : une roche qui tombe sur le chapeau repart en l'air
        const k = b.k; b.squash = Math.max(0, b.squash - dt * 5);
        for (const r of sim.rocks) {
          const q = r.body.position, dx = q.x - k.x, dy = q.y - k.y, d = Math.hypot(dx, dy);
          if (dy > -2 || d > k.r + r.r + 2 || d < 1) continue;
          const v = r.body.velocity; if (v.x * dx + v.y * dy > 0) continue;   // déjà en train de repartir
          const nx = dx / d + (k.push || 0), ny = dy / d, n = Math.hypot(nx, ny), sp = k.v || 5.5;
          Body.setVelocity(r.body, { x: nx / n * sp, y: ny / n * sp }); b.squash = 1;
          sim.events.push({ k: 'bounce', x: k.x, y: k.y - k.r });
        }
      }
      // rouleaux (rotation visuelle)
      const om = Math.min(10, 1.4 + .5 * state.lv.crush);                            // vitesse visuelle : monte avec le Broyeur
      rollers.forEach((r, i) => { r.ang += om * dt * (i % 2 ? -1 : 1); });
      // aspiration : une roche qui touche une scie est tirée doucement vers le milieu, pour ne pas rester posée sur le côté
      sim.bites.length = 0;
      for (const rock of sim.rocks) {
        const p = rock.body.position;
        if (!inShaft(p.x) || p.y < G.crushY - G.rollerR - 60 || p.y > G.crushY + 4) continue;
        let near = false;
        G.sawX.forEach((sx, i) => {
          const dx = p.x - sx, dy = p.y - G.crushY, d = Math.hypot(dx, dy);
          if (d < G.rollerR + rock.r + 8) near = true;
          if (d < G.rollerR + rock.r * .95 + 1.5 && d > 1) sim.bites.push({ i, x: sx + dx / d * G.rollerR, y: G.crushY + dy / d * G.rollerR, nx: dx / d, ny: dy / d });
        });
        if (near) {
          const m = rock.body.mass, off = G.nipX - p.x;
          Body.applyForce(rock.body, p, { x: Math.max(-1, Math.min(1, off / 8)) * m * .0007, y: m * .0003 });
        }
      }

      /* Tapis roulants : une roche posée sur un tapis prend sa vitesse (le corps du tapis est sans friction, on pilote la roche) et roule. */
      for (const b of (G.belts || [])) {
        const target = b.dir * beltSpeed(state.lv[b.k || 'belt'], state.tech) / 60;
        for (const rock of sim.rocks) {
          const p = rock.body.position, gap = b.y - p.y;
          if (p.x < b.x0 - rock.r * .3 || p.x > b.x1 + rock.r * .3 || gap < rock.r * .8 || gap > rock.r * 1.12 + 3 || Math.abs(rock.body.velocity.y) > 1.5) continue;
          Body.setVelocity(rock.body, { x: rock.body.velocity.x + (target - rock.body.velocity.x) * .25, y: rock.body.velocity.y });
          Body.setAngularVelocity(rock.body, rock.body.angularVelocity + (target / rock.r - rock.body.angularVelocity) * .2);
        }
      }
      /* Toboggans : une roche posée sur la pente est entraînée vers le bas (au moins à la vitesse de la machine, jamais freinée). */
      for (const sl of (G.slopes || [])) {
        const L = Math.hypot(sl.x1 - sl.x0, sl.y1 - sl.y0), dx = (sl.x1 - sl.x0) / L, dy = (sl.y1 - sl.y0) / L;
        let nx = dy, ny = -dx; if (ny > 0) { nx = -nx; ny = -ny; }      // normale vers le haut
        const target = slopeSpeed(state.lv[sl.k || 'slope'], state.tech) / 60;
        for (const rock of sim.rocks) {
          const p = rock.body.position, rx = p.x - sl.x0, ry = p.y - sl.y0, along = rx * dx + ry * dy, h = rx * nx + ry * ny;
          if (along < -rock.r * .3 || along > L + rock.r * .3 || h < rock.r * .75 || h > rock.r * 1.15 + 3) continue;
          const v = rock.body.velocity, vpar = v.x * dx + v.y * dy;
          if (vpar >= target) continue;
          const dv = (target - vpar) * .25;
          Body.setVelocity(rock.body, { x: v.x + dx * dv, y: v.y + dy * dv });
          Body.setAngularVelocity(rock.body, rock.body.angularVelocity + ((dx > 0 ? 1 : -1) * (vpar + dv) / rock.r - rock.body.angularVelocity) * .2);
        }
      }
      /* Portail : ouvert, une roche qui touche A ressort en B (si B est libre), sans vitesse. Une lueur prévient avant l'ouverture. */
      if (G.portal) {
        const k = G.portal, op = portalOpen(state.lv.portal, state.tech), sh = portalShut(state.lv.portal, state.tech);
        sim.portalT = (sim.portalT || 0) + dt;
        if (sim.portalT >= op + sh) sim.portalT -= op + sh;
        sim.portalOn = sim.portalT >= sh; sim.portalGlow = sim.portalOn ? 1 : Math.max(0, 1 - (sh - sim.portalT) / .6);
        if (sim.portalOn) for (const rock of sim.rocks) {
          const p = rock.body.position;
          if (Math.hypot(p.x - k.ax, p.y - k.ay) > k.r) continue;
          if (sim.rocks.some(o => o !== rock && Math.hypot(o.body.position.x - k.bx, o.body.position.y - k.by) < k.r + o.r)) break;   // B occupé : on attend
          Body.setPosition(rock.body, { x: k.bx, y: k.by }); Body.setVelocity(rock.body, { x: 0, y: .5 }); Body.setAngularVelocity(rock.body, 0);
          sim.portalUses = (sim.portalUses || 0) + 1;
          sim.events.push({ k: 'portal', ax: k.ax, ay: k.ay, bx: k.bx, by: k.by });
          break;                                                         // une roche par pas : B a le temps de se libérer
        }
      }
      /* Ventilateur : dans la colonne d'air, une roche monte doucement ; tout en haut le courant la pousse de côté vers le toboggan. */
      sim.fanT = (sim.fanT || 0) + dt; sim.fansOff = [];
      for (const f of (G.fans || (G.fan ? [G.fan] : []))) {           // plusieurs ventilateurs possibles (niveau 24) ; f.pulse = [allumé, éteint] en secondes
        const off = f.pulse ? sim.fanT % (f.pulse[0] + f.pulse[1]) > f.pulse[0] : false; sim.fansOff.push(off);
        if (off) continue;
        const GR = engine.gravity.y * engine.gravity.scale * (1000 / 60) * (1000 / 60);   // gravité par pas : il faut la compenser pour que la roche monte
        const up = -fanSpeed(state.lv.fan, state.tech) / 60, T = up - 2 * GR;
        for (const rock of sim.rocks) {
          const p = rock.body.position, v = rock.body.velocity;
          if (f.side) {                                                  // ventilateur couché : souffle à l'horizontale (f.side = 1 vers la droite)
            if (p.x < f.x0 || p.x > f.x1 || p.y < f.y0 || p.y > f.y1 + rock.r) continue;
            Body.setVelocity(rock.body, { x: v.x + (f.side * -up * 2.4 - v.x) * .2, y: v.y - GR * (f.lift || .6) });   // il porte les roches (60 % de la gravité) et les pousse : sans ça, le frottement les gardait au sol
            continue;
          }
          if (p.x < f.x0 || p.x > f.x1 || p.y < f.y0 - rock.r || p.y > f.y1) continue;
          let vx = v.x * .93;
          if (p.y < f.y0 + 55) vx += (.8 - vx) * .08;                    // sommet de la colonne : dérive vers la droite
          Body.setVelocity(rock.body, { x: vx, y: p.y < f.y0 ? v.y : v.y + (T - v.y) * .5 });
        }
      }
      for (const rk of sim.rocks) rk.py = rk.body.position.y;
      Engine.update(engine, dt * 1000);
      if (sim.ring > 0) {                                               // portique x2 : une roche qui le traverse se dédouble
        for (const rk of sim.rocks.slice()) {
          const p = rk.body.position;
          if (!rk.dup && rk.py < G.ringY && p.y >= G.ringY && Math.abs(p.x - G.pipeX) < 36) {
            /* Les deux roches côte à côte, sans se chevaucher : une jumelle posée à 11 px de l'original l'enfonçait dans celui-ci, et la
               physique les repoussait si fort qu'elles étaient éjectées (vu avec le portique x2). */
            rk.dup = true; const gap = rk.r * 2 + 4, vy = rk.body.velocity.y;
            const c = makeRock(rk.tier, p.x + gap / 2, p.y, rk.shiny); c.dup = true;
            Body.setPosition(rk.body, { x: p.x - gap / 2, y: p.y });
            Body.setVelocity(rk.body, { x: -.15, y: vy }); Body.setVelocity(c.body, { x: .15, y: vy });
            Body.setAngularVelocity(rk.body, 0); Body.setAngularVelocity(c.body, 0);
            sim.events.push({ k: 'ring', x: p.x, y: G.ringY });
          }
        }
      }

      // roches : dégâts sur le broyeur, nettoyage des évadées
      const dps = crushDps(state.lv.crush);
      for (const rock of sim.rocks.slice()) {
        const p = rock.body.position;
        /* Une roche ne disparaît jamais (seul le broyeur la supprime) : si elle sort de la carte ou passe derrière la tête du piston,
           on la remet devant la tête, en l'air, au-dessus de la pile. Avant, ces roches étaient effacées (3 % des roches lâchées) et,
           comme le jeu repose sur des roches qui s'entrechoquent, il en tombait encore moins. */
        const lostRock = p.x < -20 || p.x > W + 20 || p.y > H + 20 || p.y < 100;
        const behindHead = G.hasPiston && (G.pdir > 0 ? p.x < G.xRet - 12 : p.x > G.xRet + 12) && p.y > G.pistonY - G.pistonH / 2 && p.y < G.shelfY + 5;   // coincée à hauteur de tige (posée dessus, elle est normale)
        /* Roche posée sur le piston (tige ou tête) : elle reste dessus. À l'aller, le piston l'emporte ; au retour, elle reste sur place
           et la tige se retire dessous : elle retombe alors devant la tête. Avant, elle glissait seule vers l'avant (demande du 16/12). */
        if (G.hasPiston && !lostRock && sim.headX !== undefined) {
          const f = G.pdir > 0 ? 1 : -1, rodTop = G.pistonY - G.pistonH / 2;
          const behind = f < 0 ? p.x > sim.headX - G.headW / 2 : p.x < sim.headX + G.headW / 2;
          const v = rock.body.velocity;
          if (behind && p.y < rodTop + 4 && p.y > rodTop - 80 && Math.abs(v.y) < 1) {   // posée (pas en train de tomber du tuyau)
            const hv = sim.headV || 0;
            Body.setVelocity(rock.body, { x: hv * f > 0 ? hv : 0, y: v.y }); continue; }
        }
        if (lostRock || behindHead) {
          const hx = sim.headX === undefined ? G.xRet : sim.headX;
          sim.relocated = (sim.relocated || 0) + 1; if (behindHead) sim.relocBehind = (sim.relocBehind || 0) + 1;
          if (!G.hasPiston) Body.setPosition(rock.body, { x: G.pipeX + (rng() - .5) * 14, y: G.spawnY });     // sans piston : elle repart du tuyau
          else Body.setPosition(rock.body, { x: G.pdir > 0 ? Math.min(G.shelfR - 30, hx + 30 + rng() * 20) : Math.max((G.shelfL || G.ledgeX) + 30, hx - 30 - rng() * 20), y: G.shelfY - 120 });
          Body.setVelocity(rock.body, { x: 0, y: 0 }); Body.setAngularVelocity(rock.body, 0);
          continue;
        }
        if (inShaft(p.x) && p.y > G.crushY - 62 && p.y < G.crushY + 6) {
          rock.hp -= dps * dt;
          if (rock.hp <= 0) crush(rock);
        }
      }
      // éclats : sorties de la carte, éclats coincés sur les rouleaux
      for (const s of sim.shards.slice()) {
        const p = s.body.position;
        if (p.y > H + 20 || p.x < -20 || p.x > W + 20) { removeShard(s); continue; }
        const sp = Math.hypot(s.body.velocity.x, s.body.velocity.y);
        if (p.y > G.crushY - G.rollerR - 6 && p.y < G.crushY + G.rollerR + 2 && sp < .15) {
          s.still += dt;
          if (s.still > .6) { Body.applyForce(s.body, p, { x: (rng() - .5) * .00008, y: 0 }); s.still = 0; }
        } else s.still = 0;
      }
      if (sim.shards.length > SHARD_MAX) mergeShards();
      tickRobots(dt);
      sim.shake = Math.max(0, sim.shake - dt);
    }

    sim.step = function (dt) {
      sim.acc += Math.min(dt, .25);
      let n = 0;
      while (sim.acc >= FIXED && n < 6) { tick(FIXED); sim.acc -= FIXED; n++; }
      if (n === 6) sim.acc = 0;
    };

    /* Achats. Le prix suit le niveau actuel ; renvoie false si impossible. */
    sim.canBuy = kind => !maxed(kind, state.lv[kind], state.tech) && state.money >= cost(kind, state.lv[kind], state.stage);
    sim.buy = function (kind) {
      if (!sim.canBuy(kind)) return false;
      state.money -= cost(kind, state.lv[kind], state.stage);
      state.lv[kind]++;
      if (kind === 'robot') refreshRobots();
      sim.events.push({ k: 'buy', kind });
      return true;
    };
    /* Niveau suivant : tout repart de zéro (argent, améliorations, roches, robots), sauf saphirs et technologies. */
    function enterStage() {
      state.done = false; state.progress = 0; state.earned = 0; state.sapRocks = 0;
      state.money = Math.round(25 * levelMult(state.stage) * techLv(state.tech, 'plan'));   // suit les prix du niveau (17/12 : 25 pièces fixes ne servaient à rien)
      state.lv = { ore: 1, piston: 1, belt: 1, belt2: 1, belt3: 1, belt4: 1, slope: 1, fan: 1, cross: 1, trap: 1, mush: 1, lift: 1, portal: 1, crush: 1, robot: 1 }; state.stock = 2;
      state.lv.robot += techLv(state.tech, 'start'); state.lv.crush += techLv(state.tech, 'startC'); state.lv.ore += techLv(state.tech, 'startP');   // ... Préparé(e)
      for (const r of sim.rocks) Composite.remove(world, r.body);
      for (const x of sim.shards) Composite.remove(world, x.body);
      sim.rocks.length = 0; sim.shards.length = 0; sim.robots.length = 0; sim.bites.length = 0;
      sim.visit = null; sim.nextVisit = VISIT_FIRST + rng() * 15; sim.ring = 0; sim.turbo = 0; TURBO = 1; sim.queue.length = 0;
      sim.slime = null; sim.nextSlime = SLIME_FIRST[0] + rng() * (SLIME_FIRST[1] - SLIME_FIRST[0]);
      sim.cool = 0; sim.hold = false; sim.cyc = 2 * pistonMove(1, state.tech) + HOLD; sim.mv = pistonMove(1, state.tech); sim.period = pistonPeriod(1, state.tech);
      const nl = levelOf(state.stage);
      if (nl !== curLevel) { applyLevel(nl); Body.setPosition(head, { x: G.hasPiston ? G.xRet : -300, y: plateY() }); fitRod(); sim.events.push({ k: 'layout', id: nl.id }); }
      refreshRobots();
      sim.events.push({ k: 'level', stage: state.stage });
    }
    sim.nextLevel = function () {
      if (!state.done || sim.replay || state.stage >= LEVELS.length) return false;   // après le dernier niveau : d'autres arrivent bientôt
      state.stage++; enterStage();
      return true;
    };
    /* Menu de test (bugs) : saute à n'importe quel niveau, argent illimité, réserve toujours pleine. Rien n'est sauvegardé : la page
       ne l'écrit plus et la sortie du mode test recharge la vraie sauvegarde. */
    /* Rejouer un niveau déjà atteint, pour le plaisir : il repart de zéro et ne rapporte rien (ni saphir, ni progression). La page
       n'écrit pas la sauvegarde pendant ce temps : la vraie partie reste telle quelle et revient au rechargement. */
    sim.replayStage = function (n) {
      sim.replay = true; state.stage = Math.max(1, Math.min(LEVELS.length, Math.floor(n))); enterStage();
    };
    sim.gotoStage = function (n) {
      sim.test = true; state.stage = Math.max(1, Math.floor(n)); enterStage(); state.money = 1e9;
    };
    sim.canBuyTech = id => { const t = TECH.find(x => x.id === id), L = techLv(state.tech, id); return !!t && L < t.max && techOpen(state.tech, id) && state.gems >= techCost(id, L + 1); };
    sim.buyTech = function (id) {
      if (!sim.canBuyTech(id)) return false;
      const L = techLv(state.tech, id) + 1; state.gems -= techCost(id, L); state.tech[id] = L;
      sim.events.push({ k: 'tech', id });
      return true;
    };
    return sim;
  }

  /* Chiffres affichés (22/12/2026) : tirés des vraies formules, hors bonus « machines x2 », pour que l'écran dise ce que fait le moteur
     (avant, l'écran comptait +5 % par niveau même là où la machine plafonnait : piston, monte-charge, champignon, portail). */
  const gain = (k, L, t) => { const keep = TURBO; TURBO = 1; let r;
    if (k === 'piston') r = pistonMove(1) / pistonMove(L, t);
    else if (k === 'lift') r = liftMove(1) / liftMove(L, t);
    else if (k === 'mush') r = mushCharge(1) / mushCharge(L, t);
    else if (k === 'crush') r = crushDps(L) / crushDps(1);
    else r = Math.pow(1.05, L - 1) * Math.pow(1.05, techLv(t, 'piston'));      // tapis, ventilateurs, croix : +5 % par niveau sans plafond
    TURBO = keep; return Math.round((r - 1) * 100); };
  const times = (k, L, t) => { const keep = TURBO; TURBO = 1; let r;          // [ouvert, fermé] en secondes
    if (k === 'portal') r = [portalOpen(L, t), portalShut(L, t)];
    else if (k === 'pulse') r = [pulseOpen(L), pulseShut(L, t)];
    else if (k === 'swap') r = [trapShut(L, t), trapOpen(L)];
    else r = [trapOpen(L), trapShut(L, t)];
    TURBO = keep; return r; };
  const API = {
    gain, times,
    W, H, G, LEVELS, levelOf, TIERS, TECH, BASE, GROW, GOAL1, levelMult, PISTON_MAX, SHINY_P, SHINY_MULT, VISIT_LIFE, RING_LIFE, TURBO_LIFE, COIN_GEMS, SLIME_EAT, SLIME_WAIT, SLIME_GAP, SLIME_FIRST, SAPH_P, SAPH_SURE, SLIME_IRIS_MULT, PAUSE, gemsFor, SHARD_MAX, SHARD_R,
    beltSpeed, slopeSpeed, fanSpeed, trapShut, trapOpen, pulseShut, pulseOpen, portalOpen, portalShut, mushCharge, liftMove, cost, maxed, pistonPeriod, pistonMove, REST, DROP_GAP, pipeCap, pipeReload, oreTier, oreMix, oreMix, oreMult, crushDps, rockHp, shardsPer, robotCount, robotSpeed, robotCap,
    stageGoal, shardValue, techLv, techCost, techOpen, AUTO_GAP, fmt, newState, sanitize, createGame
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RTG = API;
})(this);
