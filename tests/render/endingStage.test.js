// The staging itself, without a picture: every ending is built, plays all its lines and leaves nothing behind.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import * as T from 'three';
import { Sim } from '../../src/sim/sim.js';
import { createEnding } from '../../src/render/ending/index.js';
import { linesOf } from '../../src/render/ending/plan.js';

beforeAll(() => {
  const data = (w = 64, h = 64) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const context = (c) => new Proxy({}, { get: (t, k) => t[k] ?? (k === 'canvas' ? c : k === 'createImageData' ? data : k === 'getImageData' ? (_, __, w, h) => data(w, h) : k === 'measureText' ? () => ({ width: 10 }) : /Gradient|Pattern/.test(String(k)) ? () => ({ addColorStop() {}, setTransform() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  vi.stubGlobal('document', { createElement: () => { const c = { width: 64, height: 64, style: {} }; c.getContext = () => (c.g ??= context(c)); return c; }, createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {} }) });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));
});
afterAll(() => vi.unstubAllGlobals());

it.each(['g', 'b', 'n'])('ending %s: from the first line to the last, and the world is as before', { timeout: 120_000 }, async (way) => {
  const sim = new Sim({ land: 'lindra' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1.6, 0.5, 2000), staged = [], before = sim.hash();
  const mask = { size: 512, data: new Uint8Array(512 * 512 * 4).fill(7), touch() {} };
  const world = { sim, groundMask: mask, stage: (on) => staged.push(on), particles: { emit() {} } };
  world.ctx = { sim, scene, camera, quality: { tier: 'low' }, god: 0, world, align: { at: () => 0.5, version: 0 }, hand: {}, renderer: { capabilities: { getMaxAnisotropy: () => 1 } } };
  const warn = vi.spyOn(console, 'warn'), e = createEnding(world, way), lines = linesOf(way);
  while (e.state === 'load') { e.update(0.1, lines[0]); await new Promise((done) => setTimeout(done, 5)); }
  expect(e.state).toBe('on'); expect(staged).toHaveLength(1);
  for (const line of lines) { for (let i = 0; i < 30; i++) e.update(0.1, line); expect(e.shown).toBe(line); expect(e.dark).toBeLessThan(0.5); expect(camera.position.toArray().every(Number.isFinite)).toBe(true); }
  // Words left out: the closing picture
  for (let i = 0; i < 20; i++) e.update(0.1, ''); expect(e.shown).toBe(`after.${way}`);
  e.dispose(); e.dispose();
  expect(staged).toEqual([expect.objectContaining({ phase: expect.any(Number) }), null]);
  expect(scene.children).toHaveLength(0); expect(camera.fov).toBe(40); expect(camera.view?.enabled ?? false).toBe(false);
  expect(mask.data.every((v) => v === 7)).toBe(true); expect(sim.hash()).toBe(before);
  expect(warn.mock.calls.filter(([m]) => String(m).includes('ending'))).toEqual([]); warn.mockRestore();
});

it('prepared while the game goes on: out of sight, the camera is left alone, and the curtain rises when the end comes', { timeout: 120_000 }, async () => {
  const sim = new Sim({ land: 'lindra' }), scene = new T.Scene(), camera = new T.PerspectiveCamera(33, 1.6, 0.5, 2000), staged = [], compiled = [];
  const world = { sim, stage: (on) => staged.push(on), particles: { emit() {} } };
  world.ctx = { sim, scene, camera, quality: { tier: 'medium' }, god: 0, world, align: { at: () => 0.5, version: 0 }, hand: {}, renderer: { capabilities: { getMaxAnisotropy: () => 1 }, initTexture() {}, compile(o, _, lit) { let lamps = 0; lit.traverseVisible((l) => { if (l.isPointLight) lamps++; }); o.traverse((m) => compiled.push([m, lamps])); } } };
  const e = createEnding(world, 'b', { ahead: true });
  for (let i = 0; i < 20000 && !e.idle; i++) { e.update(0.016, ''); if (i % 10 === 0) await new Promise((done) => setTimeout(done)); }
  expect(e.idle).toBe(true); expect(e.state).toBe('load'); expect(e.root.visible).toBe(false); expect(e.dark).toBe(0); expect(staged).toEqual([]); expect(camera.fov).toBe(33);
  // Every program once, and with the two lamps of the evil stage
  expect(compiled.length).toBeGreaterThan(20); expect(compiled.every(([, n]) => n === 2)).toBe(true);
  e.go(); for (let i = 0; i < 400 && e.state === 'load'; i++) { e.update(0.1, 'end.b1'); await new Promise((done) => setTimeout(done, 10)); }
  expect(e.state).toBe('on'); expect(e.shown).toBe('end.b1'); e.dispose(); expect(scene.children).toHaveLength(0);
});
