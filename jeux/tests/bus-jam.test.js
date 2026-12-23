// Bus Jam : règles, générateur et solutions (jeux/bus-jam.js).
const test = require('node:test'), assert = require('node:assert');
const B = require('../bus-jam.js');
const petit = (bus, file, places) => B.prepare({ L: 4, H: 4, places: places || 3, bus, file: file.map(([a, k]) => ({ a, k })), arbres: [] });

test('les 40 niveaux : bus bien garés, autant de places que de passagers, solution connue valable', () => {
  for (let n = 1; n <= B.NB; n++) {
    const niv = B.niveau(n), vu = new Set(niv.arbres);
    niv.bus.forEach(b => B.cases(niv, b).forEach(c => { assert.ok(niv.sol[c], 'niveau ' + n + ' : bus hors du parking'); assert.ok(!vu.has(c), 'niveau ' + n + ' : deux bus au même endroit'); vu.add(c); }));
    niv.bus.forEach(b => assert.ok(!B.trajet(niv, b).some(c => niv.arbres.includes(c)), 'niveau ' + n + ' : bus face à un arbre'));
    const places = Array(8).fill(0); niv.bus.forEach(b => { places[b.ani] += b.cap; }); niv.file.forEach(p => { places[p.a] -= p.k === 1 ? 2 : 1; });
    assert.ok(places.every(x => x === 0), 'niveau ' + n + ' : places et passagers ne tombent pas juste');
    assert.ok(B.verifie(niv), 'niveau ' + n + ' : solution fausse');
  }
});
test('un niveau est toujours le même d\'un appel à l\'autre', () => { for (const n of [1, 17, 40]) assert.deepStrictEqual(B.niveau(n), B.niveau(n)); });
test('l\'indice trouve une solution depuis le début de chaque niveau', () => {
  for (let n = 1; n <= B.NB; n++) { const niv = B.niveau(n), r = B.resoudre(niv, B.debut(niv), 12000); assert.ok(r, 'niveau ' + n); let e = B.debut(niv); for (const i of r) e = B.jouer(niv, e, i); assert.ok(B.gagne(niv, e)); }
});
test('un bus bloqué ne sort pas, puis sort quand la voie est libre', () => {
  const niv = petit([{ x: 0, y: 0, dir: 1, len: 2, cap: 4, ani: 0 }, { x: 3, y: 0, dir: 0, len: 2, cap: 4, ani: 1 }], [[1, 0]]), e = B.debut(niv);
  assert.strictEqual(B.jouer(niv, e, 0), null); assert.deepStrictEqual(B.bloqueur(niv, e, 0), { b: 1, d: 1 });
  assert.ok(B.libre(niv, B.jouer(niv, e, 1), 0)); assert.strictEqual(e.gone, 0);
});
test('inséparables : deux places ou rien ; timide : bus vide seulement', () => {
  const bus = () => [{ x: 0, y: 0, dir: 0, len: 2, cap: 4, ani: 0 }, { x: 1, y: 0, dir: 0, len: 2, cap: 4, ani: 0 }];
  let niv = petit(bus(), [[0, 0], [0, 0], [0, 0], [0, 1], [0, 0]]), e = B.jouer(niv, B.debut(niv), 0);
  assert.strictEqual(e.q, 3); e = B.jouer(niv, e, 1); assert.strictEqual(e.q, 5);
  assert.strictEqual(e.arret[0], null, 'le dernier passager remplit le bus le plus rempli, qui part'); assert.strictEqual(e.arret[1].n, 2);
  niv = petit(bus(), [[0, 0], [0, 2]]); e = B.jouer(niv, B.debut(niv), 0); assert.strictEqual(e.q, 1); assert.strictEqual(B.jouer(niv, e, 1).q, 2);
});
test('embouteillage détecté ; un arrêt en plus débloque', () => {
  const bus = [{ x: 0, y: 0, dir: 0, len: 2, cap: 4, ani: 0 }, { x: 1, y: 0, dir: 0, len: 2, cap: 4, ani: 1 }];
  const niv = petit(bus, [[1, 0]], 1), e = B.jouer(niv, B.debut(niv), 0);
  assert.ok(B.coince(niv, e)); assert.strictEqual(B.resoudre(niv, e), null);
  assert.ok(B.gagne(niv, B.jouer(niv, B.placeEnPlus(e), 1)));
});
