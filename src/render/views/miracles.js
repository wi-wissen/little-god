// Miracles, great miracles, fires, traces of war, ash and steam. What lasts is read from the entities 'miracle', 'wonder' and 'fire' (so it is right after loading), events only
// add what is over at once: bolts, ripples, splashes, sparks. Good and evil differ in form, see effects/.

import * as T from 'three';
import { AlignMap } from '../alignMap.js';
import { clamp, seeded, ss } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';
import { handScale } from './hand.js';
import { STEP_S, commonUniforms, evilOf, evilness, selfOf } from '../effects/shared.js';
import { createFlames } from '../effects/flames.js';
import { CLOUD, GLOW, SMOKE, createPuffs } from '../effects/puffs.js';
import { Streaks, bolt, gust } from '../effects/streaks.js';
import { flashesOn } from '../flashes.js';
import { Showers, createRainbow } from '../effects/rain.js';
import { HITS, createDomes } from '../effects/domes.js';
import { ORB, createOrbs } from '../effects/orbs.js';
import { Decals, MARK } from '../effects/decals.js';
import { createScorch } from '../effects/scorch.js';
import { Burning, topOf } from '../effects/burning.js';
import { drawnKind } from '../nature/looks.js';
import { Scars } from '../effects/scars.js';
import { createVeils } from '../effects/veils.js';
import { Wonders } from '../effects/wonders.js';
import { Army } from '../effects/army.js';
import { Atmosphere } from '../effects/atmosphere.js';
import { Haze } from '../effects/haze.js';
import { Campaign } from '../effects/campaign.js';
import { LavaFlows } from '../effects/lavaflow.js';
import { createSheets } from '../effects/sheets.js';
import { Shake } from '../effects/shake.js';

const LEVEL = {
  low: { flames: 420, puffs: 160, streaks: 320, drops: 220, patch: 8, sparks: 10, ash: 700, lights: 0 },
  medium: { flames: 900, puffs: 320, streaks: 560, drops: 520, patch: 14, sparks: 26, ash: 1500, lights: 0 },
  high: { flames: 1500, puffs: 520, streaks: 800, drops: 900, patch: 20, sparks: 45, ash: 2600, lights: 2 },
};
/** Seconds a miracle is still seen after its entity is gone */
const LINGER = { water: 3, heal: 1.8, shield: 0.8, fire: 0.6, lightning: 0.9, meteor: 2.2 };
/** Colours per kind: [good, evil] */
const TONE = {
  water: ['#a9dcf2', '#d4e8f7'], heal: ['#ffd97a', '#a8dcff'], shield: ['#ffe2a6', '#8fb4ff'], fire: ['#ff8a2e', '#4f9bff'], lightning: ['#ffd78a', '#8f8bff'], meteor: ['#ff7a2a', '#58b0ff'],
};
const GLINT = {
  water: [['#dff3ff', '#a8d4e8'], ['#eef7ff', '#b7d2ea']], heal: [['#ffe08a', '#b9ec7a', '#fff3cf'], ['#cfeaff', '#8fd0ff']], shield: [['#ffe9b8', '#fff7e0'], ['#a9c4ff', '#e2ecff']],
  fire: [['#ff7a1c', '#ffa838', '#ec4010'], ['#6fb8ff', '#d6f0ff', '#3f7dff']], lightning: [['#ffe6a8', '#fff7e0'], ['#b8b4ff', '#e4ecff']], meteor: [['#ff7a1c', '#ffa838', '#ec4010'], ['#7cc4ff', '#dff2ff', '#4f9bff']],
};
const CLOUDS = [new T.Color('#f6f1e6'), new T.Color('#4a5160')], DARK = [new T.Color('#84796d'), new T.Color('#474b58')];
const EARTH = [['#6b4f36', '#8a6f50', '#5d7434'], ['#2c2a2e', '#3f3a40', '#8296a8']], DUST = [['#cdb88f', '#b9a27c'], ['#7f8794', '#5c606c']];
const CRATER_S = 30, SHOWN = Object.keys(ORB), tone = new T.Color();
const side = (evil) => (evil > 0.5 ? 1 : 0);

