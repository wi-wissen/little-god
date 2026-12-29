import { shown } from '../../src/render/near/shown.js';
import { describe, it, expect } from 'vitest';
import { CameraRig, CLEARANCE, CLOSE_DIST, EYE_LOW, MARGIN, MAX_DIST, MIN_DIST } from '../../src/game/CameraRig.js';
import { pickGround, surfaceAt } from '../../src/game/pick.js';
import { makeCamera, makeSim } from './helpers.js';

const sim = makeSim(), { terrain } = sim;
const rigAt = (x = 256, z = 256, dist = 60) => { const r = new CameraRig(makeCamera(), () => terrain); r.lookAt(x, z, { dist, instant: true }); r.update(0); return r; };
/** Where a point of the world is seen, by the real camera */
const seen = (rig, p) => { rig.update(0); const v = rig.camera.position.clone().set(p.x, p.y, p.z).project(rig.camera); return [v.x, v.y]; };
const near = (a, b, tol = 0.002) => { expect(Math.abs(a[0] - b[0])).toBeLessThan(tol); expect(Math.abs(a[1] - b[1])).toBeLessThan(tol); };
const ground = (rig, nx, ny) => pickGround(rig.ray(nx, ny), terrain);
const above = (rig) => { const e = rig.eye; return e.y - surfaceAt(terrain, e.x, e.z); };

describe('CameraRig', () => {
  it('computes the same rays as the camera', () => {
    const rig = rigAt();
    rig.rotate(1.1, 0.1);
    near(seen(rig, ground(rig, 0.4, -0.3)), [0.4, -0.3], 1e-6);
  });

  it('keeps the dragged ground under the pointer', () => {
    for (const dist of [12, 40, 120, 300]) {
      const rig = rigAt(256, 256, dist), p = ground(rig, 0.1, 0.05);
      rig.startDrag(0.1, 0.05);
      for (let i = 1; i <= 10; i++) { const to = [0.1 - i * 0.04, 0.05 - i * 0.03]; rig.drag(...to, i * 16); near(seen(rig, p), to); }
      rig.drag(0.1, 0.05, 200);
      near(seen(rig, p), [0.1, 0.05]);
    }
  });

  it('does not shoot away when dragging into the sky', () => {
    const rig = rigAt(256, 256, 30);
    rig.pitch = 0.3;
    rig.startDrag(0, 0);
    const { x, z } = rig;
    rig.drag(0, 1, 16);
    expect(Math.hypot(rig.x - x, rig.z - z)).toBeLessThan(30 * 6);
    expect(Number.isFinite(rig.y)).toBe(true);
  });

  it('zooms to the pointer, in and out', () => {
    const rig = rigAt(256, 256, 150), p = ground(rig, -0.35, 0.2);
    for (let i = 0; i < 8; i++) { rig.zoomNow(0.85, -0.35, 0.2); near(seen(rig, p), [-0.35, 0.2]); }
    expect(rig.dist).toBeLessThan(60);
    for (let i = 0; i < 6; i++) { rig.zoomNow(1.2, -0.35, 0.2); near(seen(rig, p), [-0.35, 0.2]); }
  });

  it('applies the wheel softly, at once with reduced motion', () => {
    const rig = rigAt(256, 256, 100);
    rig.zoomAt(0.5, 0, 0);
    rig.update(0.016);
    expect(rig.dist).toBeGreaterThan(60);
    for (let i = 0; i < 60; i++) rig.update(0.016);
    expect(rig.wheel).toBeNull();
    expect(rig.dist).toBeGreaterThan(40); expect(rig.dist).toBeLessThan(60);
    const calm = rigAt(256, 256, 100);
    calm.calm = { matches: true };
    calm.zoomAt(0.5, 0, 0);
    expect(calm.dist).toBeLessThan(60);
  });

  it('stays within its distances and gets flatter close to the ground', () => {
    const rig = rigAt(256, 256, 100), wide = rig.tilt;
    for (let i = 0; i < 80; i++) { rig.zoomNow(0.8, 0.1, -0.2); expect(rig.dist).toBeGreaterThanOrEqual(MIN_DIST - 1e-6); expect(above(rig)).toBeGreaterThan(CLEARANCE - 0.01); }
    expect(rig.dist).toBeLessThan(MIN_DIST * 2.5);
    expect(rig.tilt).toBeLessThan(wide * 0.7);
    for (let i = 0; i < 80; i++) { rig.zoomNow(1.25, 0.1, -0.2); expect(rig.dist).toBeLessThanOrEqual(MAX_DIST + 1e-6); }
    expect(rig.dist).toBeGreaterThan(MAX_DIST * 0.7);
    expect(rig.eye.y).toBeLessThan(MAX_DIST * 1.6);
  });

  it('turns around the point under the fingers', () => {
    const rig = rigAt(256, 256, 80), p = ground(rig, 0.3, 0.1);
    for (let i = 0; i < 20; i++) rig.rotateAt(0.05, 0.3, 0.1);
    near(seen(rig, p), [0.3, 0.1], 0.01);
    expect(rig.yaw).toBeCloseTo(1);
  });

  it('never leaves the land and never goes below the ground', () => {
    const rig = rigAt(256, 256, 20);
    rig.pitch = 0.3;
    for (const [x, z] of [[1, 0], [0, -1], [-1, 0], [0, 1]]) for (let i = 0; i < 700; i++) {
      Object.assign(rig.drive, { x, z, turn: i % 200 < 20 ? 1 : 0 });
      rig.update(0.05);
      expect(above(rig)).toBeGreaterThan(CLEARANCE - 0.01);
      for (const v of [rig.x, rig.z]) { expect(v).toBeGreaterThanOrEqual(-MARGIN); expect(v).toBeLessThanOrEqual(512 + MARGIN); }
    }
    const flying = rigAt(100, 250, 60);
    for (let i = 0; i < 60; i++) { flying.startDrag(0, 0.2); flying.drag(0.7, -0.8, i); flying.endDrag(); }
    expect(flying.x).toBeGreaterThanOrEqual(-MARGIN - 1e-6);
  });

  it('glides on after a flick, not after a rest and not with reduced motion', () => {
    const flick = (rig, rest) => { rig.startDrag(0, 0); for (let i = 1; i <= 6; i++) rig.drag(i * 0.05, 0, i * 16); rig.endDrag(96 + rest); const { x } = rig; for (let i = 0; i < 90; i++) rig.update(0.016); return Math.abs(rig.x - x); };
    expect(flick(rigAt(), 5)).toBeGreaterThan(3);
    expect(flick(rigAt(), 200)).toBe(0);
    const calm = rigAt();
    calm.calm = { matches: true };
    expect(flick(calm, 5)).toBe(0);
  });

  it('flies to a place and stops there', () => {
    const rig = rigAt();
    rig.lookAt(200, 220, { dist: 40 });
    rig.update(0.05);
    expect(rig.x).toBeGreaterThan(201);
    for (let i = 0; i < 40; i++) rig.update(0.05);
    expect([rig.x, rig.z]).toEqual([200, 220]);
    expect(rig.dist).toBeCloseTo(40);
  });
});

