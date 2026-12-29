// Reduced motion: every line is one still picture, also on a machine whose frames are long.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { createEnding } from '../../src/render/ending/index.js';
import { BEATS, linesOf } from '../../src/render/ending/plan.js';

const beasts = vi.hoisted(() => []);
vi.mock('../../src/render/models/creature/index.js', () => ({
  createCreature: () => { const b = { object: new T.Group(), loaded: false, time: 0, setGrowth() {}, setAlignment() {}, lookAt() {}, dispose() {}, play() { b.time = 0; }, update(dt) { if (b.loaded) b.time += dt; } }; beasts.push(b); return b; },
}));

beforeAll(() => {
  const data = (w = 64, h = 64) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const context = (c) => new Proxy({}, { get: (t, k) => t[k] ?? (k === 'canvas' ? c : k === 'createImageData' ? data : k === 'getImageData' ? (_, __, w, h) => data(w, h) : k === 'measureText' ? () => ({ width: 10 }) : /Gradient|Pattern/.test(String(k)) ? () => ({ addColorStop() {}, setTransform() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  vi.stubGlobal('document', { createElement: () => { const c = { width: 64, height: 64, style: {} }; c.getContext = () => (c.g ??= context(c)); return c; }, createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) });
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {} }));
});
afterAll(() => vi.unstubAllGlobals());

it.each(['g', 'b', 'n'])('ending %s stands still, and the creature is in its pose in every line', { timeout: 120_000 }, async (way) => {
  const sim = new Sim({ land: 'lindra' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2000);
  const world = { sim, groundMask: { size: 512, data: new Uint8Array(512 * 512 * 4), touch() {} }, stage() {}, particles: { emit() {} } };
  world.ctx = { sim, scene, camera, quality: { tier: 'low' }, god: 0, world, align: { at: () => 0.5, version: 0 }, hand: {}, renderer: { capabilities: { getMaxAnisotropy: () => 1 } } };
  const e = createEnding(world, way), lines = linesOf(way);
  while (e.state === 'load') { e.update(0.1, lines[0]); await new Promise((done) => setTimeout(done, 5)); }
  const beast = beasts.at(-1); let seen = 0;
  for (const line of lines) {
    for (let i = 0; i < 12; i++) e.update(0.1, line);
    beast.loaded = true; // comes late the first time
    for (let i = 0; i < 6; i++) e.update(0.1, line);
    const at = camera.position.toArray(), pose = beast.time; for (let i = 0; i < 10; i++) e.update(0.1, line);
    expect(e.shown).toBe(line); expect(camera.position.toArray()).toEqual(at);
    if (BEATS[line].beast) { seen++; expect(pose, line).toBeGreaterThan(2); expect(beast.time - pose, line).toBeLessThan(0.01); }
  }
  expect(seen).toBeGreaterThan(0); e.dispose();
});
