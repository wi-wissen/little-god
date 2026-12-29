// Nobody walks through anybody: creature, big things, people, animals (src/sim/avoid.js, dodge() in nav.js) and in the picture (render/near/apart.js).
import { describe, expect, it } from 'vitest';
import { playLand1 } from '../../scripts/play/land1.js';
import { Apart } from '../../src/render/near/apart.js';
import { AVOID } from '../../src/sim/data/nav.js';
import { M, dist, icos, isin, TRIG } from '../../src/sim/fixed.js';
import { walk, walkTo, walkable } from '../../src/sim/nav.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { radiusOf } from '../../src/sim/size.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { addRelic, relicOf } from '../../src/sim/systems/relics.js';
import { addPerson, addTown } from '../../src/sim/town.js';
import { nonIntegers } from './integerGuard.js';

const C = 256 * M;
/** Flat ground 5 m above the sea with a town far away and a creature that does what it is told */
function world(grow = 0, x = C, z = C) {
  const sim = new Sim();
  for (const e of [...sim.entities.values()]) sim.remove(e);
  sim.terrain.heights.fill(5000); sim.terrain.version++;
  sim.cache.influence = null;
  const town = addTown(sim, { god: 0, x: 60 * M, z: 60 * M }), c = addCreature(sim, { x, z, grow });
  c.trust = 1000;
  return { sim, town, c };
}
/** Water between the points x0 … x1, z0 … z1 (metres, even) */
function flood(sim, x0, z0, x1, z1) { for (let j = z0 / 2; j <= z1 / 2; j++) for (let i = x0 / 2; i <= x1 / 2; i++) sim.terrain.heights[j * 257 + i] = -2000; sim.terrain.version++; }
const person = (sim, town, x, z) => Object.assign(addPerson(sim, town, x, z, { days: 8, sex: 0 }), { act: 'wait', until: 1e9 });
/** From the middle of a creature to the edge of a table, negative inside */
function toTable(c, t) {
  const s = isin(t.rot) / TRIG, k = icos(t.rot) / TRIG, dx = c.x - t.x, dz = c.z - t.z, [l, w, more] = AVOID.relics.table;
  const u = Math.abs(dx * k - dz * s) - l - more * (t.stage ?? 0), v = Math.abs(dx * s + dz * k) - w;
  return u < 0 && v < 0 ? Math.max(u, v) : Math.hypot(Math.max(u, 0), Math.max(v, 0));
}
/** It goes there; each(): after every tick. @returns {{ ticks: number, way: number, turned: number }} */
function send(sim, c, x, z, each, most = 1200) {
  sim.command({ type: 'creatureGo', god: 0, x, z });
  let ticks = 0, way = 0, turned = 0;
  do {
    const { x: x0, z: z0, rot } = c;
    sim.step(); ticks++;
    way += dist(x0, z0, c.x, c.z);
    if (x0 !== c.x || z0 !== c.z) turned += Math.abs(((c.rot - rot + 6144) % 4096) - 2048);
    each?.();
  } while (dist(c.x, c.z, x, z) > 1500 && ticks < most);
  return { ticks, way, turned };
}

describe('the creature and big things', () => {
  for (const grow of [0, 500, 1000]) it(`goes around the table, also when it stands elsewhere (size ${grow})`, () => {
    const { sim, c } = world(grow), t = addRelic(sim, 'table', C, C + 20 * M), r = radiusOf(c);
    let gap = 1e9;
    const watch = () => { gap = Math.min(gap, toTable(c, t)); };
    for (const [x, z, rot, stage] of [[C, C + 20 * M, 0, 0], [C + 700, C + 22 * M, 700, 1], [C - 300, C + 18 * M, 1024, 3]]) {
      sim.move(t, x, z); t.rot = rot; t.stage = stage;
      for (const to of [C + 40 * M, C]) { const w = send(sim, c, C, to, watch); expect(w.ticks).toBeLessThan(1200); expect(w.way).toBeLessThan(62 * M); }
    }
    expect(gap).toBeGreaterThan(r * 0.9);
  });
  it('sent to a place at the table it stops beside it, and one on which a table was set down walks out', () => {
    const { sim, c } = world(300), t = addRelic(sim, 'table', C, C + 20 * M);
    sim.command({ type: 'creatureGo', god: 0, x: C, z: C + 20 * M }); sim.run(250);
    expect(toTable(c, t)).toBeGreaterThan(radiusOf(c) * 0.9);
    sim.move(t, c.x, c.z);
    expect(send(sim, c, C, C + 40 * M).ticks).toBeLessThan(400);
    expect(toTable(c, t)).toBeGreaterThan(radiusOf(c));
  });
  it('goes around rocks and thick trees, and gets through a dense wood', () => {
    const { sim, c } = world(200), rock = sim.add({ kind: 'rock', x: C, z: C + 12 * M, rot: 0, size: 1600, ore: 0 }), tree = sim.add({ kind: 'tree', x: C + 200, z: C + 26 * M, rot: 0, species: 'oak', size: 1000 });
    let a = 1e9, b = 1e9;
    send(sim, c, C, C + 40 * M, () => { a = Math.min(a, dist(c.x, c.z, rock.x, rock.z)); b = Math.min(b, dist(c.x, c.z, tree.x, tree.z)); });
    expect(a).toBeGreaterThan(1440 + radiusOf(c) * 0.9); expect(b).toBeGreaterThan(AVOID.trunk + radiusOf(c) * 0.9);
    const big = world(1000);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) big.sim.add({ kind: 'tree', x: C - 16 * M + i * 3 * M + (j % 2) * M, z: C + 8 * M + j * 3 * M, rot: 0, species: 'oak', size: 1000 });
    const w = send(big.sim, big.c, C, C + 44 * M);
    expect(w.ticks).toBeLessThan(400); expect(w.way).toBeLessThan(80 * M);
  });
});

