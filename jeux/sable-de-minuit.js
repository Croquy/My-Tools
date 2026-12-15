// Le Sable de Minuit — logique du jeu (sans affichage).
// Chargé par sable-de-minuit.html (<script> classique) et par les tests Node (require).
// Tout ce qui touche à l'économie est ici, et seulement ici.
(function (root) {
  'use strict';

  // Strates du désert, de la surface vers le fond. v = valeur d'un grain.
  var STRATA = [
    { n: 'Sable blond',     col: '#e8d3a1', v: 1 },
    { n: 'Sable doré',      col: '#d6b25e', v: 4 },
    { n: 'Ocre',            col: '#c47f45', v: 14 },
    { n: 'Terre rouge',     col: '#b04a36', v: 50 },
    { n: 'Sable rose',      col: '#e59bb0', v: 180 },
    { n: 'Argile grise',    col: '#8d899c', v: 650 },
    { n: 'Basalte noir',    col: '#3a3447', v: 2400 },
    { n: 'Gypse blanc',     col: '#f4f1ea', v: 9000 },
    { n: 'Azurite',         col: '#3f72d6', v: 34000 },
    { n: 'Malachite',       col: '#2f9e72', v: 130000 },
    { n: 'Améthyste',       col: '#9b5de5', v: 500000 },
    { n: "Sable d'étoile",  col: '#ffffff', v: 2000000, star: true }
  ];

  // Formes de sablier. bands = nombre de couches de couleurs différentes exigées.
  var SHAPES = [
    { id: 'classique', n: 'Classique',     bands: 1,  cap: 30,     mult: 1,   cost: 0 },
    { id: 'fiole',     n: 'Fiole',         bands: 1,  cap: 90,     mult: 1.5, cost: 450 },
    { id: 'raye',      n: 'Rayé',          bands: 3,  cap: 240,    mult: 3,   cost: 9000 },
    { id: 'double',    n: 'Double bulbe',  bands: 4,  cap: 700,    mult: 5,   cost: 6e5 },
    { id: 'spirale',   n: 'Spirale',       bands: 5,  cap: 2000,   mult: 9,   cost: 5e7 },
    { id: 'lune',      n: 'Croissant',     bands: 6,  cap: 6000,   mult: 16,  cost: 5e9 },
    { id: 'couronne',  n: 'Couronne',      bands: 8,  cap: 20000,  mult: 32,  cost: 1e12 },
    { id: 'etoile',    n: "Sablier d'étoile", bands: 12, cap: 80000, mult: 90, cost: 5e14 }
  ];

  // Outils pour creuser à la main (grains par tape).
  // Ton outil : tu es le premier ouvrier. Il monte en niveau (s.hand) ; l'outil change de nom à certains niveaux.
  var TOOLS = [
    { n: 'Mains nues',       lv: 1 },
    { n: 'Cuillère',         lv: 5 },
    { n: 'Petite pelle',     lv: 10 },
    { n: 'Pelle',            lv: 25 },
    { n: 'Pioche',           lv: 50 },
    { n: 'Bêche en cristal', lv: 100 },
    { n: 'Foreuse',          lv: 200 },
    { n: 'Pelle lunaire',    lv: 400 }
  ];
  var HAND_X2 = [25, 50, 100, 200, 400]; // à chacun de ces niveaux (nouvel outil), tes tapes rapportent 1,5 fois plus
  var TAO_HAND = 20;      // niveau de ton outil à atteindre pour recruter le premier ouvrier (1re partie seulement)

  var RUN = 1;            // secondes pour qu'un sablier plein s'écoule avant d'être vendu
  var WORKER_RATE = 0.5;  // grains par seconde pour un ouvrier, avant bonus (0,2 rendait l'entonnoir bien trop rapide face aux ouvriers)
  // Paliers des ouvriers : 10, 25, 50, puis tous les 25 niveaux jusqu'à 500 (des paliers rapprochés, plus motivants).
  // Les trois premiers doublent la vitesse, les suivants la multiplient par 1,5 (sinon la vitesse exploserait).
  var MILESTONES = [10, 25, 50]; for (var ml = 75; ml <= 500; ml += 25) MILESTONES.push(ml);
  function milestoneX(k) { return k < 3 ? 2 : 1.5; }

  // Percer jusqu'à la strate suivante prend du temps réel (en secondes), même appli fermée.
  // C'est ce qui fait durer la partie : on ne peut pas tout acheter d'un coup en accumulant.
  var DRILL = [0, 300, 900, 1800, 3600, 5400, 9000, 14400, 21600, 32400, 43200, 64800];
  // ---- Tempête de sable (ascension) ----
  // On peut la lancer dès la strate 3. Elle rapporte des Éclats de temps selon la strate atteinte (suite de Fibonacci),
  // et chaque Éclat achète une Constellation : une seule évolution, gardée pour toujours.
  var STORM_MIN = 2;   // la 1re tempête est possible tôt (dès la 2e strate) : elle rapporte peu, mais de quoi acheter une constellation
  var FIB = [0, 0, 0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
  var BASE_MAX_DEPTH = 4;   // sans foret amélioré, on ne perce pas plus bas que la terre rouge
  var PERKS = [
    { id: 'foret1',   n: 'Foret renforcé',      c: 1,  d: 'Ton foret peut descendre jusqu\'à la 6e strate (argile grise).' },
    { id: 'forage2',  n: 'Foreuse huilée',      c: 1,  d: 'Le forage va 2 fois plus vite.' },
    { id: 'depart',   n: 'Équipe de départ',    c: 1,  d: 'Chaque partie commence avec l\'ouvrier du sable blond au niveau 10.' },
    { id: 'prix1',    n: 'Bouche-à-oreille',    c: 2,  d: 'Les sabliers se vendent 2 fois plus cher.' },
    { id: 'entonnoir',n: 'Entonnoir de voyage', c: 2,  d: 'Chaque partie commence avec l\'entonnoir au niveau 12.' },
    { id: 'outil',    n: 'Outil de famille',    c: 2,  d: 'Chaque partie commence avec ton outil au niveau 20.' },
    { id: 'creuse2',  n: 'Chansons d\'ouvriers', c: 3, d: 'Les ouvriers creusent 2 fois plus vite.' },
    { id: 'foret2',   n: 'Foret de cristal',    c: 5,  d: 'Ton foret peut descendre jusqu\'à la 8e strate (gypse blanc).', req: 'foret1' },
    { id: 'etal',     n: 'Étal permanent',      c: 5,  d: 'Tu gardes tes emplacements de sablier après la tempête.' },
    { id: 'forage4',  n: 'Foreuse à vapeur',    c: 5,  d: 'Le forage va encore 2 fois plus vite.', req: 'forage2' },
    { id: 'memoire',  n: 'Mémoire du sable',    c: 5,  d: 'Tes ouvriers gardent 10 % de leurs niveaux après la tempête.' },
    { id: 'reput',    n: 'Réputation tenace',   c: 8,  d: 'Tu gardes la moitié de ta réputation après la tempête.', req: 'prix1' },
    { id: 'auto',     n: 'Contremaître',        c: 8,  d: 'Fait monter tes ouvriers en niveau tout seul (désactivable).' },
    { id: 'foret3',   n: 'Foret de lune',       c: 21,  d: 'Ton foret peut descendre jusqu\'à la 10e strate (malachite).', req: 'foret2' },
    { id: 'prix2',    n: 'Renommée',            c: 13, d: 'Les sabliers se vendent encore 3 fois plus cher.', req: 'prix1' },
    { id: 'forage8',  n: 'Foreuse lunaire',     c: 13, d: 'Le forage va encore 2 fois plus vite.', req: 'forage4' },
    { id: 'profond',  n: 'Départ en profondeur',c: 13, d: 'Chaque partie commence directement à la 3e strate.' },
    { id: 'foret4',   n: 'Foret d\'étoile',     c: 89, d: 'Ton foret peut descendre jusqu\'au sable d\'étoile, la 12e strate.', req: 'foret3' },
    { id: 'eclat',    n: 'Sablier du temps',    c: 21, d: 'La tempête rapporte 50 % d\'Éclats en plus.' }
  ];
  // ---- Améliorations (achat unique, perdues à la tempête) ----
  // Rangées par niveau d'étal : tout acheter d'un niveau fait monter l'étal (+10 % au prix de vente) et révèle le suivant.
  // k : w = un ouvrier (a = strate), wa = tous les ouvriers, p = prix de vente, t = pelle, f = entonnoir, d = forage. who = qui parle.
  var UPGRADES = [
    { id: 'u_gants',    t: 1, dep: 1, c: 60,     k: 't',  m: 2,   who: 0, n: 'Gants de toile',        q: 'Mes mains te disent merci.' },
    { id: 'u_siffle',   t: 1, dep: 1, c: 200,    k: 'w',  a: 0, m: 2, who: 0, n: 'Sifflet de Tao',   q: 'Je siffle faux, mais je siffle vite.' },
    { id: 'u_nappe',    t: 1, dep: 1, c: 400,    k: 'p',  m: 1.25, who: 1, n: 'Nappe brodée',          q: 'Les gens paient plus cher quand c\'est joli. Même pour du sable.' },
    { id: 'u_poche',    t: 1, dep: 2, c: 900,    k: 'w',  a: 1, m: 2, who: 1, n: 'Poche secrète',    q: 'Promis, je n\'en mange pas. Presque pas.' },
    { id: 'u_poli',     t: 1, dep: 1, c: 1500,   k: 'f',  m: 1.5, who: 0, n: 'Entonnoir poli',        q: 'Ça glisse tout seul, maintenant.' },
    { id: 'u_the',      t: 1, dep: 2, c: 3000,   k: 'wa', m: 1.25, who: 1, n: 'Thermos de thé',        q: 'Le thé, c\'est le carburant du désert.' },
    { id: 'u_bouton',   t: 2, dep: 3, c: 1.5e4,  k: 'w',  a: 2, m: 2, who: 2, n: 'Bouton porte-bonheur', q: 'Il lui portait chance. Maintenant, c\'est à moi.' },
    { id: 'u_enseigne', t: 2, dep: 3, c: 3e4,    k: 'p',  m: 1.25, who: 2, n: 'Enseigne repeinte',     q: '« Marchand de sable ». Sans faute, cette fois.' },
    { id: 'u_affute',   t: 2, dep: 3, c: 6e4,    k: 't',  m: 3,   who: 2, n: 'Pelles affûtées',       q: 'Attention aux doigts.' },
    { id: 'u_graisse',  t: 2, dep: 3, c: 1e5,    k: 'd',  m: 1.5, who: 2, n: 'Graisse de foret',      q: 'Ça sent la frite, mais ça tourne.' },
    { id: 'u_gouter',   t: 2, dep: 3, c: 2e5,    k: 'wa', m: 1.25, who: 1, n: 'Pause goûter',          q: 'On creuse mieux le ventre plein.' },
    { id: 'u_entonnoir2', t: 2, dep: 3, c: 3.5e5, k: 'f', m: 2,   who: 0, n: 'Double entonnoir',      q: 'Deux trous, deux fois plus de sable. Logique.' },
    { id: 'u_ignifuge', t: 3, dep: 4, c: 2e6,    k: 'w',  a: 3, m: 2, who: 3, n: 'Gants ignifugés', q: 'La terre rouge ne me brûlera plus les doigts.' },
    { id: 'u_carnet',   t: 3, dep: 4, c: 5e6,    k: 'p',  m: 1.25, who: 3, n: 'Carnet de voyage',      q: 'Chaque sablier a son histoire. Les clients adorent.' },
    { id: 'u_radio',    t: 3, dep: 5, c: 1.2e7,  k: 'w',  a: 4, m: 2, who: 4, n: 'Radio à manivelle', q: 'Une chanson, et tout le monde creuse en rythme !' },
    { id: 'u_ruban',    t: 3, dep: 5, c: 3e7,    k: 'p',  m: 1.25, who: 4, n: 'Ruban rose',            q: 'Un nœud sur chaque sablier. La touche Rosie.' },
    { id: 'u_echaf',    t: 3, dep: 4, c: 6e7,    k: 'wa', m: 1.25, who: 2, n: 'Échafaudage',           q: 'Plus besoin de sauter pour atteindre le haut.' },
    { id: 'u_diamant',  t: 3, dep: 5, c: 1e8,    k: 'd',  m: 2,   who: 3, n: 'Mèche de diamant',      q: 'Elle traverse tout. Même mes doutes.' },
    { id: 'u_lampe',    t: 4, dep: 6, c: 1e9,    k: 'w',  a: 5, m: 2, who: 5, n: 'Lampe frontale',  q: 'De mon temps, on creusait à la bougie.' },
    { id: 'u_contrats', t: 4, dep: 6, c: 3e9,    k: 'p',  m: 1.4,   who: 5, n: 'Vieux contrats',        q: 'Les vieux clients reviennent toujours.' },
    { id: 'u_echarpe',  t: 4, dep: 7, c: 1e10,   k: 'w',  a: 6, m: 2, who: 6, n: 'Écharpe rouge',   q: 'Elle porte bonheur. Je l\'ai toujours dit.' },
    { id: 'u_veilleuse',t: 4, dep: 7, c: 3e10,   k: 'p',  m: 1.25, who: 6, n: 'Veilleuse',             q: 'Les cauchemars détestent la lumière. Moi aussi, un peu.' },
    { id: 'u_gravees',  t: 4, dep: 6, c: 6e10,   k: 't',  m: 5,   who: 5, n: 'Pioches gravées',       q: 'Chaque pioche porte le nom d\'un ancien.' },
    { id: 'u_sieste',   t: 4, dep: 7, c: 1.5e11, k: 'wa', m: 1.4,   who: 1, n: 'Sieste réglementaire',  q: 'Trois grains de sable doré. Pas un de plus.' },
    { id: 'u_loupe',    t: 5, dep: 8, c: 5e11,   k: 'w',  a: 7, m: 2, who: 7, n: 'Loupe de Blanche', q: 'Chaque grain a son empreinte.' },
    { id: 'u_lanterne', t: 5, dep: 9, c: 2e12,   k: 'w',  a: 8, m: 2, who: 8, n: 'Lanterne bleue',  q: 'Elle éclaire le chemin. Et le travail.' },
    { id: 'u_etiquette',t: 5, dep: 8, c: 6e12,   k: 'p',  m: 1.4,   who: 7, n: 'Étiquettes calligraphiées', q: 'Une belle écriture, et le prix double.' },
    { id: 'u_carte',    t: 5, dep: 9, c: 2e13,   k: 'd',  m: 2,   who: 8, n: 'Carte des étoiles',     q: 'Le Marchand avait tout noté. Il suffisait de lire.' },
    { id: 'u_rails',    t: 5, dep: 8, c: 5e13,   k: 'f',  m: 3,   who: 5, n: 'Rails dans le puits',   q: 'J\'aurais dû les poser il y a quarante ans.' },
    { id: 'u_fete',     t: 5, dep: 9, c: 1.5e14, k: 'wa', m: 1.4,   who: 4, n: 'Fête des ouvriers',     q: 'Une soirée de musique, et tout le monde repart en chantant !' },
    { id: 'u_mousse',   t: 6, dep: 10, c: 5e14,  k: 'w',  a: 9, m: 2, who: 9, n: 'Mousse de Jade',  q: 'La mousse garde le sable au frais. Ne demande pas comment.' },
    { id: 'u_chant',    t: 6, dep: 11, c: 3e15,  k: 'w',  a: 10, m: 2, who: 10, n: 'Chant d\'Iris', q: 'Tout bas, pour ne pas le réveiller.' },
    { id: 'u_vitrine',  t: 6, dep: 10, c: 1e16,  k: 'p',  m: 1.4,   who: 9, n: 'Vitrine de forêt',      q: 'Les rêveurs y viennent comme dans un sous-bois.' },
    { id: 'u_diapason', t: 6, dep: 11, c: 5e16,  k: 'wa', m: 1.4,   who: 10, n: 'Diapason d\'améthyste', q: 'Tout le désert creuse sur la même note.' },
    { id: 'u_poussiere',t: 6, dep: 12, c: 3e17,  k: 'w',  a: 11, m: 2, who: 11, n: 'Poussière de lune', q: 'Une pincée, et le sable d\'étoile se laisse faire.' },
    { id: 'u_marchand', t: 6, dep: 12, c: 1e18,  k: 'p',  m: 1.6,   who: 11, n: 'Sablier du Marchand',  q: 'Il l\'aurait vendu bien plus cher. Mais il dort.' }
  ];
  // Synergies (t 0 : hors rangs de l'étal) : l'ouvrier de la strate b aide celui du dessus (a = b - 1) :
  // a creuse +1 % par niveau de b. Elles redonnent de l'intérêt aux premières strates. Débloquées quand b atteint SYN_LV.
  var SYN_LV = 50, SYN_PER = 0.01;
  [
    ["Je passe le sable doré à Tao, il me rend le blond. On s'entend bien."],
    ['Lili creuse plus vite quand je lui raconte des histoires.'],
    ["Bran tient l'échelle, je tiens la lampe."],
    ['Une chanson pour Maëlle, et la terre rouge s\'adoucit.'],
    ["J'ai appris à Rosie les vieux gestes. Elle les fait mieux que moi."],
    ['Gaspard ralentit, alors je porte ses seaux.'],
    ["Je note tout pour Kaï. Il oublie toujours où il a creusé."],
    ['Ma lanterne éclaire aussi le carnet de Blanche.'],
    ["La mousse garde aussi la lanterne d'Elio au frais."],
    ['Je fredonne, Jade arrose. Tout pousse.'],
    ["Iris chante, je veille. Le sable d'étoile écoute."]
  ].forEach(function (x, k) {
    var b = k + 1, c = 3 * 10 * Math.pow(18, b) * Math.pow(1.10, SYN_LV);
    UPGRADES.push({ id: 's_' + b, t: 0, dep: b + 1, c: +c.toPrecision(2), k: 'syn', a: b - 1, b: b, who: b, n: 'Coup de main', q: x[0] });
  });
  var UP_TIERS = 6;
  function hasUp(s, id) { return s.up.indexOf(id) >= 0; }
  function upOf(id) { for (var i = 0; i < UPGRADES.length; i++) if (UPGRADES[i].id === id) return UPGRADES[i]; return null; }
  // Niveau de l'étal : 1 + nombre de niveaux d'améliorations entièrement achetés.
  function stallLevel(s) { var L = 1; for (var t = 1; t <= UP_TIERS; t++) { var all = UPGRADES.every(function (u) { return u.t !== t || hasUp(s, u.id); }); if (all) L = t + 1; else break; } return L; }
  function upVisible(s, u) { return u.t === 0 ? s.depth >= u.dep : u.t <= stallLevel(s); } // une synergie n'apparaît qu'une fois sa strate atteinte
  // L'ouvrier qui propose l'amélioration (et celui qu'elle concerne) doit déjà être recruté.
  // Une amélioration propre à un ouvrier (k 'w' avec a) attend qu'il atteigne le palier UP_LV : elle accompagne ce palier.
  var UP_LV = 25;
  function upLevelNeed(u) { return u.k === 'w' && u.a != null ? UP_LV : 1; }
  function upReady(s, u) { return s.depth >= u.dep && s.workers[u.who] > 0 && (u.a == null || s.workers[u.a] >= upLevelNeed(u)) && (u.b == null || s.workers[u.b] >= SYN_LV); }
  function synMult(s, i) { var b = i + 1; return b < s.workers.length && hasUp(s, 's_' + b) ? 1 + SYN_PER * s.workers[b] : 1; }
  // Prix d'une amélioration (version 2.36) : UP_SECS secondes de ton revenu au moment où elle se débloque, jamais moins que
  // son prix de base u.c, puis figé jusqu'à la tempête (s.upP). Vécu : avec des prix fixes, une fois les Éclats et les étoiles
  // accumulés, elles coûtaient moins d'une seconde de revenu (370 M pour 593 M/s) : aucune décision, aucun plaisir.
  var UP_SECS = { t: 45, p: 60, f: 60, wa: 90, d: 90, w: 120, syn: 180 };
  function upPrice(s, u) {
    if (!s.upP) s.upP = {};
    if (s.upP[u.id] != null) return s.upP[u.id];
    var inc = incomeRate(s) / (boostMult(s, 'w') * tapMult(s));       // sans les bonus passagers (étoile filante, tapes)
    var c = Math.max(u.c, +(inc * (UP_SECS[u.k] || 60)).toPrecision(2));
    if (upReady(s, u) && upVisible(s, u)) s.upP[u.id] = c;            // débloquée : le prix ne bouge plus
    return c;
  }
  function upFreeze(s) { if (!s.upP) s.upP = {}; for (var i = 0; i < UPGRADES.length; i++) { var u = UPGRADES[i]; if (s.upP[u.id] == null && !hasUp(s, u.id) && upReady(s, u) && upVisible(s, u)) upPrice(s, u); } }
  function canUp(s, id) { var u = upOf(id); return !!u && !hasUp(s, id) && upVisible(s, u) && upReady(s, u) && s.coins >= upPrice(s, u) - 1e-9; }
  function buyUp(s, id) { if (!canUp(s, id)) return false; s.coins -= upPrice(s, upOf(id)); s.up.push(id); return true; }
  // Produit des bonus d'un type (et d'une strate pour k = 'w').
  function upMult(s, k, a) { var m = 1; for (var i = 0; i < s.up.length; i++) { var u = upOf(s.up[i]); if (u && u.k === k && (k !== 'w' || u.a === a)) m *= u.m; } return m; }
  function stallMult(s) { return Math.pow(1.1, stallLevel(s) - 1); }
  // Étoiles à niveaux : rachetables sans fin, de plus en plus chères. Elles font grandir l'arbre avec la partie.
  var STARS = [
    { id: 'sPrix',   n: 'Étoile du commerce',  d: '+50 % sur le prix des sabliers', base: 2, grow: 1.55 },
    { id: 'sCreuse', n: 'Étoile des ouvriers', d: '+50 % de vitesse pour les ouvriers', base: 2, grow: 1.55 },
    { id: 'sForage', n: 'Étoile du forage',    d: 'Le forage va 25 % plus vite', base: 3, grow: 1.65 },
    { id: 'sEclat',  n: 'Étoile des tempêtes', d: '+20 % d\'Éclats à chaque tempête', base: 5, grow: 1.75 }
  ];
  function lv(s, id) { return (s.lv && s.lv[id]) | 0; }
  function starCost(s, id) { var st = null; STARS.forEach(function (x) { if (x.id === id) st = x; }); return st ? Math.round(st.base * Math.pow(st.grow, lv(s, id))) : Infinity; }
  function buyStar(s, id) { var c = starCost(s, id); if (s.eclats < c) return false; s.eclats -= c; s.lv[id] = lv(s, id) + 1; return true; }
  function has(s, id) { return s.perks.indexOf(id) >= 0; }
  function perkOf(id) { for (var i = 0; i < PERKS.length; i++) if (PERKS[i].id === id) return PERKS[i]; return null; }
  function maxDepth(s) { return has(s, 'foret4') ? 12 : has(s, 'foret3') ? 10 : has(s, 'foret2') ? 8 : has(s, 'foret1') ? 6 : BASE_MAX_DEPTH; }
  function drillSpeed(s) { return upMult(s, 'd') * Math.pow(1.25, lv(s, 'sForage')) * (has(s, 'forage2') ? 2 : 1) * (has(s, 'forage4') ? 2 : 1) * (has(s, 'forage8') ? 2 : 1); }
  function drillTime(s, i) { return DRILL[i] / drillSpeed(s); }
  // Bonus passif de prestige : chaque Éclat gagné (dépensé ou non) ajoute 5 % au prix de vente.
  function eclatBonus(s) { return 1 + 0.05 * (s.eclatsTotal || 0); }
  function perkPrice(s) { return eclatBonus(s) * Math.pow(1.5, lv(s, 'sPrix')) * (has(s, 'prix1') ? 2 : 1) * (has(s, 'prix2') ? 3 : 1); }
  // Base : la strate atteinte. Bonus : un Éclat par puissance de 10 gagnée au-delà du million pendant la partie.
  // Les Éclats dépendent des pièces gagnées depuis la dernière tempête : +2 Éclats chaque fois qu'on gagne 10 fois plus
  // (1 M → 0, 100 M → 4, 1 T → 12). La tempête reste possible dès la 3e strate.
  function stormBase(e) { return Math.max(0, Math.floor(2 * (Math.log10((e || 0) + 1) - 5))); } // 316 k → 1, 1 M → 2, 10 M → 4, 1 Md → 8
  function stormGain(s, e) { if (s.depth < STORM_MIN) return 0;
    return Math.floor(stormBase(e == null ? s.runEarned : e) * (1 + 0.2 * lv(s, 'sEclat')) * (has(s, 'eclat') ? 1.5 : 1)); }
  function canPerk(s, id) { var p = perkOf(id); return !!p && !has(s, id) && (!p.req || has(s, p.req)) && s.eclats >= p.c; }
  function buyPerk(s, id) { if (!canPerk(s, id)) return false; var p = perkOf(id); s.eclats -= p.c; s.perks.push(id); startPerk(s, id); return true; }
  // Les constellations « chaque partie commence avec… » servent aussi tout de suite, pour la partie en cours.
  function startPerk(s, id) {
    if (id === 'entonnoir') s.funnel = Math.max(s.funnel, FUNNEL_PERK);
    if (id === 'outil') s.hand = Math.max(s.hand, 20);
    if (id === 'depart') s.workers[0] = Math.max(s.workers[0], 10);
    if (id === 'profond') s.depth = Math.max(s.depth, 3);
  }
  // Ce que la tempête efface et ce qu'elle laisse.
  function storm(s) {
    var g = stormGain(s); if (!g) return 0;
    s.lastStorm = { g: g, depth: s.depth, secs: Math.max(0, (s.last - (s.runStart || s.last)) / 1000) };
    s.eclats += g; s.eclatsTotal += g; s.storms++; s.up = []; s.upP = {};
    var keep = has(s, 'memoire') ? s.workers.map(function (w) { return Math.floor(w * 0.1); }) : null;
    var slots = has(s, 'etal') ? s.slots.length : 1;
    s.coins = 0; s.inv = STRATA.map(function () { return 0; }); s.workers = keep || STRATA.map(function () { return 0; });
    s.depth = has(s, 'profond') ? 3 : 1; s.drill = 0; s.hand = has(s, 'outil') ? 20 : 1; s.rep = has(s, 'reput') ? Math.floor(s.rep / 2) : 0;
    s.funnel = has(s, 'entonnoir') ? FUNNEL_PERK : 0; s.shapes = ['classique']; s.boost = null; s.order = null; s.offer = null; s.orderCd = 60;
    if (has(s, 'depart')) s.workers[0] = Math.max(s.workers[0], 10);
    s.slots = []; for (var k = 0; k < slots; k++) s.slots.push(newSlot(bestShape(s)));
    s.runStart = s.last; s.runEarned = 0;
    return g;
  }
  // Contremaître : embauche dans la strate la moins chère tant que ça coûte moins d'un quart des pièces.
  function autoHire(s) {
    if (!has(s, 'auto') || !s.autoBuy) return;
    for (var n = 0; n < 40; n++) { var bi = -1, bc = Infinity; for (var i = 0; i < s.depth; i++) { var c = workerCost(i, s.workers[i]); if (c < bc) { bc = c; bi = i; } }
      if (bi < 0 || bc > s.coins * 0.25) break; s.coins -= bc; s.workers[bi]++; }
  }

  // Les prix montent fort d'une strate à l'autre (×60 le forage, ×40 l'ouvrier) pour suivre tes revenus :
  // une nouvelle strate se paie et se développe petit à petit, au lieu de tout débloquer d'un coup.
  function unlockCost(i) { return i <= 0 ? 0 : Math.round(500 * Math.pow(20, i - 1)); } // ×20 par strate : au-delà, le prix monte plus vite que le revenu (×3 à ×4 par strate) et le forage profond devient un mur de 5 à 9 h ; à ×20 c'est le temps de forage qui rythme
  // ×1,10 par niveau : un palier (×1,5 tous les 25 niveaux) suffit alors à relancer le retour sur investissement ;
  // à ×1,15 le prix montait de ×33 tous les 25 niveaux et un ouvrier mettait ~50 min à se rembourser.
  function workerCost(i, n) { return Math.ceil(10 * Math.pow(18, i) * Math.pow(1.10, n)); } // ×18 par strate (×40 rendait les ouvriers profonds hors de prix face à leur sable, qui ne vaut que ×3,6)
  function workerMult(n) { var m = 1; for (var k = 0; k < MILESTONES.length; k++) if (n >= MILESTONES[k]) m *= milestoneX(k); return m; }
  // Entonnoir à petits pas (version 2.35) : +30 % de débit par niveau (avant ×4), pour suivre de près le creusage des ouvriers
  // au lieu de passer de « trop lent » à « trois fois trop ». Le bouton achète d'un coup les niveaux qu'il faut.
  var FUNNEL_STEP = 1.3, FUNNEL_MAX = 120, FUNNEL_PERK = 12;
  function funnelRate(l) { return l <= 0 ? 0 : 10 * Math.pow(FUNNEL_STEP, l - 1); }      // grains/s versés (un sablier à la fois), sans les bonus
  // Débit réel de l'entonnoir, améliorations comprises (au niveau l, par défaut le niveau actuel) : c'est lui qu'on affiche.
  function funnelFlow(s, l) { return funnelRate(l == null ? s.funnel : l) * upMult(s, 'f'); }
  function funnelCost(l) { return l <= 0 ? 200 : Math.round(60 * Math.pow(1.36, l - 1)); }
  function digRate(s) { var t = 0; for (var i = 0; i < s.depth; i++) t += production(s, i); return t; }
  // L'entonnoir ne s'achète plus quand il verse déjà un peu plus (×1,1) que ce que tes ouvriers creusent.
  var FUNNEL_MARGIN = 1.1;
  function funnelEnough(s) { return s.funnel > 0 && funnelFlow(s) >= FUNNEL_MARGIN * Math.max(1, digRate(s)); }
  // Niveaux à acheter pour rattraper le creusage, et leur prix total (au moins 1 niveau).
  function funnelNeed(s) {
    var need = FUNNEL_MARGIN * Math.max(1, digRate(s)), l = s.funnel, c = 0, n = 0;
    do { c += funnelCost(l); l++; n++; } while (l < FUNNEL_MAX && funnelFlow(s, l) < need);
    return { n: n, c: c };
  }              // prix pour passer au niveau l+1
  function slotCost(n) { return Math.round(500 * Math.pow(22, n - 1)); }            // prix du sablier n+1 (n = déjà possédés)
  var MAX_SLOTS = 6;
  // Réputation : gagnée en livrant les commandes, perdue en ratant une commande acceptée (jamais sous 0).
  var REP_BASE = 1.15, REP_LOSS = 2;
  function repMult(s) { return Math.pow(REP_BASE, s.rep || 0); }
  // Gains hors ligne : rien tant que le Veilleur de nuit n'est pas embauché (comme dans la plupart des jeux idle,
  // le désert ne travaille seul qu'après un premier achat), puis de 1 h à 24 h.
  var OFFLINE_H = [0, 1, 2, 4, 8, 12, 24];
  function offlineCost(l) { return l <= 0 ? 5000 : Math.round(2000 * Math.pow(25, l)); }
  var SELLER_COST = 1000;

  // ---- Étoile filante : un bonus de 2 minutes quand on la touche ----
  var BOOST_SECS = 120;
  var BOOSTS = { w: 'Les ouvriers creusent ×2', p: 'Les sabliers se vendent ×2' };
  function boostMult(s, k) { return s.boost && s.boost.k === k && s.boost.t > 0 ? 2 : 1; }
  // Clic actif : tant que le joueur tape (moins de TAP_HEAT s depuis la dernière tape), les ouvriers creusent +10 %.
  var TAP_HEAT = 2, TAP_BONUS = 1.1;
  function tapMult(s) { return s.tapHeat > 0 ? TAP_BONUS : 1; }
  function catchStar(s, k) { s.boost = { k: k === 'p' ? 'p' : 'w', t: BOOST_SECS }; s.stars = (s.stars || 0) + 1; return s.boost; }

  // ---- Commandes des rêveurs (seulement appli ouverte : la page appelle orderStep, pas tick) ----
  // Un rêveur propose une commande (s.offer) : la refuser ou la laisser passer ne coûte rien.
  // Acceptée (s.order), elle se fabrique à la main, couche par couche, avec les couleurs demandées, avant la fin du temps.
  var ORDER_EVERY = 210, OFFER_SECS = 90, ORDER_MULT = 3;
  function usableShapes(s) { return SHAPES.filter(function (sh) { return s.shapes.indexOf(sh.id) >= 0 && sh.bands <= s.depth; }); }
  function orderSecs(sh) { return 60 + 25 * sh.bands; }
  function newOrder(s, rnd) {
    var sh = usableShapes(s); if (!sh.length) return null;
    // Plutôt la plus belle forme possédée, parfois une plus simple.
    var pick = sh[Math.max(0, sh.length - 1 - Math.floor(rnd() * Math.min(3, sh.length)))];
    // Des sables déjà découverts, même ceux qu'on n'utilise plus : une couleur différente par couche.
    var pool = []; for (var i = 0; i < s.depth; i++) pool.push(i);
    var cols = []; while (cols.length < pick.bands) cols.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return { shape: pick.id, cols: cols, t: OFFER_SECS };
  }
  function orderStep(s, dt, rnd) {
    // Un sablier de commande déjà plein n'attend plus que d'être envoyé : son temps s'arrête.
    if (s.order) { if (orderBand(s.order) < 0) return; s.order.t -= dt; if (s.order.t <= 0) { failOrder(s); return 'fail'; } return; }
    if (s.offer) { s.offer.t -= dt; if (s.offer.t <= 0) { s.offer = null; s.orderCd = ORDER_EVERY; } return; }
    s.orderCd = (s.orderCd == null ? 60 : s.orderCd) - dt;
    if (s.orderCd <= 0) { s.offer = newOrder(s, rnd || Math.random); s.orderCd = ORDER_EVERY; }
  }
  function acceptOrder(s) {
    var f = s.offer; if (!f || s.order) return false;
    s.order = { shape: f.shape, cols: f.cols, got: f.cols.map(function () { return 0; }), t: orderSecs(shapeOf(f.shape)) };
    s.offer = null; return true;
  }
  function declineOrder(s) { if (!s.offer) return false; s.offer = null; s.orderCd = ORDER_EVERY; return true; }
  // Temps écoulé : le sable versé revient au sac, la réputation baisse.
  function failOrder(s) {
    var o = s.order; if (!o) return;
    o.cols.forEach(function (c, b) { s.inv[c] += o.got[b]; });
    s.order = null; s.orderCd = ORDER_EVERY; s.rep = Math.max(0, (s.rep || 0) - REP_LOSS); s.ordersFailed = (s.ordersFailed || 0) + 1;
  }
  // Couche en cours de la commande (-1 : toutes pleines).
  function orderBand(o) { var per = shapeOf(o.shape).cap / o.cols.length; for (var b = 0; b < o.cols.length; b++) if (o.got[b] < per - 1e-9) return b; return -1; }
  // Revenu approximatif par seconde : ce que l'entonnoir peut verser (ou ce que les ouvriers creusent, si c'est moins),
  // au prix moyen du sable creusé, dans la plus belle forme disponible.
  function incomeRate(s) {
    var dug = 0, val = 0;
    for (var i = 0; i < s.depth; i++) { var p = production(s, i); dug += p; val += p * STRATA[i].v; }
    if (dug <= 0) return 0;
    var grains = Math.min(dug, funnelFlow(s));
    return grains * (val / dug) * shapeOf(bestShape(s)).mult * repMult(s) * perkPrice(s) * upMult(s, 'p') * stallMult(s);
  }
  // Prix d'une commande : ses grains ×3, et jamais moins que ORDER_FLOOR secondes de tes ventes (sinon elle ne vaudrait rien plus tard).
  var ORDER_FLOOR = 90;
  function orderValue(s, o) {
    var sh = shapeOf(o.shape), per = sh.cap / sh.bands, v = 0;
    o.cols.forEach(function (c) { v += per * STRATA[c].v; });
    var raw = ORDER_MULT * v * sh.mult * repMult(s) * perkPrice(s) * upMult(s, 'p') * stallMult(s);
    return boostMult(s, 'p') * Math.max(raw, ORDER_FLOOR * incomeRate(s));
  }
  // Une tape sur la couleur c : verse dans la couche en cours si c'est la bonne couleur.
  // Renvoie -1 (mauvaise couleur), 0 (plus de ce sable, ou déjà plein) ou les grains versés. Plein : il reste à l'envoyer (sendOrder).
  function craftPour(s, c) {
    var o = s.order; if (!o) return 0;
    var per = shapeOf(o.shape).cap / o.cols.length, b = orderBand(o);
    if (b < 0) return 0;
    if (o.cols[b] !== c) return -1;
    var amt = Math.min(s.inv[c], per - o.got[b], Math.max(tapPourAmount(s), Math.ceil(per / 4)));
    if (amt < 1e-9) return 0;
    s.inv[c] -= amt; o.got[b] += amt;
    return amt;
  }
  // Envoie le sablier plein au rêveur : payé, +1 réputation. Renvoie le gain (0 s'il n'est pas plein).
  function sendOrder(s) {
    var o = s.order; if (!o || orderBand(o) >= 0) return 0;
    var g = orderValue(s, o);
    s.coins += g; s.earned += g; s.runEarned = (s.runEarned || 0) + g; if (g > s.best) s.best = g;
    s.rep = (s.rep || 0) + 1; s.ordersDone = (s.ordersDone || 0) + 1; s.order = null; s.orderCd = ORDER_EVERY;
    return g;
  }

  function newState(now) {
    return {
      v: 1, coins: 0, earned: 0, inv: STRATA.map(function () { return 0; }),
      depth: 1, drill: 0, hand: 1, workers: STRATA.map(function () { return 0; }),
      funnel: 0, fv: 2, seller: false, rep: 0, offline: 0, off2: 1,
      shapes: ['classique'], slots: [newSlot('classique')],
      sold: 0, taps: 0, best: 0, won: false, story: -1, met: [], quest: 0, questOk: false,
      up: [], upP: {}, lastStorm: null, boost: null, stars: 0, order: null, offer: null, orderCd: 60, ordersDone: 0, ordersFailed: 0, eclats: 0, eclatsTotal: 0, perks: [], lv: {}, runEarned: 0, storms: 0, autoBuy: true, lastBackup: 0, runStart: now == null ? Date.now() : now, stormSeen: false,
      last: now == null ? Date.now() : now, born: now == null ? Date.now() : now
    };
  }
  function newSlot(shape) { return { shape: shape, fill: 0, seg: [], val: 0, st: 'fill', t: 0 }; }
  function shapeOf(id) { for (var i = 0; i < SHAPES.length; i++) if (SHAPES[i].id === id) return SHAPES[i]; return SHAPES[0]; }

  // Relit une sauvegarde : tout champ manquant reprend sa valeur par défaut (migration douce).
  // ---- Quêtes : une à la fois, en chaîne, pour guider le joueur ; on touche la ligne pour toucher la récompense ----
  // f(s) rend [progrès, but]. Récompense r : c = pièces minimum, sec = secondes de revenu actuel (ça suit la partie),
  // boost = étoile filante offerte ('w' creusage ×2 ou 'p' ventes ×2, 2 min).
  function sumSand(s) { var t = 0, i; for (i = 0; i < s.inv.length; i++) t += s.inv[i]; for (i = 0; i < s.slots.length; i++) t += s.slots[i].fill || 0; return t; }
  function maxW(s) { return Math.max.apply(null, s.workers); }
  var QUESTS = [
    { n: 'Tape sur le sable : ramasse 30 grains', f: function (s) { return [s.sold > 0 ? 30 : Math.floor(sumSand(s)), 30]; }, r: { c: 15 } },
    { n: 'Tape sur le sablier pour le remplir', f: function (s) { var sl = s.slots[0], cap = shapeOf(sl.shape).cap; return [s.sold > 0 || sl.st !== 'fill' ? cap : Math.floor(sl.fill), cap]; }, r: { c: 15 } },
    { n: 'Sablier plein : tape dessus pour le vendre', f: function (s) { return [s.sold, 1]; }, r: { c: 30 } },
    { n: 'Ton outil au niveau 5 (onglet Ouvriers)', f: function (s) { return [s.hand, 5]; }, r: { c: 40 } },
    { n: 'Vends 10 sabliers', f: function (s) { return [s.sold, 10]; }, r: { c: 100 } },
    { n: 'Ton outil au niveau 20 : un ouvrier arrive', f: function (s) { return [s.hand, TAO_HAND]; }, r: { c: 300 } },
    { n: 'Recrute Tao (onglet Ouvriers)', f: function (s) { return [s.workers[0], 1]; }, r: { c: 200 } },
    { n: "Achète l'entonnoir (Mon étal)", f: function (s) { return [s.funnel, 1]; }, r: { c: 300 } },
    { n: 'Tao au niveau 10', f: function (s) { return [s.workers[0], 10]; }, r: { c: 500 } },
    { n: "Embauche l'apprenti marchand (Mon étal)", f: function (s) { return [s.seller ? 1 : 0, 1]; }, r: { c: 600 } },
    { n: 'Fore la 2e strate (onglet Forage)', f: function (s) { return [s.depth, 2]; }, r: { c: 1000, sec: 60 } },
    { n: 'Débloque une amélioration (Mon étal)', f: function (s) { return [s.up.length, 1]; }, r: { sec: 60 } },
    { n: 'Recrute Lili', f: function (s) { return [s.workers[1], 1]; }, r: { sec: 60 } },
    { n: 'Achète la forme Fiole (Sabliers)', f: function (s) { return [s.shapes.indexOf('fiole') >= 0 ? 1 : 0, 1]; }, r: { sec: 90 } },
    { n: 'Attrape une étoile filante', f: function (s) { return [s.stars || 0, 1]; }, r: { sec: 90 } },
    { n: 'Tao au niveau 25', f: function (s) { return [s.workers[0], 25]; }, r: { sec: 120 } },
    { n: "Livre la commande d'un rêveur", f: function (s) { return [s.ordersDone, 1]; }, r: { boost: 'p' } },
    { n: 'Fore la 3e strate', f: function (s) { return [s.depth, 3]; }, r: { sec: 180 } },
    { n: 'Aie 3 sabliers', f: function (s) { return [s.slots.length, 3]; }, r: { sec: 120 } },
    { n: 'Le Veilleur de nuit (Mon étal)', f: function (s) { return [s.offline, 1]; }, r: { sec: 120 } },
    { n: 'Lance ta première tempête (Étoiles)', f: function (s) { return [s.storms, 1]; }, r: { c: 500 } },
    { n: 'Achète une constellation', f: function (s) { return [s.perks.length, 1]; }, r: { c: 1000, sec: 120 } },
    { n: 'Un ouvrier au niveau 50', f: function (s) { return [maxW(s), 50]; }, r: { sec: 180 } },
    { n: 'Fore la 4e strate', f: function (s) { return [s.depth, 4]; }, r: { sec: 240 } },
    { n: 'Livre 5 commandes', f: function (s) { return [s.ordersDone, 5]; }, r: { boost: 'w' } },
    { n: 'Fore la 5e strate', f: function (s) { return [s.depth, 5]; }, r: { sec: 300 } }
  ];
  // Après la chaîne : des quêtes sans fin, sur 4 thèmes qui tournent, de plus en plus longues.
  function questGen(k) {
    var m = Math.floor(k / 4) + 1;
    switch (k % 4) {
      case 0: return { n: 'Un ouvrier au niveau ' + (50 + 25 * m), f: function (s) { return [maxW(s), 50 + 25 * m]; }, r: { sec: 300 } };
      case 1: return { n: 'Livre ' + (5 + 5 * m) + ' commandes en tout', f: function (s) { return [s.ordersDone, 5 + 5 * m]; }, r: { boost: 'p' } };
      case 2: return { n: 'Attrape ' + (3 + 3 * m) + ' étoiles filantes en tout', f: function (s) { return [s.stars || 0, 3 + 3 * m]; }, r: { sec: 240 } };
      default: return { n: 'Fore la ' + Math.min(12, 5 + m) + 'e strate', f: function (s) { return [s.depth, Math.min(12, 5 + m)]; }, r: { sec: 420 } };
    }
  }
  function questOf(s) { var i = s.quest || 0; return i < QUESTS.length ? QUESTS[i] : questGen(i - QUESTS.length); }
  function questRaw(s) { var q = questOf(s), p = q.f(s); return { q: q, cur: Math.min(p[0], p[1]), max: p[1], done: p[0] >= p[1] }; }
  // Une quête réussie le reste (même si on vend le sable avant de toucher la récompense).
  function questState(s) { var r = questRaw(s); if (r.done) s.questOk = true; r.done = r.done || !!s.questOk; if (r.done) r.cur = r.max; return r; }
  function questReward(s, q) { if (q.r.boost) return { boost: q.r.boost }; return { coins: Math.max(q.r.c || 0, Math.round(incomeRate(s) * (q.r.sec || 0))) }; }
  function claimQuest(s) {
    var st = questState(s); if (!st.done) return null;
    var w = questReward(s, st.q);
    if (w.boost) s.boost = { k: w.boost, t: BOOST_SECS }; else { s.coins += w.coins; s.earned += w.coins; s.runEarned = (s.runEarned || 0) + w.coins; }
    s.quest = (s.quest || 0) + 1; s.questOk = false; return w;
  }

  function load(raw, now) {
    var d = newState(now);
    if (!raw || typeof raw !== 'object') return d;
    for (var k in d) if (Object.prototype.hasOwnProperty.call(raw, k)) d[k] = raw[k];
    var arr = function (a) { a = Array.isArray(a) ? a.slice(0, STRATA.length) : []; while (a.length < STRATA.length) a.push(0); return a.map(function (x) { return +x || 0; }); };
    d.inv = arr(d.inv); d.workers = arr(d.workers);
    // vieilles sauvegardes : l'outil (s.tool, de 0 à 7) devient le niveau de départ de cet outil
    if (raw.hand == null && raw.tool != null) d.hand = TOOLS[Math.max(0, Math.min(TOOLS.length - 1, raw.tool | 0))].lv;
    d.hand = Math.max(1, d.hand | 0);
    // vieilles sauvegardes : la réputation achetée (s.price) devient de la réputation gagnée, à multiplicateur à peu près égal
    if (raw.rep == null && raw.price) d.rep = Math.round(raw.price * Math.log(1.5) / Math.log(REP_BASE));
    d.rep = Math.max(0, +d.rep || 0);
    if (d.order && !Array.isArray(d.order.cols)) d.order = null;   // ancien format de commande
    // vieilles sauvegardes : le palier 0 du Veilleur valait 1 h, il vaut maintenant 0 h ; on garde les heures déjà achetées
    if (raw.off2 == null && (raw.offline | 0) > 0) d.offline = (raw.offline | 0) + 1;
    d.off2 = 1; d.offline = Math.max(0, Math.min(OFFLINE_H.length - 1, d.offline | 0));
    applyBest(d);
    d.depth = Math.max(1, Math.min(STRATA.length, d.depth | 0));
    if (!Array.isArray(d.slots) || !d.slots.length) d.slots = [newSlot('classique')];
    d.slots = d.slots.slice(0, MAX_SLOTS).map(function (s) { var n = newSlot(s && s.shape || 'classique'); for (var k in n) if (s && s[k] !== undefined) n[k] = s[k]; return n; });
    if (!Array.isArray(d.shapes) || d.shapes.indexOf('classique') < 0) d.shapes = ['classique'];
    if (!Array.isArray(d.perks)) d.perks = [];
    if (!d.lv || typeof d.lv !== 'object') d.lv = {};
    if (!Array.isArray(d.up)) d.up = [];
    d.eclats = Math.max(0, +d.eclats || 0);
    // ouvriers déjà rencontrés (leur présentation ne s'affiche qu'une fois) ; vieilles sauvegardes : ceux déjà embauchés
    if (!Array.isArray(raw.met)) d.met = d.workers.map(function (w, i) { return w > 0 ? i : -1; }).filter(function (i) { return i >= 0; });
    // Une constellation de départ achetée avant cette version n'avait pas d'effet immédiat : on l'applique.
    // Entonnoir d'avant la 2.35 (×4 par niveau) : même débit avec les petits pas de ×1,3.
    if (raw.fv == null && (d.funnel | 0) > 0) d.funnel = Math.min(FUNNEL_MAX, 1 + Math.round(((d.funnel | 0) - 1) * Math.log(4) / Math.log(FUNNEL_STEP)));
    if (Array.isArray(d.perks)) d.perks.forEach(function (id) { startPerk(d, id); });
    // Vieille sauvegarde sans quêtes : on saute celles déjà réussies, sans les payer (pas de pluie de pièces).
    if (raw.quest == null && d.sold > 0) { d.quest = 0; d.questOk = false; while (d.quest < QUESTS.length && questRaw(d).done) d.quest++; }
    return d;
  }

  function production(s, i) { return i < s.depth ? boostMult(s, 'w') * tapMult(s) * synMult(s, i) * s.workers[i] * WORKER_RATE * workerMult(s.workers[i]) * upMult(s, 'w', i) * upMult(s, 'wa') * (has(s, 'creuse2') ? 2 : 1) * Math.pow(1.5, lv(s, 'sCreuse')) : 0; }
  function toolTier(s) { for (var t = TOOLS.length - 1; t > 0; t--) if (s.hand >= TOOLS[t].lv) return t; return 0; }
  function handPower(l) { var m = 1; for (var k = 0; k < HAND_X2.length; k++) if (l >= HAND_X2[k]) m *= 1.5; return Math.round(l * m); }
  // Prix pour passer du niveau l à l+1. Le clic ne sert qu'en début de partie : il doit rester bon marché
  // et monter vite, bien moins cher que les ouvriers : 5 🪙 au départ, ×1,09 par niveau (les ouvriers : ×1,15).
  function handCost(l) { return Math.ceil(5 * Math.pow(1.09, l - 1)); }
  // Le premier ouvrier n'arrive qu'une fois ton outil au niveau TAO_HAND (sauf après une tempête).
  function taoLocked(s) { return !s.storms && !s.workers[0] && s.hand < TAO_HAND; }
  function tapPower(s) { return handPower(s.hand) * upMult(s, 't'); }
  function tapPourAmount(s) { return Math.max(3, Math.round(tapPower(s) * 1.5)); }

  // Verse jusqu'à `amt` grains dans un sablier, couche par couche, chacune d'une couleur différente
  // (la plus précieuse dispo). Renvoie ce qui a été versé.
  // Réserve gardée pour les commandes : une couche de la plus grande forme utilisable, pour chaque sable.
  // Seul l'entonnoir la respecte ; tes tapes peuvent tout verser.
  // Réserve gardée pour les commandes, par sable : une couche de ta plus grande forme,
  // mais jamais plus que 20 s de creusage de cette strate. Sinon, en début de partie (ouvrier lent,
  // couche de 90 grains), l'entonnoir attendait une réserve qu'il n'atteignait jamais et ne versait plus rien.
  function orderReserve(s) {
    var r = 0; usableShapes(s).forEach(function (sh) { r = Math.max(r, sh.cap / sh.bands); });
    return STRATA.map(function (_, i) { return Math.min(r, 20 * production(s, i)); });
  }
  function kp(keep, i) { return typeof keep === 'number' ? keep : (keep && keep[i]) || 0; }
  function pour(s, slot, amt, keep) {
    if (slot.st !== 'fill') return 0;
    var sh = shapeOf(slot.shape), per = sh.cap / sh.bands, done = 0, guard = 0;
    while (amt - done > 1e-9 && slot.fill < sh.cap - 1e-9 && guard++ < 40) {
      var band = Math.min(sh.bands - 1, Math.floor(slot.fill / per + 1e-9)), end = (band + 1) * per;
      // La couleur d'une couche est celle de son premier grain ; les couches gardent des couleurs différentes.
      // Si cette couleur manque en cours de couche, on complète avec une autre qui n'est la couleur d'aucune couche.
      var main = {}, cur = -1, k;
      for (k = 0; k < slot.seg.length; k++) { var sg = slot.seg[k]; if (main[sg.b] === undefined) main[sg.b] = sg.c; if (sg.b === band) cur = sg.c; }
      var taken = {}; for (k in main) taken[main[k]] = 1;
      // Quelle couleur pour une nouvelle couche : celle qui a le plus de secondes de creusage en stock (au-delà de la réserve).
      // Chaque sable part donc à proportion de ce que creuse son ouvrier : tous se vendent, le blond ne passe pas
      // toujours devant (vécu : avec « le plus abondant », un sable doré tout juste débloqué n'était jamais versé).
      var c = -1, best = 1e-9, j, sc;
      if (cur >= 0 && s.inv[cur] - kp(keep, cur) >= 1e-9) c = cur;
      else for (j = 0; j < s.depth; j++) if (!taken[j] && s.inv[j] - kp(keep, j) > 1e-9 && (sc = (s.inv[j] - kp(keep, j)) / Math.max(0.5, production(s, j))) > best) { c = j; best = sc; }
      best = 1e-9;
      // Plus aucune couleur libre : on reprend une couleur déjà utilisée plutôt que de bloquer l'entonnoir
      // (sinon le sable d'une seule strate s'entasse pendant que le sablier attend).
      if (c < 0) for (j = 0; j < s.depth; j++) if (s.inv[j] - kp(keep, j) > best) { c = j; best = s.inv[j] - kp(keep, j); }
      if (c < 0) break;
      var take = Math.min(amt - done, s.inv[c] - kp(keep, c), end - slot.fill);
      s.inv[c] -= take; slot.fill += take; slot.val += take * STRATA[c].v; done += take;
      // Un seul morceau par (couche, couleur) : le complément d'une couche se dessine d'un bloc, et la sauvegarde reste petite.
      var hit = null; for (k = 0; k < slot.seg.length; k++) if (slot.seg[k].b === band && slot.seg[k].c === c) hit = slot.seg[k];
      if (hit) hit.n += take; else slot.seg.push({ c: c, b: band, n: take });
    }
    if (slot.fill >= sh.cap - 1e-6) { slot.fill = sh.cap; slot.st = s.seller ? 'run' : 'full'; slot.t = 0; }
    return done;
  }

  // Ce que rapporte vraiment un grain de la strate i, tous bonus compris (dans ta plus belle forme de sablier) : c'est ce qu'on affiche.
  function grainValue(s, i) { return STRATA[i].v * shapeOf(bestShape(s)).mult * boostMult(s, 'p') * repMult(s) * perkPrice(s) * upMult(s, 'p') * stallMult(s) * flowBonus(s); }
  function saleValue(s, slot) { return boostMult(s, 'p') * slot.val * shapeOf(slot.shape).mult * repMult(s) * perkPrice(s) * upMult(s, 'p') * stallMult(s); }
  function sell(s, slot) {
    var g = saleValue(s, slot);
    s.coins += g; s.earned += g; s.runEarned = (s.runEarned || 0) + g; s.sold++; if (g > s.best) s.best = g;
    if (slot.shape === 'etoile') s.won = true;
    // Le sablier repart vide, dans la plus belle forme disponible.
    for (var k in slot) delete slot[k]; var n = newSlot(bestShape(s)); for (k in n) slot[k] = n[k];
    return g;
  }
  function flip(s, slot) { if (slot.st === 'full') { slot.st = 'run'; slot.t = 0; return true; } return false; }

  // Fait avancer le jeu de dt secondes. Renvoie les ventes faites (pour l'affichage).
  function tick(s, dt) {
    var sales = [];
    drillStep(s, dt);
    if ((s.upChk = (s.upChk || 0) + dt) >= 1) { s.upChk = 0; upFreeze(s); }   // fige le prix des améliorations dès leur déblocage
    if (s.boost) { s.boost.t -= dt; if (s.boost.t <= 0) s.boost = null; }
    if (s.tapHeat > 0) s.tapHeat = Math.max(0, s.tapHeat - dt);
    autoHire(s); applyBest(s);
    for (var i = 0; i < s.depth; i++) s.inv[i] += production(s, i) * dt;
    var r = funnelFlow(s);
    if (flowMode(s)) flowSell(s, r * dt, sales);
    else {
      // Un seul entonnoir : il remplit le premier sablier disponible, puis passe au suivant.
      var left = r * dt;
      for (var f = 0; f < s.slots.length && left > 1e-9; f++) if (s.slots[f].st === 'fill') left -= pour(s, s.slots[f], left, orderReserve(s));
    }
    for (var k = 0; k < s.slots.length; k++) {
      var sl = s.slots[k];
      if (sl.st === 'full' && s.seller) { sl.st = 'run'; sl.t = 0; }
      if (sl.st === 'run') { sl.t += dt; if (sl.t >= RUN) { var g = sell(s, sl); sales.push({ k: k, g: g }); } }
    }
    return sales;
  }

  // En flux : l'entonnoir remplit un sablier en moins d'1,5 s. On ne retourne plus chaque sablier :
  // le sable coule en continu, vendu au prix de la plus belle forme, sans limite de nombre de sabliers.
  function flowMode(s) { return !!s.seller && s.slots.length >= 3 && funnelFlow(s) * 1.5 >= shapeOf(bestShape(s)).cap; }
  // En flux, chaque sablier au-delà du 3e ajoute +10 % au prix de vente.
  function flowBonus(s) { return flowMode(s) ? 1 + 0.1 * Math.max(0, s.slots.length - 3) : 1; }
  function flowSell(s, amt, sales) {
    var sh = shapeOf(bestShape(s)), keep = orderReserve(s), sur = [], tot = 0, i;
    for (i = 0; i < s.depth; i++) { sur[i] = Math.max(0, s.inv[i] - kp(keep, i)); tot += sur[i]; }
    var take = Math.min(amt, tot); if (take <= 1e-9) return;
    var val = 0;   // on puise dans chaque sable selon ce qu'il dépasse de la réserve : les strates baissent ensemble
    for (i = 0; i < s.depth; i++) { var t = take * sur[i] / tot; s.inv[i] -= t; val += t * STRATA[i].v; }
    var g = boostMult(s, 'p') * val * sh.mult * repMult(s) * perkPrice(s) * upMult(s, 'p') * stallMult(s) * flowBonus(s);
    s.coins += g; s.earned += g; s.runEarned = (s.runEarned || 0) + g;
    s.flowSold = (s.flowSold || 0) + take / sh.cap; while (s.flowSold >= 1) { s.sold++; s.flowSold--; }
    var one = g * sh.cap / take; if (one > s.best) s.best = one;
    if (sh.id === 'etoile') s.won = true;
    sales.push({ k: -1, g: g });
  }
  function drillStep(s, dt) { if (s.drill > 0) { s.drill -= dt; if (s.drill <= 0) { s.drill = 0; s.depth++; } } }
  // Taper sur le forage le fait avancer un peu (1 seconde par tape, plus avec de meilleurs outils).
  function tapDrill(s) { if (s.drill > 0) { drillStep(s, 1 + toolTier(s)); return true; } return false; }

  // Temps passé hors de l'appli : simulé par pas, plafonné par le Veilleur de nuit.
  function offline(s, now) {
    var secs = Math.max(0, Math.min((now - s.last) / 1000, OFFLINE_H[s.offline] * 3600));
    var before = s.coins, grains = s.inv.reduce(function (a, b) { return a + b; }, 0);
    // Le forage continue pendant tout le temps écoulé, même au-delà du plafond du Veilleur.
    var all = Math.max(0, (now - s.last) / 1000);
    if (s.drill > 0 && all > secs) drillStep(s, Math.min(s.drill, all - secs));
    var step = secs > 3600 ? 5 : 1, left = secs;
    while (left > 0) { var d = Math.min(step, left); tick(s, d); left -= d; }
    s.last = now;
    return { secs: secs, coins: s.coins - before, grains: s.inv.reduce(function (a, b) { return a + b; }, 0) - grains };
  }

  // Plus une strate est profonde, plus son sable est dur : une tape y rapporte autant de pièces qu'en surface, mais moins de grains
  // (divisé par la valeur du grain). Le clic reste utile au début et pour amorcer une strate, sans dépasser les ouvriers.
  function tapYield(s, i) { return tapPower(s) / STRATA[i].v; }
  function tapDig(s, i) { if (i < 0 || i >= s.depth) return 0; var p = tapYield(s, i); s.inv[i] += p; s.taps++; s.tapHeat = TAP_HEAT; return p; }
  function tapPour(s, k) { var sl = s.slots[k]; if (!sl) return 0; s.tapHeat = TAP_HEAT; if (sl.st === 'full') { flip(s, sl); return -1; } return pour(s, sl, tapPourAmount(s)); }

  // ---- Achats ----
  function canAfford(s, c) { return s.coins >= c - 1e-9; }
  function pay(s, c) { if (!canAfford(s, c)) return false; s.coins -= c; return true; }
  var buy = {
    worker: function (s, i) { return i < s.depth && !(i === 0 && taoLocked(s)) && pay(s, workerCost(i, s.workers[i])) && (s.workers[i]++, true); },
    unlock: function (s) { return s.depth < maxDepth(s) && !s.drill && pay(s, unlockCost(s.depth)) && (s.drill = drillTime(s, s.depth), true); },
    hand: function (s) { return pay(s, handCost(s.hand)) && (s.hand++, true); },
    funnel: function (s) { return s.funnel < FUNNEL_MAX && !funnelEnough(s) && pay(s, funnelCost(s.funnel)) && (s.funnel++, true); },
    // Tous les niveaux qu'il faut pour rattraper le creusage (autant que les pièces le permettent) ; renvoie le nombre acheté.
    funnelUp: function (s) { var n = 0; while (buy.funnel(s)) n++; return n; },
    seller: function (s) { return !s.seller && pay(s, SELLER_COST) && (s.seller = true, true); },
    slot: function (s) {
      if (s.slots.length >= MAX_SLOTS || !pay(s, slotCost(s.slots.length))) return false;
      s.slots.push(newSlot(bestShape(s))); return true;
    },
    offline: function (s) { return s.offline < OFFLINE_H.length - 1 && pay(s, offlineCost(s.offline)) && (s.offline++, true); },
    shape: function (s, id) {
      var sh = shapeOf(id); if (s.shapes.indexOf(id) >= 0 || sh.bands > colorsAvail(s) || !pay(s, sh.cost)) return false;
      s.shapes.push(id);
      applyBest(s);
      return true;
    }
  };
  // Nombre de sables que les sabliers peuvent recevoir en continu : les strates où un ouvrier creuse (au moins 1).
  function colorsAvail(s) { var n = 0; for (var i = 0; i < s.depth; i++) if (s.workers[i] > 0) n++; return Math.max(1, n); }
  function bestShape(s) { var b = 'classique', n = colorsAvail(s); SHAPES.forEach(function (sh) { if (s.shapes.indexOf(sh.id) >= 0 && sh.bands <= n) b = sh.id; }); return b; }
  // Les sabliers vides prennent la plus belle forme disponible ; un sablier qui attend un sable que personne ne creuse change de forme (son sable revient au sac).
  function applyBest(s) {
    var b = bestShape(s), n = colorsAvail(s);
    s.slots.forEach(function (sl, k) { if (sl.st === 'fill' && sl.shape !== b && (sl.fill === 0 || shapeOf(sl.shape).bands > n)) setShape(s, k, b); });
  }
  // Change la forme d'un sablier. Ce qu'il contenait retourne dans le sac.
  function setShape(s, k, id) {
    var sl = s.slots[k]; if (!sl || s.shapes.indexOf(id) < 0 || sl.st === 'run') return false;
    sl.seg.forEach(function (g) { s.inv[g.c] += g.n; });
    var n = newSlot(id); for (var key in sl) delete sl[key]; for (key in n) sl[key] = n[key]; return true;
  }

  var SUF = ['', 'k', 'M', 'Md', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function fmt(x) {
    if (!isFinite(x)) return '∞';
    if (x < 1000) return x < 10 && x % 1 ? x.toFixed(1).replace('.', ',') : String(Math.floor(x));
    var e = Math.min(SUF.length - 1, Math.floor(Math.log10(x) / 3)), m = x / Math.pow(1000, e);
    return (m < 10 ? m.toFixed(2) : m < 100 ? m.toFixed(1) : Math.floor(m).toString()).replace('.', ',') + ' ' + SUF[e];
  }

  var API = { funnelNeed: funnelNeed, FUNNEL_PERK: FUNNEL_PERK, funnelEnough: funnelEnough, funnelFlow: funnelFlow, grainValue: grainValue, digRate: digRate, orderReserve: orderReserve, flowMode: flowMode, flowBonus: flowBonus,
    BOOSTS: BOOSTS, BOOST_SECS: BOOST_SECS, boostMult: boostMult, catchStar: catchStar, newOrder: newOrder, orderStep: orderStep, acceptOrder: acceptOrder, declineOrder: declineOrder, craftPour: craftPour, sendOrder: sendOrder, orderBand: orderBand, orderValue: orderValue, incomeRate: incomeRate, ORDER_FLOOR: ORDER_FLOOR, orderSecs: orderSecs, OFFER_SECS: OFFER_SECS, ORDER_MULT: ORDER_MULT, REP_LOSS: REP_LOSS,
    UPGRADES: UPGRADES, upPrice: upPrice, UP_SECS: UP_SECS, UP_TIERS: UP_TIERS, hasUp: hasUp, upOf: upOf, stallLevel: stallLevel, upVisible: upVisible, upReady: upReady, canUp: canUp, buyUp: buyUp, upMult: upMult, stallMult: stallMult,
    PERKS: PERKS, STARS: STARS, lv: lv, starCost: starCost, buyStar: buyStar, STORM_MIN: STORM_MIN, FIB: FIB, has: has, perkOf: perkOf, maxDepth: maxDepth, drillTime: drillTime, drillSpeed: drillSpeed, perkPrice: perkPrice, stormGain: stormGain, SYN_LV: SYN_LV, synMult: synMult, QUESTS: QUESTS, questState: questState, questReward: questReward, claimQuest: claimQuest, stormBase: stormBase, UP_LV: UP_LV, upLevelNeed: upLevelNeed, canPerk: canPerk, buyPerk: buyPerk, storm: storm,
    DRILL: DRILL, tapDrill: tapDrill, STRATA: STRATA, SHAPES: SHAPES, TOOLS: TOOLS, TAO_HAND: TAO_HAND, toolTier: toolTier, handPower: handPower, handCost: handCost, taoLocked: taoLocked, HAND_X2: HAND_X2, RUN: RUN, MAX_SLOTS: MAX_SLOTS, OFFLINE_H: OFFLINE_H, SELLER_COST: SELLER_COST, MILESTONES: MILESTONES,
    unlockCost: unlockCost, eclatBonus: eclatBonus, tapMult: tapMult, TAP_BONUS: TAP_BONUS, workerCost: workerCost, workerMult: workerMult, funnelRate: funnelRate, funnelCost: funnelCost,
    slotCost: slotCost, repMult: repMult, offlineCost: offlineCost,
    newState: newState, load: load, production: production, tapPower: tapPower, tapYield: tapYield, tapPourAmount: tapPourAmount,
    pour: pour, tick: tick, offline: offline, tapDig: tapDig, tapPour: tapPour, sell: sell, saleValue: saleValue,
    buy: buy, setShape: setShape, shapeOf: shapeOf, bestShape: bestShape, colorsAvail: colorsAvail, fmt: fmt
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SDM = API;
})(this);
