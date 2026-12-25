// Timbres cachés : tirage des objets et cachettes (jeux/timbres-caches.js).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const T = require('../timbres-caches.js');
const loin = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('les cachettes sont dans l\'image et ne se marchent pas dessus', () => {
  for (const D of T.DECORS) {
    const c = D.caches.map(q => [q[0], T.milieu(q), q[2]]);
    c.forEach(([x, y, t]) => assert.ok(x >= 15 && x <= T.COTE - 15 && y >= 15 && y <= T.COTE - 15 && t >= 26, D.cle + ' ' + x + ',' + y));
    c.forEach((a, i) => c.slice(i + 1).forEach(b => assert.ok(loin(a, b) > (a[2] + b[2]) * .55, D.cle + ' : ' + a + ' et ' + b)));
  }
});
test('200 tours : 30 objets différents par image, tirage stable, rien sur le timbre, presque rien en commun avec l\'image suivante', () => {
  for (let tour = 1; tour <= 200; tour++) T.DECORS.forEach((D, n) => {
    const q = T.tirage(tour, n), o = new Set(q.objets.map(x => x.o)); assert.deepStrictEqual(q, T.tirage(tour, n)); assert.strictEqual(o.size, 30);
    q.objets.forEach(x => assert.ok(x.x && x.t && Math.hypot(x.x - q.timbre.x, (x.pose === 'p' ? x.y - x.t / 2 : x.y) - q.timbre.y) > q.timbre.t * .8));
    if (n < T.DECORS.length - 1) assert.ok(T.tirage(tour, n + 1).objets.filter(x => o.has(x.o)).length <= 0);
  });
});
test('la liste montre 6 objets, chaque trouvé laisse sa case au suivant, et tout finit par sortir', () => {
  assert.deepStrictEqual(T.cases([]), [0, 1, 2, 3, 4, 5]); assert.deepStrictEqual(T.cases([2]), [0, 1, 6, 3, 4, 5]); assert.deepStrictEqual(T.cases([2, 6, 0]), [8, 1, 7, 3, 4, 5]);
  const R = T.alea(4), f = []; while (f.length < 30) { const c = T.cases(f).filter(i => i >= 0); assert.strictEqual(c.length, Math.min(6, 30 - f.length)); f.push(c[Math.floor(R() * c.length)]); }
  assert.strictEqual(new Set(f).size, 30); assert.deepStrictEqual(T.cases(f), Array(6).fill(-1));
});
test('toutes les cachettes et tous les emplacements de timbre finissent par servir', () => {
  T.DECORS.forEach((D, n) => { const c = new Set(), t = new Set(); for (let tour = 1; tour <= 200; tour++) { const q = T.tirage(tour, n); q.objets.forEach(o => c.add(o.x + ',' + o.y)); t.add(q.timbre.x); } assert.strictEqual(c.size, D.caches.length); assert.strictEqual(t.size, D.timbres.length); });
});
test('toucher : le plus proche, avec une marge, sans les objets déjà trouvés', () => {
  const l = [{ x: 100, y: 100, t: 50 }, { x: 160, y: 100, t: 50 }];
  assert.strictEqual(T.touche(l, [], 105, 100, 10), 0); assert.strictEqual(T.touche(l, [], 135, 100, 60), 1); assert.strictEqual(T.touche(l, [1], 135, 100, 60), 0); assert.strictEqual(T.touche(l, [], 300, 300, 40), -1);
});
test('les 3 premiers décors ne changent pas : des parties sont en cours dessus', () => {
  const h = require('node:crypto').createHash('sha1'); for (let t = 1; t <= 20; t++) for (let n = 0; n < 3; n++) h.update(JSON.stringify(T.tirage(t, n)));
  assert.strictEqual(h.digest('hex'), 'a0f619fe0c805b5e6061f4a5d02fc0f2ea87f994');
});
test('les images existent', () => { for (const n of ['objets', ...T.DECORS.map(d => d.cle)]) assert.ok(fs.existsSync(path.join(__dirname, '../img/timbres', n + '.webp')), n); });
