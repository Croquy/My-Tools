/* Captures d'écran des niveaux en jeu.
   Usage : node jeux/tests/outils/captures.js [niveaux] [dossier] [achats] [secondes jouées]     (tous, /tmp/captures, 0, 40) */
const fs = require('fs'), { surNiveaux, lireNiveaux } = require('./commun.js');
const dossier = process.argv[3] || '/tmp/captures', achats = +process.argv[4] || 0, secs = +(process.argv[5] || 40); fs.mkdirSync(dossier, { recursive: true });
surNiveaux(lireNiveaux(process.argv[2]), async (p, n) => {
  await p.evaluate(([achats, secs]) => { const g = window.__rtg.game; for (const k in g.state.lv) g.state.lv[k] = 1 + achats; g.press(); for (let i = 0; i < 60 * secs; i++) { g.step(1 / 60); g.state.done = false; } g.unpress(); }, [achats, secs]);
  await p.waitForTimeout(3500); await p.screenshot({ path: `${dossier}/niveau-${n}.png` }); console.log(`${dossier}/niveau-${n}.png`);
});