describe('few pictures a second', () => {
  const go = (drive, dt, s = 1.2) => { const rig = rigAt(256, 256, 60); Object.assign(rig.drive, drive); for (let i = 0; i < Math.round(s / dt); i++) rig.update(dt); return rig; };
  it('keys move, turn and zoom as far as with many', () => {
    for (const dt of [1 / 20, 1 / 10, 0.2, 0.4]) {
      const a = go({ x: 1 }, 1 / 120), b = go({ x: 1 }, dt); expect(Math.abs(b.x - a.x) / (a.x - 256)).toBeLessThan(0.02);
      expect(go({ turn: 1 }, dt).yaw / go({ turn: 1 }, 1 / 120).yaw).toBeCloseTo(1, 2);
      expect(go({ zoom: 1 }, dt).dist / go({ zoom: 1 }, 1 / 120).dist).toBeCloseTo(1, 1);
    }
  });
});

it('on steep land no movement brings the eye into the ground', () => {
  const steep = { heightAt: (x, z) => Math.round(40000 + 25000 * Math.sin(x / 14000) + 18000 * Math.cos(z / 11000)) }, rig = new CameraRig(makeCamera(), () => /** @type {any} */ (steep));
  rig.lookAt(256, 256, { dist: 40, instant: true }); const ok = () => { rig.update(0.05); const { x, y, z } = rig.camera.position; expect(y - surfaceAt(steep, x, z)).toBeGreaterThan(CLEARANCE - 0.01); };
  for (let i = 0; i < 400; i++) {
    const a = Math.sin(i * 1.7), b = Math.cos(i * 2.3);
    if (i % 5 === 0) rig.rotate(a, b * 0.4); else if (i % 5 === 1) rig.zoomNow(1 + 0.4 * b, a * 0.8, b * 0.8); else if (i % 5 === 2) { rig.startDrag(0, -0.2); rig.drag(a * 0.8, b * 0.8, i); rig.endDrag(i + 1); } else if (i % 5 === 3) rig.lookAt(256 + a * 90, 256 + b * 90, { dist: 20 + 15 * a }); else Object.assign(rig.drive, { x: a, z: b, turn: a, tilt: b, zoom: b });
    ok(); ok();
  }
});