describe('the creature and the others', () => {
  for (const grow of [0, 500, 1000]) it(`goes past people who stand about, without a detour worth mentioning (size ${grow})`, () => {
    const { sim, town, c } = world(grow), r = radiusOf(c), folk = [];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) folk.push(person(sim, town, C - 16 * M + i * 8 * M + j * 700, C + 12 * M + j * 9 * M));
    let least = 1e9;
    const w = send(sim, c, C, C + 42 * M, () => { for (const p of folk) least = Math.min(least, dist(c.x, c.z, p.x, p.z)); });
    expect(w.ticks).toBeLessThan(400); expect(w.way).toBeLessThan(52 * M); expect(w.turned).toBeLessThan(3 * 4096);
    expect(least).toBeGreaterThan(r);
  });
  it('a dense crowd steps aside, nobody is walked over for long', () => {
    const { sim, town, c } = world(400), r = radiusOf(c), folk = Array.from({ length: 60 }, (_, i) => person(sim, town, C - 5 * M + (i % 10) * M, C + 10 * M + Math.trunc(i / 10) * M));
    let inside = 0;
    expect(send(sim, c, C, C + 30 * M, () => { for (const p of folk) if (dist(c.x, c.z, p.x, p.z) < r * 0.7) inside++; }).ticks).toBeLessThan(300);
    expect(inside).toBeLessThan(60);
  });
  for (const grow of [0, 1000]) it(`people and animals walk around one that rests, and arrive (size ${grow})`, () => {
    const { sim, town, c } = world(grow), r = radiusOf(c), sheep = sim.add({ kind: 'animal', species: 'sheep', x: C + 500, z: C - 12 * M, rot: 0, path: null }), walkers = [sheep, ...[-2, -1, 0, 1, 2].map((k) => person(sim, town, C + k * 900, C - 12 * M))];
    c.act = 'sleep';
    for (const e of walkers) {
      const from = e.x, body = AVOID.body[e.kind];
      expect(walkTo(sim, e, 2 * C - from, C + 12 * M)).toBe(true);
      let n = 0, way = 0, state = 'moving';
      while (state === 'moving' && n++ < 400) { const { x, z } = e; state = walk(sim, e, 140); way += dist(x, z, e.x, e.z); expect(dist(x, z, e.x, e.z)).toBeLessThanOrEqual(2 * 140 + 2); expect(dist(e.x, e.z, c.x, c.z)).toBeGreaterThan(r + body - 60); }
      expect([state, e.x, e.z]).toEqual(['there', 2 * C - from, C + 12 * M]); expect(way).toBeLessThan(24 * M + 4 * r);
    }
  });
  it('whoever wants to go where it rests stops beside it, and past it in a narrow place somebody gets through', () => {
    const { sim, town, c } = world(1000), p = person(sim, town, C, C - 12 * M), go = () => { let n = 0; while (walk(sim, p, 140) === 'moving' && n < 600) n++; return n; };
    walkTo(sim, p, C + 300, C + 300); expect(go()).toBeLessThan(120);
    expect(dist(p.x, p.z, c.x, c.z)).toBeGreaterThan(radiusOf(c));
    // A neck of land between two waters, not wider than the creature that lies there
    flood(sim, 230, 240, 252, 272); flood(sim, 260, 240, 282, 272);
    expect(walkable(sim, C, C)).toBe(true);
    sim.move(p, C, C - 12 * M); expect(walkTo(sim, p, C, C + 12 * M)).toBe(true);
    expect(go()).toBeLessThan(400); expect([p.x, p.z]).toEqual([C, C + 12 * M]);
    // It comes through as well, with people in the way
    for (let i = 0; i < 4; i++) person(sim, town, C - M + (i % 2) * M, C + 4 * M + i * M);
    expect(send(sim, c, C, C + 30 * M).ticks).toBeLessThan(400);
  });
});

