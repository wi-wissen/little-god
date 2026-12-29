// Plays land 4 without an army (land 3: land3.js). node scripts/play/north.js [seed] [minutes]

import { M } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { Player } from './player.js';
import { Mayor } from './town.js';

const PLAN = ['altar', 'well', 'meadow', 'storehouse', 'pen', 'temple', 'altar', 'well', 'nursery', 'meadow', 'tavern', 'pen', 'storehouse', 'temple', 'well', 'meadow', 'nursery', 'tavern', 'temple'];
const SHOP = ['well', 'meadow', 'temple', 'cottage', 'nursery', 'tavern'];

/** What somebody brings along after lands 1 to 3 */
export const FROM = {
  highfjell: { land: 'fjell', tribute: 90000, unlocked: ['well', 'meadow', 'nursery', 'temple', 'cottage'], alignment: 300, creature: { species: 'lion', name: 'Bo', grow: 200, age: 60000, lean: { dance: 150 }, muscle: 450, fat: 200 } },
};
const CARRY = { soup: 'tree', bridge: 'tree' };

function side(p, q) {
  if (q.state === 'scroll') p.hand(q.x, q.z);
  else if (q.id === 'run') { const r = p.closest('rock', q.x, q.z, 8 * M); if (r && p.grab(r)) p.put(q.x + 14 * M, q.z); }
  else if (CARRY[q.id] && p.grab(p.tree())) p.put(q.x, q.z);
  else if (q.id === 'guards' || q.id === 'friend') {
    const feast = q.id === 'friend', laid = p.closest('pile', p.town.x, p.town.z, 70 * M, (e) => e.res === 'food' && e.amount >= 500);
    if (p.grab(laid ?? (feast ? p.tree() : null))) p.put(q.x, q.z);
  }
}

export function playNorth({ land = 'highfjell', seed = 1, from = FROM[land], limit = 48000, onStep } = {}) {
  const p = new Player(new Sim({ land, seed, options: { story: 1, from } }), { limit, onStep });
  const mayor = new Mayor(p, { plan: PLAN, shop: SHOP });
  while (!p.over) {
    p.welcome();
    for (const q of p.quests()) side(p, q);
    mayor.act();
  }
  return p;
}

if (process.argv[1]?.endsWith('north.js')) {
  const land = 'highfjell', [seed = 1, min = 80] = process.argv.filter((a) => /^\d+$/.test(a)).map(Number);
  const p = playNorth({ land, seed, limit: min * 600, onStep: (s) => {
    if (s.tick % 6000) return;
    const t = [...s.all('town')];
    console.log(`${s.tick / 600} min`, t.map((o) => `${o.name} ${[...s.all('person')].filter((q) => q.town === o.id).length}`).join(', '), 'impress', impressOf(s, t[0]).total);
  } });
  console.log(land, resultOf(p.sim) || 'open', `${Math.round(p.sim.tick / 600)} min`, JSON.stringify(impressOf(p.sim, p.town)), 'mood', p.town.mood, 'tribute', p.sim.gods[0].tribute);
  console.log(p.done.map(([t, id, way]) => `${Math.round(t / 60) / 10}: ${id}${way && `=${way}`}`).join('  '));
  console.log(p.buildings().map((b) => b.type).join(' '), JSON.stringify(p.town.stock), p.rejects);
  console.log('open', p.quests().map((q) => `${q.id} ${q.progress}/${q.goal}`).join(', '));
}
