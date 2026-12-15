// Tests de la logique de Roche to Gem : node --test jeux/tests/
const test = require('node:test');
const assert = require('node:assert');
const R = require('../roche-to-gem.js');

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const KINDS = ['ore', 'piston', 'crush', 'robot'];
/* Robot d'équilibrage : achète toutes les secondes l'amélioration la moins chère si elle est abordable. */
function run(sim, secs, buyer) {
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
    assert.ok(g.spawned > 120 / R.pistonPeriod(L), 'piston ' + L + ' : ' + g.spawned + ' roches');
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
