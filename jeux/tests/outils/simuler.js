/* Fait tourner un niveau sans affichage et dit ce qui coince.
   Usage : node jeux/tests/outils/simuler.js 12 [achats machines] [achats minerai] [secondes]     (0 0 240 par défaut)
   RTG=/chemin/ancien.js : compare avec une autre version du moteur. */
const R = require(process.env.RTG || '../../roche-to-gem.js');
const [st, ml, ol, secs] = [+process.argv[2] || 1, +process.argv[3] || 0, +process.argv[4] || 0, +process.argv[5] || 240];
let a = 7; const rng = () => { a = (a * 1664525 + 1013904223) % 4294967296; return a / 4294967296; };
const g = R.createGame({ rng, state: { v: 2, stage: st, stock: 5 } });
for (const k in g.state.lv) g.state.lv[k] = 1 + ml;
g.state.lv.ore = 1 + ol; g.press();
const M = R.G.mush, dir = M ? Math.sign(M.tx - (M.x0 + M.x1) / 2) : 0, bord = M && (dir > 0 ? M.x1 : M.x0);
const immobile = new Map(), coincees = new Set(); let sauts = 0, lancees = 0, passees = 0, tas = 0, vol = new Map(), max = 0;
for (let i = 0; i < secs * 60; i++) {
  g.step(1 / 60); g.state.done = false; max = Math.max(max, g.rocks.length);
  const dans = M ? g.rocks.filter(k => { const p = k.body.position; return p.x > M.x0 && p.x < M.x1 && p.y > M.apex && p.y < M.y; }) : [];
  tas = Math.max(tas, dans.length);
  if (g.events.some(e => e.k === 'bounce') && M && dans.some(k => k.body.velocity.y < -4)) { sauts++; vol = new Map(dans.map(k => [k.body.id, 0])); lancees += dans.length; }
  g.events.length = 0;
  for (const k of g.rocks) {
    const p = k.body.position, v = k.body.velocity, id = k.body.id;
    if (vol.has(id) && (p.x - bord) * dir > 8) { vol.delete(id); passees++; }
    const n = Math.hypot(v.x, v.y) < .05 ? (immobile.get(id) || 0) + 1 : 0; immobile.set(id, n);
    if (n > 40 * 60 && p.y < R.G.crushY - 60) coincees.add(id);
  }
}
console.log(`niveau ${st} | achats ${ml}/${ol} | ${secs} s | lâchées ${g.spawned} broyées ${g.crushedRocks} restantes ${g.rocks.length} (max ${max}) | immobiles > 40 s hors scies : ${coincees.size} | aucune perdue : ${g.spawned === g.crushedRocks + g.rocks.length}`
  + (M ? ` | champignon : ${sauts} sauts, ${lancees ? Math.round(100 * passees / lancees) : 0} % passent, tas max ${tas}` : ''));
