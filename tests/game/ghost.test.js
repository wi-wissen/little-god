// Outlines of the building tool say with their pattern what they say with their colour.
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Ghost, fillOf, rectShape, ringShape } from '../../src/game/tools/ghost.js';

describe('outlines on the ground', () => {
  it('strike out what is not possible and fill a field as far as it bears', () => {
    const ghost = new Ghost({ scene: new T.Scene() }, () => 0), at = { x: 0, z: 0, w: 12000, d: 9000 }, of = (n) => ghost.part(n).mesh.material.uniforms;
    ghost.rect('foot', at, 'ok'); expect([of('foot').bad.value, of('foot').filled.value]).toEqual([0, -1]);
    ghost.rect('foot', at, 'bad', false, 0.5); expect([of('foot').bad.value, of('foot').filled.value]).toEqual([1, -1]);
    ghost.rect('foot', at, 0xffffff, false, fillOf(650)); expect([of('foot').bad.value, of('foot').filled.value]).toEqual([0, 0.5]);
    ghost.rects('down', [{ ...at }, { ...at, x: 30000 }], 'bad'); expect(of('down').bad.value).toBe(1);
    ghost.ring('flag', 0, 0, 2500, 'bad'); expect(of('flag').bad.value).toBe(1);
    for (const { mesh } of ghost.parts.values()) { const { position, glow, at: where } = mesh.geometry.attributes; expect(where.count).toBe(position.count); expect(glow.count).toBe(position.count); }
    ghost.dispose();
  });
  it('knows corners and rim, and a ring closes with whole stripes', () => {
    const r = rectShape(5, 5, 12, 9, 0, () => 0, false), floor = r.glow.map((g, i) => [g, r.at[i * 4 + 2], r.at[i * 4 + 3]]).filter(([g]) => g === 0.3);
    expect(Math.min(...floor.map((p) => p[1]))).toBe(-1); expect(Math.max(...floor.map((p) => p[2]))).toBe(1);
    const ring = ringShape(0, 0, 7, () => 0), way = ring.at[ring.at.length - 4] / 1.7; expect(way).toBeCloseTo(Math.round(way), 5); expect(way).toBeGreaterThan(20);
    expect([fillOf(0), fillOf(1300), fillOf(4000)]).toEqual([0, 1, 1]);
  });
});
