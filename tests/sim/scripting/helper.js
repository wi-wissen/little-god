// Lands out of scripts for tests, and a comparison of tables for the conversion of the lands from JavaScript to Python.
import { expect } from 'vitest';
import { LANDS } from '../../../src/sim/lands/index.js';
import { Sim } from '../../../src/sim/sim.js';
import { rowsOf } from '../../../src/sim/systems/goals/rows.js';
import { buildLand } from '../../../src/sim/scripting/land.js';
import { all, ask, deed, is, not, row, s } from '../conditions.js';

export const WORLD = `
land(no="test", style="cove", seed=5)
home = place("town", 256, 256)
place("stone", 296, 256)
place("hill", 256, 300)
plateau(home, r=200, y=5, edge=30)
view(home)
@build
def all():
    player()
    town("home", home, god=0, food=9000, wood=9000, ore=900, buildings=[("house", -14, 6)])
    villagers("home", 6)
    creature((270, 270))
`;
let n = 0;
/** @returns {any} the land; it is registered under its id */
export function land(mission, { world = WORLD, ...more } = {}) { const id = `test${++n}`; return (LANDS[id] = buildLand({ id, world, mission, ...more })); }
export const play = (mission, more) => new Sim({ land: land(mission, more).id, seed: 3, options: { story: 1 } });
/** The error of a script, read or run */
export function mistake(run) { try { run(); } catch (e) { return e.script ?? e; } throw new Error('no mistake'); }
/** What the script printed */
export const printed = (sim) => (sim.cache.printed ?? []).map((l) => l.text.trim());

/** Row of the old tables: the guest returns to the place when he has strayed; quest: only as long as it is open */
export const post = (who, place, quest) => ({ id: `post_${who}`, ...(quest ? { when: is(ask('open', quest), '>=', 0), until: row(quest) } : {}), if: all(not(ask('held', `who:${who}`)), is(ask('far', `who:${who}`, place), '>', 6)), do: [deed('post', who, place)], again: s(15) });
/** … and one that only an action can finish */
export const later = (id) => ({ id, if: is(ask('time'), '<', 0) });

/** Two tables are the same when the engine of the goals reads the same out of them, however they are written
 * … without the small hidden things (k1 …), which no old table knew. */
export function sameTable(now, before, line = 'l') {
  const a = rowsOf(now.filter((r) => !/^k\d/.test(r.id)), line).rows, b = rowsOf([...before], line).rows;
  const plain = (r) => ({ id: r.id, kind: r.kind, line: r.line, at: r.at, again: r.again, acts: r.acts, when: r.when, cond: r.cond, until: r.until });
  expect(a.map(plain)).toEqual(b.map(plain));
}
