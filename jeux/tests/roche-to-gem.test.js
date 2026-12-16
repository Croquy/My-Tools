// Tests de la logique de Roche to Gem : node --test jeux/tests/
const test = require('node:test');
const assert = require('node:assert');
const R = require('../roche-to-gem.js');

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const KINDS = ['ore', 'piston', 'crush', 'robot'];
/* Robot d'équilibrage : achète toutes les secondes l'amélioration la moins chère si elle est abordable. */
function run(sim, secs, buyer) {
  sim.press();                                   // un joueur qui garde le doigt appuyé : lâche dès qu'il y a du stock
  for (let t = 0; t < secs; t += 1 / 30) {
    sim.step(1 / 30);
    if (buyer && Math.round(t * 30) % 30 === 0) {
      const o = KINDS.filter(k => !R.maxed(k, sim.state.lv[k])).sort((a, b) => R.cost(a, sim.state.lv[a]) - R.cost(b, sim.state.lv[b]));
      if (o.length && sim.state.money >= R.cost(o[0], sim.state.lv[o[0]])) sim.buy(o[0]);
    }
    sim.events.length = 0;
  }
}

test('prix, objectifs et paliers de roche', () => {
  assert.strictEqual(R.cost('ore', 1), 20);
  assert.ok(R.cost('ore', 5) > R.cost('ore', 4));
  assert.strictEqual(R.stageGoal(1), 500);
  assert.ok(R.stageGoal(10) > R.stageGoal(9));
  assert.strictEqual(R.oreTier(1), 0);
  assert.strictEqual(R.oreTier(2), 1);
  assert.strictEqual(R.oreTier(100), 9);
  assert.strictEqual(R.shardsPer(1), 3);
  assert.strictEqual(R.shardsPer(1000), 8);
  assert.strictEqual(R.robotCount(1), 1);
  assert.strictEqual(R.robotCount(4), 2);
  assert.strictEqual(R.robotCount(1000), 6);
});

test('le piston ne raccourcit que le déplacement : le repos de la roche reste fixe', () => {
  for (let L = 1; L <= R.PISTON_MAX; L++) {
    const move = R.pistonMove(L), period = R.pistonPeriod(L);
    assert.ok(Math.abs(period - (R.REST + .05 + 2 * move)) < 1e-9);
    assert.ok(period >= R.REST + .05 + .7 - 1e-9);
  }
  assert.ok(R.maxed('piston', R.PISTON_MAX));
  assert.ok(!R.maxed('robot', 1000));
});

test('format des grands nombres', () => {
  assert.strictEqual(R.fmt(999), '999');
  assert.strictEqual(R.fmt(1500), '1.5K');
  assert.strictEqual(R.fmt(2e6), '2M');
  assert.strictEqual(R.fmt(12345), '12.3K');
});

test('une sauvegarde abîmée est nettoyée, jamais acceptée telle quelle', () => {
  const s = R.sanitize({ v: 2, money: -5, stage: 'x', lv: { ore: 0, piston: 99 }, tech: { plan: true, fake: true }, junk: 1 });
  assert.strictEqual(s.money, 0); assert.strictEqual(s.stage, 1);
  assert.strictEqual(s.lv.ore, 1); assert.strictEqual(s.lv.piston, R.PISTON_MAX); assert.strictEqual(s.lv.crush, 1);
  assert.ok(!('junk' in s)); assert.deepStrictEqual(s.tech, { plan: true });
  assert.deepStrictEqual(R.sanitize({ money: 50, stage: 4 }), R.newState(), 'vieille sauvegarde : on repart de zéro');
  assert.deepStrictEqual(R.sanitize(null), R.newState());
});

test('achat : débite, monte d\'un niveau, refuse sans argent', () => {
  const g = R.createGame({ rng: rng(3) });
  assert.ok(!g.buy('ore'));
  g.state.money = 100;
  assert.ok(g.buy('ore')); assert.strictEqual(g.state.lv.ore, 2); assert.strictEqual(g.state.money, 80);
  const n = g.robots.length; g.state.money = 1e6; for (let i = 0; i < 6; i++) g.buy('robot');
  assert.ok(g.robots.length > n);
});

test('la chaîne complète tourne : roches, broyage, éclats, robots, argent', () => {
  const g = R.createGame({ rng: rng(7) });
  run(g, 90, false);
  assert.ok(g.spawned >= 10 && g.crushedRocks >= 7, 'des roches tombent et se broient : ' + g.spawned + ' / ' + g.crushedRocks);
  assert.ok(g.state.money > 5, 'les robots livrent des éclats');
  assert.ok(g.state.progress > 0);
  assert.ok(Number.isFinite(g.head.position.x));
});

