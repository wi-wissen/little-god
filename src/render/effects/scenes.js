// Pictures of the story that last for a moment: the event 'scenery' of the lands, arrivals and changes of side, and the closing picture.
// Each entry: seconds, radius of the ring, tone [good, evil], what else happens; omen: danger, its ring is made of
// shards that run inwards also for a good god, nobody has to see that it is red. k rises and falls with the picture, 0 … 1.

import * as T from 'three';
import { clamp, seeded, ss } from '../kit/random.js';
import { MARK } from './decals.js';
import { CLOUD } from './puffs.js';
import { SONG } from './veils.js';

const PETALS = [['#ffd0c2', '#fff3e2', '#ff9fae', '#ffe08a'], ['#cfe4ff', '#8fb0ff', '#ffffff']], GOLD = [['#ffe08a', '#fff3cf'], ['#cfe4ff', '#8fb0ff']];
const DUST = ['#c9b48c', '#b39d78'], GRIT = ['#8d7b63', '#b7a284', '#6f6150'];
const side = (evil) => (evil > 0.5 ? 1 : 0);
/** Seconds of the closing picture */
export const ENDING_S = 12;

/** Motes that rise or fall in a circle */
const motes = (colour, rate, o = {}) => (r, k, dt, kit) => { const n = kit.often(rate * k * (kit.calm ? 0.35 : 1), dt); if (n) kit.emit({ x: r.x, y: r.y + (o.high ?? 0.6), z: r.z, count: n, colour: colour[side(r.evil)] ?? colour[0], spread: o.spread ?? 4, speed: 0.5, up: 1.6, size: 0.2, life: 2.6, gravity: -0.1, drag: 0.6, soft: 0.6, glow: 0.8, ...o.more }); };
const PALE = { glow: 0, soft: 0.2, size: 0.26 }, falling = { up: 0.2, speed: 1.2, gravity: 0.7, drag: 0.9, life: 5, ...PALE };
/** A cloud of dust at the beginning */
const thud = (r, kit, count = 24, spread = 3) => kit.emit({ x: r.x, y: r.y + 0.3, z: r.z, count, colour: DUST, spread, speed: 2.5, up: 2, size: 1.5, grow: 2.4, life: 1.9, drag: 1.6, gravity: 0.1, soft: 1, alpha: 0.45 });
const ray = (r, k, kit, high = 14) => { kit.glow(r.x, r.y + 2, r.z, 5, r.tone, 0.5 * k); kit.veils.add(r.x, r.y - 0.3, r.z, 2.6, SONG, r.evil, 0.7 * k, high, r.seed); };

