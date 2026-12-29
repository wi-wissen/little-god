// Buildings of all towns: instanced per model, rewritten only when something changes. Building sites, damage, collapse,
// scaffolding, delivered material, grain, garlands, fires, smoke; roads and paths go to the ground mask.

import * as T from 'three';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { jobOf, maxHp } from '../../sim/work/sites.js';
import { clamp, lerp, seeded, ss } from '../kit/random.js';
import { dayPhase, joyOf, nightShare } from '../dayTime.js';
import { source } from '../modelSource.js';
import { carried } from '../nature/wind.js';
import { dayTick } from '../../sim/readings.js';
import { crop } from '../placeholders/buildings.js';
import { miraclesOf } from '../../sim/systems/miracles.js';
import { has, i18n, t as words } from '../../i18n/index.js';
import { gardens } from '../town/sunDome.js';
import { createPlaques } from '../town/plaques.js';
import { createOrbs } from '../town/orbs.js';
import { createFlames } from '../town/flames.js';
import { BAND, FIELD_FAR, farTile, neighbours } from '../town/farField.js';
import { cornersOf } from '../town/corners.js';
import { createGroundPainter } from '../town/ground.js';
import { coming, depthOf, going, look, uniforms, withState } from '../town/material.js';
import { factsOf } from '../town/thinning.js';
import { TownPool } from '../town/pool.js';
import { EVENING } from '../near/lanterns.js';
import { createWindows } from '../town/windows.js';
import { BatchPool, batchable, batchesOf } from '../town/batch.js';
import { selfOf } from '../effects/shared.js';

const TURN = Math.PI / 2048, EXTRA = { aState: 2 }, SMOKE_FAR = 150;
/** Small differences between equal houses (variant 0 … 7) */
const TONES = ['#ffffff', '#fff3dc', '#ffe9d2', '#f4f1ff', '#fffbe6', '#ffe6dc', '#eef6f2', '#f6ead8'].map((c) => new T.Color(c));
const UNRIPE = new T.Color('#86bf3c'), RIPE = new T.Color('#ffce4a'), STUBBLE = new T.Color('#d8b46a'), WHITE = new T.Color('#ffffff');
const DUST = ['#cdb88f', '#b9a27c', '#e2d5bd'], DAMP = ['#7d7565', '#5e574b'], SMOKE = ['#d9d4cf', '#c4c0be'], PEAT = ['#77746c', '#524f49'];
const m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0);

/** The shape is good down to neutral and turns evil below (docs/STIL.md). */
export const formOf = (align) => ss(0.06, 0.5, align);

const halves = new WeakMap();
/** A model without its turning parts, and these: [{ model, axis, pivot, speed }]. */
export function splitOf(model) {
  let h = halves.get(model);
  if (!h) {
    const spins = (model.spin ?? []).filter((s) => model.parts[s.part]).map(({ part, axis, pivot = [0, 0, 0], speed }) => ({ part, model: { delivered: model.delivered, parts: [model.parts[part]] }, speed, pivot: new T.Vector3(...pivot), axis: Array.isArray(axis) ? new T.Vector3(...axis).normalize() : new T.Vector3(+(axis === 'x'), +(axis === 'y'), +(axis === 'z')) }));
    halves.set(model, (h = { still: spins.length ? { delivered: model.delivered, parts: model.parts.filter((_, i) => !spins.some((s) => s.part === i)) } : model, spins }));
  }
  return h;
}
/** Delivered scaffolds: side of the building and height in m */
const SITE = [{ size: 6, h: 5 }, { size: 10, h: 8 }, { size: 16, h: 12 }, { size: 26, h: 18 }];
const FLOORS = 12; // storeys that the delivered tower knows
/** What a field shows (bits); near its change both kinds of tiles stand there and the shader swaps them. */
const NEAR = 1, FAR = 2, SCARECROW = 4;
/** Metres from which houses are drawn in their light version, and below which in full again; great buildings, where the change is seen, later */
export const LIGHT = { low: [35, 30], medium: [75, 65], high: [85, 75] }, GREAT = { low: [70, 62], medium: [200, 180], high: [240, 220] };
/** ms while loading for making light versions of what stands close; what is left is made while playing */
const PREPARE = 2500;
/** Beyond this many times the distance above a house needs only its light version, below the second one it gets the full one, too */
const LEAN = [1.4, 1.25];
/** New full models per filling: each one has to go to the graphics card */
const FRESH = 2;
/** The pedestal of the centre: height of one level in m (models/buildings/homes.js), how far beyond the middle between two levels it changes,
 *  seconds for one level, seconds in which one model goes over into another */
export const STEP = 0.33;
const HOLD = 0.1, RISE = 1.1, OVER = 0.5;
/** Level 0 … 4 of the pedestal for a god of this alignment (−1000 … 1000). @param {number} [now] level that stands there: it stays around a border */
export function pedestalOf(alignment, now) { const k = Math.min(4, Math.abs(alignment) / 250); return now !== undefined && Math.abs(k - now) <= 0.5 + HOLD ? now : Math.round(k); }
/** Where the eye is at the start, seen from the place the land shows first (CameraRig) */
const START = { y: 61, z: 66 };
/** Kinds of the same wall that stand mixed */
const WALLS = 3;
const bend = (f, form, out) => { const k = 1 - ss(0.15, 0.75, form); return out.set(lerp(f.x, f.ex, k), lerp(f.y, f.ey, k), lerp(f.z, f.ez, k)); };

/** Height of a flame in m: torches small, the bowls of centre, altar and wonders up to 2 m. */
export function sizeOf(b, q) {
  if (q.only < 0) return 2;
  if (b.type === 'altar' && Math.hypot(q.x, q.z) < 0.5) return 1.7;
  return b.type === 'lamp' ? 0.5 : 0.65;
}

/** Between high walls stands the gatehouse. */
function gateIn(sim, b, delivered) {
  if (b.type !== 'gate' || !delivered('gatehouse')) return b.type;
  for (const o of sim.near(b.x, b.z, 13000, 'building')) if (o.type === 'strongWall') return 'gatehouse';
  return 'gate';
}
const peopleIn = (sim, b, god = 0) => sim.get(b.town)?.people ?? sim.gods[god]?.people ?? 'lindra';
const floorsOf = (b) => (b.type === 'highrise' ? clamp(b.storeys ?? 1, 1, FLOORS) : 0);
/** Alignment of the god who owns it, 0 without one */
const moodIn = (sim, b) => sim.gods[sim.get(b.town)?.god ?? -1]?.alignment ?? 0;
const rangeIn = (b, tier) => (b.type === 'altar' || b.type === 'temple' || BUILDINGS[b.type].wonder ? GREAT : LIGHT)[tier] ?? LIGHT.medium;

