// Persistent effects follow the saved wonder. Events add bursts of dust, ice and light.
import * as T from 'three';
import { clamp, seeded, ss } from '../kit/random.js';
import { CHARGE, WONDERS } from '../../sim/data/wonders.js';
import { STEP_S, evilOf } from './shared.js';
import { SLEET, THUNDERHEAD } from './puffs.js';
import { MARK } from './decals.js';
import { ORB } from './orbs.js';
import { RIFT } from './scars.js';
import { SONG } from './veils.js';

const TURN = Math.PI / 2048, KINDS = Object.keys(WONDERS);
/** Seconds something is left to see after the end */
const LINGER = { siren: 2.5, earthquake: 30, hailstorm: 3, worldtree: 2.5 };
/** [good, evil] */
const TONE = { siren: ['#ffd48a', '#8fb0ff'], earthquake: ['#ff7424', '#6fb4ff'], hailstorm: ['#9fdcff', '#8fa4d8'], worldtree: ['#ffd969', '#ffbc55'] };
const TINT = Object.fromEntries(Object.entries(TONE).map(([k, v]) => [k, v.map((c) => new T.Color(c))]));
const SONG_GLINT = [['#ffe08a', '#fff3cf', '#ffc2a0'], ['#cfe4ff', '#8fb0ff']];
const DUST = [['#cdb88f', '#b9a27c', '#a38a62'], ['#6d7484', '#4d5260']], CLOD = [['#6b4f36', '#8a6f50', '#7a6248'], ['#2c2f3a', '#565f74']];
const OVERCAST = new T.Color('#484c50'), CLEAR = new T.Color('#fff8ec'), ICE = ['#dffaff', '#a6d7f8', '#96b5dc'];
const { earthquake: QUAKE, worldtree: TREE, hailstorm: HAIL } = WONDERS;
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
        r = { id: e.id, type: e.type, god: e.god, evil: evilOf(sim, e.god), seed: (e.id * 0.618034) % 1, rot: e.rot * TURN, x: e.x / 1000, z: e.z / 1000, y: 0, r: e.r / 1000, age, gone: -1, open: 0, wait: rrOf(e.id) }; recs.set(e.id, r);
        // Loaded in the middle: where it stands, without its beginning
        if (age > 0) { this.mark(r, e.n ?? 0); r.open = (e.n ?? 0) * QUAKE.length / 1000 / QUAKE.segments; }
      }
      r.seen = true; r.tickAge = age; r.n = e.n ?? 0; r.goal = 1 - 0.85 * ((e.closed ?? 0) / QUAKE.closing);
      if (Math.abs(age - r.age) > 0.25) r.age = age;
      r.y = this.k.ground(r.x, r.z);
    }
    for (const r of recs.values()) if (!r.seen && r.gone < 0) { r.gone = 0; }
    // Fully charged wonders shine until they are used
    if (!this.looked || Math.abs(sim.tick - this.at) >= 10) { this.looked = true; this.at = sim.tick; this.charged = [...sim.all('building')].filter((b) => (b.charge ?? 0) >= CHARGE.need); }
  }

  /** Traces in the ground that outlast everything. n: parts that are done (after loading several at once) */
  mark(r, n) {
    if (r.type === 'earthquake') for (let i = 0; i < n; i++) { const d = ((i + 0.5) / QUAKE.segments - 0.5) * (QUAKE.length / 1000); this.k.scorch.burn(r.x + Math.sin(r.rot) * d, r.z + Math.cos(r.rot) * d, 5.5, 0.55); }
  }

  draw(frame) {
    const { dt } = frame;
    for (const r of this.recs.values()) {
      r.age = r.gone < 0 && r.type === 'worldtree' ? Math.min(r.age + dt, r.tickAge + STEP_S) : r.age + dt;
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
    const { decals, scars, emit, often, streaks, shake, calm } = this.k, bad = side(r.evil), { rr, rnd } = this.rng;
    decals.put(MARK.song, r.x, r.z, r.type === 'siren' ? 14 : r.type === 'hailstorm' ? 13 : 15, r.age + 10, r.evil, 0.35 + 0.45 * k, r.seed, TINT[r.type][bad]);
    if (r.type === 'earthquake') {
      // Thin cracks run along the coming rift
      const half = (QUAKE.length / 2000) * (0.2 + 0.8 * k);
      scars.add(r, RIFT, QUAKE.length / 2000 + 2, 14, [-half, half, 0.02, 0.2 + k * 0.5], k * 1.4);
      const n = often(10 + 26 * k, dt);
      for (let i = 0; i < n; i++) { const d = rr(-half, half), x = r.x + Math.sin(r.rot) * d + rr(-2, 2), z = r.z + Math.cos(r.rot) * d + rr(-2, 2); emit({ x, y: this.k.ground(x, z), z, count: 1, colour: DUST[bad], spread: 0.3, speed: 0.5, up: 1.3, size: 0.9, grow: 2, life: 1.2, gravity: 0.4, soft: 1, alpha: 0.35 }); }
      shake(r.x, r.z, 0.12 + 0.3 * k * k);
    } else if (r.type === 'hailstorm') {
      this.clouds(r, 0.15 + k * 0.85);
    } else if (!calm) for (let i = often(5 + 10 * k, dt); i > 0; i--) this.swirl(r, rr(3, 9), rr(0.5, 6), rnd() * 6.283, streaks, bad, 0.4);
  }

  /** A piece of wind around the axis */
  swirl(r, d, h, t, streaks, bad, alpha) {
    const at = (q) => [r.x + Math.sin(t + q) * d, r.y + h + q * 0.8, r.z + Math.cos(t + q) * d];
    for (let s = 0; s < 3; s++) streaks.line(at(s * 0.32), at((s + 1) * 0.32), { w: bad ? 0.07 : 0.15, colour: TONE[r.type][bad], alpha, life: 0.55, glow: 0.5, core: -1, wait: s * 0.13 });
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

  clouds(r, k) {
    const { puffs, calm } = this.k;
    // Use the very same clouds and shade as the sky above the town. They already
    // include daylight, weather, the land's tint and the local alignment of this view.
    const { mood, weather } = this.ctx.world;
    const light = mood?.cloud ?? CLEAR, shadow = mood?.cloudShade ?? OVERCAST;
    const sun = ss(.15, .85, this.ctx.align.at(r.x, r.z)) * (1 - (weather?.deck ?? 0));
    const tint = r.tint ??= new T.Color();
    const count = calm ? 15 : 27;
    for (let i = 0; i < count; i++) {
      const t = i * 2.4 + (calm ? 0 : r.age * 0.065), d = Math.sqrt(i / count) * 16;
      const up = (1 - d / 20) * (i % 3 === 0 ? 11 : 5) + Math.cos(i * 3) * 1.5;
      const top = ss(-1, 10, up);
      // A dense grey underside, with the sun catching the higher rolls.
      tint.copy(shadow).lerp(light, .08 + top * .36).multiplyScalar((.36 + .27 * top) * (1 - .68 * sun));
      puffs.add(r.x + Math.sin(t) * d, r.y + 23 + up, r.z + Math.cos(t) * d,
        7.5 + i % 4, (r.seed + i * .37) % 1, k * .96, 1 - sun, THUNDERHEAD, tint.r, tint.g, tint.b, 0);
    }
    tint.copy(shadow).lerp(light, .2).multiplyScalar(.85 - .53 * sun);
    for (let i = 0; i < 7; i++) {
      const t = i * 2.4, d = Math.sqrt(i / 7) * 13;
      puffs.add(r.x + Math.sin(t) * d, r.y + 13, r.z + Math.cos(t) * d,
        8, (r.seed + i * .27) % 1, k * .63, 1 - sun, SLEET, tint.r, tint.g, tint.b, 14);
    }
  }

  hailstorm(r, k, dt, frame) {
    const { lumps, emit, streaks, calm, ground } = this.k;
    if (r.gone < 0) {
      const p = frame.pos(r.id);
      if (p) { r.x = p.x; r.z = p.z; r.y = ground(p.x, p.z); }
    }
    this.clouds(r, k);
    if (r.gone >= 0) return;
    const strength = clamp(r.age / (HAIL.ticks * STEP_S));
    const shields = this.ctx.sim.list('miracle').filter(m => m.type === 'shield' && m.mode === 'pour' && !m.air && m.hp > 0);
    // Fixed cohorts: each stone accelerates, then shatters where its trail ends.
    for (let i = 0; i < (calm ? 16 : 44); i++) {
      const f = r.age * 1.24 + i * 0.618, q = f % 1, a = i * 2.4 + Math.floor(f) * 1.7;
      const d = r.r * Math.sqrt((i * 0.379 + 0.04) % 1), drift = 3.8 * (1 - q);
      const x = r.x + Math.sin(a) * d - Math.sin(r.rot) * drift, z = r.z + Math.cos(a) * d - Math.cos(r.rot) * drift;
      let floor = ground(x, z);
      for (const m of shields) {
        const sx = m.x / 1000, sz = m.z / 1000, h = (m.r / 1000) ** 2 - (x - sx) ** 2 - (z - sz) ** 2;
        if (h > 0) floor = Math.max(floor, ground(sx, sz) + Math.sqrt(h));
      }
      const y = floor + (1 - q * q) * Math.max(0, r.y + 23 - floor), size = (0.21 + 0.60 * strength) * (0.46 + i % 5 * 0.17);
      lumps.add(x, y, z, size, ORB.ice, 0, i * .37, i + r.age * 3);
      if (!calm && i % 2 === 0) streaks.line([x - .42 * Math.sin(r.rot), y + q * 4.8, z - .42 * Math.cos(r.rot)], [x, y, z], { w: .025, w2: size * .5, colour: '#a4c9d6', alpha: .47, life: .09 });
      if (q + dt * 1.24 >= 1) emit({ x, y: floor + 0.2, z, count: 4, colour: ICE, spread: size, speed: 3, up: 3, size: size * 0.35, life: 0.6, gravity: 12, bounce: 0.3 });
    }
    if (!calm && (r.wait -= dt) < 0) {
      r.wait = this.rng.rr(2.2, 4.5);
      this.k.bolt([r.x - 12, r.y + 25, r.z], [r.x + 10, r.y + 19, r.z + 5], 1, r.id + Math.round(r.age * 10));
    }
  }

  worldtree(r, k, dt) {
    const { glow, emit, often, decals, ground, streaks, calm } = this.k, gold = TONE.worldtree[0];
    const power = k * ss(0, 3, r.age) * ss(0, 12, TREE.ticks * STEP_S - r.age);
    decals.put(MARK.grove, r.x, r.z, r.r, r.age, 0, k, r.seed, TINT.worldtree[0]);
    glow(r.x, r.y + 11, r.z, 12, gold, 0.44 * power);
    for (let i = often(calm ? 3 : 16, dt); i > 0; i--) {
      const a = this.rng.rr(0, 6.283), d = this.rng.rr(5, 17), x = r.x + Math.sin(a) * d, z = r.z + Math.cos(a) * d;
      const y = ground(x, z);
      emit({ x, y: y + 22 * power, z, count: 1, colour: SONG_GLINT[0], spread: 0.5, speed: 1.3, up: 0.3, size: 0.24, life: 5, gravity: 2, glow: 1 });
      if (!calm && this.rng.rnd() < 0.21) streaks.line([x, y + 26 * power, z], [x + 5, y, z], { w: 0.12, w2: 1.8, colour: gold, alpha: 0.16 * power, life: 2 });
    }
  }

  event(e) {
    const { emit, flash, shake, scorch, streaks, ground, calm } = this.k, { sim } = this.ctx, x = e.x / 1000, z = e.z / 1000, r = this.recs.get(e.id), evil = r?.evil ?? evilOf(sim, e.god ?? 0), bad = side(evil);
    const dust = (count, spread, up = 4, size = 1.8) => emit({ x, y: ground(x, z) + 0.4, z, count, colour: DUST[bad], spread, speed: 2 + spread * 0.5, up, size, grow: 2.6, life: 2.2, gravity: 0.1, drag: 1.5, soft: 1, alpha: 0.45 });
    const clods = (count, spread, up) => emit({ x, y: ground(x, z) + 0.4, z, count, colour: CLOD[bad], spread, speed: 5, up, size: 0.26, grow: 0.5, life: 2, gravity: 9.8, bounce: 0.25 });
    switch (e.type) {
      case 'wonderBegins':
        if (e.wonder === 'worldtree') flash(x, ground(x, z) + 7, z, 1, 0);
        if (e.wonder === 'siren') flash(x, ground(x, z) + 8, z, 0.8, evil);
        if (e.wonder === 'hailstorm') flash(x, ground(x, z) + 18, z, 0.8, 1);
        break;
      case 'rift': dust(34, 6, 6, 2.2); clods(32, 5, 9); shake(x, z, 0.9); scorch.burn(x, z, 5.5, 0.55); break;
      case 'swallowed': dust(e.kind === 'building' ? 26 : 5, e.kind === 'building' ? 4 : 0.8, 3); if (e.kind === 'building') clods(24, 3, 7); break;
      case 'converted': {
        // The spear falls, a light goes up
        const y = ground(x, z), t = (e.id * 2.4) % 6.283;
        streaks.line([x + 0.5, y + 0.08, z], [x + 0.5 + Math.sin(t) * 1.9, y + 0.1, z + Math.cos(t) * 1.9], { w: 0.05, colour: '#6b4a30', life: 9, glow: 0, alpha: 1.6 });
        streaks.line([x, y, z], [x, y + 4.5, z], { w: 0.45, w2: bad ? 0.03 : 0.6, colour: TONE.siren[bad], alpha: 0.5, life: 1.4 });
        emit({ x, y: y + 0.6, z, count: 10, colour: SONG_GLINT[bad], spread: 0.5, speed: 0.6, up: 2.4, size: 0.18, life: 1.5, gravity: -0.3, soft: 0.6, glow: 1 });
        break;
      }
      case 'charged': { const b = sim.get(e.id), y = ground(x, z) + (b?.h ?? 9000) / 1000; for (let i = 0; i < 6; i++) { const t = i * 1.047; streaks.line([x + Math.sin(t) * 2, y - 2, z + Math.cos(t) * 2], [x + Math.sin(t) * 3, y + 14, z + Math.cos(t) * 3], { w: 0.4, w2: bad ? 0.03 : 0.8, colour: TONE.siren[bad], alpha: 0.6, life: 2.2, core: 0.4, wait: i * 0.07 }); } flash(x, y + 3, z, 0.8, evil); this.looked = false; break; }
      default:
    }
  }
  clear() { this.recs.clear(); this.charged = []; this.looked = false; }
}
/** First pause of the lightning in the storm */
const rrOf = (id) => 1 + (id % 5) * 0.4;
