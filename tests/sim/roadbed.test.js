import { describe, it, expect } from 'vitest';
import { Sim } from '../../src/sim/sim.js';
import { M } from '../../src/sim/fixed.js';
import { GRID, STEP, Terrain, noise } from '../../src/sim/terrain.js';
import { layBeds } from '../../src/sim/roadbed.js';
import { navGrid } from '../../src/sim/navgrid.js';

const N = 512, C = 256;
/** Ground from a formula in metres, with a road 3 m wide and 120 m long to the east */
function ground(height, buildings = []) {
  const t = new Terrain(), runs = [];
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) t.heights[j * GRID + i] = Math.round(height(i * 2 - C, j * 2 - C) * M);
  for (const j of [C - 2, C - 1, C]) runs.push(j * N + C - 60, 120);
  const before = t.heights.slice(); layBeds(t, runs, buildings);
  return { t, before, at: (x, z) => t.heightAt(Math.round((C + x) * M), Math.round((C + z) * M)) };
}

/** How far the middle of the road lies off the straight line between its edges, mm */
const dent = (at, x) => Math.abs(at(x, -.5) - (at(x, 1) + at(x, -2)) / 2);

describe('the bed of a paved road', () => {
  it('keeps the slant and the rise of the land', () => {
    const { t, before } = ground((x, z) => 40 + x * .1 + z * .3);
    for (let k = 0; k < before.length; k++) expect(Math.abs(t.heights[k] - before[k])).toBeLessThan(5);
  });
  it('is straight between its edges where the ground has a ditch or a hump', () => {
    for (const s of [-1, 1]) {
      const { at, before } = ground((x, z) => 40 + z * .2 + (Math.abs(z) < 1 ? s * .6 : 0)), wild = new Terrain(); wild.heights.set(before);
      expect(dent((x, z) => wild.heightAt((C + x) * M, (C + z) * M), 0)).toBeGreaterThan(200);
      for (let x = -50; x <= 50; x += 5) expect(dent(at, x)).toBeLessThan(30);
    }
  });
  it('does not tip from side to side: no valley on the left with a hill on the right and the other way round a few steps on', () => {
    const { at } = ground((x, z) => 40 + z * .3 * Math.sin(x));
    for (let x = -45; x <= 45; x++) expect(Math.abs(at(x, 1) - at(x, -2))).toBeLessThan(250);
  });
  it('leaves the land beside it, water and the ground of a house alone', () => {
    const house = { type: 'house', x: C * M, z: (C + 6) * M, w: 6 * M, d: 6 * M, rot: 0 }, { t, before } = ground((x, z) => (x > 40 && z > 0 ? -1 : 20 + Math.sin(x * 2 + z) * .5), [house]);
    let moved = 0;
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const k = j * GRID + i, x = i * STEP / M - C, z = j * STEP / M - C;
      if (Math.abs(z) > 4 || before[k] < 0 || (Math.abs(x) <= 3 && z >= 3 && z <= 9)) expect(t.heights[k], `${x} ${z}`).toBe(before[k]); else if (t.heights[k] !== before[k]) moved++;
    }
    expect(moved).toBeGreaterThan(100);
    expect([...t.heights].every(Number.isSafeInteger)).toBe(true);
  });
  it('changes nothing where there is no road', () => {
    const t = new Terrain(); for (let k = 0; k < t.heights.length; k++) t.heights[k] = noise(3, k * 700, k * 90, 9000);
    const before = t.heights.slice(); layBeds(t, [], []); expect(t.heights).toEqual(before);
  });
  it.each(['blossom', 'highfjell', 'lake', 'lindra'])('%s: the roads of the land are straight between their edges and open', (land) => {
    const sim = new Sim({ land, options: { story: 1 } }), { road, open } = navGrid(sim, true), { terrain } = sim, dents = [];
    for (let k = 0; k < N * N; k++) {
      if (!road[k]) continue;
      expect(open[k]).toBe(1);
      const x = (k % N) * M + M / 2, z = Math.trunc(k / N) * M + M / 2;
      for (const [on, dx, dz] of [[1, M, 0], [N, 0, M]]) if (road[k + on] && road[k - on]) dents.push(Math.abs(terrain.heightAt(x, z) - (terrain.heightAt(x + dx, z + dz) + terrain.heightAt(x - dx, z - dz)) / 2));
    }
    dents.sort((a, b) => a - b);
    expect(dents.length).toBeGreaterThan(500);
    expect(dents[Math.trunc(dents.length * .95)]).toBeLessThan(40);
  });
});
