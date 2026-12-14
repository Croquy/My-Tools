// Robot d'équilibrage du Sable de Minuit : il joue une partie accélérée et note quand chaque chose arrive.
//
// Lancer :  node jeux/tests/sim/robot.js [ACTIF] [HEURES] [REPU]
//   ACTIF  : secondes de jeu « actif » au début de chaque partie (tapes, remplissage à la main), 1200 par défaut
//   HEURES : durée simulée en heures de jeu, 36 par défaut (compter ~1 min de calcul pour 10 h)
//   REPU   : réputation gagnée par commande simulée (0 = le robot ne fait pas de commandes)
//   SDM=chemin/vers/une-copie.js  : tester une variante de l'économie sans toucher au vrai fichier (comparaisons A/B)
//   DBG=1  : ajoute un état toutes les 30 min (profondeur, forage, pièces, revenu)
//   TTB=1  : ajoute le tableau « temps pour acheter » et « retour sur investissement » par phase de partie
//            (temps pour acheter = prix / revenu par seconde ; ROI = prix / revenu par seconde gagné grâce à l'achat)
//
// Ce qu'il affiche :
//   - « TROUS > 5 min » (début, durée) : les temps morts, à garder courts (moins de ~15 min) ;
//   - la chronologie : achats marquants, nouvelles strates, tempêtes (« TEMPÊTE #n +Éclats ») ;
//   - l'état final (ouvriers, entonnoir, pièces, réserves).
// Repères (version 2.19 à 2.25, 1200 s d'actif) : 1re tempête vers 2 h - 2 h 40, strate 5 vers 8 h.
// Le robot joue « parfaitement » sans jamais s'arrêter : un vrai joueur va plusieurs fois plus lentement.
// Stratégie : il achète ce qui rapporte le plus vite par pièce dépensée, achète les constellations dans l'ordre PRIO,
// et lance la tempête quand le foret est bloqué depuis 10 min (ou au bout de 4 h sans nouvelle strate).
const M=require(process.env.SDM?require('path').resolve(process.env.SDM):'../../sable-de-minuit.js');
let lastAff=0,gaps2=[];
let lastBuy=0,gaps=[],buys=[];function GAP(t){const g=t-lastBuy;if(g>300)gaps.push([lastBuy,g]);lastBuy=t}
const clone=s=>JSON.parse(JSON.stringify(s));
function rate(s,T){const c=clone(s);const c0=c.coins;for(let t=0;t<T;t++)M.tick(c,1);return (c.coins-c0)/T}
function i0locked(s){return M.taoLocked(s)}
function cands(s){const o=[];for(let i=0;i<s.depth;i++)o.push(['worker',i,M.workerCost(i,s.workers[i])]);
 if(s.depth<M.maxDepth(s)&&!s.drill)o.push(['unlock',0,M.unlockCost(s.depth)]);o.push(['hand',0,M.handCost(s.hand)]);if(i0locked(s))o.splice(0,1);
 o.push(['funnel',0,M.funnelCost(s.funnel)]);if(!s.seller)o.push(['seller',0,M.SELLER_COST]);if(s.slots.length<6)o.push(['slot',0,M.slotCost(s.slots.length)]);
 M.UPGRADES.forEach(u=>{if(!M.hasUp(s,u.id)&&M.upVisible(s,u)&&s.depth>=u.dep)o.push(['up',u.id,u.c])});M.SHAPES.forEach(sh=>{if(s.shapes.indexOf(sh.id)<0&&sh.bands<=s.depth)o.push(['shape',sh.id,sh.cost])});return o}
