// Camera above the land, in plain numbers (metres, radians), so that its maths can be tested without a picture.
//
// State: point looked at (x, y, z), distance, direction (yaw) and tilt (pitch). All direct movements (drag, zoom, turn) pin a
// point of the world under the pointer: choose the direction of view, then put the eye on the ray that leads to this point.
// Afterwards the point looked at is measured anew along the view (settle), which never moves the picture.
//
// Closer than MIN_DIST the camera leaves the overview: it sinks to the height of the eyes, looks level and stops before walls and people.
// This needs `things` (the simulation); without it the overview ends at MIN_DIST.

import { footOf, pickEntity, pickGround, sizeOf, surfaceAt } from './pick.js';
import { SIZE } from '../sim/terrain.js';
import { shown } from '../render/near/shown.js';

export const MIN_DIST = 8, MAX_DIST = 400;
/** Closest to somebody, face to face */
export const CLOSE_DIST = 1.5;
export const PITCH_MIN = 0.3, PITCH_MAX = 1.5;
/** From this distance on the view gets flatter on the way down to the ground */
const FLAT_FROM = 60;
/** How far the point looked at may leave the land */
export const MARGIN = 40;
/** The eye stays this far above ground and water */
export const CLEARANCE = 1.6;
/** The same face to face, and how level the look is there */
export const EYE_LOW = 1.3, LEVEL = 0.07;
/** Up to this distance walls and people stop the camera; metres to the middle of a person and to a wall. The picture begins half a metre before the eye. */
const SOLID = 14, KEEP = { person: 1.05, wall: 0.75 };
const STOPS = ['person', 'creature', 'animal', 'tree', 'rock', 'engine'], AIMS = ['person', 'creature', 'animal'];
const LAND = SIZE / 1000;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
/** 0 far away … 1 as close as the overview goes */
const nearness = (dist) => smooth(clamp((FLAT_FROM - dist) / (FLAT_FROM - MIN_DIST), 0, 1));
/** 0 overview … 1 face to face */
const intimacy = (dist) => smooth(clamp((MIN_DIST - dist) / (MIN_DIST - CLOSE_DIST), 0, 1));
const mix = (a, b, k) => a + (b - a) * k;
/** Longest step of a movement (s) */
const STEP = 0.05;
const RING = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]];

