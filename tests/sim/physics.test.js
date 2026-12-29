import { describe, it, expect } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { SYSTEMS } from '../../src/sim/systems/index.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { launch, groundOf, limitSpeed } from '../../src/sim/systems/physics.js';
import { PHYSICS } from '../../src/sim/data/hand.js';
import { GRID, STEP } from '../../src/sim/terrain.js';
import { nonIntegers } from './integerGuard.js';
import { cpu } from './cpu.js';

const C = 256000;
/** Empty land whose ground follows a formula. */
function world(height = () => 5000) {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) sim.terrain.heights[j * GRID + i] = height(i * STEP, j * STEP);
  return sim;
}
const rock = (sim, x = C, z = C, size = 1000) => sim.add({ kind: 'rock', x, z, rot: 0, size, ore: 200 });
const tree = (sim, x, z, size = 1000) => sim.add({ kind: 'tree', x, z, rot: 0, species: 'oak', size });
const person = (sim, x, z) => sim.add({ kind: 'person', x, z });
const shot = (e, v, y = 5000) => ({ x: e.x, y, z: e.z, vx: 0, vy: 0, vz: 0, ...v });
/** Run until nothing flies; returns all events. */
function settle(sim, limit = PHYSICS.maxTicks + 1) {
  const out = [];
  for (let t = 0; t < limit && Object.keys(sim.sys.physics.bodies).length; t++) { sim.step(); out.push(...sim.events); }
  expect(sim.sys.physics.bodies).toEqual({});
  return out;
}
const hits = (ev) => ev.filter((e) => e.type === 'impact');

describe('flight', () => {
  for (const [vx, vz, vy] of [[2828, 0, 2828], [1200, 900, 2000], [0, -800, 500], [3400, 0, 600]]) {
    it(`parabola ${vx}/${vz}/${vy} lands within 2 % of theory`, () => {
      const sim = world(), e = rock(sim);
      launch(sim, e, shot(e, { vx, vy, vz }));
      const first = hits(settle(sim))[0], range = Math.sqrt((first.x - C) ** 2 + (first.z - C) ** 2);
      const theory = (2 * vy * Math.sqrt(vx * vx + vz * vz)) / PHYSICS.gravity;
      expect(Math.abs(range / theory - 1)).toBeLessThan(0.02);
    });
  }
  it('limits the speed as a vector and keeps the direction', () => {
    const v = limitSpeed({ vx: 6000, vy: 0, vz: -8000 });
    expect(v).toEqual({ vx: 2400, vy: 0, vz: -3200 });
    const w = limitSpeed({ vx: Number.MAX_SAFE_INTEGER, vy: 0, vz: 0 });
    expect(w.vx).toBe(PHYSICS.maxSpeed);
  });
  it('bounces at most twice, reports rest and leaves no fields of the flight', () => {
    const sim = world(), e = rock(sim);
    launch(sim, e, shot(e, { vx: 800, vy: 3900 }));
    const ev = settle(sim);
    expect(hits(ev).length).toBeGreaterThan(1);
    expect(hits(ev).length).toBeLessThanOrEqual(PHYSICS.maxBounces + 1);
    expect(ev.filter((x) => x.type === 'rest')).toEqual([{ type: 'rest', id: e.id, x: e.x, z: e.z }]);
    expect(Object.keys(e)).toEqual(['id', 'kind', 'x', 'z', 'rot', 'size', 'ore']);
  });
  it('comes to rest in time on slopes of any steepness and rolls downhill', () => {
    for (const permille of [50, 200, 500, 1000, 2500]) for (const kind of ['rock', 'tree', 'pile', 'person']) {
      const sim = world((x) => 3000 + Math.trunc((x * permille) / 1000));
      const e = sim.add({ kind, x: C, z: C, size: 1000, amount: 10, res: 'wood' });
      launch(sim, e, shot(e, { vy: 300 }, groundOf(sim, C, C)));
      settle(sim);
      if (sim.get(e.id) && permille > PHYSICS.friction[kind]) expect(e.x).toBeLessThan(C - 5000);
      if (permille === 50) expect(Math.abs(e.x - C)).toBeLessThan(1500);
    }
  });
  it('settles in a valley', () => {
    const sim = world((x) => 3000 + Math.trunc(Math.abs(x - C) / 2)), e = rock(sim, C + 40000);
    launch(sim, e, shot(e, {}, groundOf(sim, e.x, e.z)));
    settle(sim);
    expect(Math.abs(e.x - C)).toBeLessThan(25000);
  });
  it('stays on the land when thrown at its edge', () => {
    const sim = world(), e = rock(sim, 1000, 1000);
    launch(sim, e, shot(e, { vx: -3000, vy: 2000, vz: -1000 }));
    settle(sim);
    expect(sim.terrain.inside(e.x, e.z)).toBe(true);
  });
});