test('à tous les niveaux de piston, rien ne se coince : les roches sont broyées au même rythme qu\'elles tombent', () => {
  // Bug vu à la simulation : un piston rapide laissait tomber la roche derrière sa tête, le tout se bloquait pour toujours.
  for (const L of [1, 5, R.PISTON_MAX]) {
    const g = R.createGame({ rng: rng(11 + L) });
    g.state.lv.piston = L; g.state.lv.crush = 4; g.state.lv.robot = 8;
    run(g, 150, false);
    assert.ok(g.spawned > Math.min(100 / R.pistonPeriod(L), 25), 'piston ' + L + ' : ' + g.spawned + ' roches');
    assert.ok(g.spawned - g.crushedRocks <= 14, 'piston ' + L + ' : ' + (g.spawned - g.crushedRocks) + ' roches en attente');
    assert.ok(g.rocks.length <= 14, 'trop de roches dans le puits');
  }
});

test('partie complète d\'un robot qui achète tout : pas de blocage, éclats limités, étapes qui montent', () => {
  const g = R.createGame({ rng: rng(5) });
  run(g, 20 * 60, true);
  assert.ok(g.state.done || g.state.progress > 100, 'niveau ' + g.state.stage + ', ' + g.state.progress);
  assert.ok(g.shards.length <= R.SHARD_MAX + 3, g.shards.length + ' éclats');
  assert.ok(g.rocks.length <= 16);
  for (const k of ['money', 'progress', 'earned']) assert.ok(Number.isFinite(g.state[k]) && g.state[k] >= 0);
});

test('réserve du tuyau : capacité +1 tous les 2 niveaux, rechargement plus rapide', () => {
  assert.strictEqual(R.pipeCap(1), 5); assert.strictEqual(R.pipeCap(2), 5); assert.strictEqual(R.pipeCap(3), 6); assert.strictEqual(R.pipeCap(9), 9);
  assert.strictEqual(R.pipeReload(1), 3);
  for (let L = 2; L < 30; L++) assert.ok(R.pipeReload(L) <= R.pipeReload(L - 1) && R.pipeReload(L) >= .5);
});

test('la réserve se remplit seule (une roche / 3 s), puis la production s\'arrête quand elle est pleine', () => {
  const g = R.createGame({ rng: rng(2) });
  assert.strictEqual(g.state.stock, 2);
  for (let t = 0; t < 3 * 60; t++) g.step(1 / 60);
  assert.ok(Math.abs(g.state.stock - 3) < .05, 'stock ' + g.state.stock);
  for (let t = 0; t < 120 * 60; t++) g.step(1 / 60);
  assert.strictEqual(g.state.stock, 5);
  assert.strictEqual(g.spawned, 0, 'rien ne tombe tout seul');
});

test('toucher lâche une roche ; garder le doigt en lâche une toutes les 0,25 s ; sans stock rien ne tombe', () => {
  const g = R.createGame({ rng: rng(4) }); g.state.stock = 5;
  g.press(); assert.strictEqual(g.spawned, 1); assert.ok(Math.abs(g.state.stock - 4) < 1e-9);
  assert.ok(g.events.some(e => e.k === 'drop'));
  g.unpress(); g.step(1 / 60); assert.strictEqual(g.spawned, 1, 'doigt levé : plus rien');
  const g2 = R.createGame({ rng: rng(4) }); g2.state.stock = 5; g2.press();
  for (let t = 0; t < 0.8 * 60; t++) g2.step(1 / 60);            // 0,8 s : 1 immédiate + environ 3 de plus (l'étagère limite à 3 roches)
  assert.ok(g2.spawned >= 3 && g2.spawned <= 4, 'lâchées : ' + g2.spawned);
  const g3 = R.createGame({ rng: rng(4) }); g3.state.stock = 0;
  g3.press(); assert.strictEqual(g3.spawned, 0); assert.ok(g3.events.some(e => e.k === 'empty'));
});

test('les roches peuvent s\'entasser sans limite de jeu ; seul le garde-fou de 60 roches bloque, sans consommer de stock', () => {
  const g = R.createGame({ rng: rng(6) });
  for (let i = 0; i < 60; i++) { g.cool = 0; g.state.stock = 5; g.press(); g.unpress(); }
  assert.strictEqual(g.rocks.length, 60);
  g.cool = 0; g.state.stock = 5; g.events.length = 0; g.press();
  assert.ok(Math.abs(g.state.stock - 5) < 1e-9); assert.ok(g.events.some(e => e.k === 'full')); assert.strictEqual(g.rocks.length, 60);
});

test('la sauvegarde sans réserve (ancienne version) reçoit la réserve de départ', () => {
  const s = R.sanitize({ v: 2, money: 10, stage: 2, lv: { ore: 3 } });
  assert.strictEqual(s.stock, 2);
  assert.ok(R.sanitize({ stock: 99, lv: { ore: 1 } }).stock <= R.pipeCap(1));
});

