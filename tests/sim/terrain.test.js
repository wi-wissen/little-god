import { describe, it, expect } from 'vitest';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { Sim } from '../../src/sim/sim.js';
import { GRID, HIGHEST, LOWEST, SHAPES, SIZE, STEP, Terrain, distanceTo, generate } from '../../src/sim/terrain.js';
import { M, dist, rotate } from '../../src/sim/fixed.js';
import { nonIntegers } from './integerGuard.js';

const C = 256 * M, isle = { type: 'island', x: C, z: C, r: 200 * M, h: 4 * M };
const build = (...shapes) => generate({ seed: 3, shapes: [isle, ...shapes] });
const line = [[200 * M, C], [300 * M, C]];

/** Grid points reachable on foot from a place: dry and not too steep. */
function reachable(t, from) {
  const at = (p) => Math.round(p.z / STEP) * GRID + Math.round(p.x / STEP), seen = new Set([at(from)]), queue = [...seen];
  for (const k of queue) for (const n of [k - 1, k + 1, k - GRID, k + GRID]) {
    const x = (n % GRID) * STEP, z = Math.floor(n / GRID) * STEP;
    if (!seen.has(n) && t.heightAt(x, z) > 200 && t.slopeAt(x, z) < 700) { seen.add(n); queue.push(n); }
  }
  return (p) => seen.has(at(p));
}

describe('shapes', () => {
  const plain = build();
  it('mountain and ridge rise by h at the summit and end seamlessly at r', () => {
    for (const s of [{ type: 'mountain', x: C, z: C, r: 80 * M, h: 40 * M }, { type: 'ridge', points: line, r: 60 * M, h: 25 * M }]) {
      const t = build(s);
      expect(t.heightAt(C, C) - plain.heightAt(C, C)).toBe(s.h);
      for (let k = 0; k < t.heights.length; k++) {
        const x = (k % GRID) * STEP, z = Math.floor(k / GRID) * STEP, d = distanceTo(s, x, z), up = t.heights[k] - plain.heights[k];
        if (up < 0 || up > s.h || (d >= s.r && up !== 0) || (d > s.r - 2 * M && up > 100)) throw new Error(`${s.type}: ${up} at distance ${d}`);
      }
    }
  });
  it('plateau levels, water shapes lie below the sea, cliffs lift only dry land', () => {
    const flat = build({ type: 'hills', h: 9 * M, cell: 60 * M }, { type: 'plateau', x: C, z: C, r: 40 * M, y: 5 * M });
    expect(flat.heightAt(C + 25 * M, C - 25 * M)).toBe(5 * M);
    expect(SHAPES.flat).toBe(SHAPES.plateau);
    for (const type of ['bay', 'lake', 'river']) {
      const t = build({ type, points: line, r: 8 * M, depth: 3 * M });
      for (const x of [200, 250, 300]) expect(t.heightAt(x * M, C)).toBe(-3 * M);
      expect(t.heightAt(C, C + 70 * M)).toBe(plain.heightAt(C, C + 70 * M));
    }
    const cliff = build({ type: 'cliff', x: C, z: 60 * M, r: 30 * M, h: 10 * M });
    let up = 0;
    cliff.heights.forEach((h, k) => { if (plain.heights[k] <= 0) expect(h).toBe(plain.heights[k]); up = Math.max(up, h - plain.heights[k]); });
    expect(up).toBeGreaterThan(7 * M);
    expect(up).toBeLessThanOrEqual(10 * M);
  });
  it('keeps whole numbers between the lowest and the highest ground', () => {
    const t = build({ type: 'mountain', x: C, z: C, r: 80 * M, h: 300 * M }, { type: 'bay', x: C, z: 400 * M, r: 40 * M, depth: 90 * M });
    expect(Math.max(...t.heights)).toBe(HIGHEST);
    expect(Math.min(...t.heights)).toBe(LOWEST);
    expect(nonIntegers([...t.heights])).toEqual([]);
  });
});

