import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { oda } from '../../scripts/people/far-oda.mjs';
import { cross, hypot3, sub } from '../../scripts/people/far-mesh.mjs';
import { LIMB, read, TRIANGLES, UNIT } from '../../src/render/near/farFile.js';

const file = read(gunzipSync(readFileSync(new URL('../../public/folk/far.bin', import.meta.url))));
const person = file.people.find(p => p.name === 'oda');

describe('Oda in the distance', () => {
  it.each([0, 1])('level %i fits the shared draw and keeps both hands and the apron', level => {
    const m = oda(level === 1), packed = person.levels[level];
    expect(m.tri.length).toBeLessThanOrEqual(TRIANGLES[level]);
    expect(m.tri.length).toBe(packed.triangles);
    expect(m.p.length).toBe(packed.points);
    expect(m.tri.every(([a, b, c]) => hypot3(cross(sub(m.p[b], m.p[a]), sub(m.p[c], m.p[a]))) > 1e-8)).toBe(true);
    for (const stream of [m.p, m.n, m.bound, m.good, m.evil, m.dye]) {
      expect(stream).toHaveLength(m.p.length);
      expect(stream.flat().every(Number.isFinite)).toBe(true);
    }
    for (const arm of [LIMB.armL, LIMB.armR]) {
      expect(m.p.some(([, y], i) => m.bound[i][0] === arm && m.dye[i] === 2 && y < person.at.hips[1] - 0.13)).toBe(true);
    }
    expect(m.p.some(([, y, z], i) => m.bound[i][0] === LIMB.skirt && y < 0.4 && z > 0.25 && m.parts[i] === 'linen')).toBe(true);
    // Packing changes vertex order. Compare the positions in triangle order.
    const positions = Array.from(packed.index, v => [0, 1, 2].map(j => {
      const o = 2 * j * packed.points + v;
      return packed.data[o] | (packed.data[o + packed.points] << 8);
    }));
    expect(positions).toEqual(m.tri.flat().map(v => m.p[v].map(x => Math.round(x / UNIT) & 65535)));
  });
});
