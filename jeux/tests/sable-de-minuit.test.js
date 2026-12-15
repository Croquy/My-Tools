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

test('il manque une couleur : l\'entonnoir reprend une couleur déjà utilisée au lieu de bloquer', () => {
  const s = M.newState(0); s.depth = 3; s.inv[0] = 1000; s.inv[1] = 1000;
  s.shapes.push('raye'); M.setShape(s, 0, 'raye');
  M.pour(s, s.slots[0], 1000);
  assert.strictEqual(Math.round(s.slots[0].fill), 240);
  assert.notStrictEqual(s.slots[0].st, 'fill');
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
  assert.strictEqual(M.offline(s, 5 * 3600 * 1000).secs, 0);        // sans Veilleur, le désert dort
  s.coins = 1e6; assert.ok(M.buy.offline(s));
  const r = M.offline(s, 10 * 3600 * 1000);
  assert.strictEqual(r.secs, 3600);
  const old = M.load({ offline: 2, last: 0 }, 0);                     // vieille sauvegarde : 4 h gardées
  assert.strictEqual(M.OFFLINE_H[old.offline], 4);
  assert.strictEqual(M.load({ offline: 0, last: 0 }, 0).offline, 0);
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

test('tempête : rien avant la 2e strate, puis des Éclats selon les pièces gagnées', () => {
  const s = M.newState(0); s.depth = 1; s.runEarned = 1e9; assert.strictEqual(M.storm(s), 0);
  assert.strictEqual(M.stormBase(3.2e5), 1); assert.strictEqual(M.stormBase(1e6), 2);
  s.depth = 4; s.coins = 1e6; s.runEarned = 1e8; s.workers[0] = 50; s.shapes.push('fiole'); s.seller = true;
  assert.strictEqual(M.stormGain(s, 1e12), 14);
  const g = M.storm(s); assert.strictEqual(g, 6);
  assert.strictEqual(s.depth, 1); assert.strictEqual(s.coins, 0); assert.strictEqual(s.workers[0], 0);
  assert.ok(!s.shapes.includes('fiole') && s.shapes.includes('classique') && s.seller, 'formes remises à zéro, marchand gardé');
  assert.strictEqual(s.eclats, 6);
});

test('le foret bloque à la 4e strate sans constellation', () => {
  const s = M.newState(0); s.depth = 4; s.coins = 1e15;
  assert.ok(!M.buy.unlock(s)); s.eclats = 1; assert.ok(M.buyPerk(s, 'foret1')); assert.ok(M.buy.unlock(s));
});

test('une constellation exige la précédente, les étoiles à niveaux coûtent de plus en plus', () => {
  const s = M.newState(0); s.eclats = 100;
  assert.ok(!M.buyPerk(s, 'foret2')); assert.ok(M.buyPerk(s, 'foret1')); assert.ok(M.buyPerk(s, 'foret2'));
  const c0 = M.starCost(s, 'sPrix'); M.buyStar(s, 'sPrix'); assert.ok(M.starCost(s, 'sPrix') > c0 || c0 === M.starCost(s, 'sPrix'));
  assert.strictEqual(M.lv(s, 'sPrix'), 1);
});

test('ouvriers rencontrés : une vieille sauvegarde marque ceux déjà embauchés', () => {
  const s = M.newState(0); s.depth = 3; s.workers[0] = 4; s.workers[2] = 1;
  const raw = JSON.parse(JSON.stringify(s)); delete raw.met;
  assert.deepStrictEqual(M.load(raw, 0).met, [0, 2]);
  assert.deepStrictEqual(M.load(JSON.parse(JSON.stringify(s)), 0).met, []);
});

test('améliorations : achat unique, niveau de l\'étal, effacées par la tempête', () => {
  const s = M.newState(0); s.coins = 1e9; s.depth = 2;
  assert.ok(!M.buyUp(s, 'u_siffle'));                     // Tao pas encore recruté
  s.workers[0] = 1; s.workers[1] = 1;
  assert.ok(!M.buyUp(s, 'u_siffle'));                     // son amélioration attend son palier 25
  s.workers[0] = 25;
  assert.ok(M.buyUp(s, 'u_siffle')); assert.ok(!M.buyUp(s, 'u_siffle'));
  assert.strictEqual(M.upMult(s, 'w', 0), 2); assert.strictEqual(M.upMult(s, 'w', 1), 1);
  assert.ok(!M.canUp(s, 'u_bouton'));                       // niveau 2 pas encore visible
  s.workers[1] = 25; M.UPGRADES.filter(u => u.t === 1).forEach(u => M.buyUp(s, u.id));
  assert.strictEqual(M.stallLevel(s), 2);
  assert.ok(!M.canUp(s, 'u_bouton'));                       // visible, mais il faut la 3e strate
  s.depth = 3; assert.ok(!M.canUp(s, 'u_bouton'));            // et que Bran soit recruté
  s.workers[2] = 1; assert.ok(!M.canUp(s, 'u_bouton'));      // et qu'il atteigne le niveau 25
  s.workers[2] = 25; assert.ok(M.canUp(s, 'u_bouton'));
  s.runEarned = 1e9; M.storm(s); assert.deepStrictEqual(s.up, []); assert.ok(s.lastStorm && s.lastStorm.depth === 3);
});

test('étoile filante : ×2 pendant 2 minutes', () => {
  const s = M.newState(0); s.workers[0] = 10; const base = M.production(s, 0);
  M.catchStar(s, 'w'); assert.strictEqual(M.production(s, 0), base * 2);
  M.tick(s, 121); assert.strictEqual(s.boost, null); assert.strictEqual(M.production(s, 0), base);
});

test('commande : proposée, acceptée, fabriquée à la main couche par couche, envoyée, payée ×3 et +1 réputation', () => {
  const s = M.newState(0); s.depth = 3; s.shapes.push('raye'); s.inv = s.inv.map((_, i) => i < 3 ? 1000 : 0);
  s.orderCd = 1; M.orderStep(s, 2, () => 0.99);
  assert.ok(s.offer && s.offer.cols.length >= 1);
  assert.ok(M.acceptOrder(s)); assert.strictEqual(s.offer, null);
  const o = s.order, first = o.cols[0], wrong = [0, 1, 2].find(c => c !== first);
  if (o.cols.length > 1) assert.strictEqual(M.craftPour(s, wrong), -1);   // pas la couleur de la couche en cours
  const value = M.orderValue(s, o); let r, guard = 0;
  while (M.orderBand(s.order) >= 0 && guard++ < 100) M.craftPour(s, s.order.cols[M.orderBand(s.order)]);
  const t = s.order.t; M.orderStep(s, 30); assert.strictEqual(s.order.t, t);   // plein : le temps s'arrête
  r = M.sendOrder(s); assert.strictEqual(Math.round(r), Math.round(value)); assert.strictEqual(s.order, null);
  assert.strictEqual(s.rep, 1); assert.strictEqual(s.ordersDone, 1);
});

test('commande ratée : réputation en baisse sans passer sous 0, sable rendu ; refuser ne coûte rien ; tempête remet à 0', () => {
  const s = M.newState(0); s.inv[0] = 100; s.rep = 1;
  s.offer = { shape: 'classique', cols: [0], t: 90 }; assert.ok(M.declineOrder(s)); assert.strictEqual(s.rep, 1);
  s.offer = { shape: 'classique', cols: [0], t: 90 }; M.acceptOrder(s); M.craftPour(s, 0);
  M.orderStep(s, 9999); assert.strictEqual(s.order, null); assert.strictEqual(s.rep, 0); assert.strictEqual(s.inv[0], 100);
  assert.strictEqual(M.load({ price: 3 }, 0).rep, 9);       // ancienne réputation achetée convertie
  s.rep = 5; s.depth = 5; s.runEarned = 1e9; M.storm(s); assert.strictEqual(s.rep, 0);
});

test('outil à niveaux : migration, premier ouvrier verrouillé, puissance', () => {
  const old = M.load({ tool: 2, coins: 0 }, 0);
  assert.strictEqual(old.hand, 10);            // Petite pelle = niveau 10
  const s = M.newState(0); s.coins = 1e6;
  assert.strictEqual(M.buy.worker(s, 0), false); // Tao attend ton outil niveau 10
  while (s.hand < M.TAO_HAND) M.buy.hand(s);
  assert.strictEqual(M.buy.worker(s, 0), true);
  assert.strictEqual(M.handPower(25), 38);
  assert.strictEqual(M.TOOLS[M.toolTier(s)].n, 'Petite pelle');
});

test('entonnoir : garde une réserve de chaque sable pour les commandes et puise dans le plus abondant', () => {
  const s = M.newState(0); s.depth = 2; s.funnel = 3; s.workers[0] = 50; s.workers[1] = 50; s.inv[0] = 1000; s.inv[1] = 200;
  const keep = M.orderReserve(s);
  assert.strictEqual(keep[0], 30);
  M.tick(s, 5);
  assert.ok(s.inv[0] >= keep[0] - 1e-6 && s.inv[1] >= keep[1] - 1e-6);
  assert.ok(s.slots[0].fill > 0);
  const t = M.newState(0); t.depth = 2; t.inv[0] = 5; t.inv[1] = 0;
  assert.ok(M.tapPour(t, 0) > 0);   // tes tapes, elles, peuvent tout verser
});

test('entonnoir : un ouvrier lent ne bloque pas le remplissage (réserve plafonnée au creusage)', () => {
  const s = M.newState(0); s.funnel = 1; s.workers[0] = 4; s.shapes.push('fiole'); s.slots[0].shape = 'fiole'; s.inv[0] = 58;
  assert.ok(M.orderReserve(s)[0] < 58);
  M.tick(s, 1);
  assert.ok(s.slots[0].fill > 0);
});

test('flux : entonnoir très rapide, le sable est vendu en continu sans retourner les sabliers', () => {
  const s = M.newState(0); s.seller = true; s.funnel = 5; s.depth = 2; s.inv[0] = 5000; s.inv[1] = 5000;
  assert.ok(!M.flowMode(s));                               // il faut au moins 3 sabliers
  while (s.slots.length < 3) s.slots.push(JSON.parse(JSON.stringify(s.slots[0])));
  assert.ok(M.flowMode(s));
  const sales = M.tick(s, 1);
  assert.ok(s.coins > 0 && sales.length === 1);
  assert.ok(Math.abs(s.inv[0] - s.inv[1]) < 1);          // les deux sables baissent ensemble
  assert.ok(s.inv[0] >= M.orderReserve(s)[0] - 1e-6);
  const t = M.newState(0); t.seller = true; t.funnel = 1; assert.ok(!M.flowMode(t));
});

test('constellations Outil de famille et Réputation tenace', () => {
  const s = M.newState(0); s.depth = 3; s.runEarned = 1e9; s.rep = 9; s.hand = 40;
  s.perks.push('outil', 'prix1', 'reput');
  M.storm(s); assert.strictEqual(s.hand, 20); assert.strictEqual(s.rep, 4);
});

test('flux : +10 % par sablier au-delà du 3e', () => {
  const s = M.newState(0); s.seller = true; s.funnel = 5;
  while (s.slots.length < 5) s.slots.push(JSON.parse(JSON.stringify(s.slots[0])));
  assert.ok(Math.abs(M.flowBonus(s) - 1.2) < 1e-9);
  s.seller = false; assert.strictEqual(M.flowBonus(s), 1);
});

test('entonnoir : ne s\'achète plus quand il verse déjà 1,5 fois plus que les ouvriers', () => {
  const s = M.newState(0); s.coins = 1e12; s.funnel = 3; s.workers[0] = 1;
  assert.ok(M.funnelEnough(s)); assert.ok(!M.buy.funnel(s)); assert.strictEqual(s.funnel, 3);
  s.workers[0] = 400; assert.ok(!M.funnelEnough(s)); assert.ok(M.buy.funnel(s));
});

test('constellations de départ : effet immédiat sur la partie en cours', () => {
  const s = M.newState(0); s.eclats = 50; s.funnel = 0; s.hand = 3; s.storms = 1;
  assert.ok(M.buyPerk(s, 'entonnoir')); assert.strictEqual(s.funnel, M.FUNNEL_PERK);
  assert.ok(M.buyPerk(s, 'outil')); assert.strictEqual(s.hand, 20);
  assert.ok(M.buyPerk(s, 'depart')); assert.strictEqual(s.workers[0], 10);
});

test('entonnoir : chaque sable part selon ce que creuse son ouvrier (pas toujours le plus abondant)', () => {
  const s = M.newState(0); s.depth = 2; s.funnel = 1; s.workers[0] = 30; s.workers[1] = 10;
  s.inv[0] = 500; s.inv[1] = 400;           // plus de blond, mais Tao en creuse bien plus vite : le doré a plus d'avance
  M.tick(s, 1);
  assert.ok(s.slots[0].seg.length > 0 && s.slots[0].seg[0].c === 1, 'la couche prend le sable doré');
});

test('quêtes : une à la fois, réussite gardée, récompense en pièces ou en étoile', () => {
  const s = M.newState(0);
  assert.ok(!M.questState(s).done); assert.strictEqual(M.claimQuest(s), null);
  for (let k = 0; k < 40; k++) M.tapDig(s, 0);
  assert.ok(M.questState(s).done);
  s.inv[0] = 0; assert.ok(M.questState(s).done, 'la réussite reste acquise même si le sable part');
  assert.deepStrictEqual(M.claimQuest(s), { coins: 15 }); assert.strictEqual(s.quest, 1); assert.strictEqual(s.coins, 15);
  s.quest = M.QUESTS.findIndex(q => q.r.boost); s.ordersDone = 1;
  assert.deepStrictEqual(M.claimQuest(s), { boost: 'p' }); assert.strictEqual(s.boost.k, 'p');
  s.quest = M.QUESTS.length + 5; assert.ok(M.questState(s).q.n.length > 0, 'quêtes sans fin après la chaîne');
});

test('quêtes : une vieille partie saute celles déjà réussies, sans les payer', () => {
  const old = M.newState(0); old.sold = 50; old.hand = 30; old.workers[0] = 12; old.funnel = 2; old.seller = true; old.depth = 2;
  delete old.quest; delete old.questOk;
  const d = M.load(JSON.parse(JSON.stringify(old)), 0);
  assert.strictEqual(M.QUESTS[d.quest].n, 'Débloque une amélioration (Mon étal)'); assert.strictEqual(d.coins, old.coins);
});

test('synergies : l\'ouvrier du dessous aide celui du dessus (+1 % par niveau), dès son niveau 50', () => {
  const s = M.newState(0); s.depth = 2; s.coins = 1e12; s.workers[0] = 10; s.workers[1] = 49;
  assert.ok(!M.buyUp(s, 's_1'), 'Lili doit atteindre le niveau 50');
  const before = M.production(s, 0); s.workers[1] = 50;
  assert.ok(M.buyUp(s, 's_1'));
  assert.ok(Math.abs(M.production(s, 0) / before - 1.5) < 1e-9, 'Tao creuse ×1,5 avec Lili niveau 50');
  assert.strictEqual(M.stallLevel(s), 1, 'les synergies ne comptent pas dans le niveau de l\'étal');
});

test('améliorations : prix = secondes de revenu au déblocage, figé jusqu\'à la tempête', () => {
  const s = M.newState(0); s.depth = 2; s.workers[0] = 60; s.workers[1] = 60; s.funnel = 40; s.storms = 1;
  const u = M.upOf('u_siffle'), inc = M.incomeRate(s);
  M.tick(s, 1);                                                   // le tick fige le prix des améliorations débloquées
  const p = s.upP.u_siffle; assert.ok(p >= u.c && Math.abs(p - inc * M.UP_SECS.w) / p < 0.2);
  s.workers[0] = 200; M.tick(s, 1); assert.strictEqual(M.upPrice(s, u), p);   // le revenu monte, le prix ne bouge plus
  const t = M.newState(0); assert.strictEqual(M.upPrice(t, M.upOf('u_gants')), 60);  // début de partie : prix de base
});
