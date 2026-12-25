/* Timbres cachés : décors, cachettes et tirage (sans affichage, testé par Node). Page : timbres-caches.html. Fiche : docs/timbres-caches.md.
 * Coordonnées dans l'image du décor, de 0 à 1024. Une cachette : [x, y, taille, pose]
 *   pose 'p' : posé, y est le SOL (l'affichage remonte l'objet selon sa hauteur) ; 'f' : glissé dans le feuillage (les parties claires du
 *   décor passent devant) ; 'v' : accroché ou flottant. Pour 'f' et 'v', y est le milieu. Un timbre : [x, y, largeur, rotation en degrés]. */
(function () {
  'use strict';
  const COTE = 1024, PAR_IMAGE = 30, VISIBLES = 6;
  const OBJETS = ['Théière', 'Clé', 'Papillon', 'Montre', 'Bougie', 'Lunettes', 'Parapluie', 'Parchemin', 'Violon', 'Chapeau', 'Canard', 'Pomme',
    'Sablier', 'Couronne', 'Boussole', 'Escargot', 'Ourson', 'Photo', 'Fraise', 'Livre', 'Toupie', 'Cuillère', 'Cactus', 'Bouteille', 'Champi',
    'Cloche', 'Bille', 'Pigne', 'Coccinelle', 'Coquille', 'Bateau', 'Rose', 'Dé', 'Foulard', 'Tasse', 'Grenouille', 'Trompette', 'Ballon', 'Guitare',
    'Cadenas', 'Banane', 'Glace', 'Patin', 'Cerises', 'Loco', 'Fer', 'Poupée', 'Pinceau', 'Oiseau', 'Réveil', 'Ancre', 'Nœud pap', 'Casquette',
    'Étoile', 'Robot', 'Fromage', 'Trèfle', 'Pelote', 'Botte', 'Citrouille', 'Tournesol'];   // même ordre que tools/build-timbres-caches.py
  const TAILLE = { Parapluie: 1.3, Sablier: 1.2, Ourson: 1.2, Violon: 1.15, 'Cuillère': 1.15, Bouteille: 1.15, Guitare: 1.25, Pinceau: 1.25, Bougie: 1.1, Glace: 1.1,
    Bille: .72, Coccinelle: .78, 'Dé': .8, Pomme: .88, 'Trèfle': .88, Pelote: .88, Citrouille: .9, Fraise: .88 };   // objets longs agrandis, objets ronds réduits
  const DECORS = [
    { cle: 'serre', nom: 'La serre aux orchidées',
      caches: [[250, 590, 40, 'p'], [345, 588, 36, 'p'], [150, 614, 38, 'p'], [430, 684, 40, 'p'], [588, 646, 28, 'p'], [500, 770, 44, 'p'], [420, 840, 46, 'p'], [560, 880, 48, 'p'], [370, 940, 50, 'p'],
        [610, 985, 52, 'p'], [480, 1005, 52, 'p'], [700, 905, 46, 'p'], [640, 830, 42, 'p'], [830, 890, 46, 'p'], [760, 985, 48, 'p'], [850, 1014, 46, 'p'], [715, 656, 30, 'p'], [862, 768, 34, 'p'],
        [925, 800, 34, 'p'], [692, 686, 34, 'p'], [610, 614, 28, 'p'], [160, 888, 36, 'p'], [852, 566, 30, 'p'], [45, 28, 42, 'f'], [130, 30, 42, 'f'], [172, 92, 42, 'f'], [95, 118, 40, 'f'],
        [225, 45, 40, 'f'], [35, 205, 44, 'f'], [22, 352, 38, 'f'], [400, 350, 42, 'f'], [448, 400, 40, 'f'], [395, 440, 40, 'f'], [385, 300, 32, 'f'], [457, 287, 32, 'f'], [570, 345, 34, 'f'],
        [625, 297, 32, 'f'], [517, 282, 30, 'f'], [300, 180, 38, 'v'], [400, 150, 36, 'v'], [235, 225, 38, 'v'], [330, 232, 36, 'v'], [270, 310, 36, 'v'], [125, 520, 38, 'f'], [182, 545, 34, 'f'],
        [785, 150, 40, 'v'], [815, 290, 38, 'v'], [690, 225, 34, 'v'], [960, 110, 40, 'v'], [800, 465, 42, 'f'], [760, 420, 38, 'f'], [910, 450, 44, 'f'], [985, 370, 42, 'f'], [985, 520, 40, 'f'],
        [735, 590, 38, 'f'], [990, 612, 36, 'f'], [270, 700, 46, 'f'], [335, 745, 42, 'f'], [400, 612, 42, 'f'], [455, 572, 38, 'f'], [40, 740, 50, 'f'], [25, 890, 50, 'f'], [150, 690, 44, 'f'],
        [125, 790, 40, 'f'], [380, 695, 34, 'f'], [565, 500, 42, 'f'], [700, 745, 34, 'f'], [940, 690, 38, 'f'], [990, 800, 48, 'f'], [100, 1000, 44, 'f'], [650, 612, 34, 'f'], [610, 690, 32, 'f']],
      timbres: [[118, 955, 27, -3], [882, 238, 27, -14], [655, 716, 24, 8], [478, 606, 23, 0], [950, 935, 28, -4]] },
    { cle: 'recif', nom: 'Le récif du vieux voilier',
      caches: [[90, 35, 42, 'f'], [60, 240, 42, 'f'], [105, 365, 44, 'f'], [40, 425, 42, 'f'], [200, 170, 38, 'f'], [208, 265, 40, 'f'], [180, 560, 46, 'f'], [230, 500, 44, 'f'], [265, 575, 42, 'f'],
        [205, 640, 42, 'f'], [270, 645, 34, 'f'], [330, 540, 42, 'f'], [370, 600, 40, 'f'], [290, 440, 36, 'f'], [40, 720, 46, 'f'], [85, 765, 42, 'f'], [340, 700, 44, 'f'], [395, 765, 42, 'f'],
        [208, 775, 40, 'f'], [480, 735, 42, 'f'], [525, 775, 38, 'f'], [565, 845, 38, 'f'], [485, 885, 38, 'f'], [645, 868, 38, 'f'], [525, 830, 34, 'f'], [400, 652, 34, 'f'], [445, 638, 32, 'f'],
        [715, 820, 42, 'f'], [760, 785, 40, 'f'], [805, 805, 38, 'f'], [780, 578, 38, 'f'], [860, 548, 40, 'f'], [905, 385, 42, 'f'], [885, 460, 38, 'f'], [985, 485, 42, 'f'], [945, 365, 34, 'f'],
        [1000, 60, 40, 'f'], [960, 255, 42, 'f'], [1000, 295, 38, 'f'], [985, 640, 42, 'f'], [885, 862, 40, 'f'], [1000, 778, 42, 'f'], [880, 812, 42, 'f'], [45, 895, 46, 'f'], [130, 895, 46, 'f'],
        [110, 985, 46, 'f'], [390, 905, 44, 'f'], [425, 965, 44, 'f'], [352, 850, 40, 'f'], [292, 775, 38, 'f'], [700, 1000, 42, 'f'], [600, 985, 42, 'f'], [935, 985, 48, 'f'], [770, 990, 38, 'f'],
        [45, 610, 38, 'f'], [245, 82, 36, 'p'], [440, 64, 36, 'p'], [600, 442, 34, 'p'], [430, 498, 34, 'p'], [610, 835, 36, 'p'], [565, 800, 32, 'p'], [505, 655, 38, 'p'], [335, 330, 34, 'v'],
        [560, 110, 34, 'v'], [690, 130, 36, 'v'], [150, 130, 34, 'v'], [930, 640, 38, 'v'], [960, 430, 36, 'v'], [440, 705, 36, 'v'], [900, 930, 40, 'v'], [535, 940, 38, 'v'], [235, 870, 42, 'v']],
      timbres: [[735, 900, 26, -9], [655, 452, 24, -20], [438, 372, 25, 8], [802, 655, 25, -10], [590, 752, 22, 0]] },
    { cle: 'biblio', nom: 'La bibliothèque de minuit',
      caches: [[60, 738, 40, 'p'], [108, 738, 38, 'p'], [70, 663, 36, 'p'], [88, 612, 34, 'p'], [185, 745, 34, 'p'], [225, 650, 30, 'p'], [60, 858, 44, 'p'], [790, 742, 34, 'p'], [865, 742, 34, 'p'],
        [985, 735, 38, 'p'], [800, 690, 30, 'p'], [870, 682, 32, 'p'], [960, 628, 36, 'p'], [960, 864, 42, 'p'], [455, 740, 30, 'p'], [520, 738, 30, 'p'], [600, 768, 34, 'p'], [345, 824, 36, 'p'],
        [712, 826, 34, 'p'], [842, 886, 34, 'p'], [668, 856, 38, 'p'], [420, 810, 28, 'p'], [605, 810, 28, 'p'], [752, 848, 40, 'p'], [440, 890, 42, 'p'], [590, 925, 44, 'p'], [430, 965, 48, 'p'],
        [520, 1005, 52, 'p'], [620, 990, 50, 'p'], [740, 990, 48, 'p'], [270, 985, 46, 'p'], [480, 825, 32, 'p'], [470, 312, 34, 'p'], [570, 310, 34, 'p'], [452, 506, 28, 'p'], [588, 506, 28, 'p'],
        [30, 60, 46, 'f'], [25, 180, 46, 'f'], [50, 250, 42, 'f'], [205, 60, 42, 'f'], [215, 125, 38, 'f'], [285, 50, 42, 'f'], [270, 110, 40, 'f'], [830, 30, 44, 'f'], [812, 85, 36, 'f'],
        [690, 110, 38, 'f'], [730, 200, 38, 'f'], [365, 240, 36, 'f'], [320, 190, 36, 'f'], [430, 255, 36, 'f'], [605, 250, 36, 'f'], [690, 310, 36, 'f'], [370, 510, 34, 'f'], [310, 450, 32, 'f'],
        [270, 310, 32, 'f'], [770, 320, 36, 'f'], [705, 430, 32, 'f'], [590, 705, 34, 'f'], [285, 775, 34, 'f'], [115, 900, 44, 'f'], [150, 955, 44, 'f'], [895, 870, 44, 'f'], [930, 930, 44, 'f'],
        [915, 815, 36, 'f'], [135, 815, 38, 'f'], [170, 385, 34, 'v'], [60, 340, 38, 'v'], [80, 470, 38, 'v'], [230, 240, 34, 'v'], [130, 160, 36, 'v'], [870, 350, 38, 'v'], [960, 420, 38, 'v'],
        [880, 210, 36, 'v'], [970, 80, 38, 'v'], [810, 470, 34, 'v'], [760, 560, 30, 'v'], [340, 630, 28, 'v'], [200, 560, 32, 'v']],
      timbres: [[500, 775, 23, 0], [95, 700, 25, 2], [950, 692, 25, -3], [515, 868, 25, 6], [795, 795, 27, 12]] }
  ];
  function alea(graine) { let v = graine >>> 0; return () => (v = (Math.imul(v, 1664525) + 1013904223) >>> 0) / 4294967296; }
  function melange(t, R) { t = t.slice(); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }
  const milieu = c => c[3] === 'p' ? c[1] - c[2] / 2 : c[1];
  /* Tirage d'un décor pour un tour donné : toujours le même (on peut fermer et revenir), différent d'un tour à l'autre.
   * Les objets défilent d'un décor au suivant dans un paquet mélangé à chaque tour : deux décors de suite n'ont aucun objet en commun, ou presque.
   * Une cachette trop près du timbre choisi est laissée vide, pour que rien ne le recouvre. */
  function tirage(tour, n) {
    const D = DECORS[n], R = alea(tour * 7919 + n * 104729 + 17); R(); R();
    const paquet = melange(OBJETS.map((_, i) => i), alea(tour * 6151 + 3)), t = D.timbres[Math.floor(R() * 997 + tour) % D.timbres.length];
    const ordre = melange([...Array(PAR_IMAGE).keys()].map(i => paquet[(n * PAR_IMAGE + i) % paquet.length]), R);
    const lieux = melange(D.caches.filter(c => Math.hypot(c[0] - t[0], milieu(c) - t[1]) >= (c[2] + t[2]) * .6), R), objets = [];
    for (let i = 0; i < PAR_IMAGE; i++) {
      const o = ordre[i], [x, y, taille, pose] = lieux[i];
      objets.push({ o, x, y, t: taille * (TAILLE[OBJETS[o]] || 1), pose, r: pose === 'p' ? 0 : (R() - .5) * .7 });
    }
    return { objets, timbre: { x: t[0], y: t[1], t: t[2], r: t[3] * Math.PI / 180 } };
  }
  /* Les 6 cases de la liste : l'objet trouvé laisse sa case au suivant. Rend 6 indices d'objets, -1 pour une case vide. */
  function cases(faits) {
    const c = [...Array(VISIBLES).keys()]; let suite = VISIBLES;
    for (const f of faits) { const k = c.indexOf(f); if (k >= 0) c[k] = suite < PAR_IMAGE ? suite++ : -1; }
    return c;
  }
  /* Objet touché au point (x, y), avec une marge pour le doigt : le plus proche de ceux qui restent, ou -1. */
  function touche(liste, faits, x, y, marge) {
    let mieux = -1, d0 = Infinity;
    liste.forEach((q, i) => { if (faits.includes(i)) return; const d = Math.hypot(q.x - x, q.y - y); if (d <= Math.max(q.t * .55, marge) && d < d0) { d0 = d; mieux = i; } });
    return mieux;
  }
  const T = { COTE, PAR_IMAGE, VISIBLES, OBJETS, DECORS, tirage, cases, touche, milieu, alea };
  if (typeof window !== 'undefined') window.Timbres = T;
  if (typeof module !== 'undefined') module.exports = T;
})();
