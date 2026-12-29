import { describe, it, expect } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import { addGod } from '../../src/sim/gods.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { dropResource, mayAct } from '../../src/sim/systems/hand.js';
import * as flora from '../../src/sim/systems/flora.js';
import { launch, groundOf } from '../../src/sim/systems/physics.js';
import { HAND } from '../../src/sim/data/hand.js';
import { NATURE } from '../../src/sim/data/nature.js';
import { DICTS } from '../../src/i18n/index.js';

const C = 256000;
function world() {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000);
  return sim;
}
/** Run commands (god 0) in one step; returns the codes of the rejected ones. */
function act(sim, ...cmds) {
  for (const c of cmds) sim.command({ god: 0, ...c });
  sim.step();
  return sim.events.filter((e) => e.type === 'reject').map((e) => e.code);
}
const pile = (sim, amount = 500, res = 'wood', x = C, z = C) => sim.add({ kind: 'pile', x, z, res, amount });
const rock = (sim, x = C, z = C) => sim.add({ kind: 'rock', x, z, rot: 0, size: 1000, ore: 200 });
const still = { vx: 0, vy: 0, vz: 0 };
const total = (sim, res) => [...sim.all('pile')].reduce((s, p) => s + (p.res === res ? p.amount : 0), 0) + sim.gods.reduce((s, g) => s + (g.hand.res === res ? g.hand.amount : 0), 0);
/** Influence west of x0; the hand left it long ago. */
const only = (sim, x0) => { sim.cache.influence = { has: (_g, x) => x < x0 }; sim.sys.influence.last[0] = -100000; };

describe('grab and release', () => {
  it('carries a thing along and throws it', () => {
    const sim = world(), h = sim.gods[0].hand, e = rock(sim);
    expect(act(sim, { type: 'grab', target: e.id })).toEqual([]);
    expect([h.holds, e.heldBy]).toEqual([e.id, 0]);
    act(sim, { type: 'hand', x: 270000, z: 240000 });
    expect([e.x, e.z]).toEqual([270000, 240000]);
    expect(Object.keys(e)).not.toContain('y');
    act(sim, { type: 'hand', x: 9e9, z: -5 });
    expect([h.x, h.z]).toEqual([511999, 0]);
    act(sim, { type: 'release', x: C, y: 0, z: C, vx: 3000, vy: 4000, vz: 0 });
    expect([h.holds, e.heldBy, e.fly]).toEqual([0, undefined, 1]);
    expect(e.vx).toBe(2400);
    expect(e.y).toBeGreaterThan(5000);
  });
  it('catches a flying thing', () => {
    const sim = world(), e = rock(sim);
    launch(sim, e, { x: C, y: 9000, z: C, vx: 100, vy: 900, vz: 0 });
    sim.step();
    act(sim, { type: 'grab', target: e.id });
    expect(Object.keys(e).sort()).toEqual(['heldBy', 'id', 'kind', 'ore', 'rot', 'size', 'x', 'z']);
    expect(sim.sys.physics.bodies).toEqual({});
  });
  it('sets down gently near the ground, but not over water', () => {
    const sim = world(), e = rock(sim);
    act(sim, { type: 'grab', target: e.id });
    act(sim, { type: 'release', x: C + 5000, y: 6000, z: C, vx: 100, vy: -100, vz: 0 });
    expect(sim.events).toEqual([{ type: 'setDown', id: e.id, god: 0, x: C + 5000, z: C }]);
    expect([e.x, e.fly, e.heldBy]).toEqual([C + 5000, undefined, undefined]);
    act(sim, { type: 'grab', target: e.id });
    sim.terrain.heights.fill(-3000);
    act(sim, { type: 'release', x: C, y: 0, z: C, ...still });
    expect(sim.get(e.id)).toBeUndefined();
  });
  it('uproots a tree and plants it again when set down', () => {
    const sim = world(), t = sim.add({ kind: 'tree', x: C, z: C, rot: 0, species: 'oak', size: 1000 });
    act(sim, { type: 'grab', target: t.id });
    expect(t.uprooted).toBe(1);
    act(sim, { type: 'release', x: C, y: 5000, z: C, ...still });
    expect(t.uprooted).toBe(flora.replant ? undefined : 1);
  });
  it('is cleaned up when the held thing disappears', () => {
    const sim = world(), a = rock(sim), b = rock(sim);
    act(sim, { type: 'grab', target: a.id });
    sim.remove(a);
    expect(act(sim, { type: 'grab', target: b.id })).toEqual([]);
    sim.remove(b);
    sim.step();
    expect(sim.gods[0].hand.holds).toBe(0);
  });
});

