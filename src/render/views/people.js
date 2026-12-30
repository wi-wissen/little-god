// All people: the delivered crowd (models/folk), else placeholders in two draw calls (near and far). The pose is made in the
// vertex shader; here are place, direction, step, mood and what the acts of the simulation look like.

import * as T from 'three';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { PEOPLE, YEAR } from '../../sim/data/people.js';
import { onRoad, walkable } from '../../sim/nav.js';
import { isOpenType } from '../../sim/navgrid.js';
import { airOf, letGo } from '../inHand.js';
import { clamp, lerp, seeded, ss } from '../kit/random.js';
import { person, source } from '../modelSource.js';
import { ADVISORS } from '../near/advisorActs.js';
import { missionAdvisors } from '../near/advisorRoles.js';
import { CAST } from '../near/cast.js';
import { createFar } from '../near/far.js';
import { Apart } from '../near/apart.js';
import { createNear } from '../near/index.js';
import { alongWalls, underTree } from '../near/shelter.js';
import { yieldAs, yielding } from '../near/gestures.js';
import { EVENING, carries, crowdLantern } from '../near/lanterns.js';
import { FIXED } from '../near/speakers.js';
import { createBadges } from '../town/badges.js';
import { createCrossFade } from '../town/crossFade.js';
import { ANIMS, ITEMS, JOB_SASH, folkDepth, folkMaterial, folkUniforms } from '../town/folkMaterial.js';
import { uniforms as townUniforms } from '../town/material.js';
import { TownPool } from '../town/pool.js';
import { walkway } from '../town/walkway.js';

/** Rise per metre up to which people stand about for a small scene */
const STEEP = 0.12;
const TURN = Math.PI / 2048, EXTRA = { aAnim: 4, aLook: 4 }, FAR = { low: 38, medium: 60, high: 85 }, STRIDE = (Math.PI * 2) / 1.45, FADE = 0.28;
const ID = Object.fromEntries(ANIMS.map((n, i) => [n, i])), TOOL = { [ID.chop]: ITEMS.axe, [ID.mine]: ITEMS.pick, [ID.dig]: ITEMS.hoe, [ID.hammer]: ITEMS.hammer };
ID.fight = ID.chop; ID.shoot = ID.wave; // placeholders have no poses of their own for these
const MOVES = new Set([ID.walk, ID.carry, ID.flee]);
/** Clothes by people: men and women choose from the same cloth */
const CLOTHES = Object.fromEntries(Object.entries({
  lindra: ['#f1e6cf', '#4f86b8', '#c8693f', '#e3b04b', '#7fa3a8', '#efd9b4', '#a8455a', '#6d8f5a'],
  fjell: ['#5f8a55', '#8a6a48', '#c9b28a', '#4d6f78', '#a3543a', '#d9cdb4', '#6d6a4a', '#7a8f9e'],
  seidin: ['#c7453a', '#f5efe2', '#e8a7b4', '#3d6f7c', '#d9a441', '#8fae8a', '#5c4a78', '#f0c9b0'],
  kambara: ['#30357d', '#df9539', '#fbebc5', '#a8402e', '#384997', '#dfa64e', '#27898e', '#774052'],
  ash: ['#d08a35', '#5c4a44', '#b8483a', '#cbb79a', '#3f6b62', '#8a4f6a', '#e0c070', '#6e6460'],
}).map(([k, v]) => [k, v.map((c) => new T.Color(c))]));
/** Colour of the gem over people of the story (town/folkMaterial.js) */
const NAMED = 8;
const DEAD = new T.Color('#a8a49c');
const q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(1, 0, 0), m4 = new T.Matrix4(), frustum = new T.Frustum(), ball = new T.Sphere(new T.Vector3(), 2.2);
/** Actions of the delivered people for ours (types.js); what is missing keeps its name. */
const ACTION = { stand: 'idle', carry: 'walk', dig: 'harvest', hammer: 'work', eat: 'sit' };
const LOAD = { wood: 'log', ore: 'sack', food: 'bundle' }, ARMS = { bow: 'archer', catapult: 'crew' };
/** Metres (at 40° field of view) up to which people are drawn in full, and up to which they cast shadows */
const NEAR = { low: 24, medium: 32, high: 42 }, SHADOW = { low: 0, medium: 60, high: 90 };
/** Named figures of the story keep one look: type (Mira grows up with the lands), variant of the clothes, size */
export const FIGURES = {
  // speakers: from afar the same sex and age as the person they are near (near/speakers.js)
  ...Object.fromEntries(Object.entries(FIXED).map(([name, person]) => { const [, sex, stage] = CAST[person], old = stage === 'elder'; return [name, { type: old ? 'elder' : sex ? 'woman' : 'man', variant: old ? sex : 2, scale: sex ? 0.97 : 1 }]; })),
  flaum: { type: 'woman', variant: 0, scale: 1 }, russ: { type: 'woman', variant: 1, scale: 1 },
  mira: { variant: 3, scale: 1.04 }, oda: { type: 'elder', variant: 1, scale: 0.94 }, bero: { type: 'man', variant: 2, scale: 1.13 }
};
const BATTLE = new Set(['fight', 'shoot']);
const LOADED = new Set(['walk', 'idle']), GAIT = new Set(['walk', 'run', 'flee', 'march']);

