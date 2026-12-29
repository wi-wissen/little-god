import { describe, it, expect } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { addTown, addBuilding, addPerson } from '../../src/sim/town.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { HAND } from '../../src/sim/data/hand.js';

const C = 256000, still = { vx: 0, vy: 0, vz: 0 };
function world(...bought) {
  const sim = new Sim({ land: 'empty', seed: 5 });
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000);
  sim.gods[0].unlocked.push(...bought);
  Object.assign(sim.gods[0].hand, { x: C, z: C });
  return sim;
}
function act(sim, ...cmds) {
  for (const c of cmds) sim.command({ god: 0, ...c });
  sim.step();
  return sim.events.filter((e) => e.type === 'reject').map((e) => e.code);
}
const rock = (sim, x = C, z = C, more = {}) => sim.add({ kind: 'rock', x, z, rot: 0, size: 1000, ore: 200, ...more });
const tree = (sim, x = C, z = C) => sim.add({ kind: 'tree', x, z, rot: 0, size: 1000, species: 'oak', born: 0 });
const add = (e) => ({ type: 'grab', target: e.id, add: 1 });
const down = (more = {}) => ({ type: 'release', x: C, y: 5000, z: C, ...still, ...more });
const only = (sim, x0) => { sim.cache.influence = { has: (_g, x) => x < x0 }; sim.sys.influence.last[0] = -100000; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('several things at once', () => {
  it('must be bought, only one kind, near the hand, up to a limit', () => {
    const sim = world(), h = sim.gods[0].hand, rocks = Array.from({ length: 6 }, (_, i) => rock(sim, C + i * 500));
    expect(act(sim, add(rocks[0]), add(rocks[1]))).toEqual(['err.hand.several']);
    sim.gods[0].unlocked.push('hand.several');
    expect(act(sim, { type: 'grab', target: rocks[1].id })).toEqual(['err.hand.full']);
    expect(act(sim, add(tree(sim)))).toEqual(['err.hand.otherKind']);
    expect(act(sim, add(rock(sim, C + HAND.several.reach + 1000)))).toEqual(['err.hand.far']);
    expect(act(sim, ...rocks.slice(1).map(add))).toEqual(['err.hand.full', 'err.hand.full']);
    expect(act(sim, add(rocks[0]))).toEqual(['err.hand.held']);
    expect([h.holds, h.more]).toEqual([rocks[0].id, rocks.slice(1, 4).map((r) => r.id)]);
    act(sim, { type: 'hand', x: 270000, z: 240000 });
    for (const r of rocks.slice(0, 4)) expect([r.x, r.z, r.heldBy]).toEqual([270000, 240000, 0]);
    expect(act(sim, { type: 'prepare', miracle: 'water' })).toHaveLength(1);
  });
  it('sets them down side by side, each with its own event; trees grow on', () => {
    const sim = world('hand.several'), trees = [0, 1, 2, 3, 4, 5].map((i) => tree(sim, C + i * 1000));
    act(sim, ...trees.map(add));
    expect(trees.every((t) => t.uprooted)).toBe(true);
    act(sim, down());
    expect(sim.events.filter((e) => e.type === 'setDown').map((e) => e.id)).toEqual(trees.map((t) => t.id));
    expect(sim.gods[0].hand).not.toHaveProperty('more');
    expect(trees.some((t) => t.uprooted || t.heldBy !== undefined)).toBe(false);
    for (const a of trees) for (const b of trees) if (a !== b) expect(gap(a, b)).toBeGreaterThan(2500);
    expect(trees.every((t) => gap(t, trees[0]) < 7000)).toBe(true);
  });
  it('keeps to dry ground', () => {
    const sim = world('hand.several'), rocks = [0, 1, 2, 3].map((i) => rock(sim, C + i * 500));
    for (let i = 0; i < sim.terrain.heights.length; i++) if (i % 257 > 128) sim.terrain.heights[i] = -3000;
    act(sim, ...rocks.map(add)); act(sim, down({ x: C - 1500 }));
    expect(rocks.every((r) => sim.get(r.id) && !sim.terrain.isWater(r.x, r.z))).toBe(true);
    expect(new Set(rocks.map((r) => `${r.x} ${r.z}`)).size).toBe(4);
  });
  it('throws them with a little scatter', () => {
    const sim = world('hand.several'), rocks = [0, 1, 2].map((i) => rock(sim, C + i * 500));
    act(sim, ...rocks.map(add));
    act(sim, { type: 'release', x: C, y: 9000, z: C, vx: 1500, vy: 500, vz: 0 });
    expect(sim.events.filter((e) => e.type === 'thrown')).toHaveLength(3);
    expect(rocks[0].vx).toBe(1500);
    for (const r of rocks) { expect(r.fly).toBe(1); expect(Math.abs(r.vx - 1500)).toBeLessThanOrEqual(190); }
    sim.run(300);
    const left = rocks.filter((r) => sim.get(r.id));
    expect(left).toHaveLength(3);
    expect(new Set(rocks.map((r) => r.x)).size).toBe(3);
  });
  it('people set down at a field all become farmers, a tree load all goes into the store', () => {
    const sim = world('hand.several'), town = addTown(sim, { god: 0, x: C, z: C, stock: { food: 500, wood: 0, ore: 0 } });
    const field = addBuilding(sim, town, 'field', C + 40000, C), people = [0, 1, 2].map((i) => addPerson(sim, town, C - 20000 + i * 1000, C, { days: 6 }));
    sim.step();
    act(sim, { type: 'hand', x: C - 20000, z: C }, ...people.map(add));
    expect(people.map((p) => p.act)).toEqual(['held', 'held', 'held']);
    act(sim, down({ x: field.x, z: field.z }));
    expect(people.map((p) => p.job)).toEqual(['farmer', 'farmer', 'farmer']);
    const store = [...sim.all('building')].find((b) => BUILDINGS[b.type].store), trees = [0, 1].map((i) => tree(sim, C + i * 1000, C - 40000)), wood = town.stock.wood;
    act(sim, { type: 'hand', x: C, z: C - 40000 }, ...trees.map(add));
    act(sim, down({ x: store.x, z: store.z }));
    expect(trees.some((t) => sim.get(t.id))).toBe(false);
    expect(town.stock.wood).toBeGreaterThan(wood);
  });
  it('goes on with the rest when one vanishes; no foreign land', () => {
    const sim = world('hand.several'), h = sim.gods[0].hand, rocks = [0, 1, 2].map((i) => rock(sim, C + i * 500));
    act(sim, ...rocks.map(add));
    sim.remove(rocks[0]); sim.step();
    expect([h.holds, h.more]).toEqual([rocks[1].id, [rocks[2].id]]);
    only(sim, C - 5000);
    expect(act(sim, down())).toEqual(['err.influence']);
    sim.remove(rocks[2]); sim.step();
    expect(h).not.toHaveProperty('more');
  });
});

describe('ghost hand', () => {
  const push = (e, vx = 4000, vz = 0) => ({ type: 'push', target: e.id, vx, vz });
  it('must be bought, needs an empty hand near a loose thing within the influence', () => {
    const sim = world(), r = rock(sim), t = tree(sim, C + 3000);
    expect(act(sim, push(r))).toEqual(['err.hand.ghost']);
    sim.gods[0].unlocked.push('hand.ghost');
    expect(act(sim, push(t), push(r, 0, 0), push(rock(sim, C + 20000)))).toEqual(['err.hand.target', 'err.number', 'err.hand.far']);
    expect(act(sim, { type: 'grab', target: r.id }, push(rock(sim)))).toEqual(['err.hand.full']);
    act(sim, down());
    only(sim, C - 5000);
    expect(act(sim, push(r))).toEqual(['err.influence']);
  });
  it('light things go farther than heavy ones, nobody is hurt, everything comes to rest', () => {
    const sim = world('hand.ghost'), town = addTown(sim, { god: 0, x: C, z: C - 80000 }), big = rock(sim, C, C + 5000, { size: 1600 }), man = addPerson(sim, town, C, C, { days: 6 }), hp = man.hp;
    expect(act(sim, push(big), push(man))).toEqual([]);
    expect(sim.events.filter((e) => e.type === 'pushed')).toHaveLength(2);
    expect(man.act).toBe('held');
    for (let i = 0; i < 60 && (man.fly || big.fly); i++) sim.step();
    expect([man.fly, big.fly]).toEqual([undefined, undefined]);
    expect(man.x - C).toBeGreaterThan(2000); expect(man.x - C).toBeLessThan(25000);
    expect(big.x - C).toBeGreaterThan(300);
    expect(man.hp).toBe(hp);
    sim.run(100);
    expect(man.act).not.toBe('held');
  });
});

it('both are the same after saving and loading', () => {
  const sim = world('hand.several', 'hand.ghost'), rocks = [0, 1, 2, 3, 4].map((i) => rock(sim, C + i * 900));
  act(sim, ...rocks.slice(0, 3).map(add), { type: 'hand', x: C + 100, z: C });
  const twin = loadGame(saveGame(sim));
  for (const s of [sim, twin]) {
    act(s, { type: 'release', x: C, y: 9000, z: C, vx: 900, vy: 600, vz: -700 }, { type: 'push', target: rocks[4].id, vx: -500, vz: 300 });
    s.run(40);
  }
  expect(saveGame(twin)).toEqual(saveGame(sim));
});
