// The four great miracles: siren, earthquake, hurricane, volcano. Everything that lasts comes from the entity 'wonder' (also the lava bombs in
// the air), events add bursts of dust and light. Before its time a wonder announces itself for ten seconds.

import * as T from 'three';
import { clamp, seeded, ss } from '../kit/random.js';
import { CHARGE, WONDERS } from '../../sim/data/wonders.js';
import { STEP_S, evilOf } from './shared.js';
import { CLOUD, SMOKE, STEAM } from './puffs.js';
import { MARK } from './decals.js';
import { ORB } from './orbs.js';
import { LAVA, RIFT } from './scars.js';
import { SONG, STORM } from './veils.js';

const TURN = Math.PI / 2048, KINDS = ['siren', 'earthquake', 'hurricane', 'volcano'];
/** Seconds something is left to see after the end */
const LINGER = { siren: 2.5, earthquake: 30, hurricane: 3, volcano: 45 };
/** [good, evil] */
const TONE = { siren: ['#ffd48a', '#8fb0ff'], earthquake: ['#ff7424', '#6fb4ff'], hurricane: ['#f0dcb4', '#8fa4d8'], volcano: ['#ff5a14', '#4fb0ff'] };
const TINT = Object.fromEntries(Object.entries(TONE).map(([k, v]) => [k, v.map((c) => new T.Color(c))]));
const LAVA_GLINT = [['#ff6a14', '#ff8a24', '#e83a08'], ['#4fa4ff', '#a8dcff', '#2468ff']], SONG_GLINT = [['#ffe08a', '#fff3cf', '#ffc2a0'], ['#cfe4ff', '#8fb0ff']];
const DUST = [['#cdb88f', '#b9a27c', '#a38a62'], ['#6d7484', '#4d5260']], CLOD = [['#6b4f36', '#8a6f50', '#7a6248'], ['#2c2f3a', '#565f74']], CHAFF = [['#a5c25a', '#e8d9a8', '#ff8fa0', '#ffffff'], ['#4a4f60', '#9fb4d4']];
const SMOKES = [new T.Color('#7d7268'), new T.Color('#3c414f')], CLOUDS = [new T.Color('#e4d9c2'), new T.Color('#3a4050')], ASHES = ['#6f6b69', '#4d4a4a'];
const { earthquake: QUAKE, volcano: VOLCANO } = WONDERS;
const side = (evil) => (evil > 0.5 ? 1 : 0);

export class Wonders {
  /** @param {any} ctx @param {any} kit batches and helpers of views/miracles.js */
  constructor(ctx, kit) { Object.assign(this, { ctx, k: kit, recs: new Map(), charged: [], rng: seeded(911) }); }

  sync() {
    const { sim } = this.ctx, { recs } = this;
    for (const r of recs.values()) r.seen = false;
    for (const e of sim.all('wonder')) {
      if (!KINDS.includes(e.type)) continue;
      let r = recs.get(e.id);
      const age = (sim.tick - e.from) * STEP_S;
      if (!r) {
        r = { id: e.id, type: e.type, god: e.god, evil: evilOf(sim, e.god), seed: (e.id * 0.618034) % 1, rot: e.rot * TURN, x: e.x / 1000, z: e.z / 1000, y: 0, r: e.r / 1000, age, gone: -1, open: 0, reach: 0, cool: 0, shut: 0, bombs: [], wait: rrOf(e.id) }; recs.set(e.id, r);
        // Loaded in the middle: where it stands, without its beginning
        if (age > 0) { this.mark(r, e.n ?? 0); r.open = (e.n ?? 0) * QUAKE.length / 1000 / QUAKE.segments; r.reach = (e.n ?? 0) / VOLCANO.steps; }
      }
      r.seen = true; r.n = e.n ?? 0; r.goal = 1 - 0.85 * ((e.closed ?? 0) / QUAKE.closing); r.cold = Math.min(0.85, (e.cool ?? 0) * 0.14);
      if (Math.abs(age - r.age) > 0.25) r.age = age;
      r.y = this.k.ground(r.x, r.z); r.sub = 0;
      r.bombs = e.bombs ?? [];
    }
    for (const r of recs.values()) if (!r.seen && r.gone < 0) { r.gone = 0; r.bombs = []; }
    // Fully charged wonders shine until they are used
    if (!this.looked || Math.abs(sim.tick - this.at) >= 10) { this.looked = true; this.at = sim.tick; this.charged = [...sim.all('building')].filter((b) => (b.charge ?? 0) >= CHARGE.need); }
  }

