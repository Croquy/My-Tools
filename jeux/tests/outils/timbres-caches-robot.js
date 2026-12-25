#!/usr/bin/env node
/* Timbres cachés : joue un tour complet dans la vraie page, en touchant l'écran, et signale ce qui cloche. Il faut Playwright et un serveur local.
 *   python3 -m http.server 8123 &   puis   node jeux/tests/outils/timbres-caches-robot.js [dossier de captures]
 *   ORDI=1 node …                   même chose en mode « site pour ordinateur » de Brave (980 px réduits) */
const { chromium, devices } = require('playwright');
(async () => {
  const dos = process.argv[2], b = await chromium.launch(), ordi = !!process.env.ORDI;
  const c = await b.newContext(ordi ? { viewport: { width: 980, height: 2040 }, screen: { width: 384, height: 800 }, hasTouch: true, isMobile: false } : { ...devices['Pixel 7'], viewport: { width: 384, height: 740 }, deviceScaleFactor: 2 });
  const p = await c.newPage(); let err = 0; const rate = m => { err++; console.log('ERREUR', m); }; p.on('pageerror', e => rate('page : ' + e.message)); p.on('console', m => { if (m.type() === 'error') console.log('console :', m.text()); });
  const photo = n => dos ? p.screenshot({ path: `${dos}/${ordi ? 'ordi-' : ''}${n}.png` }) : null, libre = () => p.waitForFunction(() => !occupe && !anim && B, null, { timeout: 20000 });
  await p.goto((process.env.SITE || 'http://localhost:8123') + '/jeux/timbres-caches.html'); await libre(); await p.waitForTimeout(200); await photo('0-enveloppe');
  const e = await p.evaluate(() => ({ defile: document.documentElement.scrollHeight - innerHeight, bas: Math.round(document.querySelector('.bas').getBoundingClientRect().bottom), haut: innerHeight, zoom: document.body.style.zoom, vue: [G.w, G.h] }));
  console.log('écran', JSON.stringify(e)); if (e.defile > 1 || e.bas > e.haut) rate('le bas de la page sort de l\'écran');
  const tape = async i => {                                             // amène la caméra au-dessus de la cible (comme un doigt qui glisse), puis touche
    const q = await p.evaluate(i => { const t = i < 0 ? A.timbre : A.objets[i]; if (A.n >= 0) { cam.x = t.x; cam.y = t.y; cale(cam); sale = true; } const r = cv.getBoundingClientRect(), k = r.width / G.w; return [r.left + (G.w / 2 + (t.x - cam.x) * cam.s) * k, r.top + (G.h / 2 + (t.y - cam.y) * cam.s) * k]; }, i);
    await p.touchscreen.tap(q[0], q[1]);
  };
  await tape(-1); await p.waitForTimeout(1300); await photo('1-plongee'); await libre(); await p.waitForTimeout(200); await photo('2-aide'); await p.evaluate(() => ferme());
  const N = await p.evaluate(() => T.DECORS.length);
  for (let n = 0; n < N; n++) {
    await libre(); const d = await p.evaluate(() => [S.tour, S.n, S.faits.length]); if (d.join() !== [1, n, 0].join()) rate('mauvais décor : ' + d);
    await p.waitForTimeout(300); await photo('3-decor' + n);
    if (n === 0) {                                                      // timbre verrouillé, objet pas encore demandé, indices, puis la page est rechargée : tout doit être retrouvé
      await tape(-1); await p.waitForTimeout(200); await photo('4-verrou'); if (await p.evaluate(() => occupe || !!anim)) rate('le timbre s\'ouvre trop tôt');
      await tape(20); if (await p.evaluate(() => S.faits.length)) rate('un objet pas encore demandé a été pris');
      await p.evaluate(() => { cam = chez(); sale = true; }); await p.click('#bInd'); await p.waitForTimeout(1200); await photo('4-indice'); await libre(); await p.click('#bInd'); await p.waitForTimeout(1200); await photo('5-exact'); await p.click('#bVue'); await libre();
      await tape(0); await p.waitForTimeout(250); await photo('6-trouve'); await p.waitForTimeout(1200); await photo('6-suivant'); await p.reload(); await libre(); await tape(-1); await p.waitForTimeout(400); await libre();
      if (await p.evaluate(() => S.faits.join()) !== '0') rate('objet trouvé perdu au rechargement');
    }
    for (;;) {
      const c = await p.evaluate(() => T.cases(S.faits).filter(i => i >= 0)); if (!c.length) break; const i = c[c.length >> 1];
      await tape(i); if (!await p.evaluate(i => S.faits.includes(i), i)) { rate('objet ' + i + ' du décor ' + n + ' non pris'); break; } await p.waitForTimeout(60);
    }
    if (await p.evaluate(() => S.faits.length) !== 30) rate('il manque des objets');
    await p.waitForTimeout(1300); await p.evaluate(() => { cam = chez(); sale = true; }); await p.waitForTimeout(100); await photo('7-timbre' + n);
    await tape(-1); for (const t of [500, 500, 500]) { await p.waitForTimeout(t); if (n === 0) await photo('8-plonge-' + Date.now() % 100000); }
  }
  await libre(); const f = await p.evaluate(() => [S.tour, S.n, S.timbres]); console.log('fin', f.join()); if (f.join() !== '2,0,' + N) rate('le tour ne boucle pas');
  await p.waitForTimeout(300); await photo('9-tour2'); await b.close(); console.log(err ? err + ' erreur(s)' : 'Tout va bien'); process.exit(err ? 1 : 0);
})();
