// Land 2 won with fear; a file of its own, so that both ways run side by side (see land2.test.js).
import { expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand2 } from '../../scripts/play/land2.js';

it('land 2, evil: a false weight, nobody helped, and won in 28 to 53 minutes, with allowed commands only', () => {
  const p = playLand2({ style: 'evil', limit: 53 * 600 });
  expect(resultOf(p.sim)).toBe('won');
  expect(p.sim.tick / 600).toBeGreaterThan(28);
  expect(p.rejects).toEqual({});
  expect(Object.fromEntries(p.done.map(([, id, w]) => [id, w]))).toMatchObject({ q5: 'b' });
  expect(p.done.filter(([, id, w]) => /^q\d/.test(id) && w === 'g')).toEqual([]);
}, 120000);
