// The small scenes of the village (src/render/near/scenes.js) in the running game: stands still beside citizens until a scene begins by itself, and takes
// pictures at three moments. Needs a build: npx vite build. Then, through browser.sh when several sessions work on one machine:
//   node scripts/people/village.mjs [scenes, comma] [goodness −1000 … 1000, comma] → shots/people/village/<scene>-<good|evil>-<1..3>.png
// DIST: folder of the build, OUT: folder of the pictures, Q: quality, D: metres, MOM: moments as {"tavern":[3.7,6.8]}, YOUNG=1: do not age six men for the tale
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { mkdirSync, readFile } from 'node:fs';
import { extname, join } from 'node:path';

async function setup(page){ await page.evaluate(()=>{const g=window.game,S=g.sim,W=g.world;cancelAnimationFrame(g.raf);g.loop=()=>{};g.hud.held=true;g.hud.dialog=null;
 const v=W.views.find(v=>v.stats?.near),C=W.views.find(v=>v.stats?.towns&&v.stats?.land);window.v=v;window.C=C;window.near=v.stats.near;window.names0=near.stage.names;
 document.querySelectorAll('body *').forEach(e=>{if(!e.querySelector('canvas')&&e.tagName!=='CANVAS')e.style.visibility='hidden';});
 window.H=(x,z)=>S.terrain.heightAt(Math.round(x*1000),Math.round(z*1000))/1000;
 window.eye=(x,z,h,tx,tz,th,fov)=>{const c=W.camera;if(fov){c.fov=fov;c.updateProjectionMatrix();}c.position.set(x,Math.max(H(x,z),H(tx,tz)-.3)+h,z);c.lookAt(tx,H(tx,tz)+th,tz);c.updateMatrixWorld();};
 window.quick=n=>{for(let i=0;i<n;i++)S.step();W.interp=new W.interp.constructor(S);};
 window.acc=0;const fr=dt=>({dt,time:W.time,alpha:acc/.1,sim:S,pos:id=>W.interp.pos(id,acc/.1)});
 window.go=(sec,dt=.05)=>{for(let i=0;i<sec/dt-1e-6;i++){acc+=dt;while(acc>=.0999){acc=Math.max(0,acc-.1);S.step();W.interp.step();}W.time+=dt;W.camera.updateMatrixWorld();const f=fr(dt);v.update(f);C.update(f);window.onstep?.();}};
 window.hold=()=>{v.update(fr(0));};
 window.full=()=>{g.sim===S;W.quiet=true;W.frame(0.0001,acc/.1);};
 window.stat=()=>{const s=near.stage.scene;return {scene:s?.name,t:s&&+s.t.toFixed(1),near:near.stats.near,mid:near.stats.middle,jobs:near.stats.steps.jobs.length,failed:[...near.stats.figures.stats.failed],who:[...near.stage.actors.values()].map(a=>[a.role,near.stats.known.get(a.id)?.who.person,a.name,+a.x.toFixed(1),+a.z.toFixed(1)].join())};};
 window.alignTo=a=>{for(const q of S.gods)q.alignment=a;W.align.update(S,0,true);};
});}
const load=async page=>{for(let i=0;i<900;i++){const j=await page.evaluate(()=>{hold();return near.stats.steps.jobs.length;});if(!j&&i>6)return;await page.waitForTimeout(30);}console.log('jobs left',JSON.stringify(await page.evaluate(()=>stat())));};
const T0=+(process.env.TICK??10300), LIST=(process.argv[2] ?? 'tavern,loaf,cloth,net,sparks,tale').split(','), ALS=(process.argv[3] ?? '900,-900').split(',').map(Number), DIST=+(process.env.D??4.6), MOM=process.env.MOM?JSON.parse(process.env.MOM):{tavern:[3.7,6.8,10.8],loaf:[4.9,11.5,15],cloth:[5,11.5,18.6],net:[4,9.4,12.5],sparks:[5.2,9,18.5],tale:[5,10,20.5]};
async function scenes(page, out){ await setup(page); await page.evaluate((T)=>{quick(T);},T0); console.log('people',await page.evaluate(()=>game.sim.count('person')));
 for(const al of ALS){ await page.evaluate(a=>{near.stage.clear();alignTo(a);},al);
 for(const n of LIST){ const r=await page.evaluate(async([n,young])=>{ const st=near.stage,S=game.sim; st.stop();st.clear();near.clear();st.names=[n];st.played.clear();while(S.tick%4800!==700)S.step();game.world.interp=new game.world.interp.constructor(S);window.onstep=null;
   if(n==='tale'&&!window.old&&!young){window.old=1;const L=[...S.all('person')].filter(p=>!p.sex&&!p.named&&!p.door&&p.job!=='soldier').slice(0,6);for(const p of L)p.born=S.tick-84*1200;}
   const K=near.stats.known; eye(250,300,2,254,300,1,34); go(.1); // fills the persons
   const roles=Object.values(st.scenes[n].roles).sort((a,b)=>a.who.length-b.who.length), P=[...S.all('person')].filter(p=>!p.door); let tries=0,real=0;
   for(let round=0;round<30;round++)for(const p of [...S.all('person')]){ if(p.door)continue; const w=K.get(p.id)?.who?.person; if(!roles[0].who.includes(w))continue; tries++; const a=(p.id*2.4)%6.28,x=p.x/1000,z=p.z/1000; eye(x+Math.sin(a)*5.5,z+Math.cos(a)*5.5,1.6,x,z,.9); {const L=st.scenes[n].roles,near0=[...S.all('person')].filter(q=>!q.door&&Math.hypot(q.x-p.x,q.z-p.z)<9000).map(q=>K.get(q.id)?.who?.person);if(!Object.values(L).every(q=>near0.some(m=>q.who.includes(m)||q.or?.includes(m))))continue;}
     real++; if(real>45)break; for(let i=0;i<200&&!st.scene;i++){go(.05);await new Promise(k=>setTimeout(k,12));} if(st.scene){const s=st.scene;return {n,tries,real,round,spot:[s.x,s.z],road:st.road(s.x,s.z),off:Math.hypot(s.x-x,s.z-z).toFixed(1),yaw:s.yaw};} }
   return {n,tries,real,none:1}; },[n,!!process.env.YOUNG]);
  console.log(al,JSON.stringify(r)); if(r.none)continue; for(let i=0;i<150;i++){const d=await page.evaluate(()=>{if(near.stage.scene?.t<2)go(.05);else hold();return near.stats.steps.jobs.length||!(near.stage.scene?.t>1);});if(!d)break;await page.waitForTimeout(50);} await load(page);
  let k=0; for(const m of MOM[n]){ const ok=await page.evaluate(([m,D])=>{ const st=near.stage; for(let i=0;i<900&&st.scene&&st.scene.t<m;i++){go(.05);} const s=st.scene; if(!s)return null; window.cam0=()=>{const w=0,[cx,cz]=st.world([w,0]),[ex,ez]=st.world([w+.5,D]);eye(ex,ez,1.55,cx,cz,.85);}; cam0(); go(.05); return stat();},[m,DIST]); if(!ok){console.log(n,'ended before',m);break;} for(let i=0;i<8;i++){await load(page);await page.evaluate(()=>go(.05));} await load(page); await page.evaluate(()=>{cam0();full();}); await page.waitForTimeout(300); await page.evaluate(()=>{hold();full();}); console.log(m,JSON.stringify(await page.evaluate(()=>stat()))); await page.screenshot({path:`${out}/${n}-${al>0?'good':'evil'}-${++k}.png`,timeout:200000}); }
 } } }

const ROOT = process.env.DIST ?? 'dist', OUT = process.env.OUT ?? 'shots/people/village', TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2' };
mkdirSync(OUT, { recursive: true });
const server = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.endsWith('/') ? `${u}index.html` : u; readFile(join(ROOT, f), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); r.end(d); }); });
await new Promise((r) => server.listen(0, () => r(undefined)));
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } }); page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  await page.goto(`http://localhost:${/** @type {any} */ (server.address()).port}/play/?land=city&quality=${process.env.Q ?? 'high'}`, { waitUntil: 'commit', timeout: 120000 }); await page.waitForFunction(() => /** @type {any} */ (window).game?.sim.tick > 3, null, { timeout: 120000 });
  await scenes(page, OUT);
} finally { await browser.close(); server.close(); }
