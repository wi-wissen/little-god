import { describe, it, expect } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { M, dist } from '../../src/sim/fixed.js';
import { Rng } from '../../src/sim/rng.js';
import { addTown, addBuilding, addPerson, doorOf } from '../../src/sim/town.js';
import { walkTo, walk, reachable, walkable, doorFree, onRoad, roadCells, trodden } from '../../src/sim/nav.js';
import { cellAt, navGrid, resetNav, footprint } from '../../src/sim/navgrid.js';
import { NAV, TROD } from '../../src/sim/data/nav.js';
import { treadGain } from '../../src/sim/navgrid.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { saveGame, loadGame } from '../../src/sim/serialize.js';
import { DICTS } from '../../src/i18n/index.js';
import { smallTown } from './towns.js';
import { nonIntegers } from './integerGuard.js';
import { cpu } from './cpu.js';

const C = 256 * M, SPEED = 140;
/** Flat ground 5 m above the sea, without a town. */
function world() {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000);
  sim.terrain.version++;
  sim.cache.influence = null; // no border in the tests of the ground
  return sim;
}
/** Give the ground between the points x0 … x1, z0 … z1 (metres, even) a height. */
function lift(sim, x0, z0, x1, z1, y) {
  for (let j = z0 / 2; j <= z1 / 2; j++) for (let i = x0 / 2; i <= x1 / 2; i++) sim.terrain.heights[j * 257 + i] = y;
  sim.terrain.version++;
}
const town = (sim, x = 60 * M, z = 60 * M) => addTown(sim, { god: 0, x, z });
const person = (sim, t, x, z) => addPerson(sim, t, x, z, { days: 8, sex: 0 });
const free = (sim, e) => walkable(sim, e.x, e.z) && !sim.terrain.isWater(e.x, e.z);
function act(sim, ...cmds) {
  for (const c of cmds) sim.command({ god: 0, ...c });
  sim.step();
  return sim.events.filter((e) => e.type === 'reject').map((e) => e.code);
}
/** Walk to the end of the path on free ground only; returns ticks and way. */
function follow(sim, e, speed = SPEED) {
  let ticks = 0, way = 0, state = 'moving';
  while (state === 'moving' && ticks < 20000) {
    const { x, z } = e;
    state = walk(sim, e, speed);
    way += dist(x, z, e.x, e.z);
    ticks++;
    if (!free(sim, e)) throw new Error(`in a wall or water at ${e.x}, ${e.z}`);
  }
  return { ticks, way, state };
}

