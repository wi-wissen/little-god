// Homes stand on their plots: the game neither squeezes them nor lets them reach into the neighbour's garden.
import { describe, expect, it } from 'vitest';
import { building, PEOPLES } from '../src/render/models/buildings/index.js';
import { BUILDINGS } from '../src/sim/data/buildings.js';

const HOMES = { villa: 'villa', house: 'house', hut: 'hut', cottage: 'cottage', manor: 'manor', highrise: 'tower', centre: 'centre' };
const TOLERANCE = 0.05;

/** Reach of a model from its middle, [x, z] in metres. Spires count as well. */
function reach(model, evil) {
  const r = [0, 0];
  for (const { geometry: { attributes: { position: p, aEvil: e } } } of model.parts) for (let i = 0; i < p.count; i++) {
    r[0] = Math.max(r[0], Math.abs(p.getX(i) + evil * e.getX(i)));
    r[1] = Math.max(r[1], Math.abs(p.getZ(i) + evil * e.getZ(i)));
  }
  return r;
}

describe('footprints of homes', () => {
  it.each(Object.entries(HOMES))('%s fits its plot, good and evil', (type, name) => {
    const { w, d } = BUILDINGS[type], levels = type === 'highrise' ? [1, 5, 6, 9, 12] : [0];
    for (const people of PEOPLES) for (const level of levels) {
      const model = building(name, people, level), where = `${name} ${people} ${level}`;
      expect(model.size.slice(0, 2), where).toEqual([w / 1000, d / 1000]);
      for (const evil of [0, 1]) {
        const [x, z] = reach(model, evil);
        expect(x * 2000, `${where} width, evil ${evil}`).toBeLessThanOrEqual(w * (1 + TOLERANCE));
        expect(z * 2000, `${where} depth, evil ${evil}`).toBeLessThanOrEqual(d * (1 + TOLERANCE));
        expect(Math.min(x * 2000 / w, z * 2000 / d), `${where} fills its plot, evil ${evil}`).toBeGreaterThan(0.75);
      }
    }
  });
  it('the villa is as large as its plot', () => {
    for (const people of PEOPLES) { const [x, z] = reach(building('villa', people), 0); expect(x * 2).toBeGreaterThan(9 * (1 - TOLERANCE)); expect(z * 2).toBeGreaterThan(10 * (1 - TOLERANCE)); }
  });
});

describe('tower', () => {
  const triangles = (m) => m.parts.reduce((s, { geometry: g }) => s + g.attributes.position.count / 3, 0);
  it('every level has its own height and keeps the budget', () => {
    for (const people of PEOPLES) for (let n = 1; n <= 12; n++) {
      const m = building('tower', people, n);
      expect(triangles(m), `${people} ${n}`).toBeLessThanOrEqual(13600);
      if (n > 1) expect(m.size[2], `${people} ${n}`).toBeGreaterThan(building('tower', people, n - 1).size[2] + 1.5);
    }
  });

  it('centre: a higher pedestal lifts everything on it and needs no more ground', () => {
    for (const people of PEOPLES) for (const far of [false, true]) {
      const low = building('centre', people, 0, { far }), top = (m) => Math.max(...m.parts.map(({ geometry: { attributes: { position: p } } }) => { let y = 0; for (let i = 0; i < p.count; i++) y = Math.max(y, p.getY(i)); return y; }));
      for (let level = 1; level <= 4; level++) {
        const m = building('centre', people, level, { far }), up = 0.33 * level, name = `${people} ${level} ${far}`;
        expect(m.size.slice(0, 2), name).toEqual(low.size.slice(0, 2)); if (far) expect(Math.abs(top(m) - top(building('centre', people, level))), name).toBeLessThan(0.8); else expect(top(m) - top(low), name).toBeCloseTo(up, 1);
        for (const k of ['fires', 'spots']) m[k].forEach((p, i) => { expect(p[1] - low[k][i][1], `${name} ${k}`).toBeCloseTo(up); expect([p[0], p[2]]).toEqual([low[k][i][0], low[k][i][2]]); });
        for (const evil of [0, 1]) reach(m, evil).forEach((v, i) => expect(v, name).toBeLessThan(reach(low, evil)[i] + 0.03));
      }
    }
  });
});
