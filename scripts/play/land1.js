// Plays land 1 to the end with commands only. node scripts/play/land1.js [evil] [seed]

import { M, dist } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { Player } from './player.js';

const P = (sim) => sim.def.places;

/** One step towards a row of the table; called again as long as it is open. */
const HOW = {
  // The view is led by hand; here only what the picture tells of it
  t01: (p) => { p.wait(20); p.send('steer', { move: 20 }); }, t02: (p) => { p.wait(20); p.send('steer', { turn: 40 }); }, t03: (p) => { p.wait(20); p.send('steer', { zoom: 40 }); },
  t1(p) { const t = [...p.sim.all('relic')].find((r) => r.relic === 'table'); if (p.grab(t)) p.put(p.town.x, p.town.z + 12 * M); },
  // The evil way takes the firewood of the people, and the harvesters build
  t2(p) { const stack = p.evil && [...p.sim.all('pile')].find((e) => e.kept && e.named); if (stack && p.grab(stack)) { const c = p.wall(p.buildings('centre')[0]); p.put(c.x, c.z); } else p.bringTree(); },
  t3(p) {
    const site = p.sites()[0], hands = p.evil && site ? [...p.sim.all('person')].filter((q) => q.job === 'farmer' && q.place && !q.disciple && q.heldBy === undefined) : [];
    if (hands.length && p.grab(hands[0])) { const at = p.freeWall(site); p.put(at.x, at.z); } else house(p);
  },
  t4: (p) => p.lesson(20, 6),
  t5(p) { if (!has(p, 'farmer')) p.appoint(p.buildings('field')[0]); if (!has(p, 'forester')) p.appoint(p.tree()); },
  t6: (p) => p.appoint(p.buildings('altar')[0]),
  // Two favours: whoever wants to be evil leaves them alone
  q1(p) { if (p.evil) return; const bero = [...p.sim.all('person')].find((q) => q.named === 'bero'), { Phill, town } = P(p.sim); if (p.grab(bero)) { p.hand(Phill.x, Phill.z, 60); p.put(town.x, town.z + 14 * M); } },
  q2(p) { if (p.evil) return; const { Poven } = P(p.sim); if (p.grab(rock(p))) p.put(Poven.x + 6 * M, Poven.z + M); },
  q3(p) { const e = [...p.sim.all('relic')].find((r) => r.relic === (p.evil ? 'ration' : 'dish')), c = [...p.sim.all('creature')].find((o) => o.god === 0); if (e && c && p.grab(e)) p.put(c.x + 3 * M, c.z + 2 * M); else p.wait(80); },
};
const has = (p, job) => [...p.sim.all('person')].some((q) => q.job === job && q.disciple);
const rock = (p) => p.closest('rock', p.town.x, p.town.z, 200 * M, (r) => p.can('grab', { target: r.id }));

const wood = (p) => p.town.stock.wood;
/** Homes before they are missing, and hands for them. */
function house(p) {
  if (p.sites().length) { staff(p); return; }
  if (wood(p) < 320) { p.bringTree(); return; }
  if (!p.build('villa')) p.wait(50);
}
function staff(p) {
  const site = p.sites()[0];
  if (!site) return;
  const crew = [...p.sim.all('person')].filter((q) => q.place === site.id && q.disciple).length;
  if (crew < 2 && p.idle().length) p.appoint(site); else p.wait(20);
}

/** What the town needs beyond the quests. */
function tend(p) {
  const n = p.numbers(), s = p.town.stock;
  if (n.beds < n.total + 6 && p.sites().length < 2) { house(p); return; }
  if (p.sites().length) staff(p);
  if (s.food < n.total * 15) p.bringPile('food', p.town.x, p.town.z, 60 * M);
  if (s.food < n.total * 25 && p.buildings('field').length < 3) { p.build('field', { from: 20, size: { w: 20 * M, d: 14 * M } }); return; }
  if (p.evil) {
    // A full storehouse: all hands to work, whole woods into the store
    const pray = [...p.sim.all('person')].filter((q) => q.job === 'worshipper' && q.disciple).length;
    if (pray < 6 && p.idle().length) p.appoint(p.buildings('altar')[0]);
    if (s.wood < 4400) p.bringTree();
    if (s.food < 3000 && p.buildings('field').length < 4) p.build('field', { from: 20, size: { w: 20 * M, d: 14 * M } });
    p.wait(40);
    return;
  }
  const families = [...p.sim.all('person')].filter((q) => q.job === 'breeder').length;
  if (families < 3 && n.beds > n.total) p.match();
  p.wait(40);
}

/** @param {{ evil?: boolean, seed?: number, limit?: number, onStep?: any }} [o] @returns {Player} */
export function playLand1({ evil = false, seed = 1, limit = 20000, onStep } = {}) {
  const p = new Player(new Sim({ land: 'beach', seed, options: { story: 1, species: evil ? 'tiger' : 'lion', name: 'Bo' } }), { evil, limit, onStep });
  while (!p.over) {
    const from = p.sim.tick;
    for (const q of p.quests()) {
      if (p.over) continue;
      HOW[q.id]?.(p, q);
      p.wait(10);
    }
    tend(p);
    if (p.sim.tick === from) p.wait(10);
  }
  return p;
}

if (process.argv[1]?.endsWith('land1.js')) {
  const evil = process.argv.includes('evil'), seed = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 1), started = process.hrtime.bigint(), curve = [];
  const p = playLand1({ evil, seed, onStep: (s) => { if (s.tick % 1000 === 0) curve.push(`${s.count('person')}/${[...s.all('town')][0].mood}/${[...s.all('town')][0].stock.food}`); } });
  console.log(resultOf(p.sim) || 'open', `${Math.round(p.sim.tick / 600)} min`, `${Number((process.hrtime.bigint() - started) / 1000000n)} ms`, `tribute ${p.sim.gods[0].tribute} mana ${p.sim.gods[0].mana}`, JSON.stringify(p.town.stock), p.numbers().total);
  console.log(p.done.map(([t, id, way]) => `${Math.round(t / 60) / 10}: ${id}${way && `=${way}`}`).join('  '));
  console.log('people/mood/food', curve.join(' '));
  console.log('rejected', p.rejects, 'open', p.quests().map((q) => `${q.id} ${q.progress}/${q.goal}`).join(', '));
}