describe('walking', () => {
  it('goes straight over open ground and arrives exactly', () => {
    const sim = world(), p = person(sim, town(sim), C, C);
    expect(walkTo(sim, p, C + 30100, C + 12345)).toBe(true);
    expect(p.path).toEqual([C + 30100, C + 12345]);
    const r = follow(sim, p);
    expect([r.state, p.x, p.z, p.path]).toEqual(['there', C + 30100, C + 12345, null]);
    expect(r.ticks).toBeLessThan(dist(0, 0, 30100, 12345) / SPEED + 3);
    expect(walk(sim, p, SPEED)).toBe('there');
  });
  it('looks where it goes', () => {
    const sim = world(), p = person(sim, town(sim), C, C);
    walkTo(sim, p, C + 5000, C);
    walk(sim, p, SPEED);
    expect([p.rot, p.x]).toEqual([1024, C + SPEED]);
  });
  it('goes around a building at any angle, close to the shortest way', () => {
    for (const rot of [0, 300, 512, 1500]) {
      const sim = world(), t = town(sim), p = person(sim, t, C - 25 * M, C);
      addBuilding(sim, t, 'temple', C, C, rot);
      expect(walkTo(sim, p, C + 25 * M, C + 1000)).toBe(true);
      const r = follow(sim, p);
      expect(r.state).toBe('there');
      expect(r.way).toBeGreaterThan(50 * M);
      expect(r.way).toBeLessThan(66 * M);
    }
  });
  it('goes around the lake', () => {
    const { sim, town: t } = smallTown(), { lake } = sim.def.places, p = person(sim, t, lake.x + 34 * M, lake.z);
    expect(walkTo(sim, p, lake.x - 34 * M, lake.z)).toBe(true);
    const r = follow(sim, p);
    expect(r.state).toBe('there');
    expect(r.way).toBeGreaterThan(75 * M);
    // Into the water: only to its shore
    expect(walkTo(sim, p, lake.x - 16 * M, lake.z)).toBe(true);
    expect(follow(sim, p).state).toBe('there');
    expect(dist(p.x, p.z, lake.x - 16 * M, lake.z)).toBeLessThan(20 * M);
  });
  it('does not climb a cliff, but uses a ramp', () => {
    const sim = world(), t = town(sim);
    lift(sim, 256, 0, 512, 512, 15000);
    expect(reachable(sim, 200 * M, C, 300 * M, C)).toBe(false);
    for (let i = 0; i <= 10; i++) lift(sim, 256 + 2 * i, 300, 256 + 2 * i, 310, 5000 + 1000 * i);
    const p = person(sim, t, 200 * M, C);
    expect(walkTo(sim, p, 300 * M, C)).toBe(true);
    const r = follow(sim, p);
    expect(r.state).toBe('there');
    expect(r.way).toBeGreaterThan(110 * M);
  });
  it('knows at once that an island cannot be reached', () => {
    const sim = world(), p = person(sim, town(sim), C, C);
    lift(sim, 300, 200, 400, 300, -5000);
    lift(sim, 330, 230, 370, 270, 5000);
    expect(walkable(sim, 350 * M, 250 * M)).toBe(true);
    expect(reachable(sim, C, C, 350 * M, 250 * M)).toBe(false);
    expect([walkTo(sim, p, 350 * M, 250 * M), p.path]).toEqual([false, null]);
    expect(walkTo(sim, p, 9e9, 250 * M)).toBe(false);
    // Near enough counts
    expect(walkTo(sim, p, 332 * M, 250 * M, { near: 40 * M })).toBe(true);
    expect(follow(sim, p).state).toBe('there');
    expect(dist(p.x, p.z, 332 * M, 250 * M)).toBeLessThanOrEqual(40 * M);
  });
  it('reaches the door of every building; a goal inside means the closest place outside', () => {
    let rot = 77;
    for (const type in BUILDINGS) {
      const sim = world(), t = town(sim), b = addBuilding(sim, t, type, C + 300, C - 450, rot = (rot * 7 + 300) % 4096), door = doorOf(b);
      const p = person(sim, t, C - 30 * M, C - 21 * M);
      expect([type, walkable(sim, door.x, door.z)]).toEqual([type, true]);
      expect(walkable(sim, b.x, b.z)).toBe([...NAV.open, ...NAV.through].includes(type));
      expect(walkTo(sim, p, door.x, door.z)).toBe(true);
      expect(follow(sim, p).state).toBe('there');
      expect([p.x, p.z]).toEqual([door.x, door.z]);
      expect(walkTo(sim, p, b.x, b.z)).toBe(true);
      expect(follow(sim, p).state).toBe('there');
    }
  });
  it('stops within `near`', () => {
    const sim = world(), t = town(sim), b = addBuilding(sim, t, 'house', C, C, 200), p = person(sim, t, C - 20 * M, C + 3 * M);
    for (const [x, z, near] of [[b.x, b.z, 6000], [C + 15 * M, C, 1500]]) {
      expect(walkTo(sim, p, x, z, { near })).toBe(true);
      follow(sim, p);
      expect(dist(p.x, p.z, x, z)).toBeLessThanOrEqual(near);
      expect(dist(p.x, p.z, x, z)).toBeGreaterThan(near - 2200);
    }
    const { x, z } = p;
    expect(walkTo(sim, p, x + 100, z, { near: 500 })).toBe(true);
    expect([walk(sim, p, SPEED), p.x]).toEqual(['there', x]);
  });
});