describe('grown land', () => {
  const plain = build(), roll = { type: 'rolling', h: 14 * M, long: 130 * M, knoll: 6 * M, cell: 50 * M, dell: 3 * M }, rain = { type: 'erode', steps: 10, force: 1000, creep: 250 }, rock = { type: 'massif', points: [[180 * M, C], [340 * M, C]], r: 45 * M, h: 50 * M, cell: 25 * M };
  it('rolling land goes up and down, whole and repeatable, and the coast stays', () => {
    const t = build(roll), again = build(roll); let lo = Infinity, hi = -Infinity;
    expect(t.heights).toEqual(again.heights); expect(nonIntegers([...t.heights])).toEqual([]);
    t.heights.forEach((h, k) => { if (plain.heights[k] <= 0) { if (h !== plain.heights[k]) throw new Error(`coast at ${k}`); } else if (plain.heights[k] >= 4 * M) { lo = Math.min(lo, h); hi = Math.max(hi, h); } });
    expect(hi - lo).toBeGreaterThan(12 * M); expect(hi).toBeLessThanOrEqual(4 * M + 20 * M);
  });
  it('a massif has peaks and saddles, no higher than asked, and ends seamlessly at r', () => {
    const t = build(rock), crest = Array.from({ length: 80 }, (_, i) => { let top = 0; for (let z = -20; z <= 20; z += 2) top = Math.max(top, t.heightAt((180 + 2 * i) * M, C + z * M)); return top; }).slice(8, 72);
    expect(Math.max(...crest)).toBeLessThanOrEqual(54 * M); expect(Math.max(...crest)).toBeGreaterThan(30 * M); expect(Math.min(...crest)).toBeLessThan(Math.max(...crest) * 0.8);
    t.heights.forEach((h, k) => { const d = distanceTo(rock, (k % GRID) * STEP, Math.floor(k / GRID) * STEP), up = h - plain.heights[k]; if (up < 0 || (d >= rock.r && up) || (d > rock.r - 2 * M && up > 300)) throw new Error(`${up} at distance ${d}`); });
  });
  it('rain digs gullies, leaves the sea alone, never digs below it and gives the same on every run', () => {
    const before = build(rock), t = build(rock, rain); let dug = 0;
    expect(t.heights).toEqual(build(rock, rain).heights); expect(nonIntegers([...t.heights])).toEqual([]);
    t.heights.forEach((h, k) => { if (before.heights[k] <= 0) { if (h !== before.heights[k]) throw new Error(`sea at ${k}`); } else { if (h <= 0) throw new Error(`below the sea at ${k}`); dug = Math.max(dug, before.heights[k] - h); } });
    expect(dug).toBeGreaterThan(M); expect(dug).toBeLessThan(25 * M);
  });
  it('dunes, terraces and tongues of lava stay within their height and their place, whole, and leave the coast alone', () => {
    const at = { points: [[200 * M, C], [300 * M, C]], r: 30 * M, edge: 10 * M };
    for (const [shape, low, high] of [[{ type: 'dunes', h: 5 * M, gap: 24 * M, ...at }, 0, 5 * M], [{ type: 'flow', h: 3 * M, ...at }, 0, 3 * M], [{ type: 'terrace', step: 3 * M, ...at }, -3 * M, 3 * M]]) {
      const before = build(roll), t = build(roll, shape); let moved = 0; expect(nonIntegers([...t.heights])).toEqual([]);
      t.heights.forEach((h, k) => { const up = h - before.heights[k], far = distanceTo(shape, (k % GRID) * STEP, Math.floor(k / GRID) * STEP) > 41 * M; if (up < low || up > high || (up && (far || before.heights[k] <= 0))) throw new Error(`${shape.type} at ${k}: ${up}`); moved = Math.max(moved, Math.abs(up)); });
      expect(moved, shape.type).toBeGreaterThan(500);
    }
  });
  it('shapes after the rain lie on the finished ground', () => { const t = build(roll, rain, { type: 'plateau', x: C, z: C, r: 20 * M, y: 7 * M }); for (const a of [-14, 0, 14]) expect(t.heightAt(C + a * M, C)).toBe(7 * M); });
});

describe('towns in a grown land', () => {
  it('most of the ground around every town can be built on, and it is no plate any more', () => {
    for (const land of LAND_ORDER) {
      const sim = new Sim({ land, options: { story: 1 } }), t = generate(sim.def.terrain), home = [...sim.all('town')][0]; let n = 0, ok = 0, lo = Infinity, hi = -Infinity;
      for (let a = -60; a <= 60; a += 2) for (let b = -60; b <= 60; b += 2) { const x = home.x + a * M, z = home.z + b * M, h = t.heightAt(x, z); if (a * a + b * b > 3600 || h < 500) continue; n++; if (t.slopeAt(x, z) <= 364) ok++; if (a * a + b * b < 2500) { lo = Math.min(lo, h); hi = Math.max(hi, h); } }
      expect(ok / n, land).toBeGreaterThan(0.85); expect(hi - lo, land).toBeGreaterThan(2500);
    }
  });
});

