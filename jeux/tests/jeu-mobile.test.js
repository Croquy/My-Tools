// Briques communes des jeux (jeux/jeu-mobile.js, copie du snippet de Ref_coding).
const test = require('node:test'), assert = require('node:assert');
const mem = {}; global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
const Jeu = require('../jeu-mobile.js');

test('alea : même graine, même suite ; valeurs entre 0 et 1', () => {
  const a = Jeu.alea(7), b = Jeu.alea(7), c = Jeu.alea(8);
  const sa = [a(), a(), a()], sb = [b(), b(), b()];
  assert.deepStrictEqual(sa, sb); assert.notStrictEqual(c(), sa[0]);
  for (const v of sa) assert.ok(v >= 0 && v < 1);
});

test('réglage : valeur par défaut, mémorisé, bascule ; son et vibration', () => {
  const r = Jeu.reglage('testSon', true); assert.strictEqual(r.val, true);
  r.bascule(); assert.strictEqual(r.val, false); assert.strictEqual(mem.testSon, '0');
  assert.strictEqual(Jeu.reglage('testSon', true).val, false);          // relu depuis localStorage
  const sv = Jeu.reglagesSonVibration('autreJeu'); assert.strictEqual(sv.son.val, true); assert.strictEqual(sv.vibration.val, true);
  sv.vibration.set(false); assert.strictEqual(mem.autreJeuVibration, '0');
  Jeu.vibre(20);                                                          // pas de navigator : ne plante pas
});
