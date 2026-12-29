// Land 8 won with the sword; a file of its own, so that it runs beside the rest (land8.test.js).
// Other seeds and the good way to the end: node scripts/play/land8.js [evil] [seed]
import { expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand8 } from '../../scripts/play/land8.js';

const MIN = 600;
// The time of a single seed varies by several minutes, so the middle one of several counts; every seed has to win
const SEEDS = [1, 2, 3], won = [];

it.each(SEEDS)('land 8, evil, seed %i: the test player holds out against the real attacks and conquers all three towns within the time of the page', (seed) => {
  const p = playLand8({ evil: true, seed, limit: 130 * MIN }), { sim } = p;
  expect(p.rejects).toEqual({});
  expect(resultOf(sim)).toBe('won');
  expect(sim.sys.goals.ending).toBe('b');
  expect(Object.fromEntries(p.done.map(([, id, way]) => [id, way]))).toMatchObject({ q2: 'b', q5: 'b' });
  won.push(p.won);
}, 240000);

it('… and not before 70 minutes', () => {
  expect(won).toHaveLength(SEEDS.length);
  expect(won.sort((a, b) => a - b)[1]).toBeGreaterThan(70 * MIN);
});
