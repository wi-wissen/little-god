import { describe, expect, it } from 'vitest';
import { fitAt, handScale, leadOf, restAt } from '../../src/game/handPlace.js';
import { surfaceAt } from '../../src/game/pick.js';
import { H, makeEngine, W } from './helpers.js';

const L = { buttons: 1 };
/** Steep land: 40 degrees along x, waves along z */
const hills = (g) => { g.sim.terrain.heightAt = (x, z) => Math.round(60000 + (x - 256000) * 0.84 + 4000 * Math.sin(z / 9000)); g.rig.lookAt(256, 256, { dist: g.rig.dist, instant: true }); g.rig.update(0); return g; };
const px = (g, p = g.world.hand.at) => g.screen(p.x, p.y, p.z);
const under = (g, x, y, tol = 0.01) => { const [a, b] = px(g); expect(Math.abs(a - x)).toBeLessThan(tol); expect(Math.abs(b - y)).toBeLessThan(tol); };

describe('the free hand is where the pointer is', () => {
  for (const steep of [false, true]) for (const dist of [9, 60, 250]) it(`in the same frame, over ground and things, ${steep ? 'on a slope' : 'on flat land'}, from ${dist} m`, () => {
    const g = makeEngine({ dist }); if (steep) hills(g);
    for (let i = 0; i < 12; i++) g.put(i % 2 ? 'tree' : 'rock', 250 + i, 250 + ((i * 5) % 12), { size: 1000 });
    for (let i = 0; i < 40; i++) {
      const x = 120 + ((i * 337) % 760), y = 300 + ((i * 211) % 420);
      g.fire('pointermove', x, y); g.handControl.update(0.001); under(g, x, y);
      const { at } = g.world.hand; expect(at.y).toBeGreaterThan(surfaceAt(g.sim.terrain, at.x, at.z));
    }
  });
  it('also while the camera moves, and while the land is pulled', () => {
    const g = makeEngine(); g.fire('pointermove', 400, 500);
    g.input.keydown({ code: 'KeyD', target: null }); for (let i = 0; i < 20; i++) { g.frames(1); under(g, 400, 500); }
    g.input.keys.clear(); g.frames(20); g.fire('pointerdown', 400, 500, L);
    for (let i = 1; i < 15; i++) { g.fire('pointermove', 400 + i * 9, 500 - i * 4, L); g.frames(1); under(g, 400 + i * 9, 500 - i * 4); }
  });
  it('means the ground under the pointer, whatever its height: that is what the simulation hears', () => {
    const g = makeEngine(); g.fire('pointermove', 640, 520); g.frames(12);
    const { mark } = g.world.hand, [x, y] = g.screen(mark.x, surfaceAt(g.sim.terrain, mark.x, mark.z), mark.z); expect(Math.abs(x - 640) + Math.abs(y - 520)).toBeLessThan(0.5);
    const told = g.sim.gods[0].hand; expect(Math.hypot(told.x / 1000 - mark.x, told.z / 1000 - mark.z)).toBeLessThan(0.01);
  });
  it('after it has let go: under the pointer at once, only its height glides down', () => {
    const g = makeEngine(), rock = g.put('rock', 256, 256, { size: 1500 }), p = g.on(rock);
    g.fire('pointermove', ...p); g.fire('pointerdown', ...p, L); g.frames(20); g.fire('pointerup', ...p);
    for (let i = 0; i < 40 && g.handControl.carry; i++) g.frames(1);
    expect(g.handControl.carry).toBe(null); let last = Infinity;
    for (let i = 0; i < 20; i++) { g.frames(1); under(g, ...p); const { y } = g.world.hand.at; expect(y).toBeLessThan(last + 0.02); last = y; }
  });
  it('a held thing goes exactly as far as the pointer, without trailing', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man);
    g.fire('pointermove', ...p); g.fire('pointerdown', ...p, L); g.fire('pointermove', p[0] + 20, p[1], L); g.frames(30);
    for (let i = 1; i < 10; i++) {
      const x = p[0] + 20 + i * 25; g.fire('pointermove', x, p[1], L); g.handControl.update(0.001);
      const { ground } = g.handControl, { at } = g.world.hand; expect(Math.hypot(at.x - ground.x, at.z - ground.z)).toBeLessThan(0.001);
    }
  });
});

