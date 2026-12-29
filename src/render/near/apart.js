// Nobody stands inside of somebody else: worshippers, foresters and miners share a place in the simulation, often to the centimetre. Whoever rests or works there and finds
// the place taken is shown up to half a metre beside it. Whoever walks makes room for those he meets, a little to the side of his way. Only the picture moves; the simulation knows nothing of it, and the hand finds everybody where he is seen (shown.js).
// Plain numbers, no Three.js.

import { shown } from './shown.js';

const { abs, cos, exp, floor, hypot, max, min, PI, sin } = Math;
/** Metres: closer than `near` two are inside each other, nobody is moved further than `most`; metres a second on the way there and back;
 *  walking one looks so far ahead, and closer than `tie` to the middle of the way neither side is nearer */
export const APART = { near: 0.6, most: 0.5, speed: 0.7, ahead: 1.8, tie: 0.05 };
/** Turns of the circle that are tried, and shares of the way */
const TURNS = 10, WAYS = [1, 0.72];
const turnOf = (id) => { let x = Math.imul(id ^ (id >>> 13), 0x5bd1e995); x ^= x >>> 15; return ((x >>> 0) / 4294967296) * 2 * PI; };

export class Apart {
  /** @param {(x: number, z: number, from: { x: number, z: number }) => boolean} free can somebody who belongs to `from` stand there? */
  constructor(free) { this.free = free; /** @type {Map<number, { x: number, z: number, tx: number, tz: number, calm: number, px: number, pz: number, stamp: number }>} */ this.all = new Map(); this.stamp = 0; }

