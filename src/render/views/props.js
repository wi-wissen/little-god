// Small things that stand or lie around: toys and finds (they hang from the hand, fly, roll and tumble), sheep and deer, goods in
// the yards of the storehouses, the flag that shows the task of a creature.

import * as T from 'three';
import { CREATURE } from '../../sim/data/creature.js';
import { HANG, share, sizeOfAnimal } from '../heldAnimal.js';
import { airOf } from '../inHand.js';
import { clamp, lerp, seeded } from '../kit/random.js';
import { source } from '../modelSource.js';
import { hidingBush, SWING } from '../models/props/trifles.js';
import { animalStride, glide, KINDS_OF_ANIMALS, towardsHand } from '../models/folk/animals/index.js';
import { fishModel } from '../nature/fish.js';
import { Pool } from '../nature/pool.js';
import { boxOf, createStage } from '../town/stage.js';
import { formOf } from './buildings.js';

const ROLES = CREATURE.roles;
const TURN = Math.PI / 2048, UP = new T.Vector3(0, 1, 0), LOOSE = ['toy', 'relic'], GOODS = ['food', 'wood', 'ore'], ANIMAL_FAR = 260;
/** What the simulation says → clip of the animals (models/folk/animals) */
const GAIT = { walk: 'walk', run: 'run', sleep: 'rest', eat: 'eat', stand: 'stand' }, strides = new Map();
/** Metres per turn of the legs, full size; null as long as the animals are fetched */
const strideOf = (type, action) => { const k = `${type}|${action}`; if (!strides.get(k)) strides.set(k, animalStride(type, action)); return strides.get(k); };
/** Small hidden things do not glint: who finds them has looked */
const SHY = /^(bottle|luggage|shirt|snowball|stone\d|hen\d|lantern2?|cat|fish|kettle|swing|skiff|easel|fisher\d|trade\d|arrow|lots\d|names)$/;
/** Boats that float where the water is, and those which look like the boats of the beaches */
const BOATS = /^(boat|evac|fisher\d|trade\d)$/, FISHER = /^(fisher|trade)\d$/;
/** … and small animals among them are larger than life, else nobody finds them */
const LARGER = { hen: 1.9, cat: 1.7 };
/** A bush of the small hidden things (systems/trifles.js) */
const hides = (e) => e.kind === 'relic' && e.relic.startsWith('bush');
/** Amount in a store up to which the small, the middle and the large pile stand there */
const PILES = [400, 3500, 20000];
const PLAIN = new T.Color('#ffffff'), LEAFY = new T.Color('#a9c873');
const m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), one = new T.Vector3();

