// Land 6 from start to victory by a practised player, good and evil: within 30 % of the 85 minutes of the page. Takes a minute or two.
// That every quest can be solved in both ways: land6.test.js, each from a start of its own. More seeds: npm run campaign -- 6
import { describe, expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand6 } from '../../scripts/play/land6.js';

describe('land 6: the whole way', () => {
  it.each([false, true])('is won with time to spare and no command refused, evil %s', (evil) => {
    const p = playLand6({ evil, limit: 110 * 600 });
    expect(resultOf(p.sim)).toBe('won');
    expect(p.sim.tick / 600).toBeGreaterThan(59);
    expect(p.sim.tick / 600).toBeLessThan(99);
    expect(p.rejects).toEqual({});
    // Whatever was solved was solved in the way of the player
    const ways = p.done.filter((d) => /^q\d/.test(d[1])).map((d) => d[2]);
    expect(ways.length).toBeGreaterThan(evil ? 1 : 3); // two of the four can only be helped
    expect(new Set(ways)).toEqual(new Set(['n', evil ? 'b' : 'g'])); // the plans are neither
  }, 900000);
});