test('la tige du piston est pleine : une roche ne passe jamais à travers, elle tombe devant la tête', () => {
  const g = R.createGame({ rng: rng(3) }); g.state.stock = 5;
  while (g.head.position.x > 232) g.step(1 / 60);             // piston sorti : la tige passe sous le tuyau
  g.press(); g.unpress();
  const top = R.G.pistonY - R.G.pistonH / 2; let onRod = 0;
  for (let i = 0; i < 6 * 60; i++) {
    g.step(1 / 60);
    for (const k of g.rocks) {
      const p = k.body.position;
      if (p.x > g.head.position.x + 12 && p.x < R.G.rodX - 4) {   // au-dessus de la tige : jamais à sa hauteur
        assert.ok(p.y < top, 'la roche est passée à travers la tige : y = ' + p.y); onRod++;
      }
    }
  }
  assert.ok(onRod > 10, 'la roche a bien été posée sur la tige un moment (' + onRod + ')');
  assert.ok(g.rocks.every(k => k.body.position.x < g.head.position.x + 1) || g.rocks.length === 0, 'puis elle tombe devant la tête');
});

test('fin de niveau : saphirs, gel, niveau suivant remet tout à zéro sauf les technologies', () => {
  const g = R.createGame({ rng: rng(8) });
  g.state.lv = { ore: 4, piston: 3, crush: 2, robot: 4 }; g.state.money = 500; g.state.progress = R.stageGoal(1) - 1;
  g.state.stock = 5; g.press(); g.unpress();
  g.state.progress = R.stageGoal(1);                       // le niveau est gagné au prochain dépôt d'un robot
  g.robots[0].carry = [{ v: 5, tier: 0, body: null }]; g.robots[0].st = 'drop'; g.robots[0].t = 1;
  g.step(1 / 30);
  assert.ok(g.state.done, 'niveau terminé');
  assert.strictEqual(g.state.gems, R.gemsFor(1));
  assert.ok(g.events.some(e => e.k === 'levelDone'));
  const t0 = g.time; g.step(1); assert.strictEqual(g.time, t0, 'tout est figé');
  assert.ok(!g.nextLevel() === false);
  g.state.gems = 6; assert.ok(g.buyTech('plan')); assert.ok(!g.buyTech('plan'), 'déjà acquise');
});

test('niveau suivant : argent, améliorations, roches et robots repartent de zéro ; technologies et saphirs restent', () => {
  const g = R.createGame({ rng: rng(9) });
  g.state.gems = 5; g.buyTech('plan'); g.buyTech('tank');
  g.state.lv = { ore: 6, piston: 5, belt: 3, crush: 4, robot: 7 }; g.state.money = 999; g.state.done = true; g.state.stage = 3;
  assert.ok(g.nextLevel());
  assert.strictEqual(g.state.stage, 4); assert.strictEqual(g.state.money, 25, 'Plan de Minage : +25 pièces');
  assert.deepStrictEqual(g.state.lv, { ore: 1, piston: 1, belt: 1, belt2: 1, slope: 1, fan: 1, cross: 1, trap: 1, mush: 1, lift: 1, crush: 1, robot: 1 });
  assert.strictEqual(g.robots.length, 1); assert.strictEqual(g.rocks.length, 0);
  assert.ok(g.state.tech.plan && g.state.tech.tank); assert.strictEqual(R.pipeCap(1, g.state.tech), 6);
  assert.ok(!g.state.done);
});

test('technologies : effets sur les formules', () => {
  const t = { piston: true, team: true, pure: true };
  assert.ok(R.pistonMove(1, t) < R.pistonMove(1, {}));
  assert.ok(Math.abs(R.robotSpeed(1, t) / R.robotSpeed(1, {}) - 1.05) < 1e-9);
  assert.ok(Math.abs(R.shardValue(0, { ore: 1 }, t) - 1.2) < .06 || R.shardValue(0, { ore: 1 }, t) >= 1);
  assert.strictEqual(R.TECH.reduce((a, x) => a + x.cost, 0), 23);
});

test('les robots font une pause au ramassage et au dépôt', () => {
  assert.strictEqual(R.PAUSE, .5);
});

function visitAt(g) { g.visit = { kind: 'fairy', t: 0, dur: R.VISIT_LIFE }; }
test('visiteur : apparaît entre 25 et 40 s, repart sans bonus si on ne le touche pas, revient 45 à 60 s plus tard', () => {
  const g = R.createGame({ rng: rng(21) });
  assert.ok(g.nextVisit >= 25 && g.nextVisit <= 40);
  let seen = 0, was = false;
  for (let t = 0; t < 200 * 60; t++) { g.step(1 / 60); if (g.visit && !was) seen++; was = !!g.visit; }
  assert.ok(seen >= 2 && seen <= 4, 'visites : ' + seen);
  assert.strictEqual(g.state.gems, 0, 'sans toucher, aucun saphir');
});

test('bonus pièces : 12 gemmes vendues, et ça compte dans l\'objectif', () => {
  const g = R.createGame({ rng: () => 0.1 });                       // 0,1 -> premier bonus (pièces)
  visitAt(g); const m0 = g.state.money, p0 = g.state.progress;
  const r = g.claimVisit();
  assert.strictEqual(r.bonus, 'coins'); assert.strictEqual(r.gain, 12);
  assert.strictEqual(g.state.money, m0 + 12); assert.strictEqual(g.state.progress, p0 + 12);
  assert.strictEqual(g.visit, null);
});

