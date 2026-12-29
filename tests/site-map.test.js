// Numbers on the maps of the lands: a place of the world is found in the picture.
import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { mark, whereOf } from '../site/walkthrough/where.js';
import { MAPS } from '../site/pictures.js';

const map = { places: { well: { x: 5, z: 5, left: 0.123, top: 0.456, seen: true } }, ground: { step: 10, left: [[0, 0.1, 0.2], [0, 0.1, 0.2], [0, 0.1, null]], top: [[0.5, 0.5, 0.5], [0.6, 0.6, 0.6], [0.7, 0.7, null]] } };
it('between the corners of the net the place is mixed', () => { const p = whereOf(map, 5, 5); expect(p.left).toBeCloseTo(0.05); expect(p.top).toBeCloseTo(0.55); expect(whereOf(map, 10, 0)).toEqual({ left: 0.1, top: 0.5 }); });
it('behind a hill and outside of the land there is none', () => { expect(whereOf(map, 15, 15)).toBe(null); expect(whereOf(map, -5, 5)).toBe(null); expect(whereOf(map, 25, 5)).toBe(null); });
it('a mark is percent of the picture, by name or by metres, and a wrong one is noticed', () => { expect(mark(map, 'well')).toEqual({ x: 12.3, y: 45.6 }); expect(mark(map, [10, 0])).toEqual({ x: 10, y: 50 }); expect(() => mark(map, 'moon')).toThrow(/moon/); expect(() => mark(map, [15, 15])).toThrow(); });
it('every land has its map, good and evil in all widths, and places that agree with the ground', () => {
  const maps = JSON.parse(readFileSync(new URL('../site/walkthrough/maps.json', import.meta.url), 'utf8'));
  for (const m of MAPS) {
    for (const { side } of m.sides) for (const file of [...m.widths.map((w) => `${w}.avif`), '1000.webp']) expect(existsSync(new URL(`../public/site/${m.name}-${side}-${file}`, import.meta.url)), `${m.name}-${side}-${file}`).toBe(true);
    const land = maps[m.land]; let n = 0; expect(Object.keys(land.places).length, m.land).toBeGreaterThan(5);
    for (const p of Object.values(land.places)) { const q = whereOf(land, p.x, p.z); expect(p.left).toBeGreaterThan(0); expect(p.left).toBeLessThan(1); expect(p.top).toBeGreaterThan(0); expect(p.top).toBeLessThan(1); if (!q || !p.seen) continue; n++; expect(Math.hypot((q.left - p.left) * 1600, (q.top - p.top) * 1000), `${m.land} ${p.x} ${p.z}`).toBeLessThan(40); }
    expect(n).toBeGreaterThan(3);
  }
});