describe('impacts', () => {
  it('never tunnels at 40 m/s, whatever the offset', () => {
    for (let off = 0; off < 4000; off += 130) {
      for (const build of [
        (s) => rock(s, C + 20000 + off, C, 400),
        (s) => person(s, C + 20000 + off, C),
        (s) => s.add({ kind: 'wall', x: C + 20000 + off, z: C, w: 1000, d: 12000, rot: 0, h: 6000 }),
        (s) => s.add({ kind: 'wall', x: C + 20000 + off, z: C, w: 12000, d: 400, rot: 700, h: 6000 }),
      ]) {
        const sim = world(), o = build(sim), e = person(sim, C, C);
        launch(sim, e, shot(e, { vx: 3990, vy: 280 }, 5300));
        expect(hits(settle(sim))[0].hit).toBe(o.id);
        expect(e.x).toBeLessThan(o.x + 7000);
      }
    }
  });
  it('flies over what is lower and lands on roofs, but does not stay there', () => {
    const sim = world(), house = sim.add({ kind: 'house', x: C, z: C, w: 10000, d: 8000, rot: 300, h: 5000 });
    const a = rock(sim, C - 30000), b = rock(sim);
    launch(sim, a, shot(a, { vx: 2500, vy: 1500 }));
    launch(sim, b, shot(b, {}, 20000));
    const ev = settle(sim);
    expect(hits(ev).filter((h) => h.id === a.id).every((h) => h.hit === 0)).toBe(true);
    expect(hits(ev).find((h) => h.id === b.id).hit).toBe(house.id);
    expect(Math.abs(b.x - C) + Math.abs(b.z - C)).toBeGreaterThan(4000);
  });
  it('a fast rock fells trees and flies on, a slow one bounces off, a felled tree is no obstacle', () => {
    for (const [vx, felled] of [[3000, true], [400, false]]) {
      const sim = world(), t = tree(sim, C + 4000, C), e = rock(sim);
      launch(sim, e, shot(e, { vx, vy: 300 }, 6000));
      const ev = settle(sim);
      expect(hits(ev)[0].hit).toBe(t.id);
      expect(t.uprooted).toBe(felled ? 1 : undefined);
      expect(ev.filter((x) => x.type === 'treeFelled').length).toBe(felled ? 1 : 0);
      if (felled) expect(e.x).toBeGreaterThan(t.x + 5000); else expect(e.x).toBeLessThan(t.x);
    }
  });
  it('a rock ploughs through a row of persons, striking each once', () => {
    const sim = world(), row = [3, 5, 7, 7, 9].map((d, i) => person(sim, C + d * 1000, C + i * 100)), e = rock(sim);
    launch(sim, e, shot(e, { vx: 3500, vy: 250 }));
    expect(hits(settle(sim)).filter((h) => h.hit).map((h) => h.hit)).toEqual(row.map((p) => p.id));
  });
  it('water: rocks and piles sink, trees and persons drift ashore', () => {
    const sim = world((x) => (x > C ? -4000 : 3000));
    const all = [rock(sim), sim.add({ kind: 'pile', x: C, z: C, res: 'ore', amount: 5 }), tree(sim, C, C), person(sim, C, C)];
    all.forEach((e) => { e.x = C - 5000; e.z = C + e.id * 9000; sim.move(e, e.x, e.z); launch(sim, e, shot(e, { vx: 2500, vy: 1500 })); });
    const ev = settle(sim);
    expect(ev.filter((x) => x.type === 'splash').length).toBe(4);
    expect(all.map((e) => !!sim.get(e.id))).toEqual([false, false, true, true]);
    for (const e of all.slice(2)) { expect(sim.terrain.isWater(e.x, e.z)).toBe(false); expect(e.fly).toBeUndefined(); }
  });
  it('calls the impact hook of the systems, which may remove or relaunch the body', () => {
    const calls = [];
    let act = (sim, body) => sim.remove(body);
    const spy = { id: 'spy', impact: (sim, body, hit, speed) => { calls.push([body.id, hit, speed]); act(sim, body); } };
    SYSTEMS.push(spy);
    try {
      const sim = world(), e = rock(sim);
      launch(sim, e, shot(e, { vx: 500, vy: 1000 }));
      settle(sim);
      expect(calls.length).toBe(1);
      expect(calls[0].slice(0, 2)).toEqual([e.id, null]);
      expect(Math.abs(calls[0][2] - 1118)).toBeLessThan(60);
      const f = rock(sim);
      act = (s, body) => { act = () => {}; launch(s, body, shot(body, { vy: 1500 })); };
      launch(sim, f, shot(f, { vy: 500 }));
      settle(sim);
      expect(sim.get(f.id)).toBe(f);
    } finally { SYSTEMS.splice(SYSTEMS.indexOf(spy), 1); }
  });
});