/** Models of all buildings that stand in a land, without fields: [type, people, level, far]. The camera is not set yet: what is far from where the land begins
 *  needs only its light version. @param {any} S sim @param {string} tier @param {any} [models] @returns {[string, string, number, boolean][]} */
export function modelsAt(S, tier, god = 0, models = source) {
  const view = S.def?.view ?? { x: 256000, z: 300000 }, eye = [view.x / 1000, START.y, view.z / 1000 + START.z], out = new Map(), add = (...w) => out.set(w.join('|'), w);
  for (const b of S.all('building')) if (b.type !== 'field' && models.delivered(b.type)) {
    const what = [gateIn(S, b, models.delivered), peopleIn(S, b, god), BUILDINGS[b.type].line ? b.variant % WALLS : b.type === 'centre' ? pedestalOf(moodIn(S, b)) : floorsOf(b)];
    const away = models.far && models.threads() && Math.hypot(b.x / 1000 - eye[0], S.terrain.heightAt(b.x, b.z) / 1000 - eye[1], b.z / 1000 - eye[2]) > rangeIn(b, tier)[0] * LEAN[0];
    add(...what, !!away);
  }
  return [...out.values()];
}

/** @param {any} ctx @param {ReturnType<typeof import('../modelSource.js').createSource>} [models] */
/** Names the skirmish gives to the towns the gods begin with */
const HOMES = new Set(['home', 'east', 'south', 'west']);

