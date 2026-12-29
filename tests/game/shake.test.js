import { describe, it, expect } from 'vitest';
import { ShakeDetector } from '../../src/game/shake.js';

/** Feed a way (function of ms) every `every` ms; number of shakes seen */
const run = (at, ms, every = 16) => { const d = new ShakeDetector(); let n = 0; for (let t = 0; t <= ms; t += every) if (d.add(1000 + t, ...at(t))) n++; return n; };
const tri = (t, period) => { const k = (t / period) % 1; return k < 0.5 ? k * 4 - 1 : 3 - k * 4; };

describe('shake', () => {
  it('sees quick strokes to and fro in every direction, also at few frames per second', () => {
    for (const a of [0, 0.6, 1.57, 2.4]) for (const every of [8, 16, 40]) expect(run((t) => { const s = tri(t, 280) * 60; return [s * Math.cos(a), s * Math.sin(a)]; }, 900, every), `${a} ${every}`).toBeGreaterThan(0);
    expect(run((t) => [Math.sin(t / 40) * 50, t * 0.1], 900)).toBeGreaterThan(0); // while the hand wanders on
  });
  it('does not take throws for it: straight, with a run-up, with a double run-up', () => {
    expect(run((t) => [t * 2, t * 0.4], 400)).toBe(0);
    expect(run((t) => [t < 150 ? -t : -150 + (t - 150) * 3, 0], 400)).toBe(0);
    expect(run((t) => [t < 120 ? t : t < 260 ? 120 - (t - 120) * 1.5 : -90 + (t - 260) * 4, 0], 450)).toBe(0);
  });
  it('does not take slow swinging, trembling, circles or curves for it', () => {
    expect(run((t) => [tri(t, 1400) * 200, 0], 6000)).toBe(0);
    expect(run((t) => [tri(t, 120) * 8, 0], 3000)).toBe(0);
    for (const r of [40, 90, 200]) expect(run((t) => [Math.cos(t / 90) * r, Math.sin(t / 90) * r], 3000), r).toBe(0);
    expect(run((t) => [t * 0.8, Math.sin(t / 200) * 80], 3000)).toBe(0);
  });
  it('counts a long shake again only after four more strokes', () => {
    const n = run((t) => [tri(t, 240) * 60, 0], 2400);
    expect(n).toBeGreaterThan(1); expect(n).toBeLessThanOrEqual(6);
  });
});