describe('changes of the map', () => {
  it('a new building stops walkers and pushes people out; when it goes, the place is free', () => {
    const sim = world(), t = town(sim), p = person(sim, t, C - 20 * M, C), q = person(sim, t, C, C);
    sim.step();
    walkTo(sim, p, C + 20 * M, C);
    const b = addBuilding(sim, t, 'house', C, C, 100, { site: { wood: 0, ore: 0, work: 0 } });
    expect(walkable(sim, q.x, q.z)).toBe(false);
    sim.step();
    expect(free(sim, q)).toBe(true);
    expect(dist(q.x, q.z, C, C)).toBeLessThan(6 * M);
    expect(follow(sim, p).state).toBe('stuck');
    expect(p.path).toBe(null);
    walkTo(sim, p, C + 20 * M, C);
    expect(follow(sim, p).state).toBe('there');
    sim.remove(b);
    expect(walkable(sim, C, C)).toBe(true);
  });
  it('nobody stays in a wall or a closed gap', () => {
    const sim = world(), t = town(sim), p = person(sim, t, C, C);
    sim.step();
    // Four walls around p, nobody asks the system to make room
    for (const [x, z, rot] of [[0, -7, 0], [0, 7, 0], [-7, 0, 1024], [7, 0, 1024]]) addBuilding(sim, t, 'amphitheatre', C + x * M + Math.sign(x) * 4 * M, C + z * M + Math.sign(z) * 4 * M, rot);
    const c = navGrid(sim);
    expect(c.sizes[c.region[cellAt(C, C)]]).toBeLessThan(NAV.pocket);
    expect(walkTo(sim, p, C + 60 * M, C)).toBe(true);
    let state = 'moving';
    for (let n = 0; n < 2000 && state === 'moving'; n++) state = walk(sim, p, SPEED);
    expect([state, p.x]).toEqual(['there', C + 60 * M]);
    sim.move(p, C, C);
    sim.step();
    expect(dist(p.x, p.z, C, C)).toBeGreaterThan(8 * M);
  });
  it('knows whether a planned building leaves all doors reachable', () => {
    const sim = world(), t = town(sim), plan = (type, x, z, rot, more) => ({ type, x: C + x * M, z: C + z * M, rot, w: BUILDINGS[type].w, d: BUILDINGS[type].d, ...more });
    const b = addBuilding(sim, t, 'villa', C, C, 0); // door towards +z
    expect(doorFree(sim, b)).toBe(true);
    expect(doorFree(sim, plan('villa', 0, 10, 2048))).toBe(false); // door against door
    expect(doorFree(sim, plan('villa', 0, 10, 0))).toBe(false); // only the neighbour's door is shut
    expect(doorFree(sim, plan('villa', 0, -11, 2048))).toBe(true); // back to back
    expect(doorFree(sim, plan('villa', 9, 0, 3072))).toBe(false); // its own door is in a wall
    expect(doorFree(sim, plan('villa', 10, 0, 3072))).toBe(true); // half a metre is enough to squeeze through
    expect(doorFree(sim, plan('villa', 0, 14, 2048))).toBe(true); // a lane remains
    expect(doorFree(sim, plan('gate', 0, 7, 0))).toBe(true);
    expect(doorFree(sim, plan('field', 0, 22, 0, { w: 36 * M, d: 30 * M }))).toBe(true);
    // A yard closed on three sides must not get its last wall
    for (const x of [-10, 10]) addBuilding(sim, t, 'wall', C + x * M, C + 10 * M, 1024, { w: 26 * M });
    addBuilding(sim, t, 'wall', C, C - 2 * M, 0, { w: 24 * M });
    expect(doorFree(sim, plan('wall', 0, 21, 0, { w: 14 * M }))).toBe(true);
    expect(doorFree(sim, plan('wall', 0, 21, 0, { w: 24 * M }))).toBe(false);
    lift(sim, 290, 240, 310, 270, -4000);
    expect(doorFree(sim, plan('villa', 30, 0, 1024))).toBe(false); // into the water
  });
  it('one walks through gates, roads too, and on fields of any size', () => {
    const sim = world(), t = town(sim), p = person(sim, t, C, C - 15 * M);
    for (const x of [-105, 105]) addBuilding(sim, t, 'wall', C + x * M, C, 0, { w: 200 * M });
    addBuilding(sim, t, 'gate', C, C, 0);
    act(sim, { type: 'road', x0: C, z0: C - 10 * M, x1: C, z1: C + 10 * M });
    expect(onRoad(sim, C, C)).toBe(true);
    addBuilding(sim, t, 'field', C, C + 30 * M, 200, { w: 36 * M, d: 30 * M });
    walkTo(sim, p, C, C + 30 * M);
    expect(follow(sim, p).way).toBeLessThan(47 * M);
    expect(act(sim, { type: 'road', x0: C - 16 * M, z0: C + 30 * M, x1: C, z1: C + 30 * M })).toEqual(['err.road.ground']);
  });
  it('refreshing piece by piece gives the same map as starting afresh', () => {
    const sim = world(), t = town(sim), rng = new Rng(3), types = Object.keys(BUILDINGS);
    const all = [];
    for (let n = 0; n < 40; n++) {
      if (n % 4 === 3) sim.remove(all.splice(rng.int(all.length), 1)[0]);
      else all.push(addBuilding(sim, t, types[rng.int(types.length)], rng.range(200, 300) * M, rng.range(200, 300) * M + 137, rng.int(4096)));
      if (n % 5 === 0) lift(sim, 220 + 2 * rng.int(20), 210, 270, 220 + 2 * rng.int(10), rng.range(-3000, 12000));
      navGrid(sim);
    }
    const a = navGrid(sim, true), copy = [a.open, a.ground, a.cover, a.soft, a.region].map((m) => m.slice());
    resetNav(sim);
    const b = navGrid(sim);
    [b.open, b.ground, b.cover, b.soft, b.region].forEach((m, i) => expect(Buffer.compare(Buffer.from(m.buffer), Buffer.from(copy[i].buffer))).toBe(0));
  });
});