describe('height', () => {
  it('stays above slopes, and as far along the line of sight as they allow', () => {
    const terrain = { heightAt: (x) => Math.max(0, x) }, ray = { ox: 10, oy: 40, oz: 0, dx: 0.6, dy: -0.8, dz: 0 };
    // meets x = y at 10 + 0.6 s = 40 - 0.8 s
    const s = 30 / 1.4, p = restAt(ray, s, /** @type {any} */ (terrain)), d = (p.x - ray.ox) / ray.dx;
    expect(p.y - p.x).toBeGreaterThanOrEqual(0.75 * handScale(d) - 1e-9); expect(p.y - p.x).toBeLessThan(0.75 * handScale(d) + 0.05);
    expect((p.y - ray.oy) / ray.dy).toBeCloseTo(d, 9);
    expect(restAt(ray, s, /** @type {any} */ (terrain), { loaded: true }).y).toBeGreaterThan(p.y);
  });
  it('the hand is half as large as it was', () => { for (const d of [32, 60, 90, 200]) expect(handScale(d) / (d / 32) ** 0.8).toBeCloseTo(0.5); });
});

describe('at the edge of the picture', () => {
  const cam = { fov: 40, aspect: 1.6 };
  it('gets smaller as the room does, then gives way to the pointer of the system', () => {
    expect(fitAt(0, 0, 60, cam)).toBe(1); let last = 1;
    for (let x = 0.8; x <= 1.2; x += 0.005) { const f = fitAt(x, 0, 60, cam); expect(f).toBeLessThanOrEqual(last); expect(fitAt(-x, 0, 60, cam)).toBeCloseTo(f, 9); last = f; }
    for (const [x, y] of [[1, 0], [0, 1], [0, -1], [-0.99, 0.5], [3, 0]]) expect(fitAt(x, y, 60, cam)).toBe(0);
  });
  it('the pointer of the system is there whenever the hand is not, and goes as soon as there is room', () => {
    const g = makeEngine(), { style } = g.canvas, to = (x, y) => { g.fire('pointermove', x, y); g.frames(2); };
    to(500, 400); expect(g.world.hand.fit).toBe(1); expect(style.cursor).toBe('none');
    to(500, H - 2); expect(g.world.hand.fit).toBe(0); expect(style.cursor).toBe('');
    to(500, 400); expect(g.world.hand.fit).toBe(1); expect(style.cursor).toBe('none');
    g.fire('pointerleave', 0, 0); g.frames(1); expect(g.world.hand.visible).toBe(false); expect(style.cursor).toBe('');
    g.fire('pointermove', 500, 400); g.handControl.update(0.001); expect(g.world.hand.visible).toBe(true); under(g, 500, 400);
  });
  it('let go of the land outside the picture, no hand stays behind', () => {
    const g = makeEngine(); g.fire('pointerdown', 500, 600, L); g.fire('pointermove', 500, H + 60, L); g.frames(2); expect(g.world.hand.fit).toBe(0);
    g.fire('pointerup', 500, H + 60); g.frames(2); expect(g.world.hand.visible).toBe(false);
  });
  it('a held thing waits inside when the pointer goes out, and is back with it', () => {
    const g = makeEngine(), man = g.put('person', 256, 256), p = g.on(man);
    expect(leadOf({ nx: 0.99, ny: 0.2, on: true })).toEqual({ nx: 0.99, ny: 0.2, out: false });
    g.sim.refuse.release = 'err.influence';
    g.fire('pointermove', ...p); g.fire('pointerdown', ...p, L); g.frames(20); g.fire('pointermove', W + 80, 400, L); g.frames(1);
    g.fire('pointerup', W + 80, 400); g.frames(40); expect(g.handControl.carrying).toBe(true); expect(g.world.hand.visible).toBe(true);
    const [x, y] = px(g); expect(x).toBeLessThan(W * 0.95); expect(y).toBeGreaterThan(20);
    g.fire('pointermove', 450, 500); g.frames(10); const { ground } = g.handControl, { at } = g.world.hand; expect(Math.hypot(at.x - ground.x, at.z - ground.z)).toBeLessThan(0.1);
  });
});
