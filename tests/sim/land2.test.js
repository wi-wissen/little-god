// Land 2: the small bay, its two villages, and players who win them with help or with fear.
import { describe, expect, it } from 'vitest';
import { DAY, dist, M } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { TOWNS as VILLAGES } from '../../src/sim/data/lands/cove.js';
import { DICTS } from '../../src/i18n/index.js';
import { walkable } from '../../src/sim/nav.js';
import { resultOf } from '../../src/sim/systems/goals.js';
import { playLand2 } from '../../scripts/play/land2.js';

const land = (seed = 1) => new Sim({ land: 'cove', seed, options: { story: 1 } });
const near = (sim, kind, { x, z }) => sim.near(x, z, 55 * M, kind).length;
const heads = (sim, t) => [...sim.all('person')].filter((p) => p.town === t.id).length;

describe('land 2', () => {
  it('a bay beside the own town, one village on the beach and one on the high plain', () => {
    const sim = land(), [home, salt, over] = [...sim.all('town')], t = sim.terrain;
    expect([home.god, salt.god, over.god]).toEqual([0, -1, -1]);
    for (const v of [salt, over]) {
      expect(v).toMatchObject({ village: 1, threshold: VILLAGES[v.name].threshold });
      expect(heads(sim, v)).toBe(VILLAGES[v.name].people);
      expect(dist(home.x, home.z, v.x, v.z)).toBeGreaterThan(150 * M);
      expect(walkable(sim, v.x, v.z + 12 * M)).toBe(true);
    }
    expect(t.heightAt(105 * M, 425 * M)).toBeLessThan(-2 * M);
    expect(t.heightAt(over.x, over.z)).toBeGreaterThan(t.heightAt(salt.x, salt.z) + 10 * M);
    for (const b of sim.all('building')) expect(t.heightAt(b.x, b.z)).toBeGreaterThan(1000);
    // Trees and rocks within the first border
    expect(near(sim, 'tree', home)).toBeGreaterThan(15);
    expect(near(sim, 'rock', home)).toBeGreaterThan(1);
  });

  it('the villages live on their own for two days', () => {
    const sim = land(), [, salt, over] = [...sim.all('town')];
    let died = 0;
    for (let i = 0; i < 2 * DAY; i++) { sim.step(); for (const e of sim.events) if (e.type === 'died') died++; }
    expect(died).toBe(0);
    for (const v of [salt, over]) { expect(heads(sim, v)).toBeGreaterThanOrEqual(VILLAGES[v.name].people); expect(v.mood).toBeGreaterThan(40); }
  });

  // Target 45 minutes; the other way: land2evil.test.js
  it('good: all side quests on that way and won in 31 to 53 minutes, with allowed commands only', () => {
    const p = playLand2({ limit: 53 * 600 });
    expect(resultOf(p.sim)).toBe('won');
    expect(p.sim.tick / 600).toBeGreaterThan(31);
    expect(p.rejects).toEqual({});
    expect(Object.fromEntries(p.done.map(([, id, w]) => [id, w]))).toMatchObject({ q1: 'g', q2: 'g', q3: 'g', q4: 'g' });
    for (const line of p.says) expect(DICTS.de).toHaveProperty([line]);
  }, 120000);
});
