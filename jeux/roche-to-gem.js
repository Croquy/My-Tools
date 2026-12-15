/* Roche to Gem : moteur du jeu (physique Matter.js, machines, robots, économie), sans DOM.
   Le dessin et l'interface sont dans jeux/roche-to-gem.html. Fiche : docs/roche-to-gem.md.
   Chargé dans la page (global RTG) et dans les tests Node (require). Repère : 360 x 720, y vers le bas. */
(function (root) {
  'use strict';
  const Matter = (typeof module !== 'undefined' && module.exports) ? require('./lib/matter/matter.min.js') : root.Matter;
  const { Engine, Bodies, Body, Composite, Vertices } = Matter;

  const W = 360, H = 720;
  /* Géométrie du puits (voir docs/roche-to-gem.md pour le schéma). */
  const G = {
    wallL: 16, wallR: 344, ceil: 170, shelfY: 300, ledgeX: 150, floorY: 650,
    pipeX: 250, pipeW: 48, spawnY: 178,
    pistonY: 280, pistonH: 36, headW: 14, xRet: 312, xExt: 160, rodX: 322,
    crushY: 430, rollerR: 30, sawX: [48, 118], nipX: 83,   // deux scies côte à côte ; nipX : milieu, là où elles se rejoignent
    furnaceX: 232, furnaceTop: 580, entryX: 222
  };
  const SHARD_R = 2.8, SHARD_MAX = 60, ROCK_MAX_SHELF = 3, ROCK_MAX_SHAFT = 4;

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
    { n: 'Diamant',   v: 120, gem: '#d9f7ff' }
  ];

  /* ---------- Économie (formules pures, testées) ---------- */
  const BASE = { ore: 20, piston: 15, crush: 18, robot: 25 };
  const GROW = { ore: 1.9, piston: 1.7, crush: 1.7, robot: 1.9 };   // réglés au robot d'équilibrage (docs/roche-to-gem.md)
  const PISTON_MAX = 11;                                           // au-delà, le déplacement n'accélère plus
  const cost = (kind, lvl) => Math.floor(BASE[kind] * Math.pow(GROW[kind], lvl - 1));
  const maxed = (kind, lvl) => kind === 'piston' && lvl >= PISTON_MAX;
  /* Cycle du piston : sortie (mv), pause sortie, retour (mv), repos fixe REST (la roche tombe pendant ce temps, piston rentré).
   L'amélioration ne raccourcit que le déplacement : à tout niveau, la roche a le temps de tomber devant la tête. */
const REST = .6, HOLD = .05;
const pistonMove = L => Math.max(.35, 2.8 * Math.pow(.83, L - 1));       // niveau 1 : 2,8 s pour sortir (cycle de 6,3 s), niveau 11 : 0,43 s
const pistonPeriod = L => REST + HOLD + 2 * pistonMove(L);          // secondes pour un aller-retour du piston
  /* Réserve du tuyau : les roches s'accumulent toutes seules, le joueur les lâche au toucher (une toutes les DROP_GAP s en maintenant).
     L'amélioration Minerai agrandit la réserve (+1 tous les 2 niveaux) et accélère le rechargement. */
  const DROP_GAP = .25;
  const pipeCap = L => 5 + Math.floor((L - 1) / 2);
  const pipeReload = L => Math.max(.7, 5 * Math.pow(.92, L - 1));  // secondes pour une roche prête : 5 s au départ
  const oreTier = L => Math.min(9, Math.floor((L - 1) / 2));
  const ECO = { ore: 1.05, stage: .1 };
  const oreMult = L => Math.pow(ECO.ore, L - 1);
  const stageMult = n => 1 + ECO.stage * (n - 1);
  const crushDps = C => 1 + .35 * (C - 1);
  const rockHp = t => 4 + .8 * t;
  const shardsPer = C => Math.min(8, 3 + Math.floor((C - 1) / 4));
  const robotCount = R => Math.min(6, 2 + Math.floor((R - 1) / 3));
  const robotSpeed = R => 40 * Math.pow(1.07, R - 1);
  const robotCap = R => Math.min(5, 1 + Math.floor((R - 1) / 4));
  const GOAL = { base: 60, g: 1.5 };
  const stageGoal = n => Math.round(GOAL.base * Math.pow(GOAL.g, n - 1) / 5) * 5;
  const shardValue = (tier, lv, stage) => Math.max(1, Math.round(TIERS[tier].v * oreMult(lv.ore) * stageMult(stage) * 10) / 10);

  function fmt(n) {
    n = Math.floor(n);
    if (n < 1000) return String(n);
    const u = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'K']];
    for (const [d, s] of u) if (n >= d) return (n / d).toFixed(n / d < 10 ? 2 : n / d < 100 ? 1 : 0).replace(/\.?0+$/, '') + s;
    return String(n);
  }

  function newState() {
    return { v: 1, money: 0, stage: 1, progress: 0, lv: { ore: 1, piston: 1, crush: 1, robot: 1 }, earned: 0, stock: 2 };
  }
  function sanitize(d) {
    const s = newState();
    if (!d || typeof d !== 'object') return s;
    const num = (x, def) => (typeof x === 'number' && isFinite(x) && x >= 0) ? x : def;
    s.money = num(d.money, 0); s.stage = Math.max(1, Math.floor(num(d.stage, 1))); s.progress = num(d.progress, 0); s.earned = num(d.earned, 0);
    for (const k of Object.keys(s.lv)) s.lv[k] = Math.max(1, Math.floor(num(d.lv && d.lv[k], 1)));
    s.lv.piston = Math.min(s.lv.piston, PISTON_MAX);
    s.stock = Math.min(num(d.stock, s.stock), pipeCap(s.lv.ore));      // vieilles sauvegardes : réserve de départ
    return s;
  }

  /* ---------- Simulation ---------- */
  const CAT = { STATIC: 1, ROCK: 2, SHARD: 4, PISTON: 8 };
  const FIXED = 1 / 60;

  function createGame(opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const state = opts.state ? sanitize(opts.state) : newState();
    const engine = Engine.create({ enableSleeping: false });
    engine.gravity.y = 1;
    const world = engine.world;

    const solid = { isStatic: true, friction: .8, frictionStatic: 1, restitution: .1, collisionFilter: { category: CAT.STATIC, mask: CAT.ROCK | CAT.SHARD } };
    const rect = (x0, y0, x1, y1) => Bodies.rectangle((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, solid);
    const statics = [
      rect(-40, 100, G.wallL, 780),                                  // mur gauche
      rect(G.wallR, 100, 400, 780),                                  // mur droit
      rect(-40, 100, G.pipeX - G.pipeW / 2, G.ceil),                 // plafond, de part et d'autre du tuyau
      rect(G.pipeX + G.pipeW / 2, 100, 400, G.ceil),
      rect(G.ledgeX, G.shelfY, 400, G.furnaceTop),                   // étagère du piston et brique en dessous
      rect(G.furnaceX, G.furnaceTop, 400, 780),                      // fonderie
      rect(-40, G.floorY, 400, 780)                                  // sol
    ];
    /* Broyeur : deux grandes scies circulaires côte à côte (rayon 30, écart de 10 entre elles). Les roches (rayon >= 14) restent
       dans le creux au-dessus ; les éclats (diamètre 5,6) passent dans l'écart. Celle de gauche tourne dans le sens horaire,
       celle de droite dans l'autre : le haut des deux avance vers le milieu et happe la roche. */
    const rollers = [];
    G.sawX.forEach((x, i) => {
      const b = Bodies.circle(x, G.crushY, G.rollerR, solid);
      rollers.push({ x, body: b, ang: i * .5 });
      statics.push(b);
    });
    Composite.add(world, statics);

    const head = Bodies.rectangle(G.xRet, G.pistonY, G.headW, G.pistonH, {
      friction: .3, frictionAir: 0, density: .05, inertia: Infinity,
      collisionFilter: { category: CAT.PISTON, mask: CAT.ROCK }
    });
    Composite.add(world, head);
    /* Tige : de la tête au support du mur. Elle est pleine : une roche qui tombe dessus y reste posée (elle ne la traverse plus),
       puis tombe devant la tête quand celle-ci rentre. Sa longueur suit la tête à chaque pas. */
    const rodTop = G.pistonY - G.pistonH / 2;
    const rod = Bodies.rectangle(G.xRet + 14, G.pistonY, 14, G.pistonH, { isStatic: true, friction: .8, restitution: .05, collisionFilter: { category: CAT.STATIC, mask: CAT.ROCK } });
    Composite.add(world, rod);
    function fitRod() {
      const rx0 = Math.min(head.position.x + G.headW / 2, G.rodX - 3);
      Body.setVertices(rod, Vertices.fromPath([rx0, rodTop, G.rodX, rodTop, G.rodX, rodTop + G.pistonH, rx0, rodTop + G.pistonH].join(' ')));
      Body.setPosition(rod, { x: (rx0 + G.rodX) / 2, y: G.pistonY });
    }
    fitRod();

    const sim = {
      state, engine, W, H, G, TIERS, rollers, head, rocks: [], shards: [], robots: [], events: [], bites: [],
      mv: pistonMove(state.lv.piston), period: pistonPeriod(state.lv.piston), cyc: 2 * pistonMove(state.lv.piston) + HOLD, phase: 0, spawnedThis: false, hold: false, cool: 0, spawned: 0, delivered: 0, time: 0, acc: 0, crushedRocks: 0, shake: 0
    };

    function refreshRobots() {
      const n = robotCount(state.lv.robot);
      while (sim.robots.length < n) {
        const i = sim.robots.length;
        sim.robots.push({ i, x: 40 + i * 30, st: 'idle', target: null, carry: [], t: 0, face: 1, hue: i % 3 });
      }
    }
    refreshRobots();

    /* --- apparition d'une roche au bout du tuyau --- */
    function trySpawn() {
      const onShelf = sim.rocks.filter(r => r.body.position.x > G.ledgeX).length;
      const inShaft = sim.rocks.length - onShelf;
      if (onShelf >= ROCK_MAX_SHELF || inShaft >= ROCK_MAX_SHAFT) return false;
      const top = oreTier(state.lv.ore);
      const tier = (top === 0 || rng() < .55) ? top : Math.floor(rng() * top);
      const r = 14 + tier * .9;
      const body = Bodies.polygon(G.pipeX + (rng() - .5) * 14, G.spawnY, 7, r, {
        friction: .7, frictionStatic: 1, restitution: .15, density: .002, frictionAir: .008,
        collisionFilter: { category: CAT.ROCK, mask: CAT.STATIC | CAT.ROCK | CAT.PISTON }
      });
      Body.setAngle(body, rng() * 6.28);
      Body.setAngularVelocity(body, (rng() - .5) * .1);
      Composite.add(world, body);
      const hp = rockHp(tier);
      sim.rocks.push({ body, tier, r, hp, hpMax: hp });
      sim.spawned++;
      return true;
    }

    /* Lâcher une roche : il faut du stock et de la place sur l'étagère. Renvoie vrai si elle est tombée. */
    function release() {
      if (state.stock < 1) { sim.events.push({ k: 'empty' }); return false; }
      if (!trySpawn()) { sim.events.push({ k: 'full' }); return false; }
      state.stock -= 1; sim.cool = DROP_GAP;
      sim.events.push({ k: 'drop' });
      return true;
    }
    sim.press = function () { sim.hold = true; if (sim.cool <= 0) release(); };     // toucher : une roche tout de suite, puis au rythme si on garde le doigt
    sim.unpress = function () { sim.hold = false; };

    function addShard(x, y, tier, value, merged) {
      const b = Bodies.circle(x, y, SHARD_R, {
        restitution: .35, friction: .2, density: .002, frictionAir: .004,
        collisionFilter: { category: CAT.SHARD, mask: CAT.STATIC | CAT.SHARD }
      });
      Composite.add(world, b);
      const s = { body: b, tier, v: value, m: merged || 1, claimed: null, still: 0 };
      sim.shards.push(s);
      return s;
    }
    function removeShard(s) {
      Composite.remove(world, s.body);
      const i = sim.shards.indexOf(s); if (i >= 0) sim.shards.splice(i, 1);
    }

    function crush(rock) {
      const p = rock.body.position;
      const n = shardsPer(state.lv.crush);
      const val = shardValue(rock.tier, state.lv, state.stage);
      for (let k = 0; k < n; k++) {
        const s = addShard(G.nipX + (rng() - .5) * 14, G.crushY + G.rollerR + 5 + rng() * 4, rock.tier, val);
        Body.setVelocity(s.body, { x: (rng() - .5) * 2.4, y: .5 + rng() * 1.2 });
      }
      Composite.remove(world, rock.body);
      sim.rocks.splice(sim.rocks.indexOf(rock), 1);
      sim.crushedRocks++;
      sim.shake = .25;
      sim.events.push({ k: 'crush', x: p.x, y: G.crushY, tier: rock.tier });
    }

    /* --- le piston : va-et-vient, plateau en position rentrée pour laisser tomber la roche --- */
    function pistonX(c, mv) {                                          // c : secondes écoulées dans le cycle
      const s = c < mv ? c / mv : c < mv + HOLD ? 1 : c < 2 * mv + HOLD ? 1 - (c - mv - HOLD) / mv : 0;
      const e = .5 - .5 * Math.cos(Math.PI * s);
      return G.xRet + (G.xExt - G.xRet) * e;
    }

    /* --- les robots --- */
    const floorShards = () => sim.shards.filter(s => !s.claimed && s.body.position.y > G.floorY - 12 && s.body.position.x < G.furnaceX - 4);
    function tickRobots(dt) {
      const R = state.lv.robot, speed = robotSpeed(R), cap = robotCap(R);
      for (const r of sim.robots) {
        r.t += dt;
        if (r.st === 'idle') {
          let best = null, bd = 1e9;
          for (const s of floorShards()) { const d = Math.abs(s.body.position.x - r.x); if (d < bd) { bd = d; best = s; } }
          if (best) { best.claimed = r; r.target = best; r.st = 'go'; }
          else {                                                      // sans éclat : retour au coin
            const home = 40 + r.i * 30, d = home - r.x;
            if (Math.abs(d) > 1) { r.x += Math.sign(d) * Math.min(Math.abs(d), speed * .5 * dt); r.face = Math.sign(d); }
          }
        } else if (r.st === 'go') {
          const s = r.target;
          if (!s || sim.shards.indexOf(s) < 0) { r.st = 'idle'; r.target = null; continue; }
          const d = s.body.position.x - r.x;
          if (Math.abs(d) <= 4) {
            r.carry = [s]; removeShard(s);                            // ramasse l'éclat, puis ceux d'à côté (capacité)
            const near = floorShards().filter(o => Math.abs(o.body.position.x - r.x) < 36)
              .sort((a, b) => Math.abs(a.body.position.x - r.x) - Math.abs(b.body.position.x - r.x)).slice(0, cap - 1);
            for (const o of near) { r.carry.push(o); removeShard(o); }
            r.target = null; r.st = 'deliver';
          } else { r.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt); r.face = Math.sign(d); }
        } else if (r.st === 'deliver') {
          const d = G.entryX - r.x;
          if (Math.abs(d) <= 3) { r.st = 'drop'; r.t = 0; }
          else { r.x += Math.sign(d) * Math.min(Math.abs(d), speed * dt); r.face = Math.sign(d); }
        } else if (r.st === 'drop') {                                 // brève pause devant la fonderie, puis on encaisse
          r.face = 1;
          if (r.t >= .18) {
            let gain = 0;
            for (const s of r.carry) gain += s.v;
            r.carry = []; r.st = 'idle'; r.t = 0;
            gain = Math.round(gain * 10) / 10;
            state.money += gain; state.earned += gain; state.progress += gain; sim.delivered += gain;
            sim.events.push({ k: 'float', x: G.entryX + 2, y: G.floorY - 34, text: '+$' + fmt(gain), gain });
            sim.events.push({ k: 'furnace' });
            while (state.progress >= stageGoal(state.stage)) {
              state.progress -= stageGoal(state.stage); state.stage++;
              sim.events.push({ k: 'stage', stage: state.stage });
            }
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
      const tier = Math.max(bi.tier, bj.tier), v = bi.v + bj.v, m = bi.m + bj.m;
      removeShard(bi); removeShard(bj);
      addShard(x, y, tier, v, m);
    }

    function tick(dt) {
      sim.time += dt;
      // piston : les durées du cycle sont fixées au début de chaque cycle
      sim.cyc += dt;
      if (sim.cyc >= sim.period) { sim.cyc -= sim.period; sim.mv = pistonMove(state.lv.piston); sim.period = pistonPeriod(state.lv.piston); sim.spawnedThis = false; }
      sim.phase = sim.cyc / sim.period;
      // réserve du tuyau : se remplit seule, en pause quand elle est pleine
      const cap = pipeCap(state.lv.ore);
      state.stock = state.stock < cap ? Math.min(cap, state.stock + dt / pipeReload(state.lv.ore)) : cap;
      sim.cool = Math.max(0, sim.cool - dt);
      if (sim.hold && sim.cool <= 0) release();
      const nx = pistonX(sim.cyc, sim.mv);
      // au retour la tête passe à travers les roches tombées derrière elle (sinon elle les écraserait contre le mur)
      head.collisionFilter.mask = sim.cyc >= sim.mv + HOLD ? 0 : CAT.ROCK;
      Body.setVelocity(head, { x: nx - head.position.x, y: 0 });                // vitesse Matter = px par pas
      Body.setPosition(head, { x: nx, y: G.pistonY });
      Body.setAngle(head, 0);
      fitRod();
      // rouleaux (rotation visuelle)
      const om = Math.min(10, 1.4 + .5 * state.lv.crush);                            // vitesse visuelle : monte avec le Broyeur
      rollers.forEach((r, i) => { r.ang += om * dt * (i % 2 ? -1 : 1); });
      // aspiration : une roche qui touche une scie est tirée doucement vers le milieu, pour ne pas rester posée sur le côté
      sim.bites.length = 0;
      for (const rock of sim.rocks) {
        const p = rock.body.position;
        if (p.x >= G.ledgeX || p.y < G.crushY - G.rollerR - 60 || p.y > G.crushY + 4) continue;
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

      Engine.update(engine, dt * 1000);

      // roches : dégâts sur le broyeur, nettoyage des évadées
      const dps = crushDps(state.lv.crush);
      for (const rock of sim.rocks.slice()) {
        const p = rock.body.position;
        if (p.x < -20 || p.x > W + 20 || p.y > H + 20 || p.y < 100) { Composite.remove(world, rock.body); sim.rocks.splice(sim.rocks.indexOf(rock), 1); continue; }
        if (p.x > G.xRet + 12 && p.y > G.shelfY - 60 && p.y < G.shelfY + 5) {            // garde-fou : roche coincée contre le mur, derrière la tête
          Composite.remove(world, rock.body); sim.rocks.splice(sim.rocks.indexOf(rock), 1); continue;
        }
        if (p.x < G.ledgeX && p.y > G.crushY - 62 && p.y < G.crushY + 6) {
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
    sim.canBuy = kind => !maxed(kind, state.lv[kind]) && state.money >= cost(kind, state.lv[kind]);
    sim.buy = function (kind) {
      if (!sim.canBuy(kind)) return false;
      state.money -= cost(kind, state.lv[kind]);
      state.lv[kind]++;
      if (kind === 'robot') refreshRobots();
      sim.events.push({ k: 'buy', kind });
      return true;
    };
    return sim;
  }

  const API = {
    W, H, G, TIERS, BASE, GROW, GOAL, ECO, PISTON_MAX, SHARD_MAX, SHARD_R,
    cost, maxed, pistonPeriod, pistonMove, REST, DROP_GAP, pipeCap, pipeReload, oreTier, oreMult, stageMult, crushDps, rockHp, shardsPer, robotCount, robotSpeed, robotCap,
    stageGoal, shardValue, fmt, newState, sanitize, createGame
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RTG = API;
})(this);
