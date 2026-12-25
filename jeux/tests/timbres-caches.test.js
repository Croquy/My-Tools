// Timbres cachés : tirage des objets et cachettes (jeux/timbres-caches.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const T = require('../timbres-caches.js');
const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('les cachettes sont dans l\'image et ne se marchent pas dessus', () => {
  for (const D of T.DECORS) {
    D.caches.concat(D.timbres).forEach(([x, y, t]) => assert.ok(x >= 20 && x <= T.COTE - 20 && y >= 20 && y <= T.COTE - 20 && t >= 40, D.cle + ' ' + x + ',' + y));
    D.caches.forEach((a, i) => D.caches.slice(i + 1).forEach(b => assert.ok(loin(a, b) > (a[2] + b[2]) * .5, D.cle + ' : ' + a + ' et ' + b)));
  }
});
test('200 tours : 6 objets différents par image, aucun en double dans le tour, tirage stable', () => {
  for (let tour = 1; tour <= 200; tour++) {
    const vus = new Set();
    T.DECORS.forEach((D, n) => { const q = T.tirage(tour, n); assert.deepStrictEqual(q, T.tirage(tour, n)); assert.strictEqual(q.objets.length, 6); q.objets.forEach(o => vus.add(o.o)); assert.ok(q.timbre.t); });
    assert.strictEqual(vus.size, 18, 'tour ' + tour);
  }
});
test('toutes les cachettes et tous les emplacements de timbre finissent par servir', () => {
  T.DECORS.forEach((D, n) => { const c = new Set(), t = new Set(); for (let tour = 1; tour <= 200; tour++) { const q = T.tirage(tour, n); q.objets.forEach(o => c.add(o.x + ',' + o.y)); t.add(q.timbre.x); } assert.strictEqual(c.size, D.caches.length); assert.strictEqual(t.size, D.timbres.length); });
});
test('toucher : le plus proche, avec une marge, sans les objets déjà trouvés', () => {
  const l = [{ x: 100, y: 100, t: 50 }, { x: 160, y: 100, t: 50 }];
  assert.strictEqual(T.touche(l, [], 105, 100, 10), 0); assert.strictEqual(T.touche(l, [], 135, 100, 60), 1); assert.strictEqual(T.touche(l, [1], 135, 100, 60), 0); assert.strictEqual(T.touche(l, [], 300, 300, 40), -1);
});
test('les images existent', () => { for (const n of ['objets', ...T.DECORS.map(d => d.cle)]) assert.ok(fs.existsSync(path.join(__dirname, '../img/timbres', n + '.webp')), n); });
