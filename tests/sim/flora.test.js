import { describe, it, expect } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { M, dist } from '../../src/sim/fixed.js';
import { GROW_EVERY, NATURE as N, woodOf } from '../../src/sim/data/nature.js';
import flora, { addPile, plantRock, plantTree, replant, scatter, speciesAt, treeFits, waterTrees } from '../../src/sim/systems/flora.js';
import { nonIntegers } from './integerGuard.js';
import { cpu } from './cpu.js';

const C = 256 * M, clone = (v) => JSON.parse(JSON.stringify(v));
/** A bare island, flat in the middle. */
const bare = () => { const s = new Sim(); s.terrain.flatten(C, C, 100 * M, 100 * M, 0, 0); return s; };
const closest = (list) => { let m = Infinity; list.forEach((a, i) => { for (let k = 0; k < i; k++) m = Math.min(m, dist(a.x, a.z, list[k].x, list[k].z)); }); return m; };

describe('trees', () => {
  it('grow from seedling to full size in the given time, spread over the ticks', () => {
    const sim = bare(), t = plantTree(sim, C, C), span = GROW_EVERY * 900;
    expect(woodOf(t)).toBe(N.treeWood[0]);
    sim.run(span / 2);
    expect(t.size).toBe(550);
    expect(woodOf(t)).toBe(Math.trunc((N.treeWood[0] + N.treeWood[1]) / 2));
    sim.run(span / 2 + GROW_EVERY);
    expect(t.size).toBe(1000);
    expect(woodOf(t)).toBe(N.treeWood[1]);
  });
  it('rest while uprooted, held or flying', () => {
    const sim = bare(), o = { species: 'oak', size: 300 };
    const list = [{ uprooted: 1 }, { heldBy: 0, y: 9000 }, { fly: 1, y: 9000 }].map((more, i) => Object.assign(plantTree(sim, C + i * 9 * M, C, o), more));
    for (let i = 1; i <= 200; i++) { sim.tick = i; flora.tick(sim); }
    waterTrees(sim, C, C, 40 * M);
    expect(list.map((t) => t.size)).toEqual([300, 300, 300]);
  });
  it('seed themselves nearby with spacing, never beyond the cap', () => {
    const sim = bare(), a = plantTree(sim, C, C, { species: 'olive', size: 1000 });
    sim.run(N.seedEvery * 2 + GROW_EVERY);
    const young = [...sim.all('tree')].slice(1);
    expect(young.length).toBeGreaterThan(0);
    for (const t of young) { expect(t.species).toBe('olive'); expect(dist(a.x, a.z, t.x, t.z)).toBeLessThanOrEqual(N.seedRadius * 2); }
    expect(closest([...sim.all('tree')])).toBeGreaterThanOrEqual(N.treeSpacing - 2);
    while (sim.count('tree') < N.maxTrees) plantTree(sim, 200 * M + sim.rng.int(110 * M), 200 * M + sim.rng.int(110 * M), { size: 1000 });
    waterTrees(sim, C, C, 200 * M);
    sim.run(3000);
    expect(sim.count('tree')).toBe(N.maxTrees);
  });
  it('water makes them shoot up and seed', () => {
    const sim = bare(), t = plantTree(sim, C, C, { size: 400 }), far = plantTree(sim, C + 40 * M, C, { size: 400 });
    expect(waterTrees(sim, C, C, 20 * M)).toBe(0);
    expect([t.size, far.size]).toEqual([400 + N.waterGrowth, 400]);
    let young = 0;
    for (let i = 0; i < 40; i++) young += waterTrees(sim, C, C, 5 * M);
    expect(t.size).toBe(1000);
    expect(young).toBeGreaterThan(3);
    expect(sim.count('tree')).toBe(2 + young);
  });
  it('take root again only on suitable ground', () => {
    const sim = bare(), t = plantTree(sim, C, C, { size: 500 });
    expect(replant(sim, t)).toBe(false);
    t.uprooted = 1;
    t.heldBy = 0;
    expect(replant(sim, t)).toBe(false);
    delete t.heldBy;
    sim.move(t, 1000, 1000);
    expect(replant(sim, t)).toBe(false);
    const other = plantTree(sim, C + 1000, C);
    sim.move(t, C, C);
    expect(replant(sim, t)).toBe(false);
    sim.remove(other);
    expect(replant(sim, t)).toBe(true);
    expect('uprooted' in t).toBe(false);
  });
});