export class CameraRig {
  /** @param {import('three').PerspectiveCamera} camera @param {() => import('../sim/terrain.js').Terrain} terrain @param {(() => import('../sim/sim.js').Sim) | null} [things] where walls and people stand */
  constructor(camera, terrain, things = null) {
    this.camera = camera;
    this.things = things;
    this.terrain = terrain;
    /** Point looked at, distance, direction, tilt above the horizon (as set; `tilt` is what is shown) */
    this.x = 256; this.y = 0; this.z = 300; this.dist = 90; this.yaw = 0; this.pitch = 0.75;
    /** Share of the flattening near the ground; share of the way from the overview down to the eyes */
    this.flat = 0; this.low = 0;
    /** Continuous wishes of keys and screen edges, −1 … 1; Input sets them every frame. x right, z towards the viewer */
    this.drive = { x: 0, z: 0, turn: 0, tilt: 0, zoom: 0 };
    this.speed = { x: 0, z: 0, turn: 0, tilt: 0, zoom: 0 };
    /** Ground held by the pointer, wheel still to be applied, gliding after a drag, flight to a place */
    this.grab = null; this.wheel = null; this.glide = null; this.flight = null;
    /** How far the player has led the view by hand so far: metres, radians, closer as a logarithm. Flights do not count (Engine.tellWhere) */
    this.led = { move: 0, turn: 0, zoom: 0 };
    this.calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };
    this.y = this.base(this.x, this.z);
  }

  // ---------- geometry ----------

  /** Tilt that is shown: flatter close to the ground, like standing in the meadow; level among people. */
  get tilt() { const t = this.pitch * (1 - 0.5 * this.flat); return this.low ? mix(t, (this.pitch - 0.75) * 0.5 + LEVEL, this.low) : t; }

  /** How close the camera may go. */
  get nearest() { return this.things ? CLOSE_DIST : MIN_DIST; }

  /** Height the camera follows: ground around a place, evened out. */
  base(x, z) {
    const t = this.terrain(), r = clamp(this.dist * 0.2, 3, 30);
    let s = surfaceAt(t, x, z) * 2;
    for (let i = 0; i < 6; i++) s += surfaceAt(t, x + Math.cos((i * Math.PI) / 3) * r, z + Math.sin((i * Math.PI) / 3) * r);
    return s / 8 + this.low * 1.4;
  }

  /** Lowest height allowed for the eye. */
  floor(x, z) {
    const t = this.terrain();
    let h = 0;
    for (const [i, j] of RING) h = Math.max(h, surfaceAt(t, x + i, z + j));
    return h + mix(CLEARANCE, EYE_LOW, this.low);
  }

  /** Where the camera is. */
  get eye() {
    const c = Math.cos(this.tilt) * this.dist, x = this.x + Math.sin(this.yaw) * c, z = this.z + Math.cos(this.yaw) * c;
    return { x, y: Math.max(this.y + Math.sin(this.tilt) * this.dist, this.floor(x, z)), z };
  }

  /** Unit direction through a point of the screen. @param {number} nx −1 … 1 @param {number} ny −1 … 1, upwards */
  dir(nx, ny) {
    const p = this.tilt, sp = Math.sin(p), cp = Math.cos(p), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    const v = Math.tan((this.camera.fov * Math.PI) / 360) * ny, u = Math.tan((this.camera.fov * Math.PI) / 360) * this.camera.aspect * nx;
    const x = -sy * cp + cy * u - sy * sp * v, y = -sp + cp * v, z = -cy * cp - sy * u - cy * sp * v, l = Math.hypot(x, y, z);
    return { x: x / l, y: y / l, z: z / l };
  }

  /** View ray for pick.js. @returns {import('./pick.js').Ray} */
  ray(nx, ny) { const e = this.eye, d = this.dir(nx, ny); return { ox: e.x, oy: e.y, oz: e.z, dx: d.x, dy: d.y, dz: d.z }; }

  /** Metres per pixel at a distance of one metre. */
  pixel(height) { return (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / Math.max(1, height); }

  /** Point of a level plane under the pointer; near the horizon and in the sky at most `range` away (horizontally). */
  onPlane(nx, ny, h, range) {
    const e = this.eye, d = this.dir(nx, ny), hor = Math.max(1e-9, Math.hypot(d.x, d.z)), drop = e.y - h;
    const far = drop > 0 && d.y < 0 ? Math.min(range, (drop / -d.y) * hor) : range;
    return { x: e.x + (d.x / hor) * far, y: h, z: e.z + (d.z / hor) * far };
  }

  // ---------- pinned movements ----------

  /** Put the eye there, keep the direction of view. */
  place(x, y, z, dist) {
    const c = Math.cos(this.tilt) * dist;
    this.dist = dist;
    this.x = x - Math.sin(this.yaw) * c; this.y = y - Math.sin(this.tilt) * dist; this.z = z - Math.cos(this.yaw) * c;
    this.bound();
    this.settle();
  }

  bound() {
    this.x = clamp(this.x, -MARGIN, LAND + MARGIN);
    this.z = clamp(this.z, -MARGIN, LAND + MARGIN);
    this.pitch = clamp(this.pitch, PITCH_MIN, PITCH_MAX);
  }

  /** Measure the point looked at along the view. The picture stays as it is. */
  settle() {
    // a level look finds the ground much too far away
    if (this.dist < MIN_DIST) return;
    const e = this.eye, hit = pickGround(this.ray(0, 0), this.terrain(), this.dist * 2.5);
    // behind an edge or outside the limits: keep the old measure
    if (!hit || hit.s < Math.max(this.dist * 0.3, MIN_DIST) || hit.s > MAX_DIST) return;
    if (hit.x < -MARGIN || hit.z < -MARGIN || hit.x > LAND + MARGIN || hit.z > LAND + MARGIN) return;
    const d = this.dir(0, 0);
    this.dist = hit.s; this.x = e.x + d.x * hit.s; this.y = e.y + d.y * hit.s; this.z = e.z + d.z * hit.s;
  }

  /** Put the eye on the ray through (nx, ny) at distance s from point p, but never into the ground. */
  pin(p, nx, ny, s, dist) {
    const d = this.dir(nx, ny);
    let x, y, z;
    for (let i = 0; i < 6; i++) {
      x = p.x - d.x * s; y = p.y - d.y * s; z = p.z - d.z * s;
      const low = this.floor(x, z);
      if (y >= low - 1e-6) break;
      if (d.y > -0.05 || this.low) { y = low; break; }
      s = (low - p.y) / -d.y;
      y = low;
    }
    this.place(x, y, z, dist);
  }

  // ---------- walls and people ----------

  /** A free place next to this one: out of walls and bodies, on the shortest way. @returns {{ x: number, z: number }} */
  free(x, y, z) {
    const sim = this.things?.(), t = this.terrain();
    if (!sim) return { x, z };
    for (let round = 0; round < 3; round++) {
      let moved = false;
      const push = (dx, dz) => { x += dx; z += dz; moved = true; };
      for (const e of sim.all('building')) {
        const w = (e.w ?? 6000) / 2000 + KEEP.wall, l = (e.d ?? 6000) / 2000 + KEEP.wall, wx = x - e.x / 1000, wz = z - e.z / 1000;
        if (Math.abs(wx) + Math.abs(wz) > (w + l) * 1.5 || y > footOf(e, t) + (e.h ?? 5000) / 1000 + KEEP.wall) continue;
        const a = ((e.rot ?? 0) * Math.PI) / 2048, c = Math.cos(a), n = Math.sin(a), u = wx * c - wz * n, v = wx * n + wz * c, du = w - Math.abs(u), dv = l - Math.abs(v);
        if (du <= 1e-6 || dv <= 1e-6) continue;
        if (du < dv) { const k = du * (u < 0 ? -1 : 1); push(k * c, -k * n); } else { const k = dv * (v < 0 ? -1 : 1); push(k * n, k * c); }
      }
      for (const e of sim.near(Math.round(x * 1000), Math.round(z * 1000), 5000)) {
        if (!STOPS.includes(e.kind) || e.door || e.heldBy !== undefined || shown.has(e.id)) continue;
        const { r, h } = sizeOf(e), foot = footOf(e, t), keep = e.kind === 'person' ? KEEP.person : e.kind === 'tree' ? 0.35 * r + 0.6 : r + 0.6;
        if (y > foot + h + 0.6 || y < foot - 0.6) continue;
        const dx = x - e.x / 1000, dz = z - e.z / 1000, d = Math.hypot(dx, dz);
        if (d >= keep - 1e-6) continue;
        // straight above somebody: back, away from where the camera looks
        if (d < 1e-3) push(Math.sin(this.yaw) * keep, Math.cos(this.yaw) * keep); else push((dx / d) * (keep - d), (dz / d) * (keep - d));
      }
      // Who plays in a small scene stands a few steps beside the citizen
      for (const a of shown.values()) {
        const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), foot = t.heightAt(Math.round(a.x * 1000), Math.round(a.z * 1000)) / 1000, k = KEEP.person;
        if (d >= k - 1e-6 || y > foot + 2.4 || y < foot - 0.6) continue;
        if (d < 1e-3) push(Math.sin(this.yaw) * k, Math.cos(this.yaw) * k); else push((dx / d) * (k - d), (dz / d) * (k - d));
      }
      if (!moved) break;
    }
    return { x, z };
  }

  /** The eye went from there to here: it stops before what is in the way or slides along it. @param {{ x: number, y: number, z: number }} from */
  keep(from) {
    if (!this.things || this.dist > SOLID) return;
    const to = this.eye, way = Math.hypot(to.x - from.x, to.z - from.z), n = Math.min(60, Math.ceil(way / 0.3)) || 1;
    let { x, z } = from;
    const from0 = this.free(x, from.y, z);
    // already in the middle of something (it came down from the overview): the shift below leads out of it
    if (Math.hypot(from0.x - x, from0.z - z) < 1e-6) for (let i = 1; i <= n; i++) ({ x, z } = this.free(x + (to.x - from.x) / n, mix(from.y, to.y, i / n), z + (to.z - from.z) / n)); else ({ x, z } = this.free(to.x, to.y, to.z));
    this.shift(x - to.x, z - to.z);
  }
  /** Move eye and point looked at to the side. */
  shift(dx, dz) { if (Math.abs(dx) + Math.abs(dz) < 1e-7) return; this.x += dx; this.z += dz; this.bound(); }

  /** Go along with something that walks. @param {number} dx @param {number} dz metres @param {number} dt seconds */
  along(dx, dz, dt) {
    if (Math.abs(dx) + Math.abs(dz) < 1e-5) return;
    const e = this.eye;
    this.shift(dx, dz);
    this.y += (this.base(this.x, this.z) - this.y) * (1 - Math.exp(-dt * 8));
    this.keep(e);
  }

  /** Stop everything that moves by itself. */
  halt() { this.wheel = this.glide = this.flight = null; }

  /** Take hold of the ground under the pointer. */
  startDrag(nx, ny) {
    this.halt();
    const e = this.eye, hit = pickGround(this.ray(nx, ny), this.terrain());
    const p = hit ?? this.onPlane(nx, ny, this.y, this.dist * 4), hor = Math.hypot(p.x - e.x, p.z - e.z);
    // ground as high as the eye cannot be moved on a level plane: keep its distance instead
    const level = e.y - p.y > 1;
    this.grab = { p, level, y: e.y, range: level ? Math.max(hor * 1.6, this.dist * 4) : hor, vx: 0, vz: 0, at: -1 };
  }

  /** The held ground follows the pointer. @param {number} [t] time in ms, for gliding on afterwards */
  drag(nx, ny, t = 0) {
    const g = this.grab;
    if (!g) return;
    const x0 = this.x, z0 = this.z, d = this.dir(nx, ny), hor = Math.max(1e-9, Math.hypot(d.x, d.z));
    let y = g.y, x, z;
    for (let i = 0; i < 4; i++) {
      const far = g.level && d.y < 0 ? Math.min(g.range, ((y - g.p.y) / -d.y) * hor) : g.range;
      x = g.p.x - (d.x / hor) * far; z = g.p.z - (d.z / hor) * far;
      const need = Math.max(g.y, this.floor(x, z));
      if (Math.abs(need - y) < 1e-4) break;
      y = need;
    }
    const e = this.eye;
    this.place(x, y, z, this.dist);
    this.keep(e);
    const n = this.eye; this.led.move += Math.hypot(n.x - e.x, n.z - e.z);
    const ms = t - g.at;
    if (g.at >= 0 && ms > 0) {
      const k = 1 - Math.exp(-ms / 40);
      g.vx += (((n.x - e.x) * 1000) / ms - g.vx) * k; g.vz += (((n.z - e.z) * 1000) / ms - g.vz) * k;
      g.at = t;
    } else if (g.at < 0) g.at = t;
    return Math.hypot(this.x - x0, this.z - z0);
  }

  /** Let go of the ground; a moving hand gives it a push. @param {number} [t] ms */
  endDrag(t = Infinity) {
    const g = this.grab;
    this.grab = null;
    if (!g || this.calm.matches || t - g.at > 60) return;
    const v = Math.hypot(g.vx, g.vz), k = Math.min(1, (this.dist * 2.5) / Math.max(v, 1e-6));
    if (v > this.dist * 0.15) this.glide = { x: g.vx * k, z: g.vz * k };
  }

  /** Zoom at once, the point under the pointer stays. @param {number} factor below 1: closer @param {any} [point] keep this one */
  zoomNow(factor, nx, ny, point = this.under(nx, ny)) {
    const from = this.dist, e = this.eye;
    const f = factor < 1 ? Math.max(factor, Math.min(1, this.nearest / from)) : Math.min(factor, Math.max(1, MAX_DIST / from));
    if (f === 1) return;
    if (f < 1) this.led.zoom -= Math.log(f);
    if (this.things && from < SOLID * 1.5) point = this.aim(nx, ny, point, e);
    const s = Math.hypot(point.x - e.x, point.y - e.y, point.z - e.z);
    this.flat = nearness(from * f); this.low = intimacy(this.things ? from * f : MIN_DIST);
    this.pin(point, nx, ny, s * f, from * f);
    this.keep(e);
    if (this.grab) this.grab.y = this.eye.y;
  }

  /** What to go to: somebody under the pointer, else a point in the air above the ground, not farther away than the middle of the picture. */
  aim(nx, ny, point, e) {
    const r = this.ray(nx, ny), who = pickEntity(r, this.things(), { kinds: AIMS, slack: 0.01 }), far = Math.hypot(point.x - e.x, point.y - e.y, point.z - e.z), s = Math.min(far, who?.s ?? Infinity, this.dist < MIN_DIST ? this.dist * 1.15 : Infinity);
    return s >= far - 1e-6 ? point : { x: r.ox + r.dx * s, y: r.oy + r.dy * s, z: r.oz + r.dz * s };
  }

  /** Point for zooming and turning: ground under the pointer, but not much farther away than the middle of the picture. */
  under(nx, ny) {
    const r = this.ray(nx, ny), s = Math.min(pickGround(r, this.terrain())?.s ?? Infinity, this.dist * 3);
    return { x: r.ox + r.dx * s, y: r.oy + r.dy * s, z: r.oz + r.dz * s };
  }

  /** Zoom softly towards the pointer (wheel). */
  zoomAt(factor, nx, ny) {
    this.flight = this.glide = null;
    if (this.calm.matches) { this.zoomNow(factor, nx, ny); return; }
    const w = this.wheel, same = w && Math.abs(w.nx - nx) + Math.abs(w.ny - ny) < 1e-6;
    this.wheel = { left: (w && Math.sign(w.left) === Math.sign(Math.log(factor)) ? w.left : 0) + Math.log(factor), nx, ny, p: same ? w.p : null };
  }

  /** Turn and tilt around the middle of the picture. */
  rotate(dYaw, dPitch) {
    this.flight = this.glide = null;
    if (this.wheel) this.wheel.p = null;
    const e = this.eye;
    this.led.turn += Math.abs(dYaw);
    this.yaw += dYaw;
    this.pitch = clamp(this.pitch + dPitch, PITCH_MIN, PITCH_MAX);
    this.keep(e);
  }

  /** Turn around the point under the pointer. */
  rotateAt(dYaw, nx, ny, point = this.under(nx, ny)) {
    const e = this.eye, c = Math.cos(dYaw), s = Math.sin(dYaw), x = e.x - point.x, z = e.z - point.z;
    this.led.turn += Math.abs(dYaw);
    this.yaw += dYaw;
    const nxt = { x: point.x + x * c + z * s, z: point.z - x * s + z * c };
    this.place(nxt.x, Math.max(e.y, this.floor(nxt.x, nxt.z)), nxt.z, this.dist);
    this.keep(e);
  }

  // ---------- journeys ----------

  /** Move the view there. @param {number} x @param {number} z metres @param {{ dist?: number, instant?: boolean, time?: number }} [o] time: seconds of the flight */
  lookAt(x, z, { dist = this.dist, instant = false, time } = {}) {
    this.halt();
    this.grab = null;
    x = clamp(x, -MARGIN, LAND + MARGIN); z = clamp(z, -MARGIN, LAND + MARGIN); dist = clamp(dist, MIN_DIST, MAX_DIST);
    if (instant || this.calm.matches) { this.x = x; this.z = z; this.dist = dist; this.flat = nearness(dist); this.low = 0; this.y = this.base(x, z); return; }
    const way = Math.hypot(x - this.x, z - this.z);
    this.flight = { t: 0, time: time ?? clamp(0.35 + way / 350, 0.4, 1.1), a: { x: this.x, y: this.y, z: this.z, d: this.dist, f: this.flat, l: this.low }, b: { x, y: this.base(x, z) - this.low * 1.4, z, d: dist, f: nearness(dist), l: 0 } };
  }

  /** Where the eye will be at the end of a flight, else null. @returns {{ x: number, y: number, z: number } | null} */
  arrival() {
    if (!this.flight) return null;
    const { b } = this.flight, was = { x: this.x, y: this.y, z: this.z, dist: this.dist, flat: this.flat, low: this.low };
    Object.assign(this, { x: b.x, y: b.y, z: b.z, dist: b.d, flat: b.f, low: b.l });
    const { eye } = this; Object.assign(this, was); return eye;
  }

  fly(dt) {
    const f = this.flight, { a, b } = f;
    f.t = Math.min(1, f.t + dt / f.time);
    const k = smooth(f.t), to = (p, q) => mix(p, q, k);
    this.x = to(a.x, b.x); this.y = to(a.y, b.y); this.z = to(a.z, b.z); this.flat = to(a.f, b.f); this.low = to(a.l, b.l);
    this.dist = a.d * (b.d / a.d) ** k;
    if (f.t >= 1) this.flight = null;
  }

  /** Keys and screen edges, with a soft start and stop. The way is the exact sum over the time, so it is the same with few and many pictures. */
  steer(dt) {
    const now = this.speed, w = this.drive, k = this.calm.matches ? 1 : 1 - Math.exp(-dt * 11), v = { x: 0, z: 0, turn: 0, tilt: 0, zoom: 0 };
    let active = false, wish = false;
    for (const a in v) { if (w[a]) wish = true; v[a] = w[a] + (this.calm.matches ? 0 : ((now[a] - w[a]) * k) / (dt * 11)); now[a] += (w[a] - now[a]) * k; if (Math.abs(now[a]) < 0.004 && !w[a]) now[a] = 0; if (v[a]) active = true; }
    if (wish) this.flight = this.glide = null;
    if (!active) return;
    if (this.wheel) this.wheel.p = null;
    const e = this.eye;
    if (v.turn) { if (this.grab) this.grab = null; this.yaw += v.turn * 1.7 * dt; this.led.turn += Math.abs(v.turn) * 1.7 * dt; }
    if (v.tilt) this.pitch += v.tilt * 0.9 * dt;
    if (v.zoom) this.zoomNow(Math.exp(v.zoom * 1.3 * dt), 0, 0);
    if (v.x || v.z) {
      this.grab = null;
      const s = mix(Math.max(10, this.dist * 0.9), 2.4, this.low) * dt, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      this.led.move += Math.hypot(v.x, v.z) * s;
      this.x += (cy * v.x + sy * v.z) * s; this.z += (-sy * v.x + cy * v.z) * s;
      this.y += (this.base(this.x, this.z) - this.y) * (1 - Math.exp(-dt * 8));
    }
    this.bound();
    this.keep(e);
  }

  /** Apply to the camera; call once per frame. @param {number} [dt] seconds, long ones are taken in steps */
  update(dt = 0) {
    if (dt > 0) for (let n = Math.ceil(dt / STEP), i = 0; i < n; i++) this.move(dt / n);
    const e = this.eye, d = this.dir(0, 0);
    this.camera.position.set(e.x, e.y, e.z);
    this.camera.lookAt(e.x + d.x, e.y + d.y, e.z + d.z);
    this.camera.updateMatrixWorld();
  }

  /** What moves by itself. */
  move(dt) {
    if (this.flight) this.fly(dt);
    this.steer(dt);
    const { wheel: w, glide: g } = this;
    if (w) {
      const step = Math.abs(w.left) < 0.002 ? w.left : w.left * (1 - Math.exp(-dt * 24));
      w.p ??= this.under(w.nx, w.ny);
      w.left -= step;
      this.zoomNow(Math.exp(step), w.nx, w.ny, w.p);
      if (!w.left) this.wheel = null;
    }
    if (g) {
      const e = this.eye, k = Math.exp(-dt * 5), x = e.x + g.x * dt, z = e.z + g.z * dt;
      this.place(x, Math.max(e.y, this.floor(x, z)), z, this.dist);
      this.keep(e);
      g.x *= k; g.z *= k;
      if (Math.hypot(g.x, g.z) < this.dist * 0.02) this.glide = null;
    }
    // Somebody walks into the camera: it gives way
    if (this.things && this.dist < MIN_DIST) { const e = this.eye, f = this.free(e.x, e.y, e.z), k = 1 - Math.exp(-dt * 7); this.shift((f.x - e.x) * k, (f.z - e.z) * k); }
  }
}
