// Editing: ground, things, the way back; what is shown while building; the checks.
import { describe, expect, it } from 'vitest';
import { TRIG } from '../../../src/sim/fixed.js';
import { GRID, STEP, Terrain } from '../../../src/sim/terrain.js';
import { navGrid } from '../../../src/sim/navgrid.js';
import { check, mayTry } from '../../../src/sim/editor/check.js';
import { History, change, clear, homeOf, move, nameFrom, place, remove, sow, thingOf, turn } from '../../../src/sim/editor/edit.js';
import { PAINTS, Stroke } from '../../../src/sim/editor/ground.js';
import { PLANS, SIZES, footprints, planOf } from '../../../src/sim/editor/plans.js';
import { Show } from '../../../src/sim/editor/show.js';
import { startWorld } from '../../../src/sim/editor/starts.js';
import { PAINT, emptyWorld, gridsOf, hashOf, writeWorld } from '../../../src/sim/editor/world.js';
import { overlaps } from '../../../src/sim/work/shape.js';
import { M, simOf } from './helper.js';

const C = 256 * M, at = (x, z) => (z / (2 * M)) * GRID + x / (2 * M);
const field = (h = 6 * M) => { const world = emptyWorld(), grids = gridsOf(world); grids.heights.fill(h); return { world, grids }; };
/** Land west of x = 256 m, sea east of it, with a wall of rock between them */
function coast() { const s = field(9 * M); for (let k = 0; k < s.grids.heights.length; k++) if (k % GRID > 128) s.grids.heights[k] = -9 * M; return s; }

