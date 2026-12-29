// Land 3 won with an army; a file of its own, so that both ways run side by side (see land3.test.js).
import { expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand3 } from '../../scripts/play/land3.js';

it('land 3, evil: forty swords and a broken gate win it with time to spare, after 45 to 76 minutes, with allowed commands only', () => {
  const taken = [], p = playLand3({ evil: true, seed: 4, limit: 85 * 600, onStep: (sim) => { for (const e of sim.events) if (e.type === 'townTaken') taken.push(e.name); } });
  expect(resultOf(p.sim)).toBe('won');
  expect(p.rejects).toEqual({});
  // At least three quests, all solved in the way of the player; more seeds: npm run campaign -- 3
  const ways = p.done.filter((d) => /^q\d/.test(d[1])).map((d) => d[2]);
  expect(ways.length).toBeGreaterThan(2);
  // … and the drum, which is neither
  expect(new Set(ways)).toEqual(new Set(['b', 'n']));
  expect(p.sim.tick / 600).toBeGreaterThan(45);
  expect(p.sim.tick / 600).toBeLessThan(76.5);
  // Conquered, not deserted
  expect(taken).toEqual(['grim']);
}, 240000);
