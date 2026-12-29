import { describe, it, expect } from 'vitest';
import { DAY, M, dist, rotate } from '../../src/sim/fixed.js';
import { addTown, addBuilding } from '../../src/sim/town.js';
import { reap, tend } from '../../src/sim/work/fields.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { BUILD, BUILDINGS, fieldWorkers, workOf } from '../../src/sim/data/buildings.js';
import { checkPlace, damage, edgeDist, fertility, overlaps, refundOf } from '../../src/sim/systems/build.js';
import { addHerd } from '../../src/sim/systems/animals.js';
import { impressOf, previewImpress } from '../../src/sim/systems/impress.js';
import { launch } from '../../src/sim/systems/physics.js';
import { DICTS } from '../../src/i18n/index.js';
import { C, disciple, flat, person, pile, rock, tree, units, work } from './workHelper.js';
import { smallTown } from './towns.js';
import { cpu } from './cpu.js';

const order = (sim, building, x, z, rot = 0, size = {}) => { sim.command({ type: 'build', god: 0, building, x, z, rot, ...size }); sim.step(); return sim.events; };
const siteOf = (sim, events) => sim.get(events.find((e) => e.type === 'buildStart').id);
const box = (x, z, w, d, rot = 0) => ({ x, z, w, d, rot });

describe('footprints', () => {
  it('measures the gap between straight and turned rectangles', () => {
    const a = box(0, 0, 4000, 6000);
    expect([overlaps(a, box(4500, 0, 4000, 4000)), overlaps(a, box(3999, 0, 4000, 4000)), overlaps(a, box(4500, 0, 4000, 4000), 600)]).toEqual([false, true, true]);
    // Turned by 45° the corner reaches 2828 mm far
    expect([overlaps(a, box(4900, 0, 4000, 4000, 512)), overlaps(a, box(4800, 0, 4000, 4000, 512))]).toEqual([false, true]);
    // Bounding boxes meet, the shapes do not
    expect(overlaps(box(0, 0, 10000, 1000, 512), box(3000, 3000, 10000, 1000, 512))).toBe(false);
  });
  it('agrees with a search point by point', () => {
    let seed = 5, hits = 0;
    const next = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    for (let k = 0; k < 400; k++) {
      const a = box(0, 0, 2000 + next(8000), 2000 + next(8000), next(4096)), b = box(next(16000) - 8000, next(16000) - 8000, 2000 + next(8000), 2000 + next(8000), next(4096));
      let inside = false, close = false;
      for (let i = 0; i <= 30 && !inside; i++) for (let j = 0; j <= 30; j++) {
        const o = rotate((b.w * i) / 30 - b.w / 2, (b.d * j) / 30 - b.d / 2, b.rot), d = edgeDist(a, b.x + o.x, b.z + o.z);
        if (d === 0) inside = true; else if (d < 400) close = true;
      }
      expect(overlaps(a, b)).toBe(overlaps(b, a));
      if (inside) { hits++; expect(overlaps(a, b, 5)).toBe(true); } else if (!close) expect(overlaps(a, b)).toBe(false);
    }
    expect(hits).toBeGreaterThan(50);
  });
});

