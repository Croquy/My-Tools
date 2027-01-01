#!/usr/bin/env node
/* Génère ../icons.js, la bibliothèque d'icônes commune (Phosphor Icons, variante « regular », licence MIT).
 *
 * Pour ajouter une icône : ajouter son nom dans LISTE ci-dessous (noms sur https://phosphoricons.com),
 * puis relancer :   npm i --no-save @phosphor-icons/core && node tools/build-icons.js
 * Variante « regular » (trait seul, intérieur transparent), pas « duotone » : son aplat à 20 % fait un fond gris dans les icônes.
 * Ne jamais dessiner une icône à la main dans une page : on la prend ici (MT.icon('nom') ou <i data-ic="nom"></i>).
 */
const fs = require('fs'), path = require('path');
const LISTE = [
  'arrow-clockwise', 'arrow-counter-clockwise', 'flag', 'caret-left', 'caret-right', 'caret-up', 'caret-down',
  'calendar-dots', 'infinity', 'image', 'lock', 'lock-open', 'shovel', 'rainbow', 'scissors', 'vibrate', 'shuffle', 'spiral',
  'star', 'house', 'gear-six', 'x', 'check', 'plus', 'minus', 'trash', 'pencil-simple', 'hourglass', 'trophy',
  'moon', 'game-controller', 'heart', 'question', 'info', 'shopping-cart', 'coins', 'download-simple', 'list',
  'snowflake', 'martini', 'warning', 'umbrella', 'orange-slice', 'chat-circle', 'door', 'check-circle',
  'sparkle', 'smiley', 'smiley-meh', 'smiley-sad', 'pause', 'play', 'drop',
  'baby', 'brain', 'map-trifold', 'folders', 'users-three', 'wrench', 'laptop', 'arrow-left', 'arrow-right', 'arrow-u-up-left', 'flame',
];
const dir = process.env.PHOSPHOR_DIR || path.join(process.cwd(), 'node_modules/@phosphor-icons/core/assets/regular');
const P = {};
for (const n of LISTE) {
  const f = path.join(dir, n + '.svg');
  if (!fs.existsSync(f)) { console.error('Icône introuvable : ' + n); process.exit(1); }
  const svg = fs.readFileSync(f, 'utf8').trim();
  P[n] = svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
}
const out = `/* Bibliothèque d'icônes commune — Phosphor Icons (regular), licence MIT : https://phosphoricons.com
 * FICHIER GÉNÉRÉ par tools/build-icons.js : ne pas modifier à la main (voir ce script pour ajouter une icône).
 *
 * Usage : <i data-ic="arrow-clockwise"></i>  (rempli au chargement, ou MT.fillIcons() après avoir ajouté du HTML)
 *         MT.icon('lock')  renvoie le code SVG, à mettre dans un innerHTML.
 * L'icône prend la couleur du texte (currentColor) et mesure 1,25 em ; on règle sa taille avec « svg{width:…} ». */
(function () {
  var MT = window.MT = window.MT || {};
  var P = ${JSON.stringify(P, null, 1).replace(/\n\s*/g, '\n ').replace(/^\{/, '{').replace(/\n\}$/, '\n}')};
  MT.icons = Object.keys(P);
  MT.icon = function (name, cls) {
    var p = P[name];
    if (!p) { if (window.console) console.warn('Icône inconnue : ' + name); return ''; }
    return '<svg class="ic-svg' + (cls ? ' ' + cls : '') + '" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false">' + p + '</svg>';
  };
  MT.fillIcons = function (root) {
    var l = (root || document).querySelectorAll('[data-ic]:not([data-ic-ok])');
    for (var i = 0; i < l.length; i++) { l[i].innerHTML = MT.icon(l[i].getAttribute('data-ic')); l[i].setAttribute('data-ic-ok', '1'); }
  };
  var st = document.createElement('style');
  st.textContent = '.ic-svg{width:1.25em;height:1.25em;fill:currentColor;flex:none}i[data-ic]{display:inline-flex;align-items:center;justify-content:center;font-style:normal;line-height:0}';
  document.head.appendChild(st);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { MT.fillIcons(); });
  else MT.fillIcons();
})();
`;
fs.writeFileSync(path.join(__dirname, '..', 'icons.js'), out);
console.log(Object.keys(P).length + ' icônes écrites dans icons.js (' + Math.round(out.length / 1024) + ' Ko)');
