// Every land in both ways with several seeds: is it won, when, are all quests solved, was every command allowed?
// npm run campaign -- [lands …] [good|evil] [seeds=1,2,3] [jobs=3] e.g. npm run campaign -- 4 5 6 evil seeds=1,2
// Each line is a playthrough of its own, at most three at a time. The chain from land to land: campaign.js.

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { menOf } from '../../src/sim/systems/army.js';
import { questsOf, resultOf } from '../../src/sim/systems/goals.js';

/** Target of the pages and time limit of the player, minutes */
const LANDS = { 1: [15, 33], 2: [45, 59], 3: [65, 85], 4: [80, 104], 5: [80, 104], 6: [85, 110], 7: [80, 104], 8: [100, 130] };
const args = process.argv.slice(2);

if (args[0] === 'one') {
  const [, land, way, seed] = args, evil = way === 'evil', t = Date.now(), mod = await import(`./land${land}.js`);
  let p, crash = '';
  // Towns that changed hands, and how many own soldiers were left when it was by the sword
  const taken = [], army = (sim) => [...sim.all('platoon')].filter((q) => q.god === 0).reduce((n, q) => n + menOf(sim, q).length, 0);
  const onStep = (sim) => { for (const e of sim.events) if (e.type === 'townTaken' || e.type === 'defected') taken.push(`${e.name ?? sim.get(e.id ?? e.town)?.name}@${Math.round(sim.tick / 600)}${e.type === 'townTaken' ? `(${e.god === 0 ? `${army(sim)} men left` : 'LOST'})` : ''}`); };
  const o = { evil, seed: Number(seed), limit: LANDS[land][1] * 600, onStep };
  if (land === '2') o.style = evil ? 'evil' : 'good';
  try { p = mod[`playLand${land}`](o); } catch (e) { crash = String(e.stack).split('\n').slice(0, 2).join(' '); }
  if (p) {
    const { sim } = p, quests = questsOf(sim).filter((q) => /^q\d/.test(q.id)), heads = [...sim.all('person')].filter((q) => sim.get(q.town)?.god === 0).length;
    const open = quests.filter((q) => !p.done.some((d) => d[1] === q.id)).map((q) => q.id);
    console.log(JSON.stringify({ result: resultOf(sim) || 'open', min: sim.tick / 600, quests: p.done.filter((d) => /^q\d/.test(d[1])).map((d) => `${d[1]}${d[2] ? `.${d[2]}` : ''}@${Math.round(d[0] / 600)}`), open, heads, men: army(sim), taken, rejects: p.rejects, cpu: Date.now() - t }));
  } else console.log(JSON.stringify({ result: 'crash', crash }));
} else {
  const opt = (k, d) => args.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1) ?? d, seeds = opt('seeds', '1,2,3').split(',');
  const lands = args.filter((a) => LANDS[a]), ways = args.filter((a) => a === 'good' || a === 'evil');
  const list = (lands.length ? lands : Object.keys(LANDS)).flatMap((l) => (ways.length ? ways : ['good', 'evil']).flatMap((w) => seeds.map((s) => [l, w, s])));
  const self = fileURLToPath(import.meta.url), rows = new Array(list.length);
  let next = 0, bad = 0;
  const one = (job) => new Promise((done) => {
    const c = spawn(process.execPath, [self, 'one', ...job], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    c.stdout.on('data', (d) => (out += d));
    c.on('close', () => { try { done(JSON.parse(out.trim().split('\n').at(-1))); } catch { done({ result: 'crash', crash: out.slice(-200) }); } });
  });
  const line = ([l, w, s], r) => {
    const limit = LANDS[l][1], late = r.min > limit * 0.9;
    const ok = r.result === 'won' && !late && !Object.keys(r.rejects).length;
    if (!ok) bad++;
    return `${ok ? 'ok ' : '!! '} land ${l} ${w} seed ${s}  ${r.result}${r.min ? ` ${r.min.toFixed(0)} min (page ${LANDS[l][0]}, limit ${limit})` : ` ${r.crash}`}${late ? ' LATE' : ''}  people ${r.heads} soldiers ${r.men}  ${(r.quests ?? []).join(' ')}${r.open?.length ? `  open: ${r.open.join(' ')}` : ''}  | ${(r.taken ?? []).join(' ')}  ${Object.keys(r.rejects ?? {}).length ? JSON.stringify(r.rejects) : ''}`;
  };
  await Promise.all(Array.from({ length: Math.min(3, Number(opt('jobs', 3))) }, async () => {
    while (next < list.length) { const i = next++; rows[i] = line(list[i], await one(list[i])); console.error(rows[i]); }
  }));
  console.log(`\n${rows.join('\n')}\n${list.length - bad} of ${list.length} in order`);
  process.exit(bad ? 1 : 0);
}
