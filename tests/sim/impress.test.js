import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { M } from '../../src/sim/fixed.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { addBuilding, addPerson, addTown } from '../../src/sim/town.js';
import { bareOf, impressOf, placeAt, previewImpress } from '../../src/sim/systems/impress.js';

const C = 256 * M;
function plain(height = 5000) {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(height);
  sim.terrain.version++;
  const town = addTown(sim, { god: 0, x: C, z: C, altar: false });
  const parts = () => { sim.run(50); return impressOf(sim, town).parts; };
  return { sim, town, parts };
}
/** A round hill or hollow */
function hill(sim, x, z, r, h) {
  const t = sim.terrain;
  for (let j = 0; j < 257; j++) for (let i = 0; i < 257; i++) { const d = Math.trunc(Math.sqrt((i * 2 * M - x) ** 2 + (j * 2 * M - z) ** 2)); if (d < r) t.heights[j * 257 + i] += Math.trunc((h * (r - d)) / r); }
  t.version++;
}

describe('impress', () => {
  it('every further equal building counts less, damage counts in proportion', () => {
    const { sim, town, parts } = plain(), own = [];
    for (let i = 0; i < 3; i++) own.push(addBuilding(sim, town, 'temple', C - 60 * M + i * 30 * M, C + 40 * M));
    expect(parts().buildings).toBe(300 + 1300 + 910 + 637);
    own[0].hp = BUILDINGS.temple.hp / 2;
    own[0].town = town.id;
    expect(parts().buildings).toBe(300 + 650 + 910 + 637);
  });
  it('storeys count, sites do not', () => {
    const { sim, town, parts } = plain();
    addBuilding(sim, town, 'highrise', C + 30 * M, C, 0, { storeys: 4, hp: BUILDINGS.highrise.hp * 4 });
    addBuilding(sim, town, 'temple', C - 40 * M, C, 0, { site: { wood: 0, ore: 0, work: 0 } });
    expect(parts().buildings).toBe(300 + 160);
  });
  it('roads once and for good, not for decoration', () => {
    const { sim, town, parts } = plain(), b = addBuilding(sim, town, 'villa', C + 20 * M, C, 0);
    addBuilding(sim, town, 'column', C + 26 * M, C, 0);
    expect(parts().roads).toBe(0);
    sim.command({ type: 'road', god: 0, x0: C + 12 * M, z0: C + 7 * M, x1: C + 28 * M, z1: C + 7 * M });
    expect(parts().roads).toBe(22);
    sim.command({ type: 'unroad', god: 0, x: C + 20 * M, z: C + 7 * M, r: 20 * M });
    expect([parts().roads, b.road]).toEqual([22, 1]);
  });
  it('trees beside buildings, places to live, homeless adults', () => {
    const { sim, town, parts } = plain();
    addBuilding(sim, town, 'villa', C + 20 * M, C, 0);
    addBuilding(sim, town, 'villa', C + 32 * M, C, 0);
    const tree = (x, size = 1000) => sim.add({ kind: 'tree', x, z: C, rot: 0, species: 'oak', size });
    tree(C + 26 * M); tree(C + 39 * M); tree(C + 60 * M); tree(C + 37 * M, 100);
    const p = parts();
    expect([p.trees, p.people]).toEqual([40, 5 * 20]); // each villa gives the other one more place
    const other = plain();
    for (let i = 0; i < 3; i++) addPerson(other.sim, other.town, C, C + 9 * M, { days: 8 });
    addPerson(other.sim, other.town, C, C + 9 * M, { days: 1 });
    expect(other.parts().homeless).toBe(-54);
  });
  it('heights are beautiful, hollows are not', () => {
    const { sim } = plain(), flat = placeAt(sim, 'villa', C + 50 * M, C);
    hill(sim, C + 50 * M, C, 60 * M, 14 * M);
    hill(sim, C - 60 * M, C, 60 * M, -4500);
    const [up, down] = [placeAt(sim, 'villa', C + 50 * M, C), placeAt(sim, 'villa', C - 60 * M, C)];
    expect(up).toBeGreaterThan(120); expect(up).toBeLessThanOrEqual(200);
    expect(flat).toBeLessThan(60); expect(down).toBeLessThan(0);
    expect([placeAt(sim, 'wall', C + 50 * M, C), placeAt(sim, 'lamp', C + 50 * M, C)]).toEqual([0, Math.trunc(up / 4)]);
  });
  it('no repetition counts less than 45 percent, homes hardly lose anything', () => {
    const { sim, town, parts } = plain();
    for (let i = 0; i < 6; i++) addBuilding(sim, town, 'column', C - 30 * M + i * 6 * M, C + 40 * M);
    for (let i = 0; i < 10; i++) addBuilding(sim, town, 'lamp', C - 30 * M + i * 6 * M, C + 50 * M);
    const n = parts().buildings;
    for (let i = 0; i < 2; i++) addBuilding(sim, town, 'lamp', C - 30 * M + i * 6 * M, C + 60 * M);
    expect(parts().buildings - n).toBe(2 * 40 * 450 / 1000);
    const homes = plain();
    for (let i = 0; i < 8; i++) addBuilding(homes.sim, homes.town, 'villa', C - 60 * M + i * 16 * M, C + 40 * M);
    expect(homes.parts().buildings).toBeGreaterThanOrEqual(300 + 8 * 40 * 0.94);
  });
  it('the name of the god: 40 points per percent, for good and for evil, and never less than nothing', () => {
    const { sim, town, parts } = plain();
    addBuilding(sim, town, 'temple', C, C + 50 * M);
    const at = (n) => { sim.gods[0].alignment = n; const p = parts(); return [p.fame, impressOf(sim, town).total - bareOf(sim, town)]; };
    expect(at(0)).toEqual([0, 0]);
    expect(at(250)).toEqual([1000, 1000]);
    expect(at(1000)).toEqual([4000, 4000]);
    const bare = bareOf(sim, town);
    sim.land = 'skirmish';
    expect(at(-1000)[0]).toBe(-4000);
    expect([impressOf(sim, town).total, bareOf(sim, town)]).toEqual([0, bare]);
    // In the campaign an evil name costs a quarter, a good one is worth as much
    sim.land = 'fjell';
    expect(at(-1000)[0]).toBe(-1000);
    expect(at(1000)[0]).toBe(4000);
  });
  it('a closed wall adds a tenth, gates included, as long as nothing stands outside', () => {
    const { sim, town, parts } = plain(), r = 40 * M, t = 1024;
    addBuilding(sim, town, 'temple', C, C + 22 * M);
    let last = null;
    for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) { addBuilding(sim, town, 'wall', C + k * 10 * M, C + s * r); last = addBuilding(sim, town, 'wall', C + s * r, C + k * 10 * M, t); }
    const p = parts(), rest = Object.entries(p).reduce((n, [k, v]) => (k === 'wall' || k === 'fame' ? n : n + v), 0);
    expect(p.wall).toBe(Math.trunc(rest / 10));
    // A gate in place of a piece
    sim.remove(last);
    expect(parts().wall).toBe(0);
    addBuilding(sim, town, 'gate', last.x, last.z, t);
    expect(parts().wall).toBeGreaterThan(0);
    const out = addBuilding(sim, town, 'lamp', C + 70 * M, C);
    expect(parts().wall).toBe(0);
    sim.remove(out);
    expect(parts().wall).toBeGreaterThan(0);
  });
  it('the preview promises what comes', () => {
    const { sim, town, parts } = plain();
    addBuilding(sim, town, 'temple', C, C + 50 * M);
    sim.gods[0].unlocked.push('temple');
    const before = parts(), was = impressOf(sim, town).total, v = previewImpress(sim, 0, 'temple', C, C - 40 * M, 0);
    expect([v.base, before.buildings]).toEqual([910, 1600]);
    addBuilding(sim, town, 'temple', C, C - 40 * M);
    parts();
    expect(impressOf(sim, town).total - was).toBe(v.base + v.place + v.road + v.trees);
  });
});
