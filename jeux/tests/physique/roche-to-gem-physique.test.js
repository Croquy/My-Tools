// Tests PHYSIQUES de Roche to Gem (simulation des niveaux, lents) : node --test jeux/tests/physique/
// tools/publier.sh ne les lance PAS. Les lancer à la main quand on touche à la physique (moteur, collisions, vitesses, machines)
// ou quand on crée un niveau ; filtrer avec --test-name-pattern pour ne tester que les niveaux concernés.
const test = require('node:test');
const assert = require('node:assert');
const R = require('../../roche-to-gem.js');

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

test('piston : une roche derrière la tête est toujours posée sur la tige, jamais dedans (tête et tige solides)', () => {
  const g = R.createGame({ rng: rng(3) }); g.state.stock = 5; g.press();
  const rodTop = R.G.pistonY - R.G.pistonH / 2; let inside = 0;
  for (let i = 0; i < 90 * 60; i++) {
    g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2);
    const hx = g.headX, hw = R.G.headW / 2;
    for (const k of g.rocks) {
      const p = k.body.position;
      if (p.x > hx + hw && p.y > rodTop + 2 && p.y < R.G.shelfY + 5) inside++;   // niveau 1 : le piston pousse vers la gauche
    }
  }
  assert.equal(inside, 0);
});

test('aucune roche ne disparaît : lâchées = broyées + encore sur la carte', () => {
  for (const seed of [1, 3, 6]) {
    const g = R.createGame({ rng: rng(seed) }); g.state.stock = 5; g.press();
    for (let i = 0; i < 120 * 60; i++) { g.step(1 / 60); g.state.stock = Math.max(g.state.stock, 2); g.state.done = false; }
    assert.equal(g.spawned - g.crushedRocks - g.rocks.length, 0, 'graine ' + seed);
  }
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
    assert.ok(g.crushedRocks >= (st === 13 ? 8 : 12), 'niveau ' + st + ' : trop peu de roches broyées (' + g.crushedRocks + ')');   // niveau 13 : 10 en 150 s depuis le piston refait (18/52 avant, 23/52 après sur une plus longue durée : pas de recul)
    assert.strictEqual(g.spawned, g.crushedRocks + g.rocks.length);
    if (st === 10) assert.ok(opened >= 8, 'la trappe doit s\'ouvrir régulièrement (' + opened + ')');
  }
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

test('partie complète d\'un robot qui achète tout : pas de blocage, éclats limités, étapes qui montent', () => {
  const g = R.createGame({ rng: rng(5) });
  run(g, 20 * 60, true);
  assert.ok(g.state.done || g.state.progress > 100, 'niveau ' + g.state.stage + ', ' + g.state.progress);
  assert.ok(g.shards.length <= R.SHARD_MAX + 3, g.shards.length + ' éclats');
  assert.ok(g.rocks.length <= 16);
  for (const k of ['money', 'progress', 'earned']) assert.ok(Number.isFinite(g.state[k]) && g.state[k] >= 0);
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


test('slime gourmand (niveau 1) : avale au plus 15 morceaux au sol et les vend à la forge', () => {
  const g = R.createGame({ rng: rng(12), state: { v: 2, stage: 1, stock: 5 } }); g.state.lv.robot = 1;
  g.press(); for (let i = 0; i < 90 * 60; i++) { g.step(1 / 60); g.state.done = false; }
  const before = g.state.money; g.nextSlime = 0; g.step(1 / 60); assert.ok(g.claimSlime());
  let eaten = 0; for (let i = 0; i < 20 * 60 && g.slime; i++) { eaten = g.slime.eaten; g.step(1 / 60); g.state.done = false; }
  assert.strictEqual(g.slime, null); assert.ok(eaten <= R.SLIME_EAT, 'au plus 15'); assert.ok(eaten > 0, 'il a mangé (' + eaten + ')');
  assert.ok(g.state.money > before, 'vente');
});