describe('placing', () => {
  it('names the reason of a refusal', () => {
    const { sim } = flat(), z = C + 30 * M, at = (type, x = C, zz = z, rot = 0) => checkPlace(sim, 0, type, x, zz, rot);
    expect(at('villa')).toBeNull();
    expect([at('castle'), at('centre'), at('temple'), at('villa', C, C + 10 * M), at('villa', 1000), at('villa', C, z + 0.5)])
      .toEqual(['err.build.type', 'err.build.type', 'err.build.locked', 'err.build.space', 'err.build.water', 'err.number']);
    sim.gods[0].unlocked.push('temple');
    expect(at('temple')).toBeNull();
    const r = rock(sim, C + 3 * M, z);
    expect(at('villa')).toBe('err.build.rock');
    r.heldBy = 0;
    expect(at('villa')).toBeNull();
    for (let i = 0; i < sim.terrain.heights.length; i++) sim.terrain.heights[i] = 5000 + (i % 257) * 800;
    expect(at('villa')).toBe('err.build.slope');
    sim.terrain.heights.fill(-100);
    expect(at('villa')).toBe('err.build.water');
    sim.terrain.heights.fill(5000);
    sim.cache.influence = { has: (_g, x) => x < C };
    expect(at('villa')).toBe('err.build.influence');
    sim.cache.influence = null;
    sim.remove([...sim.all('town')][0]);
    expect(at('villa')).toBe('err.build.town');
    for (const code of ['type', 'locked', 'town', 'slope', 'water', 'space', 'size', 'storey', 'unfinished', 'highest', 'door', 'rock', 'target', 'centre']) expect(DICTS.de[`err.build.${code}`]).toBeTruthy();
    for (const type in BUILDINGS) expect(DICTS.en[`building.${type}`] && DICTS.en[`building.${type}.desc`]).toBeTruthy();
  });
  it('houses stand wall to wall without lifting each other', () => {
    const { sim } = flat();
    const events = order(sim, 'villa', C, C + 40 * M), a = siteOf(sim, events), before = sim.terrain.heightAt(a.x + 4400, a.z);
    for (let i = 0; i < sim.terrain.heights.length; i++) if ((i % 257) * 2000 > a.x + 7000) sim.terrain.heights[i] += 700;
    expect(checkPlace(sim, 0, 'villa', C + 9600, C + 40 * M)).toBeNull();
    const b = siteOf(sim, order(sim, 'villa', C + 9600, C + 40 * M));
    expect(b.site).toEqual({ wood: 0, ore: 0, work: 0 });
    for (const dx of [-4400, 0, 4400]) for (const dz of [-4900, 4900]) expect(sim.terrain.heightAt(a.x + dx, a.z + dz)).toBe(before);
  });
  it('is fast enough for the preview', () => {
    const { sim, at } = smallTown({ homes: 5 });
    checkPlace(sim, 0, 'field', at.x, at.z + 40 * M);
    const t0 = cpu();
    let free = 0;
    for (let i = 0; i < 2000; i++) if (!checkPlace(sim, 0, 'field', at.x + (i % 50) * M, at.z + 30 * M, i)) free++;
    const ms = (cpu() - t0) / 2000;
    console.log(`checkPlace: ${ms.toFixed(3)} ms, ${free} free`);
    expect(ms).toBeLessThan(0.3);
  });
});

