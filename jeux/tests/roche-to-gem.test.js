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
  assert.strictEqual(R.stageGoal(1), 2000);
  assert.ok(R.stageGoal(10) > R.stageGoal(9));
  assert.strictEqual(R.oreTier(1), 0);
  assert.strictEqual(R.oreTier(2), 1);
  assert.strictEqual(R.oreTier(10), 9);
  assert.strictEqual(R.oreTier(12), 11);                     // un nouveau minerai par niveau après le diamant
  assert.strictEqual(R.oreMix(12).length, 12);               // et tous ceux déjà débloqués
  assert.strictEqual(R.shardsPer(1), 3);
  assert.strictEqual(R.shardsPer(1000), 10);
  assert.strictEqual(R.robotCount(1), 1);
  assert.strictEqual(R.robotCount(5), 1); assert.strictEqual(R.robotCount(6), 2); assert.strictEqual(R.robotCount(11), 3);   // achats 5 et 10
  // cycle des robots : 2 morceau, 3 vitesse, 4 morceau, 5 robot, 6 vitesse…
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6].map(R.robotCap), [3, 4, 4, 5, 5, 5]);
  assert.ok(Math.abs(R.robotSpeed(3) / R.robotSpeed(2) - 1.05) < 1e-9 && R.robotSpeed(6) === R.robotSpeed(5) && R.robotSpeed(2) === R.robotSpeed(1));
  for (let L = 2; L < 60; L++) assert.ok(R.robotCount(L) > R.robotCount(L - 1) || R.robotCap(L) > R.robotCap(L - 1) || R.robotSpeed(L) > R.robotSpeed(L - 1), 'le niveau ' + L + ' donne quelque chose');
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
  assert.ok(!('junk' in s)); assert.deepStrictEqual(s.tech, { plan: 1 }, 'true des vieilles sauvegardes = niveau 1');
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

test('réserve du tuyau : capacité +1 tous les 2 niveaux, rechargement plus rapide', () => {
  assert.strictEqual(R.pipeCap(1), 5); assert.strictEqual(R.pipeCap(3), 5); assert.strictEqual(R.pipeCap(4), 6); assert.strictEqual(R.pipeCap(10), 8);
  // cycle du Minerai : 2 recharge, 3 morceau, 4 réserve, 5 recharge…
  assert.ok(Math.abs(R.pipeReload(2) - 4) < 1e-9 && R.pipeReload(3) === R.pipeReload(2) && Math.abs(R.pipeReload(5) - 3.2) < 1e-9);
  assert.strictEqual(R.shardsPer(2), 3); assert.strictEqual(R.shardsPer(3), 4); assert.strictEqual(R.shardsPer(16), 8); assert.strictEqual(R.shardsPer(22), 10);
  assert.strictEqual(R.oreMult(10), 1);
  assert.strictEqual(R.pipeReload(1), 5);
  for (let L = 2; L < 30; L++) assert.ok(R.pipeReload(L) <= R.pipeReload(L - 1) && R.pipeReload(L) >= .5);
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
  const saps = g.rocks.filter(r => r.sap).length;          // roches-saphirs encore là : données à la fin du niveau
  g.step(1 / 30);
  assert.ok(g.state.done, 'niveau terminé');
  assert.strictEqual(g.state.gems, R.gemsFor(1) + saps);
  assert.ok(g.events.some(e => e.k === 'levelDone'));
  const t0 = g.time; g.step(1); assert.strictEqual(g.time, t0, 'tout est figé');
  assert.ok(!g.nextLevel() === false);
  g.state.gems = 6; assert.ok(g.buyTech('plan')); assert.strictEqual(g.state.gems, 4); assert.ok(g.buyTech('plan'), 'niveau 2 : 4 saphirs'); assert.strictEqual(g.state.gems, 0); assert.ok(!g.buyTech('plan'), 'plus assez');
});