/** what → { s, ring, tone, first?, draw? } */
export const SCENES = {
  // Land 7
  slumber: { s: 14, ring: 16, tone: ['#cfd8ff', '#8fb0ff'], draw: motes([['#ffffff', '#f4ecdc', '#e8e2f4']], 16, { high: 9, spread: 14, more: falling }) },
  procession: { s: 22, ring: 0, tone: ['#ffd48a', '#8fb0ff'], draw(r, k, dt, kit) {
    // A line of lanterns winds towards the place
    for (let i = 0; i < 12; i++) { const q = clamp(r.t / 16 - i * 0.035), d = 24 * (1 - q) + 1.5, a = r.seed * 6 + d * 0.09, x = r.x + Math.sin(a) * d, z = r.z + Math.cos(a) * d; if (q > 0) kit.glow(x, kit.ground(x, z) + 1.6 + Math.sin(r.t * 3 + i) * 0.07, z, 0.9, r.tone, 0.95 * k); }
  } },
  blankets: { s: 16, ring: 0, tone: ['#ffae5a', '#8fb0ff'], draw(r, k, dt, kit) { kit.glow(r.x, r.y + 1.5, r.z, 7, r.tone, 0.45 * k); motes([['#ffae5a', '#ffd48a']], 5, { spread: 5 })(r, k, dt, kit); } },
  gate: { s: 9, ring: 9, tone: ['#ffd48a', '#8fb0ff'], first: (r, kit) => kit.emit({ x: r.x, y: r.y + 8, z: r.z, count: 60, colour: PETALS[side(r.evil)], spread: 5, speed: 4, up: 5, size: 0.24, life: 4.5, gravity: 2.2, drag: 1.1 }), draw: motes(PETALS, 12, { high: 9, spread: 6, more: falling }) },
  out: { s: 14, ring: 30, tone: ['#ffd48a', '#8fb0ff'], draw: motes(PETALS, 46, { high: 16, spread: 26, more: falling }) },
  // Land 8
  firstStep: { s: 9, ring: 7, tone: ['#ffe6b0', '#a8c4ff'], first: (r, kit) => thud(r, kit, 12, 2), draw: motes(GOLD, 12) },
  paving: { s: 10, ring: 14, tone: ['#ffd48a', '#8fb0ff'], first: (r, kit) => thud(r, kit, 40, 9), draw: motes(GOLD, 16, { spread: 11 }) },
  asleep: { s: 16, ring: 26, tone: ['#a8d8ff', '#8fb0ff'], first: (r, kit) => thud(r, kit, 12), draw: motes(GOLD, 8, { spread: 10, more: { up: 0.7, life: 4 } }) },
  shrine: { s: 14, ring: 8, tone: ['#ffd48a', '#8fb0ff'], draw(r, k, dt, kit) { ray(r, k, kit); motes(GOLD, 10)(r, k, dt, kit); } },
  pedestal: { s: 10, ring: 8, tone: ['#ffd48a', '#8fb0ff'], first(r, kit) { thud(r, kit, 34, 4); kit.shake(r.x, r.z, 0.5); }, draw: (r, k, dt, kit) => ray(r, k * 0.7, kit, 9) },
  ladder: { s: 4, ring: 0, tone: ['#ffd48a', '#8fb0ff'], first(r, kit) { thud(r, kit, 40, 4); kit.emit({ x: r.x, y: r.y + 4, z: r.z, count: 26, colour: GRIT, spread: 3, speed: 3.5, up: 4, size: 0.3, grow: 0.6, life: 2, gravity: 9.8, bounce: 0.3 }); kit.shake(r.x, r.z, 0.4); } },
  buttercup: { s: 9, ring: 0, tone: ['#ffd83a', '#ffd83a'], first: (r, kit) => kit.emit({ x: r.x, y: r.y + 1, z: r.z, count: 40, colour: ['#ffd83a', '#ffe97a', '#8db547'], spread: 1.6, speed: 3.5, up: 5, size: 0.2, life: 3, gravity: 4, drag: 0.8 }), draw: motes([['#ffd83a', '#ffe97a']], 5, { high: 3, spread: 5, more: falling }) },
  room: { s: 10, ring: 6, tone: ['#ffd9a0', '#a8c4ff'], draw: motes(GOLD, 8, { spread: 3, more: { up: 0.5 } }) },
  // Events of the simulation without another picture
  arrived: { s: 6, ring: 8, tone: ['#ffe6b0', '#a8c4ff'], draw: motes(GOLD, 12) },
  groupComes: { s: 6, ring: 6, tone: ['#ffe6b0', '#a8c4ff'], draw: motes(GOLD, 8) },
  defected: { s: 8, ring: 24, draw: (r, k, dt, kit) => { const n = kit.often(16 * k, dt); if (n) kit.emit({ x: r.x, y: r.y + 1, z: r.z, count: n, colour: r.tint, spread: 14, speed: 0.6, up: 4, size: 0.26, life: 2.4, gravity: 0.6, drag: 0.5, soft: 0.4, glow: 0.5 }); } },
  townEmpty: { s: 7, ring: 0, tone: DUST, first: (r, kit) => thud(r, kit, 50, 16), draw: motes([DUST], 14, { spread: 16, more: { size: 1.2, grow: 2, soft: 1, alpha: 0.3, glow: 0, up: 0.6 } }) },
  landed: { s: 9, omen: true, ring: 13, tone: ['#ff7a5a', '#ff7a5a'], first: (r, kit) => kit.emit({ x: r.x, y: r.y + 0.4, z: r.z, count: 40, colour: ['#dff3ff', '#a8d4e8'], spread: 5, speed: 3, up: 5, size: 0.24, life: 1.5, gravity: 9.8 }) },
  warning: { s: 10, omen: true, ring: 15, tone: ['#ff7a5a', '#ff7a5a'], draw(r, k, dt, kit) { const n = kit.often(9 * k, dt); if (n) kit.emit({ x: r.x, y: r.y + 0.4, z: r.z, count: n, colour: DUST, spread: 9, speed: 0.8, up: 2.4, size: 1.5, grow: 2.4, life: 2.6, drag: 0.8, gravity: -0.1, soft: 1, alpha: 0.4 }); } },
  relicHome: { s: 5, ring: 4, tone: ['#ffe6b0', '#a8c4ff'], draw: motes(GOLD, 9, { spread: 1.5 }) },
};