describe('flatten', () => {
  it('levels a rotated rectangle to its mean height with a soft edge', () => {
    for (const rot of [0, 300, 512, 3000]) {
      const t = build({ type: 'hills', h: 9 * M, cell: 40 * M }), before = t.heights.slice(), cx = 230500, cz = 260300, w = 14 * M, d = 8 * M;
      let lo = Infinity, hi = -Infinity;
      const inside = (fn) => { for (let a = -w / 2; a <= w / 2; a += 1000) for (let b = -d / 2; b <= d / 2; b += 1000) { const p = rotate(a, b, rot); fn(cx + p.x, cz + p.z); } };
      inside((x, z) => { lo = Math.min(lo, t.heightAt(x, z)); hi = Math.max(hi, t.heightAt(x, z)); });
      const y = t.flatten(cx, cz, w, d, rot, 6 * M);
      expect(t.version).toBe(1);
      expect(y).toBeGreaterThanOrEqual(lo);
      expect(y).toBeLessThanOrEqual(hi);
      inside((x, z) => expect(t.heightAt(x, z)).toBe(y));
      t.heights.forEach((h, k) => {
        const far = dist((k % GRID) * STEP, Math.floor(k / GRID) * STEP, cx, cz) > 8100 + 4100 + 6000;
        if (far ? h !== before[k] : (h - y) * (h - before[k]) > 0) throw new Error(`point ${k}`);
      });
    }
  });
  it('works at the rim of the map, for tiny areas and without margin', () => {
    const t = build();
    t.flatten(0, SIZE, 10 * M, 10 * M, 100, 0);
    expect(t.flatten(C + 900, C + 900, 200, 200, 0, 0)).toBe(t.heightAt(C + 900, C + 900));
    expect(nonIntegers([...t.heights])).toEqual([]);
  });
});

describe('land 1', () => {
  const sim = new Sim({ land: 'beach' }), t = sim.terrain, { town, beach, creature, mountain, lake } = sim.def.places;
  it('is generated quickly', () => {
    const { terrain } = sim.def;
    generate(terrain);
    // Computing time of the process, not the clock: other programs may be running. The fastest of three runs
    const ms = [1, 2, 3].map(() => { const start = process.cpuUsage(); expect(generate(terrain)).toBeInstanceOf(Terrain); return process.cpuUsage(start).user / 1000; });
    expect(Math.min(...ms)).toBeLessThan(400);
  });
  it('has a level square near the sea and gentle ground around it', () => {
    for (let x = -55; x <= 55; x += 2) for (let z = -55; z <= 55; z += 2) if (x * x + z * z <= 55 * 55) {
      expect(t.slopeAt(town.x + x * M, town.z + z * M)).toBeLessThan(x * x + z * z <= 15 * 15 ? 60 : 364);
      expect(t.heightAt(town.x + x * M, town.z + z * M)).toBeGreaterThanOrEqual(2 * M);
      expect(t.heightAt(town.x + x * M, town.z + z * M)).toBeLessThanOrEqual(9 * M);
    }
    expect(dist(town.x, town.z, beach.x, beach.z)).toBeLessThan(95 * M);
  });
  it('has a sandy south bay, a mountain in the north and a lake', () => {
    expect(t.heightAt(beach.x, beach.z)).toBeGreaterThan(300);
    expect(t.heightAt(beach.x, beach.z)).toBeLessThan(1400);
    for (let z = beach.z + 14 * M; z < SIZE; z += M) expect(t.isWater(beach.x, z)).toBe(true);
    expect(mountain.z).toBeLessThan(town.z);
    expect(t.heightAt(mountain.x, mountain.z)).toBeGreaterThan(35 * M);
    expect(Math.max(...t.heights)).toBeLessThanOrEqual(50 * M);
    expect(t.isWater(lake.x, lake.z)).toBe(true);
    for (let k = 0; k < GRID; k++) for (const [i, j] of [[k, 0], [k, GRID - 1], [0, k], [GRID - 1, k]]) expect(t.at(i, j)).toBeLessThan(0);
  });
  it('beach, headland and the lake shore can be reached from the town', () => {
    const ok = reachable(t, town);
    expect(ok(beach)).toBe(true);
    expect(ok(creature)).toBe(true);
    expect(ok({ x: lake.x + 34 * M, z: lake.z })).toBe(true);
    expect(ok({ x: lake.x - 34 * M, z: lake.z })).toBe(true);
  });
});
