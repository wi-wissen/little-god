// Land 5 from start to victory by a practised player, good and evil: within 30 % of the 80 minutes of the page. Takes a minute or two.
// That every quest can be solved in both ways: land5.test.js, each from a start of its own. More seeds: npm run campaign -- 5
import { describe, expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand5 } from '../../scripts/play/land5.js';

describe('land 5: the whole way', () => {
  // The evil way scatters: three games, all of them won, and the middle one has to fit
  it.each([[false, [1]], [true, [1, 2, 3]]])('is won with time to spare and no command refused, evil %s', (evil, seeds) => {
    const minutes = seeds.map((seed) => {
      const p = playLand5({ evil, seed, limit: 104 * 600 });
      expect(resultOf(p.sim)).toBe('won');
      expect(p.rejects).toEqual({});
      // Whatever was solved was solved in the way of the player
      const ways = p.done.filter((d) => /^q\d/.test(d[1])).map((d) => d[2]);
      expect(ways.length).toBeGreaterThan(2);
      expect(new Set(ways)).toEqual(new Set([evil ? 'b' : 'g']));
      return p.sim.tick / 600;
    }).sort((a, b) => a - b);
    expect(minutes[minutes.length >> 1]).toBeGreaterThan(56);
    expect(minutes[minutes.length >> 1]).toBeLessThan(93);
  }, 900000);
});