describe('among people', () => {
  /** Two people and a house on flat ground @returns rig above them, with walls and people */
  const village = (things = true) => {
    const w = makeSim(), g = surfaceAt(w.terrain, 256, 256);
    const rig = new CameraRig(makeCamera(), () => w.terrain, things ? () => w : null), add = (kind, x, z, o) => { const e = w.add({ kind, x: x * 1000, z: z * 1000, ...o }); return e; };
    const a = add('person', 256, 256), b = add('person', 256.8, 254), house = add('building', 262, 256, { w: 6000, d: 5000, h: 5000, rot: 300 });
    rig.lookAt(256, 256, { dist: 60, instant: true }); rig.update(0);
    return { rig, w, a, b, house, g };
  };
  const gap = (rig, e) => { const c = rig.camera.position; return Math.hypot(c.x - e.x / 1000, c.z - e.z / 1000); };
  /** Metres to the wall, below 0 inside */
  const wall = (rig, e) => { const c = rig.camera.position, a = (e.rot * Math.PI) / 2048, x = c.x - e.x / 1000, z = c.z - e.z / 1000, u = Math.abs(x * Math.cos(a) - z * Math.sin(a)) - e.w / 2000, v = Math.abs(x * Math.sin(a) + z * Math.cos(a)) - e.d / 2000; return Math.max(u, v); };
  const at = (rig, e, up = 1.45) => seen(rig, { x: e.x / 1000, y: surfaceAt(terrain, e.x / 1000, e.z / 1000) + up, z: e.z / 1000 });

  it('the overview is the same with and without people below', () => {
    const p = village(true).rig, q = village(false).rig;
    for (const act of [(r) => r.zoomNow(0.7, 0.2, 0.1), (r) => r.rotate(0.4, 0.1), (r) => { r.startDrag(0, 0); r.drag(0.2, 0.1, 16); r.endDrag(99); }, (r) => r.zoomNow(0.75, -0.3, 0)]) { act(p); act(q); p.update(0.016); q.update(0.016); for (const k of ['x', 'y', 'z', 'dist', 'yaw', 'tilt']) expect(p[k]).toBeCloseTo(q[k], 9); }
    expect(p.dist).toBeGreaterThan(21);
  });
  it('goes down to the face under the pointer, softly, and stops before it', () => {
    const { rig, a } = village(); let last = rig.eye;
    for (let i = 0; i < 90; i++) { rig.zoomNow(0.94, ...at(rig, a)); rig.update(0); const e = rig.eye; expect(Math.hypot(e.x - last.x, e.y - last.y, e.z - last.z)).toBeLessThan(0.12 * rig.dist + 0.15); last = e; expect(gap(rig, a)).toBeGreaterThan(1); }
    expect(rig.dist).toBeCloseTo(CLOSE_DIST); expect(gap(rig, a)).toBeLessThan(2.2); expect(above(rig)).toBeGreaterThan(EYE_LOW - 0.01); expect(above(rig)).toBeLessThan(2); expect(Math.abs(rig.tilt)).toBeLessThan(0.15);
    const [x, y] = at(rig, a); expect(Math.abs(x)).toBeLessThan(0.7); expect(Math.abs(y)).toBeLessThan(0.7);
    for (let i = 0; i < 60; i++) rig.zoomNow(1.1, 0, 0); expect(rig.dist).toBeGreaterThan(40); expect(rig.low).toBe(0); expect(above(rig)).toBeGreaterThan(15);
  });
  it('the wheel and two fingers that hold the ground behind somebody lead to him too', () => {
    const { rig, a } = village(); rig.zoomNow(0.3, ...at(rig, a, 1)); const n = at(rig, a, 1);
    for (let i = 0; i < 12; i++) { rig.zoomAt(0.75, ...n); for (let j = 0; j < 12; j++) rig.update(0.016); }
    expect(gap(rig, a)).toBeGreaterThan(1); expect(gap(rig, a)).toBeLessThan(3.5); expect(rig.dist).toBeCloseTo(CLOSE_DIST, 1);
    const t = village(), m = at(t.rig, t.a, 1); t.rig.zoomNow(0.4, ...m); const k = at(t.rig, t.a, 1); t.rig.startDrag(...k); for (let i = 0; i < 60; i++) t.rig.zoomNow(0.95, ...k, t.rig.grab.p); t.rig.update(0);
    expect(gap(t.rig, t.a)).toBeGreaterThan(1); expect(gap(t.rig, t.a)).toBeLessThan(3.5);
  });
  it('never goes through walls or people, whatever the player does', () => {
    const { rig, a, b, house } = village(); for (let i = 0; i < 60; i++) rig.zoomNow(0.94, ...at(rig, a)); rig.update(0);
    let hit = 0; const ok = () => { rig.update(0.016); expect(wall(rig, house)).toBeGreaterThan(0.7); expect(gap(rig, a)).toBeGreaterThan(1); expect(gap(rig, b)).toBeGreaterThan(1); expect(above(rig)).toBeGreaterThan(EYE_LOW - 0.01); if (wall(rig, house) < 0.8) hit++; };
    for (const [x, z, turn] of [[1, 0, 0], [0, -1, 0], [1, -1, 0.3], [-1, 0, 0], [0, 1, 1], [1, 1, -1], [1, 0, 0], [-1, -1, 0.5]]) { Object.assign(rig.drive, { x, z, turn }); for (let i = 0; i < 200; i++) ok(); }
    Object.assign(rig.drive, { x: 0, z: 0, turn: 0 }); for (let i = 0; i < 80; i++) ok();
    // straight at the wall
    rig.yaw = Math.atan2(rig.eye.x - 262, rig.eye.z - 256); rig.drive.z = -1; for (let i = 0; i < 400; i++) ok(); rig.drive.z = 0; expect(hit).toBeGreaterThan(20);
    for (let i = 0; i < 60; i++) { rig.rotate(0.3, i % 2 ? 0.2 : -0.2); ok(); rig.rotateAt(0.2, 0.3, 0); ok(); rig.zoomNow(i % 9 ? 0.8 : 1.4, 0.4, 0.1); ok(); }
  });
  it('gives way to somebody who walks into it', () => {
    const { rig, w, a } = village(); for (let i = 0; i < 90; i++) rig.zoomNow(0.94, ...at(rig, a)); rig.update(0); const e = rig.eye;
    w.move(a, Math.round(e.x * 1000) + 300, Math.round(e.z * 1000)); for (let i = 0; i < 90; i++) rig.update(0.016); expect(gap(rig, a)).toBeGreaterThan(1);
  });
  it('who plays in a small scene stops the camera where he is seen, not where his citizen stands', () => {
    const { rig, w, a, b, house } = village(); w.move(a, 254800, 256000); w.move(b, 257300, 256000); house.x += 9000;
    const p = { x: 255.7, z: 256 }, q = { x: 256.35, z: 256 }; shown.set(a.id, p).set(b.id, q);
    try {
      const to = (c) => seen(rig, { x: c.x, y: surfaceAt(terrain, c.x, c.z) + 1.4, z: c.z }), far = (c) => Math.hypot(rig.eye.x - c.x, rig.eye.z - c.z);
      for (let i = 0; i < 90; i++) { rig.zoomNow(0.94, ...to({ x: 256.03, z: 256 })); rig.update(0); expect(far(p)).toBeGreaterThan(1); expect(far(q)).toBeGreaterThan(1); }
      expect(rig.dist).toBeCloseTo(CLOSE_DIST); expect(far(p)).toBeLessThan(2.5); expect(rig.eye.z).toBeGreaterThan(256); for (const c of [p, q]) expect(Math.abs(to(c)[0])).toBeLessThan(1);
    } finally { shown.clear(); }
  });
  it('walks slowly there, and flies back to the overview', () => {
    const { rig, a } = village(); for (let i = 0; i < 90; i++) rig.zoomNow(0.94, ...at(rig, a)); rig.yaw += 2; const { x, z } = rig; rig.drive.x = 1; for (let i = 0; i < 60; i++) rig.update(0.016); expect(Math.hypot(rig.x - x, rig.z - z)).toBeLessThan(3); rig.drive.x = 0; for (let i = 0; i < 40; i++) rig.update(0.016);
    rig.lookAt(200, 220, { dist: 40 }); for (let i = 0; i < 90; i++) rig.update(0.016); expect(rig.low).toBe(0); expect(rig.dist).toBeCloseTo(40); expect(Math.abs(rig.y - rig.base(200, 220))).toBeLessThan(0.1); expect([rig.x, rig.z]).toEqual([200, 220]);
  });
});

it('a flight knows where the eye will be, and looking there changes nothing', () => {
  const rig = rigAt(); expect(rig.arrival()).toBe(null); rig.lookAt(200, 220, { dist: 20 }); const was = JSON.stringify([rig.x, rig.y, rig.z, rig.dist, rig.flat, rig.low]), end = rig.arrival(); expect(JSON.stringify([rig.x, rig.y, rig.z, rig.dist, rig.flat, rig.low])).toBe(was);
  for (let i = 0; i < 120 && rig.flight; i++) rig.update(0.016); expect(rig.arrival()).toBe(null); for (const k of ['x', 'y', 'z']) expect(rig.eye[k]).toBeCloseTo(end[k], 1);
});