export function createMiracles(ctx) {
  const { scene } = ctx, tier = LEVEL[ctx.quality?.tier] ?? LEVEL.medium, calm = reducedMotion(), { rnd, rr } = seeded(577);
  const common = commonUniforms(), flames = createFlames(scene, common, tier.flames), puffs = createPuffs(scene, common, tier.puffs), streaks = new Streaks(scene, common, tier.streaks);
  const showers = new Showers(scene, common, calm ? Math.round(tier.drops / 3) : tier.drops), bows = createRainbow(scene, common), domes = createDomes(scene, common), orbs = createOrbs(scene, common);
  const decals = new Decals(ctx, common), scorch = createScorch(ctx), burning = new Burning(ctx, { flames, puffs, scorch }, tier.flames);
  // The number of lights never changes: three would compile all materials anew
  const lights = Array.from({ length: tier.lights }, () => { const l = new T.PointLight('#ffffff', 0, 45, 2); l.name = 'miracle'; scene.add(l); return l; });
  const flashing = { x: 0, y: 0, z: 0, goal: 0, now: 0, evil: 0 }, glowing = { now: 0 };
  /** Miracles by id; craters that stay for a while */
  const recs = new Map(), craters = [];
  let tick = -1, sim = null, inHand = 0, handKey = '', carried = 0;

  const ground = (x, z) => Math.max(0, ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000);
  const emit = (o) => ctx.world.particles?.emit(o);
  /** Whole number whose mean is `rate` per second */
  const often = (rate, dt) => Math.floor(rate * dt + rnd());
  const glow = (x, y, z, size, colour, strength) => { tone.set(colour); puffs.add(x, y, z, size, 0, strength, 0, GLOW, tone.r, tone.g, tone.b, 0); };
  function flash(x, y, z, power, evil) {
    if (!flashesOn()) return;
    Object.assign(flashing, { x, y, z, evil, goal: Math.max(flashing.goal, power) });
  }

  const lumps = createOrbs(scene, common, 96, 2), veils = createVeils(scene, common), scars = new Scars(ctx, common), quiver = new Shake(ctx.camera, calm), shake = (x, z, power) => quiver.add(x, z, power);
  const strikeAt = (a, b, evil, seed) => bolt(streaks, a, b, evil, { calm, seed });
  const kit = { puffs, streaks, decals, lumps, veils, scars, scorch, emit, glow, often, flash, shake, ground, bolt: strikeAt, calm };
  const wonders = new Wonders(ctx, kit), army = new Army(ctx, kit), air = new Atmosphere(ctx, common, kit, calm ? Math.round(tier.ash / 3) : tier.ash);
  const lava = new LavaFlows(ctx, common), sheets = createSheets(scene, common), haze = new Haze(ctx, common), tale = new Campaign(ctx, { ...kit, lava, sheets, air, haze });
  /** Ash and steam for the campaign, see effects/atmosphere.js */
  ctx.world.atmosphere = { set: (o) => air.set(o), get ash() { return air.goal; } };
  /** Closing picture once more, 'g' | 'b' | 'n'; place in mm */
  ctx.world.showEnding = (way, { x, z } = ctx.sim.def.view ?? { x: 256000, z: 256000 }) => tale.scenes.ending(way, x / 1000, z / 1000);

  // ---------- at the moment it begins to work ----------
  const LAND = {
    water(r) { splash(r, 26, 5); },
    heal(r) {
      const bad = side(r.evil), n = calm ? 5 : 12;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * 6.283, d = r.r * (bad ? 0.55 : 0.8), x = r.x + Math.sin(t) * d, z = r.z + Math.cos(t) * d, y = ground(x, z);
        // Shafts of light rise; for an evil god icicles point down from above
        if (bad) streaks.line([x, y + 6.5, z], [x * 0.9 + r.x * 0.1, y + 0.3, z * 0.9 + r.z * 0.1], { w: 0.4, w2: 0.02, colour: '#8fcbff', alpha: 0.5, life: 1.5, wait: i * 0.03 });
        else streaks.line([x, y, z], [x, y + 5, z], { w: 0.5, w2: 0.25, colour: '#ffdf8f', alpha: 0.3, life: 1.6, wait: i * 0.04 });
      }
    },
    shield(r) {
      if (r.mode === 'throw') { gust(streaks, r.x, r.y, r.z, r.r, r.evil, { calm, seed: r.id }); puff(r, 14, r.r * 0.3); } else emit({ x: r.x, y: r.y + 0.3, z: r.z, count: 18, colour: GLINT.shield[side(r.evil)], spread: r.r * 0.8, speed: 0.6, up: 4, size: 0.16, life: 1.4, gravity: -0.4, soft: 0.5, glow: 1 });
    },
    fire() {},
    lightning(r) { flash(r.x, r.y + 5, r.z, 1, r.evil); },
    meteor(r) {
      const bad = side(r.evil);
      flash(r.x, r.y + 4, r.z, 1.5, r.evil); shake(r.x, r.z, 0.7);
      scorch.burn(r.x, r.z, r.r * 0.75, 1);
      puff(r, 46, r.r * 0.28);
      emit({ x: r.x, y: r.y + 0.4, z: r.z, count: 60, colour: EARTH[bad], spread: 2, speed: 9, up: bad ? 13 : 10, size: 0.24, grow: 0.4, life: 2.2, gravity: 9.8, bounce: 0.3 });
      emit({ x: r.x, y: r.y + 0.4, z: r.z, count: 40, colour: GLINT.meteor[bad], spread: 1.5, speed: 7, up: 9, size: 0.24, life: 1.8, gravity: 7, soft: 0.4, glow: 1 });
      // Evil rock throws up a wreath of spikes
      if (bad && !calm) for (let i = 0; i < 11; i++) { const t = (i / 11) * 6.283 + rr(-0.15, 0.15), l = rr(4, 8); streaks.line([r.x + Math.sin(t) * 1.5, r.y, r.z + Math.cos(t) * 1.5], [r.x + Math.sin(t) * (1.5 + l * 0.6), r.y + l, r.z + Math.cos(t) * (1.5 + l * 0.6)], { w: 0.5, w2: 0.02, colour: '#7cbcff', alpha: 0.75, life: 0.9, core: 0.5 }); }
    },
  };
  function splash(r, count, up) {
    emit({ x: r.x, y: r.y + 0.1, z: r.z, count, colour: GLINT.water[side(r.evil)], spread: r.r * 0.4, speed: 3, up, size: 0.2, life: 1.3, gravity: 9.8, bounce: r.evil > 0.5 ? 0.45 : 0, alpha: 0.85 });
  }
  function puff(r, count, spread) { emit({ x: r.x, y: r.y + 0.2, z: r.z, count, colour: DUST[side(r.evil)], spread, speed: 3.5 + spread, up: 2.2, size: 1.1 + spread * 0.3, grow: 2.8, life: 1.8, gravity: -0.1, drag: 1.9, soft: 1, alpha: 0.45 }); }

  // ---------- once per step ----------
  function sync() {
    for (const r of recs.values()) r.seen = false;
    for (const e of ctx.sim.all('miracle')) {
      if (!SHOWN.includes(e.type)) continue;
      let r = recs.get(e.id);
      const age = Math.max(0, (ctx.sim.tick - e.from) * STEP_S);
      if (!r) {
        r = { id: e.id, type: e.type, mode: e.mode, god: e.god, evil: evilOf(ctx.sim, e.god), seed: (e.id * 0.618034) % 1, air: !!e.air, x: e.x / 1000, z: e.z / 1000, y: 0, r: e.r / 1000, age, gone: -1, left: 1, hits: Array.from({ length: HITS }, () => [0, 1, 0, 0]), hit: 0, washed: 0 };
        recs.set(e.id, r);
        if (e.mode === 'patch') { r.places = patchPlaces(r); scorch.burn(r.x, r.z, r.r * 1.05); }
        // After loading only what lasts is shown, not the moment of its beginning
        if (!r.air) landed(r, e, age < 0.3);
      }
      r.seen = true;
      if (r.air && !e.air) { r.air = false; r.age = 0; landed(r, e, true); }
      if (Math.abs(age - r.age) > 0.25) r.age = age;
      r.r = e.r / 1000; r.end = e.until ? (e.until - ctx.sim.tick) * STEP_S : Infinity;
      if (e.hp !== undefined) { r.full = Math.max(r.full ?? 1, e.hp); r.left = clamp(e.hp / r.full); }
    }
    for (const r of recs.values()) if (!r.seen && r.gone < 0) { r.gone = 0; if (r.air) recs.delete(r.id); }
    burning.sync();
    wonders.sync();
    tale.sync();
  }
  function landed(r, e, now) {
    r.x = e.x / 1000; r.z = e.z / 1000; r.y = ground(r.x, r.z); r.r = e.r / 1000;
    if (r.type === 'meteor') { craters.push({ x: r.x, z: r.z, r: r.r * 0.62, t: r.age, evil: r.evil, seed: r.seed }); if (craters.length > 3) craters.shift(); }
    if (now) LAND[r.type](r);
  }
  /** Flames on burning ground: high ones in the middle */
  const patchPlaces = (r) => { const q = seeded(1 + r.id * 131); return Array.from({ length: tier.patch }, (_, i) => { const d = Math.sqrt((i + 0.5) / tier.patch), t = i * 2.4 + q.rr(-0.4, 0.4); return [Math.sin(t) * d * 0.88, Math.cos(t) * d * 0.88, q.rr(1.5, 2.3) * (1.35 - d * 0.6), q.rr(0.6, 0.9), q.rnd()]; }); };

  // ---------- every frame ----------
  const WORK = {
    water(r, k, dt) {
      const wet = r.gone < 0 ? Math.min(1, r.age * 2.2) : clamp(1 - r.gone / 0.9), cast = r.mode === 'pour', top = r.y + (cast ? 9 : 14), bad = side(r.evil), c = CLOUDS[bad], n = cast ? 6 : 10;
      if (wet > 0) {
        showers.shower(r.x, r.y, r.z, r.r, top, r.evil, wet * (cast ? 1 : 0.85));
        decals.put(MARK.wet, r.x, r.z, r.r * 1.08, r.age, r.evil, wet, r.seed);
        for (let i = 0; i < n; i++) { const t = i * 2.4 + r.seed * 6, d = Math.sqrt((i + 0.3) / n) * r.r * 0.75; puffs.add(r.x + Math.sin(t) * d, top + 0.4 + Math.sin(i * 1.9) * (bad ? 0.3 : 0.9), r.z + Math.cos(t) * d, r.r * 0.42 + 1.4, (r.seed + i * 0.37) % 1, wet * (bad ? 0.85 : 0.7), r.evil, CLOUD, c.r, c.g, c.b, 0); }
        for (let i = often(calm ? 3 : 12, dt); i > 0; i--) { const t = rnd() * 6.283, d = Math.sqrt(rnd()) * r.r, x = r.x + Math.sin(t) * d, z = r.z + Math.cos(t) * d; emit({ x, y: ground(x, z) + 0.05, z, count: 2, colour: GLINT.water[bad], spread: 0.1, speed: 1, up: bad ? 2.6 : 1.7, size: 0.1, life: 0.6, gravity: 9.8, bounce: bad ? 0.5 : 0, alpha: 0.8 }); }
        if ((r.washed += dt) > 0.5) { r.washed = 0; scorch.wash(r.x, r.z, r.r, 26); }
      }
      // The rainbow comes when the shower has settled and outlives it
      if (r.evil < 0.5) bows.add(r.x, r.y - 1, r.z, r.r * 1.25 + 5, ss(0.8, 2.4, r.age) * k * (1 - r.evil * 2));
    },
    heal(r, k, dt) {
      const bad = side(r.evil);
      decals.put(MARK.heal, r.x, r.z, r.r * 1.12, r.age, r.evil, k, r.seed);
      const n = often((calm ? 8 : 34) * k, dt);
      if (n) emit(bad ? { x: r.x, y: r.y + 4.5, z: r.z, count: n, colour: GLINT.heal[1], spread: r.r * 0.9, speed: 0.3, up: 0, size: 0.17, life: 2.2, gravity: 1.1, drag: 0.6, soft: 0.1, glow: 1 }
        : { x: r.x, y: r.y + 0.2, z: r.z, count: n, colour: GLINT.heal[0], spread: r.r * 0.85, speed: 0.5, up: 1.4, size: 0.2, life: 2.4, gravity: -0.7, drag: 0.4, soft: 0.8, glow: 1 });
      glow(r.x, r.y + 1.5, r.z, r.r * 0.8, TONE.heal[bad], 0.3 * k);
    },
    shield(r, k) {
      if (r.mode === 'throw') { decals.put(MARK.shock, r.x, r.z, r.r * 1.1, r.age, r.evil, 0.7, r.seed); return; }
      const open = ss(0, 0.8, r.age) * k, [a, b, c] = r.hits;
      domes.add(r.x, r.y, r.z, r.r, r.evil, r.left, open, r.seed, ...a, ...b, ...c);
    },
    fire(r, k, dt) {
      if (r.mode === 'patch') {
        const heat = Math.min(1, r.age * 2.5 + 0.2) * k * clamp((r.end ?? 9) / 1.6 + 0.25), c = DARK[side(r.evil)];
        for (const p of r.places) { const x = r.x + p[0] * r.r, z = r.z + p[1] * r.r; flames.add(x, ground(x, z), z, p[2], p[3], p[4], heat, r.evil); }
        for (let i = 0; i < 3; i++) puffs.add(r.x, r.y + 1.4, r.z, 3, (i / 3 + r.seed) % 1, heat * 0.34, r.evil, SMOKE, c.r, c.g, c.b, 12);
        const n = often(tier.sparks * 0.25 * heat, dt);
        if (n) emit({ x: r.x, y: r.y + 0.8, z: r.z, count: n, colour: GLINT.fire[side(r.evil)], spread: r.r * 0.7, speed: 0.8, up: 4, size: 0.14, life: 1.6, gravity: -0.5, drag: 0.4, soft: 0.5, glow: 1 });
        return;
      }
      // Poured out: a stream of fire from the hand
      const h = r.god === selfOf(ctx) && ctx.hand.visible ? ctx.hand.at ?? ctx.hand : { x: r.x, y: r.y + 7, z: r.z }, n = often((calm ? 14 : 60) * k, dt);
      if (n) emit({ x: h.x, y: h.y - 0.4, z: h.z, count: n, colour: GLINT.fire[side(r.evil)], spread: 0.5, speed: r.evil > 0.5 ? 0.5 : 1.6, up: 0, vy: -4, size: 0.42, grow: 0.3, life: 1.4, gravity: 9, soft: 0.7, glow: 0.9 });
      glow(r.x, r.y + 1, r.z, 3.5, TONE.fire[side(r.evil)], 0.5 * k);
    },
    lightning(r, k) {
      const bad = side(r.evil);
      decals.put(MARK.glow, r.x, r.z, 4.5, r.age, r.evil, 0.8 * k, r.seed);
      glow(r.x, r.y + (r.high ?? 1), r.z, 2.2, TONE.lightning[bad], 0.7 * k);
    },
    meteor(r, k, dt) {
      const bad = side(r.evil), c = DARK[bad], cool = Math.exp(-r.age * 0.5);
      decals.put(MARK.shock, r.x, r.z, r.r * 1.5, r.age, r.evil, 1, r.seed);
      orbs.add(r.x, r.y + 0.35 - (1 - k) * 2.6, r.z, 1.9, ORB.meteor, r.evil, r.seed, r.seed * 6);
      glow(r.x, r.y + 1.5, r.z, 6, TONE.meteor[bad], 0.8 * k * cool);
      for (let i = 0; i < 7; i++) puffs.add(r.x, r.y + 0.6, r.z, 4.4, (i / 7 + r.seed) % 1, 0.4 * k, r.evil, SMOKE, c.r, c.g, c.b, 24);
      const n = often(14 * k, dt);
      if (n) emit({ x: r.x, y: r.y + 1, z: r.z, count: n, colour: GLINT.meteor[bad], spread: 2, speed: 1, up: 4, size: 0.16, life: 1.6, gravity: -0.4, soft: 0.5, glow: 1 });
    },
  };

  function fly(r, frame) {
    const p = frame.pos(r.id);
    if (!p) return;
    const bad = side(r.evil), rock = r.type === 'meteor', size = (rock ? 2 : 0.85) * Math.min(1, 0.5 + r.age * 3), colour = TONE[r.type][bad];
    orbs.add(p.x, p.y, p.z, size, ORB[r.type], r.evil, r.seed, frame.time * (calm ? 0.6 : 3.2));
    glow(p.x, p.y, p.z, size * 3.4, colour, rock || r.type === 'fire' || r.type === 'lightning' ? 0.75 : 0.45);
    if (r.px === undefined) { r.px = p.x; r.py = p.y; r.pz = p.z; }
    const way = Math.hypot(p.x - r.px, p.y - r.py, p.z - r.pz);
    if (way > 0.35) {
      // Good: one broad soft tail; evil: three thin ones like claws
      const from = [r.px, r.py, r.pz], to = [p.x, p.y, p.z], life = rock ? 0.9 : 0.55;
      if (!bad) streaks.line(from, to, { w: size * 0.75, w2: size * 0.8, colour, alpha: 0.55, life });
      else for (let i = 0; i < 3; i++) { const t = frame.time * 2 + i * 2.09, o = [Math.sin(t) * size * 0.6, Math.cos(t) * size * 0.6, Math.sin(t + 1.5) * size * 0.6]; streaks.line(from.map((v, j) => v + o[j]), to.map((v, j) => v + o[j]), { w: size * 0.16, colour, alpha: 0.85, life: life * 1.2, core: 0.5 }); }
      emit({ x: p.x, y: p.y, z: p.z, count: rock ? 5 : 2, colour: GLINT[r.type][bad], spread: size * 0.6, speed: 0.8, up: 0.4, size: rock ? 0.4 : 0.2, life: rock ? 1.3 : 0.9, gravity: r.type === 'water' ? 6 : 0.8, drag: 1, soft: 0.5, glow: r.type === 'water' ? 0.2 : 1 });
      if (rock) emit({ x: p.x, y: p.y, z: p.z, count: 1, colour: DUST[bad], spread: 0.8, speed: 0.6, up: 0.3, size: 1.6, grow: 2.4, life: 1.8, gravity: -0.2, soft: 1, alpha: 0.4 });
      r.px = p.x; r.py = p.y; r.pz = p.z;
    }
    r.x = p.x; r.y = p.y; r.z = p.z;
  }

  /** What was prepared floats under the palm. @returns {any} */
  function hold(frame) {
    const { hand } = ctx, own = ctx.sim.gods[selfOf(ctx)], key = hand.miracle ?? own?.hand.miracle ?? '';
    if (key && key !== handKey) { handKey = key; inHand = 0; }
    carried = key && hand.visible ? Math.min(1, carried + frame.dt * 4) : Math.max(0, carried - frame.dt * 8);
    if (!key && !carried) handKey = '';
    if (!carried || !(handKey in ORB)) return null;
    inHand += frame.dt;
    const at = hand.at ?? hand, evil = evilness(AlignMap.of(own)), size = handScale(ctx.camera.position.distanceTo(at)) * (hand.fit ?? 1), born = ss(0, 1, carried) * (1 + 0.25 * Math.sin(Math.min(1, inHand * 2) * Math.PI));
    const y = at.y - size * (0.35 - (calm ? 0 : 0.05 * Math.sin(frame.time * 2.1))), r = 0.62 * size * born, bad = side(evil);
    orbs.add(at.x, y, at.z, r, ORB[handKey], evil, 0.37, frame.time * (calm ? 0.2 : 0.7));
    glow(at.x, y, at.z, r * 3, TONE[handKey][bad], 0.4 * born);
    const n = often(calm ? 2 : 9, frame.dt);
    if (n && hand.visible) emit({ x: at.x, y, z: at.z, count: n, colour: GLINT[handKey][bad], spread: r, speed: 0.4 * size, up: handKey === 'water' ? 0.2 : 0.8 * size, size: 0.07 * size, life: 0.9, gravity: handKey === 'water' ? 7 : -0.3, soft: 0.5, glow: handKey === 'water' ? 0.2 : 1 });
    return { x: at.x, y, z: at.z, evil, hot: handKey === 'fire' || handKey === 'meteor' ? 0.7 : 0.35 };
  }

  function light(dt, held, fire) {
    if (!lights.length) return;
    // Rises within a moment and fades slowly, so that a chain of strikes is one long glow
    flashing.now += (flashing.goal - flashing.now) * (1 - Math.exp(-dt * 12)); flashing.goal *= Math.exp(-dt * 1.7);
    const [a, b] = lights;
    a.position.set(flashing.x, flashing.y, flashing.z); a.color.set(flashing.evil > 0.5 ? '#8fa0ff' : '#ffc36a'); a.intensity = flashing.now < 0.01 ? 0 : flashing.now * 520;
    let to = null, power = 0;
    for (const r of recs.values()) if (r.gone < 0 && (r.air || r.places || r.type === 'heal')) { to = r; power = r.places ? 1 : 0.6; }
    for (const r of wonders.recs.values()) if (r.age > 0 && r.gone < 0 && (r.type === 'volcano' || r.type === 'siren')) { to = r; power = r.type === 'volcano' ? 2.4 * (1 - r.cool) : 1.6; }
    const flow = tale.lamp(); if (!to && flow) { to = flow; power = 1.6 * (1 - flow.cold); }
    if (!to && fire && fire.heat > 0.1) { to = fire; power = fire.heat * Math.min(1, fire.size * 0.5); }
    if (!to && held) { to = held; power = held.hot; }
    glowing.now += (power - glowing.now) * (1 - Math.exp(-dt * 5));
    if (to) { b.position.set(to.x, to.y + 2, to.z); b.color.set(to.evil > 0.5 ? '#5f9fff' : '#ff9a48'); }
    b.intensity = glowing.now < 0.01 ? 0 : glowing.now * 110;
  }

  // ---------- events ----------
  const EVENTS = {
    miracle(e) { const r = { x: e.x / 1000, y: e.y / 1000, z: e.z / 1000, evil: evilOf(ctx.sim, e.god) }; if (GLINT[e.miracle]) emit({ x: r.x, y: r.y, z: r.z, count: 14, colour: GLINT[e.miracle][side(r.evil)], spread: 0.6, speed: 3, up: 2, size: 0.2, life: 0.8, gravity: 1, drag: 1.5, soft: 0.5, glow: e.miracle === 'water' ? 0.2 : 1 }); },
    miracleHit(e) {
      const bad = side(evilOf(ctx.sim, e.god)), at = { x: e.x / 1000, y: e.y / 1000 + 0.3, z: e.z / 1000 };
      if (e.miracle === 'fire') { emit({ ...at, count: 30, colour: GLINT.fire[bad], spread: 1.2, speed: 5, up: bad ? 9 : 6, size: 0.3, life: 1.1, gravity: 6, soft: 0.5, glow: 1 }); flash(at.x, at.y + 2, at.z, 0.45, bad); }
      if (e.miracle === 'water' && ctx.sim.terrain.isWater(e.x, e.z)) emit({ ...at, count: 24, colour: GLINT.water[bad], spread: 1, speed: 3, up: 7, size: 0.24, life: 1.4, gravity: 9.8 });
    },
    strike(e) {
      const r = recs.get(e.id), evil = evilOf(ctx.sim, e.god), hit = ctx.sim.get(e.target), high = clamp(topOf(hit, drawnKind(ctx.sim, hit) || undefined) * 0.75, 0.3, 9), x = e.x / 1000, z = e.z / 1000, to = [x, ground(x, z) + high, z];
      const fx = e.fromX / 1000, fz = e.fromZ / 1000, hand = ctx.hand.at ?? ctx.hand;
      // The first one comes from the sky, or out of the hand that pours it
      let from = [fx, ground(fx, fz) + (r?.high ?? 1), fz];
      if (!e.n) from = e.god === selfOf(ctx) && r?.mode === 'pour' && ctx.hand.visible ? [hand.x, hand.y, hand.z] : [x + (evil > 0.5 ? 5 : -7), to[1] + 34, z - 6];
      else if (from[0] === x && from[2] === z) from = [x + rr(-1.5, 1.5), to[1] + 6, z + rr(-1.5, 1.5)];
      bolt(streaks, from, to, evil, { calm, seed: e.id * 31 + e.n });
      if (r) { r.high = high; r.x = x; r.z = z; r.y = to[1] - high; }
      emit({ x, y: to[1], z, count: calm ? 6 : 16, colour: GLINT.lightning[side(evil)], spread: 0.4, speed: 4, up: 4, size: 0.15, life: 0.8, gravity: 8, soft: 0.3, glow: 1, bounce: 0.3 });
      flash(x, to[1] + 2, z, e.n ? 0.8 : 1.1, evil);
    },
    shieldHit(e) {
      const r = recs.get(e.id), now = common.uTime.value;
      if (!r || now - r.hits[(r.hit + HITS - 1) % HITS][3] < 0.12) return;
      const dx = e.x / 1000 - r.x, dz = e.z / 1000 - r.z, d = Math.hypot(dx, dz) / r.r, k = d > 0.99 ? 0.99 / d : 1, x = (dx / r.r) * k, z = (dz / r.r) * k, y = Math.sqrt(Math.max(0.01, 1 - x * x - z * z));
      r.hits[r.hit] = [x, y, z, now + 0.001]; r.hit = (r.hit + 1) % HITS;
      emit({ x: r.x + x * r.r, y: r.y + y * r.r, z: r.z + z * r.r, count: 5, colour: GLINT.shield[side(r.evil)], spread: 0.4, speed: 2.5, up: 1.5, size: 0.14, life: 0.7, gravity: 3, glow: 1, soft: 0.4 });
    },
    healed(e) { const bad = side(evilOf(ctx.sim, e.god)), x = e.x / 1000, z = e.z / 1000; emit({ x, y: ground(x, z) + (bad ? 2.6 : 0.4), z, count: 6, colour: GLINT.heal[bad], spread: 0.35, speed: 0.2, up: bad ? 0 : 1.6, size: 0.15, life: 1.3, gravity: bad ? 1.5 : -0.5, soft: bad ? 0.1 : 0.7, glow: 1 }); },
    sprout(e) { const x = e.x / 1000, z = e.z / 1000; emit({ x, y: ground(x, z) + 0.2, z, count: 14, colour: ['#8db547', '#c9e08a', '#fff3cf'], spread: 0.5, speed: 1.1, up: 2.6, size: 0.17, life: 1.4, gravity: 1.8, drag: 0.8, soft: 0.3, glow: 0.4 }); },
    miracleEnd(e) {
      const r = recs.get(e.id);
      if (r?.type !== 'shield' || r.mode !== 'pour') return;
      const bad = side(r.evil);
      // The dome falls: soft flakes of light or splinters of ice
      for (let i = 0; i < 9; i++) { const t = i * 2.4, h = 0.25 + (i % 3) * 0.3, d = Math.sqrt(1 - h * h) * r.r; emit({ x: r.x + Math.sin(t) * d, y: r.y + h * r.r, z: r.z + Math.cos(t) * d, count: 5, colour: GLINT.shield[bad], spread: 2.2, speed: 1, up: 0.5, size: bad ? 0.3 : 0.22, life: 1.6, gravity: bad ? 8 : 0.8, soft: bad ? 0 : 0.8, glow: 1, bounce: bad ? 0.3 : 0 }); }
    },
    fire(e) { const x = e.x / 1000, z = e.z / 1000, bad = side(e.god >= 0 ? evilOf(ctx.sim, e.god) : evilness(ctx.align.at(x, z))); emit({ x, y: ground(x, z) + 1, z, count: 5, colour: GLINT.fire[bad], spread: 0.6, speed: 1.4, up: 3, size: 0.16, life: 1, gravity: 0, soft: 0.5, glow: 1 }); },
    fireOut(e) {
      const r = burning.recs.get(e.id), x = e.x / 1000, z = e.z / 1000, y = ground(x, z) + (r?.high ?? 1) * 0.4, s = r?.size ?? 1;
      if (e.quenched) emit({ x, y, z, count: 9, colour: ['#f4f7f8', '#dfe7ea'], spread: s, speed: 0.8, up: 2.4, size: 0.9 + s * 0.4, grow: 2.4, life: 1.7, gravity: -0.5, drag: 0.8, soft: 1, alpha: 0.5 });
      else emit({ x, y, z, count: 3, colour: ['#6d655d', '#8b8177'], spread: s * 0.6, speed: 0.3, up: 1.2, size: 0.8, grow: 2.2, life: 2, gravity: -0.3, soft: 1, alpha: 0.35 });
    },
    burnt(e) { const x = e.x / 1000, z = e.z / 1000; scorch.burn(x, z, e.kind === 'tree' ? 2.6 : 1.8); emit({ x, y: ground(x, z) + (e.kind === 'tree' ? 2.5 : 0.4), z, count: 22, colour: ['#6b625a', '#8b8177', '#a79f95'], spread: 1.2, speed: 0.9, up: 1.4, size: 0.11, grow: 0.3, life: 2.2, gravity: 0.9, drag: 0.9, soft: 0.7, alpha: 0.6 }); },
    sacrifice(e) {
      const x = e.x / 1000, z = e.z / 1000, y = ground(x, z) + 1, bad = side(evilOf(ctx.sim, e.god));
      for (let i = 0; i < 5; i++) { const t = (i / 5) * 6.283, d = 0.7; streaks.line([x + Math.sin(t) * d, y, z + Math.cos(t) * d], [x + Math.sin(t) * d * (bad ? 0.1 : 1.6), y + (bad ? 16 : 11), z + Math.cos(t) * d * (bad ? 0.1 : 1.6)], { w: 0.5, w2: bad ? 0.02 : 0.7, colour: bad ? '#7aa8ff' : '#ff9a5a', alpha: 0.6, life: 1.8, core: 0.4, wait: i * 0.05 }); }
      emit({ x, y, z, count: 26, colour: bad ? GLINT.fire[1] : GLINT.fire[0], spread: 0.9, speed: 1.2, up: 6, size: 0.2, life: 1.8, gravity: -0.6, drag: 0.6, soft: 0.5, glow: 1 });
      flash(x, y + 3, z, 0.7, bad);
    },
    prepared(e) {
      if (e.god !== selfOf(ctx) || !GLINT[e.miracle] || !ctx.hand.visible) return;
      const at = ctx.hand.at ?? ctx.hand, s = handScale(ctx.camera.position.distanceTo(at));
      inHand = 0;
      emit({ x: at.x, y: at.y - s * 0.35, z: at.z, count: 16, colour: GLINT[e.miracle][side(evilOf(ctx.sim, e.god))], spread: s * 0.8, speed: s, up: s, size: 0.1 * s, life: 0.8, gravity: 0, drag: 1.5, soft: 0.5, glow: 1 });
    },
  };

  const batches = [flames, puffs, streaks, showers, bows, domes, orbs, decals, lumps, veils, scars, air.flakes, lava, sheets, haze];
  return {
    /** For tests and the diagnosis. */
    get stats() { return { calls: batches.reduce((n, b) => n + (b.mesh.visible ? 1 : 0), 0), miracles: recs, fires: burning.recs, craters, lights, flames, puffs, streaks, showers, bows, domes, orbs, decals, lumps, veils, scars, wonders: wonders.recs, army, air, lava, sheets, haze, tale, quiver, flash: flashing }; },

    update(frame) {
      const { dt, time } = frame;
      if (ctx.sim !== sim) { sim = ctx.sim; tick = -1; }
      common.uTime.value = time;
      common.uDay.value = ctx.world.daylight ?? 1;
      if (sim.tick !== tick) { tick = sim.tick; sync(); }
      flames.begin(); puffs.begin(); showers.begin(); bows.begin(); domes.begin(); orbs.begin(); decals.begin(); lumps.begin(); veils.begin(); scars.begin(); lava.begin(); sheets.begin();
      for (const r of recs.values()) {
        r.age += dt;
        if (r.gone >= 0 && (r.gone += dt) > LINGER[r.type]) { recs.delete(r.id); continue; }
        if (r.air) { fly(r, frame); continue; }
        // Poured ones follow the hand; lightning is moved by its strikes
        if (r.gone < 0 && r.mode === 'pour' && r.type !== 'lightning') { const p = frame.pos(r.id); if (p) { r.x = p.x; r.z = p.z; r.y = ground(p.x, p.z); } }
        WORK[r.type](r, r.gone < 0 ? 1 : clamp(1 - r.gone / LINGER[r.type]), dt);
      }
      for (let i = craters.length - 1; i >= 0; i--) { const c = craters[i]; c.t += dt; if (c.t > CRATER_S) craters.splice(i, 1); else decals.put(MARK.crater, c.x, c.z, c.r, c.t, c.evil, Math.min(1, (CRATER_S - c.t) / 8), c.seed); }
      wonders.draw(frame); army.draw(frame); air.draw(frame); tale.draw(frame);
      const held = hold(frame), fire = burning.draw(frame);
      burning.spark(dt, tier.sparks);
      light(dt, held, fire);
      scorch.update(dt);
      flames.end(); puffs.end(); streaks.flush(); showers.finish(); bows.end(); domes.end(); orbs.end(); decals.end(); lumps.end(); veils.end(); scars.end(); lava.end(); sheets.end();
      quiver.update(frame);
    },

    event(e) { EVENTS[e.type]?.(e); if (Number.isFinite(e.x)) { wonders.event(e); army.event(e); } tale.event(e); },

    rebuild() { recs.clear(); craters.length = 0; burning.clear(); wonders.clear(); army.clear(); tale.clear(); air.load(); streaks.clear(); decals.clear(); flashing.goal = flashing.now = 0; tick = -1; handKey = ''; carried = 0; },

    dispose() { for (const b of batches) b.dispose(); for (const l of lights) { scene.remove(l); l.dispose(); } recs.clear(); burning.clear(); wonders.clear(); army.clear(); tale.clear(); delete ctx.world.atmosphere; delete ctx.world.showEnding; },
  };
}