describe('ground', () => {
  it('raise and lower: most in the middle, nothing outside, never beyond the limits', () => {
    const { grids } = field(), s = new Stroke(grids);
    s.raise({ x: C, z: C, r: 20 * M, amount: 3 * M });
    expect([grids.heights[at(C, C)], grids.heights[at(C + 20 * M, C)]]).toEqual([9 * M, 6 * M]);
    expect(grids.heights[at(C + 10 * M, C)]).toBe(7500);
    for (let i = 0; i < 99; i++) s.raise({ x: C, z: C, r: 20 * M, amount: 3 * M });
    expect(grids.heights[at(C, C)]).toBe(80 * M);
    for (let i = 0; i < 99; i++) s.raise({ x: C, z: C, r: 20 * M, amount: -3 * M });
    expect(grids.heights[at(C, C)]).toBe(-30 * M);
    for (const x of [0, 512 * M]) s.raise({ x, z: x, r: 40 * M, amount: M }); // at the corners of the land
  });
  it('new land: flat meadow and a beach out of the sea, hills stay, strokes join', () => {
    const { grids } = field(), s = new Stroke(grids), h = (dx) => grids.heights[at(C + dx * M, C)];
    grids.heights.fill(-12 * M); grids.heights[at(C, C)] = 30 * M;
    s.land({ x: C, z: C, r: 40 * M, amount: M });
    expect([h(0), h(10), h(40)]).toEqual([30 * M, -11 * M, -12 * M]);
    for (let i = 0; i < 30; i++) { s.land({ x: C, z: C, r: 40 * M, amount: M }); s.land({ x: C + 40 * M, z: C, r: 40 * M, amount: M }); }
    for (const dx of [-20, 10, 20, 30, 60]) expect(h(dx), dx).toBeGreaterThan(2 * M);
    expect(Math.abs(h(10) - h(-10))).toBeLessThan(M);
    expect(h(-30)).toBeGreaterThan(0); expect(h(-30)).toBeLessThan(1500); expect(h(-36)).toBeLessThan(0);
  });
  it('smooth takes the edge off, level makes a place even', () => {
    const { grids } = field(), s = new Stroke(grids), peak = at(C, C);
    grids.heights[peak] = 20 * M;
    s.smooth({ x: C, z: C, r: 12 * M, amount: 1000 });
    expect(grids.heights[peak]).toBeLessThan(8 * M);
    s.raise({ x: C, z: C, r: 30 * M, amount: 12 * M });
    for (let i = 0; i < 30; i++) s.level({ x: C, z: C, r: 24 * M, y: 7 * M, amount: 400 });
    for (const d of [0, 4, 8]) expect(Math.abs(grids.heights[at(C + d * M, C)] - 7 * M)).toBeLessThan(40);
  });
  it('shore: a wall of rock becomes a beach, the water line stays', () => {
    const { grids } = coast(), s = new Stroke(grids), wet = grids.heights.map((h) => (h < 0 ? 1 : 0));
    for (let i = 0; i < 40; i++) s.shore({ x: C, z: C, r: 30 * M, amount: 500 });
    const row = [-12, -8, -4, -2, 0, 2, 4, 8, 12].map((d) => grids.heights[at(C + d * M, C)]);
    expect(row).toEqual([...row].sort((a, b) => b - a));
    for (let i = 1; i < row.length; i++) expect(row[i - 1] - row[i]).toBeLessThan(700);
    expect(grids.heights.map((h) => (h < 0 ? 1 : 0))).toEqual(wet);
    const inland = field();
    new Stroke(inland.grids).shore({ x: C, z: C, r: 30 * M, amount: 500 });
    expect(inland.grids.heights.every((h) => h === 6 * M)).toBe(true);
  });
  it('river: water all along, banks one can stand on, drawn twice it stays the same', () => {
    const { grids } = field(18 * M), line = { points: [[180 * M, 200 * M], [320 * M, 300 * M]], r: 6 * M };
    new Stroke(grids).river(line);
    const t = new Terrain();
    t.heights = grids.heights;
    for (let k = 0; k <= 10; k++) expect(t.isWater(180 * M + k * 14 * M, 200 * M + k * 10 * M)).toBe(true);
    expect(t.heightAt(250 * M + 60 * M, 250 * M - 84 * M)).toBe(18 * M);
    for (const d of [8, 14, 20, 30, 40]) expect(t.slopeAt(250 * M + Math.round(d * 581), 250 * M - Math.round(d * 814))).toBeLessThan(1000);
    const before = grids.heights.slice();
    new Stroke(grids).river(line);
    let most = 0;
    for (let k = 0; k < before.length; k++) most = Math.max(most, Math.abs(before[k] - grids.heights[k]));
    expect(most).toBeLessThan(6 * M);
  });
  it('a dry riverbed cuts through high ground and leaves an existing stream open', () => {
    const { grids } = field(), s = new Stroke(grids);
    s.river({ points: [[C, C - 50 * M], [C, C + 50 * M]], r: 6 * M });
    const depth = grids.heights[at(C, C)];
    s.river({ points: [[C - 50 * M, C], [C + 50 * M, C]], r: 6 * M, dry: true });
    const bed = grids.heights[at(C + 30 * M, C)];
    expect(bed).toBeGreaterThan(400); // above wave run-up
    expect(bed).toBeLessThan(1000); // bare sand
    expect(grids.heights[at(C + 30 * M, C + 8 * M)]).toBeGreaterThan(bed);
    expect(grids.heights[at(C, C)]).toBe(depth);
    expect(depth).toBeLessThan(0);
  });
  it('paint: roads, paths and nothing', () => {
    const { grids } = field(), s = new Stroke(grids), cell = 256 * PAINT + 250;
    s.paint({ points: [[240 * M, C], [260 * M, C]], r: 1500, value: PAINTS.road });
    expect(grids.paint[cell]).toBe(2);
    s.paint({ points: [[250 * M, C]], r: 3 * M, value: PAINTS.none });
    expect(grids.paint[cell]).toBe(0);
    s.paint({ points: [[-20 * M, -20 * M], [10 * M, 10 * M]], r: 2 * M, value: PAINTS.path });
    expect(grids.paint[0]).toBe(1);
  });
  it('a stroke without effect leaves nothing to take back', () => {
    const { grids } = field(), s = new Stroke(grids);
    s.raise({ x: C, z: C, r: 9 * M, amount: M }); s.raise({ x: C, z: C, r: 9 * M, amount: -M });
    expect(s.end()).toBeNull();
  });
});

