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

describe('the bed of a paved road', () => {
  it('lies level from side to side on a slope', () => {
    const { at } = ground((_x, z) => 20 + z * .3);
    for (let x = -50; x <= 50; x += 5) expect(Math.abs(at(x, 1) - at(x, -2))).toBeLessThan(60);
  });
  it('evens out bumps and keeps a long rise', () => {
    const { at } = ground((x) => 20 + x * .1 + Math.sin(x / 2) * .6);
    let most = 0; for (let x = -45; x <= 45; x++) most = Math.max(most, Math.abs(at(x, -.5) - (20 + x * .1) * M));
    expect(most).toBeLessThan(200);
    expect(at(45, -.5) - at(-45, -.5)).toBeGreaterThan(8 * M);
  });
  it('leaves alone what is further off, under water or under a house', () => {
    const house = { type: 'house', x: C * M, z: (C + 6) * M, w: 6 * M, d: 6 * M, rot: 0 }, { t, before } = ground((x, z) => (x > 40 && z > 0 ? -1 : 20 + z * .3), [house]);
    for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
      const k = j * GRID + i, x = i * STEP / M - C, z = j * STEP / M - C;
      if (Math.abs(z) > 10 || before[k] < 0 || (Math.abs(x) <= 3 && z >= 3 && z <= 9)) expect(t.heights[k], `${x} ${z}`).toBe(before[k]);
    }
    expect([...t.heights].every(Number.isSafeInteger)).toBe(true);
  });
  it('changes nothing where there is no road', () => {
    const t = new Terrain(); for (let k = 0; k < t.heights.length; k++) t.heights[k] = noise(3, k * 700, k * 90, 9000);
    const before = t.heights.slice(); layBeds(t, [], []); expect(t.heights).toEqual(before);
  });
  it.each(['blossom', 'highfjell', 'lake', 'lindra'])('%s: nobody walks across a slope on the roads of the land', (land) => {
    const sim = new Sim({ land, options: { story: 1 } }), { road, open } = navGrid(sim, true), { terrain } = sim, tilts = [];
    for (let k = 0; k < N * N; k++) {
      // Straight pieces to the east or north, three cells wide
      if (!road[k]) continue;
      expect(open[k]).toBe(1);
      for (const [side, on] of [[N, 1], [1, N]]) if (road[k - side] && road[k + side] && !road[k - 2 * side] && !road[k + 2 * side] && road[k + 3 * on] && road[k - 3 * on]) {
        const x = (k % N) * M + M / 2, z = Math.trunc(k / N) * M + M / 2, dx = side === 1 ? 1500 : 0, dz = side === 1 ? 0 : 1500;
        tilts.push(Math.abs(terrain.heightAt(x + dx, z + dz) - terrain.heightAt(x - dx, z - dz)));
      }
    }
    tilts.sort((a, b) => a - b);
    expect(tilts.length).toBeGreaterThan(50);
    expect(tilts[Math.trunc(tilts.length * .9)]).toBeLessThan(250);
  });
});
