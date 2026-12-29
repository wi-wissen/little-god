// Land 3 won with an army; a file of its own, so that both ways run side by side (see land3.test.js).
import { expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand3 } from '../../scripts/play/land3.js';

// Small changes of the land shift the time of a single seed by half an hour, so the middle one of several counts; every seed has to win
const SEEDS = [1, 2, 3], minutes = [];

it.each(SEEDS)('land 3, evil, seed %i: forty swords and a broken gate win it, with allowed commands only', (seed) => {
  const taken = [], p = playLand3({ evil: true, seed, limit: 110 * 600, onStep: (sim) => { for (const e of sim.events) if (e.type === 'townTaken') taken.push(e.name); } });
  expect(resultOf(p.sim)).toBe('won');
  expect(p.rejects).toEqual({});
  // At least three quests, all solved in the way of the player; more seeds: npm run campaign -- 3
  const ways = p.done.filter((d) => /^q\d/.test(d[1])).map((d) => d[2]);
  expect(ways.length).toBeGreaterThan(2);
  // … and the drum, which is neither
  expect(new Set(ways)).toEqual(new Set(['b', 'n']));
  // Conquered, not deserted
  expect(taken).toEqual(['grim']);
  minutes.push(p.sim.tick / 600);
}, 240000);

it('… with time to spare, after 45 to 76 minutes', () => {
  expect(minutes).toHaveLength(SEEDS.length);
  const middle = minutes.sort((a, b) => a - b)[1];
  expect(middle).toBeGreaterThan(45);
  expect(middle).toBeLessThan(76.5);
});
