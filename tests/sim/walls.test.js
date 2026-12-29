import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { M } from '../../src/sim/fixed.js';
import { reachable, walkable } from '../../src/sim/nav.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { addGod } from '../../src/sim/gods.js';

const C = 256 * M;
function land() {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000);
  sim.terrain.version++;
  const town = addTown(sim, { god: 0, x: C, z: C, altar: false });
  sim.step();
  return { sim, town };
}
const wall = (x0, z0, x1, z1, more = {}) => ({ type: 'wall', god: 0, x0: C + x0 * M, z0: C + z0 * M, x1: C + x1 * M, z1: C + z1 * M, ...more });
const act = (sim, ...cmds) => { for (const c of cmds) sim.command(c); sim.step(); return sim.events.filter((e) => e.type === 'reject').map((e) => e.code); };
const walls = (sim) => [...sim.all('building')].filter((b) => b.type === 'wall');

describe('walls', () => {
  it('come in pieces of about ten metres along the line, on the ground as it is', () => {
    const { sim } = land();
    for (let i = 0; i < sim.terrain.heights.length; i++) sim.terrain.heights[i] = 5000 + (i % 257) * 300;
    sim.terrain.version++;
    const before = sim.terrain.heights.slice();
    expect(act(sim, wall(-30, 20, 14, 53))).toEqual([]);
    const all = walls(sim);
    expect(all.length).toBe(6);
    for (const b of all) { expect(b.w).toBe(9766); expect(Math.abs(b.x - C + 30 * M) * 3 - Math.abs(b.z - C - 20 * M) * 4).toBeLessThan(20); expect(b.site).toBeTruthy(); }
    expect(sim.terrain.heights).toEqual(before);
  });
  it('may stand outside the influence, but not on foreign land, in water or in houses', () => {
    const { sim } = land();
    addGod(sim);
    addTown(sim, { god: 1, x: C + 150 * M, z: C, altar: false });
    sim.step();
    expect(sim.check({ type: 'build', god: 0, building: 'villa', x: C, z: C + 80 * M })).toBe('err.build.influence');
    expect([sim.check(wall(-20, 80, 20, 80)), sim.check(wall(80, 0, 120, 0)), sim.check(wall(-20, 0, 20, 0)), sim.check(wall(0, 30, 3, 30)), sim.check(wall(0, 30, 130, 30))])
      .toEqual([null, 'err.build.influence', 'err.build.space', 'err.wall.length', 'err.wall.length']);
    expect([sim.check(wall(0, 30, 20, 30, { building: 'strongWall' })), sim.check(wall(0, 30, 20, 30, { building: 'villa' })), sim.check(wall(0, 30, 20, 30.0001))]).toEqual(['err.build.locked', 'err.build.type', 'err.number']);
    act(sim, wall(-20, 80, 20, 80));
    expect([sim.check(wall(-20, 80, 20, 80)), sim.check(wall(0, 60, 0, 100)), sim.check(wall(20, 80, 60, 80))]).toEqual(['err.build.space', null, null]);
  });
  it('a ring keeps everybody out, a gate opens it, and the ring pays', () => {
    const { sim } = land(), r = 38, pts = Array.from({ length: 12 }, (_, i) => [Math.round(Math.cos((i * Math.PI) / 6) * r), Math.round(Math.sin((i * Math.PI) / 6) * r)]);
    const inOut = () => reachable(sim, C, C + 12 * M, C, C + 100 * M);
    pts.forEach((p, i) => { const q = pts[(i + 1) % 12]; if (i === 11) expect(inOut()).toBe(true); expect(act(sim, wall(...p, ...q))).toEqual([]); });
    expect(inOut()).toBe(false);
    for (const b of walls(sim)) delete b.site;
    sim.run(10);
    expect(sim.gods[0].tribute).toBe(15000);
    const n = walls(sim).length, piece = walls(sim)[3];
    expect(act(sim, { type: 'build', god: 0, building: 'gate', x: piece.x + 500, z: piece.z })).toEqual([]);
    expect([walls(sim).length, inOut(), walkable(sim, piece.x, piece.z)]).toEqual([n - 1, true, true]);
    const gate = [...sim.all('building')].find((b) => b.type === 'gate');
    expect([gate.x, gate.z, gate.rot, gate.w]).toEqual([piece.x, piece.z, piece.rot, piece.w]);
  });
  it('spares the doors', () => {
    const { sim, town } = land();
    addBuilding(sim, town, 'villa', C, C + 30 * M);
    // Close before the door with walls on both sides
    act(sim, wall(-7, 35, -7, 45), wall(7, 35, 7, 45));
    for (const b of walls(sim)) expect(b.rot % 1024).toBe(0);
    addBuilding(sim, town, 'wall', C - 7 * M, C + 30 * M, 1024, { w: 12 * M });
    addBuilding(sim, town, 'wall', C + 7 * M, C + 30 * M, 1024, { w: 12 * M });
    addBuilding(sim, town, 'wall', C, C + 23 * M, 0, { w: 16 * M });
    expect(sim.check(wall(-7, 45, 7, 45))).toBe('err.build.door');
  });
});
