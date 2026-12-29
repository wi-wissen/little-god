import { describe, it, expect } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { FIRE } from '../../src/sim/data/miracles.js';
import { addBuilding, addPerson } from '../../src/sim/town.js';
import { launch } from '../../src/sim/systems/physics.js';
import { plantTree } from '../../src/sim/systems/flora.js';
import { fireOn, ignite, igniteAround, kindle, quench } from '../../src/sim/systems/fire.js';
import { siteHp } from '../../src/sim/work/sites.js';
import { flames } from '../../src/sim/systems/miracles/effects.js';
import { smallTown } from './towns.js';
import { cpu } from './cpu.js';

const collect = (sim, n) => { const all = []; for (let i = 0; i < n; i++) { sim.step(); all.push(...sim.events); } return all; };

describe('fire', () => {
  it('burns a tree down and goes out', () => {
    const { sim, at } = smallTown({ people: 0 }), t = plantTree(sim, at.x + 40 * M, at.z, { size: 900 }), f = ignite(sim, t.x + 500, t.z, 0);
    expect(f).toMatchObject({ kind: 'fire', on: t.id, god: 0 });
    expect(fireOn(sim, t.id)).toBe(f);
    expect(kindle(sim, t)).toBe(null);
    const all = collect(sim, 600);
    expect(sim.get(t.id)).toBeUndefined();
    expect(all.filter((e) => e.type === 'burnt').map((e) => e.id)).toContain(t.id);
    expect(all.some((e) => e.type === 'fireOut' && e.id === f.id)).toBe(true);
    expect(sim.count('fire')).toBe(0);
    expect(sim.gods[0].alignment).toBeLessThanOrEqual(0);
  });
  it('leaves houses, people and fields damaged, eats piles; ore and wet things do not burn', () => {
    const { sim, town, at } = smallTown({ people: 0 }), x = at.x + 40 * M, z = at.z, house = addBuilding(sim, town, 'villa', x, z, 0);
    const field = addBuilding(sim, town, 'field', x, z + 40 * M, 0, { ripe: 800 }), wood = sim.add({ kind: 'pile', x: x + 30 * M, z, res: 'wood', amount: 200 }), ore = sim.add({ kind: 'pile', x: x + 30 * M, z: z + 20 * M, res: 'ore', amount: 200 });
    const p = addPerson(sim, town, x + 20 * M, z);
    for (const e of [house, field, wood, p]) expect(kindle(sim, e)).toBeTruthy();
    expect(kindle(sim, ore)).toBe(null);
    collect(sim, 500);
    expect(house.hp).toBeLessThan(330); expect(house.hp).toBeGreaterThan(200);
    expect(field.ripe).toBeLessThan(300);
    expect(sim.get(wood.id)).toBeUndefined();
    expect(p.hp).toBeLessThan(95); expect(p.hp).toBeGreaterThan(50);
    expect(kindle(sim, house)).toBe(null);
  });
  it('water puts it out, and what is wet does not catch fire at once', () => {
    const { sim, at } = smallTown({ people: 0 }), t = plantTree(sim, at.x + 40 * M, at.z, { size: 900 });
    ignite(sim, t.x, t.z);
    collect(sim, 50);
    expect(quench(sim, t.x + 2 * M, t.z, 5 * M)).toBeGreaterThan(0);
    expect(fireOn(sim, t.id)).toBeUndefined();
    expect(kindle(sim, t)).toBe(null);
    collect(sim, FIRE.wet);
    expect(kindle(sim, t)).toBeTruthy();
  });
  it('a burning tree that is thrown sets on fire what it strikes', () => {
    const { sim, town, at } = smallTown({ people: 0 }), x = at.x + 40 * M, house = addBuilding(sim, town, 'villa', x, at.z, 0), t = plantTree(sim, x + 15 * M, at.z, { size: 500 });
    kindle(sim, t);
    t.uprooted = 1;
    launch(sim, t, { x: t.x, y: sim.terrain.heightAt(t.x, t.z) + 2 * M, z: t.z, vx: -1500, vy: 200, vz: 0 }, 0);
    collect(sim, 25);
    expect(fireOn(sim, house.id)).toBeTruthy();
  });
  it('spreads through a dense wood, but always dies out, never above the limit', () => {
    let burnt = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const sim = new Sim({ land: 'beach', seed }), x = 338 * M, z = 262 * M, was = sim.count('tree');
      igniteAround(sim, x, z, 9 * M, 3);
      let most = 0, all = [];
      for (let i = 0; i < DAY; i++) { sim.step(); all.push(...sim.events.filter((e) => e.type === 'burnt')); most = Math.max(most, sim.count('fire')); }
      expect(sim.count('fire')).toBe(0);
      expect(most).toBeLessThanOrEqual(FIRE.max);
      burnt += all.length;
      expect(all.length).toBeLessThan(was / 2);
    }
    expect(burnt).toBeGreaterThan(20);
  });
  it('one spark never ruins a town', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const { sim, town, at } = smallTown({ people: 20, homes: 5, seed }), all = [...sim.all('building')];
      kindle(sim, all[2 + (seed % 3)]);
      collect(sim, 2500);
      expect(sim.count('fire')).toBe(0);
      expect(all.every((b) => sim.get(b.id) === b)).toBe(true);
      expect([...sim.all('person')].filter((p) => p.town === town.id).length).toBeGreaterThanOrEqual(19);
      expect(at).toBeTruthy();
    }
  });
  it('costs less than half a millisecond per tick with 100 fires', () => {
    const { sim, at } = smallTown({ people: 40, homes: 6 }), sys = sim.systems.filter((s) => ['fire', 'miracles', 'alignment'].includes(s.id));
    for (let i = 0; i < 400; i++) plantTree(sim, at.x - 40 * M + (i % 20) * 4 * M, at.z - 70 * M + Math.trunc(i / 20) * 3500, { size: 800 });
    igniteAround(sim, at.x, at.z - 36 * M, 60 * M, 130);
    expect(sim.count('fire')).toBeGreaterThanOrEqual(100);
    let ms = 0, n = 0;
    const real = sys.map((s) => s.tick);
    for (const [i, s] of sys.entries()) s.tick = (w) => { const t = cpu(); real[i](w); ms += cpu() - t; };
    try { for (; n < 100; n++) sim.step(); } finally { sys.forEach((s, i) => { s.tick = real[i]; }); }
    expect(sim.count('fire')).toBeGreaterThan(80);
    expect(ms / n).toBeLessThan(0.5);
  });
});