/** Many bodies over a land with obstacles. */
function storm(sim, n) {
  for (let i = 0; i < 300; i++) tree(sim, 180000 + sim.rng.int(150000), 180000 + sim.rng.int(150000));
  for (let i = 0; i < 60; i++) sim.add({ kind: 'house', x: 180000 + sim.rng.int(150000), z: 180000 + sim.rng.int(150000), w: 8000, d: 6000, rot: sim.rng.int(4096), h: 6000 });
  for (let i = 0; i < n; i++) {
    const kind = ['rock', 'tree', 'pile', 'person'][i % 4], e = sim.add({ kind, x: C, z: C, rot: 0, size: 400 + sim.rng.int(600), ore: 1, res: 'food', amount: 7, species: 'oak' });
    launch(sim, e, { x: 200000 + sim.rng.int(110000), y: 5000, z: 200000 + sim.rng.int(110000), vx: sim.rng.range(-2500, 2500), vy: 2000 + sim.rng.int(2000), vz: sim.rng.range(-2500, 2500) });
  }
}

describe('state', () => {
  it('saved in flight it continues identically, with whole numbers only', () => {
    const a = new Sim({ land: 'beach', seed: 3 });
    storm(a, 60);
    for (let t = 0; t < 330; t++) {
      if (t % 25 === 3) {
        const data = JSON.parse(JSON.stringify(saveGame(a))), b = loadGame(data);
        expect(nonIntegers(data)).toEqual([]);
        for (let k = 0; k < 20; k++) b.step();
        const c = loadGame(data);
        for (let k = 0; k < 20; k++) c.step();
        expect(b.hash()).toBe(c.hash());
        const d = loadGame(data); a.step(); d.step();
        expect(d.hash()).toBe(a.hash());
      } else a.step();
    }
    expect(a.sys.physics.bodies).toEqual({});
  });
  it('200 flying bodies take less than 2 ms per tick', () => {
    // The first ticks measure the compiler, not the rules: the same storm runs once in another world before
    const warm = world();
    storm(warm, 200);
    for (let t = 0; t < 40; t++) warm.step();
    const sim = world();
    storm(sim, 200);
    const times = [];
    for (let t = 0; t < 40; t++) { const t0 = cpu(); sim.step(); times.push(cpu() - t0); }
    expect(Object.keys(sim.sys.physics.bodies).length).toBeGreaterThan(50);
    times.sort((a, b) => a - b);
    console.log(`physics: median ${times[20].toFixed(2)} ms, worst ${times[39].toFixed(2)} ms per tick`);
    expect(times[20]).toBeLessThan(2);
  });
});
