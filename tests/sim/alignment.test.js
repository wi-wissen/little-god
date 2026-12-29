import { describe, it, expect } from 'vitest';
import { DAY, M } from '../../src/sim/fixed.js';
import { ALIGN, DEEDS } from '../../src/sim/data/alignment.js';
import { DICTS } from '../../src/i18n/index.js';
import { addGod } from '../../src/sim/gods.js';
import { addPerson } from '../../src/sim/town.js';
import { deed, weightOf } from '../../src/sim/systems/alignment.js';
import { hurt } from '../../src/sim/systems/people.js';
import { plantTree, plantRock } from '../../src/sim/systems/flora.js';
import { launch } from '../../src/sim/systems/physics.js';
import { smallTown } from './towns.js';

const keys = (sim) => sim.events.filter((e) => e.type === 'deed').map((e) => `${e.god}.${e.key}.${e.n}`);

describe('alignment', () => {
  it('adds the table amounts, weaker with every repetition, and recovers', () => {
    const { sim } = smallTown({ people: 0 }), g = sim.gods[0];
    sim.land = 'skirmish'; // without the limit of the campaign
    deed(sim, 0, 'groupFast');
    expect(g.alignment).toBe(20);
    expect(weightOf(sim, 0, 'groupFast')).toBe(996);
    for (let i = 0; i < 99; i++) deed(sim, 0, 'groupFast');
    // 20 × (1 − 0.996^100) / 0.004
    expect(Math.abs(g.alignment - 1651) < 5 || g.alignment === 1000).toBe(true);
    expect(weightOf(sim, 0, 'groupFast')).toBeGreaterThan(660); expect(weightOf(sim, 0, 'groupFast')).toBeLessThan(672);
    const was = weightOf(sim, 0, 'groupFast');
    sim.tick += 5 * DAY;
    expect(weightOf(sim, 0, 'groupFast')).toBe(was + 50);
    sim.tick += 100 * DAY;
    expect(weightOf(sim, 0, 'groupFast')).toBe(1000);
  });
  it('in the campaign everyday life alone makes nobody good or evil, grave deeds and free play know no limit', () => {
    const E = ALIGN.everyday, after = (land, key, from = 0) => { const { sim } = smallTown({ people: 0 }); sim.land = land; sim.gods[0].alignment = from; for (let i = 0; i < 60; i++) deed(sim, 0, key); return sim.gods[0].alignment; };
    for (const key of E.keys) expect(DEEDS[key], key).toBeTruthy();
    expect(after('fjell', 'groupFast')).toBeGreaterThan(E.reach); expect(after('fjell', 'groupFast')).toBeLessThan(350);
    expect(after('fjell', 'groupRefused')).toBeLessThan(-E.reach); expect(after('fjell', 'groupRefused')).toBeGreaterThan(-350);
    // Back towards the middle it counts in full
    expect(after('fjell', 'groupFast', -900)).toBe(after('skirmish', 'groupFast', -900));
    expect(after('skirmish', 'groupFast')).toBeGreaterThan(900);
    expect(after('fjell', 'sacrificed')).toBeLessThan(-900);
  });
  it('small deeds add up, the ends are fixed, a value from outside counts', () => {
    const { sim } = smallTown({ people: 0 }), g = sim.gods[0];
    for (let i = 0; i < 6; i++) deed(sim, 0, 'treePlanted');
    expect(g.alignment).toBe(1);
    g.alignment = -990;
    deed(sim, 0, 'villageRuined');
    expect(g.alignment).toBe(-1000);
    deed(sim, 0, 'nonsense'); deed(sim, 7, 'healed'); deed(sim, 0, 'healed', 0);
    expect(g.alignment).toBe(-1000);
  });
  it('one call for many equals many calls', () => {
    const a = smallTown({ people: 0 }).sim, b = smallTown({ people: 0 }).sim;
    deed(a, 0, 'killed', 10);
    for (let i = 0; i < 10; i++) deed(b, 0, 'killed');
    expect(Math.abs(a.sys.alignment[0].fine - b.sys.alignment[0].fine)).toBeLessThan(100);
    expect(a.gods[0].alignment).toBe(b.gods[0].alignment);
  });
  it('trees: uprooted once, planted again; by rock; not by the people', () => {
    const { sim, at } = smallTown({ people: 0 }), t = plantTree(sim, at.x + 40 * M, at.z, { size: 500 });
    const grab = () => { sim.command({ type: 'grab', god: 0, target: t.id }); sim.step(); };
    const put = (x) => { sim.command({ type: 'release', god: 0, x, y: 0, z: at.z, vx: 0, vy: 0, vz: 0 }); sim.step(); };
    grab(); expect(keys(sim)).toEqual(['0.treeUprooted.1']);
    put(at.x); // in the centre no tree takes root
    expect(keys(sim)).toEqual([]);
    const lies = sim.get(t.id);
    if (lies) { grab(); expect(keys(sim)).toEqual([]); put(at.x + 44 * M); expect(keys(sim)).toEqual(['0.treePlanted.1']); }
    const u = plantTree(sim, at.x + 60 * M, at.z + 20 * M, { size: 300 }), r = plantRock(sim, u.x - 6 * M, u.z, { size: 1500 });
    launch(sim, r, { x: r.x, y: sim.terrain.heightAt(r.x, r.z) + M, z: r.z, vx: 2500, vy: 100, vz: 0 }, 0);
    const all = [];
    for (let i = 0; i < 6; i++) { sim.step(); all.push(...keys(sim)); }
    expect(all).toContain('0.treeUprooted.1');
    sim.emit('treeFelled', { id: plantTree(sim, u.x, u.z + 9 * M).id, by: sim.nextId, god: 0 });
    expect(keys(sim).length).toBe(0);
  });
  it('counts deaths: killed, starved, but not defence, battle and meals', () => {
    const { sim, town, at } = smallTown({ people: 0 });
    addGod(sim);
    const foe = sim.add({ ...town, id: undefined, kind: 'town', god: 1 }), run = (t, cause, by) => {
      const p = addPerson(sim, t, at.x + 30 * M, at.z);
      // Read by the system at the end of this step
      const real = sim.systems.find((s) => s.id === 'convert'), tick = real.tick;
      real.tick = () => hurt(sim, p, 500, cause, by);
      try { sim.step(); } finally { if (tick) real.tick = tick; else delete real.tick; }
      return keys(sim);
    };
    sim.cache.influence = { has: () => false };
    expect(run(town, 'fire', 0)).toEqual(['0.killed.1']);
    expect(run(foe, 'fire', 0)).toEqual(['0.killed.1']);
    expect(run(town, 'hunger', -1)).toEqual(['0.starved.1']);
    expect(run(town, 'battle', 1)).toEqual([]);
    sim.cache.influence = { has: (g) => g === 0 };
    expect(run(foe, 'fire', 0)).toEqual([]);
    expect(run(town, 'fire', 1)).toEqual(['1.killed.1']);
  });
  it('buildings count when they are placed, and only once', () => {
    const { sim, town } = smallTown({ people: 0 }), sys = sim.systems.find((s) => s.id === 'convert'), tick = sys.tick;
    const run = (building, more = () => {}) => { sys.tick = () => { sim.emit('buildStart', { id: 1, building, town: town.id, god: 0 }); more(); }; try { sim.step(); } finally { if (tick) sys.tick = tick; else delete sys.tick; } return keys(sim); };
    expect(run('nursery')).toEqual(['0.buildGood.1']);
    expect(run('cave')).toEqual(['0.buildEvil.2']);
    expect(run('villa')).toEqual([]);
    expect(run('temple', () => deed(sim, 0, 'buildGood'))).toEqual(['0.buildGood.1']);
  });
  it('a building counts once, from the outline to the last stone, and tearing it down takes that back', () => {
    const { sim, town } = smallTown({ people: 0 }), god = sim.gods[0], from = god.alignment, free = [22, 26, 30, 34, 38].flatMap((r) => [[r, 0], [-r, 0], [0, r], [0, -r]]).map(([x, z]) => ({ x: town.x + x * M, z: town.z + z * M }));
    god.unlocked.push('meadow'); sim.step();
    const at = free.find((o) => !sim.check({ type: 'build', god: 0, building: 'meadow', ...o, rot: 0 }));
    const fine = () => sim.sys.alignment[0]?.fine ?? from * 100000, place = () => { sim.command({ type: 'build', god: 0, building: 'meadow', ...at, rot: 0 }); sim.step(); return [...sim.all('building')].find((b) => b.type === 'meadow'); };
    const start = fine(), first = place();
    expect(first).toBeTruthy();
    const gain = fine() - start;
    expect(gain).toBeGreaterThan(0);
    sim.emit('built', { id: first.id, building: 'meadow', town: town.id });
    sim.command({ type: 'demolish', god: 0, target: first.id }); sim.step();
    expect(Math.abs(fine() - start)).toBeLessThan(200000);
    for (let i = 0; i < 20; i++) { const b = place(); sim.command({ type: 'demolish', god: 0, target: b.id }); sim.step(); }
    expect(Math.abs(fine() - start)).toBeLessThan(200000);
  });
  it('judges the day by the mood of the people', () => {
    const { sim, town } = smallTown({ people: 4 }), day = (mood, hungry = 0) => {
      sim.tick = DAY * 9 - 1; town.hungry = hungry;
      for (const p of sim.all('person')) { p.mood = mood; p.hp = 100; p.born = sim.tick - 30000; }
      sim.step();
      return keys(sim);
    };
    expect(day(95)).toEqual(['0.happy.1']);
    expect(day(55)).toEqual([]);
    expect(day(20)).toEqual(['0.neglected.1']);
  });
  it('every deed has a text, every key a value', () => {
    for (const k in DEEDS) for (const l of ['de', 'en']) expect(DICTS[l][`deeds.${k}`], k).toBeTruthy();
    expect(ALIGN.repeat).toBe(996);
  });
});