describe('roads', () => {
  const road = (x0, z0, x1, z1) => ({ type: 'road', x0: C + x0 * M, z0: C + z0 * M, x1: C + x1 * M, z1: C + z1 * M });
  it('are drawn, saved and removed', () => {
    const sim = world(), v = sim.cache.nav.roadVersion;
    expect(act(sim, road(0, 0, 40, 20))).toEqual([]);
    expect(sim.cache.nav.roadVersion).toBeGreaterThan(v);
    expect([onRoad(sim, C + 20 * M, C + 10 * M), onRoad(sim, C + 20 * M, C + 16 * M)]).toEqual([true, false]);
    const area = roadCells(sim).reduce((a, b) => a + b, 0);
    expect(area).toBeGreaterThan(115); expect(area).toBeLessThan(155); // 45 m × 3 m = 134
    const twin = loadGame(JSON.parse(JSON.stringify(saveGame(sim))));
    expect(roadCells(twin)).toEqual(roadCells(sim));
    expect(act(sim, { type: 'unroad', x: C + 20 * M, z: C + 10 * M, r: 5 * M })).toEqual([]);
    expect([onRoad(sim, C + 20 * M, C + 10 * M), onRoad(sim, C + 2 * M, C + M)]).toEqual([false, true]);
    expect(nonIntegers(sim.sys.nav)).toEqual([]);
  });
  it('are refused in bad places, with a text for each reason', () => {
    const sim = world(), t = town(sim);
    lift(sim, 280, 240, 300, 270, -4000);
    addBuilding(sim, t, 'house', C, C + 20 * M);
    addBuilding(sim, t, 'field', C - 30 * M, C + 20 * M);
    const codes = act(sim, road(0, 0, 40, 0), road(-10, 20, 10, 20), road(-40, 20, -20, 20), road(0, 0, 0, -61), { ...road(0, 0, 1, 1), x1: -5 },
      { type: 'unroad', x: C, z: C, r: 5 * M }, { type: 'unroad', x: C, z: C, r: 1 }, { type: 'unroad', x: C, z: C });
    expect(codes).toEqual(['ground', 'ground', 'ground', 'long', 'ground', 'none', 'range', 'range'].map((k) => `err.road.${k}`));
    for (const k of codes) for (const l of ['de', 'en']) expect(DICTS[l][k]).toBeTruthy();
    sim.cache.influence = { has: (_g, x) => x < C + 5 * M };
    expect(act(sim, road(0, 0, 10, 0), road(10, 0, 0, 0), { type: 'unroad', x: C + 9 * M, z: C, r: 5 * M })).toEqual(['err.influence', 'err.influence', 'err.influence']);
    expect(sim.sys.nav.roads).toEqual([]);
  });
  it('make way for new buildings', () => {
    const sim = world(), t = town(sim);
    act(sim, road(-20, 0, 20, 0));
    const b = addBuilding(sim, t, 'field', C, C);
    sim.step();
    expect(footprint(b).some((k) => roadCells(sim)[k])).toBe(false);
    expect(onRoad(sim, C + 15 * M, C)).toBe(true);
  });
  it('make people 40 % faster and are worth a detour', () => {
    const sim = world(), p = person(sim, town(sim), C, C + 6 * M);
    walkTo(sim, p, C + 60 * M, C + 6 * M);
    const grass = follow(sim, p).ticks;
    act(sim, road(0, 0, 60, 0));
    sim.move(p, C, C);
    walkTo(sim, p, C + 60 * M, C);
    const direct = follow(sim, p);
    expect(direct.ticks).toBeGreaterThanOrEqual(Math.trunc((grass * 10) / 14));
    expect(direct.ticks).toBeLessThan((grass * 10) / 14 + 4);
    sim.move(p, C, C + 6 * M);
    walkTo(sim, p, C + 60 * M, C + 6 * M);
    const detour = follow(sim, p);
    expect(detour.way).toBeGreaterThan(60 * M);
    expect(detour.ticks).toBeLessThan(grass - 25);
    // Not for a road that leads elsewhere
    walkTo(sim, p, C + 60 * M, C + 40 * M);
    expect(p.path.length).toBe(2);
  });
});