  /** Traces in the ground that outlast everything. n: parts that are done (after loading several at once) */
  mark(r, n) {
    if (r.type === 'volcano') this.k.scorch.burn(r.x, r.z, VOLCANO.cone / 1000, 1);
    if (r.type === 'earthquake') for (let i = 0; i < n; i++) { const d = ((i + 0.5) / QUAKE.segments - 0.5) * (QUAKE.length / 1000); this.k.scorch.burn(r.x + Math.sin(r.rot) * d, r.z + Math.cos(r.rot) * d, 5.5, 0.55); }
  }

  draw(frame) {
    const { dt } = frame;
    for (const r of this.recs.values()) {
      r.age += dt;
      if (r.gone >= 0 && (r.gone += dt) > LINGER[r.type]) { this.recs.delete(r.id); continue; }
      const k = r.gone < 0 ? 1 : clamp(1 - r.gone / LINGER[r.type]);
      if (r.age < 0) { if (r.gone < 0) this.omen(r, clamp(1 + r.age / 10), dt); else this.recs.delete(r.id); } else this[r.type](r, k, dt, frame);
    }
    this.shine(frame);
  }

  shine({ dt, time }) {
    const { glow, often, emit, calm } = this.k, { sim } = this.ctx;
    for (const b of this.charged) {
      if (sim.get(b.id) !== b || b.charge < CHARGE.need) continue;
      const evil = evilOf(sim, sim.get(b.town)?.god ?? 0), bad = side(evil), x = b.x / 1000, z = b.z / 1000, y = this.k.ground(x, z) + b.h / 1000 + 1.5, beat = calm ? 0.75 : 0.7 + 0.3 * Math.sin(time * 1.6 + b.id);
      glow(x, y, z, 6, TONE.siren[bad], 0.55 * beat); glow(x, y, z, 2, TONE.siren[bad], 0.9 * beat);
      const n = often(calm ? 2 : 7, dt);
      if (n) emit({ x, y: y - 3, z, count: n, colour: SONG_GLINT[bad], spread: 3, speed: 0.4, up: 2.6, size: 0.22, life: 2.4, gravity: -0.4, soft: 0.6, glow: 1 });
    }
  }

  /** Something is coming; k 0 … 1 */
  omen(r, k, dt) {
    const { decals, scars, emit, often, puffs, streaks, shake, calm } = this.k, bad = side(r.evil), { rr, rnd } = this.rng;
    decals.put(MARK.song, r.x, r.z, r.type === 'siren' ? 14 : r.type === 'hurricane' ? 13 : 15, r.age + 10, r.evil, 0.35 + 0.45 * k, r.seed, TINT[r.type][bad]);
    if (r.type === 'earthquake') {
      // Thin cracks run along the coming rift
      const half = (QUAKE.length / 2000) * (0.2 + 0.8 * k);
      scars.add(r, RIFT, QUAKE.length / 2000 + 2, 14, [-half, half, 0.02, 0.2 + k * 0.5], k * 1.4);
      const n = often(10 + 26 * k, dt);
      for (let i = 0; i < n; i++) { const d = rr(-half, half), x = r.x + Math.sin(r.rot) * d + rr(-2, 2), z = r.z + Math.cos(r.rot) * d + rr(-2, 2); emit({ x, y: this.k.ground(x, z), z, count: 1, colour: DUST[bad], spread: 0.3, speed: 0.5, up: 1.3, size: 0.9, grow: 2, life: 1.2, gravity: 0.4, soft: 1, alpha: 0.35 }); }
      shake(r.x, r.z, 0.12 + 0.3 * k * k);
    } else if (r.type === 'volcano') {
      scars.add(r, LAVA, 16, 16, [VOLCANO.cone / 1000, 0.25 * k, 0.5 * k], k * 0.9);
      for (let i = 0; i < 4; i++) puffs.add(r.x + Math.sin(i * 1.7) * 3, r.y, r.z + Math.cos(i * 1.7) * 3, 1.8 + k * 1.6, (i / 4 + r.seed) % 1, 0.5 * k, 0, STEAM, 0.9, 0.9, 0.92, 10 + 8 * k);
      shake(r.x, r.z, 0.1 + 0.22 * k);
    } else if (r.type === 'hurricane') this.clouds(r, k * 0.8, 24);
    if (r.type !== 'earthquake' && r.type !== 'volcano' && !calm) for (let i = often(5 + 10 * k, dt); i > 0; i--) this.swirl(r, r.type === 'hurricane' ? rr(5, 13) : rr(3, 9), rr(0.5, 6), rnd() * 6.283, streaks, bad, 0.4);
  }