describe('the building site of a wonder on fire', () => {
  const begin = (god = 1) => {
    const { sim, town, at } = smallTown({ people: 0 }), b = addBuilding(sim, town, 'siren', at.x + 60 * M, at.z, 0, { site: { wood: 3000, ore: 1000, work: 0 }, hp: siteHp('siren') });
    sim.events = [];
    flames(sim, god, b.x, b.z, 5 * M); flames(sim, god, b.x + 6 * M, b.z, 5 * M);
    return { sim, town, b, all: [...sim.events] };
  };
  it('one throw of fire takes more than a minute, warns twice, and in the end it is gone', () => {
    const { sim, b, all } = begin(), from = sim.tick;
    let gone = 0;
    for (let i = 0; i < 1200 && !gone; i++) { sim.step(); all.push(...sim.events); if (!sim.get(b.id)) gone = sim.tick - from; }
    expect(gone).toBeGreaterThanOrEqual(600);
    expect(gone).toBeLessThanOrEqual(900);
    const told = all.filter((e) => e.type === 'blaze');
    expect(told).toHaveLength(2);
    expect(told[0]).toMatchObject({ id: b.id, building: 'siren', god: 0, by: 1, in: FIRE.yard.looks * FIRE.every });
    expect(told[1].in).toBeLessThan(told[0].in);
  });
  it('who puts it out after half the time keeps most of it, material included', () => {
    const { sim, b } = begin(), whole = b.hp;
    collect(sim, FIRE.yard.again * FIRE.every);
    sim.events = [];
    expect(quench(sim, b.x, b.z, 8 * M)).toBeGreaterThan(0);
    expect(sim.events.some((e) => e.type === 'blazeOut' && e.id === b.id)).toBe(true);
    expect(b.hp * 1000).toBeGreaterThan(whole * 700);
    const left = b.hp;
    collect(sim, 600);
    expect(sim.get(b.id)).toBe(b);
    expect(b.hp).toBe(left);
    expect(b.site).toMatchObject({ wood: 3000, ore: 1000 });
  });
  it('is the same whoever set it alight', () => {
    const left = [1, -1].map((god) => { const { sim, b } = begin(god); collect(sim, 500); return b.hp; });
    expect(left[0]).toBe(left[1]);
  });
});