describe('trampled paths', () => {
  it('first quickly, then slowly, and in a large town only where many walk', () => {
    const { step: { person: n }, max, folk } = TROD, after = (steps, people) => { let v = 0; for (let i = 0; i < steps; i++) v = Math.min(max, v + treadGain(n, v, people)); return v; };
    expect(after(5, folk)).toBeGreaterThan(TROD.stages[1]); expect(treadGain(n, 200)).toBeLessThan(treadGain(n, 20)); expect(after(500, folk)).toBe(max);
    expect(after(8, 15)).toBeGreaterThan(after(8, folk)); expect(after(5, 200)).toBeLessThan(TROD.stages[1]); expect(treadGain(1, max - 1, 9999)).toBe(1);
  });
  it('appear where people walk and vanish after days', () => {
    const sim = world(), p = person(sim, town(sim), C, C), v = trodden(sim).version;
    for (let n = 0; n < 40; n++) { walkTo(sim, p, n % 2 ? C : C + 20 * M, C + 500); follow(sim, p); }
    const { cells, size, version } = trodden(sim), k = Math.trunc(C / 2000) * size + Math.trunc((C + 10 * M) / 2000);
    expect(cells[k]).toBeGreaterThanOrEqual(TROD.stages[2]); expect(cells[k]).toBeLessThanOrEqual(TROD.max);
    expect(version).toBeGreaterThan(v);
    expect(Object.keys(sim.sys.nav.trod).length).toBeLessThan(25);
    expect(trodden(loadGame(saveGame(sim))).cells).toEqual(cells);
    const days = (n) => { for (let i = 0; i < n * 8; i++) { sim.tick = TROD.every * (i + 1) - 1; sim.step(); } };
    const full = cells[k]; days(1);
    expect(cells[k]).toBe(full - 8 * TROD.pathFade);
    days(4);
    expect([sim.sys.nav.trod, cells[k]]).toEqual([{}, 0]);
  });
});