  /** A piece of wind around the axis */
  swirl(r, d, h, t, streaks, bad, alpha) {
    const at = (q) => [r.x + Math.sin(t + q) * d, r.y + h + q * 0.8, r.z + Math.cos(t + q) * d];
    for (let s = 0; s < 3; s++) streaks.line(at(s * 0.32), at((s + 1) * 0.32), { w: bad ? 0.07 : 0.15, colour: r.type === 'siren' ? TONE.siren[bad] : bad ? '#b8c8ea' : '#fbf0d6', alpha, life: 0.55, glow: 0.5, core: -1, wait: s * 0.13 });
  }

  siren(r, k, dt, { time }) {
    const { veils, decals, glow, emit, often, streaks, calm } = this.k, bad = side(r.evil), on = Math.min(1, r.age * 0.8) * k;
    veils.add(r.x, r.y - 0.4, r.z, 7 + 2 * on, SONG, r.evil, on, bad ? 17 : 14, r.seed);
    if (!bad) veils.add(r.x, r.y - 0.4, r.z, 3.6, SONG, 0, on * 0.9, 19, (r.seed + 0.4) % 1);
    decals.put(MARK.song, r.x, r.z, r.r, r.age, r.evil, on * 0.8, r.seed, TINT.siren[bad]);
    glow(r.x, r.y + 5, r.z, 9, TONE.siren[bad], (calm ? 0.45 : 0.45 + 0.1 * Math.sin(time * 1.8)) * on);
    const n = often((calm ? 8 : 30) * on, dt);
    if (n) emit({ x: r.x, y: r.y + (bad ? 12 : 1), z: r.z, count: n, colour: SONG_GLINT[bad], spread: 8, speed: 1.4, up: bad ? 0.2 : 3.4, size: 0.24, life: 3, gravity: bad ? 1 : -0.35, drag: 0.3, soft: bad ? 0.1 : 0.8, glow: 1 });
    if (!calm) for (let i = often(5 * on, dt); i > 0; i--) this.swirl(r, this.rng.rr(8, 22), this.rng.rr(1, 7), this.rng.rnd() * 6.283, streaks, bad, 0.45);
  }

