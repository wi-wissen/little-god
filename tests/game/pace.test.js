import { describe, expect, it } from 'vitest';
import { Pace, SCALES } from '../../src/game/pace.js';

/** Seconds of frames; ms may depend on the scale: a graphics card that is held up by pixels */
const run = (p, seconds, ms) => { let t = 0; const out = []; while (t < seconds * 1000) { const d = typeof ms === 'function' ? ms(p.scale) : ms; if (p.frame(d)) out.push(p.scale); t += d; } return out; };

describe('pace', () => {
  it('a fluent game keeps all its pixels', () => { const p = new Pace(); expect(run(p, 60, 16.7)).toEqual([]); expect([p.scale, p.bad]).toEqual([1, false]); });
  it('fewer pixels until it is fluent, and then it stays', () => {
    const p = new Pace(), gpu = (s) => Math.max(16.7, 30 * s * s); run(p, 60, gpu);
    expect(p.scale).toBe(0.7); expect(gpu(p.scale)).toBeLessThan(21); expect(p.bad).toBe(false);
  });
  it('the first seconds and long gaps do not count', () => { const p = new Pace(); expect(run(p, 3.5, 60)).toEqual([]); for (let i = 0; i < 50; i++) p.frame(5000); expect([p.scale, p.bad]).toEqual([1, false]); });
  it('gives the pixels back when they do not help, and asks when it is very slow', () => {
    const p = new Pace(), seen = run(p, 60, 45); expect(seen[0]).toBeLessThan(1); expect(p.scale).toBe(1); expect(p.bad).toBe(true);
    const calm = new Pace(); run(calm, 60, 33.4); expect([calm.scale, calm.bad]).toEqual([1, false]); // a screen or browser that is held at 30
  });
  it('comes back after a hard time, but does not swing to and fro', () => {
    const p = new Pace(); run(p, 20, (s) => 30 * s * s + 4); const low = p.scale; expect(low).toBeLessThan(1);
    const back = run(p, 400, 16.7); expect(p.scale).toBe(1); expect(back.length).toBe(SCALES.indexOf(low));
    const q = new Pace(), many = run(q, 600, (s) => (s === 1 ? 24 : 16.7)); expect(many.length).toBeLessThan(12);
  });
  it('only watches where somebody has chosen the level', () => { const p = new Pace({ adapt: false }); expect(run(p, 30, 50)).toEqual([]); expect(p.bad).toBe(true); });
});
