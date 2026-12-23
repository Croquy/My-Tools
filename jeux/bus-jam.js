/* Bus Jam : règles et générateur de niveaux, sans affichage (la page est bus-jam.html). Fiche : docs/bus-jam.md.
 * Chargé par la page (window.BusJam) et par les tests (require).
 *
 * Niveau  { n, L, H, places, sol:[0|1 par case], arbres:[case…], bus:[{x,y,dir,len,cap,ani,mys}], file:[{a,k}], ordre:[n° de bus…] }
 *         x,y = case la plus en haut à gauche ; dir : 0 haut, 1 droite, 2 bas, 3 gauche ; ordre = une solution connue.
 * Passager k : 0 seul, 1 duo (deux places d'un coup), 2 timide (ne monte que dans un bus vide).
 * État    { gone, arret:[{b,n}|null…], q }   jamais modifié sur place : jouer() en rend un nouveau, donc « Annuler » = garder les anciens. */
(function () {
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  function alea(graine) {               // mulberry32 : bien mélangé même pour des graines voisines
    var a = graine >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function cases(niv, b) { var r = [], v = b.dir % 2 === 0; for (var i = 0; i < b.len; i++) r.push((b.y + (v ? i : 0)) * niv.L + b.x + (v ? 0 : i)); return r; }
  function trajet(niv, b) {             // cases à traverser entre l'avant du bus et le bord du parking
    var x = b.x + (b.dir === 1 ? b.len - 1 : 0) + DX[b.dir], y = b.y + (b.dir === 2 ? b.len - 1 : 0) + DY[b.dir], r = [];
    while (x >= 0 && y >= 0 && x < niv.L && y < niv.H) { r.push(y * niv.L + x); x += DX[b.dir]; y += DY[b.dir]; }
    return r;
  }
  function prepare(niv) {               // pour chaque bus, le masque de ceux qui lui barrent la route
    var occ = {}; niv.bus.forEach(function (b, i) { cases(niv, b).forEach(function (c) { occ[c] = i; }); });
    niv.barre = niv.bus.map(function (b) { var m = 0; trajet(niv, b).forEach(function (c) { if (c in occ) m |= 1 << occ[c]; }); return m; });
    niv.tous = niv.bus.length === 31 ? 0x7fffffff : (1 << niv.bus.length) - 1;
    return niv;
  }
  function debut(niv) { var a = []; for (var i = 0; i < niv.places; i++) a.push(null); return { gone: 0, arret: a, q: 0 }; }
  function sorti(e, i) { return !!(e.gone & (1 << i)); }
  function libre(niv, e, i) { return !sorti(e, i) && !(niv.barre[i] & ~e.gone); }
  function bloqueur(niv, e, i) {        // le premier bus rencontré, et le nombre de cases avant lui
    var occ = {}, t = trajet(niv, niv.bus[i]);
    niv.bus.forEach(function (b, j) { if (!sorti(e, j)) cases(niv, b).forEach(function (c) { occ[c] = j; }); });
    for (var k = 0; k < t.length; k++) if (t[k] in occ) return { b: occ[t[k]], d: k };
    return null;
  }
  function placeLibre(e) { return e.arret.indexOf(null); }
  function accueille(niv, s, p) {       // ce bus à l'arrêt accepte-t-il ce passager ?
    if (!s || niv.bus[s.b].ani !== p.a) return false;
    if (p.k === 2) return s.n === 0;
    return s.n + (p.k === 1 ? 2 : 1) <= niv.bus[s.b].cap;
  }
  // La file monte tant que le premier passager trouve un bus. Deux bus conviennent : le plus rempli d'abord, puis le plus à gauche.
  function embarque(niv, e, ev) {
    while (e.q < niv.file.length) {
      var p = niv.file[e.q], m = -1;
      for (var i = 0; i < e.arret.length; i++) if (accueille(niv, e.arret[i], p) && (m < 0 || e.arret[i].n > e.arret[m].n)) m = i;
      if (m < 0) break;
      var s = e.arret[m] = { b: e.arret[m].b, n: e.arret[m].n + (p.k === 1 ? 2 : 1) };
      if (ev) ev.push({ t: 'monte', q: e.q, s: m, b: s.b, n: s.n });
      e.q++;
      if (s.n === niv.bus[s.b].cap) { e.arret[m] = null; if (ev) ev.push({ t: 'part', s: m, b: s.b }); }
    }
    return e;
  }
  function jouer(niv, e, i, ev) {
    var s = placeLibre(e);
    if (s < 0 || !libre(niv, e, i)) return null;
    var f = { gone: e.gone | (1 << i), arret: e.arret.slice(), q: e.q };
    f.arret[s] = { b: i, n: 0 };
    if (ev) ev.push({ t: 'arrive', s: s, b: i });
    return embarque(niv, f, ev);
  }
  function placeEnPlus(e) { return { gone: e.gone, arret: e.arret.concat(null), q: e.q }; }
  function gagne(niv, e) { return e.q === niv.file.length; }
  function coince(niv, e) { return !gagne(niv, e) && (placeLibre(e) < 0 || e.gone === niv.tous); }

  // Cherche une solution depuis un état. Rend la liste des bus, null si c'est impossible, undefined si on n'a pas fini de chercher.
  function resoudre(niv, e, budget) {
    var vus = new Set(), reste = budget || 20000, coups = [], fini = true;
    function cle(e) { return e.gone + '|' + e.q + '|' + e.arret.map(function (s) { return s ? s.b * 16 + s.n : -1; }).sort().join(); }
    function va(e) {
      if (gagne(niv, e)) return true;
      if (coince(niv, e)) return false;
      if (--reste < 0) { fini = false; return false; }
      var c = cle(e); if (vus.has(c)) return false; vus.add(c);
      var l = [];
      for (var i = 0; i < niv.bus.length; i++) if (libre(niv, e, i)) l.push([rang(niv, e, niv.bus[i].ani), i]);
      l.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      for (var k = 0; k < l.length; k++) {
        coups.push(l[k][1]); if (va(jouer(niv, e, l[k][1]))) return true; coups.pop();
        if (reste < 0) return false;
      }
      return false;
    }
    return va(e) ? coups : fini ? null : undefined;
  }
  function rang(niv, e, ani) { for (var i = e.q; i < niv.file.length; i++) if (niv.file[i].a === ani) return i - e.q; return 999; }

  // Joueur « moyen » : sort souvent un bus attendu bientôt, parfois n'importe lequel. Son taux de réussite mesure la difficulté.
  function facilite(niv, essais, R) {
    var g = 0;
    for (var t = 0; t < essais; t++) {
      var e = debut(niv);
      while (!gagne(niv, e) && !coince(niv, e)) {
        var l = [], best = -1, br = 1e9;
        for (var i = 0; i < niv.bus.length; i++) if (libre(niv, e, i)) { l.push(i); var r = rang(niv, e, niv.bus[i].ani); if (r < br) { br = r; best = i; } }
        e = jouer(niv, e, R() < .8 && br < 8 ? best : l[Math.floor(R() * l.length)]);
      }
      if (gagne(niv, e)) g++;
    }
    return g / essais;
  }

  /* ---------- Générateur ---------- */
  // Parkings en forme de dessin (# = place de parking ; ailleurs on roule mais on ne se gare pas).
  var FORMES = {
    carre: ['######', '######', '######', '######', '######', '######'],
    rond: ['.#####.', '#######', '#######', '#######', '#######', '#######', '.#####.'],
    coeur: ['.##.##.', '#######', '#######', '#######', '#######', '.#####.', '..###..', '..###..'],
    fleur: ['..###..', '..###..', '#######', '#######', '#######', '..###..', '..###..'],
    anneau: ['#######', '#######', '##...##', '##...##', '##...##', '#######', '#######'],
    chat: ['##...##', '##...##', '#######', '#######', '#######', '#######', '.#####.'],
    papillon: ['###.###', '#######', '#######', '.#####.', '.#####.', '#######', '#######', '###.###'],
    lune: ['..#####', '.#####.', '####...', '####...', '####...', '####...', '.#####.', '..#####'],
    champignon: ['..####..', '.######.', '########', '########', '########', '..####..', '..####..', '..####..'],
    sapin: ['...##...', '..####..', '..####..', '.######.', '.######.', '########', '########', '...##...', '...##...'],
    poisson: ['##..###.', '##.#####', '########', '########', '########', '##.#####', '##..###.'],
    grand: ['#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######'],
    couronne: ['##.##.##', '##.##.##', '########', '########', '########', '########', '########'],
    fusee: ['..###..', '..###..', '.#####.', '.#####.', '.#####.', '#######', '#######', '##.#.##']
  };
  // Un décor tous les 10 niveaux ; la forme change à chaque niveau.
  var SUITE = ['carre', 'rond', 'fleur', 'coeur', 'chat', 'anneau', 'papillon', 'lune', 'fusee', 'grand',
    'champignon', 'coeur', 'couronne', 'rond', 'poisson', 'fleur', 'sapin', 'chat', 'anneau', 'papillon',
    'poisson', 'lune', 'grand', 'fusee', 'couronne', 'coeur', 'champignon', 'papillon', 'sapin', 'poisson',
    'anneau', 'couronne', 'chat', 'champignon', 'lune', 'grand', 'fleur', 'poisson', 'sapin', 'couronne'];
  var NB = SUITE.length;
  function reglages(n) {                // n commence à 1
    var dur = n % 10 === 0, repos = n > 10 && n % 10 === 1;
    return {
      forme: SUITE[(n - 1) % NB],
      bus: n === 1 ? 6 : n === 2 ? 9 : n === 3 ? 12 : 30,
      anis: Math.min(8, n < 3 ? 3 : n < 7 ? 4 : n < 13 ? 5 : n < 22 ? 6 : n < 32 ? 7 : 8),
      places: n < 4 ? 5 : n < 24 ? 4 + (n % 3 === 0 ? 1 : 0) : 4,
      duo: n < 6 ? 0 : n === 6 ? .3 : .12 + .1 * (n % 3 === 0),
      timide: n < 12 ? 0 : n === 12 ? .5 : n % 2 ? .35 : .15,
      mys: n < 18 ? 0 : n % 2 === 0 ? .25 : 0,
      arbres: n < 9 ? 0 : n % 4 === 1 ? 2 : 0,
      melange: Math.min(1, n / 25),
      // part de parties gagnées par le joueur « moyen » qu'on vise : descend, avec une bosse tous les 10 niveaux et un répit après
      cible: n < 4 ? .97 : Math.max(.12, .92 - n * .02 - (dur ? .15 : 0) + (repos ? .2 : 0))
    };
  }
  function tente(n, graine) {
    var R = alea(graine * 7919 + n * 104729), g = reglages(n), F = FORMES[g.forme], niv = { n: n, L: F[0].length, H: F.length, places: g.places, forme: g.forme, sol: [], arbres: [], bus: [], file: [], ordre: [] };
    var ent = function (k) { return Math.floor(R() * k); }, pris = {}, i, k;
    F.join('').split('').forEach(function (c) { niv.sol.push(c === '#' ? 1 : 0); });
    for (i = 0; i < g.arbres; i++) { k = ent(niv.sol.length); if (niv.sol[k] && !pris[k]) { pris[k] = 1; niv.arbres.push(k); } }
    // Pose à l'envers : le dernier posé partira le premier. Chaque bus posé a sa sortie libre parmi ceux déjà là, donc le parking se vide toujours.
    var cx = (niv.L - 1) / 2, cy = (niv.H - 1) / 2, sorties = {};
    while (niv.bus.length < Math.min(30, g.bus)) {
      var best = null, bs = 1e9;
      for (var dir = 0; dir < 4; dir++) for (var len = 2; len <= 3; len++) for (var y = 0; y < niv.H; y++) for (var x = 0; x < niv.L; x++) {
        var b = { x: x, y: y, dir: dir, len: len }, v = dir % 2 === 0;
        if (x + (v ? 1 : len) > niv.L || y + (v ? len : 1) > niv.H) continue;
        var c = cases(niv, b), ok = true, gene = 0;
        for (i = 0; i < len; i++) { if (!niv.sol[c[i]] || pris[c[i]]) ok = false; if (sorties[c[i]]) gene++; }
        if (!ok || trajet(niv, b).some(function (t) { return pris[t]; })) continue;
        var s = Math.hypot(x + (v ? 0 : (len - 1) / 2) - cx, y + (v ? (len - 1) / 2 : 0) - cy) - gene * .5 * g.melange + R() * 2.2 - (len === 3 ? .3 : 0);
        if (s < bs) { bs = s; best = b; }
      }
      if (!best) break;
      cases(niv, best).forEach(function (c) { pris[c] = 1; });
      trajet(niv, best).forEach(function (c) { sorties[c] = 1; });
      best.cap = best.len * 2; niv.bus.push(best);
    }
    niv.bus.reverse();
    // Animaux : tirés parmi les 8, répartis à peu près également.
    var tir = [0, 1, 2, 3, 4, 5, 6, 7], sac = [];
    for (i = 7; i > 0; i--) { k = ent(i + 1); var t = tir[i]; tir[i] = tir[k]; tir[k] = t; }
    tir = tir.slice(0, g.anis);
    niv.bus.forEach(function (b) { if (!sac.length) sac = tir.slice(); b.ani = sac.splice(ent(sac.length), 1)[0]; });
    prepare(niv);
    niv.bus.forEach(function (b, i) { b.mys = !!niv.barre[i] && R() < g.mys; });
    // Une solution au hasard, puis la file écrite pour elle.
    var gone = 0;
    while (niv.ordre.length < niv.bus.length) {
      var l = []; for (i = 0; i < niv.bus.length; i++) if (!(gone & (1 << i)) && !(niv.barre[i] & ~gone)) l.push(i);
      k = l[ent(l.length)]; gone |= 1 << k; niv.ordre.push(k);
    }
    var la = [], suiv = 0, maxi = Math.max(2, Math.round(1.5 + g.melange * (g.places - 1.5)));
    while (suiv < niv.ordre.length || la.length) {
      if (suiv < niv.ordre.length && (!la.length || (la.length < maxi && R() < .3 + .3 * g.melange))) { k = niv.ordre[suiv++]; la.push({ b: k, n: 0 }); continue; }
      var o = la[ent(la.length)], cap = niv.bus[o.b].cap, serie = 1 + ent(3);
      while (serie-- && o.n < cap) {
        var kind = !o.n && R() < g.timide ? 2 : cap - o.n >= 2 && R() < g.duo ? 1 : 0;
        niv.file.push({ a: niv.bus[o.b].ani, k: kind }); o.n += kind === 1 ? 2 : 1;
      }
      if (o.n >= cap) la.splice(la.indexOf(o), 1);
    }
    return verifie(niv) ? niv : null;
  }
  function verifie(niv) {               // la solution connue marche-t-elle vraiment, avec les vraies règles ?
    var e = debut(niv);
    for (var i = 0; i < niv.ordre.length && e && !gagne(niv, e); i++) e = jouer(niv, e, niv.ordre[i]);
    return !!e && gagne(niv, e) && e.gone === niv.tous;
  }
  // Graine de chaque niveau, choisie par  node jeux/tests/outils/bus-jam-graines.js  (difficulté la plus proche de la cible). À refaire si le générateur change.
  var GRAINES = [1, 10, 105, 34, 108, 52, 4, 107, 52, 117, 18, 42, 95, 37, 47, 33, 67, 51, 97, 8, 96, 112, 79, 110, 76, 64, 76, 93, 53, 29, 112, 77, 37, 39, 107, 113, 73, 39, 9, 63];
  function niveau(n) {
    var g = GRAINES[n - 1] || 1, niv;
    while (!(niv = tente(n, g))) g++;
    return niv;
  }
  var api = { DX: DX, DY: DY, NB: NB, alea: alea, cases: cases, trajet: trajet, debut: debut, sorti: sorti, libre: libre, bloqueur: bloqueur, placeLibre: placeLibre, jouer: jouer, placeEnPlus: placeEnPlus, embarque: embarque,
    gagne: gagne, coince: coince, resoudre: resoudre, facilite: facilite, reglages: reglages, tente: tente, verifie: verifie, niveau: niveau, prepare: prepare };
  if (typeof window !== 'undefined') window.BusJam = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