describe('things', () => {
  it('place fills in what is missing; there is one own town', () => {
    let { world } = field();
    const own = place(world, { kind: 'town', god: 0, x: 200_040, z: C });
    expect(thingOf(own.world, own.id)).toMatchObject({ name: 'home', x: 200_000, n: 24, size: 'medium' });
    const again = place(own.world, { kind: 'town', god: 0, x: 300 * M, z: C });
    expect([again.id, again.world.things.length, homeOf(again.world).x]).toEqual([own.id, 1, 300 * M]);
    world = again.world;
    const names = [];
    for (let i = 0; i < 4; i++) { const p = place(world, { kind: 'town', x: (60 + i * 80) * M, z: 100 * M }); world = p.world; names.push(thingOf(world, p.id).name); }
    expect(new Set(names).size).toBe(4);
    for (let i = 0; i < 3; i++) world = place(world, { kind: 'town', god: 1, x: (60 + i * 80) * M, z: 420 * M }).world;
    expect(world.things.filter((t) => t.god > 0).map((t) => t.god)).toEqual([1, 2, 3]);
    expect(place(world, { kind: 'town', god: 1, x: C, z: 330 * M })).toMatchObject({ code: 'rivals', world });
    const a = place(world, { kind: 'place', x: C, z: C }), b = place(a.world, { kind: 'place', x: C, z: C });
    expect([thingOf(a.world, a.id).name, thingOf(b.world, b.id).name]).toEqual(['place', 'place2']);
  });
  it('move, turn, change, remove; the old world stays as it was', () => {
    const start = place(field().world, { kind: 'town', x: C, z: C, size: 'small' }), { world, id } = start, text = JSON.stringify(world);
    const moved = move(world, id, 300_020, 10), turned = turn(turn(world, id, 4000), id, 200), large = change(world, id, { size: 'large' });
    expect([thingOf(moved, id).x, thingOf(moved, id).z, thingOf(turned, id).rot]).toEqual([300_000, 0, 104]);
    expect(thingOf(large, id)).toMatchObject({ size: 'large', n: 24 });
    expect(thingOf(change(large, id, { n: 9 }), id)).toMatchObject({ size: 'large', n: 9 });
    expect(remove(world, [id]).things).toEqual([]);
    expect([move(world, id, C, C), turn(world, id, 0), change(world, id, { n: 8 }), remove(world, [99]), move(world, 99, 1, 1)].every((w) => w === world)).toBe(true);
    expect(JSON.stringify(world)).toBe(text);
    expect(() => change(world, id, { people: 'nobody' })).toThrow();
    const tree = place(world, { kind: 'tree', x: 100 * M, z: 100 * M });
    expect(turn(tree.world, tree.id, 100)).toBe(tree.world);
  });
  it('a town that is put down or moved clears its ground', () => {
    let { world } = field();
    for (let i = 0; i < 40; i++) world = place(world, { kind: 'tree', x: C + (i % 8) * 6 * M - 24 * M, z: C + Math.trunc(i / 8) * 6 * M - 15 * M }).world;
    const town = place(world, { kind: 'town', x: C, z: C }), left = town.world.things.filter((t) => t.kind === 'tree');
    expect(left.length).toBeGreaterThan(5); expect(left.length).toBeLessThan(30);
    expect(move(town.world, town.id, C + 12 * M, C).things.length).toBeLessThan(town.world.things.length);
  });
  it('sow and clear', () => {
    const world = place(field().world, { kind: 'town', x: C, z: C }).world, grown = sow(world, { kind: 'tree', species: 'pine', x: C, z: C + 30 * M, r: 30 * M, n: 40 }, () => 6 * M), trees = grown.things.filter((t) => t.kind === 'tree');
    expect(trees.length).toBeGreaterThan(20); expect(trees.length).toBeLessThanOrEqual(40);
    for (const t of trees) for (const o of trees) if (t !== o) expect(Math.hypot(t.x - o.x, t.z - o.z)).toBeGreaterThanOrEqual(3200);
    expect(sow(world, { kind: 'rock', x: C, z: C, r: 30 * M, n: 9 }, () => -M)).toBe(world);
    expect(clear(grown, C, C + 30 * M, 60 * M).things).toHaveLength(1);
  });
  it('names', () => {
    expect(['Alter Hain', ' Süße Bucht!', '7 Eichen', 'Öde', '???', 'a'.repeat(50)].map(nameFrom)).toEqual(['Alter_Hain', 'Suesse_Bucht', 'Eichen', 'Oede', '', 'a'.repeat(30)]);
  });
  it('no plan stands in its own way, however it is turned', () => {
    for (const [role, sizes] of Object.entries(PLANS)) for (const size of SIZES) for (let rot = 0; rot < 4096; rot += 256) {
      const prints = footprints({ god: role === 'god' ? 0 : -1, size, rot, x: C, z: C });
      expect(sizes[size]).toBeTruthy();
      for (let a = 0; a < prints.length; a++) for (let b = a + 1; b < prints.length; b++) expect(overlaps(prints[a], prints[b]), `${role} ${size} ${rot} ${prints[a].type} ${prints[b].type}`).toBe(false);
    }
    expect(planOf({ god: 2, size: 'large' }).people).toBe(40);
  });
});

