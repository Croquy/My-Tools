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

test('cadence : 60 images/s sur tous les écrans, 30 en économie d\'énergie, sans perdre de temps', () => {
  const mesure = hz => { const c = Jeu.cadence(), al = Jeu.alea(3); let n = 0, s = 0;
    for (let i = 1; i <= hz * 20; i++) { const dt = c(5000 + i * 1000 / hz + (al() - .5) * .6); if (dt) { n++; s += dt; } } return [n / 20, s]; };
  for (const hz of [60, 90, 120, 144]) { const [ips, s] = mesure(hz); assert.ok(Math.abs(ips - 60) < 1, hz + ' Hz : ' + ips); assert.ok(Math.abs(s - 20) < .2, hz + ' Hz : ' + s + ' s'); }
  const clics = [], bouton = { textContent: '', addEventListener: (e, f) => clics.push(f) }; let change = 0;
  Jeu.boutonEco(bouton, () => change++); assert.match(bouton.textContent, /non$/);
  clics[0](); assert.strictEqual(Jeu.eco(), true); assert.match(bouton.textContent, /oui$/); assert.strictEqual(change, 1); assert.strictEqual(mem.jeuEco, '1');
  for (const hz of [60, 120]) { const [ips, s] = mesure(hz); assert.ok(Math.abs(ips - 30) < 1, hz + ' Hz éco : ' + ips); assert.ok(Math.abs(s - 20) < .2); }
  clics[0](); assert.strictEqual(Jeu.eco(), false);
});
