// Land 8 from start to victory by a practised player, within the limit of the test player (the page says 100 minutes). Takes a minute or two.
// More seeds: npm run campaign -- 8
import { describe, expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand8 } from '../../scripts/play/land8.js';

describe('land 8: the whole way', () => {
  // The evil way scatters: three games, all of them won, and the middle one has to fit
  it.each([[false, [1]], [true, [1, 2, 3]]])('is won with time to spare and no command refused, evil %s', (evil, seeds) => {
    const minutes = seeds.map((seed) => {
      const p = playLand8({ evil, seed, limit: 130 * 600 });
      expect(resultOf(p.sim)).toBe('won');
      expect(p.rejects).toEqual({});
      expect(p.sim.sys.goals.ending).toBe(evil ? 'b' : 'g');
      return p.sim.tick / 600;
    }).sort((a, b) => a - b);
    expect(minutes[minutes.length >> 1]).toBeGreaterThan(65);
    expect(minutes[minutes.length >> 1]).toBeLessThan(117);
  }, 900000);
});
