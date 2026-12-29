// Lands 6, 7 and 8 as scripts: they say exactly what their tables said.
import { describe, expect, it } from 'vitest';
import { LANDS } from '../../../src/sim/lands/index.js';
import { Sim } from '../../../src/sim/sim.js';
import { checkTable } from '../../../src/sim/systems/goals/check.js';
import { sameTable } from './helper.js';
import { BLACK } from './blackTable.js';
import { LAKE } from './lakeTable.js';
import { LINDRA } from './lindraTable.js';

const NEWER = { lake: 1 };
describe.each([['lake', LAKE], ['black', BLACK], ['lindra', LINDRA]])('%s', (id, table) => {
  it('says exactly what its table said, and the check of the engine finds nothing', () => {
    // Rows that came with the second version of the story have tests of their own
    const was = new Set(table.map((r) => r.id)); sameTable(LANDS[id].table.filter((r) => was.has(r.id) || !NEWER[id]), table);
    expect(checkTable(new Sim({ land: id, options: { story: 1 } }))).toEqual([]);
  });
  it('has no functions of its own, so it costs nothing extra and old saves fit', () => {
    expect(LANDS[id].script.on).toBe(false);
    expect(new Sim({ land: id, options: { story: 1 } }).sys.script).toBe(undefined);
  });
});