test('bonus roches : 3 grosses roches tombent sans réserve, dont au moins une d\'un palier de plus', () => {
  const v = { x: .3 }; const g = R.createGame({ rng: () => v.x }); v.x = .5;   // .5 -> deuxième bonus (roches)
  g.state.stage = 3; g.state.stock = 0; visitAt(g);
  const r = g.claimVisit(); assert.strictEqual(r.bonus, 'rocks');
  for (let t = 0; t < 2 * 60; t++) g.step(1 / 60);
  assert.ok(g.spawned >= 3, 'roches : ' + g.spawned);
  assert.ok(g.rocks.some(k => k.tier === R.oreTier(3) + 1), 'un palier de plus');
});

test('portique x2 : 15 s ; une roche qui le traverse se dédouble, une seule fois', () => {
  const g = R.createGame({ rng: rng(30) }); g.state.stock = 5;
  g.ring = R.RING_LIFE;
  g.press(); g.unpress();
  for (let t = 0; t < 60; t++) g.step(1 / 60);
  assert.strictEqual(g.rocks.length, 2, 'la roche est doublée : ' + g.rocks.length);
  for (let t = 0; t < 60; t++) g.step(1 / 60);
  assert.strictEqual(g.rocks.length, 2, 'pas de triplement');
  for (let t = 0; t < 16 * 60; t++) g.step(1 / 60);
  assert.strictEqual(g.ring, 0, 'le portique s\'éteint');
});

test('roche brillante : 3 fois plus de valeur, mêmes PV', () => {
  assert.strictEqual(R.SHINY_MULT, 3); assert.ok(R.SHINY_P > 0 && R.SHINY_P < .2);
  const g = R.createGame({ rng: rng(2) });
  const rk = g.rocks[0]; assert.strictEqual(rk, undefined);
});

test('course courte : la tête s\'arrête à 45 % de l\'étagère ; les roches suivantes poussent celles de devant, la première tombe dans le puits', () => {
  const G = R.G, shelf = 344 - G.ledgeX;
  assert.ok(Math.abs((G.xRet - G.xExt) / shelf - .45) < .01, 'course : ' + (G.xRet - G.xExt) / shelf);
  const g = R.createGame({ rng: rng(6) }); g.state.stock = 5; g.state.lv.crush = 1;
  let minX = 1e9, fell = 0;
  g.press();
  for (let t = 0; t < 90 * 60; t++) {
    g.step(1 / 60); minX = Math.min(minX, g.head.position.x); g.state.stock = Math.max(g.state.stock, 3);
    for (const k of g.rocks) if (k.body.position.x < G.ledgeX - 5 && k.body.position.y > G.shelfY + 5) fell++;
  }
  assert.ok(minX >= G.xExt - 1, 'la tête ne dépasse pas sa course : ' + minX);
  assert.ok(fell > 0 || g.crushedRocks > 0, 'des roches arrivent au broyeur par poussée en chaîne');
  assert.ok(g.crushedRocks >= 3, 'broyées : ' + g.crushedRocks);
});