describe('sites', () => {
  it('builders fetch material and hammer; life grows with the work', () => {
    const { sim, town } = flat({ stock: { wood: 700 } });
    const b = siteOf(sim, order(sim, 'villa', C, C + 25 * M));
    expect(b.hp).toBe(40);
    for (let i = 0; i < 4; i++) expect(disciple(sim, town, C + (i - 2) * M, C + 31 * M).job).toBe('builder');
    let last = b.hp, built = 0, needed = 0;
    work(sim, 1500, { each: (s) => { expect(b.hp).toBeGreaterThanOrEqual(last); last = b.hp; if (b.site) needed++; built += s.events.filter((e) => e.type === 'built' && e.id === b.id).length; } });
    expect([built, b.site, b.hp, town.stock.wood]).toEqual([1, undefined, 406, 380]);
    // 65 s of work with a full crew, and the fetching
    expect(needed).toBeGreaterThan(640);
    expect(needed).toBeLessThan(1200);
  });
  it('is finished whoever did the work, but nobody works ahead of the material', () => {
    const { sim } = flat(), b = siteOf(sim, order(sim, 'villa', C, C + 40 * M));
    b.site.wood = 160; b.site.work = workOf('villa');
    sim.step();
    expect(b.site.work).toBe(workOf('villa') / 2);
    b.site.wood = 320; b.site.work = workOf('villa');
    sim.step();
    expect([b.site, b.hp]).toEqual([undefined, 406]);
  });
  it('the hand pours straight in and wastes a fifth; what does not fit goes on the ground', () => {
    const { sim, town } = flat(), b = siteOf(sim, order(sim, 'villa', C, C + 40 * M)), h = sim.gods[0].hand;
    let wasted = 0;
    Object.assign(h, { x: b.x + 6 * M, z: b.z, res: 'wood', amount: 500 });
    sim.command({ type: 'pour', god: 0, on: 1 });
    for (let i = 0; i < 12; i++) { sim.step(); for (const e of sim.events) if (e.type === 'wasted') wasted += e.amount; }
    const lying = [...sim.all('pile')].reduce((n, p) => n + p.amount, 0);
    expect([b.site.wood, h.amount, b.site.wood + wasted + lying]).toEqual([320, 0, 500]);
    expect(wasted / (wasted + 320)).toBeGreaterThan(0.19);
    expect(wasted / (wasted + 320)).toBeLessThan(0.21);
    // Into the store nothing is lost
    Object.assign(h, { x: C, z: C + 8 * M, res: 'food', amount: 60 });
    sim.command({ type: 'pour', god: 0, on: 1 });
    sim.run(4);
    expect(town.stock.food).toBe(60);
    town.stock.food = 19990;
    Object.assign(h, { res: 'food', amount: 20 });
    sim.command({ type: 'pour', god: 0, on: 1 });
    sim.run(2);
    expect([town.stock.food, sim.nearest(C, C + 8 * M, 3000, 'pile').amount]).toEqual([20000, 10]);
  });
  it('piles, trees and rocks set down at a store go in', () => {
    const { sim, town } = flat(), drop = (e) => {
      sim.command({ type: 'grab', god: 0, target: e.id });
      sim.command({ type: 'release', god: 0, x: C + 7 * M, y: 5000, z: C, vx: 0, vy: 0, vz: 0 });
      sim.step();
      expect(sim.get(e.id)).toBeUndefined();
    };
    drop(pile(sim, C + 30 * M, C, 'food', 70)); drop(tree(sim, C + 30 * M, C)); drop(rock(sim, C + 30 * M, C));
    expect(town.stock).toEqual({ food: 70, wood: 600, ore: 600 });
  });
  it('trees and piles in the way become material', () => {
    const { sim } = flat(), x = C, z = C + 40 * M;
    tree(sim, x, z); pile(sim, x + M, z, 'ore', 15); pile(sim, x, z - M, 'food', 9); const beside = tree(sim, x + 9 * M, z);
    const before = units(sim, 'wood', [beside.id]) + 600, b = siteOf(sim, order(sim, 'villa', x, z));
    expect(b.site).toEqual({ wood: 320, ore: 0, work: 0 });
    expect([sim.count('tree'), units(sim, 'wood', [beside.id])]).toEqual([1, before]);
    for (const p of sim.all('pile')) expect(edgeDist(b, p.x, p.z)).toBeGreaterThan(0);
  });
  it('without material the builders wait and go on when it comes', () => {
    const { sim, town } = flat({ stock: { wood: 80 } }), b = siteOf(sim, order(sim, 'villa', C, C + 25 * M)), { p } = disciple(sim, town, C, C + 31 * M);
    work(sim, 1500);
    expect([b.site.wood, b.site.work, p.job, p.disciple]).toEqual([80, workOf('villa') / 4, 'builder', 1]);
    town.stock.wood = 300;
    work(sim, 4000);
    expect([b.site, town.stock.wood]).toEqual([undefined, 60]);
  });
});