const share = (id) => (Math.imul(id ^ (id >>> 5), 2654435761) >>> 0) / 4294967296;

/** What somebody looks like for the delivered crowd. young: 1 new-born … 0 grown up; size: length of a child model / man */
export function guise(p, young, elder, k, arm) {
  const figure = p.named && FIGURES[p.named];
  if (figure) { const g = guise({ ...p, named: '' }, young, elder, 0.5, arm); return { type: figure.type ?? g.type, scale: figure.type ? figure.scale : g.scale * figure.scale }; }
  if (p.job === 'soldier') return { type: ARMS[arm] ?? 'swordsman', scale: 1 };
  if (young > 0.2) return { type: 'child', scale: lerp(1.22, 0.74, (young - 0.2) / 0.8) };
  const scale = lerp(1, 0.8, young * 5) * (0.97 + 0.06 * k) * (p.sex ? 0.97 : 1);
  return { type: elder ? 'elder' : p.disciple && p.job === 'worshipper' ? 'priest' : p.sex ? 'woman' : 'man', scale };
}
/** Flat on the ground; a soldier who gives up is 'down' as well for the simulation, but he kneels and raises his hands */
export const liesFlat = (p) => p.act === 'down' && p.anim !== 'yield';
/** Action of the delivered crowd. a: our anim; still: stands on the spot */
export function actionOf(p, a, good, clock = 0) {
  if (a === 'struggle') return 'held';
  if (a === 'tumble') return 'fly';
  if (BATTLE.has(p.anim) && a !== 'walk') return p.anim;
  if (p.act === 'search') return a === 'walk' ? 'run' : 'search';
  if ((p.act === 'doze' || p.act === 'freeze') && a === 'stand') return p.act;
  if (p.act === 'quarrel' || p.act === 'scold') return a !== 'stand' ? ACTION[a] ?? a : p.act === 'scold' || Math.floor(clock / 4) % 2 === (p.sex ? 1 : 0) ? 'scold' : 'idle'; // one after the other
  if ((p.act === 'paint' || p.act === 'wave') && a === 'stand') return p.act;
  if (p.act === 'hide') return 'cower'; // behind a bush (systems/trifles.js)
  if (p.anim === 'yield' && a === 'stand') return 'yield'; // gives up and lays the weapon down (near/gestures.js, views/laidArms.js)
  if (a === 'kneel') return good ? 'pray' : 'cower';
  if (a === 'stand') return p.act === 'flee' ? 'cower' : p.act === 'chat' && p.step ? 'talk' : p.act === 'sit' && p.step ? 'sit' : p.act === 'fight' || p.act === 'shoot' ? p.act : 'idle';
  if (a === 'walk') return p.job === 'soldier' ? 'march' : p.act === 'play' || p.act === 'follow' ? 'run' : 'walk';
  return ACTION[a] ?? a;
}

const PLAIN = new Set(['idle', 'walk', 'sit', 'run']);
/** Face where the act or the mood says more than the action does; undefined: as the action has it. */
export function feelingOf(p, action) {
  if (!PLAIN.has(action)) return undefined;
  if (p.act === 'flee') return 'frightened';
  if (p.act === 'play' || p.act === 'wave') return 'laughing';
  if (p.job === 'soldier') return 'proud';
  return p.mood < 35 ? 'calm' : undefined;
}
/** The small animals of the design, once they are there: they play in the scenes (near/scenes.js) */
const isAnimal = /** @type {any} */ (Object.values(import.meta.glob('../models/folk/animals/index.js', { eager: true }))[0])?.isAnimal ?? (() => false);
/** Metres within which people look at the hand and at the creature */
const LOOK = { hand: 22, creature: 30 };