const TONES = { g: new T.Color('#ffd48a'), b: new T.Color('#8fb0ff'), n: new T.Color('#ffc9a0') }, LID = [new T.Color('#e4d9c2'), new T.Color('#2a3040')], MIST = new T.Color('#f0cdb4');

export class Scenes {
  constructor(ctx, kit) { Object.assign(this, { ctx, k: kit, list: [], end: null, rng: seeded(1213), count: 0 }); }
  /** @param {string} what @param {number} x metres @param {number} evil 0 … 1 @param {T.Color} [tint] instead of the own tone */
  show(what, x, z, evil, tint) {
    const s = SCENES[what];
    if (!s) return;
    if (this.list.length > 7) this.list.shift();
    if (s.omen) evil = 1;
    const tone = tint ? `#${tint.getHexString()}` : s.tone[side(evil)], r = { what, s, x, z, y: this.k.ground(x, z), evil, tone, tint: tint ?? new T.Color(tone), t: 0, seed: (this.count++ * 0.618034) % 1 };
    this.list.push(r); s.first?.(r, this.k);
  }
  /** The closing picture: 'g' light and petals, 'b' ice and thunder, 'n' a quiet dawn. Again with other values only moves it. */
  ending(way, x, z) {
    if (this.end?.way === way && this.end.t < 1) { Object.assign(this.end, { x, z, y: this.k.ground(x, z) }); return; }
    this.end = { way, x, z, y: this.k.ground(x, z), t: 0, wait: 0.8, n: 0 };
  }

  draw(frame) {
    const { dt } = frame, { decals } = this.k;
    this.list = this.list.filter((r) => (r.t += dt) < r.s.s);
    for (const r of this.list) {
      const k = Math.min(1, r.t * 1.6, (r.s.s - r.t) * 0.7);
      if (r.s.ring) decals.put(MARK.song, r.x, r.z, r.s.ring, r.t, r.evil, 0.75 * k, r.seed, r.tint);
      r.s.draw?.(r, k, dt, this.k);
    }
    const e = this.end;
    if (e && (e.t += dt) >= ENDING_S) this.end = null; else if (e) this[`end_${e.way}`](e, ss(0, 1.8, e.t) * ss(0, 2.5, ENDING_S - e.t), dt);
  }