  /** After every step of the simulation. @param {{ id: number, x: number, z: number, may: boolean }[]} list everybody out of doors in metres, may: rests or works, not in a hand, in a battle or on a wall @param {boolean} first the land has just opened: nobody walks, all stand there at once */
  step(list, first = false) {
    this.stamp++; const cells = new Map(), key = (x, z) => floor(x) * 4096 + floor(z), walkers = [], take = (x, z) => { const k = key(x, z), l = cells.get(k); if (l) l.push([x, z]); else cells.set(k, [[x, z]]); }, open = [];
    for (const p of list) {
      let a = this.all.get(p.id); const fresh = !a; if (!a) this.all.set(p.id, a = { x: 0, z: 0, tx: 0, tz: 0, calm: 0, px: p.x, pz: p.z, stamp: 0 });
      const rests = p.may && a.px === p.x && a.pz === p.z, dx = p.x - a.px, dz = p.z - a.pz, d = hypot(dx, dz); if (p.may && !fresh && d > 0 && d < 1) walkers.push({ id: p.id, p, a, x: p.x, z: p.z, u: dx / d, v: dz / d }); a.px = p.x; a.pz = p.z; a.stamp = this.stamp;
      // Who has a place keeps it as long as he stays
      if (!rests) { a.calm = 0; a.tx = a.tz = 0; } else if (a.calm) take(p.x + a.tx, p.z + a.tz); else if (first || !fresh) { a.tx = a.tz = 0; open.push([p, a]); }
    }
    // The first to come stays where he is; of those who come at once the lower number
    for (const [p, a] of open.sort((q, r) => q[0].id - r[0].id)) {
      a.calm = 1; const beside = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) beside.push(...(cells.get(key(p.x + i, p.z + j)) ?? []));
      const room = (x, z) => beside.reduce((n, [u, v]) => min(n, hypot(u - x, v - z)), 9); let best = room(p.x, p.z);
      if (best < APART.near) {
        const turn = turnOf(p.id);
        search: for (const way of WAYS) for (let i = 0; i < TURNS; i++) {
          const t = turn + (i * 2 * PI) / TURNS, dx = sin(t) * APART.most * way, dz = cos(t) * APART.most * way, much = room(p.x + dx, p.z + dz);
          if (much <= best + 0.02 || !this.free(p.x + dx, p.z + dz, p)) continue; best = much; a.tx = dx; a.tz = dz; if (much >= APART.near) break search;
        }
      }
      take(p.x + a.tx, p.z + a.tz); if (first) { a.x = a.tx; a.z = a.tz; }
    }
    if (walkers.length) this.pass(walkers, cells);
    for (const [id, a] of this.all) if (a.stamp !== this.stamp) this.forget(id);
  }

  /** Those who walk: whoever comes towards them or stands in the way is passed on the side that is nearer, two on the same way go beside each other. @param {any[]} walkers with their direction u, v @param {Map<number, number[][]>} cells places of all who rest */
  pass(walkers, cells) {
    const all = new Map(), key = (x, z) => floor(x / 2) * 4096 + floor(z / 2), put = (o) => { const k = key(o.x, o.z), l = all.get(k); if (l) l.push(o); else all.set(k, [o]); };
    for (const l of cells.values()) for (const [x, z] of l) put({ id: 0, x, z, u: 0, v: 0 }); for (const w of walkers) put(w);
    for (const w of walkers) {
      // side: to the right of the way (x·v − z·u), along: ahead on it
      const { p, a, u, v } = w, was = a.x * v - a.z * u, group = [{ id: w.id, side: 0 }]; let least = 9, go = 0;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of all.get(key(w.x + 2 * i, w.z + 2 * j)) ?? []) {
        if (o === w) continue;
        const dx = o.x - w.x, dz = o.z - w.z, along = dx * u + dz * v, side = dx * v - dz * u; if (abs(side) >= APART.near) continue;
        if (o.id && u * o.u + v * o.v > 0.5) { if (abs(along) < APART.near) group.push({ id: o.id, side }); continue; }
        const d = hypot(along, side); if (along < 0 || along > APART.ahead || d >= least) continue; least = d;
        const to = abs(was) > 0.08 ? Math.sign(was) : abs(side) > APART.tie ? -Math.sign(side) : 1, need = side * to + APART.near;
        go = to * min(APART.most, max(0, o.id ? need / 2 : need));
      }
      // Together on one way: beside each other, in the order in which they are, else by number
      const n = group.length;
      if (least > 8 && n > 1) {
        const lane = (o) => Math.round(o.side / APART.tie), wide = min(APART.near, (2 * APART.most) / (n - 1)), rank = group.sort((q, r) => lane(q) - lane(r) || q.id - r.id).findIndex((o) => o.id === w.id);
        go = max(-APART.most, min(APART.most, group.reduce((m, o) => m + o.side / n, 0) + (rank - (n - 1) / 2) * wide));
      }
      const tx = go * v, tz = -go * u; if (go && this.free(w.x + tx, w.z + tz, p)) { a.tx = tx; a.tz = tz; }
    }
  }

  /** Once per frame: how far beside the place of the simulation the picture stands, null: not at all. @param {number} id @param {number} dt seconds */
  at(id, dt) {
    const a = this.all.get(id); if (!a || (!a.x && !a.z && !a.tx && !a.tz)) return null;
    const dx = a.tx - a.x, dz = a.tz - a.z, d = hypot(dx, dz), step = min(d * (1 - exp(-dt * 6)) + dt * 0.05, APART.speed * dt, d);
    if (d > 0) { a.x += (dx / d) * step; a.z += (dz / d) * step; } if (abs(a.x) + abs(a.z) < 0.004 && !a.tx && !a.tz) a.x = a.z = 0;
    return a.x || a.z ? a : null;
  }
  /** The picture stands somewhere else now for another reason: in a scene, under a roof, in the hand */
  drop(id) { const a = this.all.get(id); if (a) a.x = a.z = a.tx = a.tz = a.calm = 0; }
  forget(id) { this.all.delete(id); this.hide(id); }
  /** Where the hand and the camera find him. @param {number} id @param {number} x @param {number} z */
  show(id, x, z) { let s = shown.get(id); if (!s || !mine.has(s)) { s = { x, z }; mine.add(s); shown.set(id, s); } s.x = x; s.z = z; }
  hide(id) { const s = shown.get(id); if (s && mine.has(s)) shown.delete(id); }
  clear() { for (const id of [...this.all.keys()]) this.forget(id); }
}
/** Entries of shown.js that were made here; the others belong to the scenes */
const mine = new WeakSet();
