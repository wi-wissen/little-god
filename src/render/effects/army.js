// War: burning arrows, stones that burst, falling walls, the ring around a town that is being taken, platoons that run.
// The soldiers and the arrows themselves are drawn elsewhere; the way of an arrow is the one of arrow.js.

import * as T from 'three';
import { clamp } from '../kit/random.js';
import { evilOf, toneOf } from './shared.js';
import { MARK } from './decals.js';
import { arrowFlight } from './arrow.js';

const FIRE = [['#ff7a1c', '#ffa838', '#ec4010'], ['#6fb8ff', '#d6f0ff', '#3f7dff']], FLAME = ['#ff9238', '#58a4ff'];
const DUST = [['#cdb88f', '#b9a27c'], ['#7f8794', '#5c606c']], CHIPS = [['#a79a88', '#8f8274', '#d9c9ac'], ['#3f3d44', '#6a7080']];
const MOST = 48, side = (evil) => (evil > 0.5 ? 1 : 0), p = { x: 0, y: 0, z: 0 };
/** Seconds without news until the ring of a conquest fades */
const NEWS = 1.6;

export class Army {
  constructor(ctx, kit) { Object.assign(this, { ctx, k: kit, arrows: [], rings: new Map() }); }

  draw({ dt }) {
    const { streaks, glow, decals, emit, often } = this.k;
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i], bad = side(a.evil);
      const from = a.fly.at(a.t, p), x = from.x, y = from.y, z = from.z;
      a.t += dt; a.fly.at(a.t, p);
      streaks.line([x, y, z], [p.x, p.y, p.z], { w: bad ? 0.08 : 0.16, colour: FLAME[bad], alpha: 0.8, life: bad ? 0.5 : 0.35, core: 0.6 });
      glow(p.x, p.y, p.z, 0.8, FLAME[bad], 0.9);
      if (a.t < a.fly.time) continue;
      emit({ x: p.x, y: p.y, z: p.z, count: 5, colour: FIRE[bad], spread: 0.2, speed: 2, up: 2, size: 0.13, life: 0.7, gravity: 5, soft: 0.4, glow: 1 });
      this.arrows.splice(i, 1);
    }
    for (const [id, r] of this.rings) {
      r.quiet += dt; r.age += dt;
      r.on += ((r.busy && r.quiet < NEWS ? 1 : 0.35) - r.on) * Math.min(1, dt * 4);
      r.seen = clamp(r.seen + (r.quiet < NEWS ? dt * 2 : -dt * 1.4));
      if (!r.seen) { this.rings.delete(id); continue; }
      r.done += clamp(r.goal - r.done, -dt * 0.4, dt * 0.4);
      decals.put(MARK.conquest, r.x, r.z, r.r, r.done, r.evil, r.seen * (0.35 + 0.65 * r.on), 0, r.tone);
      // Light rises where the ring is closing
      if (r.busy && often(9, dt)) { const t = (r.done - 0.25) * 6.2832, x = r.x + Math.cos(t) * r.r * 0.84, z = r.z + Math.sin(t) * r.r * 0.84; emit({ x, y: this.k.ground(x, z) + 0.2, z, count: 1, colour: r.tone, spread: 0.5, speed: 0.3, up: r.evil > 0.5 ? 4 : 2.2, size: 0.24, life: 1.5, gravity: -0.2, soft: 0.5, glow: 0.8 }); }
    }
  }

  event(e) {
    const { emit, ground, streaks, shake, scorch, calm } = this.k, { sim } = this.ctx, x = e.x / 1000, z = e.z / 1000;
    if (e.type === 'shot') { if (e.fire && e.arm !== 'catapult' && this.arrows.length < MOST) this.arrows.push({ fly: arrowFlight(e), t: 0, evil: evilOf(sim, e.god) }); return; }
    if (e.type === 'conquering') {
      let r = this.rings.get(e.town);
      if (!r || r.god !== e.god) {
        let wide = 9;
        for (const b of sim.near(e.x, e.z, 1000, 'building')) if (b.type === 'centre') wide = Math.max(b.w, b.d) / 2000 + 4;
        r = { god: e.god, x, z, r: wide * 1.2, done: r?.god === e.god ? r.done : 1 - e.left / Math.max(1, e.all), on: 0, seen: 0, age: 0, evil: evilOf(sim, e.god), tone: toneOf(sim.gods[e.god]) };
        this.rings.set(e.town, r);
      }
      r.goal = clamp(1 - e.left / Math.max(1, e.all)); r.busy = !!e.on; r.quiet = 0;
      return;
    }
    const bad = side(this.ctx.align.at(x, z) < 0.3 ? 1 : 0), y = ground(x, z);
    const dust = (count, spread, up, size) => emit({ x, y: y + 0.4, z, count, colour: DUST[bad], spread, speed: 1.5 + spread, up, size, grow: 2.6, life: 1.9, gravity: 0.1, drag: 1.6, soft: 1, alpha: 0.45 });
    const chips = (count, spread, speed, up, size) => emit({ x, y: y + 0.6, z, count, colour: CHIPS[bad], spread, speed, up, size, grow: 0.5, life: 1.8, gravity: 9.8, bounce: 0.35 });
    if (e.type === 'siegeHit') {
      if (sim.terrain.isWater(e.x, e.z)) { emit({ x, y: 0.1, z, count: 22, colour: ['#dff3ff', '#a8d4e8'], spread: 0.6, speed: 2.4, up: 7, size: 0.22, life: 1.4, gravity: 9.8 }); return; }
      dust(16, 1.4, 3, 1.4); chips(calm ? 10 : 22, 0.7, 6, 7, 0.22); shake(x, z, 0.25);
      if (!e.id) scorch.burn(x, z, 1.8, 0.4);
    } else if (e.type === 'wallBroken') { dust(44, 4.5, 3.5, 2.2); chips(calm ? 14 : 34, 4, 3.5, 6, 0.32); shake(x, z, 0.45); } else if (e.type === 'engineLost') { dust(12, 1.6, 2.5, 1.3); emit({ x, y: y + 1.2, z, count: 22, colour: ['#8a6242', '#6a4a32', '#b08a5c'], spread: 1.2, speed: 4, up: 5, size: 0.24, grow: 0.6, life: 1.8, gravity: 9.8, bounce: 0.3 }); } else if (e.type === 'rout') {
      // Courage flies away: pale lines outwards, trampled dust
      dust(20, 3.2, 1.6, 1.2);
      for (let i = 0, n = calm ? 7 : 16; i < n; i++) { const t = (i / n) * 6.283, a = 2.2, b = 7 + (i % 3); streaks.line([x + Math.sin(t) * a, y + 1.4, z + Math.cos(t) * a], [x + Math.sin(t) * b, y + 1.1, z + Math.cos(t) * b], { w: 0.1, w2: 0.16, colour: '#f6f1e6', alpha: 0.6, life: 0.7, glow: 0.3, core: -1, wait: (i % 4) * 0.05 }); }
    } else if (e.type === 'townTaken') {
      const r = this.rings.get(e.town);
      if (r) { r.goal = r.done = 1; r.quiet = NEWS - 0.5; }
      const tone = toneOf(sim.gods[e.god]);
      for (let i = 0; i < 10; i++) { const t = i * 0.6283, d = r?.r ?? 9; emit({ x: x + Math.sin(t) * d, y: ground(x + Math.sin(t) * d, z + Math.cos(t) * d) + 0.3, z: z + Math.cos(t) * d, count: 5, colour: tone, spread: 0.6, speed: 0.8, up: 7, size: 0.24, life: 2, gravity: 1, soft: 0.4, glow: 0.8 }); }
    }
  }
  clear() { this.arrows.length = 0; this.rings.clear(); }
}