  earthquake(r, k, dt) {
    const { scars, lumps, glow, emit, often, shake } = this.k, bad = side(r.evil), half = QUAKE.length / 2000, piece = (half * 2) / QUAKE.segments;
    // The front runs on smoothly between the steps of the simulation
    r.open = Math.min(r.n * piece, r.open + dt * piece * 1.6 + (r.open ? 0 : piece * 0.3)); if (r.gone >= 0) r.goal = 0.15;
    r.wide = (r.wide ?? 1) + (r.goal - (r.wide ?? 1)) * Math.min(1, dt * 1.5);
    const to = -half + r.open, light = ss(0.12, 0.8, r.wide) * k;
    scars.add(r, RIFT, half + 2, 14, [-half - 1, to + 1, r.wide, light], k * 4);
    const sin = Math.sin(r.rot), cos = Math.cos(r.rot);
    // Slabs of earth stand up along both edges; for an evil god splinters of dark glass
    for (let i = 0; i < 40; i++) {
      const q = (i * 0.618034 + r.seed) % 1, along = -half + q * half * 2, up = clamp((to - along) / 4), s = i % 2 ? 1 : -1, off = s * (5 + ((i * 7) % 5) * 0.55);
      if (up <= 0) continue;
      const x = r.x + sin * along + cos * off, z = r.z + cos * along - sin * off, size = (0.22 + ((i * 3) % 7) * 0.1) * (bad ? 1.35 : 1.1);
      lumps.add(x, this.k.ground(x, z) - size * (1.1 - up * 1.05 * Math.min(1, k * 3)), z, size, ORB.stone, r.evil, q, i * 1.3);
    }
    if (light > 0.05) for (let i = 0; i < 5; i++) { const d = -half + ((i + 0.5) / 5) * r.open; glow(r.x + sin * d, this.k.ground(r.x + sin * d, r.z + cos * d) + 1.5, r.z + cos * d, 4.5, TONE.earthquake[bad], 0.16 * light); }
    const moving = r.gone < 0 && (r.open < half * 2 - 0.1 || Math.abs(r.goal - r.wide) > 0.03);
    if (moving) shake(r.x, r.z, 0.55);
    for (let i = often(moving ? 46 : 5 * light, dt); i > 0; i--) { const d = moving && r.open < half * 2 - 0.1 ? to - this.rng.rnd() * 9 : this.rng.rr(-half, to), o = this.rng.rr(-4, 4), x = r.x + sin * d + cos * o, z = r.z + cos * d - sin * o; emit({ x, y: this.k.ground(x, z) + 0.4, z, count: 1, colour: DUST[bad], spread: 0.6, speed: 1.2, up: 3, size: 1.5, grow: 2.4, life: 1.7, gravity: 0.3, drag: 1, soft: 1, alpha: 0.4 }); }
  }

  /** A turning lid of clouds */
  clouds(r, k, high) {
    const { puffs } = this.k, bad = side(r.evil), c = CLOUDS[bad];
    for (let i = 0; i < 11; i++) { const t = i * 2.4 + r.age * (0.5 + 0.2 * (i % 3)), d = 3 + (i / 11) * (bad ? 13 : 17); puffs.add(r.x + Math.sin(t) * d, r.y + high + Math.sin(i * 2.1) * 1.3, r.z + Math.cos(t) * d, bad ? 5.5 : 7, (r.seed + i * 0.37) % 1, k * 0.8, r.evil, CLOUD, c.r, c.g, c.b, 0); }
  }

  hurricane(r, k, dt, frame) {
    const { veils, lumps, emit, often, streaks, shake, calm } = this.k, bad = side(r.evil), on = Math.min(1, r.age * 0.7) * k, high = bad ? 30 : 25;
    if (r.gone < 0) { const p = frame.pos(r.id); if (p) { r.x = p.x; r.z = p.z; r.y = Math.max(0, p.y); } }
    const wide = (bad ? 10 : 13) * (0.4 + 0.6 * on);
    veils.add(r.x, r.y - 0.5, r.z, wide, STORM, r.evil, on * 0.95, high * (0.35 + 0.65 * on), r.seed);
    veils.add(r.x, r.y - 0.5, r.z, wide * 0.62, STORM, r.evil, on * 0.8, high * 0.92 * on, (r.seed + 0.37) % 1);
    this.clouds(r, on, high);
    // Boards, clods and sheaves on their way up; the large things are thrown by the simulation
    const speed = calm ? 1.2 : 3.4;
    for (let i = 0; i < 16; i++) {
      const q = (i * 0.618034 + r.age * (0.09 + (i % 4) * 0.02)) % 1, t = i * 2.4 + r.age * speed * (1.2 - q * 0.5), d = wide * (0.25 + 0.8 * q ** 1.3) + 0.8;
      lumps.add(r.x + Math.sin(t) * d, r.y + 0.8 + q * high * 0.8, r.z + Math.cos(t) * d, (0.18 + (i % 5) * 0.07) * Math.min(1, (1 - q) * 5) * on, ORB.stone, r.evil, (i * 0.31) % 1, r.age * 4 + i);
    }
    for (let i = often((calm ? 14 : 55) * on, dt); i > 0; i--) { const t = this.rng.rnd() * 6.283, d = wide * this.rng.rr(0.25, 0.95), x = r.x + Math.sin(t) * d, z = r.z + Math.cos(t) * d, v = 9; emit({ x, y: this.k.ground(x, z) + 0.3, z, count: 1, colour: DUST[bad], spread: 0.8, speed: 1, up: 2.4, vx: Math.cos(t) * v, vz: -Math.sin(t) * v, size: 1.5, grow: 2.2, life: 1.4, gravity: -0.2, drag: 1.4, soft: 1, alpha: 0.4 }); }
    const n = often((calm ? 5 : 18) * on, dt);
    if (n) emit({ x: r.x, y: r.y + 3, z: r.z, count: n, colour: CHAFF[bad], spread: wide * 0.8, speed: 9, up: 9, size: 0.2, life: 2.6, gravity: 1.5, drag: 0.7 });
    if (!calm) for (let i = often(14 * on, dt); i > 0; i--) { const h = this.rng.rnd(); this.swirl(r, wide * (0.3 + 0.8 * h ** 1.5) + 0.6, h * high * 0.85, this.rng.rnd() * 6.283, streaks, bad, 0.5); }
    // Slow sheet lightning inside the evil one, never faster than once in two seconds
    if (bad && !calm && r.gone < 0 && (r.wait -= dt) < 0) { r.wait = this.rng.rr(2.2, 4.5); this.k.bolt([r.x, r.y + high, r.z], [r.x + this.rng.rr(-7, 7), r.y + 6, r.z + this.rng.rr(-7, 7)], 1, r.id + Math.round(r.age * 10)); }
    shake(r.x, r.z, 0.2 * on);
  }

