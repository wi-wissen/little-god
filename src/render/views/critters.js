// The animals of the villages: hens, cat, dog, donkey … Only in the picture: the simulation is read, never changed, and the hand cannot grab
// them, so a tap reaches what lies below. Who lives where: ../critters/cast.js; what is in the way: ../critters/ground.js.
//
// Scenes of other views borrow one:
//   const dog = ctx.world.critters.borrow('dog', x, z, 25);      // the nearest free one within 25 m, or null
//   dog.go(x, z, true);  dog.arrived;                            // walks there, or runs; goes round houses
//   dog.play('eat', 4);                                          // clip for seconds: stand, eat, rest, quirk
//   dog.look([x, y, z]);  dog.face(yaw);  dog.at → { x, y, z, yaw }
//   dog.free();                                                  // goes home by itself; a loan ends anyway LOAN seconds after the last call

import * as T from 'three';
import { PEOPLE } from '../../sim/data/people.js';
import { clamp, ss } from '../kit/random.js';
import { source } from '../modelSource.js';
import { AnimalCrowd, animalStride, bring, glide, KINDS_OF_ANIMALS, there, towardsHand } from '../models/folk/animals/index.js';
import { BODY, castOf, numberOf } from '../critters/cast.js';
import { Ground, isDark, outOf, roofTop } from '../critters/ground.js';

const { abs, atan2, cos, hypot, PI, sin } = Math, TURN = PI / 2048, LENS = 1 / Math.tan((20 * PI) / 180);
/** Metres up to which they are drawn; within ALIVE metres of the camera a town has its animals */
const FAR = { low: 70, medium: 95, high: 130 }, ALIVE = 190, LOAN = 20;
/** How wide each one roams, metres */
const ROAM = { farm: 6, tavern: 9, store: 5, centre: 5, home: 14, pasture: 9, rock: 5, shore: 7, meadow: 8, roof: 0 };
/** Shares of walking, eating and resting among what they do next; the rest is standing */
const HABIT = { cat: [0.35, 0, 0.35], dog: [0.5, 0.05, 0.2], cow: [0.2, 0.6, 0.12], horse: [0.25, 0.55, 0], donkey: [0.2, 0.4, 0.05], goat: [0.35, 0.4, 0.1], pig: [0.3, 0.45, 0.15], turtle: [0.4, 0.35, 0.15], rabbit: [0.35, 0.45, 0.1], stork: [0, 0, 0.1], gull: [0.4, 0.15, 0.1] }, PECKS = [0.4, 0.45, 0.03];
const HOMES = ['villa', 'cottage', 'house', 'hut', 'manor', 'highrise'], ROOFS = ['temple', 'university', 'manor', 'cottage', 'villa', 'house'];
/** Buildings of each haunt, the best first */
const PLACES = { farm: ['granary', 'storehouse', 'field', ...HOMES], tavern: ['tavern', 'potteryMarket', ...HOMES], store: ['storehouse', 'sawmill', 'plantMarket', 'centre'], centre: ['centre', 'temple'], home: ['centre', ...HOMES], pasture: ['field'], roof: ROOFS };
/** Whose company it keeps */
const FLOCK = { rooster: 'hen' };
const wrap = (a) => a - Math.round(a / (PI * 2)) * PI * 2;