export function createProps(ctx, models = source) {
  const root = new T.Group(), stage = createStage(ctx, root), recs = new Map(), beasts = new Map(), herd = models.crowd(root, { capacity: 16, shadow: ctx.quality.shadows !== false, close: ctx.quality.tier === 'low' ? 0 : undefined }), { rnd } = seeded(53);
  root.name = 'props';
  ctx.scene.add(root);
  let bushes = /** @type {Pool|null} */ (null), sim = null, read = -1, goods = [], flags = [], stamp = 0;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
  const put = (p, x, y, z, rot, s, align) => stage.put(p, m4.compose(v1.set(x, y, z), q1.setFromAxisAngle(UP, rot), one.setScalar(s)), align);
  const thing = (type, variant = 0) => stage.pool(`${type}|${variant}`, () => models.prop(type, variant));

  /** What changes rarely. */
  function look() {
    const S = ctx.sim, full = new Map();
    goods = []; flags = [];
    for (const b of S.all('building')) if (b.type === 'storehouse' && !b.site) full.set(b.town, (full.get(b.town) ?? 0) + 1);
    for (const b of S.all('building')) if (b.type === 'storehouse' && !b.site) {
      const { stock, people } = S.get(b.town) ?? {}, spots = stock && models.delivered('storehouse') ? models.ready('storehouse', people, 0)?.spots : null, a = b.rot * TURN;
      if (spots?.length >= 3) GOODS.forEach((res, i) => {
        const n = stock[res] / full.get(b.town), size = PILES.findIndex((most) => n <= most), [x, y, z] = spots[i];
        if (n < 1) return;
        const v = size < 0 ? 2 : size, from = v ? PILES[v - 1] : 0, s = lerp(0.8, 1.08, Math.cbrt(clamp((n - from) / (PILES[v] - from))));
        goods.push({ type: `pile_${res}`, v, s, x: b.x / 1000 + x * Math.cos(a) + z * Math.sin(a), y: S.terrain.heightAt(b.x, b.z) / 1000 + y, z: b.z / 1000 - x * Math.sin(a) + z * Math.cos(a), rot: a + i });
      });
    }
    for (const c of S.all('creature')) {
      const role = ROLES.indexOf(c.role);
      if (role < 0) continue;
      let pen = null;
      for (const b of S.all('building')) if (b.type === 'pen' && !b.site && S.get(b.town)?.god === c.god) { pen = b; break; }
      // In the middle of the circle where it works, else before its pen
      if (c.leash && !c.leash.target) flags.push({ role, x: c.leash.x / 1000, z: c.leash.z / 1000, rot: 0 });
      else if (pen) { const a = pen.rot * TURN, x = pen.w / 2000 + 1.5, z = pen.d / 2000 + 1.5; flags.push({ role, x: pen.x / 1000 + x * Math.cos(a) + z * Math.sin(a), z: pen.z / 1000 - x * Math.sin(a) + z * Math.cos(a), rot: a }); }
    }
  }

  const rustled = new Map();
  /** Somebody sits behind it: every eight seconds it shakes and some leaves fly up. It never glints, that would give it away. */
  function hide(e, frame) {
    const pos = frame.pos(e.id), held = airOf(ctx.hand, e) === 'held', k = share(e.id), t = (frame.time + k * 8) % 8;
    if (!pos) return;
    bushes ??= new Pool(root, hidingBush(), { capacity: 4 });
    q1.setFromAxisAngle(UP, k * 6.28);
    if (held || e.fly) q1.premultiply(q2.setFromAxisAngle(v1.set(1, 0, 0), 0.2 * Math.sin(frame.time * 2)));
    else if (t < 1.6) {
      const strong = Math.sin((t / 1.6) * Math.PI);
      q1.premultiply(q2.setFromAxisAngle(v1.set(0.6, 0, 0.8), 0.17 * strong * Math.sin(t * 24)));
      const turn = Math.floor((frame.time + k * 8) / 8);
      if (t > 0.3 && rustled.get(e.id) !== turn) { rustled.set(e.id, turn); ctx.world.particles?.emit({ x: pos.x, y: pos.y + 1.1, z: pos.z, count: 16, leaf: true, colour: ['#4f7a28', '#7a9638', '#a88f30'], spread: 0.9, speed: 1.1, up: 2.6, size: 0.24, life: 2.2, gravity: 2.2, drag: 1.2, vx: 0.4 }); }
    }
    bushes.putMatrix(m4.compose(v1.set(pos.x, pos.y - (held ? 1.3 : 0.03), pos.z), q1, one.setScalar(1)), formOf(ctx.align.at(pos.x, pos.z)), LEAFY);
  }

  /** The seat hangs from its beam: hardly moves, swings after a gentle push, goes right round after a hard one */
  function swing(e, p, pos, frame) {
    const t = e.push === undefined ? 1e6 : (ctx.sim.tick - e.push) / 10 + (frame.alpha ?? 0) / 10, idle = 0.05 * Math.sin(frame.time * 1.3), k = clamp(t / 1.7);
    const a = e.stage ? (t < 1.7 ? 2 * Math.PI * k * k * (3 - 2 * k) : 0.9 * Math.exp(-(t - 1.7) / 9) * Math.sin((t - 1.7) * 1.95)) : 0.62 * Math.exp(-t / 60) * Math.sin(t * 1.95);
    q1.setFromAxisAngle(v1.set(1, 0, 0), a + idle);
    v2.set(0, -SWING, 0).applyQuaternion(q1);
    stage.put(p, m4.compose(v1.set(pos.x + v2.x, pos.y + SWING + v2.y, pos.z + v2.z), q1, one.setScalar(1)), formOf(ctx.align.at(pos.x, pos.z)));
  }
  /** Hens and a cat that the hand can take: they move like those of the villages. In stage 1 they eat, up high they lie. @returns {boolean} drawn */
  function small(e, frame, big) {
    const pos = frame.pos(e.id), air = airOf(ctx.hand, e), wild = air === 'held' || air === 'fly', k = share(e.id), hen = e.relic !== 'cat';
    if (!herd || !pos) return false;
    const action = wild ? 'held' : e.y !== undefined ? 'rest' : hen ? ((frame.time * 0.13 + k * 5) % 1 < 0.6 ? 'eat' : 'stand') : e.stage ? 'eat' : 'stand';
    Object.assign(how, { id: e.id, type: hen ? 'hen' : 'cat', variant: hen ? (e.id % 4 ? 1 : 3) : 3, action, phase: k, speed: 1, seed: k, look: undefined });
    herd.folk.put(pos.x, pos.y - (air === 'held' ? HANG * 0.5 : 0), pos.z, (hen ? k * 6.28 : 2.4) + 0.3 * Math.sin(frame.time * 0.4 + k * 9), big, ctx.align.at(pos.x, pos.z), how);
    return true;
  }
  function loose(e, frame) {
    if (hides(e)) { hide(e, frame); return; }
    const big = LARGER[e.relic?.replace(/\d/, '')] ?? 1;
    if (big > 1 && small(e, frame, big)) return;
    const pos = frame.pos(e.id), { dt } = frame;
    if (!pos) return;
    let r = recs.get(e.id);
    if (!r) recs.set(e.id, (r = { q: new T.Quaternion().setFromAxisAngle(UP, (e.rot ?? 0) * TURN), x: pos.x, z: pos.z, lift: 0, glint: share(e.id) * 3 }));
    r.stamp = stamp;
    const p = e.kind === 'toy' ? thing(`toy_${e.toy}`) : thing(FISHER.test(e.relic) ? 'boat' : `relic_${e.relic}`, e.stage ?? 0) ?? thing('blocks');
    if (!p) return;
    const box = boxOf(p.model), mid = (big * (box.max.y + box.min.y)) / 2, half = mid - big * box.min.y, air = airOf(ctx.hand, e), held = air === 'held' || !!ctx.world.attached?.has(e.id), fly = !held && air === 'fly', ball = (e.kind === 'toy' && e.toy === 'ball') || (!!e.roll && !held);
    const dx = pos.x - r.x, dz = pos.z - r.z, way = Math.hypot(dx, dz);
    r.x = pos.x; r.z = pos.z;
    if ((fly || (ball && !held)) && way > 1e-4 && way < 6) r.q.premultiply(q1.setFromAxisAngle(v1.set(dz / way, 0, -dx / way), (way / half) * (ball ? 1 : 0.45))).normalize();
    else if (!fly && !(ball && !held)) r.q.slerp(q1.setFromAxisAngle(UP, (e.rot ?? 0) * TURN).multiply(q2.setFromAxisAngle(v1.set(1, 0, 0), held ? 0.16 * Math.sin(frame.time * 1.6 + r.glint) : 0)), 1 - Math.exp(-dt * 9));
    // Turns about its middle; that hangs below the hand, or lies half its height above the ground
    const goal = !held ? half : ctx.world.attached?.has(e.id) ? -0.35 * half : Math.max(-0.35 * half, half + ground(pos.x, pos.z) - pos.y);
    // floats, or lies a little in the sand
    const loose = !held && !fly, sea = !loose ? 0 : e.relic === 'bottle' ? (pos.y < -0.1 ? -pos.y - 0.38 + 0.05 * Math.sin(frame.time * 1.7) : -0.06) : BOATS.test(e.relic) && pos.y < 0.3 ? -pos.y + box.min.y + 0.07 * Math.sin(frame.time * 1.1 + r.glint) : 0;
    if (e.relic === 'swing' && !held && !fly) { swing(e, p, pos, frame); return; }
    // it changes between hanging and standing without a jump, see hang.js
    if (r.held !== held) { if (r.held !== undefined && Math.abs(r.y - pos.y) < 3) r.lift += r.y - pos.y; r.held = held; }
    r.y = pos.y;
    r.lift += (goal - r.lift) * (r.lift ? 1 - Math.exp(-dt * 12) : 1);
    v2.set(0, mid, 0).applyQuaternion(r.q);
    stage.put(p, m4.compose(v1.set(pos.x - v2.x, pos.y + sea + r.lift - v2.y, pos.z - v2.z), r.q, one.setScalar(big)), formOf(ctx.align.at(pos.x, pos.z)));
    if (e.relic === 'kettle' && e.stage && (r.steam = (r.steam ?? 0) - dt) < 0) { r.steam = 0.12; ctx.world.particles?.emit({ x: pos.x + 0.8, y: pos.y + r.lift + 0.2, z: pos.z, count: 2, colour: ['#ffffff', '#eef2f4'], spread: 0.08, speed: 0.25, up: 1.6, vx: 0.9, size: 0.3, life: 1.3, gravity: -0.6, grow: 3, soft: 1, alpha: 0.7 }); }
    if (e.roll && way > 0.05) ctx.world.particles?.emit({ x: pos.x, y: pos.y + 0.2, z: pos.z, count: 3, colour: ['#ffffff', '#eaf4fb'], spread: half, speed: 0.8, up: 1.4, size: 0.4, life: 0.9, gravity: 2, soft: 0.7 });
    // Finds glint now and then
    if (e.kind === 'relic' && !SHY.test(e.relic) && !e.moored && !held && (r.glint -= dt) < 0) { r.glint = 2.5 + rnd() * 2; ctx.world.particles?.emit({ x: pos.x + (rnd() - 0.5) * box.max.x, y: pos.y + half * (1 + rnd()), z: pos.z, count: 3, colour: ['#fff6dc', '#ffe08a'], spread: 0.3, speed: 0.15, up: 0.3, size: 0.22, life: 1, gravity: 0, glow: 1, soft: 0.6 }); }
  }

  const how = { id: 0, type: 'sheep', people: 'lindra', variant: 0, action: 'stand', phase: 0, speed: 1, seed: 0, look: undefined }, palm = [0, 0, 0], eye = [0, 0, 0];
  let hand = null;
  /** Animals at rest notice the hand: they come closer or shy away. Only the picture moves, the simulation knows nothing of it. */
  function notice(a, r, pos, align, dt) {
    let goal = null;
    if (hand && (a.anim === 'eat' || a.anim === 'stand')) {
      palm[0] = eye[0] = hand.x; palm[2] = eye[2] = hand.z; palm[1] = hand.y - pos.y; eye[1] = hand.y; // above the ground, and where it is
      goal = towardsHand({ x: pos.x, z: pos.z, rot: r.yaw, seed: r.k, shy: KINDS_OF_ANIMALS[a.species]?.shy }, palm, align);
      if (goal.near <= 0) goal = null;
    }
    glide(r, goal, dt, (x, z) => ground(pos.x + x, pos.z + z) > 0.2); // not into the water
    return goal;
  }

  function beast(a, frame) {
    const pos = frame.pos(a.id), { dt } = frame;
    if (!pos) return;
    let r = beasts.get(a.id);
    if (!r) beasts.set(a.id, (r = { yaw: (a.rot ?? 0) * TURN, x: pos.x, z: pos.z, turns: share(a.id), k: share(a.id), lie: 0, ox: 0, oz: 0, turn: 0 }));
    r.stamp = stamp;
    const size = sizeOfAnimal(a, ctx.sim.tick), air = airOf(ctx.hand, a), held = air === 'held' || !!ctx.world.attached?.has(a.id), wild = held || air === 'fly';
    let turn = (a.rot ?? 0) * TURN - r.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    r.yaw += turn * Math.min(1, dt * 7);
    if ((pos.x - ctx.camera.position.x) ** 2 + (pos.z - ctx.camera.position.z) ** 2 > ANIMAL_FAR ** 2) { r.x = pos.x; r.z = pos.z; return; }
    const align = ctx.align.at(pos.x, pos.z);
    let goal = null;
    if (wild) r.ox = r.oz = r.turn = 0; else goal = notice(a, r, pos, align, dt);
    const x = pos.x + r.ox, z = pos.z + r.oz, y = pos.y + (r.ox || r.oz ? ground(x, z) - ground(pos.x, pos.z) : 0), way = Math.hypot(x - r.x, z - r.z), own = a.anim === 'walk' || a.anim === 'run', pace = dt > 0 ? way / dt : 0;
    r.x = x; r.z = z;
    let action = wild ? 'held' : GAIT[a.anim] ?? 'stand';
    if (!wild && !own && a.anim !== 'sleep') { if (pace > 0.3 && way < 4) action = pace > 1.8 ? 'run' : 'walk'; else if (goal?.action === 'quirk') action = 'quirk'; else if (goal && goal.near > 0.3) action = 'stand'; }
    const moves = action === 'walk' || action === 'run', stride = moves ? strideOf(a.species, action) : 0;
    if (wild) r.turns = (r.turns + dt * 2.2) % 1; else if (stride && way < 4) r.turns = (r.turns + way / (stride * size)) % 1;
    if (herd) {
      Object.assign(how, { id: a.id, type: a.species, variant: a.sex ? 1 + (a.id % 2) : (a.id % 2) * 3, action, phase: moves ? r.turns : r.k, speed: moves ? 0 : 1, seed: r.k, look: goal?.look ? eye : undefined });
      herd.folk.put(x, y - (held ? HANG * size : 0), z, r.yaw + r.turn, size, align, how);
      return;
    }
    // Placeholder: springs along, nods while it grazes, lies down to sleep
    const run = wild || action === 'run', swing = Math.sin(r.turns * Math.PI * 2), lie = action === 'rest' ? 1 : 0;
    r.lie += (lie - r.lie) * Math.min(1, dt * 3);
    q1.setFromAxisAngle(UP, r.yaw + r.turn).multiply(q2.setFromAxisAngle(v1.set(1, 0, 0), moves || wild ? swing * (run ? 0.16 : 0.03) : action === 'eat' ? 0.12 + 0.04 * Math.sin(frame.time * 2 + r.k * 6) : 0));
    const high = y - (held ? 1.1 * size : 0) + (run ? Math.max(0, swing) * 0.35 : 0) - 0.55 * r.lie * size;
    const p = thing(a.species === 'deer' ? 'deer' : 'sheep', a.sex ? 1 : 0);
    if (p) stage.put(p, m4.compose(v1.set(x, high, z), q1, one.setScalar(size)), align);
  }

  // ---------- fish that jump ashore ----------
  let fish = /** @type {Pool|null} */ (null), leaps = [];
  /** From the water at a place to dry ground near by, where they flap for a while */
  function shoal(x, z) {
    const dry = [];
    for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 3.5 + i * 0.25, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (ground(X, Z) > 0.3) dry.push([X, Z]); }
    const to = ctx.sim.def.places?.Pangler; // towards the one who waits for them
    if (to) dry.sort((a, b) => Math.hypot(a[0] - to.x / 1000, a[1] - to.z / 1000) - Math.hypot(b[0] - to.x / 1000, b[1] - to.z / 1000));
    leaps = dry.slice(0, 3).map(([X, Z], i) => ({ x, z, X, Z, t: -0.35 * i - 0.2, yaw: Math.atan2(X - x, Z - z) }));
  }
  function leap(l, dt, align) {
    l.t += dt; if (l.t < 0) return;
    const k = Math.min(1, l.t / 1.1), y0 = ground(l.x, l.z), y1 = ground(l.X, l.Z) + 0.12, flap = k < 1 ? 0 : Math.max(0, Math.sin(l.t * 9)) * Math.max(0, 1 - (l.t - 1.1) / 9), gone = Math.max(0, Math.min(1, (l.t - 11) / 1.5));
    q1.setFromAxisAngle(UP, l.yaw + (k < 1 ? 0 : Math.sin(l.t * 3) * 0.4)); if (k < 1) q1.multiply(q2.setFromAxisAngle(v1.set(1, 0, 0), (k - 0.5) * 2)); else q1.multiply(q2.setFromAxisAngle(v1.set(0, 0, 1), 1.45 + flap * 0.4));
    fish?.putMatrix(m4.compose(v1.set(lerp(l.x, l.X, k), lerp(y0, y1, k) + 9 * k * (1 - k) * 0.9 + flap * 0.35 - gone * 0.4, lerp(l.z, l.Z, k)), q1, one.setScalar(0.62)), align, PLAIN);
  }

  return {
    stats: { recs, beasts, stage, get herd() { return herd?.folk.count ?? 0; } },
    update(frame) {
      const S = ctx.sim;
      if (sim !== S || S.tick < read || S.tick >= read + 10) { sim = S; read = S.tick; look(); }
      stamp++;
      stage.begin(); bushes?.begin(); herd?.folk.begin(ctx.camera); // the clock is that of the people
      for (const kind of LOOSE) if (S.count(kind)) for (const e of S.all(kind)) loose(e, frame);
      hand = ctx.hand.visible ? ctx.hand.at ?? ctx.hand : null;
      if (S.count('animal')) for (const a of S.all('animal')) beast(a, frame);
      for (const g of goods) put(thing(g.type, g.v), g.x, g.y, g.z, g.rot, g.s, formOf(ctx.align.at(g.x, g.z)));
      for (const f of flags) { const p = thing('flag_role', f.role); if (p) put(p, f.x, ground(f.x, f.z), f.z, f.rot + 0.12 * Math.sin(frame.time * 0.7), 1, formOf(ctx.align.at(f.x, f.z))); }
      stage.flush(); bushes?.end(); if (leaps.length) { fish ??= new Pool(root, fishModel(), { capacity: 4 }); fish.begin(); for (const l of leaps) leap(l, frame.dt, formOf(ctx.align.at(l.X, l.Z))); fish.end(); leaps = leaps.filter((l) => l.t < 12.5); if (!leaps.length) { fish.begin(); fish.end(); } } herd?.folk.end();
      for (const list of [recs, beasts]) for (const [id, r] of list) if (r.stamp !== stamp) list.delete(id);
    },
    event(e) { if (e.type === 'trifle' && e.way === 'g' && ctx.sim.land === 'cove' && e.id === 'k2') shoal(e.x / 1000, e.z / 1000); if (e.type === 'toy') ctx.world.particles?.emit({ x: e.x / 1000, y: ground(e.x / 1000, e.z / 1000) + 1, z: e.z / 1000, count: 24, colour: ['#ffe08a', '#ff9ab0', '#9fdcff'], spread: 0.9, speed: 1.4, up: 2.4, size: 0.24, life: 1.4, gravity: 2, glow: 0.8, soft: 0.5 }); },
    rebuild() { recs.clear(); beasts.clear(); sim = null; read = -1; },
    dispose() { stage.dispose(); bushes?.dispose(); fish?.dispose(); herd?.folk.dispose(); recs.clear(); beasts.clear(); ctx.scene.remove(root); },
  };
}