describe('fields and highrises', () => {
  it('keeps the height map and its version for placed and starting fields, including on reload', () => {
    const { sim, town } = flat(), land = sim.terrain, z = C + 40 * M;
    for (let i = 0; i < land.heights.length; i++) land.heights[i] = 5000 + Math.abs((i % 257) - 128) * 350;
    const before = land.heights.slice(), version = land.version;
    const site = siteOf(sim, order(sim, 'field', C, z, 512, { w: 27000, d: 18000 }));
    expect(site.fert).toBe(fertility(sim, C, z));
    addBuilding(sim, town, 'field', C, C - 40 * M);
    expect(land.version).toBe(version);
    expect(land.heights.every((y, i) => y === before[i])).toBe(true);
    const loaded = loadGame(saveGame(sim));
    expect(loaded.get(site.id).w).toBe(27000);
    expect(loaded.terrain.heights.every((y, i) => y === before[i])).toBe(true);
  });
  it('accepts 268 per mille but rejects 269 even at just one end of the drag', () => {
    const { sim } = flat(), z = C + 40 * M;
    const rise = (slope) => { for (let i = 0; i < sim.terrain.heights.length; i++) sim.terrain.heights[i] = 5000 + Math.max(0, i % 257 - 132) * 2 * slope; };
    const field = (w) => checkPlace(sim, 0, 'field', C, z, 0, w, 12000);
    expect(BUILD.fieldSlope).toBe(268);
    rise(268); expect(field(30000)).toBeNull();
    rise(269); expect(field(12000)).toBeNull(); expect(field(30000)).toBe('err.build.slope');
    expect(checkPlace(sim, 0, 'villa', C + 14000, z)).toBeNull();
    expect(order(sim, 'field', C, z, 0, { w: 30000, d: 12000 }).some((e) => e.type === 'buildStart')).toBe(false);
  });
  it('allows shared sides only between fields and keeps their harvests independent', () => {
    const { sim, town } = flat(), z = C + 40 * M;
    const a = addBuilding(sim, town, 'field', C, z, 0, { w: 24000, d: 12000 });
    const x = C + 6000, end = z + 14000;
    expect(checkPlace(sim, 0, 'field', x, end - 1, 0, 12000, 16000)).toBe('err.build.space');
    expect(checkPlace(sim, 0, 'field', x, end, 0, 12000, 16000)).toBeNull();
    expect(checkPlace(sim, 0, 'villa', C, z - 6000 - BUILDINGS.villa.d / 2)).toBe('err.build.space');
    const b = addBuilding(sim, town, 'field', x, end, 0, { w: 12000, d: 16000, ripe: 300 });
    expect(tend(sim, a, 1000000000, fieldWorkers(a))).toBe(true);
    reap(sim, a, a.crop);
    expect([a.ripe, b.ripe, b.crop]).toEqual([0, 300, undefined]);
  });
  it('fields are drawn in any size within the limits and know their fertility', () => {
    const { sim } = flat(), z = C + 40 * M, b = siteOf(sim, order(sim, 'field', C, z, 0, { w: 30 * M, d: 24 * M }));
    expect([b.w, b.d, fieldWorkers(b), b.fert, b.ripe]).toEqual([30 * M, 24 * M, 25, fertility(sim, C, z), 0]);
    expect([checkPlace(sim, 0, 'field', C, C - 60 * M, 0, 7999, 9000), checkPlace(sim, 0, 'field', C, C - 60 * M, 0, 9000, 30001), checkPlace(sim, 0, 'field', C, C - 60 * M, 0, 8000, 30000)]).toEqual(['err.build.size', 'err.build.size', null]);
    expect(checkPlace(sim, 0, 'villa', C + 17 * M, z)).toBe('err.build.space');
  });
  it('meadows are drawn as well, and a large one impresses by its side', () => {
    const { sim, town } = flat(), size = (w, d) => ({ w: w * M, d: d * M }), worth = () => { sim.run(20); return impressOf(sim, town).parts.buildings; };
    sim.gods[0].unlocked.push('meadow');
    for (const [w, d, code] of [[8, 8, null], [24, 24, null], [25, 8, 'err.build.size'], [7, 8, 'err.build.size']]) expect(checkPlace(sim, 0, 'meadow', C + 20 * M, C, 0, w * M, d * M)).toBe(code);
    const was = worth(), b = siteOf(sim, order(sim, 'meadow', C + 24 * M, C, 0, size(24, 24)));
    expect([b.w, b.d]).toEqual([24 * M, 24 * M]);
    for (let i = 0; i < 3000 && b.site; i++) sim.step();
    delete b.site; b.hp = BUILDINGS.meadow.hp;
    expect(worth() - was).toBe(300);
    expect(previewImpress(sim, 0, 'meadow', C - 30 * M, C, 0, 16 * M, 16 * M).base).toBe(180);
  });
  it('a large meadow lures a herd, a small one does not', () => {
    for (const [side, near] of [[24, true], [8, false]]) {
      const { sim, town } = flat(), herd = addHerd(sim, C + 120 * M, C, 'sheep', 4), way = () => dist(...herd[0].home, C + 30 * M, C);
      const was = way();
      addBuilding(sim, town, 'meadow', C + 30 * M, C, 0, { w: side * M, d: side * M });
      sim.run(DAY);
      expect(way() < was - 60 * M).toBe(near);
      expect(new Set(herd.map((a) => `${a.home}`)).size).toBe(1);
    }
  });
  it('ground near water, low and flat is best', () => {
    const { sim } = flat(), far = fertility(sim, C, C), wet = Math.round(C / 2000);
    for (let j = 0; j < 257; j++) sim.terrain.heights[j * 257 + wet + 6] = sim.terrain.heights[j * 257 + wet + 7] = -1000;
    expect(fertility(sim, C, C)).toBeGreaterThan(far + 150);
    sim.terrain.heights.fill(30000);
    expect(fertility(sim, C, C)).toBe(850);
  });
  it('storey by storey, while people live in it', () => {
    const { sim, town } = flat({ stock: { wood: 1000, ore: 500 } }), b = addBuilding(sim, town, 'highrise', C, C + 40 * M);
    const act = (target = b.id) => { sim.command({ type: 'addStorey', god: 0, target }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
    expect(act()).toBe('err.build.locked');
    sim.gods[0].unlocked.push('highrise');
    const before = [units(sim, 'wood'), units(sim, 'ore')];
    expect([act(), act(), act([...sim.all('building')][0].id)]).toEqual([null, 'err.build.unfinished', 'err.build.storey']);
    for (let i = 0; i < 5; i++) person(sim, town, C, C + 9 * M);
    work(sim, 3000);
    expect([b.storeys, b.grow, b.h, b.hp, town.stock.wood, town.stock.ore]).toEqual([2, undefined, 8 * M, 1000, 600, 300]);
    expect([units(sim, 'wood'), units(sim, 'ore')]).toEqual(before);
    b.storeys = 12; b.hp = 12 * 500;
    expect(act()).toBe('err.build.highest');
  });
});

describe('damage and demolition', () => {
  const hut = () => { const w = flat({ stock: { wood: 1000, ore: 100 } }); return { ...w, b: addBuilding(w.sim, w.town, 'villa', C, C + 40 * M) }; };
  it('a rock at 20 m/s ruins a villa to about a third, a thrown person does nothing', () => {
    const { sim, town, b } = hut(), r = rock(sim, C, C + 80 * M);
    launch(sim, r, { x: C, y: 6500, z: C + 48 * M, vx: 0, vy: 0, vz: -2000 }, 0);
    let first = null;
    work(sim, 20, { each: (s) => { first ??= s.events.find((e) => e.type === 'damaged') ?? null; } });
    expect(first).toMatchObject({ id: b.id, by: 0 });
    expect(first.hp / 406).toBeGreaterThan(0.25);
    expect(first.hp / 406).toBeLessThan(0.45);
    const hp = b.hp, { p } = disciple(sim, town, C, C + 90 * M);
    launch(sim, p, { x: C, y: 6500, z: C + 48 * M, vx: 0, vy: 0, vz: -2000 }, 0);
    sim.run(20);
    expect(b.hp).toBe(hp);
  });
  it('collapses into rubble; the centre never falls', () => {
    const { sim, b } = hut();
    expect([damage(sim, b, 100), damage(sim, b, 9999, 0), sim.get(b.id)]).toEqual([false, true, undefined]);
    expect(sim.events.filter((e) => e.type === 'destroyed')).toMatchObject([{ id: b.id, building: 'villa', by: 0 }]);
    expect([...sim.all('pile')].map((p) => [p.res, p.amount])).toEqual([['wood', 112]]);
    const centre = [...sim.all('building')][0];
    expect([damage(sim, centre, 99999), centre.hp]).toEqual([false, 1]);
  });
  it('builders repair for 30 % of the cost', () => {
    const { sim, town, b } = hut();
    damage(sim, b, 203);
    person(sim, town, C, C + 9 * M);
    work(sim, 4000);
    expect([b.hp, b.repair, units(sim, 'wood')]).toEqual([406, undefined, 1320 - 48]);
  });
  it('demolishing gives back half, from a site everything', () => {
    const { sim, town, b } = hut(), act = (target) => { sim.command({ type: 'demolish', god: 0, target }); sim.step(); return sim.events.find((e) => e.type === 'reject')?.code ?? null; };
    expect(refundOf(b)).toEqual({ wood: 160, ore: 0 });
    expect([act(b.id), town.stock.wood, town.stock.ore, sim.get(b.id)]).toEqual([null, 1160, 100, undefined]);
    const s = siteOf(sim, order(sim, 'villa', C, C + 40 * M));
    s.site.wood = 25;
    expect([act(s.id), town.stock.wood]).toEqual([null, 1185]);
    expect([act([...sim.all('building')][0].id), act(b.id)]).toEqual(['err.build.centre', 'err.build.target']);
    const far = addTown(sim, { x: C + 90 * M, z: C });
    expect(act(addBuilding(sim, far, 'villa', C + 90 * M, C + 20 * M).id)).toBe('err.build.target');
  });
});