describe('the way back', () => {
  it('everything can be taken back and done again', () => {
    const state = startWorld('island'), h = new History(state), prints = [], now = () => hashOf(writeWorld(h.world, h.grids));
    const steps = [
      () => { const s = new Stroke(h.grids); s.raise({ x: C, z: C, r: 30 * M, amount: 5 * M }); s.raise({ x: C, z: C, r: 20 * M, amount: 5 * M }); return h.add(h.world, s.end()); },
      () => h.add(place(h.world, { kind: 'town', x: 330 * M, z: C }).world),
      () => { const s = new Stroke(h.grids); s.paint({ points: [[C, C], [330 * M, C]], r: 1500, value: 2 }); return h.add(h.world, s.end()); },
      () => h.add(move(h.world, homeOf(h.world).id, 200 * M, C)),
      () => h.add(remove(h.world, [homeOf(h.world).id])),
      () => h.add({ ...h.world, style: 'black' }),
    ];
    prints.push(now());
    for (const s of steps) { expect(s()).toBe(true); prints.push(now()); }
    expect(new Set(prints).size).toBe(steps.length + 1);
    for (let i = steps.length - 1; i >= 0; i--) { h.undo(); expect(now()).toBe(prints[i]); }
    expect([h.canUndo, h.undo()]).toEqual([false, null]);
    for (let i = 1; i <= steps.length; i++) { h.redo(); expect(now()).toBe(prints[i]); }
    expect(h.redo()).toBeNull();
    h.undo(); h.add(place(h.world, { kind: 'rock', x: C, z: C }).world);
    expect(h.canRedo).toBe(false);
    expect(h.add(h.world)).toBe(false);
  });
  it('keeps only so many steps', () => {
    const h = new History(field(), 5);
    for (let i = 0; i < 12; i++) h.add(place(h.world, { kind: 'rock', x: C + i * M, z: C }).world);
    let n = 0;
    while (h.undo()) n++;
    expect([n, h.world.things.length]).toEqual([5, 7]);
  });
});

describe('shown while building', () => {
  it('follows every change and looks like the game will', () => {
    const state = startWorld('cove'), h = new History(state), show = new Show(h.world, h.grids);
    const same = () => {
      const game = simOf(h), list = (sim, kind, keys) => [...sim.all(kind)].map((e) => keys.map((k) => e[k]).join()).sort();
      expect(show.sim.terrain.heights).toEqual(game.terrain.heights);
      expect(list(show.sim, 'building', ['type', 'x', 'z', 'rot', 'w', 'd'])).toEqual(list(game, 'building', ['type', 'x', 'z', 'rot', 'w', 'd']));
      expect(list(show.sim, 'tree', ['x', 'z', 'species', 'size'])).toEqual(list(game, 'tree', ['x', 'z', 'species', 'size']));
      for (const kind of ['town', 'rock', 'relic', 'creature', 'person']) expect([kind, show.sim.count(kind)]).toEqual([kind, game.count(kind)]);
    };
    same();
    // The picture compares the time: however many changes there are between two pictures, it has to be another one
    const times = new Set(); for (let i = 0; i < 8; i++) { times.add(show.sim.tick); show.poke(); } expect(times.size).toBe(8);
    const rock = place(h.world, { kind: 'rock', x: 250 * M, z: 300 * M });
    h.add(rock.world); show.setWorld(h.world);
    const [entity] = show.shown.get(rock.id).ids;
    h.add(move(h.world, rock.id, 260 * M, 300 * M)); show.setWorld(h.world);
    expect([show.shown.get(rock.id).ids[0], show.sim.get(entity).x, show.thingAt(entity)]).toEqual([entity, 260 * M, rock.id]);
    h.add(place(h.world, { kind: 'town', god: 1, x: 256 * M, z: 256 * M, people: 'ash' }).world); show.setWorld(h.world);
    expect(show.sim.gods.map((g) => g.people)).toEqual(['lindra', 'ash']);
    const s = new Stroke(h.grids); s.raise({ x: homeOf(h.world).x, z: homeOf(h.world).z, r: 40 * M, amount: 6 * M }); h.add(h.world, s.end()); show.ground();
    h.add(turn(h.world, homeOf(h.world).id, 512)); show.setWorld(h.world);
    same();
    while (h.undo()) show.setWorld(h.world);
    expect(show.sim.gods).toHaveLength(1);
    same();
    expect(show.setWorld({ ...h.world, style: 'black' })).toBe(true);
    expect(show.sim.def.look.style).toBe('black');
  });
  it('painted roads reach the map of ways', () => {
    const state = field(), show = new Show(state.world, state.grids), s = new Stroke(state.grids);
    s.paint({ points: [[C, C], [C + 20 * M, C]], r: 1500, value: 2 });
    const before = show.sim.cache.nav.roadVersion;
    show.paint();
    expect(navGrid(show.sim).road[256 * PAINT + 262]).toBe(1);
    expect(show.sim.cache.nav.roadVersion).toBeGreaterThan(before);
    expect(TRIG).toBe(16384); expect(STEP).toBe(2 * M);
  });
});