describe('scoop and pour', () => {
  it('moves resources at the given rate without losing any', () => {
    const rest = 510, all = HAND.maxLoad + rest, full = Math.ceil(HAND.maxLoad / HAND.scoopRate), empty = Math.ceil(HAND.maxLoad / HAND.pourRate);
    const sim = world(), h = sim.gods[0].hand, p = pile(sim, all);
    expect(act(sim, { type: 'scoop', target: p.id, on: 1 })).toEqual([]);
    expect([h.res, h.amount, p.amount]).toEqual(['wood', HAND.scoopRate, all - HAND.scoopRate]);
    for (let t = 1; t < full; t++) { expect(h.scoop).toBe(p.id); sim.step(); expect(total(sim, 'wood')).toBe(all); }
    expect([h.amount, h.scoop, p.amount]).toEqual([HAND.maxLoad, 0, rest]);
    act(sim, { type: 'hand', x: C + 30000, z: C }, { type: 'pour', on: 1 });
    for (let t = 0; t < 10; t++) { sim.step(); expect(total(sim, 'wood')).toBe(all); }
    act(sim, { type: 'pour', on: 0 });
    const now = h.amount;
    sim.run(5);
    expect([h.amount, now]).toEqual([now, HAND.maxLoad - 11 * HAND.pourRate]);
    act(sim, { type: 'pour', on: 1 });
    sim.run(empty - 12);
    expect([h.amount, h.res, h.pouring]).toEqual([0, '', 0]);
    expect([...sim.all('pile')].map((x) => x.amount)).toEqual([rest, HAND.maxLoad]);
    act(sim, { type: 'hand', x: C, z: C }, { type: 'scoop', target: p.id, on: 1 });
    sim.run(Math.ceil(rest / HAND.scoopRate) - 1);
    expect([sim.get(p.id), h.amount, h.scoop, total(sim, 'wood')]).toEqual([undefined, rest, 0, all]);
  });
  it('stops scooping when the hand leaves', () => {
    const sim = world(), p = pile(sim), h = sim.gods[0].hand;
    act(sim, { type: 'scoop', target: p.id, on: 1 });
    act(sim, { type: 'hand', x: C + 13000, z: C });
    expect([h.scoop, h.amount]).toEqual([0, HAND.scoopRate]);
  });
  it('keeps kinds apart and splits what exceeds the largest pile', () => {
    const sim = world(), food = pile(sim, 10, 'food');
    dropResource(sim, 'wood', NATURE.pileMax * 2 + 7, C + 500, C);
    expect([...sim.all('pile')].map((p) => p.amount)).toEqual([10, NATURE.pileMax, NATURE.pileMax, 7]);
    expect(food.res).toBe('food');
  });
  it('offers poured resources to the systems first', () => {
    const sim = world(), h = sim.gods[0].hand, sink = { id: 'sink', got: 0, pour(_s, god, res, n) { expect([god, res]).toEqual([0, 'ore']); this.got += 15; return Math.min(n, 15); } };
    Object.assign(h, { res: 'ore', amount: 2 * HAND.pourRate });
    SYSTEMS.push(sink);
    try {
      act(sim, { type: 'pour', on: 1 });
      sim.step();
      expect([sink.got, total(sim, 'ore'), h.amount]).toEqual([30, 2 * (HAND.pourRate - 15), 0]);
    } finally { SYSTEMS.splice(SYSTEMS.indexOf(sink), 1); }
  });
});