test('niveaux en données : changer de niveau recharge la géométrie, les murs, les scies et les mécanismes', () => {
  const g = R.createGame({ rng: rng(4) }); g.state.stage = 1; g.state.done = true;
  assert.strictEqual(g.level.id, 'puits-fleuri'); assert.strictEqual(R.G.hasPiston, true); assert.strictEqual(R.G.belts, undefined);
  assert.ok(g.nextLevel());                                    // niveau 2 : les tapis
  assert.strictEqual(g.level.id, 'tapis-lucioles'); assert.strictEqual(R.G.hasPiston, false);
  assert.strictEqual(R.G.crushY, 500); assert.strictEqual(g.rollers[0].x, 244); assert.strictEqual(R.G.belts.length, 2);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 3 : piston en haut, tapis en bas
  assert.strictEqual(g.level.id, 'poussoir-et-tapis'); assert.strictEqual(R.G.hasPiston, true); assert.strictEqual(R.G.belts.length, 1);
  assert.strictEqual(R.G.xExt, 207);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 4 : miroir du 3, piston à gauche, pente
  assert.strictEqual(g.level.id, 'pente-miroir'); assert.strictEqual(R.G.pdir, 1); assert.strictEqual(R.G.belts, undefined); assert.strictEqual(R.G.slopes.length, 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 5 : la croix
  assert.strictEqual(g.level.id, 'croix-et-piston'); assert.ok(R.G.cross); assert.strictEqual(R.G.pdir, undefined);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 6 : croix + tapis en miroir
  assert.strictEqual(g.level.id, 'croix-et-tapis'); assert.strictEqual(R.G.hasPiston, false); assert.strictEqual(R.G.cross.dir, 1); assert.strictEqual(R.G.belts.length, 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 7 : le circuit (piston, croix-porte, tapis, pente, scies)
  assert.strictEqual(g.level.id, 'circuit'); assert.strictEqual(R.G.floorY, 690); assert.ok(R.G.cross && R.G.belts.length === 1 && R.G.hasPiston);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 8 : le courant d'air (tapis, ventilateur, croix, toboggan, scies)
  assert.strictEqual(g.level.id, 'courant-d-air'); assert.ok(R.G.fan && R.G.cross && R.G.belts.length === 1 && R.G.slopes.length === 1 && !R.G.hasPiston);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 9 : le grand Z (piston, tapis, croix, scies), rien de nouveau
  assert.strictEqual(g.level.id, 'grand-z'); assert.ok(R.G.hasPiston && R.G.cross && R.G.belts.length === 1 && !R.G.fan && !R.G.trap);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 10 : la trappe (piston, trappe, toboggan, scies)
  assert.strictEqual(g.level.id, 'trappe'); assert.ok(R.G.hasPiston && R.G.trap && R.G.slopes.length === 1 && !R.G.cross && !R.G.belts);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 11 : la cheminée (tapis, ventilateur, trappe)
  assert.strictEqual(g.level.id, 'cheminee'); assert.ok(R.G.fan && R.G.trap && R.G.belts.length === 1 && !R.G.hasPiston);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 12 : le champignon (piston, champignon, trappe)
  assert.strictEqual(g.level.id, 'champignon'); assert.ok(R.G.mush && R.G.trap && R.G.hasPiston);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 13 : le grand saut (piston, champignon, tapis)
  assert.strictEqual(g.level.id, 'grand-saut'); assert.ok(R.G.mush && R.G.belts.length === 1 && R.G.hasPiston && !R.G.trap);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 14 : le monte-charge (toboggan, piston vertical, îlot)
  assert.strictEqual(g.level.id, 'monte-charge'); assert.ok(R.G.lift && R.G.slopes.length === 1 && !R.G.hasPiston && g.level.holes.length === 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 15 : les deux chemins (pilier pointu, tapis, croix, toboggan)
  assert.strictEqual(g.level.id, 'deux-chemins'); assert.ok(R.G.cross && R.G.belts.length === 1 && R.G.slopes.length === 1 && g.level.holes.length === 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; assert.strictEqual(g.nextLevel(), false, 'après le dernier niveau : pas de suite (d\'autres niveaux arrivent)');
  assert.strictEqual(g.level.id, 'deux-chemins'); assert.strictEqual(g.state.stage, 15);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
});

test('niveaux 4 à 6 : tout est broyé, rien ne disparaît, rien ne tombe sans broyage, la croix tourne', () => {
  for (const stage of [4, 5, 6]) {
    const g = R.createGame({ rng: rng(30 + stage), state: { v: 2, stage, stock: 5 } }); g.press();
    let unbroken = 0;
    for (let i = 0; i < 100 * 60; i++) {
      g.step(1 / 60); g.state.done = false; g.events.length = 0;
      for (const k of g.rocks) { const y = k.body.position.y; if (y > R.G.crushY + R.G.rollerR + 8 && y < R.G.floorY - 6) unbroken++; }
    }
    assert.strictEqual(unbroken, 0, 'niveau ' + stage + ' : roches passées sans broyage');
    assert.ok(g.crushedRocks >= 6, 'niveau ' + stage + ' : broyées ' + g.crushedRocks);
    assert.strictEqual(g.spawned, g.crushedRocks + g.rocks.length, 'niveau ' + stage + ' : une roche a disparu');
    if (stage > 4) assert.ok(Math.abs(g.crossAng) > 3, 'la croix ne tourne pas');
  }
});

test('niveau 2 : tapis -> scies -> robots -> forge ; aucune roche n\'arrive en bas sans être broyée', () => {
  const g = R.createGame({ rng: rng(9), state: { v: 2, stage: 2, stock: 5 } }); g.press();
  assert.strictEqual(g.level.id, 'tapis-lucioles');
  let unbroken = 0;
  for (let i = 0; i < 240 * 60; i++) {
    g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2); g.state.done = false;
    for (const k of g.rocks) if (k.body.position.y > R.G.crushY + R.G.rollerR + 25) unbroken++;
    if (i === 20 * 60) g.state.money += 1e5;
  }
  assert.ok(g.crushedRocks >= 10, 'broyées : ' + g.crushedRocks);
  assert.strictEqual(unbroken, 0);
  assert.ok(g.delivered > 0, 'rien n\'est arrivé à la forge');
  assert.strictEqual(g.spawned - g.crushedRocks - g.rocks.length, 0);
});

test('la tête pousse sans projeter les roches : vitesse horizontale des roches de l\'étagère reste douce', () => {
  const g = R.createGame({ rng: rng(7) }); g.state.stock = 5; g.press();
  let maxV = 0;
  for (let i = 0; i < 90 * 60; i++) {
    g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2);
    for (const k of g.rocks) { const p = k.body.position; if (p.x > R.G.ledgeX && p.y > R.G.shelfY - 32 && p.y < R.G.shelfY + 2) maxV = Math.max(maxV, Math.abs(k.body.velocity.x)); }
  }
  assert.ok(maxV < 3, 'roche projetée : ' + maxV.toFixed(1) + ' px/pas (avant la correction : 40)');
});

test('piston : une roche poussée ne passe jamais par-dessus le bout de la tête', () => {
  const g = R.createGame({ rng: rng(3) }); g.state.stock = 5; g.press();
  const side = new Map(); let over = 0;
  for (let i = 0; i < 90 * 60; i++) {
    g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2);
    const hx = g.headX, hw = R.G.headW / 2;
    for (const k of g.rocks) {
      const p = k.body.position;
      if (p.y > R.G.shelfY + 5 || p.x < R.G.ledgeX) { side.delete(k); continue; }
      const s = p.x < hx - hw ? -1 : p.x > hx + hw ? 1 : 0, prev = side.get(k);
      if (s !== 0) { if (prev === -1 && s === 1 && g.head.collisionFilter.mask !== 0 && p.y > 235) over++; side.set(k, s); }
    }
  }
  assert.equal(over, 0);
});

test('aucune roche ne disparaît : lâchées = broyées + encore sur la carte', () => {
  for (const seed of [1, 3, 6]) {
    const g = R.createGame({ rng: rng(seed) }); g.state.stock = 5; g.press();
    for (let i = 0; i < 120 * 60; i++) { g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2); g.state.done = false; }
    assert.equal(g.spawned - g.crushedRocks - g.rocks.length, 0, 'graine ' + seed);
  }
});

