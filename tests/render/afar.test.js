import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { GRID } from '../../src/sim/terrain.js';
import { OPEN, blur, createAfar, cushions, hollows, paint, thickness } from '../../src/render/nature/afar.js';
import { lookOf } from '../../src/render/nature/looks.js';

const run = (g) => { let r = g.next(), n = 0; while (!r.done) { r = g.next(); n++; } return { value: r.value, n }; };

describe('the land from afar', () => {
  it('cushions close the tile without a seam, with gaps between them, the same every time', () => {
    const n = 256, a = new Uint8Array(n * n * 4), b = a.slice(); expect(run(cushions(a, n)).n).toBeGreaterThan(100); run(cushions(b, n)); expect(a).toEqual(b);
    let sum = 0, gaps = 0, seam = 0, inside = 0; for (let k = 0; k < n * n; k++) { sum += a[k * 4 + 2]; if (a[k * 4 + 2] < 30) gaps++; }
    for (let j = 0; j < n; j++) { seam += Math.abs(a[j * n * 4 + 2] - a[(j * n + n - 1) * 4 + 2]); inside += Math.abs(a[(j * n + 100) * 4 + 2] - a[(j * n + 101) * 4 + 2]); }
    expect(sum / n / n / 255).toBeGreaterThan(0.3); expect(sum / n / n / 255).toBeLessThan(0.6); expect(gaps / n / n).toBeGreaterThan(0.01); expect(gaps / n / n).toBeLessThan(0.2); expect(seam).toBeLessThan(inside * 1.6);
  });

  it('a hollow is dark, a knoll light, even ground neither', () => {
    const h = new Int32Array(GRID * GRID); for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const d = Math.max(0, 8 - Math.hypot(i, j)) * 700; h[(60 + j) * GRID + 60 + i] = d; h[(180 + j) * GRID + 180 + i] = -d; }
    const { value: v } = run(hollows(h)); expect(v[60 * GRID + 60]).toBeGreaterThan(0.3); expect(v[180 * GRID + 180]).toBeLessThan(-0.3); expect(v[120 * GRID + 20]).toBe(0);
    expect(blur(new Float32Array(25).fill(3), 5, 2)).toEqual(new Float32Array(25).fill(3));
  });

  it('leaves meadows open, is thick in the wood and thin around houses', () => {
    const sim = new Sim({ land: 'village' }), n = 256, out = new Uint8Array(n * n * 2), deep = run(hollows(sim.terrain.heights)).value; run(thickness(sim, deep, out));
    const at = (x, z) => out[(Math.floor(z / 2000) * n + Math.floor(x / 2000)) * 2]; let open = 0, all = 0; for (let k = 0; k < n * n; k++) if (sim.terrain.heightAt((k % n) * 2000 + 1000, Math.floor(k / n) * 2000 + 1000) > 900) { all++; if (out[k * 2] < 40) open++; }
    expect(open / all).toBeGreaterThan(OPEN * 0.45); expect(open / all).toBeLessThan(0.7);
    const mean = (kind) => { let s = 0, m = 0; for (const e of sim.all(kind)) { s += at(e.x, e.z); m++; } return s / m; }; expect(mean('building')).toBeLessThan(40); expect(mean('tree')).toBeGreaterThan(150);
  });

  it('paints scrub and flowers on the meadow only, and again when the ground has changed', () => {
    const sim = new Sim({ land: 'cove' }), look = lookOf(sim.def), n = 512, a = new Uint8Array(n * n * 4); run(paint(sim, look, 1, a, n));
    let tufts = 0, sea = 0, wild = 0, bloom = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, wet = sim.terrain.heightAt(i * 1000 + 500, j * 1000 + 500) < -500; if (a[o + 1] !== 128) { tufts++; if (wet) sea++; } if (a[o + 2] !== 128) wild++; if (a[o + 3]) bloom++; }
    expect(tufts).toBeGreaterThan(3000); expect(sea).toBe(0); expect(wild).toBeGreaterThan(300); expect(bloom).toBeGreaterThan(300);
    const c = createAfar({ sim }, () => look, 1), on = c.uniforms.uAfarOn; c.update(0, true); expect(c.ready).toBe(true); c.update(0, true); expect(on.value).toBe(1);
    sim.terrain.version++; c.update(1); expect(c.ready).toBe(true); c.update(1); c.update(1.1); expect(c.ready).toBe(false); expect(on.value).toBe(1); // the old picture stays meanwhile
    c.again(); expect(on.value).toBe(0); expect(c.uniforms.uAfar.value).toBeInstanceOf(T.DataTexture); c.dispose();
  }, 30000);
});