export function createCritters(ctx, models = source) {
  const root = new T.Group(), { tier } = ctx.quality, far = FAR[tier] ?? FAR.low, crowd = new AnimalCrowd(root, { shadow: ctx.quality.shadows !== false, close: tier === 'low' ? 0 : undefined });
  root.name = 'critters'; ctx.scene.add(root);
  const land = new Ground(), towns = new Map(), frustum = new T.Frustum(), m4 = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 3.5), strides = new Map(), palm = [0, 0, 0], eye = [0, 0, 0];
  let sim = null, tick = -1, still = 0, night = false, wet = false, hand = null, kids = [], all = [], drawn = 0;

  const rnd = (r) => (r.s = (r.s * 16807) % 2147483647) / 2147483647;
  const stride = (r, clip) => { const k = `${r.type}|${clip}`; if (!strides.has(k)) strides.set(k, animalStride(r.type, clip)); return strides.get(k) * r.size; };
  const crowdedAt = (r, x, z) => all.some((o) => o !== r && ((hypot(o.x - x, o.z - z) < o.body + r.body + 0.1) || (o.moves && hypot(o.gx - x, o.gz - z) < o.body + r.body + 0.1)));

  /** Rocks a goat likes */
  const rocksOf = (t) => ctx.sim.near(t.x, t.z, 55000, 'rock').filter((e) => !e.fly && e.heldBy === undefined && (e.size ?? 0) > 700);
  function placesOf(t) {
    const own = land.list.filter((b) => b.town === t.id && !b.site), near = (types) => types.flatMap((type) => own.filter((b) => b.type === type));
    const at = {}; for (const k in PLACES) at[k] = near(PLACES[k]);
    return { own, at, shore: land.shore(t.x / 1000, t.z / 1000, 95), rocks: rocksOf(t) };
  }

  /** Middle of the ground it roams. null: no room */
  function homeOf(r, t, p) {
    const pick = (list) => list[r.s % Math.min(list.length, 3)], body = r.body, X = t.x / 1000, Z = t.z / 1000;
    if (r.haunt === 'shore') return pick(p.shore) ?? null;
    if (r.haunt === 'rock' && p.rocks.length) { const e = pick(p.rocks); return land.beside(e.x / 1000, e.z / 1000, body, 9); }
    if (r.haunt === 'meadow' || r.haunt === 'rock') { for (let i = 0; i < 14; i++) { const a = rnd(r) * PI * 2, d = 26 + rnd(r) * 26, x = X + sin(a) * d, z = Z + cos(a) * d; if (land.free(x, z, body + 1) && !land.road(x, z)) return [x, z]; } return null; }
    const b = r.haunt === 'centre' ? p.at.centre[0] : pick(p.at[r.haunt]); if (!b) return null;
    r.b = b; const a = rnd(r) * 2 - 1, [x, z] = r.haunt === 'pasture' ? outOf(b, (rnd(r) < 0.5 ? -1 : 1) * (b.w / 2000 + 4), a * (b.d / 2000)) : outOf(b, a * (b.w / 2000 + 1), b.d / 2000 + 2 + rnd(r) * 2);
    return land.beside(x, z, body, 14);
  }

  /** Stands on the roof as soon as the model is there */
  function perch(r) {
    const b = r.b, model = b && models.ready?.(b.type, ctx.sim.get(b.town)?.people, 0), top = model && roofTop(model); if (!top) { r.up = null; return; }
    const [x, z] = outOf(b, top.x, top.z); r.x = r.lx = x; r.z = r.lz = z; r.up = { y: b.y ?? ctx.sim.terrain.heightAt(b.x, b.z) / 1000, top };
  }

  function make(t) {
    const p = placesOf(t), has = (haunt) => (haunt === 'shore' ? p.shore.length > 0 : haunt === 'rock' || haunt === 'meadow' ? true : p.at[haunt].length > 0), before = towns.get(t.id)?.list ?? [], list = [];
    // A town with few houses has few animals
    const some = Math.round(6 + p.own.length * 1.3);
    for (const c of castOf(String(ctx.sim.land), t, tier in FAR ? tier : 'low', has).slice(0, Math.max(4, some))) {
      const old = before.find((r) => r.key === c.key), kind = KINDS_OF_ANIMALS[c.type];
      const r = old ?? { ...c, s: c.seed, k: (c.seed % 1000) / 1000, size: kind.sizes[c.variant], body: BODY[c.type], shy: kind.shy, town: t.id, x: 0, z: 0, lx: 0, lz: 0, gx: 0, gz: 0, home: null, b: null, up: null, yaw: 0, moves: false, run: false, act: 'stand', until: 0, late: 0, turns: 0, side: 1, ox: 0, oz: 0, turn: 0, look: null, loan: null, asleep: false, wetted: false, chase: 0, tired: 0, way: null };
      if (old && (!old.b || land.list.includes(old.b)) && (r.up || land.free(r.x, r.z, r.body * 0.5))) { list.push(r); continue; }
      r.b = null; r.s = numberOf(`${ctx.sim.land}|${t.id}|${FLOCK[r.type] ?? r.type}`); r.home = homeOf(r, t, p); r.s = c.seed; r.up = null; r.moves = false; // a flock has one home
      if (!r.home) continue;
      const a = rnd(r) * PI * 2, d = rnd(r) * ROAM[r.haunt] * 0.6; [r.x, r.z] = land.beside(r.home[0] + sin(a) * d, r.home[1] + cos(a) * d, r.body, 4, (x, z) => list.some((o) => hypot(o.x - x, o.z - z) < o.body + r.body + 0.15)) ?? r.home;
      r.lx = r.x; r.lz = r.z; r.yaw = rnd(r) * PI * 2; if (r.haunt === 'roof') perch(r);
      list.push(r);
    }
    towns.set(t.id, { list });
  }

  const head = (r, x, z, run) => { r.gx = x; r.gz = z; r.run = run; r.moves = true; r.late = hypot(x - r.x, z - r.z) / (stride(r, 'walk') * 0.8) + 4; };
  /** Round the houses if need be. @returns {boolean} is there a way? */
  function goTo(r, x, z, run = false) { const way = land.way(r.x, r.z, x, z, r.body * 0.85); if (!way) return false; r.way = way; const [gx, gz] = way.shift(); head(r, gx, gz, run); return true; }
  /** Dry and hidden place at the nearest wall */
  function shelter(r) {
    let best = null, near = 45;
    for (const { b } of land.rects) { if (b.site || b.type === 'field' || b.w < 5000 || b.d < 5000) continue; const d = hypot(b.x / 1000 - r.x, b.z / 1000 - r.z); if (d < near) { near = d; best = b; } }
    if (!best) return null;
    const list = [...land.eaves(best, r.body)], n = list.length, from = r.seed % (n || 1);
    for (let i = 0; i < n; i++) { const q = list[(from + i) % n]; if (land.free(q[0], q[1], r.body) && !crowdedAt(r, q[0], q[1])) return q; }
    return null;
  }

  /** What it does next */
  function decide(r, now) {
    r.look = null;
    const hide = night || wet;
    if (r.up) { r.act = night ? 'rest' : 'stand'; r.until = now + 5 + rnd(r) * 6; return; }
    if (r.haunt === 'roof') perch(r);
    if (hide && r.type !== 'gull' && r.type !== 'turtle') {
      if (!r.wetted) { r.wetted = true; const q = shelter(r); if (q && goTo(r, q[0], q[1], wet || hypot(q[0] - r.x, q[1] - r.z) > 8)) return; }
      r.act = night ? 'rest' : 'stand'; r.until = now + 4 + rnd(r) * 4; return;
    }
    if (!hide) r.wetted = false;
    if (night) { r.act = 'rest'; r.until = now + 6; return; }
    if (r.type === 'dog' && now > r.tired) { const kid = friend(r); if (kid) { r.chase = kid; r.tired = now + 22; r.until = now; return; } }
    const [walk, eat, rest] = HABIT[r.type] ?? PECKS, q = rnd(r); r.until = now + 3 + rnd(r) * 6;
    if (q < walk || land.road(r.x, r.z) || hypot(r.x - r.home[0], r.z - r.home[1]) > ROAM[r.haunt] * 1.5) {
      for (let i = 0; i < 6; i++) { const a = rnd(r) * PI * 2, d = Math.sqrt(rnd(r)) * ROAM[r.haunt], x = r.home[0] + sin(a) * d, z = r.home[1] + cos(a) * d; if (!land.road(x, z) && land.free(x, z, r.body) && !crowdedAt(r, x, z) && goTo(r, x, z)) return; }
      r.act = 'stand';
    } else { r.act = q < walk + eat ? 'eat' : q < walk + eat + rest ? 'rest' : 'stand'; if (r.act === 'rest') r.until += 12; }
  }
  /** A child outside, near the dog */
  function friend(r) { let best = 0, near = 22; for (const p of kids) { const d = hypot(p.x / 1000 - r.x, p.z / 1000 - r.z); if (d < near) { near = d; best = p.id; } } return best; }

  function chase(r, frame, now) {
    const p = ctx.sim.get(r.chase), at = p && !p.door && p.heldBy === undefined ? frame.pos(p.id) : null;
    if (!at || now > r.tired || night || wet || hypot(at.x - r.home[0], at.z - r.home[1]) > 40) { r.chase = 0; r.moves = false; r.tired = now + 14 + rnd(r) * 15; r.until = now; return; }
    const d = hypot(at.x - r.x, at.z - r.z); r.look = [at.x, at.y + 0.9, at.z];
    if (d > (r.moves ? 1.5 : 2.4)) { r.way = null; head(r, at.x, at.z, d > 3.5); } else { r.moves = false; r.act = rnd(r) < 0.004 ? 'quirk' : r.act === 'quirk' ? 'quirk' : 'stand'; }
  }

  /** One step towards the goal, round what is in the way */
  function step(r, dt) {
    const dx = r.gx - r.x, dz = r.gz - r.z, d = hypot(dx, dz); r.late -= dt;
    if (d < 0.12 && r.way?.length) { const [x, z] = r.way.shift(); head(r, x, z, r.run); return; }
    if (d < 0.12 || r.late < 0) { r.moves = false; r.until = 0; return; }
    const way = Math.min(d, stride(r, r.run ? 'run' : 'walk') * (r.run ? 2 : 1) * dt), goal = atan2(dx, dz), look = Math.min(d, way + 0.35), stuck = !land.free(r.x, r.z, r.body * 0.8);
    for (const a of [0, 0.45, 0.9, 1.4, 1.9, -0.45, -0.9, -1.4, -1.9]) {
      const to = goal + a * r.side, x = r.x + sin(to) * look, z = r.z + cos(to) * look;
      if (!stuck && !land.free(x, z, r.body * 0.8)) continue;
      if (a < 0) r.side = -r.side;
      const turn = wrap(to - r.yaw); r.yaw += turn * Math.min(1, dt * 7);
      const go = way * clamp(1.3 - abs(turn) * 0.8, 0.15, 1); r.x += sin(to) * go; r.z += cos(to) * go; return;
    }
    r.moves = false; r.until = 0;
  }

  function live(r, frame, dt) {
    const now = frame.time, { loan } = r;
    if (loan) {
      if (now > loan.until) { loan.over = true; r.loan = null; r.until = now; }
      else { if (r.moves) step(r, dt); else { r.act = now < loan.ends ? loan.act : 'stand'; if (loan.yaw !== null) r.yaw += wrap(loan.yaw - r.yaw) * Math.min(1, dt * 6); } r.look = loan.look; return; }
    }
    if ((night || wet) && !r.wetted && !r.chase) { r.moves = false; r.until = Math.min(r.until, now + r.k * 3); }
    if (!night && !wet && r.wetted) { r.wetted = false; r.until = Math.min(r.until, now + r.k * 6); }
    if (r.chase) chase(r, frame, now);
    if (r.moves) step(r, dt); else if (!r.chase && now >= r.until) decide(r, now);
  }

  function draw(r, frame, dt, d) {
    const free = !r.loan && !r.moves && !r.chase && r.act !== 'rest'; let goal = null, y = land.height(r.x, r.z); const align = ctx.align.at(r.x, r.z);
    if (r.up) y = r.up.y + r.up.top.y + r.up.top.evil * (1 - ss(0.15, 0.75, align)) - 0.02;
    if (hand && free && !night) {
      palm[0] = eye[0] = hand.x; palm[2] = eye[2] = hand.z; palm[1] = hand.y - y; eye[1] = hand.y;
      goal = towardsHand({ x: r.x, z: r.z, rot: r.yaw, seed: r.k, shy: r.shy }, palm, align); if (goal.near <= 0) goal = null; else if (r.up) goal = { ...goal, step: [0, 0], action: null };
    }
    // Whole way free, not only its end
    glide(r, goal, dt, (x, z) => land.free(r.x + x, r.z + z, r.body * 0.8) && land.free(r.x + x / 2, r.z + z / 2, r.body * 0.8));
    const x = r.x + r.ox, z = r.z + r.oz, way = hypot(x - r.lx, z - r.lz), pace = dt > 0 ? way / dt : 0; r.lx = x; r.lz = z;
    if (!r.up && (r.ox || r.oz)) y = land.height(x, z);
    const slow = stride(r, 'walk'), moving = way < 2 && pace > slow * 0.2; let action = r.moves ? (moving ? (r.run ? 'run' : 'walk') : 'stand') : r.act;
    if (free) { if (moving) action = pace > slow * 1.5 ? 'run' : 'walk'; else if (goal?.action === 'quirk') action = 'quirk'; else if (goal && goal.near > 0.3) action = 'stand'; }
    const go = action === 'walk' || action === 'run'; if (go && way < 2) r.turns = (r.turns + way / stride(r, action)) % 1;
    r.shown = action; r.y = y;
    if (d > far) return;
    ball.center.set(x, y + 0.5, z); if (!frustum.intersectsSphere(ball)) return;
    drawn++;
    crowd.put(x, y, z, r.yaw + r.turn, 1, align, { type: r.type, id: r.key, variant: r.variant, action, phase: go ? r.turns : r.k, speed: go ? 0 : 1, seed: r.k, look: goal?.look ? eye : r.look ?? undefined });
  }

  function sync(S) {
    const changed = land.read(S), { x, z } = ctx.camera.position; let fresh = changed;
    for (const id of towns.keys()) if (S.get(id)?.kind !== 'town') towns.delete(id);
    for (const t of S.list('town')) { const close = hypot(t.x / 1000 - x, t.z / 1000 - z) < ALIVE, known = towns.get(t.id); if (close && (!known || changed)) { make(t); fresh = true; } else if (known && !close && hypot(t.x / 1000 - x, t.z / 1000 - z) > ALIVE + 30) { towns.delete(t.id); fresh = true; } }
    if (fresh) all = [...towns.values()].flatMap((t) => t.list);
    kids = all.length ? S.list('person').filter((p) => !p.door && S.tick - (p.born ?? 0) < PEOPLE.adultAt && towns.has(p.town)) : [];
  }

  const api = ctx.world.critters = {
    /** @param {string} type @param {number} x @param {number} z @param {number} [r] metres @returns {any} handle, or null: none is free */
    borrow(type, x, z, r = 25) {
      let best = null, near = r; for (const o of all) { const d = hypot(o.x - x, o.z - z); if (o.type === type && !o.loan && !o.up && o.haunt !== 'roof' && d < near) { near = d; best = o; } }
      if (!best) return null;
      const o = best, loan = o.loan = { until: 0, act: 'stand', ends: 0, look: null, yaw: null, over: false }, now = () => clock, call = (f) => (...a) => { if (loan.over) return false; loan.until = now() + LOAN; f(...a); return true; };
      loan.until = now() + LOAN; o.moves = false; o.chase = 0; o.wetted = false;
      return {
        type, id: o.key, get at() { return { x: o.x + o.ox, y: o.y ?? land.height(o.x, o.z), z: o.z + o.oz, yaw: wrap(o.yaw + o.turn) }; }, get arrived() { return !o.moves; }, get over() { return loan.over; },
        go: call((gx, gz, run = false) => { loan.yaw = null; if (!goTo(o, gx, gz, run)) { o.way = null; head(o, gx, gz, run); } }),
        play: call((act, seconds = 3) => { loan.act = act; loan.ends = now() + seconds; o.moves = false; loan.until = loan.ends + LOAN; }),
        look: call((p) => { loan.look = p; }), face: call((yaw) => { loan.yaw = yaw; }),
        free: () => { if (!loan.over) { loan.over = true; if (o.loan === loan) { o.loan = null; o.look = null; o.moves = false; o.until = 0; } } },
      };
    },
  };
  let clock = 0;

  return {
    get stats() { return { all, drawn, towns, crowd, land }; },
    update(frame) {
      if (!there()) { bring(); return; } // they come a moment after the first picture
      const S = ctx.sim, { camera } = ctx; clock = frame.time;
      if (sim !== S) { sim = S; towns.clear(); all = []; tick = -1; }
      // In a paused game nobody walks
      still = S.tick === tick ? still + frame.dt : 0; const dt = still > 0.5 ? 0 : Math.min(frame.dt, 0.2);
      if (S.tick !== tick) { if (tick < 0 || S.tick < tick || S.tick - tick > 20 || Math.floor(S.tick / 5) !== Math.floor(tick / 5)) sync(S); tick = S.tick; }
      night = isDark(S); const rain = ctx.world.mood?.rain ?? 0; wet = wet ? rain > 0.2 : rain > 0.4;
      hand = ctx.hand.visible ? ctx.hand.at ?? ctx.hand : null; drawn = 0;
      camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const e = camera.position; crowd.begin([e.x, e.y, e.z], camera.projectionMatrix.elements[5] / LENS);
      for (const r of all) { const d = hypot(r.x - e.x, r.z - e.z); if (dt) live(r, frame, dt); draw(r, frame, dt, d); }
      crowd.end();
    },
    rebuild() { sim = null; },
    dispose() { crowd.dispose(); ctx.scene.remove(root); if (ctx.world.critters === api) delete ctx.world.critters; towns.clear(); all = []; },
  };
}
