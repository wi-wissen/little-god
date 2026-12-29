// Volcanic land and story (sim/systems/ash.js, lands/): ash rain with ash on the fields, vents, tremors, lava, weak pieces of wall, scenes.
// What lasts is read from the simulation in every step, so it is right after loading; events only add the moment.

import * as T from 'three';
import { clamp, seeded, ss } from '../kit/random.js';
import { ASH } from '../../sim/data/ash.js';
import { ashOf, sooty, ventsOf } from '../../sim/systems/ash.js';
import { PEOPLE_TONE, STEP_S, evilness } from './shared.js';
import { MARK } from './decals.js';
import { SMOKE, STEAM } from './puffs.js';
import { SONG } from './veils.js';
import { ORB } from './orbs.js';
import { CRACKED, DUSTY } from './sheets.js';
import { placeAlong } from './lavaflow.js';
import { coat, setFilm } from './ashfilm.js';
import { SCENES, Scenes } from './scenes.js';

const TURN = Math.PI / 2048, RUN_S = ASH.lava.run * STEP_S;
/** Seconds after the end of a flow: cold, begins to fade, gone */
const COLD = 26, KEEP = 60, GONE = 95;
const SPARK = [['#ff6a14', '#ff8a24', '#e83a08'], ['#4fa4ff', '#a8dcff', '#2468ff']], HOT = ['#ff5a14', '#4fb0ff'], WHITE = ['#f4f7f8', '#dfe7ea'], DROPS = ['#dff3ff', '#a8d4e8'], GREY = ['#8a8682', '#a5a19c'], DUST = ['#c9b48c', '#b39d78'];
const HINT = new T.Color('#7cc8ff'), SMOG = [new T.Color('#6f6864'), new T.Color('#363b48')], GREEN = new T.Color('#9dbb6a');
const TINTS = Object.fromEntries(Object.entries(PEOPLE_TONE).map(([k, c]) => [k, new T.Color(c)])), OWN = new T.Color('#e8b85a');
const side = (evil) => (evil > 0.5 ? 1 : 0);
/** The mountain belongs to nobody: its lava is red whoever rules there. Only miracles and fires take the colour of a god. */
const MOUNTAIN = 0;
/** Events that are shown as a scene with their own name */
const TOLD = new Set(['arrived', 'groupComes', 'defected', 'townEmpty', 'landed', 'relicHome']);
const FIELDS = 45;

export class Campaign {
  constructor(ctx, kit) { Object.assign(this, { ctx, k: kit, flows: new Map(), film: new Map(), fields: [], weak: [], things: [], hints: 0, quake: null, scenes: new Scenes(ctx, kit), rng: seeded(1511), first: true, slow: 0, lies: 0, towns: [], washed: [], coated: 0 }); }

  evilAt(x, z) { return evilness(this.ctx.align.at(x, z)); }