/** One game with the test player; every tick is looked at. */
const game = async (evil) => {
  let sim = null, atTable = 0, inside = 0, stuck = 0, before = 0, after = 0;
  const met = new Set(), was = new Map(), apart = new Apart(() => true), on = (e) => e.heldBy === undefined && !e.fly && !e.door && e.y === undefined;
  await playLand1({ evil, limit: 6000, onStep(s) {
    sim = s;
    const c = [...s.all('creature')][0], t = relicOf(s, 'table'), folk = [...s.all('person')].filter(on);
    if (c && on(c)) {
      const r = radiusOf(c);
      if (t && on(t) && toTable(c, t) < r * 0.8) atTable++;
      if (c.act !== 'duel') for (const p of s.near(c.x, c.z, r, 'person')) if (on(p) && p.id !== c.target) { inside++; met.add(p.id); }
    }
    // On the way to one and the same place for five seconds and still on the same metre
    for (const p of folk) {
      const to = p.path?.slice(-2).join();
      let o = was.get(p.id);
      if (!o || !to || o.to !== to || dist(o.x, o.z, p.x, p.z) > M) was.set(p.id, o = { x: p.x, z: p.z, at: s.tick, to });
      if (s.tick - o.at === 50) stuck++;
    }
    const list = folk.map((p) => ({ id: p.id, x: p.x / M, z: p.z / M, may: p.job !== 'soldier' && p.act !== 'flee' && p.act !== 'down' }));
    apart.step(list);
    const at = list.map((p) => { let o = null; for (let i = 0; i < 6; i++) o = apart.at(p.id, 1 / 60); return [p.x, p.z, p.x + (o?.x ?? 0), p.z + (o?.z ?? 0)]; });
    at.forEach((p, i) => { for (let j = 0; j < i; j++) { const q = at[j]; if (Math.abs(p[0] - q[0]) > 2 || Math.abs(p[1] - q[1]) > 2) continue; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.25) before++; if (Math.hypot(p[2] - q[2], p[3] - q[3]) < 0.25) after++; } });
  } });
  return { sim, atTable, inside, met: met.size, stuck, before, after };
};

describe('ten minutes in land 1', () => {
  for (const evil of [false, true]) it(`${evil ? 'evil' : 'good'}: no creature in the table, hardly anybody in the creature, in the picture hardly anybody in somebody else, nobody stuck, whole numbers`, async () => {
    const g = await game(evil);
    expect(g.atTable).toBe(0); expect(g.inside).toBeLessThan(20); expect(g.met).toBeLessThan(4);
    expect(g.stuck).toBe(0);
    expect(g.before).toBeGreaterThan(500); expect(g.after).toBeLessThan(g.before * 0.1);
    expect(nonIntegers(g.sim)).toEqual([]);
  }, 120_000);
  it('the same start leads to the same course, also after saving in the middle of it', () => {
    const make = () => {
      const sim = new Sim({ land: 'city', seed: 3, options: { grow: 600 } }), c = [...sim.all('creature')][0];
      addRelic(sim, 'table', c.x - 14 * M, c.z).rot = 700;
      sim.command({ type: 'creatureGo', god: 0, x: c.x - 34 * M, z: c.z });
      return sim;
    };
    const a = make(), b = make();
    let copy = null, turned = 0;
    for (let i = 0; i < 1200; i++) {
      a.step(); b.step(); copy?.step();
      const c = [...a.all('creature')][0];
      if (c.aside || c.veer || [...a.all('person')].some((p) => p.aside)) turned++;
      if (!copy && c.aside && i > 20) copy = loadGame(JSON.parse(JSON.stringify(saveGame(a))));
      if (i % 50 === 0) expect(b.hash()).toBe(a.hash());
    }
    expect(turned).toBeGreaterThan(10); expect(copy?.hash()).toBe(a.hash());
  });
});
