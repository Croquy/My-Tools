#!/usr/bin/env node
/* Bus Jam : choisit la graine de chaque niveau (difficulté mesurée la plus proche de la cible de reglages()).
 *   node jeux/tests/outils/bus-jam-graines.js         affiche le tableau et la ligne GRAINES à recopier dans jeux/bus-jam.js
 *   ESSAIS=200 node …                                 nombre de tirages examinés par niveau (120 par défaut)
 * Un niveau dont la graine change est un niveau différent : le dire dans la fiche (progression à refaire). */
const B = require('../../bus-jam.js'), ESSAIS = +process.env.ESSAIS || 120, out = [];
for (let n = 1; n <= B.NB; n++) {
  const g = B.reglages(n); let best = null, rates = 0;
  for (let s = 1; s <= ESSAIS; s++) {
    const niv = B.tente(n, s); if (!niv) { rates++; continue; }
    const f = B.facilite(niv, 150, B.alea(s)), ecart = Math.abs(f - g.cible) - niv.bus.length * .006;
    if (!best || ecart < best.ecart) best = { s, f, ecart, niv };
  }
  out.push(best.s);
  console.log(String(n).padStart(2), g.forme.padEnd(10), 'bus', String(best.niv.bus.length).padStart(2), 'passagers', String(best.niv.file.length).padStart(3), 'animaux', g.anis, 'places', g.places,
    'cible', g.cible.toFixed(2), 'mesure', best.f.toFixed(2), 'tirages ratés', rates + '/' + ESSAIS);
}
console.log('var GRAINES = [' + out.join(', ') + '];');