export function createBuildings(ctx, models = source) {
  const { building, corner, delivered, far: lightOf, farReady, fieldLayout, given, near: nearOf, nightGlow, prop, stand, threads, want } = models;
  const root = new T.Group(), { rnd, rr } = seeded(77), pools = new Map(), recs = new Map(), ghosts = [], high = ctx.quality.tier === 'high';
  root.name = 'buildings';
  const domes = gardens(ctx, root);
  ctx.scene.add(root);
  const batches = batchesOf(ctx.scene, ctx.quality.tier);
  /** Orbs of the player for the hand (src/game/floats.js) */
  const touch = (ctx.world.orbs = []);
  const flames = createFlames(root, { halos: ctx.quality.tier !== 'low' }), orbs = createOrbs(root), plaques = createPlaques(root), turning = [], ground = createGroundPainter(ctx);
  const lights = high ? [0, 1, 2].map(() => { const l = new T.PointLight('#ffb060', 0, 22, 1.6); root.add(l); return l; }) : [];
  /** For other views, by town: level of the pedestal that is shown, and how many metres its top is above that of level 0 */
  const pedestals = (ctx.world.pedestals = new Map());
  look.soft = ctx.quality.tier !== 'low';
  let tick = -1, sim = null, dirty = true, alignV = -1, landV = -1, waited = 1, puffs = 0, lamps = 1, builds = 0, stamp = 0, places = [], turn = 0, arrived = 0, asked = 1, fresh = 0, late = false, still = 1, drifted = 0, lang = i18n.lang;
  const heightAt = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;

  function pool(key, model, o = {}) {
    let p = pools.get(key);
    if (!p && batchable(model)) pools.set(key, (p = new BatchPool(batches, model, { thin: !/^(field_tile|light)/.test(key), ...o })));
    else if (!p) {
      for (const part of model.parts) if (part.material.isMeshStandardMaterial) withState(part.material);
      pools.set(key, (p = new TownPool(root, model, { extra: EXTRA, depth: depthOf, capacity: 8, ...o })));
    }
    return p;
  }
  function put(p, matrix, form, colour, limit = 0, hurt = 0, fade = 1) {
    const i = p.putMatrix(matrix, form, colour);
    if (p.batched) p.fade[i] = fade;
    p.data.aState[i * 2] = limit; p.data.aState[i * 2 + 1] = hurt;
  }

  /** A delivered model, or until it is made its light version, another level of it, or the placeholder. r.wants: what is missing for the record. */
  function modelOf(type, people, level, r) {
    if (!delivered(type)) return { model: building(type, people, 0), key: `${type}|${people}|0` };
    const light = lightOf && farReady(type, people, level) ? lightOf(type, people, level) : null, slim = light && { model: light, key: `light|${type}|${people}|${level}` };
    if (slim && r.lean) { r.wants.push([type, people, level, 1]); return slim; }
    for (let l = level; l >= 0; l--) {
      const model = nearOf(type, people, l), key = model && `${type}|${people}|${model.stack ? 'own' : l}`;
      // Not all at once when the camera comes down to a town
      if (model && slim && threads() && builds > 1 && !pools.has(key) && !model.stack) { if (fresh >= FRESH) { late = true; return slim; } fresh++; }
      if (model) return { model, key, light: model.stack ? null : [type, people, l] };
      if (l === level) { r.wants.push([type, people, level, 0]); if (slim && (r.away || type !== 'highrise')) return slim; }
    }
    return slim || { model: stand(BUILDINGS[type] ? type : 'gate', people), key: `${type}|${people}|own` };
  }
  /** Are all pieces of fields there? Without workers they are made at once. */
  function fieldsOf(people, r) {
    if (!threads()) return true;
    const missing = [0, 1, 2, 3].map((l) => ['field_tile', people, l, 0]).concat([['field_scarecrow', people, 0, 0]]).filter(([k, p, l]) => !delivered(k) || !nearOf(k, p, l));
    r.wants.push(...missing.filter(([k]) => delivered(k)));
    return !missing.length;
  }
  const moodOf = (b) => moodIn(ctx.sim, b);
  const levelOf = (b) => (BUILDINGS[b.type].line ? b.variant % WALLS : b.type === 'centre' ? recs.get(b.id)?.level ?? pedestalOf(moodOf(b)) : floorsOf(b));
  const gateOf = (b) => gateIn(ctx.sim, b, delivered), rangeOf = (b) => rangeIn(b, ctx.quality.tier);
  /** While the land is loading: every model that stands there. Most of them are there already (render/ahead.js). */
  function load() {
    const near = [];
    for (const b of ctx.sim.all('building')) if (delivered(b.type)) {
      const people = peopleOf(b);
      if (b.type === 'field') { if (fieldLayout) { for (let l = 0; l < 4; l++) { building('field_tile', people, l); farTile(l); } building('field_scarecrow', people, 0); } } else if (BUILDINGS[b.type].line) corner(people);
    }
    // Scaffolds take a while, too, and are needed with the first site
    if (threads()) SITE.forEach((_, v) => given('scaffold', v));
    for (const [type, people, level, far] of modelsAt(ctx.sim, ctx.quality.tier, ctx.god, models)) if (!far || !lightOf(type, people, level)) near.push([type, people, level]);
    for (const what of near) building(...what);
    // The light version of what is close: workers make it while playing (ask). Without them now, as far as the time allows
    const start = performance.now();
    if (lightOf && !threads()) for (const what of near) { if (performance.now() - start > PREPARE) break; lightOf(...what); }
  }
  /** Ask for everything that is missing, what is seen and close first. */
  function ask() {
    const eye = ctx.camera.position, low = ctx.quality.tier === 'low';
    asked = 0; ctx.camera.updateMatrixWorld?.();
    sight.setFromProjectionMatrix(shift.multiplyMatrices(ctx.camera.projectionMatrix, board.copy(ctx.camera.matrixWorld).invert()));
    ranks.clear();
    for (const r of recs.values()) if (r.wants.length || r.missing) {
      const { b } = r, d = Math.hypot(b.x / 1000 - eye.x, r.y - eye.y, b.z / 1000 - eye.z), [out] = rangeOf(b);
      ball.center.set(b.x / 1000, r.y + b.h / 2000, b.z / 1000); ball.radius = (b.w + b.d + b.h) / 3000;
      const rank = d + (sight.intersectsSphere(ball) ? 0 : 300), add = (w, k) => { const key = w.join('|'), old = ranks.get(key); if (!old || old.k > k) ranks.set(key, { w, k }); };
      // Placeholders are the first to go; a phone does not keep full models of what is out of reach
      for (const w of r.wants) if (!w[3]) add(w, rank - 200); else if (!low || d < out * 2 + 20) add([w[0], w[1], w[2], 0], rank + 600);
      if (r.missing && (r.away || threads())) add([...r.missing, 2], rank + (r.away ? 0 : 400));
    }
    for (const { w: [type, people, level, kind], k } of ranks.values()) want(type, people, level, { far: kind === 2, rank: k });
  }

  const peopleOf = (b) => peopleIn(ctx.sim, b, ctx.god ?? 0);

  /** Models that make up a building: [{ key, model, y, limit, tile?, tall? }]. */
  function layers(r) {
    const { b, people, form } = r, out = [];
    const cut = (model, share) => { const f = factsOf(model), k = 1 - ss(0.15, 0.75, form); return 0.12 + share * (lerp(f.good, f.evil, k) + 0.05); };
    r.wants.length = 0;
    if (b.type === 'field' && fieldLayout && !fieldsOf(people, r)) return [{ key: `field|${people}|own`, model: stand('field', people), y: 0, limit: b.site ? cut(stand('field', people), r.done) : 0 }];
    if (b.type === 'field' && fieldLayout) {
      // The harvest clears one tile after the other. Far away soft rows without borders.
      const list = (r.layout ??= fieldLayout(b.w / 1000, b.d / 1000, b.id)), next = (r.next ??= neighbours(list)), ripe = b.ripe ?? 0, uncut = b.crop === undefined ? 0 : Math.ceil((next.size * ripe) / 1000), levels = new Map();
      for (const i of next.keys()) levels.set(i, b.crop === undefined ? clamp(Math.floor(ripe / 250), 0, 3) : levels.size < uncut ? 3 : 0);
      list.forEach((tile, i) => {
        const level = levels.get(i), shadow = tile.type === 'field_scarecrow', add = (type, model, fade, name = '') => out.push({ key: `${type}|${people}|${level ?? 0}${name}`, model, y: 0, limit: b.site ? cut(model, r.done) : 0, tile, shadow, fade });
        if (level === undefined) { if (r.lod & SCARECROW) add(tile.type, building(tile.type, people, 0), far.scarecrow); return; }
        const near = building('field_tile', people, level);
        if (r.lod & NEAR) add('field_tile', near, far.crop);
        if (r.lod & FAR) { const open = next.get(i).reduce((sum, k, side) => sum | (k >= 0 && levels.get(k) < Math.min(level, 2) ? 1 << side : 0), 0); add('field_tile_far', farTile(level, open), -far.crop, `|${open}`); }
      });
      return out;
    }
    const n = b.storeys ?? 0, floors = floorsOf(b), { model: own, key, light: ownLight } = modelOf(gateOf(b), people, levelOf(b), r);
    if (!own.stack) {
      let model = own, name = key, slim = ownLight, limit = b.site ? cut(own, r.done) : 0;
      if (b.grow && floors && n < FLOORS) { // the next storey rises out of the roof
        const next = modelOf(b.type, people, floors + 1, r), k = 1 - ss(0.15, 0.75, form), top = (m) => { const f = factsOf(m); return lerp(f.good, f.evil, k); }, step = top(next.model) - top(own);
        if (!next.model.stack && !next.model.far && step > 0.5) { model = next.model; name = next.key; slim = next.light; limit = n * step + 0.3 + r.done * (top(model) - n * step); }
      }
      const now = { key: name, model, y: r.lift, limit, light: slim, tall: Math.max(1, n / FLOORS) }, { last } = r;
      // Another model at the same place: for a moment both are there, each on the dots that the other one leaves out
      const same = last && r.away && (name === `light|${last.key}` || last.key === `light|${name}`); // looks alike from there
      if (last && last.key !== name && !same && !b.site && !limit && look.soft && !r.over) r.over = { layer: last, t: 0 };
      if (!r.over || !last) r.last = b.site ? null : { ...now, light: null };
      if (r.over) { const k = r.over.t / OVER; out.push({ ...r.over.layer, going: true, mix: going(k) }); now.mix = coming(k); if (r.over.layer.key !== name) r.last = { ...now, light: null, mix: undefined }; }
      out.push(now);
      return out;
    }
    // Placeholder: storeys pile up under one roof
    const { step, roof } = own.stack, add = (model, y, limit = 0, name = key) => out.push({ key: name, model, y, limit });
    for (let i = 0; i < Math.max(1, n); i++) add(own, i * step, b.site ? cut(own, r.done) : 0);
    if (b.grow) add(own, n * step, cut(own, r.done)); else if (!b.site) add(roof, n * step, 0, `${b.type}|${people}|roof`);
    return out;
  }

  /** Miracles of the god of an altar */
  const unlocked = (b) => { const god = ctx.sim.get(b.town)?.god ?? b.god; return ctx.sim.gods[god] ? miraclesOf(ctx.sim, god).filter((m) => m.unlocked).map((m) => m.key) : []; };

  /** Compare with the simulation, once per step. */
  function sync() {
    stamp++;
    const S = ctx.sim;
    for (const b of S.all('building')) {
      let r = recs.get(b.id);
      const job = jobOf(b), done = job ? clamp(b.site || b.grow ? job.s.work / job.total : 1) : 1, hurt = b.site ? 0 : clamp(1 - b.hp / maxHp(b));
      const stock = job ? Math.round((job.s.wood * 8) / Math.max(1, job.wood)) * 16 + Math.round((job.s.ore * 8) / Math.max(1, job.ore)) : 0;
      const sign = Math.round(done * 160) + 200 * Math.round(hurt * 24) + 5000 * Math.round((b.ripe ?? 0) / 25) + 250000 * ((b.storeys ?? 0) * 4 + (b.site ? 1 : b.grow ? 2 : b.repair ? 3 : 0)) + (b.type === 'altar' ? 0.01 * unlocked(b).length : 0);
      const place = `${b.type}|${b.x}|${b.z}|${b.rot}|${b.w}|${b.d}`;
      if (!r) { r = { b, id: b.id, place: '', sign: -1, stock: -1, people: peopleOf(b), align: ctx.align.at(b.x / 1000, b.z / 1000), form: 1, own: [], pairs: [], missing: null, away: false, joy: 0, y: 0, lod: NEAR | SCARECROW, flip: 0, wants: [], lean: false, lift: 0, last: null, over: null, level: 0 }; if (b.type === 'centre') r.level = pedestalOf(moodOf(b)); measure(r); recs.set(b.id, r); }
      r.b = b; r.stamp = stamp;
      if (r.place !== place) { r.place = place; r.k = (Math.imul(b.id, 2654435761) >>> 0) / 4294967296; r.layout = r.next = null; r.flip = outward(b); dirty = true; ground.mark(); }
      if (r.sign !== sign || r.stock !== stock) { r.sign = sign; r.stock = stock; r.done = done; r.hurt = hurt; r.job = job; dirty = true; }
    }
    for (const r of recs.values()) if (r.stamp !== stamp) { recs.delete(r.id); dirty = true; ground.mark(); }
  }

  /** Walls and gates look away from their town. */
  function outward(b) {
    const home = ctx.sim.get(b.town), a = b.rot * TURN;
    return home && (BUILDINGS[b.type].line || b.type === 'gate') && (b.x - home.x) * Math.sin(a) + (b.z - home.z) * Math.cos(a) < 0 ? Math.PI : 0;
  }
  /** Buildings follow the mood of the land slowly, each at its own pace. */
  function drift(dt) {
    let moved = false;
    for (const r of recs.values()) {
      const goal = ctx.align.at(r.b.x / 1000, r.b.z / 1000), d = goal - r.align;
      if (!d) continue;
      r.align = Math.abs(d) < 0.004 ? goal : r.align + d * (1 - Math.exp(-dt / (1.2 + 2.2 * r.k)));
      moved = true;
      // Only the look of the house itself; flames, smoke and the rest follow with the next refill()
      const form = formOf(r.align);
      if (Math.abs(form - r.form) < 0.002) continue;
      r.form = form;
      for (let i = 0; i < r.own.length; i += 2) { const p = r.own[i], k = r.own[i + 1]; if (k >= p.count) continue; p.align[k] = form; if (p.batched) p.send(k); else p.flush(); }
    }
    return moved;
  }
  const far = FIELD_FAR[ctx.quality.tier] ?? FIELD_FAR.medium;
  /** Which tiles does each field need? Generous, for the shader swaps them by their own distance; a bit more on the way back. */
  function sift() {
    const eye = ctx.camera.position;
    for (const r of recs.values()) if (r.b.type === 'field') {
      const { b } = r, d = Math.hypot(b.x / 1000 - eye.x, r.y - eye.y, b.z / 1000 - eye.z), half = Math.hypot(b.w, b.d) / 2000, on = (bit, want, keep) => ((r.lod & bit ? keep : want) ? bit : 0);
      const lod = on(NEAR, d - half < far.crop + 6, d - half < far.crop + 12) | on(FAR, d + half > far.crop - BAND - 6, d + half > far.crop - BAND - 12) | on(SCARECROW, d - half < far.scarecrow + 6, d - half < far.scarecrow + 12);
      if (lod !== r.lod) { r.lod = lod; dirty = true; }
    }
  }

  /** r.away: its light version is shown; r.lean: so far away that the full one is not needed at all */
  function measure(r) {
    const { b } = r, eye = ctx.camera.position, [out, back] = rangeOf(b), d = Math.hypot(b.x / 1000 - eye.x, ctx.sim.terrain.heightAt(b.x, b.z) / 1000 - eye.y, b.z / 1000 - eye.z);
    r.away = d > (r.away ? back : out); r.lean = threads() && d > out * LEAN[r.lean ? 1 : 0];
  }
  /** Houses change to their light version one by one; between the two limits they stay as they are. */
  function lighten() {
    for (const r of recs.values()) {
      if (r.b.type === 'field') continue;
      const { pairs, away, lean } = r;
      measure(r);
      if (lean && !r.lean) dirty = true;
      if (away === r.away) continue;
      for (let i = 0; i < pairs.length; i += 4) { pairs[i].show(pairs[i + 1], away); pairs[i + 2].show(pairs[i + 3], r.away); }
    }
  }

  /** The pedestal follows the alignment of its god: first the new model takes the place of the old one with its top at the same height, then it
   *  rises to its own; the other way round when it sinks. @returns {boolean} does anything move? */
  function shape(dt) {
    let moving = false;
    for (const r of recs.values()) {
      if (r.over) { r.over.t += dt; moving = true; if (r.over.t >= OVER) r.over = null; }
      if (r.b.type !== 'centre') continue;
      const goal = pedestalOf(moodOf(r.b), r.level), made = goal !== r.level && ((r.lean && farReady('centre', r.people, goal) && lightOf('centre', r.people, goal)) || nearOf('centre', r.people, goal));
      if (goal !== r.level && !made && want('centre', r.people, goal, { rank: r.away ? 100 : -100 })) building('centre', r.people, goal);
      if (!r.over) {
        const deep = made && goal < r.level ? (goal - r.level) * STEP : 0, was = r.lift;
        if (made && goal > r.level) { r.lift = (r.level - goal) * STEP; r.level = goal; } else if (r.lift !== deep) r.lift = r.lift < deep ? Math.min(deep, r.lift + (dt * STEP) / RISE) : Math.max(deep, r.lift - (dt * STEP) / RISE);
        else if (deep) { r.level = goal; r.lift = 0; }
        if (was !== r.lift) moving = true;
      }
      let at = pedestals.get(r.b.town); if (!at) pedestals.set(r.b.town, (at = { level: 0, high: 0 }));
      at.level = r.level; at.high = r.level * STEP + r.lift;
    }
    return moving;
  }

  const scaleTo = (want, have) => (Math.abs(want / have - 1) > 0.1 ? want / have : 1);
  function matrixOf(r, model, y, out, tilt = 0) {
    const { b } = r, exact = BUILDINGS[b.type]?.line || b.type === 'field' || b.type === 'gate', [w, d] = model.size;
    q1.setFromAxisAngle(UP, b.rot * TURN + r.flip);
    if (tilt) q1.multiply(q2.setFromAxisAngle(v2.set(Math.cos(r.k * 6.28), 0, Math.sin(r.k * 6.28)), tilt));
    const sx = exact ? b.w / 1000 / w : scaleTo(b.w / 1000, w), sz = exact && model.delivered && b.type !== 'field' ? 1 : exact ? b.d / 1000 / d : scaleTo(b.d / 1000, d);
    v2.set(sx, model.delivered && !exact ? clamp(Math.sqrt(sx * sz), 0.8, 1.2) : 1, sz); // keeps the proportions
    return out.compose(v1.set(b.x / 1000, r.y + y, b.z / 1000), q1, v2);
  }
  /** Something at a place of the footprint. Field pieces stand at their own ground height. */
  function at(b, y, x, z, turn, sx, sy, sz) {
    const a = b.rot * TURN, s = Math.sin(a), c = Math.cos(a);
    const px = b.x / 1000 + x * c + z * s, pz = b.z / 1000 - x * s + z * c;
    return m4.compose(v1.set(px, y ?? heightAt(px, pz), pz), q1.setFromAxisAngle(UP, a + turn), v2.set(sx, sy, sz));
  }

  function scaffold(r) {
    const { b, y, job, form } = r, w = b.w / 1000 + 1.3, d = b.d / 1000 + 1.3, h = b.h / 1000;
    const top = b.grow ? h + BUILDINGS[b.type].h / 1000 : h, from = b.grow ? Math.max(0, h - 2.5) : 0, reach = b.repair ? h : from + (top - from) * r.done;
    const frame = prop('scaffold', SITE.findIndex((q) => Math.max(w, d) <= q.size + 1.3 || q.size === 26));
    if (h >= 2.5 && b.w > 3000 && frame.delivered && !BUILDINGS[b.type].line && b.type !== 'gate') {
      // One scaffold in the size of the house; it grows with the walls
      const v = SITE.findIndex((q) => Math.max(w, d) <= q.size + 1.3 || q.size === 26), q = SITE[v], sy = (top + 0.8) / q.h;
      put(pool(`scaffold|${v}`, frame), at(b, y, 0, 0, 0, w / (q.size + 1), sy, d / (q.size + 1)), form, WHITE, reach + 1.4 < top ? (reach + 1.4) / sy : 0);
    } else if (h >= 2.5 && b.w > 3000) {
      const p = pool('panel', prop('panel')), levels = Math.max(1, Math.min(Math.ceil(top / 2.5), Math.ceil((reach + 0.6) / 2.5))), sides = BUILDINGS[b.type].line || b.type === 'gate' ? [0, 2] : b.repair ? [0, 1] : [0, 1, 2, 3];
      for (let k = Math.floor(from / 2.5); k < levels; k++) for (const s of sides) {
        const len = s % 2 ? d : w, across = (s % 2 ? w : d) / 2, n = Math.max(1, Math.round(len / 2.5)), a = (s * Math.PI) / 2;
        for (let i = 0; i < n; i++) {
          if (s === 0 && k === 0 && Math.abs(i - (n - 1) / 2) < 0.6 && n > 2) continue; // way in
          const u = ((i + 0.5) / n - 0.5) * len;
          put(p, at(b, y + k * 2.5, Math.sin(a) * across + Math.cos(a) * u, Math.cos(a) * across - Math.sin(a) * u, a, len / n / 2.5, 1, 1), form, WHITE);
        }
      }
    }
    // Delivered and not yet used
    const used = job.total ? job.s.work / job.total : 0;
    for (const [res, name, side] of [['wood', 'planks', 1], ['ore', 'blocks', -1]]) {
      const left = job.s[res] - job[res] * used, n = left > 0 ? Math.min(5, Math.ceil(left / Math.max(60, job[res] / 5))) : 0;
      if (n) { const p = pool(name, given(`pile_${res}`) ?? prop(name)); for (let i = 0; i < n; i++) put(p, at(b, y + (i > 2 ? 0.62 : 0), side * (w / 2 + 1.4 + (i % 3) * 1.15), d / 4 - (i > 2 ? 0.2 : 0), Math.PI / 2 + (i % 2) * 0.08, 1, 1, 1), form, WHITE); }
    }
  }
  /** Green shoots, golden ears from 600 on, stubble where it is reaped and until something new grows. */
  function grain(r) {
    const { b, y, form } = r, ripe = (b.ripe ?? 0) / 1000, reaping = b.crop !== undefined;
    if (reaping) r.stubble = true; else if (ripe >= 0.08) r.stubble = false;
    if (b.site || (ripe < 0.03 && !r.stubble)) return;
    const w = b.w / 1000 - 0.8, d = b.d / 1000 - 0.8, nx = Math.max(1, Math.round(w / 2)), nz = Math.max(1, Math.round(d / 1.88)), p = pool('crop', cropModel(), { capacity: 64 });
    const n = nx * nz, standing = reaping ? Math.ceil(n * ripe) : r.stubble ? 0 : n, h = reaping ? 1 : 0.2 + 0.8 * ripe;
    tint.copy(UNRIPE).lerp(RIPE, reaping ? 1 : ss(0.42, 0.62, ripe));
    for (let i = 0; i < n; i++) { // reaped row by row
      const x = ((i % nx) + 0.5) / nx - 0.5, z = (Math.floor(i / nx) + 0.5) / nz - 0.5, u = ((i * 7919) % 97) / 97, up = i < standing;
      put(p, at(b, y + 0.1, x * w, z * d, i % 2 ? Math.PI : 0, w / nx / 2, (up ? h : 0.17) * (0.88 + 0.24 * u), d / nz / 1.88), form, up ? tint : STUBBLE);
    }
  }
  const tint = new T.Color();
  let cropIs = null;
  const cropModel = () => (cropIs ??= crop());

  /** A model with its turning parts */
  function draw(l, matrix, form, colour, limit, hurt, turns = false, own = null, r = null) {
    const { fade } = l, state = l.mix ?? hurt;
    const { still: body, spins } = splitOf(l.model);
    const main = pool(l.key, body, { shadow: l.shadow ?? true });
    own?.push(main, main.count);
    put(main, matrix, form, colour, limit, state, fade);
    // The light version stands at the same place; one of them is hidden
    const made = own && main.batched && l.light && lightOf && farReady(...l.light), slim = made ? lightOf(...l.light) : null;
    if (own && main.batched && l.light && lightOf && !made) r.missing = l.light;
    if (slim) {
      const p = pool(`light|${l.key}`, splitOf(slim).still, { shadow: l.shadow ?? true });
      own.push(p, p.count); r.pairs.push(main, main.count - 1, p, p.count);
      put(p, matrix, form, colour, limit, state);
      (r.away ? main : p).away[(r.away ? main : p).count - 1] = 1;
    }
    spins.forEach((s, k) => {
      const p = pool(`${l.key}|spin${k}`, s.model);
      if (turns) turning.push({ p, i: p.count, s, base: matrix.clone() });
      own?.push(p, p.count);
      put(p, matrix, form, colour, limit, state, fade);
    });
  }
  /** Around all places of a pool, so that types out of sight cost nothing. */
  function enclose(p) {
    if (!p.count) return;
    const a = p.meshes[0].instanceMatrix.array;
    p.reach ??= Math.max(...p.meshes.map(({ geometry: { attributes: { position: q, aEvil: e } } }) => { let r = 0; for (let i = 0; i < q.count; i++) r = Math.max(r, Math.hypot(q.getX(i), q.getY(i), q.getZ(i)) + (e ? Math.hypot(e.getX(i), e.getY(i), e.getZ(i)) : 0)); return r; }));
    let wide = 1; box.makeEmpty();
    for (let i = 0; i < p.count; i++) { const o = i * 16; box.expandByPoint(v1.set(a[o + 12], a[o + 13], a[o + 14])); wide = Math.max(wide, Math.hypot(a[o], a[o + 1], a[o + 2]), a[o + 5], Math.hypot(a[o + 8], a[o + 9], a[o + 10])); }
    for (const m of p.meshes) { m.boundingSphere ??= new T.Sphere(); box.getBoundingSphere(m.boundingSphere); m.boundingSphere.radius += p.reach * wide + 1; m.frustumCulled = true; }
  }
  const box = new T.Box3();
  function rotate(dt) {
    if (still < 0.4) turn += dt; // stops with the game
    const eye = ctx.camera.position;
    for (const { p, i, s, base } of turning) {
      const e = base.elements;
      if ((e[12] - eye.x) ** 2 + (e[14] - eye.z) ** 2 > 260 ** 2) continue;
      m4.copy(base).multiply(shift.makeTranslation(s.pivot.x, s.pivot.y, s.pivot.z)).multiply(shift.makeRotationAxis(s.axis, (turn * s.speed) % (Math.PI * 2))).multiply(shift.makeTranslation(-s.pivot.x, -s.pivot.y, -s.pivot.z));
      m4.toArray(p.matrices, i * 16); p.send(i);
    }
  }

  /** Write everything. */
  function refill() {
    builds++; dirty = late = false; fresh = 0; waited = 0; landV = ctx.sim.terrain.version;
    for (const p of pools.values()) p.begin();
    flames.begin(); orbs.begin(); plaques.begin(); touch.length = 0; places = []; turning.length = 0;
    for (const r of recs.values()) {
      const { b, align: a } = r;
      r.y = ctx.sim.terrain.heightAt(b.x, b.z) / 1000; r.form = formOf(a); r.joy = joyOf(a); r.chimneys = null; r.own.length = r.pairs.length = 0; r.missing = null;
      const tilt = r.hurt > 0.45 ? (r.hurt - 0.45) * 0.11 : 0, tone = TONES[b.variant & 7];
      for (const l of layers(r)) {
        const t = l.tile, matrix = t ? at(b, null, t.x, t.z, t.rot, t.sx, 1, t.sz) : matrixOf(r, l.model, l.y, m4, tilt);
        if (l.tall > 1) matrix.scale(v2.set(1, l.tall, 1));
        draw(l, matrix, r.form, l.model.delivered ? WHITE : tone, l.limit, r.hurt, !b.site && r.hurt < 0.6, r.own, r);
        if (b.site || l.limit || l.going) continue;
        const f = factsOf(l.model);
        for (const q of f.fires) {
          const dark = 1 - ss(0.2, 0.7, r.form);
          if (q.only < 0 && dark < 0.1) continue;
          bend(q, r.form, v1).applyMatrix4(matrix);
          flames.add(v1.x, v1.y, v1.z, sizeOf(b, q) * (q.only < 0 ? dark : 1), dark, r.y);
          if (lights.length) places.push({ x: v1.x, y: v1.y + 0.7, z: v1.z, dark });
        }
        if (f.slots.length) unlocked(b).slice(0, f.slots.length).forEach((name, i) => { bend(f.slots[i], r.form, v1).applyMatrix4(matrix); orbs.add(v1.x, v1.y, v1.z, name, 1 - ss(0.2, 0.7, r.form)); if (ctx.sim.get(b.town)?.god === selfOf(ctx)) touch.push({ id: `orb.${b.id}.${name}`, kind: 'orb', miracle: name, on: b.id, x: v1.x, y: v1.y, z: v1.z, r: 0.5 }); });
        if (f.plaque) {
          const { name, people, god } = ctx.sim.get(b.town) ?? {}, { rot, size } = l.model.plaque;
          // the homes of a game played together carry the name of their people
          const key = HOMES.has(name) && ctx.sim.gods[god]?.seat ? `net.people.${people}` : `town.${name}`;
          if (name) plaques.put(b.id, has(key) ? words(key) : name, shift.copy(matrix).multiply(board.makeRotationY(rot).setPosition(bend(f.plaque, r.form, v1))), size, r.form);
        }
        if (f.smoke.length) r.chimneys = f.smoke.map((q) => bend(q, r.form, new T.Vector3()).applyMatrix4(matrix));
      }
      if (b.type === 'field' && !fieldLayout) grain(r);
      if (r.job) scaffold(r);
      else if (r.joy > 0.05 && r.hurt < 0.3 && BUILDINGS[b.type].group === 'home' && !b.storeys && !delivered(b.type)) {
        const w = b.w / 1000;
        put(pool('garland', prop('garland'), { shadow: false }), at(b, r.y + Math.min(2.7, b.h / 2000), 0, b.d / 2000 - 0.15, 0, w * 0.94, r.joy * (0.8 + 0.5 * r.k), 1), 1, WHITE);
      }
    }
    // Towers close corners and ends of walls
    const walls = [];
    for (const r of recs.values()) if (BUILDINGS[r.b.type].line || r.b.type === 'gate') walls.push(r.b);
    const closed = walls.length ? cornersOf(walls) : [];
    for (const { b, people, wants } of recs.values()) if (threads() && (BUILDINGS[b.type].line || b.type === 'gate') && delivered('wall_corner') && !nearOf('wall_corner', people, 0)) wants.push(['wall_corner', people, 0, 0]);
    for (const c of closed) {
      const r = recs.get(c.id), missing = threads() && delivered('wall_corner') && !nearOf('wall_corner', r.people, 0), model = missing ? prop('corner') : corner(r.people), whole = model.delivered, wide = whole ? 1 : c.d / 2 + (c.d > 2.5 ? 0 : 0.1);
      put(pool(`corner|${r.people}${missing ? '|own' : ''}`, model), m4.compose(v1.set(c.x, ctx.sim.terrain.heightAt(Math.round(c.x * 1000), Math.round(c.z * 1000)) / 1000, c.z), q1.setFromAxisAngle(UP, c.rot), v2.set(wide, whole ? 1 : (c.h + 0.6) / 6.6, wide)), r.form, WHITE);
    }
    for (const g of ghosts) for (const l of g.layers) { const k = g.limit / g.top, h = factsOf(l.model).evil * k; draw(l, m4.copy(g.now).multiply(shift.makeTranslation(0, l.y * k, 0)), g.form, WHITE, Math.max(0.03, l.limit ? Math.min(l.limit, h) : h), g.hurt); }
    for (const p of pools.values()) { p.flush(); if (!p.batched) enclose(p); }
    flames.end(); orbs.end(); plaques.end();
    if (builds === 1) batches.trim();
    if (late) dirty = true;
    asked = 1;
  }
  const shift = new T.Matrix4(), board = new T.Matrix4(), sight = new T.Frustum(), ball = new T.Sphere(), ranks = new Map();

  // ---------- effects ----------
  const emit = (o) => ctx.world.particles?.emit(o);
  function dust(x, z, r, count, form, up = 1.6) { emit({ x, y: heightAt(x, z) + 0.4, z, count, colour: form > 0.4 ? DUST : DAMP, spread: r, speed: 2.4, up, size: 1.5, grow: 2.6, life: 2, gravity: -0.1, drag: 1.6, soft: 1, alpha: 0.5 }); }
  /** The building falls: tilts, sinks into itself, leaves a heap for a while. */
  function collapse(e, gentle) {
    const r = recs.get(e.id);
    if (!r) return;
    recs.delete(e.id); ground.mark();
    if (r.b.type === 'field') { dirty = true; return; }
    const list = layers(r), top = Math.max(...list.map((l) => l.y + factsOf(l.model).evil)), g = { r, layers: list, form: r.form, hurt: gentle ? r.hurt : Math.max(0.55, r.hurt), t: 0, gentle, len: gentle ? 1.1 : 1.7, top, limit: 0, now: new T.Matrix4(), base: matrixOf(r, list[0].model, 0, new T.Matrix4()) };
    g.now.copy(g.base);
    ghosts.push(g);
    if (ghosts.length > 12) ghosts.shift();
    dust(e.x / 1000, e.z / 1000, Math.max(e.w, e.d) / 2200, gentle ? 10 : 34, r.form, gentle ? 1 : 3);
    if (!gentle) emit({ x: e.x / 1000, y: r.y + top * 0.4, z: e.z / 1000, count: 26, colour: r.form > 0.4 ? ['#c98a62', '#e9dcc4', '#6b4a30'] : ['#3b3f4b', '#8d96a8'], spread: Math.max(e.w, e.d) / 2600, speed: 4.5, up: 6, size: 0.38, life: 1.7, gravity: 9.8, bounce: 0.3 });
  }
  function moveGhosts(dt) {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      g.t += dt;
      const k = clamp(g.t / g.len), f = k * k, low = g.gentle ? 0.02 : 0.1;
      g.limit = Math.max(0.06, g.top * (1 - f * (1 - low)));
      if (g.t > g.len) { const sink = clamp((g.t - g.len - (g.gentle ? 0 : 6)) / 2); g.limit = Math.max(0.03, g.top * low * (1 - sink)); if (sink >= 1) { ghosts.splice(i, 1); continue; } }
      q1.setFromAxisAngle(v2.set(Math.cos(g.r.k * 6.28), 0, Math.sin(g.r.k * 6.28)), g.gentle ? 0 : 0.1 * Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.5) * (1 - f * 0.6));
      g.now.copy(g.base).multiply(shift.makeRotationFromQuaternion(q1));
      if (!g.gentle && k < 1 && rnd() < dt * 14) dust(g.r.b.x / 1000 + rr(-3, 3), g.r.b.z / 1000 + rr(-3, 3), 2.4, 5, g.form);
    }
    dirty = true;
  }
  function smoke(dt, night) {
    puffs += dt;
    if (puffs < 0.3 || !recs.size) return;
    puffs = 0;
    const eye = ctx.camera.position, near = [];
    for (const r of recs.values()) if (r.chimneys && !r.b.site && r.hurt < 0.6 && (r.b.x / 1000 - eye.x) ** 2 + (r.b.z / 1000 - eye.z) ** 2 < SMOKE_FAR ** 2) { const works = BUILDINGS[r.b.type].group !== 'home'; if (works || rnd() < 0.55 * (1 - night) + 0.08) near.push(r); }
    for (let i = 0; i < Math.min(5, near.length); i++) {
      const r = near[Math.floor(rnd() * near.length)], c = r.chimneys[Math.floor(rnd() * r.chimneys.length)], big = r.b.h > 20000 ? 4 : r.b.type === 'smelter' ? 1.7 : 1;
      emit({ x: c.x, y: c.y, z: c.z, count: 1, colour: r.form > 0.4 ? SMOKE : PEAT, spread: 0.12 * big, speed: 0.12, up: 0.9, ...carried(0.1), vy: 0.5, size: 0.5 * big, grow: 4, life: 4.2, gravity: -0.04, drag: 0.15, soft: 1, alpha: 0.32 });
    }
  }
  /** Few real lights at the fires closest to where the camera looks. */
  function shine(dt, night) {
    lamps += dt;
    if (lamps > 0.5) {
      lamps = 0;
      const { camera } = ctx, f = camera.getWorldDirection(v1), s = f.y < -0.05 ? Math.min(120, camera.position.y / -f.y) : 60, x = camera.position.x + f.x * s, z = camera.position.z + f.z * s;
      const want = places.map((p) => ({ p, d: (p.x - x) ** 2 + (p.z - z) ** 2 })).sort((a, b) => a.d - b.d).slice(0, lights.length).map((q) => q.p);
      lights.forEach((l, i) => { l.userData.goal = want.includes(l.userData.at) ? l.userData.at : want.find((p) => !lights.some((o) => o.userData.at === p || o.userData.goal === p)) ?? null; if (!want[i] && !want.length) l.userData.goal = null; });
    }
    for (const l of lights) {
      const u = l.userData;
      if (u.at !== u.goal) { l.intensity = Math.max(0, l.intensity - dt * 160); if (l.intensity > 0) continue; u.at = u.goal; if (u.at) { l.position.copy(u.at); l.color.set(u.at.dark > 0.5 ? '#d8c078' : '#ffb060'); } }
      const goal = u.at ? 60 * Math.max(night, 0.35 * u.at.dark) : 0;
      l.intensity += (goal - l.intensity) * Math.min(1, dt * 4);
    }
  }

  const windows = createWindows(ctx, recs);
  load();
  arrived = models.work();

  return {
    /** For tests and the debug display */
    stats: { pools, recs, domes: domes.records, ghosts, flames, orbs, plaques, turning, windows, get waiting() { return models.waiting; }, get builds() { return builds; } },
    update(frame) {
      const { dt, time } = frame, night = ctx.world.daylight === undefined ? nightShare(dayPhase(dayTick(ctx.sim))) : 1 - ctx.world.daylight;
      uniforms.uTime.value = time % 3600; uniforms.uNight.value = nightGlow.value = night;
      if (sim !== ctx.sim || tick !== ctx.sim.tick) { sim = ctx.sim; tick = sim.tick; still = 0; sync(); } else still += dt;
      if ((asked += dt) > 0.25) ask();
      const n = models.work(), fluid = shape(dt);
      if (n !== arrived) { arrived = n; dirty = true; waited = 1; }
      if (fluid) dirty = true;
      if (ghosts.length) moveGhosts(dt);
      waited += dt; drifted += dt;
      if (landV !== ctx.sim.terrain.version && waited > 0.25) dirty = true;
      if (drifted > 0.12) {
        if (alignV !== ctx.align.version) { if (!drift(drifted)) { alignV = ctx.align.version; dirty = true; } else if (waited > 0.6) dirty = true; }
        if (lang !== i18n.lang) { lang = i18n.lang; dirty = true; }
        drifted = 0; sift();
      }
      if (dirty && (waited > 0.1 || ghosts.length || fluid || !builds)) refill();
      lighten(); if (EVENING) windows.update(dt);
      if (turning.length) rotate(dt);
      domes.update(frame, recs);
      ground.update(dt);
      flames.update();
      smoke(dt, night);
      if (lights.length) shine(dt, night);
    },
    event(e) {
      if (e.type === 'destroyed') collapse(e, false);
      else if (e.type === 'demolished') collapse(e, true);
      else if (e.type === 'damaged' && e.amount > 0) { const r = recs.get(e.id); if (r) dust(r.b.x / 1000 + rr(-1, 1), r.b.z / 1000 + rr(-1, 1), r.b.w / 2600, Math.min(20, 4 + e.amount / 20), r.form); }
      else if (e.type === 'built' || e.type === 'storey' || e.type === 'repaired') {
        const r = recs.get(e.id);
        if (r) { dust(r.b.x / 1000, r.b.z / 1000, r.b.w / 1700, 12, r.form, 0.8); emit({ x: r.b.x / 1000, y: r.y + r.b.h / 1400, z: r.b.z / 1000, count: 18, colour: r.form > 0.4 ? ['#ffe08a', '#fff3c8'] : ['#9fdcff', '#dfe9ff'], spread: r.b.w / 2200, speed: 1.6, up: 2.4, size: 0.3, life: 1.4, gravity: 1.4, glow: 1, soft: 0.6 }); }
      }
    },
    rebuild() { domes.reset(); recs.clear(); pedestals.clear(); alignV = -1; ghosts.length = 0; sim = null; tick = -1; dirty = true; builds = 0; for (const l of lights) { l.userData.at = l.userData.goal = null; l.intensity = 0; } places = []; load(); ground.now(); },
    dispose() { domes.reset(); for (const p of pools.values()) p.dispose(); pools.clear(); flames.dispose(); orbs.dispose(); plaques.dispose(); batches.dispose(); for (const l of lights) l.dispose(); ctx.scene.remove(root); },
  };
}
