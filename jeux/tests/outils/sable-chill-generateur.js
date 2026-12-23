/* Générateur de Sable chill hors du jeu (sans navigateur). Un niveau par ligne de sortie JSON : [interne, essai, faible, empreinte, nom].
   Usage : node jeux/tests/outils/sable-chill-generateur.js <page.html> <de> <à> <pas> [sans]
   - comparer deux versions : git show <commit>:jeux/sable.html > /tmp/avant.html, le lancer sur les deux, comparer les empreintes
     (les niveaux différents vont dans REFAIRE, voir la fiche). Lancer 4 processus avec un pas de 4 pour aller plus vite.
   - « sans » : ignore la table SAUT (pour la refaire). Les fichiers sable-tableaux.js et sable-motifs.js sont ceux du dépôt. */
const fs = require('fs'), path = require('path'), [, , page, de, a, pas, sans] = process.argv, J = path.join(__dirname, '../..');
const t = fs.readFileSync(page, 'utf8'), g = t.slice(t.indexOf('/*GEN*/') + 7, t.indexOf('/*GENEND*/')), self = {};
for (const f of ['sable-tableaux.js', 'sable-motifs.js']) if (g.includes('TABLEAUX')) new Function('self', fs.readFileSync(path.join(J, f), 'utf8'))(self);
const gen = new Function('TABLEAUX', 'MOTIFS', 'performance', g + ';DOVR=null;return{un:li=>{const r=gen0x(li),l=r.lv,x=thumbPx(l);let h=7;if(x)for(const v of x.px)h=(h*31+v)|0;return[li,r.a,r.b,JSON.stringify([l.m,l.b,l.p,l.ice,l.ropes,l.belt,l.pipe,l.n,h]),l.n]},vide:()=>{if(typeof SAUT!=="undefined")SAUT.length=0}}')(self.TABLEAUX, self.MOTIFS, performance);
if (sans) gen.vide();
for (let li = +de; li < +a; li += +pas) console.log(JSON.stringify(gen.un(li)));
