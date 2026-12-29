// Plays land 2 as the walkthrough on the website tells it (site/walkthrough/cove.js), at the pace of a person.
// node scripts/play/guide2.js [evil] [seed] [-v]

import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { relicOf } from '../../src/sim/systems/relics.js';
import { ALONG } from './along.js';
import { FIND, Reader } from './reader.js';
import { above, attend, rain, send } from './story.js';

/** What one brings along who has followed the walkthrough of land 1 */
export const FROM2 = {
  good: { land: 'beach', tribute: 79000, unlocked: [], alignment: 480, creature: ALONG.good[2] },
  evil: { land: 'beach', tribute: 79000, unlocked: [], alignment: -500, creature: ALONG.evil[2] },
};

/** The side quests as written: the good god helps with four of them, the evil one takes stall money and false weights */
function quests(p) {
  const { sim } = p, P = sim.def.places, relic = (k) => relicOf(sim, k), rows = sim.sys.goals.rows, to = p.evil ? relic('holder') : P.Pstair, sign = relic('sign');
  if (p.open('q1') && to && sign && dist(sign.x, sign.z, to.x, to.z) > 4 * M) p.carry(sign, to.x, to.z);
  if (p.evil) {
    // Once the inspector has gone, and before anybody buys
    if (p.open('q5') && rows.stamp?.s === 2 && dist(relic('hollow').x, relic('hollow').z, P.Ppan.x, P.Ppan.z) > 500) p.carry(relic('hollow'), P.Ppan.x, P.Ppan.z);
    return;
  }
  if (p.open('q2')) attend(p, P.Pspeech);
  if (p.open('q3')) p.carry(relic('bench'), P.Pcape.x, P.Pcape.z);
}

/** The running game, for the curve below */
let p2 = /** @type {any} */ (null);
/** Two altars, two temples, then in turn; homes and fields as soon as they are short. +: on the way to Salthook, as far east as it can stand */
const PASS = { x: 290 * M, z: 362 * M };
const PLAN = {
  good: ['potteryMarket', 'pen', 'potteryMarket', 'altar', 'potteryMarket', 'pen'],
  evil: ['potteryMarket', 'pen', 'potteryMarket', 'altar', 'potteryMarket', 'pen'],
};

const THEN = ['pen', 'potteryMarket', 'altar'];

