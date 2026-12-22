/* Commun aux outils de Roche to Gem : sert le dépôt en local et ouvre la page sur un niveau donné (Playwright). */
const http = require('http'), fs = require('fs'), path = require('path');
const RACINE = path.resolve(__dirname, '../../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json' };
const CROCHET = 'window.__rtg = { game, parts };';
/* La page n'expose que { game, parts } : on ajoute ici, seulement pour les outils, ce que lit placement.js. */
const EXPOSE = 'window.__rtg = { game, parts, G: () => G, S: () => S, buttons, layOpen, statTexts, LAY };';
function serveur() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const f = path.join(RACINE, path.normalize(decodeURIComponent(q.url.split('?')[0])));
      fs.readFile(f, (e, d) => {
        if (e) { r.writeHead(404); return r.end(); }
        if (f.endsWith('roche-to-gem.html')) { d = d.toString(); if (!d.includes(CROCHET)) throw new Error('window.__rtg a changé dans la page : adapter commun.js'); d = d.replace(CROCHET, EXPOSE); }
        r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d);
      });
    }).listen(0, '127.0.0.1', () => ok(s));
  });
}
/* Lance fn(page, niveau) sur chaque niveau, 4 pages à la fois. */
async function surNiveaux(niveaux, fn) {
  const { chromium, devices } = require('playwright'), s = await serveur(), b = await chromium.launch(), file = niveaux.slice();
  const url = 'http://127.0.0.1:' + s.address().port + '/jeux/roche-to-gem.html';
  try {
    await Promise.all([0, 1, 2, 3].map(async () => {
      while (file.length) {
        const n = file.shift(), c = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 }), p = await c.newPage();
        p.on('pageerror', e => { console.log('niveau', n, 'ERREUR', e.message); process.exitCode = 1; });
        await p.goto(url); await p.waitForFunction(() => window.__rtg);
        await p.evaluate(n => { const g = window.__rtg.game; g.state.stage = n - 1; g.state.done = true; g.nextLevel(); g.state.done = false; }, n);
        await fn(p, n); await c.close();
      }
    }));
  } finally { await b.close(); s.close(); }
}
/* '12' , '12-15' ou '8,11,21' ; rien : tous les niveaux. */
function lireNiveaux(a) {
  if (!a) return require('../../roche-to-gem.js').LEVELS.map((_, i) => i + 1);
  return a.split(',').flatMap(q => { const [x, y] = q.split('-').map(Number); return Array.from({ length: (y || x) - x + 1 }, (_, i) => x + i); });
}
module.exports = { surNiveaux, lireNiveaux, RACINE };
