// Tests de la logique du Sable de Minuit : node --test tests/
const test = require('node:test');
const assert = require('node:assert');
const M = require('../sable-de-minuit.js');

test('un sablier à couches prend une couleur différente par couche', () => {
  const s = M.newState(0); s.depth = 3; s.inv = s.inv.map((_, i) => i < 3 ? 1000 : 0);
  s.shapes.push('raye'); M.setShape(s, 0, 'raye');
  M.pour(s, s.slots[0], 240);
  const mains = [0, 1, 2].map(b => s.slots[0].seg.find(g => g.b === b).c);
  assert.strictEqual(new Set(mains).size, 3);
  assert.strictEqual(s.slots[0].st, 'full');
});

test('il manque une couleur : le sablier attend au lieu de réutiliser une couleur de couche', () => {
  const s = M.newState(0); s.depth = 3; s.inv[0] = 1000; s.inv[1] = 1000;
  s.shapes.push('raye'); M.setShape(s, 0, 'raye');
  M.pour(s, s.slots[0], 1000);
  assert.strictEqual(Math.round(s.slots[0].fill), 160);
  assert.strictEqual(s.slots[0].st, 'fill');
});

test('vente automatique avec le marchand, valeur = grains × prix × forme', () => {
  const s = M.newState(0); s.seller = true; s.inv[0] = 30;
  M.pour(s, s.slots[0], 30); assert.strictEqual(s.slots[0].st, 'run');
  M.tick(s, M.RUN + .01); assert.strictEqual(s.coins, 30); assert.strictEqual(s.sold, 1);
});

test('le forage prend du temps et continue au-delà du plafond hors ligne', () => {
  const s = M.newState(0); s.coins = 1e9;
  assert.ok(M.buy.unlock(s)); assert.strictEqual(s.depth, 1); assert.ok(s.drill > 0);
  assert.ok(!M.buy.unlock(s), 'un seul forage à la fois');
  M.offline(s, 10 * 3600 * 1000);
  assert.strictEqual(s.depth, 2); assert.strictEqual(s.drill, 0);
});

test('gains hors ligne plafonnés par le Veilleur', () => {
  const s = M.newState(0); s.workers[0] = 10; s.funnel = 0;
  const r = M.offline(s, 5 * 3600 * 1000);
  assert.strictEqual(r.secs, 3600);
});

test('une vieille sauvegarde incomplète se relit sans casser', () => {
  const s = M.load({ coins: 12, inv: [5], slots: [{ shape: 'fiole' }] }, 0);
  assert.strictEqual(s.coins, 12); assert.strictEqual(s.inv.length, M.STRATA.length);
  assert.strictEqual(s.slots[0].st, 'fill'); assert.deepStrictEqual(s.shapes, ['classique']);
  assert.strictEqual(M.load(null, 0).coins, 0);
});

test('changer de forme rend le sable au sac', () => {
  const s = M.newState(0); s.inv[0] = 20; M.pour(s, s.slots[0], 20); s.shapes.push('fiole');
  M.setShape(s, 0, 'fiole'); assert.strictEqual(s.inv[0], 20); assert.strictEqual(s.slots[0].fill, 0);
});

test('format des nombres', () => {
  assert.strictEqual(M.fmt(999), '999'); assert.strictEqual(M.fmt(1234), '1,23 k'); assert.strictEqual(M.fmt(5e6), '5,00 M');
});