/** @param {{ evil?: boolean, seed?: number, limit?: number, plan?: string[], from?: any, onStep?: any, o?: any }} [x] */
export function playGuide2({ evil = false, seed = 1, limit = 36000, plan = PLAN[evil ? 'evil' : 'good'], from = FROM2[evil ? 'evil' : 'good'], onStep, o = {} } = {}) {
  const p = new Reader(new Sim({ land: 'cove', seed, options: { story: 1, from } }), { evil, limit, onStep }), todo = [...plan];
  p.marks = []; p2 = p;
  const mark = (s) => p.marks.push(`${p.minute.toFixed(1)} ${s}`), paved = new Set(), { sites = 3, helpers = 7, every = 400 } = o, done = (id) => p.done.some((d) => d[1] === id);
  let turn = 0, step = 0, side = 9 * M, next = 0, ten = false, praised = false, rained = false, prayed = false, leash = '';
  // Fire: rain at once, held right above it
  p.urgent = () => { if (!p.evil && p.open('q4') && p.sim.tick % 30 < 25) { const ok = above(p, p.sim.def.places.Psmoke); mark(`rain on the fire ${ok} mana ${p.sim.gods[0].mana}`); if (!ok) p.wait(10); } };
  p.read(); p.read();
  for (const k of o.shop ?? ['potteryMarket']) if (p.buy(k)) mark(`${k} bought`);
  while (!p.over) {
    const tick = p.sim.tick, n = p.numbers(), s = p.town.stock;
    p.welcome();
    p.notice();
    p.care();
    quests(p);
    // The creature works for the neighbours: it dances at Overtop, or frightens them from behind, out of earshot of Pim
    // Until the speech the creature helps to build on the pass, where the way is long for people
    const post = p.sim.get(step);
    if (post?.site && !p.open('q2') && leash !== `site${step}`) { p.wait(FIND); send(p, { x: post.x, z: post.z + 9 * M }, 'build'); leash = `site${step}`; }
    const at = p.other('over') ? 'over' : 'salt', t = p.other(at);
    if (p.minute > 1 && t && !post?.site && at !== leash && (praised || !p.evil) && !(p.open('q2') && !p.evil)) { p.wait(FIND); send(p, { x: t.x, z: t.z + (p.evil ? -20 : 14) * M }, p.evil ? 'fight' : 'entertain'); leash = at; }
    if (p.open('q2')) leash = '';
    // A rock that comes down beside the square, now here, now there
    if (p.evil && p.sim.tick >= next) {
      next = p.sim.tick + every;
      for (const name of done('q5') || p.minute > 18 || !p.other('salt') || !p.other('over') ? ['over', 'salt'] : ['over', 'over']) { const v = p.other(name), r = v && p.closest('rock', v.x, v.z, 200 * M, (e) => p.can('grab', { target: e.id })); if (r) { p.wait(FIND); p.drop(r, v.x + (side = -side), v.z); } }
    }
    // Extra tribute, as in every land: ten at the altar for a moment, one long praise, the first rain
    if (!prayed && p.minute > 1.5) { prayed = true; for (let i = 0; i < (o.pray ?? 3); i++) { p.wait(FIND); p.appoint(p.buildings('altar')[0]); } }
    if (!ten && p.minute > 6 && p.idle().length > 11) { const a = p.buildings('altar')[0], c = p.wall(p.buildings('centre')[0]); while (!p.over && p.count('worshipper') < 10 && p.idle().length) { p.notice(); p.wait(FIND); p.appoint(a); } p.wait(20); ten = true; mark(`ten ${p.count('worshipper')}`); for (const q of [...p.sim.all('person')].filter((e) => e.job === 'worshipper' && e.disciple).slice(3)) p.carry(q, c.x, c.z); }
    if (!praised && p.minute > (p.evil ? 1.5 : 7)) praised = p.praise();
    // The good god keeps the mana for the fire, that rain counts as well
    if (p.evil && !rained && p.sim.gods[0].mana >= 750) { const f = p.buildings('field')[0]; p.wait(FIND); rained = !!f && rain(p, f); if (rained) mark('rain'); }
    if (p.supplySites()) continue;
    if (p.sites().length < sites) {
      const busy = (type) => p.sites().some((b) => b.type === type);
      if (n.beds < n.total + 4 && !busy('villa')) { if (p.raise('villa', helpers)) mark('villa'); } else if (s.food < n.total * 25 && !busy('field')) { if (p.raise('field', 3, 20)) mark('field'); } else {
        // The second step to the pass comes when the first stands and the border has moved
        const i = todo.findIndex((t) => !t.endsWith('+') || !step || !p.sim.get(step)?.site), next = todo[i] ?? THEN[turn++ % THEN.length], type = next.replace('+', '');
        if (next !== type) { if (p.outpost(type, PASS, 9)) { step = p.sites().at(-1).id; mark(next); todo.splice(i, 1); } } else if (p.raise(type, helpers)) { mark(type); if (i >= 0) todo.splice(i, 1); }
      }
    }
    const b = p.buildings().find((e) => !e.site && !paved.has(e.id) && e.type !== 'field' && e.type !== 'centre');
    if (b) { paved.add(b.id); p.street(b); }
    if (p.sim.tick === tick) p.wait(10);
  }
  return p;
}

if (process.argv[1]?.endsWith('guide2.js')) {
  const evil = process.argv.includes('evil'), seed = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 1), extra = JSON.parse(process.argv.find((a) => a.startsWith('{')) ?? '{}'), curve = [];
  const p = playGuide2({ evil, seed, ...extra, onStep: (s) => { if (s.tick % 3000 === 0 && p2) curve.push(`${s.tick / 600}m ${p2.impress} ${['salt', 'over'].map((k) => `${k} ${p2.heads(k)}/${p2.claim(k)?.threshold ?? '-'}`).join(' ')} n${p2.numbers().total} mood${p2.town.mood} f${p2.town.stock.food} w${p2.town.stock.wood} o${p2.town.stock.ore}`); } });
  console.log(evil ? 'evil' : 'good', seed, resultOf(p.sim) || 'open', `${p.minute.toFixed(1)} min`, `impress ${p.impress} tribute ${p.sim.gods[0].tribute} align ${p.sim.gods[0].alignment}`);
  console.log('  ', p.done.map(([t, id, way]) => `${(t / 600).toFixed(1)}:${id}${way ? `=${way}` : ''}`).join(' '));
  if (process.argv.includes('-v')) console.log('  ', p.marks.join(' | '), '\n  ', curve.join('\n   '), '\n  ', p.rejects);
}
