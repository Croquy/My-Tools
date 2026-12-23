#!/usr/bin/env node
/* Bus Jam : joue des niveaux dans la vraie page, en touchant l'écran, et signale ce qui cloche. Il faut Playwright et un serveur local à la racine du dépôt.
 *   python3 -m http.server 8123 &   puis   node jeux/tests/outils/bus-jam-robot.js 1,12,30        (téléphone)
 *   ORDI=1 node …                   même chose en mode « site pour ordinateur » de Brave (980 px réduits) */
const { chromium, devices } = require('playwright');
(async () => {
  const liste = (process.argv[2] || '1,12,30').split(',').map(Number), b = await chromium.launch(), ordi = !!process.env.ORDI;
  const c = await b.newContext(ordi ? { viewport: { width: 980, height: 2040 }, screen: { width: 384, height: 800 }, hasTouch: true, isMobile: false } : { ...devices['Pixel 7'], viewport: { width: 384, height: 740 }, deviceScaleFactor: 1 });
  const p = await c.newPage(); let err = 0; p.on('pageerror', e => { err++; console.log('Erreur page :', e.message); });
  await p.goto((process.env.SITE || 'http://localhost:8123') + '/jeux/bus-jam.html'); await p.waitForTimeout(500);
  const bas = await p.evaluate(() => ({ defile: document.documentElement.scrollHeight - innerHeight, bas: Math.round(document.querySelector('.bas').getBoundingClientRect().bottom), haut: innerHeight, zoom: document.body.style.zoom }));
  console.log('écran', JSON.stringify(bas)); if (bas.defile > 1 || bas.bas > bas.haut) { err++; console.log('Le bas de la page sort de l\'écran'); }
  for (const n of liste) {
    const ordre = await p.evaluate(n => { ferme(); S.vus = { 1: 1, 6: 1, 12: 1, 18: 1 }; S.max = 40; charge(n); return niv.ordre; }, n);
    for (const i of ordre) {
      const q = await p.evaluate(i => { const r = cv.getBoundingClientRect(), k = r.width / G.w; return [r.left + bus[i].x0 * k, r.top + bus[i].y0 * k]; }, i);
      await p.touchscreen.tap(q[0], q[1]); if (!await p.evaluate(i => B.sorti(e, i), i)) { err++; console.log('niveau ' + n + ' : le bus ' + i + ' n\'est pas sorti'); }
      await p.waitForTimeout(+process.env.PAUSE || 120);
    }
    const ok = await p.waitForFunction(() => document.getElementById('ps'), null, { timeout: 20000 }).then(() => true, () => false);
    const reste = await p.evaluate(() => bus.filter(a => a.etat !== 'fini').length);
    if (!ok || reste) err++; console.log('niveau', n, ok ? 'gagné' : 'JAMAIS FINI', 'bus restants', reste);
  }
  await b.close(); process.exit(err ? 1 : 0);
})();