describe('rejections', () => {
  it('names the reason of every refused command, in both languages', () => {
    const sim = world(), a = rock(sim), b = rock(sim), house = sim.add({ kind: 'house', x: C, z: C }), codes = [];
    const wood = pile(sim), ore = pile(sim, 50, 'ore'), far = pile(sim, 50, 'wood', C + 12001);
    addGod(sim); addGod(sim);
    const no = (code, cmd) => { const before = sim.hash(); expect([cmd.type, sim.check({ god: 0, ...cmd })]).toEqual([cmd.type, code]); expect(sim.hash()).toBe(before); codes.push(code); };
    const rel = { type: 'release', x: C, y: 5000, z: C, ...still };
    no('err.number', { type: 'hand', x: 1 });
    no('err.number', { type: 'hand', x: 1.5, z: 2 });
    no('err.hand.target', { type: 'grab', target: house.id });
    no('err.hand.target', { type: 'grab', target: 999 });
    no('err.hand.target', { type: 'grab' });
    no('err.hand.empty', rel);
    no('err.hand.empty', { type: 'pour', on: 1 });
    no('err.number', { type: 'pour' });
    no('err.number', { type: 'scoop', target: wood.id, on: 2 });
    no('err.hand.target', { type: 'scoop', target: house.id, on: 1 });
    no('err.hand.far', { type: 'scoop', target: far.id, on: 1 });
    act(sim, { type: 'grab', target: a.id }, { type: 'grab', target: wood.id, god: 1 });
    no('err.hand.held', { type: 'grab', target: a.id, god: 2 });
    no('err.hand.held', { type: 'scoop', target: wood.id, on: 1, god: 2 });
    no('err.hand.full', { type: 'grab', target: b.id });
    no('err.hand.full', { type: 'scoop', target: ore.id, on: 1 });
    no('err.number', { ...rel, vy: undefined });
    act(sim, rel, { ...rel, god: 1 }, { type: 'scoop', target: wood.id, on: 1 });
    no('err.hand.otherRes', { type: 'scoop', target: ore.id, on: 1 });
    no('err.hand.full', { type: 'grab', target: b.id });
    sim.gods[0].hand.amount = HAND.maxLoad;
    no('err.hand.full', { type: 'scoop', target: wood.id, on: 1 });
    for (const c of codes) for (const l of ['de', 'en']) expect(DICTS[l][c]).toBeTruthy();
  });
  it('outside the influence only throwing is allowed', () => {
    const sim = world(), h = sim.gods[0].hand, e = rock(sim), p = pile(sim);
    expect(mayAct(sim, 0, C, C)).toBe(true);
    only(sim, C);
    expect(sim.check({ type: 'grab', god: 0, target: e.id })).toBe('err.influence');
    expect(sim.check({ type: 'scoop', god: 0, target: p.id, on: 1 })).toBe('err.influence');
    only(sim, C + 1000);
    act(sim, { type: 'grab', target: e.id }, { type: 'hand', x: C + 5000, z: C });
    const rel = { type: 'release', x: C + 5000, y: 5000, z: C, ...still };
    expect(act(sim, rel)).toEqual(['err.influence']);
    expect(h.holds).toBe(e.id);
    expect(act(sim, { ...rel, vx: 2000, vy: 500 })).toEqual([]);
    expect(e.fly).toBe(1);
    Object.assign(h, { res: 'wood', amount: 5 * HAND.pourRate });
    expect(act(sim, { type: 'pour', on: 1 })).toEqual(['err.influence']);
    act(sim, { type: 'hand', x: C, z: C }, { type: 'pour', on: 1 });
    only(sim, C + 1000);
    act(sim, { type: 'hand', x: C + 5000, z: C });
    expect([h.pouring, h.amount]).toEqual([0, 4 * HAND.pourRate]);
  });
});

it('saved while held, scooping and pouring, everything goes on identically', () => {
  const a = new Sim({ land: 'beach', seed: 2 });
  addGod(a); addGod(a);
  const e = rock(a), p = pile(a);
  Object.assign(a.gods[2].hand, { res: 'food', amount: 700 });
  act(a, { type: 'grab', target: e.id }, { type: 'scoop', target: p.id, on: 1, god: 1 }, { type: 'pour', on: 1, god: 2 });
  const b = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
  for (const s of [a, b]) {
    s.run(5);
    act(s, { type: 'hand', x: 250000, z: 251000 });
    act(s, { type: 'release', x: 250000, y: groundOf(s, 250000, 251000) + 3000, z: 251000, vx: 900, vy: 900, vz: -300 });
    s.run(60);
  }
  expect(b.hash()).toBe(a.hash());
  expect(b.get(e.id).x).not.toBe(250000);
});
