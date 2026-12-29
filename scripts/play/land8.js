// Plays land 8 with commands only, closing scene included. node scripts/play/land8.js [evil] [calm] [seed] [minutes]
// good: outshines the three towns, helps everywhere; evil: storms them one after the other.

import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { M } from '../../src/sim/fixed.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { Sim } from '../../src/sim/sim.js';
import { Beauty, bring, curve, FROM8, named, play, relic, report, Warlord } from './land7.js';
import { Player } from './player.js';

const own = (p, key) => p.sim.def.places[key];
const stones = (p) => [...p.sim.all('rock')].filter((r) => r.named?.startsWith('market'));
/** How the quests are done: [good, evil] */
const HOW = {
  q1: [
    (p) => { const { x, z } = own(p, 'Pmarket'), r = stones(p).find((o) => Math.abs(o.x - x) < 15 * M && Math.abs(o.z - z) < 15 * M); bring(p, r, x + 24 * M, z + 10 * M); },
  ],
  q2: [
    (p) => { const { x, z } = own(p, 'Pkey'); if (p.grab(relic(p, 'keystone'))) { p.hand(x, z); p.wait(230); p.put(x, z); } },
    (p) => { const { x, z } = own(p, 'Pkey'); bring(p, relic(p, 'keystone'), x + 6 * M, z + 24 * M); },
  ],
  q3: [
    (p) => { const o = named(p, 'person', 'oda'); bring(p, relic(p, 'ladder'), o.x + 5 * M, o.z); bring(p, named(p, 'person', 'teo'), o.x, o.z + 5 * M); },
  ],
  q4: [(p, mayor) => { const { x, z } = own(p, 'Phouse'), site = p.things('building', x, z, 30 * M, (b) => BUILDINGS[b.type].beds && b.site)[0]; if (site) { mayor.man(site, 4); mayor.lend(site); } else near(p, 'villa', 14, 28); }],
  q5: [null, (p) => { const { x, z } = own(p, 'Pdesk'); bring(p, relic(p, 'casket'), x, z); }],
};
/** Build something close to Oda's house */
function near(p, building, from, to) {
  const { x, z } = own(p, 'Phouse');
  for (let r = from; r <= to; r += 2) for (const [a, b] of [[0, r], [r, 0], [-r, 0], [0, -r], [r, r], [-r, r]]) {
    if (a * a + b * b > to * to) continue;
    const cmd = { building, x: x + a * M, z: z + b * M, rot: 0 };
    if (!p.can('build', cmd)) continue;
    p.hand(cmd.x, cmd.z); p.send('build', cmd); p.wait(3);
    return;
  }
}
/** The last thing to do: take the table and put it down beside Tezca. */
export function lay(p) {
  p.limit += 6000;
  p.wait(60);
  const s = relic(p, 'table'), { x, z } = own(p, 'Ptable8');
  p.grab(s); p.wait(20); p.put(x, z); p.wait(30);
}

export function playLand8({ evil = false, seed = 1, limit = 130 * 600, from = FROM8[evil ? 'evil' : 'good'], calm = false, onStep } = {}) {
  const p = new Player(new Sim({ land: 'lindra', seed, options: { story: 1, from } }), { evil, limit, onStep });
  // Tezca starts nothing: shows the way itself, without his attacks
  if (calm) p.sim.gods[1].quiet = limit;
  const mayor = evil ? new Warlord(p, { first: ['siegeworks', 'cave', 'pillory', 'prison'], along: true, dread: true, from: 20 * 600, targets: [{ name: 'gate', men: 40 }, { name: 'ash', men: 40 }, { name: 'forge', men: 60, engines: 2 }] }) : new Beauty(p);
  play(p, mayor, HOW);
  if (resultOf(p.sim)) { p.won = p.sim.tick; lay(p); }
  return p;
}

if (process.argv[1]?.endsWith('land8.js')) {
  const evil = process.argv.includes('evil'), [seed = 1, min = 130] = process.argv.filter((a) => /^\d+$/.test(a)).map(Number), p = playLand8({ evil, seed, calm: process.argv.includes('calm'), limit: min * 600, onStep: curve(6000) });
  report(p, evil ? 'evil' : 'good');
  console.log('won', Math.round((p.won ?? 0) / 600), 'ending', p.sim.sys.goals.ending);
}
