/* Timbres cachés : décors, cachettes et tirage (sans affichage, testé par Node). Page : timbres-caches.html. Fiche : docs/timbres-caches.md.
 * Coordonnées dans l'image du décor, de 0 à 1024. Une cachette : [x, y, taille, pose, rotation en degrés]
 *   pose 'p' : posé (ombre dessous) ; 'f' : glissé dans le feuillage (les feuilles claires passent devant) ; 'v' : accroché ou flottant. */
(function () {
  'use strict';
  const COTE = 1024, PAR_IMAGE = 6;
  const OBJETS = ['Théière', 'Clé', 'Papillon', 'Montre', 'Bougie', 'Lunettes', 'Parapluie', 'Parchemin', 'Violon', 'Chapeau', 'Canard', 'Pomme',
    'Sablier', 'Couronne', 'Boussole', 'Escargot', 'Ourson', 'Photo'];   // même ordre que tools/build-timbres-caches.py
  const GROSSIR = { 6: 1.3, 12: 1.15, 16: 1.15 };                       // objets tout en longueur : agrandis pour rester visibles
  const DECORS = [
    { cle: 'serre', nom: 'La serre aux orchidées',
      caches: [[118, 62, 62, 'f', 10], [418, 372, 58, 'f', -8], [318, 578, 50, 'p', 0], [292, 742, 62, 'f', 12], [930, 470, 58, 'f', -10], [692, 664, 48, 'p', 0], [742, 612, 54, 'f', 8],
        [345, 222, 54, 'v', -15], [42, 760, 66, 'f', 0], [858, 905, 62, 'p', 0], [848, 1000, 58, 'p', 0], [578, 508, 50, 'f', 6], [975, 690, 60, 'f', -14], [230, 1000, 62, 'p', 0], [170, 552, 50, 'f', 0], [800, 210, 54, 'v', 12]],
      timbres: [[118, 948, 64, -5], [893, 236, 66, -4], [668, 712, 54, 6], [497, 610, 54, 0], [780, 660, 50, 3]] },
    { cle: 'recif', nom: 'Le récif du vieux voilier',
      caches: [[212, 585, 62, 'f', 10], [345, 725, 60, 'f', -12], [70, 740, 62, 'f', 0], [505, 760, 56, 'f', 14], [755, 800, 58, 'f', -8], [960, 640, 58, 'f', 10], [885, 890, 58, 'f', 0],
        [620, 400, 52, 'v', -18], [330, 545, 52, 'f', 8], [790, 588, 48, 'f', 0], [90, 480, 56, 'v', 15], [670, 985, 60, 'f', -6], [300, 975, 62, 'f', 12], [985, 255, 56, 'f', -10], [560, 690, 48, 'p', 0], [455, 100, 52, 'v', 10]],
      timbres: [[780, 905, 56, -10], [640, 480, 56, 10], [440, 385, 58, -6], [800, 672, 52, -8], [180, 390, 58, 28]] },
    { cle: 'biblio', nom: 'La bibliothèque de minuit',
      caches: [[45, 250, 64, 'f', 0], [120, 905, 62, 'f', 8], [350, 818, 44, 'p', 0], [690, 815, 44, 'p', 0], [915, 880, 64, 'f', -8], [820, 60, 58, 'f', 12], [310, 850, 56, 'p', -6],
        [735, 850, 56, 'p', 6], [540, 965, 60, 'p', 14], [365, 270, 50, 'f', 0], [510, 735, 42, 'p', 0], [270, 90, 56, 'f', -10], [590, 715, 46, 'f', 0], [280, 760, 48, 'p', 0], [765, 745, 52, 'p', 0], [685, 235, 50, 'f', 8], [45, 915, 54, 'p', 0]],
      timbres: [[498, 768, 46, 0], [215, 435, 50, 4], [830, 790, 54, 10], [465, 890, 58, 14], [945, 215, 56, -7]] }
  ];
  function alea(graine) { let v = graine >>> 0; return () => (v = (Math.imul(v, 1664525) + 1013904223) >>> 0) / 4294967296; }
  function melange(t, R) { t = t.slice(); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }
  /* Tirage d'un décor pour un tour donné : toujours le même (on peut fermer et revenir), différent d'un tour à l'autre.
   * Les objets sont distribués sur tout le tour : chacun sort une seule fois en trois timbres. */
  function tirage(tour, n) {
    const D = DECORS[n], R = alea(tour * 7919 + n * 104729 + 17); R(); R();
    const objets = melange(OBJETS.map((_, i) => i), alea(tour * 6151 + 3)).slice(n * PAR_IMAGE, (n + 1) * PAR_IMAGE);
    const lieux = melange(D.caches, R).slice(0, PAR_IMAGE), t = D.timbres[Math.floor(R() * 997 + tour) % D.timbres.length];
    return { objets: objets.map((o, i) => { const [x, y, taille, pose, rot] = lieux[i]; return { o, x, y, t: taille * (GROSSIR[o] || 1), pose, r: (pose === 'p' ? rot : rot + (R() - .5) * 24) * Math.PI / 180 }; }),
      timbre: { x: t[0], y: t[1], t: t[2], r: t[3] * Math.PI / 180 } };
  }
  /* Objet touché au point (x, y), avec une marge pour le doigt : le plus proche de ceux qui restent, ou -1. */
  function touche(liste, faits, x, y, marge) {
    let mieux = -1, d0 = Infinity;
    liste.forEach((q, i) => { if (faits.includes(i)) return; const d = Math.hypot(q.x - x, q.y - y); if (d <= Math.max(q.t * .55, marge) && d < d0) { d0 = d; mieux = i; } });
    return mieux;
  }
  const T = { COTE, PAR_IMAGE, OBJETS, DECORS, tirage, touche, alea };
  if (typeof window !== 'undefined') window.Timbres = T;
  if (typeof module !== 'undefined') module.exports = T;
})();
