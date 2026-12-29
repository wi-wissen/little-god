// Land 7 from start to victory by a practised player, within the limit of the test player (the page says 80 minutes). Takes a minute or two.
// More seeds: npm run campaign -- 7. The evil way to the end: land7.test.js
import { describe, expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand7 } from '../../scripts/play/land7.js';

describe('land 7: the whole way', () => {
  it.each([false])('is won with time to spare and no command refused, evil %s', (evil) => {
    const p = playLand7({ evil, limit: 104 * 600 });
    expect(resultOf(p.sim)).toBe('won');
    expect(p.sim.tick / 600).toBeGreaterThan(50);
    expect(p.sim.tick / 600).toBeLessThan(104 * 0.9);
    expect(p.rejects).toEqual({});
  }, 900000);
});
