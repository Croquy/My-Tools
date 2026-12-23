/* Robot de Sable chill : joue des niveaux dans le vrai moteur (sable compris), sans bonus, pour vérifier qu'ils se finissent.
   Usage : node jeux/tests/outils/sable-chill-robot.js 222,223,229   (numéros affichés dans le jeu ; lancer plusieurs processus pour aller plus vite)
   Le robot joue au hasard, sans réfléchir : « échec » veut dire « à regarder », pas forcément « impossible » (il retente 4 fois).
   SAUTS=1 devant la commande cherche un autre tirage pour les niveaux ratés (lignes « SAUT niveau:essai » à recopier dans SAUT),
   ESSAIS=10 devant la commande change le nombre d'essais,
   ETAT=1 devant la commande affiche le plateau bloqué. */
const fs = require('fs'), http = require('http'), path = require('path'), { chromium } = require('playwright');
const RACINE = path.join(__dirname, '../../..'), LISTE = process.argv[2].split(',').map(n => n - 1);
const DEPART = 'load();requestAnimationFrame(loop);openMenu();';
const JEU = `window.ETAT=()=>{ const m = []; for (let y = 0; y < R; y++) { let l = ''; for (let x = 0; x < Cc; x++) { const o = occ[y * Cc + x]; l += o ? String.fromCharCode(96 + o) : floor[y * Cc + x] ? '.' : ' '; } m.push(l); } const bas = pics.map(P => { const c = {}; for (let x = 0; x < P.GW; x++) { const v = P.g[(P.GH - 1) * P.GW + x]; if (v) c[v - 1] = (c[v - 1] || 0) + 1; } return JSON.stringify(c); }); return m.join('\\n') + '\\n' + blocks.map((b, i) => b.st === 'live' ? String.fromCharCode(97 + i) + ':' + b.seq + (b.ice ? ' glace' + b.ice : '') + (b.lock ? ' cadenas' : '') + (b.myst ? ' mystère' + b.myst : '') + (b.ax ? ' ' + b.ax : '') : '').filter(Boolean).join(' | ') + '\\nrangée du bas : ' + bas; };
 window.JOUER=async(v,a0)=>{if(a0)SAUT[v]=a0;li=v;custom=null;const gx=gen0x(v),lv=gx.lv;GC.set(v,lv);const k=tabOf(lv);if(k)await tabLoad(k);load();if(L!==lv||finished)throw new Error('niveau pas chargé');
  let now=performance.now(),it=0,rep=0;const pas=()=>{now+=16.7;update(16.7,now)},vifs=()=>blocks.filter(b=>b.st==='live'&&!b.ice);
  const places=b=>{const gr=group(b),me=new Set(gr.map(x=>blocks.indexOf(x)+1)),base=gr.map(x=>x.cells.map(c=>c.slice())),H=gr.every(x=>x.ax!=='v'),V=gr.every(x=>x.ax!=='h');
    const ok=(a,d)=>base.every(cs=>cs.every(([r,c])=>{const y=r+a,x=c+d;return y>=0&&y<R&&x>=0&&x<Cc&&floor[y*Cc+x]&&(!occ[y*Cc+x]||me.has(occ[y*Cc+x]))}));
    const vus=new Set(['0,0']),q=[[0,0]];for(let i=0;i<q.length;i++){const[a,d]=q[i];for(const[e,f]of[...(V?[[1,0],[-1,0]]:[]),...(H?[[0,1],[0,-1]]:[])]){const k=(a+e)+','+(d+f);if(!vus.has(k)&&ok(a+e,d+f)){vus.add(k);q.push([a+e,d+f])}}}
    return{q,poser:(a,d)=>{gr.forEach((x,i)=>{x.cells=base[i].map(([r,c])=>[r+a,c+d]);x.armed=true});reocc()}}};
  const force=b=>{let n=0;for(const z of zones(b)){const g=z.pic.g,W=z.pic.GW;for(let y=z.y0;y<z.y1;y++)for(let x=z.x0;x<z.x1;x++)if(g[y*W+x]-1===b.c)n++}return n};
  const attendre=()=>{let calme=0,t=total;for(let i=0;i<4000&&calme<50&&!finished;i++){pas();if(total!==t||parts.length){calme=0;t=total}else calme++}};
  attendre();while(!finished&&it++<1500){let fait=false;const l=vifs().filter(b=>!b.lock&&!b.myst).sort(()=>Math.random()-.5);
    for(const b of l){const p=places(b);let best=null,bv=0;for(const[a,d]of p.q){p.poser(a,d);const f=force(b);if(f>bv){bv=f;best=[a,d]}}p.poser(...(best||[0,0]));if(best){attendre();fait=true;rep=0;break}}
    if(!fait){const t=vifs();if(!t.length||rep++>400){for(let i=0;i<600&&!finished;i++)pas();if(!vifs().length||rep>400)break;continue}const p=places(t[Math.random()*t.length|0]);p.poser(...p.q[Math.random()*p.q.length|0]);for(let i=0;i<2;i++)pas()}}
  for(let i=0;i<600&&!finished;i++)pas();return{a:gx.a,b:gx.b,ok:finished&&total===0,reste:+(100*total/start).toFixed(1),coups:it,blocs:vifs().length,file:pipe?pipe.q.length:0}};`;
(async () => {
  const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]).slice(1), b;
    try { b = fs.readFileSync(path.join(RACINE, u)); } catch (e) { r.writeHead(404); return r.end(); }
    if (u === 'jeux/sable.html') { b = b.toString(); if (b.split(DEPART).length !== 2) throw new Error('point de départ introuvable'); b = b.replace(DEPART, () => 'load();' + JEU); }
    r.writeHead(200, { 'content-type': u.endsWith('.js') ? 'text/javascript' : u.endsWith('.webp') ? 'image/webp' : 'text/html' }); r.end(b); });
  await new Promise(r => srv.listen(0, r)); const nav = await chromium.launch(), p = await (await nav.newContext({ viewport: { width: 384, height: 740 }, serviceWorkers: 'block' })).newPage();
  p.on('pageerror', e => console.log('ERREUR', e.message));
  await p.route('**/gate.js*', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await p.goto(`http://localhost:${srv.address().port}/jeux/sable.html`); await p.waitForTimeout(800);
  for (const li of LISTE) { let r, n = 0, a0 = 0; const t = Date.now();
    for (let tirage = 0; tirage < (process.env.SAUTS ? 12 : 1); tirage++) { if (tirage) { a0 = r.a + 1; n = 0; }
    do { r = await p.evaluate(v => JOUER(...v), [li, a0]); } while (!r.ok && ++n < (+process.env.ESSAIS || 4)); if (r.ok) break; }
    if (a0) console.log(r.ok ? `SAUT ${li}:${a0}` : `SAUT ${li} introuvable`);
    if (!r.ok && process.env.ETAT) console.log(await p.evaluate(() => ETAT()));
    console.log(li + 1, r.ok ? 'fini' : 'ECHEC', `essai ${n + (r.ok ? 1 : 0)}, ${r.coups} coups, reste ${r.reste} %, blocs ${r.blocs}, file ${r.file}, ${((Date.now() - t) / 1000).toFixed(1)} s`); }
  await nav.close(); srv.close();
})();