/** People wander at random; buildings and roads come and go. */
function wander(sim, t, rng, ticks, each) {
  const at = sim.def.places.town, spot = (r) => rng.range(-r, r) * M;
  sim.cache.influence = null; // roads everywhere
  for (let n = 0; n < ticks; n++) {
    if (n % 100 === 50) for (let tries = 0; tries < 20; tries++) {
      // As the build check: only on free ground and in front of nobody's door. People may stand there.
      const type = ['house', 'well', 'meadow', 'storehouse', 'amphitheatre'][rng.int(5)], { w, d } = BUILDINGS[type];
      const b = { type, x: at.x + spot(50), z: at.z + spot(50), rot: rng.int(4096), w, d }, c = navGrid(sim);
      if (footprint(b).some((k) => !c.open[k]) || !doorFree(sim, b)) continue;
      addBuilding(sim, t, type, b.x, b.z, b.rot);
      break;
    }
    if (n % 400 === 399) sim.remove([...sim.all('building')].at(-2));
    if (n % 60 === 30) { const x = at.x + spot(50), z = at.z + spot(50); sim.command({ type: 'road', god: 0, x0: x, z0: z, x1: x + spot(20), z1: z + spot(20) }); }
    sim.step();
    for (const p of sim.all('person')) {
      if (p.door) continue; // asleep in the house
      if (!p.path && rng.int(8) === 0) { const r = rng.int(6) ? 60 : 200; walkTo(sim, p, at.x + spot(r), at.z + spot(r)); }
      if (p.path) walk(sim, p, SPEED);
    }
    each?.(n);
  }
}

describe('in the long run', () => {
  it('nobody ever stands in water or in a building', () => {
    const { sim, town: t, at } = smallTown({ people: 60, homes: 5 }), bad = [];
    let moved = 0;
    const before = sim.count('building');
    wander(sim, t, new Rng(9), 4000, (n) => { for (const p of sim.all('person')) { if (!p.door && !free(sim, p)) bad.push([n, p.id, p.act, p.x, p.z]); if (dist(p.x, p.z, at.x, at.z) > 40 * M) moved++; } });
    expect(bad).toEqual([]);
    expect(moved).toBeGreaterThan(1000);
    expect(sim.count('building')).toBeGreaterThan(before + 10);
  });
  it('same input, same result, also after saving and loading', () => {
    const a = smallTown({ people: 40 }), b = smallTown({ people: 40 }), ra = new Rng(4), rb = new Rng(4);
    // Up to right after a building was placed, before anybody made room for it
    wander(a.sim, a.town, ra, 451);
    wander(b.sim, b.town, rb, 451);
    const sim = loadGame(JSON.parse(JSON.stringify(saveGame(b.sim))));
    expect(sim.hash()).toBe(a.sim.hash());
    wander(a.sim, a.town, ra, 600);
    wander(sim, sim.get(b.town.id), rb, 600);
    expect(sim.hash()).toBe(a.sim.hash());
    expect(nonIntegers([...sim.entities.values(), sim.sys])).toEqual([]);
  });
  it('is fast enough', () => {
    const { sim, at } = smallTown({ homes: 5 }), rng = new Rng(2);
    const median = (r, least) => {
      const ms = [];
      while (ms.length < 200) {
        const spot = () => ({ x: at.x + rng.range(-r, r) * M, z: at.z + rng.range(-r, r) * M }), a = spot(), b = spot();
        if (dist(a.x, a.z, b.x, b.z) < least || !walkable(sim, a.x, a.z) || !walkable(sim, b.x, b.z) || !reachable(sim, a.x, a.z, b.x, b.z)) continue;
        const from = cpu();
        expect(walkTo(sim, a, b.x, b.z)).toBe(true);
        ms.push(cpu() - from);
      }
      return ms.sort((x, y) => x - y)[100];
    };
    // Really about 0.05 ms in town and 0.4 ms across the land; other programs may be running
    median(40, 30 * M);
    expect(median(40, 30 * M)).toBeLessThan(1);
    expect(median(180, 100 * M)).toBeLessThan(5);
  });
});