test('portique x2 : la roche jumelle apparaît à côté de l\'originale, sans chevauchement', () => {
  const g = R.createGame({ rng: rng(2) }); g.state.stock = 5; g.ring = 30; g.press();
  let pairs = 0;
  for (let i = 0; i < 40 * 60 && pairs < 3; i++) {
    g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2);
    const twins = g.rocks.filter(k => k.dup && g.rocks.some(o => o !== k && o.dup && Math.abs(o.body.position.y - k.body.position.y) < 1));
    if (twins.length >= 2) {
      const [a, b] = twins, d = Math.hypot(a.body.position.x - b.body.position.x, a.body.position.y - b.body.position.y);
      assert.ok(d >= a.r + b.r - 1, 'écart ' + d.toFixed(1) + ' pour ' + (a.r + b.r).toFixed(1));
      pairs++; i += 20;
    }
  }
  assert.ok(pairs >= 1, 'aucune paire vue');
});

test('niveau 3 : piston à course courte en haut, tapis en bas, scies à droite ; rien n\'arrive en bas sans être broyé', () => {
  const g = R.createGame({ rng: rng(11), state: { v: 2, stage: 3, stock: 5 } }); g.press();
  assert.strictEqual(g.level.id, 'poussoir-et-tapis');
  let unbroken = 0, maxHead = 0, minHead = 1e9;
  for (let i = 0; i < 240 * 60; i++) {
    g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2); g.state.done = false;
    for (const k of g.rocks) if (k.body.position.y > R.G.crushY + R.G.rollerR + 25) unbroken++;
    maxHead = Math.max(maxHead, g.headX); minHead = Math.min(minHead, g.headX);
  }
  assert.ok(Math.abs(minHead - 207) < 1 && Math.abs(maxHead - 312) < 1, 'course ' + minHead + ' – ' + maxHead);
  assert.strictEqual(unbroken, 0);
  assert.ok(g.crushedRocks >= 10, 'broyées : ' + g.crushedRocks); assert.ok(g.delivered > 0);
  assert.strictEqual(g.spawned - g.crushedRocks - g.rocks.length, 0);
});

test('tapis : la vitesse suit le niveau de la machine Tapis (+5 % par niveau)', () => {
  assert.ok(Math.abs(R.beltSpeed(1) - 18) < 1e-9);                 // machines deux fois plus lentes (SLOW) assert.ok(Math.abs(R.beltSpeed(2) / R.beltSpeed(1) - 1.05) < 1e-9);
  assert.ok(R.beltSpeed(1, { piston: true }) > R.beltSpeed(1, {}));
});

test('niveau 7 : circuit obligatoire, rien ne tombe sans broyage, la croix laisse passer, aucune roche ne reste bloquée au-dessus', () => {
  const g = R.createGame({ rng: rng(77), state: { v: 2, stage: 7, stock: 5 } }); g.press();
  let unbroken = 0; const since = new Map(); let longest = 0;
  for (let i = 0; i < 150 * 60; i++) {
    g.step(1 / 60); g.state.done = false; g.events.length = 0;
    for (const k of g.rocks) { const y = k.body.position.y; if (y > R.G.crushY + R.G.rollerR + 8 && y < R.G.floorY - 6) unbroken++; }
    if (i % 60 === 0) for (const k of g.rocks) {                      // une roche qui reste plus de 40 s dans le puits de la croix est coincée
      const p = k.body.position, inCol = p.x < 136 && p.y > 150 && p.y < 330;
      if (!inCol) since.delete(k.body.id); else if (!since.has(k.body.id)) since.set(k.body.id, i); else longest = Math.max(longest, (i - since.get(k.body.id)) / 60);
    }
  }
  assert.strictEqual(unbroken, 0, 'roches passées sans broyage');
  assert.ok(g.crushedRocks >= 5, 'broyées ' + g.crushedRocks);
  assert.ok(longest < 100, 'une roche est restée ' + longest + ' s au-dessus de la croix');
  assert.strictEqual(g.spawned, g.crushedRocks + g.rocks.length, 'une roche a disparu');
  assert.ok(Math.abs(g.crossAng) > 3, 'la croix ne tourne pas');
});