describe('checks', () => {
  const codes = (world, grids) => check(world, simOf({ world, grids })).map((p) => `${p.level}:${p.code}`).sort();
  it('our own lands are in order', () => {
    for (const from of ['island', 'chance', 'cove', 'beach', 'fjell']) { const { world, grids } = startWorld(from); expect([from, check(world, simOf({ world, grids })).filter((p) => p.level === 'error')]).toEqual([from, []]); }
  });
  it('no own town, town in the water, outside, names twice, one relic twice, towns in each other', () => {
    const { world, grids } = coast(), put = (w, o) => place(w, o).world;
    expect(codes(world, grids)).toEqual(['error:noHome']);
    const home = put(world, { kind: 'town', god: 0, x: 100 * M, z: C });
    expect(codes(home, grids)).toEqual([]);
    expect(codes(put(home, { kind: 'town', x: 400 * M, z: C }), grids)).toEqual(['error:townWet']);
    expect(codes(put(home, { kind: 'town', x: 250 * M, z: C }), grids)).toContain('error:townWet');
    expect(codes(put(home, { kind: 'town', x: 200 * M, z: 10 * M }), grids)).toEqual(['error:outside']);
    expect(codes({ ...home, things: [...home.things, { id: 9, kind: 'rock', size: 1000, x: -5 * M, z: 5 * M }] }, grids)).toEqual(['error:outside']);
    const a = place(home, { kind: 'place', x: 200 * M, z: 100 * M, name: 'home' });
    expect(codes(a.world, grids)).toEqual(['error:twice']);
    expect(mayTry(check(a.world, simOf({ world: change(a.world, a.id, { name: 'elsewhere' }), grids })))).toBe(false);
    expect(codes(put(put(home, { kind: 'relic', relic: 'bowl', x: 200 * M, z: 100 * M }), { kind: 'relic', relic: 'bowl', x: 200 * M, z: 140 * M }), grids)).toEqual(['error:relicTwice']);
    expect(codes(put(home, { kind: 'town', x: 130 * M, z: C }), grids)).toEqual(['error:overlap']);
  });
  it('drowned things and places nobody can walk to are only a warning', () => {
    const { world, grids } = field(), s = new Stroke(grids);
    s.river({ points: [[C, -M], [C, 513 * M]], r: 8 * M });
    let w = place(world, { kind: 'town', god: 0, x: 100 * M, z: C }).world;
    w = place(w, { kind: 'town', x: 400 * M, z: C }).world;
    for (const x of [90, 150]) w = place(w, { kind: 'relic', x: x * M, z: 150 * M }).world;
    for (const x of [420, 440]) w = place(w, { kind: 'place', x: x * M, z: 150 * M }).world;
    expect(codes(w, grids)).toEqual(['warn:unreachable', 'warn:unreachable', 'warn:unreachable']);
    w = place(place(place(place(w, { kind: 'tree', x: C, z: 100 * M }).world, { kind: 'tree', x: C, z: 110 * M }).world, { kind: 'herd', x: C, z: 90 * M }).world, { kind: 'relic', x: C, z: 80 * M }).world;
    const list = check(w, simOf({ world: w, grids }));
    expect(list.map((p) => p.code).sort()).toEqual(['drowned', 'herdWet', 'relicWet', 'unreachable', 'unreachable', 'unreachable']);
    expect(list.find((p) => p.code === 'drowned').params).toEqual({ n: 2 });
    expect(mayTry(list)).toBe(true);
    // A bridge of earth, and the way is free
    const b = new Stroke(grids); for (let i = 0; i < 9; i++) b.level({ x: C, z: C, r: 40 * M, y: 6 * M, amount: 1000 });
    expect(codes(w, grids)).not.toContain('warn:unreachable');
  });
});