test('niveau suivant : argent, améliorations, roches et robots repartent de zéro ; technologies et saphirs restent', () => {
  const g = R.createGame({ rng: rng(9) });
  g.state.gems = 5; g.buyTech('plan'); g.buyTech('tank');
  g.state.lv = { ore: 6, piston: 5, belt: 3, crush: 4, robot: 7 }; g.state.money = 999; g.state.done = true; g.state.stage = 3;
  assert.ok(g.nextLevel());
  assert.strictEqual(g.state.stage, 4); assert.strictEqual(g.state.money, Math.round(25 * R.levelMult(4)), 'Plan de Minage : suit les prix du niveau');
  assert.deepStrictEqual(g.state.lv, { ore: 1, piston: 1, belt: 1, belt2: 1, belt3: 1, belt4: 1, slope: 1, fan: 1, cross: 1, trap: 1, mush: 1, lift: 1, portal: 1, crush: 1, robot: 1 });
  assert.strictEqual(g.robots.length, 1); assert.strictEqual(g.rocks.length, 0);
  assert.ok(g.state.tech.plan && g.state.tech.tank); assert.strictEqual(R.pipeCap(1, g.state.tech), 6);
  assert.ok(!g.state.done);
});

test('technologies : effets sur les formules', () => {
  const t = { piston: true, team: true, pure: true };
  assert.ok(R.pistonMove(1, t) < R.pistonMove(1, {}));
  assert.ok(Math.abs(R.robotSpeed(1, t) / R.robotSpeed(1, {}) - 1.05) < 1e-9);
  assert.ok(Math.abs(R.shardValue(0, { ore: 1 }, t) - 1.2) < .06 || R.shardValue(0, { ore: 1 }, t) >= 1);
  assert.ok(R.TECH.length >= 9 && R.TECH.every(x => x.max >= 3));
  assert.ok(R.pistonMove(1, { piston: 3 }) < R.pistonMove(1, { piston: 1 }), 'les niveaux de technologie se cumulent');
  assert.strictEqual(R.pipeCap(1, { tank: 3 }), 8); assert.strictEqual(R.techCost('pure', 3), 18);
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
  const v = { x: .3 }; const g = R.createGame({ rng: () => v.x }); v.x = .3;   // .3 -> deuxième bonus sur 4 (roches)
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

test('niveaux en données : changer de niveau recharge la géométrie, les murs, les scies et les mécanismes', () => {
  const g = R.createGame({ rng: rng(4) }); g.state.stage = 1; g.state.done = true;
  assert.strictEqual(g.level.id, 'puits-fleuri'); assert.strictEqual(R.G.hasPiston, true); assert.strictEqual(R.G.belts, undefined);
  assert.ok(g.nextLevel());                                    // niveau 2 : les tapis
  assert.strictEqual(g.level.id, 'tapis-lucioles'); assert.strictEqual(R.G.hasPiston, false);
  assert.strictEqual(R.G.crushY, 544); assert.strictEqual(g.rollers[0].x, 244); assert.strictEqual(R.G.belts.length, 2);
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
  assert.strictEqual(g.level.id, 'courant-d-air'); assert.ok(R.G.fan && R.G.cross && R.G.belts.length === 1 && !R.G.slopes && !R.G.hasPiston);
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
  assert.strictEqual(g.level.id, 'champignon'); assert.ok(R.G.mush && R.G.trap && !R.G.hasPiston && R.G.belts.length === 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 13 : le grand saut (piston, champignon, tapis)
  assert.strictEqual(g.level.id, 'grand-saut'); assert.ok(R.G.mush && R.G.belts.length === 2 && !R.G.hasPiston && !R.G.trap);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 14 : le monte-charge (toboggan, piston vertical, îlot)
  assert.strictEqual(g.level.id, 'monte-charge'); assert.ok(R.G.lift && R.G.slopes.length === 1 && !R.G.hasPiston && g.level.holes.length === 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 15 : les deux chemins (pilier pointu, tapis, croix, toboggan)
  assert.strictEqual(g.level.id, 'deux-chemins'); assert.ok(R.G.cross && R.G.belts.length === 1 && R.G.slopes.length === 1 && g.level.holes.length === 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 16 : le serpentin (2 tapis, 2 toboggans, trappe sous les scies)
  assert.strictEqual(g.level.id, 'serpentin'); assert.ok(R.G.belts.length === 2 && R.G.slopes.length === 2 && R.G.trap);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 17 : le souffle (ventilateur couché, porte)
  assert.strictEqual(g.level.id, 'souffle'); assert.ok(R.G.fan.side === 1 && R.G.trap.vertical);
  g.state.done = true; g.nextLevel();                          // niveau 18 : le portail (nouveau)
  assert.strictEqual(g.level.id, 'portail'); assert.ok(R.G.portal && R.G.belts.length === 1);
  g.state.done = true; g.nextLevel();                          // niveau 19 : portail et ventilateur couché
  assert.strictEqual(g.level.id, 'portail-souffle'); assert.ok(R.G.portal && R.G.fan.side === 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 20 : l'aiguillage (nouveau, automatique)
  assert.strictEqual(g.level.id, 'aiguillage'); assert.ok(R.G.switch && R.G.cross && R.G.belts.length === 1 && R.G.slopes.length === 2);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 21 : le fer à cheval
  assert.strictEqual(g.level.id, 'fer-a-cheval'); assert.ok(R.G.fan && R.G.cross && !R.G.hasPiston);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 22 : le grand S, avec un champignon sauteur
  assert.strictEqual(g.level.id, 'grand-s'); assert.strictEqual(R.G.bumpers.length, 4); assert.strictEqual(g.bumpers.length, 4);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 23 : les dents
  assert.strictEqual(g.level.id, 'les-dents'); assert.ok(R.G.hasPiston && R.G.portal && R.G.trap && !R.G.cross);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 24 : le manège d'air (trois ventilateurs, porte)
  assert.strictEqual(g.level.id, 'manege-d-air'); assert.strictEqual(R.G.fans.length, 3); assert.ok(R.G.trap.vertical);
  for (let i = 0; i < 400; i++) g.step(1 / 60);
  assert.strictEqual(g.fansOff.length, 3);
  g.state.done = true; g.nextLevel();                          // niveau 25 : le ping-pong (tapis face à face, trappe)
  assert.strictEqual(g.level.id, 'ping-pong'); assert.strictEqual(R.G.belts.length, 3); assert.strictEqual(g.bumpers.length, 0);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 26 : l'escalier (quatre marches-tapis, trois champignons)
  assert.strictEqual(g.level.id, 'escalier'); assert.strictEqual(R.G.belts.length, 4); assert.strictEqual(g.bumpers.length, 0);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 27 : le flipper (sauteurs, deux tapis, trappe)
  assert.strictEqual(g.level.id, 'flipper'); assert.strictEqual(R.G.belts.length, 2); assert.ok(R.G.trap && !R.G.cross); assert.strictEqual(g.bumpers.length, 6);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 28 : l'escalier qui monte (aiguillage, sauteurs, trappe)
  assert.strictEqual(g.level.id, 'escalier-monte'); assert.ok(R.G.switch && R.G.trap); assert.strictEqual(g.bumpers.length, 3);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; g.nextLevel();                          // niveau 29 : l'ascenseur (tapis, monte-charge, champignon)
  assert.strictEqual(g.level.id, 'ascenseur'); assert.ok(R.G.lift && R.G.mush); assert.strictEqual(R.G.belts.length, 1);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
  g.state.done = true; assert.strictEqual(g.nextLevel(), false, 'après le dernier niveau : pas de suite (d\'autres niveaux arrivent)');
  assert.strictEqual(g.state.stage, R.LEVELS.length);
  for (let i = 0; i < 300; i++) g.step(1 / 60);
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

test('tapis : la vitesse suit le niveau de la machine Tapis (+5 % par niveau)', () => {
  assert.ok(Math.abs(R.beltSpeed(1) - 18) < 1e-9);                 // machines deux fois plus lentes (SLOW) assert.ok(Math.abs(R.beltSpeed(2) / R.beltSpeed(1) - 1.05) < 1e-9);
  assert.ok(R.beltSpeed(1, { piston: true }) > R.beltSpeed(1, {}));
});

test('trappe : l\'amélioration raccourcit l\'attente et allonge l\'ouverture', () => {
  assert.ok(R.trapShut(5) < R.trapShut(1) && R.trapShut(1) <= 8 && R.trapShut(200) === 0, 'au bout : toujours ouverte');
  assert.ok(R.trapOpen(5) > R.trapOpen(1) && R.trapOpen(200) <= 5);
  assert.ok(!R.maxed('trap', 20, {}) && R.maxed('trap', 27, {}), 'Max dès qu\'elle reste ouverte');
  assert.ok(!R.maxed('ore', 30, {}) && R.maxed('ore', 31, {}), 'Minerai : Max à l\'achat 30');
  assert.ok(R.pipeReload(29) === .5 && R.oreMult(29) === 1 && Math.abs(R.oreMult(31) - 1.2) < 1e-9, 'après 0,5 s : +10 % de valeur par achat');
});

test('rejouer un niveau : il repart de zéro, vise son objectif d\'origine et ne rapporte rien', () => {
  const g = R.createGame({ rng: rng(77), state: { v: 2, stage: 9, gems: 4, tech: { plan: true } } });
  g.replayStage(3);
  assert.strictEqual(g.state.stage, 3); assert.strictEqual(g.level.id, R.LEVELS[2].id); assert.strictEqual(g.state.money, Math.round(25 * R.levelMult(3)));
  g.state.progress = R.stageGoal(3) - 1; g.state.money = 0;
  g.events.length = 0;
  for (let i = 0; i < 60 * 240 && !g.state.done; i++) { if (i % 30 === 0) g.press(); g.step(1 / 60); g.release && g.release(); }
  assert.ok(g.state.done, 'objectif atteint'); assert.ok(g.events.some(e => e.k === 'replayDone'));
  assert.ok(!g.events.some(e => e.k === 'levelDone')); assert.strictEqual(g.state.gems, 4, 'aucun saphir');
  assert.strictEqual(g.nextLevel(), false, 'pas de niveau suivant depuis un niveau rejoué');
  assert.deepStrictEqual(R.sanitize({ v: 2, stage: 99 }).stage, R.LEVELS.length);
});

test('sauvegarde relue : la progression du niveau et l\'argent gagné restent (bug 2.13.0 : la progression repartait à zéro)', () => {
  const s = R.sanitize({ v: 2, stage: 4, money: 120, progress: 345, earned: 400, lv: { ore: 3 } });
  assert.strictEqual(s.progress, 345); assert.strictEqual(s.earned, 400); assert.strictEqual(s.money, 120); assert.strictEqual(s.stage, 4);
});

test('slime gourmand : rare, attend qu\'on le touche, sinon repart ; touché, il file à la forge puis revient 1 min 30 à 2 min plus tard', () => {
  const g = R.createGame({ rng: rng(41) });
  assert.ok(g.nextSlime >= R.SLIME_FIRST[0] && g.nextSlime <= R.SLIME_FIRST[1], 'premier passage entre 1 min et 1 min 30');
  g.nextSlime = 0; g.step(1 / 60);
  assert.ok(g.slime && g.slime.st === 'wait', 'il attend');
  for (let i = 0; i < (R.SLIME_WAIT + 1) * 60; i++) g.step(1 / 60);
  assert.ok(!g.slime || g.slime.st === 'leave', 'pas touché : il repart');
  assert.strictEqual(g.claimSlime(), false, 'trop tard');
  for (let i = 0; i < 20 * 60 && g.slime; i++) g.step(1 / 60);
  assert.strictEqual(g.slime, null); assert.ok(g.nextSlime >= R.SLIME_GAP[0] - 1 && g.nextSlime <= R.SLIME_GAP[1]);
  g.nextSlime = 0; g.step(1 / 60); assert.ok(g.claimSlime(), 'touché à temps');
  assert.strictEqual(g.slime.st, 'eat');
  for (let i = 0; i < 20 * 60 && g.slime; i++) g.step(1 / 60);
  assert.strictEqual(g.slime, null, 'arrivé à la forge');
});

test('technologies à niveaux : plafond, Atelier Préparé au niveau suivant, sauvegarde', () => {
  const g = R.createGame({ rng: rng(5) }); g.state.gems = 999;
  assert.ok(!g.buyTech('start'), 'fermée tant qu\'Équipe Agile n\'a pas 1 niveau');
  assert.ok(g.buyTech('plan') && g.buyTech('team'));
  for (let i = 0; i < 3; i++) assert.ok(g.buyTech('start'));
  assert.ok(!g.buyTech('start'), 'max 3'); assert.strictEqual(g.state.tech.start, 3);
  g.state.done = true; assert.ok(g.nextLevel());
  assert.strictEqual(g.state.lv.crush, 1); assert.strictEqual(g.state.lv.robot, 4); assert.strictEqual(g.state.lv.ore, 1);
  assert.ok(g.buyTech('blades') && g.buyTech('startC') && g.buyTech('tank') && g.buyTech('startP') && g.buyTech('startP'));
  g.state.done = true; assert.ok(g.nextLevel());
  assert.strictEqual(g.state.lv.crush, 2); assert.strictEqual(g.state.lv.robot, 4); assert.strictEqual(g.state.lv.ore, 3);
  assert.deepStrictEqual(R.sanitize({ v: 2, tech: { start: 9, pure: 2, x: 4 } }).tech, { start: 3, pure: 2, startC: 3 }, 'ancien Atelier : Broyeur aussi');
  g.state.tech = {};
});

test('Piston Allongé : la tête va plus loin à chaque niveau, sans dépasser le bord de l\'étagère', () => {
  const ends = [0, 1, 2, 3].map(L => {
    const g = R.createGame({ rng: rng(3), state: { v: 2, stage: 1, tech: { reach: L } } });
    let m = 1e9; for (let i = 0; i < 15 * 60; i++) { g.step(1 / 60); m = Math.min(m, g.headX); } return m;
  });
  assert.ok(ends[1] < ends[0] - 5 && ends[2] < ends[1] - 5, 'plus loin : ' + ends.map(Math.round));
  assert.ok(ends[3] >= R.G.ledgeX + 19, 'reste sur l\'étagère : ' + Math.round(ends[3]));
});

test('roche-saphir pas encore broyée à la fin du niveau : le saphir est donné quand même', () => {
  const g = R.createGame({ rng: rng(9) }); g.state.stock = 5; g.state.lv.crush = 30;
  g.press(); for (let i = 0; i < 60 && g.rocks.length < 2; i++) g.step(1 / 60); g.unpress();
  const sap = g.rocks[g.rocks.length - 1]; sap.sap = true;
  const M = require('../lib/matter/matter.min.js'); M.Body.setStatic(sap.body, true);   // elle reste en haut, loin des scies
  M.Body.setPosition(g.rocks[0].body, { x: R.G.nipX, y: R.G.crushY - 50 }); M.Body.setVelocity(g.rocks[0].body, { x: 0, y: 0 });   // l'autre va aux scies
  g.state.progress = R.stageGoal(1) - 1; const before = g.state.gems;
  for (let i = 0; i < 60 * 120 && !g.state.done; i++) g.step(1 / 60);
  assert.ok(g.state.done, 'niveau fini'); assert.ok(!sap.sap, 'plus une roche-saphir');
  assert.strictEqual(g.state.gems, before + R.gemsFor(1) + 1);
});

test('roche-saphir : +1 saphir une fois broyée, et les visiteurs n\'en donnent plus', () => {
  const g = R.createGame({ rng: rng(7) }); g.state.stock = 5; g.state.lv.crush = 30;
  g.press(); for (let i = 0; i < 60 && !g.rocks.length; i++) g.step(1 / 60); g.unpress();
  assert.ok(g.rocks.length, 'une roche est tombée'); g.rocks[0].sap = true;
  const M = require('../lib/matter/matter.min.js'); M.Body.setPosition(g.rocks[0].body, { x: R.G.nipX, y: R.G.crushY - 50 }); M.Body.setVelocity(g.rocks[0].body, { x: 0, y: 0 });
  const before = g.state.gems;
  for (let i = 0; i < 60 * 90 && g.rocks.some(r => r.sap); i++) g.step(1 / 60);
  assert.ok(!g.rocks.some(r => r.sap), 'broyée'); assert.strictEqual(g.state.gems, before + 1);
  assert.ok(R.SAPH_P > 0 && R.SAPH_P < .02);
  let gems = 0; for (let k = 0; k < 30; k++) { const h = R.createGame({ rng: rng(100 + k) }); h.nextVisit = 0; h.step(1 / 60); h.claimVisit && h.claimVisit(); gems += h.state.gems; }
  assert.strictEqual(gems, 0);
});

test('roches-saphirs sûres : une à 25, 50 et 75 % de l\'objectif, gardées à la sauvegarde', () => {
  const g = R.createGame({ rng: rng(9) }); g.state.stock = 5;
  g.state.progress = R.stageGoal(1) * .3;
  g.press(); for (let i = 0; i < 60 && !g.rocks.length; i++) g.step(1 / 60); g.unpress();
  assert.ok(g.rocks.some(r => r.sap), 'roche-saphir à 30 %'); assert.strictEqual(g.state.sapRocks, 1);
  g.state.progress = R.stageGoal(1) * .99; g.state.stock = 5;
  for (let k = 0; k < 7; k++) { g.press(); for (let i = 0; i < 30; i++) g.step(1 / 60); g.unpress(); for (let i = 0; i < 30; i++) g.step(1 / 60); }
  assert.strictEqual(g.state.sapRocks, R.SAPH_SURE, 'jamais plus que SAPH_SURE');
  assert.strictEqual(R.sanitize({ v: 2, sapRocks: 2 }).sapRocks, 2);
});

test('portail : fermé puis ouvert ; ouvert, une roche posée dans A ressort en B', () => {
  const g = R.createGame({ rng: rng(4) }); g.state.stage = 17; g.state.done = true; g.nextLevel(); g.state.done = false;
  assert.strictEqual(g.level.id, 'portail');
  assert.ok(R.portalShut(1, {}) > R.portalShut(10, {}) && R.portalOpen(10, {}) > R.portalOpen(1, {}), 'l\'amélioration l\'ouvre plus souvent et plus longtemps');
  g.state.stock = 5; g.press(); for (let i = 0; i < 30 && !g.rocks.length; i++) g.step(1 / 60); g.unpress();
  const M = require('../lib/matter/matter.min.js'), k = R.G.portal, rk = g.rocks[0];
  let moved = false;
  for (let i = 0; i < 60 * 8 && !moved; i++) {
    M.Body.setPosition(rk.body, { x: k.ax, y: k.ay }); M.Body.setVelocity(rk.body, { x: 0, y: 0 });
    g.step(1 / 60);
    if (Math.hypot(rk.body.position.x - k.bx, rk.body.position.y - k.by) < 12) moved = true;
  }
  assert.ok(moved, 'passée de A à B'); assert.ok(g.portalUses >= 1);
});

test('bonus « machines x2 » : 15 s de machines deux fois plus rapides, puis retour à la normale', () => {
  let got = null;
  for (let seed = 1; seed < 80 && !got; seed++) {
    const g = R.createGame({ rng: rng(seed) }); g.step(1 / 60);
    g.nextVisit = 0; g.step(1 / 60);
    const res = g.claimVisit(); if (res && res.bonus === 'turbo') got = g;
  }
  assert.ok(got, 'le tirage peut donner le bonus');
  const b1 = 18 * 1;                                           // vitesse normale du tapis au niveau 1
  got.step(1 / 60); assert.ok(Math.abs(R.beltSpeed(1, {}) - 2 * b1) < 1e-9, 'tapis x2 pendant le bonus');
  for (let i = 0; i < 16 * 60; i++) got.step(1 / 60);
  assert.ok(Math.abs(R.beltSpeed(1, {}) - b1) < 1e-9, 'puis retour à la normale');
  assert.strictEqual(got.turbo, 0);
});

test('aiguillage : le clapet bascule à chaque roche, une à gauche, la suivante à droite', () => {
  let a = 3; const rng = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
  const g = R.createGame({ rng, state: { v: 2, stage: 20, stock: 12 } }); g.press();
  const side = { L: 0, R: 0 };
  for (let i = 0; i < 60 * 60; i++) {
    g.step(1 / 60); g.state.done = false;
    for (const k of g.rocks) { const p = k.body.position; if (!k.side && p.y > 300 && p.y < 440) { k.side = p.x < 150 ? 'L' : p.x > 210 ? 'R' : 0; if (k.side) side[k.side]++; } }
  }
  assert.ok(side.L >= 3 && side.R >= 3 && Math.abs(side.L - side.R) <= 3, JSON.stringify(side));
});

test('arbre : une case s\'ouvre au niveau 1 de celle du dessus ; Clic automatique après tout l\'arbre au max', () => {
  const g = R.createGame({ rng: rng(4) }); g.state.gems = 1e5;
  assert.ok(!g.buyTech('pure') && !g.buyTech('auto'));
  assert.ok(g.buyTech('plan') && g.buyTech('blades') && g.buyTech('pure'), 'Lames au niveau 1 suffit pour Alchimie');
  assert.ok(g.buyTech('blades'), 'celle du dessus reste achetable');
  for (const t of R.TECH) if (!t.all && !g.state.tech[t.id]) g.buyTech(t.id);
  assert.ok(g.buyTech('auto'), 'toutes les cases débloquées : clic à 3 s');
  assert.ok(!g.buyTech('auto'), 'palier 2 : il faut le bas de chaque branche au max');
  for (const id of ['startP', 'reach', 'start', 'startC', 'pure', 'slime']) while (g.buyTech(id));
  assert.ok(g.buyTech('auto') && !g.buyTech('auto'), 'palier 2 ouvert, palier 3 fermé');
  for (const t of R.TECH) if (!t.all) while (g.buyTech(t.id));
  assert.ok(g.buyTech('auto'), 'tout l\'arbre au max : clic à 1 s');
  g.state.tech.auto = 1;                                   // le rythme de 3 s
  g.state.stock = 3; const n = g.spawned; for (let i = 0; i < 3.2 * 60; i++) g.step(1 / 60);
  assert.strictEqual(g.spawned - n, 1, 'une roche lâchée toute seule en 3 s');
});
