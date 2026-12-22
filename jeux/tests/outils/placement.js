/* Vérifie le placement automatique : boutons sur la brique, chiffres de fond tous écrits (0, 11 et 30 achats).
   Usage : node jeux/tests/outils/placement.js [niveaux]     ex. 12   8,11,21   20-29   (rien : tous) */
const { surNiveaux, lireNiveaux } = require('./commun.js');
surNiveaux(lireNiveaux(process.argv[2]), async (p, n) => {
  const pb = await p.evaluate(async () => {
    const R = window.__rtg, G = R.G(), S = R.S(), o = [], dodo = t => new Promise(r => setTimeout(r, t)); await dodo(400);
    for (const k in G.btn) { if (k === 'ore' || k === 'robot') continue;
      const e = R.buttons[k].el, x = parseFloat(e.style.left), y = parseFloat(e.style.top), w = R.layOpen(x, y, x + 59.5, y + 30);
      if (w !== 0) o.push('bouton ' + k + ' : ' + Math.round(w * 100) + ' % hors de la brique'); }
    for (const lv of [1, 12, 31]) { for (const k in S.lv) S.lv[k] = lv; await dodo(250);
      const veut = R.statTexts().map(q => q[2]); for (const q of R.LAY.pos) { const i = veut.indexOf(q.s); if (i >= 0) veut.splice(i, 1); }
      if (veut.length) o.push((lv - 1) + ' achats, chiffre absent : ' + veut.join(' / ')); }
    return o; });
  console.log('niveau', n, pb.join(' ; ') || 'ok');
});