/** Finest model of the crowd: born long enough and close enough to be drawn alone (folk/instances.js settle) */
const finest = (folk, o, d) => { const f = folk.fine?.get(`${o.type}|${o.people}`); return !!f && folk.frame - f.born >= 16 && d < folk.close - 1; };

/** @param {any} ctx @param {{ crowd: Function }} [models] @param {typeof createNear | null} [people] those from near (../near) @param {typeof createFar} [distant] and from afar */
export function createPeople(ctx, models = source, people = createNear, distant = createFar) {
  const root = new T.Group(), many = models.crowd(root, { far: NEAR[ctx.quality.tier] ?? 28, shadow: ctx.quality.shadows !== false }), badges = many ? createBadges(root) : null, fade = many ? createCrossFade(many, SHADOW[ctx.quality.tier] ?? 60) : null, later = [], near = many?.folk.meshes ? people?.(ctx, root, { beast: isAnimal, free: (x, z) => walkable(ctx.sim, Math.round(x * 1000), Math.round(z * 1000)), room, cover, road: (x, z) => onRoad(ctx.sim, Math.round(x * 1000), Math.round(z * 1000)) }) ?? null : null;
  const far = near ? distant(root, { tier: ctx.quality.tier, shadow: ctx.quality.shadows !== false, shadowFar: SHADOW[ctx.quality.tier] ?? 60 }) : null;
  const pools = many ? [] : ['near', 'far'].map((k) => new TownPool(root, { parts: [{ geometry: person(/** @type {any} */ (k)).parts[0].geometry, material: folkMaterial() }] }, { extra: EXTRA, depth: folkDepth, capacity: 64, shadow: k === 'near' }));
  /** Level ground and no field, meadow or graveyard: one can walk there, but plants, hedges and stones stand in the way of a small scene. */
  function room(x, z) {
    const X = Math.round(x * 1000), Z = Math.round(z * 1000); if (!walkable(ctx.sim, X, Z)) return false;
    const high = (dx, dz) => ctx.sim.terrain.heightAt(X + dx, Z + dz); if (Math.hypot(high(700, 0) - high(-700, 0), high(0, 700) - high(0, -700)) > STEEP * 1400) return false;
    return !ctx.sim.near(X, Z, 30000, 'building').some((b) => { if (!isOpenType(b.type)) return false; const s = Math.sin(b.rot * TURN), c = Math.cos(b.rot * TURN), dx = X - b.x, dz = Z - b.z; return Math.abs(dx * c - dz * s) < b.w / 2 + 700 && Math.abs(dz * c + dx * s) < b.d / 2 + 700; });
  }
  /** Places near by where the rain or the sun does not get, for near/shelter.js */
  function cover(x, z, shade) {
    const S = ctx.sim, X = Math.round(x * 1000), Z = Math.round(z * 1000), sun = shade ? ctx.world.mood?.sunDir ?? null : null, out = [];
    for (const b of S.near(X, Z, 14000, 'building')) if (!isOpenType(b.type) && !b.site && (BUILDINGS[b.type]?.h ?? 0) >= 4000) out.push(...alongWalls({ x: b.x / 1000, z: b.z / 1000, w: b.w / 1000, d: b.d / 1000, yaw: b.rot * TURN, h: BUILDINGS[b.type].h / 1000 }, sun));
    for (const t of S.near(X, Z, 8000, 'tree')) if (t.size > 550 && t.heldBy === undefined && !t.fly) out.push(...underTree({ x: t.x / 1000, z: t.z / 1000, size: t.size / 1000 }, sun));
    return out.filter((s) => walkable(S, Math.round(s.x * 1000), Math.round(s.z * 1000)));
  }
  const advisors = missionAdvisors(ctx, root);
  root.name = 'people';
  ctx.scene.add(root);
  const groundAt = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000, recs = new Map();
  const { rnd } = seeded(31);
  let list = [], tick = -1, sim = null, still = 1, clock = 0, stamp = 0, waiting = 0;

  /** Beside the place of the simulation: not into a house, nor into water, rock or tree. Who stands at an altar or in a field, where nobody else walks, stays outside of houses only. */
  const outside = (x, z) => { const X = Math.round(x * 1000), Z = Math.round(z * 1000); return !ctx.sim.near(X, Z, 30000, 'building').some((b) => { if (isOpenType(b.type)) return false; const s = Math.sin(b.rot * TURN), c = Math.cos(b.rot * TURN), dx = X - b.x, dz = Z - b.z; return Math.abs(dx * c - dz * s) < b.w / 2 + 150 && Math.abs(dz * c + dx * s) < b.d / 2 + 150; }); };
  const walks = (x, z) => walkable(ctx.sim, Math.round(x * 1000), Math.round(z * 1000)), apart = many ? new Apart((x, z, from) => outside(x, z) && (walks(x, z) || !walks(from.x, from.z))) : null;
  const asideOf = (p) => ({ id: p.id, x: p.x / 1000, z: p.z / 1000, may: p.job !== 'soldier' && !p.on && !p.fly && p.heldBy === undefined && p.act !== 'down' && p.act !== 'flee' });

  /** What changes only with the steps of the simulation. */
  function sync(first) {
    const S = ctx.sim;
    stamp++; list = [];
    const present = new Set();
    const child = PEOPLE.adultAt, old = PEOPLE.oldAt, home = S.gods[ctx.god ?? 0]?.people ?? 'lindra';
    for (const kind of ['person', 'corpse']) for (const p of S.all(kind)) {
      let r = recs.get(p.id);
      if (!r) {
        const k = share(p.id), dress = CLOTHES[S.get(p.town)?.people ?? p.folk] ?? CLOTHES.lindra;
        r = { id: p.id, k, colour: kind === 'corpse' ? DEAD : dress[Math.floor(share(p.id * 3 + 1) * dress.length)].clone().multiplyScalar(0.85 + 0.3 * share(p.id * 7)), yaw: p.rot * TURN, now: ID.stand, was: ID.stand, blend: 1, phase: k * 6.28, x: NaN, z: NaN, speed: 0, lie: kind === 'corpse' ? 1 : 0, up: 0, wall: null, spin: 0, q: new T.Quaternion(), hidden: false, dead: kind === 'corpse', turns: k, variant: Math.floor(share(p.id * 3 + 1) * 4), people: S.get(p.town)?.people ?? p.folk ?? (p.extra ? S.nearest(p.x, p.z, 90000, 'town')?.people : undefined) ?? home, type: p.sex ? 'woman' : 'man', scale: 1, job: 0 };
        // The dead stay who they were: the one who vanished at this place
        if (r.dead) { r.years = 30; for (const o of recs.values()) if (!o.dead && o.stamp !== stamp && o.p?.x === p.x && o.p?.z === p.z) { for (const k of ['k', 'type', 'variant', 'people', 'years']) r[k] = o[k] ?? r[k]; r.soul = near?.soul(o) ?? null; r.metres = r.soul ? near.metres(o, r.soul) : 0; r.scale = o.scale; r.yaw = o.yaw; break; } }
        recs.set(p.id, r);
      }
      r.p = p; r.stamp = stamp;
      r.advisor = !r.dead && !p.extra && ADVISORS.includes(p.named) ? p.named : '';
      if (r.advisor) { present.add(r.advisor); advisors.add(r.advisor); }
      if (r.dead) { r.size = 1; r.age = 0; r.sash = 0; } else {
        const age = Math.max(0, S.tick - (p.born ?? 0)), young = clamp(1 - age / child);
        r.years = age / YEAR; r.size = lerp(1, 0.44, young ** 0.8) * (0.95 + 0.1 * r.k) * (p.sex ? 0.955 : 1); r.age = young > 0 ? -young : ss(old - 12 * (child / 18), old, age);
        r.wall = p.on ? S.get(p.wall) : null;
        r.sash = p.extra ? 0 : p.named ? NAMED : p.disciple ? JOB_SASH[p.job] ?? 1 : 0;
        if (many) { const troop = S.get(p.platoon), g = guise(p, young, age > old, r.k, troop?.arm); r.rank = troop?.level; r.type = g.type; r.scale = g.scale; r.size = g.scale * many.tall(g.type); if (p.named) r.variant = FIGURES[p.named]?.variant ?? r.variant; }
        if (r.type === 'priest' && !p.named) r.variant = (r.variant & 2) | (p.sex ? 1 : 0); // odd ones are the priestesses
      }
      // Indoors one step longer visible, so that nobody vanishes before the door
      r.hidden = !!p.door && (first || r.inside === true); r.inside = !!p.door;
      list.push(r);
    }
    advisors.clear(present);
    apart?.step(list.filter((r) => !r.dead && !r.p.door).map((r) => asideOf(r.p)), first);
    if (recs.size > list.length) for (const r of recs.values()) if (r.stamp !== stamp) recs.delete(r.id);
  }

  function animOf(r, held, fly) {
    const { p } = r;
    if (r.dead) return ID.sleep;
    if (held) return ID.struggle;
    if (fly) return ID.tumble;
    if (liesFlat(p)) return ID.sleep;
    let a = ID[p.anim] ?? ID.stand;
    if (MOVES.has(a) ? r.speed < 0.12 : false) a = p.carry && a === ID.carry ? ID.carry : ID.stand;
    else if (a === ID.stand && r.speed > 0.35) a = p.carry ? ID.carry : ID.walk;
    return a;
  }

  function write(r, pos, frame) {
    const { p } = r, { dt } = frame, air = airOf(ctx.hand, p), held = !r.dead && air === 'held', fly = r.dead ? !!p.fly : air === 'fly';
    // In a small scene the picture stands a few steps beside its citizen
    const role = r.advisor ? null : near?.place(r, pos, held || fly || !!r.up || !!p.on) ?? null;
    const aside = !role && !held && !fly && !r.up && !p.on ? near?.aside?.(r, pos) : null;
    if (role) pos = { x: role.x, y: groundAt(role.x, role.z), z: role.z }; else if (aside) { const x = pos.x + aside[0], z = pos.z + aside[1]; pos = { x, y: groundAt(x, z), z }; }
    const off = role || held || fly || r.dead ? null : apart?.at(p.id, dt); if (off && !r.up && !p.on) { const x = pos.x + off.x, z = pos.z + off.z; pos = { x, y: groundAt(x, z), z }; apart.show(p.id, x, z); } else if (apart && !r.dead) { apart.hide(p.id); if (role || held || fly) apart.drop(p.id); }
    // Speed from the way on the screen, so that the feet do not slide at any speed of the game
    const dx = pos.x - r.x, dz = pos.z - r.z, way = Math.hypot(dx, dz);
    if (way < 3) { r.phase = (r.phase + (way * STRIDE) / r.size) % 6.2832; if (dt > 0 && still < 0.15) r.speed += (way / dt - r.speed) * Math.min(1, dt * 8); }
    r.x = pos.x; r.z = pos.z;
    // Guards stand on the walkway and climb up and down beside the wall
    const high = r.wall && !held && !fly ? walkway(r.wall) + ctx.sim.terrain.heightAt(r.wall.x, r.wall.z) / 1000 - pos.y : 0;
    if (r.up !== high) { r.up += (high - r.up) * Math.min(1, dt * 5); if (Math.abs(high - r.up) < 0.01) r.up = high; }
    if (r.up && !held && !fly) pos = { x: pos.x, y: pos.y + r.up, z: pos.z };
    if (p.dazed > ctx.sim.tick && !held && !fly && still < 0.4 && rnd() < dt * 5) stars(r, pos);
    let turn = (role ? role.yaw : p.rot * TURN) - r.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    r.yaw += turn * Math.min(1, dt * 9);
    const anim = role ? (role.going ? ID.walk : ID.stand) : animOf(r, held, fly);
    if (anim !== r.now) { r.was = r.now; r.now = anim; r.blend = 0; } else if (r.blend < 1) r.blend = Math.min(1, r.blend + dt / FADE);
    const lying = anim === ID.sleep, ease = Math.min(1, dt * (lying ? 7 : 4));
    r.lie += ((lying ? 1 : 0) - r.lie) * ease; if (r.lie < 0.004) r.lie = 0;

    ball.center.set(pos.x, pos.y + 0.9, pos.z);
    const seen = frustum.intersectsSphere(ball);
    if (r.advisor) {
      if (!seen) return;
      const d = fade ? fade.distance(pos.x, pos.y, pos.z) : ball.center.distanceTo(ctx.camera.position);
      const action = actionOf(p, ANIMS[anim], true, clock);
      if (advisors.roles.get(r.advisor).show(r, pos, action, way, d, dt, clock, held, fly)) {
        if (badges && r.sash && !held && !fly) badges.add(pos.x, pos.y + (action === 'sit' ? 1.64 : 2.12), pos.z, r.sash, r.k, ctx.camera.position);
        return;
      }
    }
    if (many) { crowded(r, pos, way, anim, held, fly, seen, role); return; }
    if (!seen) return;
    const pool = pools[ball.center.distanceToSquared(ctx.camera.position) < far2 ? 0 : 1];
    if (pool.count >= pool.capacity) pool.reserve(pool.count + 1);
    const i = pool.count++, a = pool.meshes[0].instanceMatrix.array, o = i * 16, s = r.size;
    if (held || fly) {
      // Hangs by the scruff and swings; in the air it turns over its middle
      if (fly) { const m = letGo(ctx.hand, p.id) ?? p, v = Math.hypot(m.vx ?? 0, m.vz ?? 0) || 1; r.q.premultiply(q2.setFromAxisAngle(v1.set((m.vz ?? 0) / v, 0, -(m.vx ?? 0) / v), dt * Math.min(9, 2 + v / 60))).normalize(); } else {
        const f = Math.max(dt, 0.004), k = Math.min(1, dt * 5);
        q1.setFromAxisAngle(UP, r.yaw).premultiply(q2.setFromAxisAngle(v1.set(clamp(-dz / f, -9, 9) * 0.07, 0, clamp(dx / f, -9, 9) * 0.07 + Math.sin(clock * 3 + r.k * 6) * 0.12), 1).normalize()); r.q.slerp(q1, k);
      }
      const mid = fly ? 0.9 : 1.45;
      v3.set(0, -mid * s, 0).applyQuaternion(r.q); v2.set(pos.x + v3.x, pos.y + v3.y + (fly ? 0.9 * s : 0), pos.z + v3.z);
      m4.compose(v2, r.q, v1.setScalar(s)).toArray(a, o);
    } else if (r.lie > 0) {
      q1.setFromAxisAngle(UP, r.yaw).multiply(q2.setFromAxisAngle(RIGHT, -r.lie * 1.52)); r.q.copy(q1);
      m4.compose(v2.set(pos.x, pos.y + 0.13 * r.lie, pos.z), q1, v1.setScalar(s)).toArray(a, o);
    } else {
      const sn = Math.sin(r.yaw) * s, cs = Math.cos(r.yaw) * s;
      a[o] = cs; a[o + 1] = 0; a[o + 2] = -sn; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = s; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = sn; a[o + 9] = 0; a[o + 10] = cs; a[o + 11] = 0; a[o + 12] = pos.x; a[o + 13] = pos.y; a[o + 14] = pos.z; a[o + 15] = 1;
      if (r.wild) { r.q.setFromAxisAngle(UP, r.yaw); }
    }
    r.wild = held || fly;
    pool.align[i] = ctx.align.at(pos.x, pos.z);
    r.colour.toArray(pool.meshes[0].instanceColor.array, i * 3);
    const { aAnim, aLook } = pool.data, k = i * 4;
    aAnim[k] = r.now + 32 * r.was; aAnim[k + 1] = r.blend; aAnim[k + 2] = r.phase; aAnim[k + 3] = r.k;
    aLook[k] = p.sex ?? 0; aLook[k + 1] = r.age; aLook[k + 2] = TOOL[anim] ?? (p.carry && !held && !fly && !lying ? ITEMS[p.carry.res] ?? 0 : 0); aLook[k + 3] = r.sash;
  }
  let far2 = 0;
  function stars(r, pos) { const a = clock * 4; ctx.world.particles?.emit({ x: pos.x + Math.sin(a) * 0.35, y: pos.y + 0.7, z: pos.z + Math.cos(a) * 0.35, count: 1, colour: ['#ffe08a', '#fff6dc'], spread: 0.05, speed: 0.1, up: 0.2, size: 0.18, life: 0.8, gravity: 0, glow: 1, soft: 0.5 }); }
  const put = { id: 0, type: 'man', people: 'lindra', variant: 0, action: 'idle', carry: 'none', phase: 0, speed: 1, seed: 0, expression: undefined, look: undefined };
  const palm = [0, 0, 0], beasts = [];
  /** Where are the hand and the heads of the creatures? */
  function sights(frame) {
    const at = ctx.hand.at ?? ctx.hand;
    palm[0] = at.x; palm[1] = at.y; palm[2] = at.z;
    beasts.length = 0;
    if (ctx.sim.count('creature')) for (const c of ctx.sim.all('creature')) { const pos = frame.pos(c.id); if (pos) beasts.push([pos.x, pos.y + (2 + c.grow / 100) * 0.8, pos.z]); }
  }
  const close = (p, pos, r) => (p[0] - pos.x) ** 2 + (p[1] - pos.y) ** 2 + (p[2] - pos.z) ** 2 < r * r;
  /** The hand when it is close, else a creature. */
  function sightOf(pos) {
    if (ctx.hand.visible && close(palm, pos, LOOK.hand)) return palm;
    for (const b of beasts) if (close(b, pos, LOOK.creature)) return b;
    return undefined;
  }
  /** The delivered crowd blends between actions and chooses the distance model by itself. */
  function crowded(r, pos, way, anim, held, fly, seen, role) {
    const { p } = r, align = ctx.align.at(pos.x, pos.z), good = align > 0.5, action = role ? (role.going ? (role.run ? 'run' : 'walk') : near.crowdOf(role.name)) : r.dead ? 'dead' : actionOf(p, ANIMS[anim], good), load = p.carry && !role?.name && LOADED.has(action) ? LOAD[p.carry.res] ?? 'bundle' : 'none', gait = GAIT.has(action);
    const y = pos.y - (held ? many.grip * r.size : 0), d = fade.distance(pos.x, y, pos.z);
    near?.meet(r, pos, d, align);
    if (gait && way < 3) r.turns = (r.turns + way / (many.stride(load === 'none' ? action : `carry_${load}`, good ? 1 : 0) * r.size)) % 1;
    if (!seen) return;
    put.id = r.id; put.type = r.type; put.people = r.people; put.variant = r.variant; put.seed = r.k; r.gave = action === 'yield' ? r.gave ?? clock : undefined; put.action = action === 'yield' ? yieldAs(yielding(clock - r.gave, r.k), r.type === 'swordsman') : action === 'scold' ? 'talk' : action === 'doze' || action === 'freeze' || action === 'paint' ? 'idle' : action === 'search' ? (clock % 5 < 2.5 ? 'wave' : 'idle') : action; // from afar: kneels, then stands with raised hands; who seeks calls and listens
    put.carry = load === 'bundle' && p.sex ? 'basket' : load; put.phase = gait ? r.turns : r.k; put.speed = gait ? 0 : 1;
    put.expression = feelingOf(p, action); put.look = sightOf(pos);
    r.lit = EVENING && !!near && !held && !fly && !role?.name && carries({ id: r.id, stage: r.type === 'child' || r.type === 'elder' ? r.type : 'adult', action, loaded: load !== 'none', soldier: p.job === 'soldier', night: townUniforms.uNight.value, lit: r.lit });
    const veil = near?.veil?.(r, pos) ?? 1;
    // People from near replace the crowd figure, each on the pixels that the other one leaves out
    const fine = !!near && finest(many.folk, put, d), left = near ? near.show(r, pos, r.yaw, action, put.carry, r.turns, way, align, put.look, y, fine, veil) : 16;
    if (r.lit && seen) {
      const evil = 1 - ss(0.25, 0.6, align);
      if (r.flame) near.lanterns.add(...r.flame, y, { d, evil, body: false }); else if (left > 7) { const s = r.size, [ox, oy, oz] = crowdLantern(r.yaw, s, r.turns, gait, good); near.lanterns.add(pos.x + ox, y + oy, pos.z + oz, y, { d, evil, yaw: r.yaw, size: Math.max(0.8, s) }); }
    }
    const shows = veil < 1 ? Math.round(left < 16 ? 0 : 16 * veil) : left;
    // The same person from afar (near/far.js), else a figure of the crowd. Who casts a shadow comes first (town/crossFade.js)
    const soul = far?.stats.ready ? r.soul ?? near.soul(r) : null, drawn = !!soul && far.put(many.folk, soul, pos.x, y, pos.z, r.yaw, r.metres || near.metres(r, soul), align, put, d, shows);
    if (drawn) near.keep(r); else if (shows < 16) { if (shows > 0) partly(pos.x, y, pos.z, r, align, shows, fine); } else if (d > fade.shadowFar) { const o = later[waiting] ??= {}; waiting++; Object.assign(o, put); o.x = pos.x; o.y = y; o.z = pos.z; o.yaw = r.yaw; o.scale = r.scale; o.align = align; o.d = d; } else fade.put(pos.x, y, pos.z, r.yaw, r.scale, align, put, d);
    if (r.sash && !held && !fly) badges.add(pos.x, pos.y + (action === 'pray' || action === 'sit' || action === 'cower' ? 1.6 : anim === ID.sleep ? 0.9 : 2.2) * r.size, pos.z, r.sash, r.k, ctx.camera.position);
  }
  /** The crowd figure on `left` of 16 pixels. */
  function partly(x, y, z, r, align, left, fine) {
    const { folk } = many, { close: reach } = folk;
    if (!fine) folk.close = 0;
    folk.put(x, y, z, r.yaw, r.scale, align, put); folk.close = reach;
    if (fine) folk.waiting[folk.waited - 1].from[2] += 2 * left; else { const p = folk.near.get(`${put.type}|${put.people}`); p.from[p.count * 4 - 2] += 2 * (16 - left); }
  }
  /** Shapes and the texture of poses take 0.4 s the first time: make them while the land is loading. */
  function warm() {
    if (!many) return;
    const peoples = new Set([...ctx.sim.all('town')].map((t) => t.people ?? ctx.sim.gods[ctx.god ?? 0]?.people ?? 'lindra'));
    many.folk.begin(clock);
    for (const people of peoples) for (const type of ['man', 'woman', 'child', 'elder']) { many.stride('walk', 1); many.folk.put(0, -900, 0, 0, 1, 1, { type, people }); }
    many.folk.end();
  }
  warm();

  return {
    stats: { pools, recs, advisors: advisors.roles, crowd: many?.folk ?? null, badges, near, far },
    update(frame) {
      const { dt } = frame, { camera } = ctx;
      if (sim !== ctx.sim || tick !== ctx.sim.tick) { const first = sim !== ctx.sim; sim = ctx.sim; tick = sim.tick; still = 0; sync(first); } else still += dt;
      if (still < 0.4) clock += dt; // people stop when the game is paused
      folkUniforms.uClock.value = clock % 3600;
      far2 = (FAR[ctx.quality.tier] ?? 60) ** 2;
      frustum.setFromProjectionMatrix(m4.multiplyMatrices(camera.projectionMatrix, v0(camera)));
      for (const a of advisors.roles.values()) a.hide();
      for (const p of pools) p.begin();
      if (many) { waiting = 0; sights(frame); many.folk.begin(clock % 3600, camera); badges.begin(); near?.begin(dt, clock); far?.begin(); }
      for (const r of list) { if (r.hidden && !near?.playing?.(r.id)) { r.x = NaN; continue; } const pos = frame.pos(r.id); if (pos) write(r, pos, frame); }
      for (const p of pools) p.flush();
      if (many) {
        fade.cast();
        for (let i = 0; i < waiting; i++) { const o = later[i]; fade.put(o.x, o.y, o.z, o.yaw, o.scale, o.align, o, o.d); }
        near?.end(); far?.end(); many.folk.end(); fade.end(); badges.end(clock);
      }
    },
    event(e) {
      const { particles } = ctx.world;
      if (!particles || !['disciple', 'born', 'died'].includes(e.type)) return;
      const r = recs.get(e.id), x = (e.x ?? r?.p.x ?? 0) / 1000, z = (e.z ?? r?.p.z ?? 0) / 1000, y = ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
      if (e.type === 'disciple') particles.emit({ x, y: y + 1.2, z, count: 14, colour: ['#ffe08a', '#fff3c8'], spread: 0.5, speed: 0.9, up: 1.8, size: 0.16, life: 1.1, gravity: 1.2, glow: 1, soft: 0.6 });
      else if (e.type === 'born') particles.emit({ x, y: y + 1, z, count: 10, colour: ['#ffd6e0', '#fff6ea'], spread: 0.5, speed: 0.5, up: 1.1, size: 0.18, life: 1.6, gravity: -0.1, glow: 0.7, soft: 0.8 });
      else particles.emit({ x, y: y + 0.4, z, count: 5, colour: ['#dfe9ff', '#ffffff'], spread: 0.25, speed: 0.1, up: 1.1, size: 0.4, grow: 1.8, life: 2.6, gravity: -0.15, glow: 0.8, soft: 1, alpha: 0.35 });
    },
    rebuild() { advisors.clear(); near?.clear(); apart?.clear(); recs.clear(); list = []; sim = null; tick = -1; warm(); },
    dispose() { advisors.clear(); near?.dispose(); far?.dispose(); apart?.clear(); for (const p of pools) p.dispose(); many?.folk.dispose(); badges?.dispose(); ctx.scene.remove(root); recs.clear(); list = []; },
  };
}
const view = new T.Matrix4();
/** View matrix of this frame; the renderer updates it only later. */
function v0(camera) { camera.updateMatrixWorld(); return view.copy(camera.matrixWorld).invert(); }
