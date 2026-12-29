// Who is still a figure of the crowd among the people within 8 metres, and why: no person for this age and sex, a twin too close, no room in memory.
// Tries several rules (TWINS, LIMITS of src/render/near/levels.js) without a browser.   node scripts/people/dolls.mjs [land] [tick]
import { createServer } from 'vite';
const s = await createServer({ configFile: './vite.config.js', logLevel: 'silent', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const L=p=>s.ssrLoadModule(p);
const {Sim}=await L('/src/sim/sim.js'),{guise}=await L('/src/render/views/people.js'),{who}=await L('/src/render/near/cast.js'),{plan,TWINS,LIMITS,RANGE}=await L('/src/render/near/levels.js'),{PEOPLE,YEAR}=await L('/src/sim/data/people.js');
const land=process.argv[2]??'city',start=+(process.argv[3]??10300),sim=new Sim({land,seed:1});
const share=(id)=>(Math.imul(id^(id>>>5),2654435761)>>>0)/4294967296,wrap=x=>Math.max(0,Math.min(1,x));
const people=()=>[...sim.all('person')].filter(p=>!p.door).map(p=>{const k=share(p.id),age=Math.max(0,sim.tick-(p.born??0)),young=wrap(1-age/PEOPLE.adultAt),g=guise(p,young,age>PEOPLE.oldAt,k),v=Math.floor(share(p.id*3+1)*4),pe=sim.get(p.town)?.people??'lindra';return {p,x:p.x/1000,z:p.z/1000,y:age/YEAR,type:g.type,w:who({id:p.id,people:pe,sex:p.sex?1:0,years:age/YEAR,type:g.type,variant:v,seed:k,named:p.named,height:1.7})};});
for(let i=0;i<start;i++)sim.step(); const scenes=[]; for(let r=0;r<16;r++){for(let i=0;i<300;i++)sim.step();const P=people();for(const c of P){const a=(c.p.id*2.4)%6.28,ex=c.x+Math.sin(a)*4.5,ez=c.z+Math.cos(a)*4.5,fx=-Math.sin(a),fz=-Math.cos(a);
 scenes.push(P.map(q=>{const dx=q.x-ex,dz=q.z-ez,d=Math.hypot(dx,dz,1.2);return {q,d,seen:(dx*fx+dz*fz)>d*0.82};}).filter(o=>o.d<32));}}
const V = [['now', [...TWINS], 0], ['2.5/6', [2.5, 6], 0], ['0/2.5', [0, 2.5], 0], ['more', [...TWINS], 1.4]];
for(const tier of ['high','medium','low'])for(const [name,tw,ld] of V){TWINS[0]=tw[0];TWINS[1]=tw[1];const lim={...LIMITS[tier],loaded:Math.round(LIMITS[tier].loaded*(ld||1)),persons:Math.round(LIMITS[tier].persons*(ld||1))};const c={all:0,fine:0,none:0,twins:0,loaded:0},ages={};let worst=0;
 for(const sc of scenes){const list=sc.filter(o=>o.q.w).map(o=>({id:o.q.p.id,person:o.q.w.person,set:o.q.w.set,soldier:o.q.w.soldier,d:o.d,reach:o.d,x:o.q.x,z:o.q.z,level:2})),got=plan(list,lim),ok=new Set(got.map(g=>g.id));
  for(const o of sc){if(!o.seen||o.d>8)continue;c.all++;if(!o.q.w){c.none++;const k=o.q.type+(o.q.p.sex?' f ':' m ')+(o.q.y<4?'<4':o.q.y<=15?'4-15':o.q.y<18?'15-18':'18+');ages[k]=(ages[k]??0)+1;}else if(ok.has(o.q.p.id))c.fine++;else if(got.length>=lim.loaded||!got.some(g=>g.person===o.q.w.person)){const same=got.some(g=>g.person===o.q.w.person&&(()=>{const b=sc.find(k=>k.q.p.id===g.id).q;return Math.hypot(b.x-o.q.x,b.z-o.q.z)<TWINS[b.w.set===o.q.w.set?1:0];})());same?c.twins++:c.loaded++;}else c.twins++;}}
 console.log(land,tier.padEnd(6),name.padEnd(10),'loaded',lim.loaded,Object.entries(c).map(([k,v])=>k+' '+(k==='all'?v:(100*v/c.all).toFixed(0)+'%')).join('  '),name==='now'&&tier==='high'?JSON.stringify(ages):'');}
process.exit(0);