  sync() {
    const { sim } = this.ctx, s = sim.def?.volcano ? sim.sys.ash : null, rain = ashOf(sim), { air } = this.k;
    air.fall = rain.falls ? (sim.tick - rain.from >= ASH.rain.long ? 1 : 0.72) : 0;
    if (this.first) air.ash = Math.max(air.goal, air.fall);
    const shut = ventsOf(sim);
    for (const v of air.vents) v.shut = shut.some((o) => o.shut && Math.hypot(o.x / 1000 - v.x, o.z / 1000 - v.z) < 1) ? 1 : 0;
    // Lava
    for (const r of this.flows.values()) r.seen = false;
    for (const f of s?.flows ?? []) {
      const lane = sim.def.volcano.lanes?.[f.lane];
      if (!lane || sim.tick < f.from || sim.tick >= f.until) continue;
      let r = this.flows.get(f.id);
      const age = (sim.tick - f.from) * STEP_S;
      if (!r) {
        const points = lane.map(([x, z]) => [x / 1000, z / 1000]);
        let len = 0;
        for (let k = 1; k < points.length; k++) len += Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]);
        r = { id: f.id, points, len, age, evil: MOUNTAIN, burnt: 0, gone: -1, wet: Math.min(0.65, (f.cool ?? 0) * 0.08), cold: 0, x: points[0][0], y: 0, z: points[0][1] };
        r.cold = r.wet; this.flows.set(f.id, r);
      }
      r.seen = true; r.wet = Math.min(0.65, (f.cool ?? 0) * 0.08);
      if (Math.abs(age - r.age) > 0.25) r.age = age;
    }
    for (const r of this.flows.values()) if (!r.seen && r.gone < 0) r.gone = 0;
    if (this.first) this.lies = rain.falls ? Math.min(1, (sim.tick - rain.from) / 200) : 0;
    // Not every step is drawn: count from the last look
    if (!this.first && Math.abs(sim.tick - this.slow) < 10) return;
    this.slow = sim.tick;
    // Slow things: ash on fields, marked walls, things of the story
    this.fields = [];
    if (rain.falls || this.film.size) for (const b of sim.all('building')) {
      if (b.type !== 'field' || b.site) continue;
      const old = this.film.get(b.id), under = sooty(sim, b);
      if (old === undefined && !under) continue;
      if (old === undefined) this.film.set(b.id, this.first ? Math.min(1, (sim.tick - rain.from) / 250) : 0);
      this.fields.push({ id: b.id, x: b.x / 1000, z: b.z / 1000, y: this.k.ground(b.x / 1000, b.z / 1000), rot: b.rot * TURN, w: b.w / 1000, d: b.d / 1000, under, evil: this.evilAt(b.x / 1000, b.z / 1000) });
    }
    if (this.film.size > this.fields.length) { const there = new Set(this.fields.map((f) => f.id)); for (const id of this.film.keys()) if (!there.has(id)) this.film.delete(id); }
    this.towns = rain.falls || this.lies ? [...sim.all('town')].map((t) => ({ x: t.x / 1000, z: t.z / 1000, r: 62 })).slice(0, 6) : [];
    this.washed = this.towns.length ? Object.keys(s?.clean ?? {}).filter((id) => s.clean[id] > sim.tick).map((id) => sim.get(Number(id))).filter(Boolean).map((b) => ({ x: b.x / 1000, z: b.z / 1000, r: Math.hypot(b.w, b.d) / 2000 })) : [];
    this.weak = [...sim.all('building')].filter((b) => b.marked);
    this.things = sim.sys.goals?.ending ? [] : [...sim.all('relic')].filter((r) => r.relic === 'pot' || r.relic === 'table');
    // The last deed is open (a row `last` in the table of the land): its place is lit until it is done
    const last = sim.sys.goals?.rows?.last?.s === 1 && sim.def.places?.[sim.def.table?.find((r) => r.id === 'last')?.at]; this.spot = last ? { x: last.x / 1000, z: last.z / 1000, t: this.spot?.t ?? 0 } : null;
    this.first = false;
  }

  draw(frame) {
    this.ash(frame); this.volcano(frame); this.lava(frame); this.fieldsDraw(frame); this.walls(frame); this.story(frame); this.tremor(frame); this.hint(frame);
    this.scenes.draw(frame);
  }

  /** Dim air while ash falls, and what lies afterwards */
  ash({ dt }) {
    const { sim, scene, world } = this.ctx, { air, haze } = this.k, falls = air.fall > 0 || air.goal > 0.5, m = air.uniforms.uMiddle.value, own = sim.def?.volcano && !sim.def.volcano.dry;
    haze.draw(ss(0.2, 0.75, air.ash), air.uniforms.uEvil.value, world.daylight ?? 1);
    this.lies = clamp(this.lies + (falls ? dt * 0.1 : -dt * 0.03));
    // New materials turn up while a land is loading and when something is built
    if ((own || this.lies) && (this.coated -= dt) <= 0) { this.coated = 0.7; coat(scene); }
    setFilm(this.lies, this.towns.length ? this.towns : [{ x: m.x, z: m.z, r: this.lies ? 62 : 0 }], this.washed);
  }

  /** The mountain smokes, strongly while ash falls */
  volcano() {
    const { sim } = this.ctx, v = sim.def?.volcano, { puffs, air, glow, ground } = this.k;
    if (!v) return;
    const x = v.x / 1000, z = v.z / 1000, y = ground(x, z), strong = Math.min(1, air.ash), evil = this.evilAt(x, z), c = SMOG[side(evil)];
    for (let i = 0; i < 9; i++) puffs.add(x + Math.sin(i * 2.4) * 2.5, y - 1, z + Math.cos(i * 2.4) * 2.5, 7 + 5 * strong, (i / 9 + 0.13) % 1, 0.22 + 0.45 * strong, evil, SMOKE, c.r, c.g, c.b, 34 + 34 * strong);
    glow(x, y + 1, z, 9, HOT[MOUNTAIN], 0.35 + 0.3 * strong);
  }

  lava({ dt }) {
    const { lava, glow, puffs, emit, often, scorch, ground, calm } = this.k, { rr, rnd } = this.rng;
    // The living ones first, there is room for four
    for (const r of [...this.flows.values()].sort((a, b) => (a.gone < 0 ? -1 : a.gone) - (b.gone < 0 ? -1 : b.gone))) {
      if (r.gone >= 0 && (r.gone += dt) > GONE) { this.flows.delete(r.id); continue; }
      if (r.gone < 0) r.age += dt;
      const reach = r.len * clamp(r.age / RUN_S), goal = r.gone < 0 ? r.wet : 0.65 + (0.35 * r.gone) / COLD, bad = side(r.evil), heat = 1 - clamp(r.cold);
      r.cold += clamp(Math.min(1, goal) - r.cold, -dt * 0.05, dt * 0.12);
      lava.add(r, reach + 1.5, clamp(r.cold), r.evil, clamp(1 - (r.gone - KEEP) / (GONE - KEEP)));
      for (; r.burnt < reach; r.burnt += 3) scorch.burn(...placeAlong(r.points, r.burnt), 6, 0.9);
      [r.x, r.z] = placeAlong(r.points, reach); r.y = ground(r.x, r.z);
      const n = Math.min(9, Math.ceil(reach / 9));
      for (let i = 0; i < n; i++) { const [x, z] = placeAlong(r.points, ((i + 0.5) / n) * reach); glow(x, ground(x, z) + 1, z, 5.5, HOT[bad], 0.42 * heat); }
      if (heat > 0.25) {
        for (let i = often((calm ? 5 : 16) * heat, dt); i > 0; i--) { const [x, z] = placeAlong(r.points, rnd() * reach), px = x + rr(-2, 2), pz = z + rr(-2, 2); emit({ x: px, y: ground(px, pz) + 0.6, z: pz, count: 1, colour: SPARK[bad], spread: 0.3, speed: 1, up: bad ? 5 : 3, size: 0.17, life: 1.2, gravity: 4, soft: 0.3, glow: 0.3 }); }
        // Where it eats into the green
        if (r.gone < 0 && r.age < RUN_S) for (let i = 0; i < 4; i++) puffs.add(r.x + Math.sin(i * 1.9) * 2.5, r.y, r.z + Math.cos(i * 1.9) * 2.5, 2.4, (i / 4) % 1, 0.45, r.evil, SMOKE, 0.3, 0.28, 0.27, 11);
      }
      const steam = r.gone < 0 ? Math.min(1, r.wet * 2) * heat * 1.6 : clamp(1 - r.gone / COLD) * 0.6;
      if (steam > 0.03) for (let i = 0; i < 6; i++) { const [x, z] = placeAlong(r.points, ((i + 0.5) / 6) * reach); puffs.add(x, ground(x, z) + 0.3, z, 2.4, (i * 0.37) % 1, 0.5 * Math.min(1, steam), 0, STEAM, 0.93, 0.93, 0.95, 12); }
    }
  }

  fieldsDraw({ dt }) {
    const { sheets } = this.k, { position: c } = this.ctx.camera;
    let n = 0;
    for (const f of this.fields) {
      const old = this.film.get(f.id) ?? 0, s = clamp(old + (f.under ? dt * 0.07 : ashOf(this.ctx.sim).falls ? -dt * 0.7 : -dt * 0.05));
      this.film.set(f.id, s);
      if (!s && !f.under) { this.film.delete(f.id); f.gone = true; continue; }
      if (s < 0.02 || n >= FIELDS || Math.hypot(f.x - c.x, f.z - c.z) > 220) continue;
      n++;
      // On the earth, and again among the ears
      sheets.add(f.x, f.y, f.z, f.rot, f.w, f.d, 0.16, (f.id * 0.618) % 1, DUSTY, s, f.evil, 0); sheets.add(f.x, f.y, f.z, f.rot, f.w * 0.97, f.d * 0.97, 0.75, (f.id * 0.618 + 0.4) % 1, DUSTY, s * 0.8, f.evil, 0);
    }
    if (this.fields.some((f) => f.gone)) this.fields = this.fields.filter((f) => !f.gone);
  }

  walls({ dt, time }) {
    const { sheets, ground, lumps, glow, often, emit } = this.k, { sim } = this.ctx;
    for (const b of this.weak) {
      if (sim.get(b.id) !== b) continue;
      const x = b.x / 1000, z = b.z / 1000, y = ground(x, z), strong = b.type === 'strongWall', evil = this.evilAt(x, z);
      for (const s of [1, -1]) sheets.add(x, y, z, b.rot * TURN, (b.w / 1000) * 0.96, strong ? 6.9 : 4.7, s * (strong ? 1.17 : 1.02), (b.id * 0.618) % 1, CRACKED, 1, evil, 0);
      const c = Math.cos(b.rot * TURN), n = Math.sin(b.rot * TURN), bad = side(evil), seed = (b.id * 0.618) % 1, beat = 0.55 + 0.45 * Math.sin(time * 1.1 + seed * 6);
      // Stones that have fallen out lie at the foot; a slow light calls the eye
      for (let i = 0; i < 18; i++) {
        const q = (i * 0.618034 + seed) % 1, along = (q - 0.5) * 6.5 * (0.5 + 0.5 * ((i * 0.37) % 1)), out = (i % 2 ? 1 : -1) * ((strong ? 1.8 : 1.5) + ((i * 5) % 7) * 0.27), size = 0.24 + ((i * 3) % 5) * 0.11, px = x + along * c + out * n, pz = z - along * n + out * c;
        lumps.add(px, ground(px, pz) + size * 0.35, pz, size, ORB.stone, evil, q, i * 1.7);
      }
      for (const s of [1, -1]) glow(x + n * s * 2.6, y + (strong ? 3.6 : 2.6), z + c * s * 2.6, 5.5, HOT[bad], 0.35 + 0.55 * beat);
      const motes = often(5, dt);
      for (let i = 0; i < motes; i++) { const s = this.rng.rnd() < 0.5 ? -1 : 1, along = this.rng.rr(-1.6, 1.6); emit({ x: x + along * c + n * s * 1.5, y: y + this.rng.rr(1, 6), z: z - along * n + c * s * 1.5, count: 1, colour: i % 2 ? DUST : SPARK[bad], spread: 0.2, speed: 0.3, up: 0.2, size: 0.17, life: 1.6, gravity: i % 2 ? 6 : -0.6, soft: 0.3, glow: i % 2 ? 0 : 0.5 }); }
    }
  }

  /** Things of the story that are more than things: the pot smells over the camp, light lies on the table */
  story({ dt }) {
    const { puffs, veils, glow, often, emit, ground, decals } = this.k, s = this.spot;
    if (s) {
      const y = ground(s.x, s.z), k = Math.min(1, (s.t += dt) / 1.5), evil = this.evilAt(s.x, s.z);
      decals.put(MARK.heal, s.x, s.z, 3.4, s.t, evil, 0.8 * k, 0.2); veils.add(s.x, y - 0.2, s.z, 2.9, SONG, evil, 0.32 * k, 5, 0.6); glow(s.x, y + 0.6, s.z, 4, side(evil) ? '#c4d4ff' : '#ffe2a8', 0.4 * k);
    }
    for (const o of this.things) {
      if (this.ctx.sim.get(o.id) !== o) continue;
      const x = o.x / 1000, z = o.z / 1000, y = ground(x, z);
      if (o.relic === 'pot') for (let i = 0; i < 9; i++) puffs.add(x, y + 0.8, z, 1.8, (i / 9 + 0.21) % 1, 0.62, 0, STEAM, GREEN.r, GREEN.g, GREEN.b, 24);
      else {
        const evil = this.evilAt(x, z), bad = side(evil);
        veils.add(x, y - 0.2, z, 3, SONG, evil, 0.4, 11, 0.3); glow(x, y + 1.4, z, 3.2, bad ? '#a8c4ff' : '#ffd9a0', 0.5);
        const n = often(3, dt); if (n) emit({ x, y: y + 2.5, z, count: n, colour: bad ? '#cfe4ff' : '#ffe9c4', spread: 2, speed: 0.15, up: 0.15, size: 0.1, life: 4, gravity: 0, soft: 0.8, glow: 0.8 });
      }
    }
  }

  tremor({ dt }) {
    const q = this.quake, { camera } = this.ctx, { shake, often, emit, ground, air } = this.k, { rr } = this.rng;
    if (!q) return;
    if ((q.t += dt) > q.s) { this.quake = null; return; }
    const k = Math.sin(Math.min(1, q.t / q.s) * Math.PI), at = air.uniforms.uMiddle.value;
    shake(camera.position.x, camera.position.z, k * (0.22 + 0.16 * q.power));
    for (let i = often(10 * q.power * k, dt); i > 0; i--) { const x = at.x + rr(-32, 32), z = at.z + rr(-32, 32); emit({ x, y: ground(x, z) + 0.2, z, count: 2, colour: DUST, spread: 0.6, speed: 0.6, up: 1.4, size: 1, grow: 2.2, life: 1.5, gravity: 0.2, drag: 1, soft: 1, alpha: 0.35 }); }
    for (let i = often(12 * q.power * k, dt); i > 0; i--) emit({ x: q.x + rr(-6, 6), y: ground(q.x, q.z) + 1, z: q.z + rr(-6, 6), count: 1, colour: ['#4a433d', '#6b625a'], spread: 1, speed: 4, up: 9, size: 0.5, grow: 0.7, life: 3, gravity: 9.8, bounce: 0.3 });
  }

  event(e) {
    const { emit, ground, shake } = this.k, { sim } = this.ctx;
    if (e.type === 'ending') { const p = [...sim.all('relic')].find((r) => r.relic === 'table') ?? sim.def.view ?? { x: 256000, z: 256000 }; this.scenes.ending(e.ending, p.x / 1000, p.z / 1000); return; }
    if (e.type === 'ashLong' || e.type === 'ashEnd') return;
    if (e.type === 'ashFall') { const v = sim.def.volcano; this.burst(v.x / 1000, v.z / 1000, 1); return; }
    if (!Number.isFinite(e.x)) return;
    const x = e.x / 1000, z = e.z / 1000, y = ground(x, z), evil = this.evilAt(x, z), bad = side(evil);
    switch (e.type) {
      case 'washed': {
        const b = sim.get(e.id), w = (b?.w ?? 12000) / 2000, d = (b?.d ?? 12000) / 2000;
        emit({ x, y: y + 0.7, z, count: 34, colour: DROPS, spread: Math.max(w, d) * 0.8, speed: 1, up: 2.6, size: 0.16, life: 1, gravity: 9.8 });
        emit({ x, y: y + 0.4, z, count: 16, colour: GREY, spread: Math.max(w, d) * 0.8, speed: 2.4, up: 0.6, size: 0.8, grow: 2, life: 1.5, gravity: 0.6, drag: 1, soft: 1, alpha: 0.35 });
        break;
      }
      case 'vent':
        if (e.shut) { emit({ x, y: y + 0.3, z, count: 22, colour: DUST, spread: 1.5, speed: 2.5, up: 1.5, size: 1, grow: 2.2, life: 1.4, drag: 1.4, soft: 1, alpha: 0.45 }); shake(x, z, 0.25); } else emit({ x, y: y + 0.3, z, count: 40, colour: WHITE, spread: 0.6, speed: 1.6, up: 13, size: 1, grow: 3, life: 2, gravity: 2, drag: 1.2, soft: 1, alpha: 0.5 });
        break;
      case 'quake': this.quake = { x, z, power: e.power, s: e.ticks * STEP_S, t: 0 }; if (e.power > 1) this.burst(x, z, 0.4 * e.power); break;
      case 'lava': emit({ x, y: y + 0.6, z, count: 60, colour: SPARK[MOUNTAIN], spread: 2, speed: 5, up: 9, size: 0.34, life: 1.8, gravity: 9.8, soft: 0.4, glow: 0.3 }); this.k.flash(x, y + 3, z, 0.7, MOUNTAIN); shake(x, z, 0.6); break;
      case 'lavaCooled': emit({ x, y: y + 0.6, z, count: 46, colour: WHITE, spread: 5, speed: 2, up: 8, size: 1.8, grow: 2.8, life: 2.6, gravity: -0.3, drag: 1, soft: 1, alpha: 0.5 }); break;
      case 'scenery':
        if (e.what === 'waterHint') { this.hints = 14; break; }
        if (e.what === 'ending') this.scenes.ending(e.side, x, z); else if (Object.hasOwn(SCENES, e.what)) this.scenes.show(e.what, x, z, e.side === 'b' ? 1 : 0);
        break;
      case 'warning': if (!e.wonder) this.scenes.show('warning', x, z, 0); break;
      default: if (TOLD.has(e.type)) this.scenes.show(e.type, x, z, evil, e.type === 'defected' ? (e.god === (this.ctx?.god ?? 0) ? OWN : TINTS[sim.gods[e.god]?.people] ?? OWN) : undefined);
    }
  }
  /** The mountain coughs */
  burst(x, z, power) {
    const { emit, ground } = this.k, y = ground(x, z);
    emit({ x, y: y + 1, z, count: Math.round(46 * power), colour: ['#6b625a', '#4a4541', '#857c73'], spread: 4, speed: 4, up: 17, size: 3.4, grow: 2.8, life: 4.5, gravity: 1.5, drag: 0.9, soft: 1, alpha: 0.55 });
    emit({ x, y: y + 1, z, count: Math.round(30 * power), colour: SPARK[MOUNTAIN], spread: 2, speed: 5, up: 15, size: 0.4, life: 2.4, gravity: 9.8, soft: 0.4, glow: 0.3 });
  }
  /** Water helps against lava: blue rings and drops at its head for a while. */
  hint({ dt, time }) {
    if (this.hints <= 0) return;
    this.hints -= dt;
    const { decals, emit, often } = this.k;
    for (const r of this.flows.values()) {
      if (r.gone >= 0) continue;
      const k = Math.min(1, this.hints);
      decals.put(MARK.song, r.x, r.z, 9, time, 0, 0.9 * k, 0, HINT);
      const n = often(26 * k, dt); if (n) emit({ x: r.x, y: r.y + 7, z: r.z, count: n, colour: DROPS, spread: 5, speed: 0.3, up: -3, size: 0.17, life: 1.1, gravity: 9.8 });
    }
  }
  /** Where the light belongs, or null */
  lamp() { for (const r of this.flows.values()) if (r.gone < 0 && r.age > 1) return r; return null; }
  clear() { this.flows.clear(); this.film.clear(); this.fields = []; this.weak = []; this.things = []; this.hints = 0; this.quake = null; this.first = true; this.lies = 0; this.towns = []; this.washed = []; this.coated = 0; this.k.haze.clear(); this.scenes.clear(); }
}