  end_g(e, k, dt) {
    const { veils, decals, glow, emit, often, streaks, calm } = this.k, { rr, rnd } = this.rng;
    decals.put(MARK.heal, e.x, e.z, 30, e.t, 0, k, 0.3); decals.put(MARK.song, e.x, e.z, 44, e.t, 0, 0.8 * k, 0.6, TONES.g);
    veils.add(e.x, e.y - 0.5, e.z, 11, SONG, 0, 0.9 * k, 34, 0.2); veils.add(e.x, e.y - 0.5, e.z, 5, SONG, 0, 0.9 * k, 46, 0.7);
    glow(e.x, e.y + 7, e.z, 20, '#ffd48a', 0.6 * k);
    const n = often((calm ? 14 : 90) * k, dt);
    for (let i = 0; i < n; i++) emit({ x: e.x + rr(-34, 34), y: e.y + rr(10, 24), z: e.z + rr(-34, 34), count: 1, colour: PETALS[0], spread: 1, speed: 1.4, up: 0, size: 0.34, life: 6, gravity: 0.8, drag: 0.8 });
    if (!calm) for (let i = often(7 * k, dt); i > 0; i--) { const t = rnd() * 6.283, d = rr(9, 30), x = e.x + Math.sin(t) * d, z = e.z + Math.cos(t) * d, y = this.k.ground(x, z); streaks.line([x, y, z], [x, y + rr(9, 17), z], { w: 0.35, w2: 0.7, colour: '#ffe6b0', alpha: 0.4, life: 2.4, core: 0.3 }); }
  }
  end_b(e, k, dt) {
    const { veils, decals, puffs, glow, emit, often, bolt, shake, calm } = this.k, { rr, rnd } = this.rng, c = LID[1];
    decals.put(MARK.heal, e.x, e.z, 32, e.t, 1, k, 0.3); decals.put(MARK.song, e.x, e.z, 44, e.t, 1, 0.8 * k, 0.6, TONES.b);
    veils.add(e.x, e.y - 0.5, e.z, 13, SONG, 1, k, 30, 0.4);
    glow(e.x, e.y + 8, e.z, 16, '#8fb0ff', 0.5 * k);
    for (let i = 0; i < 18; i++) { const t = i * 2.4 + e.t * 0.07, d = 3 + i * 1.9; puffs.add(e.x + Math.sin(t) * d, e.y + 36 + Math.sin(i * 2.1) * 2, e.z + Math.cos(t) * d, 11, (i * 0.37) % 1, 0.85 * k, 1, CLOUD, c.r, c.g, c.b, 0); }
    const n = often((calm ? 10 : 55) * k, dt);
    for (let i = 0; i < n; i++) emit({ x: e.x + rr(-30, 30), y: e.y + rr(16, 28), z: e.z + rr(-30, 30), count: 1, colour: PETALS[1], spread: 0.6, speed: 0.6, up: -2, size: 0.22, life: 3, gravity: 5, bounce: 0.35, glow: 0.4 });
    // One slow stroke after the other, never quick flashes
    if (!calm && k > 0.7 && (e.wait -= dt) < 0) { e.wait = 2.3; const t = rnd() * 6.283, d = rr(12, 26), x = e.x + Math.sin(t) * d, z = e.z + Math.cos(t) * d, y = this.k.ground(x, z); bolt([x + rr(-5, 5), e.y + 36, z + rr(-5, 5)], [x, y, z], 1, 700 + ++e.n); this.k.flash(x, y + 3, z, 0.8, 1); shake(x, z, 0.5); }
  }
  end_n(e, k, dt) {
    const { decals, puffs, glow, emit, often, calm } = this.k, { rr } = this.rng;
    decals.put(MARK.song, e.x, e.z, 38, e.t * 0.45, 0, 0.55 * k, 0.6, TONES.n);
    glow(e.x, e.y + 3, e.z, 26, '#ffc9a0', 0.5 * k); glow(e.x, e.y + 2, e.z, 9, '#ffe6c0', 0.5 * k);
    for (let i = 0; i < 12; i++) { const t = i * 2.4 + e.t * 0.02, d = 9 + i * 2.6, x = e.x + Math.sin(t) * d, z = e.z + Math.cos(t) * d; puffs.add(x, this.k.ground(x, z) + 0.8, z, 6.5, (i * 0.37) % 1, 0.24 * k, 0, CLOUD, MIST.r, MIST.g, MIST.b, 0); }
    const n = often((calm ? 5 : 16) * k, dt);
    for (let i = 0; i < n; i++) { const x = e.x + rr(-24, 24), z = e.z + rr(-24, 24); emit({ x, y: this.k.ground(x, z) + 0.4, z, count: 1, colour: ['#ffe6c0', '#ffd0a0'], spread: 0.5, speed: 0.2, up: 0.8, size: 0.2, life: 5, gravity: -0.05, soft: 0.8, glow: 0.8 }); }
  }
  clear() { this.list = []; this.end = null; }
}
