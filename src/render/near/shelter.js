// Whoever has time goes under a roof or a tree while it rains, and into the shade in the heat. As in the small scenes only the picture walks,
// a few steps; the citizen of the simulation stays where it is, and the picture comes back as soon as the citizen has something to do.

import { lazy } from './scenes.js';
import { shown } from './shown.js';

const { atan2, cos, hypot, max, min, PI, sin } = Math;
/** Metres: how far somebody goes for it, between two who stand there, beyond which the picture is lost, how far from his way somebody who passes looks for it, how far the citizen gets ahead before he goes after it; seconds: between two looks for a place, until somebody who passes stops again; metres per second */
export const SHELTER = { far: 7, apart: 0.8, lost: 14, again: 6, beside: 4.5, leash: 7.5, rest: 30 }, PACE = { wet: 1.9, slow: 1.2, home: 2 };
const URGENT = new Set(['flee', 'held', 'kneel', 'down', 'fight', 'shoot']);

/** What people stand or walk for in their free time; work, meals and sleep do not wait for the weather */
const LEISURE = new Set(['fun', 'care', 'trail', 'play', 'wander']);
/** 2: has time where it stands, 1: is on the way to something that can wait, 0: neither */
export const ease = (p) => lazy(p) ? 2 : p.carry || p.door || p.fly || p.job === 'soldier' || p.anim === 'dance' || !LEISURE.has(p.act) ? 0 : p.path ? 1 : 2;

export class Shelter {
  /** @param {{ places: (x: number, z: number, shade: boolean) => { x: number, z: number, yaw: number }[], free: (x: number, z: number) => boolean }} o places: under a roof edge or a tree near by; shade: where the sun does not get */
  constructor({ places, free }) { this.places = places; this.free = free; /** @type {Map<number, any>} */ this.actors = new Map(); this.tried = new Map(); this.time = 0; this.dt = 0; this.look = 0; }
  begin(dt) { this.dt = dt; this.time += dt; }
  has(id) { return this.actors.has(id); }
  /**
   * Once per frame for every citizen out of doors. @param {'rain' | 'heat' | ''} why what drives the citizen away @param {boolean} away in the hand, in the air … @param {boolean} good
   * @returns {any} how the picture stands, as from Stage.place, or null
   */
  place(id, p, pos, yaw, why, away, good) {
    let a = this.actors.get(id);
    if (away || (a && hypot(a.x - pos.x, a.z - pos.z) > SHELTER.lost)) { if (a) this.forget(id); return null; }
    const free = why ? ease(p) : 0; if (a && free < 2 && !(free && hypot(a.x - pos.x, a.z - pos.z) < SHELTER.leash)) a.back = true; // the citizen has gone on: after it
    const wants = free > 0 && !a?.back;
    if (!a) {
      if (!wants || this.time < this.look || this.time < (this.tried.get(id) ?? 0)) return null;
      this.look = this.time + 0.08; this.tried.set(id, this.time + SHELTER.again + (id % 5)); // one look per moment, not all in one frame
      const spot = this.spot(pos, why === 'heat', free < 2 ? SHELTER.beside : SHELTER.far); if (!spot) return null;
      this.actors.set(id, a = { id, role: '', x: pos.x, z: pos.z, yaw, spot, going: true, run: false, name: '', since: 0, seen: 0, good }); // no role: it does what it does, only elsewhere
    }
    a.seen = this.time; const to = wants ? a.spot : pos, dx = to.x - a.x, dz = to.z - a.z, d = hypot(dx, dz), v = URGENT.has(p.act) ? 5 : wants ? (why === 'rain' && good ? PACE.wet : PACE.slow) : max(PACE.home, d * 0.5), step = min(d, v * this.dt);
    if (d > 0) { a.x += (dx / d) * step; a.z += (dz / d) * step; }
    a.going = d - step > 0.04; a.run = v > 2.5; if (!wants && !a.going) { this.forget(id); this.tried.set(id, this.time + SHELTER.rest); return null; }
    let turn = (a.going ? atan2(dx, dz) : wants ? a.spot.yaw : yaw) - a.yaw; turn -= Math.round(turn / (2 * PI)) * 2 * PI; a.yaw += turn * (1 - Math.exp(-this.dt * 7)); shown.set(id, a); return a;
  }
  /** The nearest place that nobody has, with a free way. */
  spot({ x, z }, shade, far = SHELTER.far) {
    const near = this.places(x, z, shade).filter((s) => hypot(s.x - x, s.z - z) < far).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z));
    return near.find((s) => ![...this.actors.values()].some((a) => hypot(a.spot.x - s.x, a.spot.z - s.z) < SHELTER.apart) && this.straight(x, z, s)) ?? null;
  }
  straight(x, z, s) { const n = Math.ceil(hypot(s.x - x, s.z - z) / 0.5); for (let i = 1; i <= n; i++) if (!this.free(x + ((s.x - x) * i) / n, z + ((s.z - z) * i) / n)) return false; return true; }
  end() { for (const [id, a] of this.actors) if (a.seen !== this.time) this.forget(id); if (this.tried.size > 400) this.tried.clear(); }
  forget(id) { this.actors.delete(id); shown.delete(id); }
  clear() { for (const id of [...this.actors.keys()]) this.forget(id); this.tried.clear(); }
}

/** Places along the walls of a house, just outside, with the back to it. Everything in metres. @param {{ x: number, z: number, w: number, d: number, yaw: number, h: number }} b @param {{ x: number, y: number, z: number } | null} sun towards the light: only the side where its shadow falls */
export function alongWalls(b, sun = null, off = 0.5) {
  const out = [], s = sin(b.yaw), c = cos(b.yaw);
  for (const [nx, nz, half, depth] of [[0, 1, b.w / 2, b.d / 2], [0, -1, b.w / 2, b.d / 2], [1, 0, b.d / 2, b.w / 2], [-1, 0, b.d / 2, b.w / 2]]) {
    const X = nx * c + nz * s, Z = nz * c - nx * s; if (sun) { const flat = hypot(sun.x, sun.z) || 1e-6, away = -(X * sun.x + Z * sun.z) / flat; if (away < 0.35 || (b.h * flat) / max(0.05, sun.y) * away < off + 0.6) continue; }
    for (let k = 0.5; k <= half - 0.4; k += 0.9) for (const q of [1, -1]) {
      if (nz === 1 && k < 1.3) continue; // the door
      const lx = nx ? nx * (depth + off) : q * k, lz = nx ? q * k : nz * (depth + off); out.push({ x: b.x + lx * c + lz * s, z: b.z + lz * c - lx * s, yaw: atan2(X, Z) });
    }
  }
  return out;
}
/** Places round a tree. size: 0 … 1 grown up */
export function underTree(t, sun = null) {
  const r = 0.75; if (!sun) return [0, 1, 2, 3, 4].map((i) => { const a = (i * 2 * PI) / 5 + t.x; return { x: t.x + sin(a) * r, z: t.z + cos(a) * r, yaw: a }; });
  const flat = hypot(sun.x, sun.z) || 1e-6, a = atan2(-sun.x, -sun.z), far = min(2.4, max(r, (3.2 * t.size * flat) / max(0.15, sun.y))); return [0, 0.55, -0.55].map((q) => ({ x: t.x + sin(a + q) * far, z: t.z + cos(a + q) * far, yaw: a + q }));
}