  volcano(r, k, dt) {
    const { scars, lumps, puffs, glow, emit, often, shake, streaks, decals, calm } = this.k, bad = side(r.evil), { rr } = this.rng, cone = VOLCANO.cone / 1000, { sim } = this.ctx;
    const live = r.gone < 0 ? 1 : 0, grown = Math.min(1, r.n / VOLCANO.steps);
    r.reach += (grown - r.reach) * Math.min(1, dt * 1.2); r.cool += ((live ? r.cold : 1) - r.cool) * Math.min(1, dt * (live ? 0.8 : 0.22));
    const heat = 1 - r.cool, y = r.y;
    scars.add(r, LAVA, cone * 1.25, cone * 1.25, [cone, 0.25 + 0.75 * r.reach, heat], k * 4);
    glow(r.x, y + 2, r.z, 8, TONE.volcano[bad], 0.75 * heat);
    const c = SMOKES[bad];
    for (let i = 0; i < 14; i++) { const w = r.cool > 0.25 && i % 2; puffs.add(r.x, y - 0.5, r.z, w ? 4.5 : 6.5, (i / 14 + r.seed) % 1, (w ? 0.6 : 0.62 * Math.max(heat, live * 0.4)) * Math.min(1, k * 2), r.evil, w ? STEAM : SMOKE, w ? 0.92 : c.r, w ? 0.92 : c.g, w ? 0.95 : c.b, w ? 26 : 48); }
    // Steam where the water runs down
    if (r.cool > 0.05 && k > 0.3) for (let i = 0; i < 7; i++) { const t = i * 2.4 + r.seed * 6, d = cone * (0.35 + 0.08 * (i % 5)), x = r.x + Math.sin(t) * d, z = r.z + Math.cos(t) * d; puffs.add(x, this.k.ground(x, z), z, 2.6, (i * 0.37 + r.seed) % 1, 0.6 * Math.min(1, r.cool * 2) * (live ? 1 : k), 0, STEAM, 0.94, 0.94, 0.96, 13); }
    // Evil: a crown of glass around the crater; good: a round rim of boulders
    for (let i = 0; i < 11; i++) { const t = (i / 11) * 6.283 + r.seed * 6, d = 3.4 + (i % 3) * 0.5, x = r.x + Math.sin(t) * d, z = r.z + Math.cos(t) * d, s = (bad ? 1.25 : 0.95) * (0.8 + (i % 4) * 0.14) * Math.min(1, r.reach * 1.5) * Math.min(1, k * 3); if (s > 0.05) lumps.add(x, this.k.ground(x, z) + (bad ? 0.35 : 0.1) * s, z, s, ORB.stone, r.evil, (i * 0.37) % 1, i); }
    // Boulders on the flanks
    for (let i = 0; i < 16; i++) { const t = i * 2.4 + r.seed * 9, d = cone * (0.35 + 0.65 * ((i * 0.618) % 1)), x = r.x + Math.sin(t) * d, z = r.z + Math.cos(t) * d, s = (0.35 + (i % 5) * 0.13) * Math.min(1, r.reach * 1.5) * Math.min(1, k * 3); if (s > 0.05) lumps.add(x, this.k.ground(x, z) + 0.2 * s, z, s, ORB.stone, r.evil, (i * 0.37) % 1, i); }
    if (live) {
      let n = often((calm ? 16 : 70) * heat, dt);
      if (n) emit(bad ? { x: r.x, y: y + 0.4, z: r.z, count: n, colour: LAVA_GLINT[1], spread: 0.8, speed: 2.2, up: 21, size: 0.34, life: 2.1, gravity: 11, soft: 0.2, glow: 0.3 } : { x: r.x, y: y + 0.4, z: r.z, count: n, colour: LAVA_GLINT[0], spread: 1.4, speed: 5.5, up: 15, size: 0.46, life: 2.2, gravity: 10, soft: 0.4, glow: 0.25 });
      n = often(calm ? 5 : 20, dt);
      if (n) emit({ x: r.x, y: y + 22, z: r.z, count: n, colour: ASHES, spread: 32, speed: 1, up: 0, vx: 0.8, size: 0.13, life: 7, gravity: 0.7, drag: 0.35, soft: 0.6, alpha: 0.7 });
      shake(r.x, r.z, r.reach < 0.98 ? 0.5 : 0.16 * heat);
    }
    // Bombs in the air: [x, z, tick of the impact, …]
    const fly = VOLCANO.fly * STEP_S, up = 13;
    for (let i = 0; i < r.bombs.length; i += 3) {
      const left = (r.bombs[i + 2] - sim.tick) * STEP_S - (r.sub ?? 0), t = clamp(1 - left / fly), tx = r.bombs[i] / 1000, tz = r.bombs[i + 1] / 1000, ty = this.k.ground(tx, tz), at = (q) => [r.x + (tx - r.x) * q, y + (ty - y) * q + up * 4 * q * (1 - q), r.z + (tz - r.z) * q], p = at(t), size = 0.6 + ((r.bombs[i + 2] * 7) % 5) * 0.08;
      if (t <= 0) continue;
      lumps.add(...p, size, ORB.meteor, r.evil, (r.bombs[i + 2] * 0.37) % 1, t * 9);
      glow(...p, size * 3, TONE.volcano[bad], 0.7);
      streaks.line(at(Math.max(0, t - Math.max(dt, 0.008) / fly)), p, { w: size * (bad ? 0.35 : 0.8), colour: TONE.volcano[bad], alpha: 0.6, life: bad ? 0.8 : 0.5, core: bad ? 0.5 : 0 });
      decals.put(MARK.glow, tx, tz, 3.5, 0, r.evil, 0.5 * t * t, 0);
    }
    r.sub = Math.min(STEP_S, (r.sub ?? 0) + dt);
  }

