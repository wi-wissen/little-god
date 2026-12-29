import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { building } from '../src/render/models/buildings/index.js';
import { fieldLayout } from '../src/render/models/buildings/economy.js';

const OVER = 0.6, near = (list) => [...list].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-6);

describe.each([[8, 8], [16, 12], [21, 13], [36, 30]])('field of %i × %i m', (w, d) => {
  it.each([1, 2, 77, 4321])('is filled exactly, seed %i', (seed) => {
    const list = fieldLayout(w, d, seed), of = (t) => list.filter((q) => q.type === t);
    expect(fieldLayout(w, d, seed)).toEqual(list);
    expect(of('field_scarecrow')).toHaveLength(1);
    expect(of('field_corner')).toHaveLength(4);
    for (const q of list) for (const s of [q.sx, q.sz]) { expect(s).toBeGreaterThanOrEqual(0.8); expect(s).toBeLessThanOrEqual(1.25); }

    // Ground covered by crop and ditch: every spot belongs to exactly one piece
    const boxes = [...of('field_tile'), ...of('field_ditch')].map((q) => {
      const [a, c] = building(q.type).size, turned = Math.abs(Math.sin(q.rot)) > 0.5, X = (turned ? c * q.sz : a * q.sx) / 2, Z = (turned ? a * q.sx : c * q.sz) / 2;
      return [q.x - X, q.x + X, q.z - Z, q.z + Z];
    });
    const xs = near([-w / 2, w / 2, ...boxes.flatMap((b) => b.slice(0, 2))]), zs = near([-d / 2, d / 2, ...boxes.flatMap((b) => b.slice(2))]);
    expect([xs[0], xs.at(-1), zs[0], zs.at(-1)].map((v) => +v.toFixed(6))).toEqual([-w / 2, w / 2, -d / 2, d / 2]);
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
      const x = (xs[i] + xs[i - 1]) / 2, z = (zs[j] + zs[j - 1]) / 2;
      expect(boxes.filter((b) => x > b[0] && x < b[1] && z > b[2] && z < b[3])).toHaveLength(1);
    }

    // Ditch on one side only, a bank on the three others
    const [side] = of('field_ditch').map((q) => Math.sign(q.x));
    expect(of('field_ditch').every((q) => Math.sign(q.x) === side)).toBe(true);
    const bank = (test) => of('field_edge').filter(test).reduce((sum, q) => sum + 4 * q.sx, 0), at = (v, to) => Math.abs(v - to) < 1e-6;
    expect(bank((q) => at(q.z, d / 2) && at(q.rot, 0))).toBeCloseTo(w - 1.3);
    expect(bank((q) => at(q.z, -d / 2) && at(q.rot, Math.PI))).toBeCloseTo(w - 1.3);
    expect(bank((q) => at(q.x, -side * w / 2) && at(q.rot, -side * Math.PI / 2))).toBeCloseTo(d);
  });

  it('stays inside its area, good and evil, at every level', () => {
    const v = new T.Vector3(), m = new T.Matrix4(), list = [fieldLayout(w, d, 1), fieldLayout(w, d, 2)].flat();
    let x = 0, z = 0;
    for (const q of list) for (const level of [0, 1, 2, 3]) for (const { geometry: { attributes: a } } of building(q.type, 'lindra', level).parts) {
      m.compose(new T.Vector3(q.x, 0, q.z), new T.Quaternion().setFromEuler(new T.Euler(0, q.rot, 0)), new T.Vector3(q.sx, 1, q.sz));
      for (let i = 0; i < a.position.count; i++) for (const evil of [0, 1]) { v.set(a.position.getX(i) + evil * a.aEvil.getX(i), 0, a.position.getZ(i) + evil * a.aEvil.getZ(i)).applyMatrix4(m); x = Math.max(x, Math.abs(v.x)); z = Math.max(z, Math.abs(v.z)); }
    }
    expect(x).toBeLessThanOrEqual(w / 2 + OVER); expect(z).toBeLessThanOrEqual(d / 2 + OVER);
  });
});