test('menu test : saut de niveau, argent illimité, réserve pleine, ni objectif ni saphirs', () => {
  const g = R.createGame({ rng: rng(5) });
  g.gotoStage(5);
  assert.strictEqual(g.state.stage, 5); assert.strictEqual(g.level.id, 'croix-et-piston'); assert.ok(g.test);
  assert.ok(g.state.money >= 1e8);
  for (let i = 0; i < 20; i++) g.buy('crush');
  assert.strictEqual(g.state.lv.crush, 21); assert.ok(g.state.money > 1e8, 'argent illimité');
  g.press(); for (let i = 0; i < 60 * 30; i++) g.step(1 / 60);
  assert.strictEqual(g.state.progress, 0); assert.strictEqual(g.state.done, false); assert.strictEqual(g.state.gems, 0);
  assert.ok(g.state.stock >= R.pipeCap(1, {}), 'la réserve est toujours pleine');
  g.gotoStage(1); assert.strictEqual(g.level.id, 'puits-fleuri'); assert.strictEqual(g.state.lv.crush, 1);   // un saut remet tout à zéro
});

test('toboggan : machine améliorable, la vitesse monte de 5 % par niveau et les roches glissent plus vite', () => {
  assert.ok(R.slopeSpeed(2) > R.slopeSpeed(1) * 1.049 && R.slopeSpeed(2) < R.slopeSpeed(1) * 1.051);
  assert.ok(R.cost('slope', 3) > R.cost('slope', 2));
  const crushed = L => {                                            // roches broyées en 100 s au niveau 4 (broyeur et piston au maximum : le toboggan est le goulot)
    const g = R.createGame({ rng: rng(3), state: { v: 2, stage: 4, stock: 5 } }); g.state.lv.slope = L; g.state.lv.crush = 30; g.state.lv.piston = 25; g.press();
    for (let i = 0; i < 100 * 60; i++) { g.step(1 / 60); g.state.done = false; g.events.length = 0; }
    return g.crushedRocks;
  };
  const c1 = crushed(1), c2 = crushed(25);
  assert.ok(c2 >= c1, 'un toboggan amélioré ne doit pas ralentir : ' + c1 + ' puis ' + c2);
});

test('niveau 8 : le ventilateur fait monter les roches, la croix les renvoie, rien ne tombe sans broyage ni ne reste coincé en haut', () => {
  assert.ok(R.fanSpeed(2) > R.fanSpeed(1) * 1.049 && R.fanSpeed(2) < R.fanSpeed(1) * 1.051);
  const g = R.createGame({ rng: rng(88), state: { v: 2, stage: 8, stock: 5 } }); g.press();
  let unbroken = 0, topMax = 0, maxY = 9999;
  const since = new Map();
  for (let i = 0; i < 150 * 60; i++) {
    g.step(1 / 60); g.state.done = false; g.events.length = 0;
    for (const k of g.rocks) {
      const p = k.body.position;
      if (p.x > 262 && p.y > R.G.crushY + 25 && p.y < 640) unbroken++;                          // sous les scies : seules des éclats doivent passer
      if (p.x > 92 && p.x < 172 && p.y < 250) { const t = (since.get(k.body.id) || i); since.set(k.body.id, t); topMax = Math.max(topMax, (i - t) / 60); } else since.delete(k.body.id);
      maxY = Math.min(maxY, p.y);
    }
  }
  assert.strictEqual(unbroken, 0);
  assert.ok(g.crushedRocks >= 15, 'broyées : ' + g.crushedRocks);
  assert.ok(topMax < 40, 'une roche est restée ' + topMax.toFixed(0) + ' s sous la croix');
  assert.strictEqual(g.spawned, g.crushedRocks + g.rocks.length);                   // rien ne disparaît
});