  event(e) {
    const { emit, flash, shake, scorch, streaks, ground, calm } = this.k, { sim } = this.ctx, x = e.x / 1000, z = e.z / 1000, r = this.recs.get(e.id), evil = r?.evil ?? evilOf(sim, e.god ?? 0), bad = side(evil);
    const dust = (count, spread, up = 4, size = 1.8) => emit({ x, y: ground(x, z) + 0.4, z, count, colour: DUST[bad], spread, speed: 2 + spread * 0.5, up, size, grow: 2.6, life: 2.2, gravity: 0.1, drag: 1.5, soft: 1, alpha: 0.45 });
    const clods = (count, spread, up) => emit({ x, y: ground(x, z) + 0.4, z, count, colour: CLOD[bad], spread, speed: 5, up, size: 0.26, grow: 0.5, life: 2, gravity: 9.8, bounce: 0.25 });
    switch (e.type) {
      case 'wonderBegins':
        if (e.wonder === 'volcano') { flash(x, ground(x, z) + 6, z, 1.4, evil); shake(x, z, 1); dust(50, 9, 9, 2.6); clods(60, 5, 15); if (r) this.mark(r, 0); }
        if (e.wonder === 'siren') flash(x, ground(x, z) + 8, z, 0.8, evil);
        if (e.wonder === 'hurricane') dust(30, 8, 5);
        break;
      case 'rift': dust(34, 6, 6, 2.2); clods(32, 5, 9); shake(x, z, 0.9); scorch.burn(x, z, 5.5, 0.55); break;
      case 'swallowed': dust(e.kind === 'building' ? 26 : 5, e.kind === 'building' ? 4 : 0.8, 3); if (e.kind === 'building') clods(24, 3, 7); break;
      case 'lavaHit': {
        const wet = sim.terrain.isWater(e.x, e.z), y = ground(x, z) + 0.2;
        if (wet) { emit({ x, y, z, count: 24, colour: ['#f4f7f8', '#dfe7ea'], spread: 1.2, speed: 1.5, up: 5, size: 1.5, grow: 2.6, life: 1.8, gravity: -0.3, drag: 1, soft: 1, alpha: 0.55 }); break; }
        emit({ x, y, z, count: calm ? 12 : 26, colour: LAVA_GLINT[bad], spread: 0.8, speed: 5.5, up: bad ? 10 : 6, size: 0.3, life: 1.1, gravity: 9.8, soft: 0.4, glow: 0.3 }); clods(10, 1, 6); dust(6, 1.2, 2, 1.2); scorch.burn(x, z, 3, 1); shake(x, z, 0.3);
        break;
      }
      case 'cooled': emit({ x, y: ground(x, z) + 1, z, count: 40, colour: ['#f4f7f8', '#dfe7ea'], spread: 6, speed: 2, up: 7, size: 2, grow: 2.6, life: 2.6, gravity: -0.4, drag: 1, soft: 1, alpha: 0.5 }); break;
      case 'converted': {
        // The spear falls, a light goes up
        const y = ground(x, z), t = (e.id * 2.4) % 6.283;
        streaks.line([x + 0.5, y + 0.08, z], [x + 0.5 + Math.sin(t) * 1.9, y + 0.1, z + Math.cos(t) * 1.9], { w: 0.05, colour: '#6b4a30', life: 9, glow: 0, alpha: 1.6 });
        streaks.line([x, y, z], [x, y + 4.5, z], { w: 0.45, w2: bad ? 0.03 : 0.6, colour: TONE.siren[bad], alpha: 0.5, life: 1.4 });
        emit({ x, y: y + 0.6, z, count: 10, colour: SONG_GLINT[bad], spread: 0.5, speed: 0.6, up: 2.4, size: 0.18, life: 1.5, gravity: -0.3, soft: 0.6, glow: 1 });
        break;
      }
      case 'charged': { const b = sim.get(e.id), y = ground(x, z) + (b?.h ?? 9000) / 1000; for (let i = 0; i < 6; i++) { const t = i * 1.047; streaks.line([x + Math.sin(t) * 2, y - 2, z + Math.cos(t) * 2], [x + Math.sin(t) * 3, y + 14, z + Math.cos(t) * 3], { w: 0.4, w2: bad ? 0.03 : 0.8, colour: TONE.siren[bad], alpha: 0.6, life: 2.2, core: 0.4, wait: i * 0.07 }); } flash(x, y + 3, z, 0.8, evil); this.looked = false; break; }
      case 'wonderEnd': if (e.wonder === 'hurricane') { emit({ x, y: ground(x, z) + 9, z, count: 40, colour: CHAFF[bad], spread: 9, speed: 3, up: 1, size: 0.2, life: 3.5, gravity: 2, drag: 0.8 }); dust(24, 7, 2); } break;
      default:
    }
  }
  clear() { this.recs.clear(); this.charged = []; this.looked = false; }
}
/** First pause of the lightning in the storm */
const rrOf = (id) => 1 + (id % 5) * 0.4;