describe('piles and rocks', () => {
  it('merge the same resource within 2 m and never lose any', () => {
    const sim = bare(), a = addPile(sim, C, C, 'wood', 100);
    expect(addPile(sim, C + 1500, C, 'wood', 50)).toBe(a);
    expect(a.amount).toBe(150);
    expect(addPile(sim, C + 1500, C, 'food', 50)).not.toBe(a);
    expect(addPile(sim, C + 2500, C, 'wood', 50)).not.toBe(a);
    expect(addPile(sim, C, C, 'wood', 0)).toBe(null);
    a.heldBy = 0;
    expect(addPile(sim, C, C + 1000, 'wood', 7)).not.toBe(a);
    addPile(sim, C + 30 * M, C, 'ore', 2 * N.pileMax + 5);
    const ore = [...sim.all('pile')].filter((p) => p.res === 'ore').map((p) => p.amount);
    expect(ore).toEqual([N.pileMax, N.pileMax, 5]);
  });
  it('rocks carry ore by size', () => { expect(plantRock(bare(), C, C, { size: 1500 })).toMatchObject({ kind: 'rock', size: 1500, ore: Math.trunc((N.rockOre * 1500) / 1000) }); });
});

describe('scatter and land 1', () => {
  it('respects water, slope, spacing and clearings', () => {
    const sim = new Sim(), clearing = { x: C, z: C, r: 25 * M };
    const trees = scatter(sim, { x: C, z: C, r: 250 * M, count: 400, spacing: 5 * M, species: ['oak', 'pine'], size: [200, 300], clearings: [clearing] });
    expect(trees.length).toBeGreaterThan(300);
    expect(closest(trees)).toBeGreaterThan(5 * M);
    for (const t of trees) {
      expect(sim.terrain.heightAt(t.x, t.z)).toBeGreaterThanOrEqual(N.treeMinHeight);
      expect(sim.terrain.slopeAt(t.x, t.z)).toBeLessThanOrEqual(N.treeMaxSlope);
      expect(dist(t.x, t.z, C, C)).toBeGreaterThanOrEqual(clearing.r);
      expect(['oak', 'pine']).toContain(t.species);
      expect(t.size >= 200 && t.size <= 300).toBe(true);
    }
  });
  it('the beach is wooded, with room for the town', () => {
    for (const seed of [1, 2, 3, 99]) {
      const sim = new Sim({ land: 'beach', seed }), { town, mountain } = sim.def.places, trees = [...sim.all('tree')], rocks = [...sim.all('rock')];
      expect(trees.length).toBeGreaterThanOrEqual(350);
      expect(trees.length).toBeLessThanOrEqual(500);
      expect(rocks.length).toBeGreaterThanOrEqual(30);
      expect(rocks.length).toBeLessThanOrEqual(50);
      expect(new Set(trees.map((t) => t.species)).size).toBe(4);
      expect(closest(trees)).toBeGreaterThan(N.treeSpacing);
      expect(sim.near(town.x, town.z, 60 * M)).toEqual([]);
      expect(speciesAt(sim, mountain.x, mountain.z)).toBe('pine');
      expect(speciesAt(sim, town.x, town.z)).toBe('oak');
      expect(treeFits(sim, town.x, town.z)).toBe(true);
    }
  });
  it('continues identically after loading, over 2000 ticks', () => {
    const a = new Sim({ land: 'beach', seed: 4 });
    a.run(777);
    const b = loadGame(clone(saveGame(a)));
    for (let i = 0; i < 4; i++) {
      for (const s of [a, b]) { s.run(500); waterTrees(s, 172 * M, 296 * M, 30 * M); }
      expect(b.hash()).toBe(a.hash());
    }
    expect(clone(saveGame(b))).toEqual(clone(saveGame(a)));
    expect(nonIntegers(clone(saveGame(a)))).toEqual([]);
  });
  it('1200 trees stay cheap', () => {
    const sim = bare();
    while (sim.count('tree') < N.maxTrees) plantTree(sim, 200 * M + sim.rng.int(110 * M), 200 * M + sim.rng.int(110 * M), { size: 1000 });
    sim.run(100);
    const start = cpu();
    for (let i = 0; i < 1000; i++) { sim.tick++; flora.tick(sim); }
    expect((cpu() - start) / 1000).toBeLessThan(0.3);
  });
});