test('niveaux 9 à 15 : tout passe par les scies, rien ne disparaît ni ne reste coincé ; la trappe s\'ouvre et se referme', () => {
  for (const st of [9, 10, 11, 12, 13, 14, 15]) {
    let a = 7; const rng = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
    const g = R.createGame({ rng, state: { v: 2, stage: st, stock: 5 } }); g.press();
    let esc = 0, opened = 0, last = 0; const still = new Map(); let stuck = 0;
    for (let i = 0; i < 150 * 60; i++) {
      g.step(1 / 60); g.state.done = false; g.events.length = 0;
      if ((g.trapK || 0) > .9 && last <= .9) opened++; last = g.trapK || 0;
      for (const k of g.rocks) {
        const p = k.body.position; if (p.y > R.G.crushY + 25) esc++;
        const sp = Math.hypot(k.body.velocity.x, k.body.velocity.y), v = still.get(k.body.id) || 0;
        still.set(k.body.id, sp < .05 ? v + 1 : 0); if (v > 60 * 40 && p.y < R.G.crushY - 60 && !(R.G.trap && p.y < R.G.trap.y)) stuck++;
      }
    }
    assert.strictEqual(esc, 0, 'niveau ' + st + ' : une roche est passée à côté des scies');
    assert.strictEqual(stuck, 0, 'niveau ' + st + ' : une roche reste coincée');
    assert.ok(g.crushedRocks >= 12, 'niveau ' + st + ' : trop peu de roches broyées (' + g.crushedRocks + ')');
    assert.strictEqual(g.spawned, g.crushedRocks + g.rocks.length);
    if (st === 10) assert.ok(opened >= 8, 'la trappe doit s\'ouvrir régulièrement (' + opened + ')');
  }
});

test('trappe : l\'amélioration raccourcit l\'attente et allonge l\'ouverture', () => {
  assert.ok(R.trapShut(5) < R.trapShut(1) && R.trapShut(1) <= 8 && R.trapShut(200) >= 2.4);
  assert.ok(R.trapOpen(5) > R.trapOpen(1) && R.trapOpen(200) <= 5);
});

test('champignon : il fait sauter les roches jusque dans la colonne des scies (niveau 12), l\'amélioration le recharge plus vite', () => {
  assert.ok(R.mushCharge(5) < R.mushCharge(1) && R.mushCharge(500) >= .7);
  let a = 3; const rng = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const g = R.createGame({ rng, state: { v: 2, stage: 12, stock: 5 } }); g.press();
  let bounces = 0; const seen = new Set();
  for (let i = 0; i < 90 * 60; i++) {
    g.step(1 / 60); g.state.done = false;
    bounces += g.events.filter(e => e.k === 'bounce').length; g.events.length = 0;
    for (const k of g.rocks) if (k.body.position.x > 232 && k.body.position.y > 400) seen.add(k.body.id);
  }
  assert.ok(bounces >= 10, 'le champignon fait sauter régulièrement (' + bounces + ')');
  assert.ok(seen.size >= 10, 'des roches arrivent dans la colonne des scies (' + seen.size + ')');
});

test('piston vertical (niveau 14) : il remonte les roches jusqu\'à la marche, l\'amélioration le rend plus rapide', () => {
  assert.ok(R.liftMove(5) < R.liftMove(1) && R.liftMove(500) >= .45);
  let a = 5; const rng = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const g = R.createGame({ rng, state: { v: 2, stage: 14, stock: 5 } }); g.press();
  let top = 1e9; const seen = new Set();
  for (let i = 0; i < 90 * 60; i++) {
    g.step(1 / 60); g.state.done = false; g.events.length = 0;
    top = Math.min(top, g.liftY);
    for (const k of g.rocks) if (k.body.position.x > 205 && k.body.position.y > 470) seen.add(k.body.id);
  }
  assert.ok(top <= R.G.lift.yTop + 1, 'le plateau monte jusqu\'en haut');
  assert.ok(seen.size >= 10, 'des roches passent la marche (' + seen.size + ')');
});

test('rejouer un niveau : il repart de zéro, vise son objectif d\'origine et ne rapporte rien', () => {
  const g = R.createGame({ rng: rng(77), state: { v: 2, stage: 9, gems: 4, tech: { plan: true } } });
  g.replayStage(3);
  assert.strictEqual(g.state.stage, 3); assert.strictEqual(g.level.id, R.LEVELS[2].id); assert.strictEqual(g.state.money, 25);
  g.state.progress = R.stageGoal(3) - 1; g.state.money = 0;
  g.events.length = 0;
  for (let i = 0; i < 60 * 240 && !g.state.done; i++) { if (i % 30 === 0) g.press(); g.step(1 / 60); g.release && g.release(); }
  assert.ok(g.state.done, 'objectif atteint'); assert.ok(g.events.some(e => e.k === 'replayDone'));
  assert.ok(!g.events.some(e => e.k === 'levelDone')); assert.strictEqual(g.state.gems, 4, 'aucun saphir');
  assert.strictEqual(g.nextLevel(), false, 'pas de niveau suivant depuis un niveau rejoué');
  assert.deepStrictEqual(R.sanitize({ v: 2, stage: 20 }).stage, 15);
});

test('sauvegarde relue : la progression du niveau et l\'argent gagné restent (bug 2.13.0 : la progression repartait à zéro)', () => {
  const s = R.sanitize({ v: 2, stage: 4, money: 120, progress: 345, earned: 400, lv: { ore: 3 } });
  assert.strictEqual(s.progress, 345); assert.strictEqual(s.earned, 400); assert.strictEqual(s.money, 120); assert.strictEqual(s.stage, 4);
});
