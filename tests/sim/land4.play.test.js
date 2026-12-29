// Land 4 from start to victory by a practised player, good and evil: within 30 % of the 80 minutes of the page. Takes a minute or two.
// That every quest can be solved in both ways: land4.test.js, each from a start of its own. More seeds: npm run campaign -- 4
import { describe, expect, it } from 'vitest';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand4 } from '../../scripts/play/land4.js';

describe('land 4: the whole way', () => {
  it.each([false, true])('is won with time to spare and no command refused, evil %s', (evil) => {
    const p = playLand4({ evil, limit: 104 * 600 });
    expect(resultOf(p.sim)).toBe('won');
    expect(p.sim.tick / 600).toBeGreaterThan(56);
    expect(p.sim.tick / 600).toBeLessThan(93);
    expect(p.rejects).toEqual({});
    // Whatever was solved was solved in the way of the player
    const ways = p.done.filter((d) => /^q\d/.test(d[1])).map((d) => d[2]);
    expect(ways.length).toBeGreaterThan(2);
    // … only the spring is cleared by both
    expect(new Set(p.done.filter((d) => /^q\d/.test(d[1]) && !(evil && d[1] === 'q3')).map((d) => d[2]))).toEqual(new Set([evil ? 'b' : 'g']));
  }, 900000);
});