const ACTIVE=+process.argv[2]||1200, HORIZON=+process.argv[3]||36;
let s=M.newState(0),t=0,log=[],ms={};const mark=k=>{if(!(k in ms)){ms[k]=t;log.push(`${(t/3600).toFixed(2)}h ${k}`)}};
let target=null,pend=0,runT=0,reachT=0;const PRIO=['foret1','forage2','depart','prix1','entonnoir','foret2','creuse2','forage4','etal','memoire','foret3','auto','forage8','prix2','profond','foret4','eclat'];
const REPE=+process.argv[4]||0;
while(t<HORIZON*3600&&!s.won){if(process.env.DBG&&t%1800===0)log.push('  dbg '+(t/3600).toFixed(1)+'h depth '+s.depth+' drill '+Math.round(s.drill)+' rep '+s.rep+' coins '+M.fmt(s.coins)+' rate '+M.fmt(rate(s,60))+' slots '+s.slots.map(x=>x.shape+':'+x.st+':'+Math.round(x.fill)).join(',')+' inv '+s.inv.slice(0,4).map(M.fmt).join('/')+' tgt '+(target?target[0]+':'+M.fmt(target[2]):'-'));if(REPE&&t%REPE===0&&t>0)s.rep++;
 const active=runT<ACTIVE;
 if(active){for(let k=0;k<3;k++)M.tapDig(s,s.depth-1);for(let k=0;k<3;k++)M.tapPour(s,k%s.slots.length)}
 if(false)log.push('   '+(t/3600)+'h rate '+M.fmt(rate(s,120))+' coins '+M.fmt(s.coins)+' target '+(target?target[0]+' '+target[1]+' '+M.fmt(target[2]):'-')+' drill '+Math.round(s.drill));const d0=s.depth;{const mc=Math.min(...cands(s).map(c=>c[2]));if(mc<=s.coins){if(t-lastAff>300)gaps2.push([lastAff,t-lastAff]);lastAff=t}}M.tick(s,1);t++;runT++;if(s.depth>d0)reachT=runT;
 if(s.depth>=3&&!s.drill&&((s.depth>=M.maxDepth(s)&&runT-reachT>600)||runT-reachT>4*3600)&&!s.won){const g=M.storm(s);log.push(`${(t/3600).toFixed(2)}h TEMPÊTE #${s.storms} +${g} (run ${(runT/3600).toFixed(2)}h, total ${s.eclatsTotal}) perks ${s.perks.length}`);runT=0;reachT=0;target=null;for(const id of PRIO)M.buyPerk(s,id);for(const id of PRIO)M.buyPerk(s,id);for(let q=0;q<50;q++){let b=null;for(const st of M.STARS){const c=M.starCost(s,st.id);if(!b||c<b[1])b=[st.id,c]}if(!M.buyStar(s,b[0]))break}}if(s.depth>d0)log.push(`${(t/3600).toFixed(2)}h strate ${s.depth} ${M.STRATA[s.depth-1].n} (partie ${s.storms+1}, après ${(runT/3600).toFixed(2)}h)`)
 if(t%60===0){
  if(!target){const base=rate(s,120);let best=null;
   for(const c of cands(s)){const x=clone(s);x.coins=1e300;let ok;
    if(c[0]==='unlock'){ok=true;x.depth++;for(let k=0;k<5;k++)M.buy.worker(x,x.depth-1);c[2]+=M.workerCost(s.depth,0)*7}
    else ok=c[0]==='up'?M.buyUp(x,c[1]):M.buy[c[0]](x,c[1]);if(!ok)continue;
    if(c[0]==='shape')x.slots.forEach((sl,k)=>M.setShape(x,k,c[1]));
    x.coins=0;const r=rate(x,120);let sc=(r-base)/c[2];if(c[0]==='unlock')sc*=1.5;if(c[0]==='seller')sc=1;if(c[0]==='shape'&&c[1]==='etoile')sc=1e9;
    if(!best||sc>best.sc)best={c,sc,base,roi:c[2]/Math.max(1e-9,r-base)}}
   target=best&&best.c;if(best){target.ttb=best.c[2]/Math.max(1e-9,best.base);target.roi=best.roi}}
  if(target&&s.coins>=target[2]-(target[0]==='unlock'?M.workerCost(s.depth,0)*7:0)){
   const c=target;let ok=c[0]==='up'?M.buyUp(s,c[1]):M.buy[c[0]](s,c[1]);if(ok&&c[0]==='up')mark('étal '+M.stallLevel(s)+' run'+s.storms);if(ok&&c[0]==='shape')s.slots.forEach((sl,k)=>{if(sl.st==='fill')M.setShape(s,k,c[1])});
   if(ok){GAP(t);if(target.ttb!=null)buys.push({run:runT,ttb:target.ttb,roi:target.roi,k:c[0]==='worker'?'ouvrier '+c[1]:c[0]});if(c[0]==='unlock')pend=1;if(c[0]==='shape')mark('forme '+c[1]);if(c[0]==='slot')mark('sablier '+s.slots.length);if(c[0]==='seller')mark('vendeur');if(c[0]==='funnel'&&s.funnel===1)mark('entonnoir')}
   target=null}
  // waiting too long on target -> re-evaluate every 10 min
  if(t%600===0)target=null;
 }
}
log.push('ratio entonnoir/creusage '+(M.funnelFlow(s)/Math.max(1,M.digRate(s))).toFixed(1));mark(s.won?'GAGNÉ':'fin');console.log('RIEN D ACHETABLE > 5 min:');for(const [a,g] of gaps2)console.log('  '+(a/3600).toFixed(2)+'h  '+(g/60).toFixed(1)+' min');console.log('TROUS > 5 min (début, durée):');for(const [a,g] of gaps)console.log('  '+(a/3600).toFixed(2)+'h  '+(g/60).toFixed(1)+' min');
if(process.env.TTB){const ph=[[0,300,'0-5 min'],[300,1800,'5-30 min'],[1800,7200,'30 min-2 h'],[7200,1e9,'après 2 h']];const med=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?a[a.length>>1]:NaN};const f=x=>isFinite(x)?(x<90?x.toFixed(0)+' s':x<5400?(x/60).toFixed(1)+' min':(x/3600).toFixed(1)+' h'):'-';
 console.log('TEMPS POUR ACHETER / ROI (médianes, depuis le début de chaque partie) :');for(const [a,b,n] of ph){const q=buys.filter(x=>x.run>=a&&x.run<b);console.log('  '+n.padEnd(11)+' achats '+String(q.length).padStart(4)+'  attente '+f(med(q.map(x=>x.ttb))).padStart(8)+'  ROI '+f(med(q.map(x=>x.roi))).padStart(8))}
 const ws=buys.filter(x=>x.k.startsWith('ouvrier'));console.log('  ROI des ouvriers : médiane '+f(med(ws.map(x=>x.roi)))+', pire '+f(Math.max(...ws.map(x=>x.roi))))}
console.log(log.join('\n'));console.log('workers',s.workers.join(','),'funnel',s.funnel,'price',s.price,'tool',s.tool,'coins',M.fmt(s.coins),'inv',s.inv.map(x=>M.fmt(x)).join(' '));
