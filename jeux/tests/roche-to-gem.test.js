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
  assert.strictEqual(R.stageGoal(1), 60);
  assert.ok(R.stageGoal(10) > R.stageGoal(9));
  assert.strictEqual(R.oreTier(1), 0);
  assert.strictEqual(R.oreTier(100), 9);
  assert.strictEqual(R.shardsPer(1), 3);
  assert.strictEqual(R.shardsPer(1000), 8);
  assert.strictEqual(R.robotCount(1), 2);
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
  const s = R.sanitize({ money: -5, stage: 'x', lv: { ore: 0, piston: 99 }, junk: 1 });
  assert.strictEqual(s.money, 0); assert.strictEqual(s.stage, 1);
  assert.strictEqual(s.lv.ore, 1); assert.strictEqual(s.lv.piston, R.PISTON_MAX); assert.strictEqual(s.lv.crush, 1);
  assert.ok(!('junk' in s));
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
    assert.ok(g.spawned - g.crushedRocks <= 8, 'piston ' + L + ' : ' + (g.spawned - g.crushedRocks) + ' roches en attente');
    assert.ok(g.rocks.length <= 7, 'trop de roches dans le puits');
  }
});

test('partie complète d\'un robot qui achète tout : pas de blocage, éclats limités, étapes qui montent', () => {
  const g = R.createGame({ rng: rng(5) });
  run(g, 20 * 60, true);
  assert.ok(g.state.stage >= 8, 'étape ' + g.state.stage);
  assert.ok(g.shards.length <= R.SHARD_MAX + 3, g.shards.length + ' éclats');
  assert.ok(g.rocks.length <= 8);
  for (const k of ['money', 'progress', 'earned']) assert.ok(Number.isFinite(g.state[k]) && g.state[k] >= 0);
});

test('réserve du tuyau : capacité +1 tous les 2 niveaux, rechargement plus rapide', () => {
  assert.strictEqual(R.pipeCap(1), 5); assert.strictEqual(R.pipeCap(2), 5); assert.strictEqual(R.pipeCap(3), 6); assert.strictEqual(R.pipeCap(9), 9);
  assert.strictEqual(R.pipeReload(1), 5);
  for (let L = 2; L < 30; L++) assert.ok(R.pipeReload(L) <= R.pipeReload(L - 1) && R.pipeReload(L) >= .7);
});

test('la réserve se remplit seule (une roche / 5 s), puis la production s\'arrête quand elle est pleine', () => {
  const g = R.createGame({ rng: rng(2) });
  assert.strictEqual(g.state.stock, 2);
  for (let t = 0; t < 5 * 60; t++) g.step(1 / 60);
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

test('étagère pleine : le toucher ne consomme pas de stock', () => {
  const g = R.createGame({ rng: rng(6) }); g.state.stock = 5; g.state.lv.piston = 1;
  g.press(); for (let t = 0; t < 3 * 60; t++) { g.step(1 / 60); g.events.length = 0; }
  g.unpress(); g.state.stock = 5;
  const before = g.state.stock, rocks = g.rocks.filter(r => r.body.position.x > R.G.ledgeX).length;
  g.cool = 0;
  if (rocks >= 3) { g.press(); assert.ok(Math.abs(g.state.stock - before) < 1e-9); assert.ok(g.events.some(e => e.k === 'full')); }
});

test('la sauvegarde sans réserve (ancienne version) reçoit la réserve de départ', () => {
  const s = R.sanitize({ money: 10, stage: 2, lv: { ore: 3 } });
  assert.strictEqual(s.stock, 2);
  assert.ok(R.sanitize({ stock: 99, lv: { ore: 1 } }).stock <= R.pipeCap(1));
});

test('la tige du piston est pleine : une roche qui tombe dessus y reste posée, puis tombe devant la tête', () => {
  const g = R.createGame({ rng: rng(3) }); g.state.stock = 5;
  while (g.head.position.x > 230) g.step(1 / 60);             // piston sorti, la tige passe sous le tuyau
  g.press(); g.unpress();
  for (let i = 0; i < 120; i++) g.step(1 / 60);
  const r = g.rocks[0];
  assert.ok(r.body.position.y < R.G.shelfY - R.G.pistonH - 5, 'la roche est restée sur la tige, pas passée au travers : y = ' + r.body.position.y);
  for (let i = 0; i < 12 * 60; i++) g.step(1 / 60);            // la tête rentre : la roche tombe sur l'étagère, devant elle
  assert.ok(g.rocks.every(k => k.body.position.x < g.head.position.x + 1) || g.rocks.length === 0);
});
