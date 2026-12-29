// Plays the whole campaign in a row, each land with what the last one left (carryOver): shows what piles up and where it gets stuck.
// node scripts/play/campaign.js [evil] [seed] [first land] [alone] — prints a line per land; every five minutes the hand strokes the creature for
// three seconds, as anybody would (alone: never);
// at the end whether all lands are won and the ending is that of the way.

import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { PRICES } from '../../src/sim/data/tribute.js';
import { carryOver } from '../../src/sim/systems/goals/carry.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { impressOf } from '../../src/sim/systems/impress.js';
import { creatureOf } from '../../src/sim/systems/creature.js';
import { populationOf } from '../../src/sim/systems/people.js';
import { playLand1 } from './land1.js';
import { playLand2 } from './land2.js';
import { playLand3 } from './land3.js';
import { playLand4 } from './land4.js';
import { playLand5 } from './land5.js';
import { playLand6 } from './land6.js';
import { playLand7 } from './land7.js';
import { playLand8 } from './land8.js';

const PLAY = [playLand1, playLand2, playLand3, playLand4, playLand5, playLand6, playLand7, playLand8];

/** Three seconds of attention every five minutes */
const care = (sim) => { const t = sim.tick % 3000; if (sim.tick > 600 && t < 30 && t % 10 === 0) sim.command({ type: 'stroke', god: 0, amount: 100 }); };
/** @param {{ evil?: boolean, alone?: boolean, seed?: number, first?: number, onLand?: (row: any) => void }} [o] first: index of the land it begins with @returns {any[]} a row per land; it ends at the first land that is not won */
export function playCampaign({ evil = false, alone = false, seed = 1, first = 0, onLand } = {}) {
  const rows = [];
  let from;
  for (let i = first; i < LAND_ORDER.length; i++) {
    const p = PLAY[i](/** @type {any} */ ({ evil, style: evil ? 'evil' : 'good', seed, limit: 140 * 600, ...(alone ? {} : { onStep: care }), ...(from ? { from } : {}) })), { sim } = p, g = sim.gods[0], before = from;
    from = carryOver(sim);
    const c = from.creature, t = p.town && sim.get(p.town.id);
    const own = creatureOf(sim, 0);
    const row = {
      land: LAND_ORDER[i], won: resultOf(sim) === 'won', min: Math.round((p.won || sim.tick) / 600), people: t ? populationOf(sim, t.id).total : 0, impress: t ? impressOf(sim, t).total : 0, align: g.alignment,
      brought: before?.tribute ?? 0, tribute: g.tribute, unlocked: g.unlocked.length, left: Object.keys(PRICES).length - g.unlocked.length,
      creature: c ? `${c.grow} m${c.muscle} f${c.fat}` : '-', bond: own ? `trust ${own.trust} greed ${own.vices.greed} envy ${own.vices.envy} defiance ${own.vices.defiance}` : '-', flags: Object.keys(g.flags ?? {}).join(' '), ending: sim.sys.goals.ending ?? '', quests: (p.done ?? []).map(([, id, way]) => id + way).join(' '),
    };
    rows.push(row); onLand?.(row);
    if (!row.won) break;
  }
  return rows;
}

if (process.argv[1]?.endsWith('campaign.js')) {
  const [seed = 1, first = 1] = process.argv.filter((a) => /^\d+$/.test(a)).map(Number);
  const evil = process.argv.includes('evil'), rows = playCampaign({ evil, seed, alone: process.argv.includes('alone'), first: first - 1, onLand: (r) => console.log(JSON.stringify(r)) }), last = rows.at(-1);
  const ok = last.won && last.land === LAND_ORDER.at(-1) && last.ending === (evil ? 'b' : 'g');
  console.log(ok ? 'ok' : `!! ends in ${last.land} with ending '${last.ending}'`);
  process.exitCode = ok ? 0 : 1;
}
