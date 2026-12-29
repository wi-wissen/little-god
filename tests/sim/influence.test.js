import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { M } from '../../src/sim/fixed.js';
import { addGod } from '../../src/sim/gods.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { borderOf, circlesOf, inInfluence, reach, rulerOf } from '../../src/sim/systems/influence.js';

const C = 256 * M;
export function plain({ gods = 1 } = {}) {
  const sim = new Sim();
  sim.terrain.heights.fill(5000);
  sim.terrain.version++;
  while (sim.gods.length < gods) addGod(sim);
  return sim;
}
const area = (l) => Math.abs(l.reduce((s, [x, z], i) => { const [u, v] = l[(i + 1) % l.length]; return s + (x * v - u * z) / 2; }, 0)) / M / M;

describe('influence', () => {
  it('a land without towns is open to everybody', () => {
    const sim = plain();
    sim.step();
    expect(inInfluence(sim, 0, 1000, 1000)).toBe(true);
    addTown(sim, { x: C, z: C });
    sim.step();
    // Neutral: nobody rules here
    expect([inInfluence(sim, 0, C, C), rulerOf(sim, C, C), borderOf(sim, 0)]).toEqual([false, -1, []]);
  });
  it('grows with the people and with finished buildings', () => {
    const sim = plain(), t = addTown(sim, { god: 0, x: C, z: C, altar: false });
    sim.run(10);
    expect(circlesOf(sim, 0)).toEqual([{ x: C, z: C, r: 45 * M }]);
    for (let i = 0; i < 25; i++) addPerson(sim, t, C, C + 9 * M);
    const v = sim.cache.influenceVersion;
    sim.run(10);
    expect(circlesOf(sim, 0)[0].r).toBe(60 * M);
    expect(sim.cache.influenceVersion).toBe(v + 1);
    const b = addBuilding(sim, t, 'temple', C + 50 * M, C, 0, { site: { wood: 0, ore: 0, work: 0 } });
    sim.step();
    expect(inInfluence(sim, 0, C + 100 * M, C)).toBe(false);
    delete b.site;
    sim.step();
    expect([inInfluence(sim, 0, C + 104 * M, C), inInfluence(sim, 0, C + 106 * M, C), inInfluence(sim, 0, C - 61 * M, C)]).toEqual([true, false, false]);
  });
  it('gods never share ground, each keeps the own buildings', () => {
    const sim = plain({ gods: 2 }), a = addTown(sim, { god: 0, x: C, z: C, altar: false }), b = addTown(sim, { god: 1, x: C + 60 * M, z: C, altar: false });
    addBuilding(sim, b, 'villa', C + 25 * M, C + 10 * M);
    sim.step();
    expect([rulerOf(sim, C, C), rulerOf(sim, C + 60 * M, C), rulerOf(sim, C + 25 * M, C + 10 * M), rulerOf(sim, C + 29 * M, C - 20 * M), rulerOf(sim, C + 31 * M, C - 20 * M)]).toEqual([0, 1, 1, 0, 1]);
    for (let x = C - 50 * M; x < C + 110 * M; x += 3 * M) for (let z = C - 50 * M; z < C + 50 * M; z += 3 * M) expect(inInfluence(sim, 0, x, z) && inInfluence(sim, 1, x, z)).toBe(false);
    expect(a.god).toBe(0);
  });
  it('gives closed outlines with a point about every four metres', () => {
    const sim = plain({ gods: 2 }), t = addTown(sim, { god: 0, x: C, z: C, altar: false });
    addBuilding(sim, t, 'villa', C + 100 * M, C);
    addTown(sim, { god: 1, x: 10 * M, z: 10 * M, altar: false }); // over the edge of the map
    sim.step();
    const lines = borderOf(sim, 0).sort((p, q) => q.length - p.length);
    expect(lines.length).toBe(2);
    expect(area(lines[0]) / (Math.PI * 45 * 45)).toBeCloseTo(1, 1);
    for (const l of lines) l.forEach(([x, z], i) => { const [u, v] = l[(i + 1) % l.length], d = Math.hypot(x - u, z - v); expect(d).toBeLessThan(6 * M); expect(rulerOf(sim, x, z)).toBe(0); });
    expect(borderOf(sim, 0)).toBe(borderOf(sim, 0));
    expect(borderOf(sim, 1).length).toBe(1);
  });
  it('leaves an outline for a hole', () => {
    const sim = plain({ gods: 2 });
    addTown(sim, { god: 0, x: C, z: C, altar: false });
    const o = addTown(sim, { god: 1, x: 30 * M, z: 30 * M, altar: false });
    addBuilding(sim, o, 'villa', C + 20 * M, C);
    sim.step();
    expect(borderOf(sim, 0).length).toBe(2);
  });
  it('the hand works outside for a moment, longer with worshippers', () => {
    const sim = plain(), t = addTown(sim, { god: 0, x: C, z: C, altar: false }), far = C + 100 * M;
    const move = (x) => { sim.command({ type: 'hand', god: 0, x, z: C }); sim.step(); };
    move(C); move(far);
    sim.run(28);
    expect(reach(sim, 0, far, C)).toBe(true);
    sim.run(3);
    expect(reach(sim, 0, far, C)).toBe(false);
    for (let i = 0; i < 20; i++) addPerson(sim, t, C, C + 9 * M, { job: 'worshipper' });
    expect(reach(sim, 0, far, C)).toBe(true);
    move(C);
    expect(reach(sim, 0, far, C)).toBe(true);
  });
  it('once the land is won the hand of the winner works everywhere', () => {
    const sim = plain(), far = C + 100 * M;
    addTown(sim, { god: 0, x: C, z: C, altar: false });
    for (const x of [C, far]) { sim.command({ type: 'hand', god: 0, x, z: C }); sim.step(); }
    sim.run(60);
    expect(reach(sim, 0, far, C)).toBe(false);
    sim.sys.goals.result = 'won';
    expect(reach(sim, 0, far, C)).toBe(true);
    sim.sys.goals.result = 'lost';
    expect(reach(sim, 0, far, C)).toBe(false);
  });
  it('is the same after loading', () => {
    const sim = plain(), t = addTown(sim, { god: 0, x: C, z: C });
    sim.run(5);
    for (let i = 0; i < 30; i++) addPerson(sim, t, C, C + 9 * M);
    sim.step();
    const b = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    expect(circlesOf(b, 0)).toEqual(circlesOf(sim, 0));
    sim.run(30); b.run(30);
    expect(b.hash()).toBe(sim.hash());
  });
});
