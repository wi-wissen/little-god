// People from near: the closest citizens change from the crowd into finely made people (folk/scene/human.js) with a face that lives.
// views/people.js asks for every citizen; here is decided who gets a full face, what it does and where it looks. Only reads the simulation.
//
//   near.begin(frame dt, clock)   near.meet(r, pos, d, goodness)   near.show(r, …) → how much of the crowd figure is still drawn   near.end()

import * as T from 'three';
import { DIALOGUE, PORTRAITS, LIMITS, RANGE, TWINS, Change, Places, plan } from './levels.js';
import { Steps, bitmap, createFigures, fading, flatten } from './figures.js';
import { clasp, createLoad, needed, placeTool, sizeOfLoad } from './loads.js';
import { GAITS, ease, mix, pace, play, playOf, stepOf, turnOf, turnOver } from './acts.js';
import { CAST, freeSlot, fits, heightOf, lumOf, who } from './cast.js';
import { headOf, spread } from './faces.js';
import { gaitOf } from './gait.js';
import { HANG, createLanterns, lampUniforms, shineOn } from './lanterns.js';
import { PLAYED, VILLAGE, VillageStage, crowdOf, readyScenes } from './villageScenes.js';
import { Shelter } from './shelter.js';
import { OUTSIDE, brave, coverOf, feel, hurried, minds, shawlOf, soak, stream, suits } from './weather.js';
import { uniforms as townUniforms } from '../town/material.js';
import { traits } from '../models/folk/looks.js';

const { atan2, hypot, max, min, sin } = Math, { uNight: night } = townUniforms;
/** Onlookers at a small scene */
const GUESTS = { high: 3, medium: 2, low: 0 };
/** Height of a man in the crowd in metres; seconds the camera is thought ahead; metres within which a hand is near;
 *  up to this goodness people are cool: below the middle, where the hand begins to frighten them (sim PEOPLE.evilAlign) */
const COOL = 0.4, MAN = 1.75, AHEAD = 1.6, EARLY = 160, HAND = 16, BEHIND = 2.1, LIFT = new T.Quaternion(), RIGHT = new T.Vector3(1, 0, 0), UP = new T.Vector3(0, 1, 0), OFF = new T.Vector3(), VIEW = new T.Frustum(), BALL = new T.Sphere(new T.Vector3(), 1.4), SIGHT = new T.Matrix4(), SIGHT_OF = new T.Matrix4();

/** @param {any} ctx @param {T.Object3D} root @param {{ source?: any, picture?: any, limits?: any, cast?: any, beast?: (kind: string) => boolean, free?: (x: number, z: number) => boolean, room?: (x: number, z: number) => boolean, road?: (x: number, z: number) => boolean, cover?: (x: number, z: number, shade: boolean) => { x: number, z: number, yaw: number }[] }} [o] tests give their own source of files; beast: is there such an animal, free: can one walk there, room: is it a place for a small scene, road: do people pass there, cover: places under a roof or a tree near by */
export function createNear(ctx, root, o = {}) {
  const browser = typeof document !== 'undefined' && typeof Worker !== 'undefined';
  if (!browser && !o.source) return null;
  const tier = ctx.quality.tier in LIMITS ? ctx.quality.tier : 'low', limits = o.limits ?? LIMITS[tier], steps = new Steps(), group = new T.Group();
  group.name = 'near people'; root.add(group);
  const figures = createFigures({ scene: group, world: ctx.scene, camera: ctx.camera, renderer: ctx.renderer, tier, steps, gameplay: true, source: o.source, picture: o.picture ?? (browser ? bitmap : null) });
  const places = new Places(limits.loaded, { open: (person) => figures.open(person), close: (thing) => { for (const n of known.values()) if (n.thing === thing) n.thing = null; for (const l of loads) if (l.thing === thing) l.thing = null; figures.close(thing); } }, limits.persons);
  /** @type {Map<number, any>} */ const known = new Map(), slots = new Map(), worn = new Map(); const loads = [], list = [], drawn = new Set();
  const eye = new T.Vector3(), last = new T.Vector3(), speed = new T.Vector3(), soon = new T.Vector3(), there = new T.Vector3(), goal = new T.Vector3();
  const stage = new VillageStage({ guests: GUESTS[tier], free: o.free ?? (() => true), room: o.room, road: o.road, seen: inPicture, names: readyScenes(o.cast ?? CAST, o.beast).filter((n) => !(n in VILLAGE) || PLAYED.has(n)), fine, borrow: (kind, x, z) => ctx.world?.critters?.borrow(kind, x, z, 16) ?? null }), standing = new Map(), shelter = new Shelter({ places: o.cover ?? (() => []), free: o.free ?? (() => true) });
  /** The weather as people feel it */ let sky = feel(null);
  stage.suits = (name) => suits(name, sky);
  /** Lanterns of all people, near and far (views/people.js adds them) */
  const lanterns = createLanterns(root, { pools: tier !== 'low' }), pale = new T.Vector3();
  let clock = 0, dt = 0, frame = 0, first = true, now = 0, scout = null, warm = false, before = 0, flying = false; /** The nearest one of every person far away: made while nobody is near */ const idle = new Map();
  /** Would somebody who stands there be in the picture? Too far away nobody notices. */
  function inPicture(x, z) { if (hypot(x - eye.x, z - eye.z) > 60) return false; BALL.center.set(x, ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000 + 0.9, z); return VIEW.intersectsSphere(BALL); }
  /** How far from the middle of the picture: 1 at its edge, 2 outside */
  function offOf(pos) { OFF.set(pos.x, pos.y + 0.9, pos.z).applyMatrix4(SIGHT_OF); const o = max(Math.abs(OFF.x), Math.abs(OFF.y)); return OFF.z > 1 || o > 1.15 ? 2 : min(1, o); }
  /** Is this citizen there as a fine person already, and shown as one? */
  function fine(id) { const n = known.get(id); return !!n?.thing?.levels.some((l) => l?.ready) && n.change.to !== 2; }
  const stats = { near: 0, middle: 0, posed: 0, poseMs: 0, places, figures, steps, known,
    /** Who stands closer than so many metres in the picture and is still a light figure? For the pictures of the website, which wait for them. */
    light: (within = RANGE.middle) => [...known.values()].filter((n) => n.frame === frame && n.gap < within && n.off < 1 && n.change.to === 2).map((n) => ({ id: n.id, type: n.type, person: n.who?.person ?? '', act: n.act, gap: n.gap })) };

  // Pictures live only in the graphics memory; when that was lost they are fetched again
  const clear = () => { stage.clear(); shelter.clear(); places.clear(); known.clear(); slots.clear(); worn.clear(); first = true; warm = false; }, canvas = ctx.renderer?.domElement;
  canvas?.addEventListener?.('webglcontextrestored', clear);

  function noteOf(r) {
    let n = known.get(r.id);
    if (!n) known.set(r.id, n = { id: r.id, key: '', who: null, change: new Change(), want: 2, face: false, thing: null, act: '', since: 0, over: 0, at: null, way: 0, last: null, before: null, look: null, evil: null, frame: -9, met: -9, load: null, seed: (r.k * 7.31) % 1, align: 1, close: false, gait: null, lamp: 0, fine: false, tried: '', args: null, wetAt: -1, wet: 0, inRain: false, inHeat: false, rain: 0, storm: 0, heat: 0, veil: 0 });
    const { p } = r, years = r.years ?? 30, lead = p.named && !p.extra ? p.named : '', key = `${r.type}|${r.people}|${lead ? lead + Math.floor(years) : fits(r.type, years)}`;
    if (n.key !== key) { n.key = key; n.fine = false; n.tried = ''; n.args = { id: r.id, people: r.people, sex: p.sex ? 1 : 0, years, type: r.type, variant: r.variant, seed: r.k, named: lead, height: tallOf(r), x: (p.x ?? 0) / 1000, z: (p.z ?? 0) / 1000 }; n.who = cast(n.args) ?? standIn(n.args); }
    return n;
  }
  /** Too young or half grown for a fine person, at a catapult, or a name without a person of its own: somebody of the people, of the nearest age. Nobody stays a light figure close by for that */
  function standIn(a) { const [lo, hi] = a.type === 'child' ? [4, 15] : a.type === 'elder' ? [78, 200] : [15.5, 81]; return cast({ ...a, named: '', type: a.type === 'crew' ? 'man' : a.type, years: min(hi, max(lo, a.years)) }); }
  /** Who somebody is, in colours that others of the same person near by do not wear: it keeps them as long as the land is shown */
  function cast(args) {
    const w = who(args, o.cast); if (!w || args.named) return w;
    const key = `${args.id}|${w.person}`; let slot = slots.get(key); if (slot === undefined) { const head = headOf(w.person), others = worn.get(head) ?? []; slot = freeSlot(others, args.x, args.z); others.push({ x: args.x, z: args.z, slot }); worn.set(head, others); slots.set(key, slot); }
    return who({ ...args, slot }, o.cast);
  }
  /** Another person for a citizen who would be a twin and was not seen near yet (faces.js) */
  function again(c, avoid) {
    const n = known.get(c.id), key = [...avoid].sort().join(); if (n.tried === key) return null;
    const w = who({ ...n.args, avoid }, o.cast) && cast({ ...n.args, avoid }); if (!w) { n.tried = key; return null; } n.who = c.who = w; c.set = w.set; c.slot = w.slot; return w.person;
  }
  /** What tells two of the same person apart: the colour of the cloth, roughly */
  const toneOf = (w) => (w.tint.wool ? w.tint.wool.map((x) => Math.round(Math.sqrt(x) * 5)).join() : '');
  const tallOf = (r) => MAN * r.size * traits(r.type, r.people, r.variant).height;

  /** A thing to carry for a figure; all that is asked for in one frame is seen. */
  function loadFor(n, thing, kind) {
    let l = loads.find((x) => x.thing === thing);
    if (!l) { l = loads.find((x) => !x.thing); if (!l) { const uniforms = { uNear: { value: 0 }, uTintHair: { value: null }, uTintSkin: { value: null }, uTintWool: { value: new T.Vector4() }, uWear: { value: -1 }, ...(tier === 'low' ? {} : lampUniforms()) }; l = { thing, group: new T.Group(), kinds: {}, uniforms, frame: 0, used: new Set() }; group.add(l.group); loads.push(l); } l.thing = thing; }
    if (!l.kinds[kind]) { const g = l.kinds[kind] = createLoad(kind), done = new Set(); g.traverse((x) => { for (const m of [x.material].flat()) if (m && !done.has(m)) { done.add(m); fading(m, l.uniforms); } }); l.group.add(g); }
    if (l.frame !== frame) { l.frame = frame; l.used.clear(); }
    l.used.add(kind); for (const k in l.kinds) l.kinds[k].visible = l.used.has(k);
    return l;
  }

  /** Point to look at in the space of the figure, reached softly: the hand, a creature, else the eyes wander. */
  function lookOf(n, human, at, pos, scale, sin1, cos1) {
    const tall = human.height * 0.93; let seen = false;
    if (at) {
      const x = (at[0] - pos.x) / scale, y = (at[1] - pos.y) / scale, z = (at[2] - pos.z) / scale; goal.set(x * cos1 - z * sin1, y, x * sin1 + z * cos1);
      seen = Math.abs(atan2(goal.x, goal.z)) < BEHIND; if (hypot(goal.x, goal.z) < 0.5) goal.z += 0.5;
    }
    // Who works looks at the work and only now and then at the hand
    if (n.at && (!seen || (clock + n.seed * 9) % 6 > 1.8)) { goal.copy(n.at); seen = false; } else if (!seen) { const t = clock + n.seed * 60, j = Math.floor(t / 3.7), c = (k) => { const x = sin((j + k) * 91.3 + n.seed * 50) * 4375.5; return x - Math.floor(x); }; goal.set((c(1) - 0.5) * 4.4, tall + (c(2) - 0.6) * 0.7, 4); }
    if (!n.look) n.look = goal.clone(); else {
      // Turns the direction, so that the look never runs through the head
      const a0 = atan2(n.look.x, n.look.z), a1 = atan2(goal.x, goal.z), d0 = hypot(n.look.x, n.look.z), d1 = hypot(goal.x, goal.z), k = ease(dt, 5), a = a0 + (a1 - a0) * k, d = d0 + (d1 - d0) * k; n.look.set(sin(a) * d, n.look.y + (goal.y - n.look.y) * k, Math.cos(a) * d);
    }
    return seen;
  }

  /** Things of a scene that nobody has in the hand */
  function setting() {
    for (const g of standing.values()) g.visible = false;
    for (const t of stage.things()) { let g = standing.get(t.kind); if (!g) { standing.set(t.kind, g = createLoad(t.kind)); group.add(g); } const y = ctx.sim.terrain.heightAt(Math.round(t.x * 1000), Math.round(t.z * 1000)) / 1000; g.visible = true; g.position.set(t.x, y + t.y, t.z); g.rotation.y = t.yaw; if (t.kind === 'stool') g.scale.set(1, t.size, 1); else g.scale.setScalar(t.size); }
  }

  return {
    stats, limits, stage, shelter, crowdOf, lanterns,
    /** @param {number} t clock of the crowd: it stands still in a pause */
    begin(delta, t) {
      dt = min(0.2, delta); clock = t; now += dt; frame++; list.length = 0; idle.clear(); drawn.clear(); stats.near = stats.middle = stats.posed = 0; stats.poseMs = 0;
      ctx.camera.getWorldPosition(eye); SIGHT_OF.multiplyMatrices(ctx.camera.projectionMatrix, SIGHT.copy(ctx.camera.matrixWorld).invert()); VIEW.setFromProjectionMatrix(SIGHT_OF);
      if (first || dt <= 0) { speed.set(0, 0, 0); first = false; } else { soon.copy(eye).sub(last).divideScalar(dt); if (soon.length() > 400) soon.set(0, 0, 0); speed.lerp(soon, ease(dt, 8)); }
      sky = feel(ctx.world?.weather, night.value); if (sky.storm > 0.5 && stage.scene) stage.stop(); shelter.begin(clock > before ? min(0.2, clock - before) : 0);
      lanterns.begin(); stage.begin(clock > before ? min(0.2, clock - before) : 0, eye.toArray()); before = clock; last.copy(eye); soon.copy(eye).addScaledVector(speed, AHEAD);
      // On a flight to a place the end is known: who stands there is made on the way
      const end = ctx.world?.arrival?.() ?? null; flying = !!end; if (end) there.set(end.x, end.y, end.z);
    },
    /** Does the citizen play in a small scene? Then the picture stands where the scene wants it (scenes.js). @returns {any} */
    place(r, pos, away) { if (r.dead) return null; 
      const n = noteOf(r), { who: w } = n, align = ctx.align.at(pos.x, pos.z), busy = shelter.has(r.id);
      n.inRain = minds(r.id, max(sky.rain, sky.storm), n.inRain); n.inHeat = minds(r.id, sky.heat * 0.8, n.inHeat);
      // Who has gone under a roof is not asked for a scene, and the other way round
      return (busy ? null : stage.place(r.id, w?.person ?? null, r.p, pos, r.yaw, align, away, w ? toneOf(w) : '')) ?? shelter.place(r.id, r.p, pos, r.yaw, r.p.job === 'soldier' || stage.wish.has(r.id) ? '' : n.inRain ? 'rain' : n.inHeat ? 'heat' : '', away, align > COOL);
    },
    /** 1 … 0: how much is to be seen of somebody who passes between the camera and a small scene */
    veil(r, pos) { const n = known.get(r.id); if (!n) return 1; n.veil = Math.max(0, min(1, n.veil + (stage.hides(r.id, pos.x, pos.z) ? dt : -dt) * 3)); return 1 - n.veil; },
    /** Way round a small scene for who only passes. @returns {number[] | null} */
    aside: (r, pos) => (r.dead ? null : stage.aside(r.id, pos.x, pos.z, r.yaw)),
    /** Is the picture of this citizen still outside, though the citizen has gone in? */
    playing: (id) => stage.actors.has(id),
    /** Who is this citizen at every distance, and how tall? */
    soul: (r) => noteOf(r).who,
    metres: (r, who) => heightOf(who.stage, tallOf(r)),
    /** Seen as this person from afar: stays it */
    keep(r) { const n = known.get(r.id); if (n) { n.fine = true; if (n.met < frame) n.met = frame - 1; } },
    /** Every citizen who is out of doors, also behind the camera. d: metres at 40° field of view */
    meet(r, pos, d, align = 1) {
      const zoom = d > 0 ? hypot(pos.x - eye.x, pos.y - eye.y, pos.z - eye.z) / d : 1, coming = flying ? hypot(pos.x - there.x, pos.y - there.y, pos.z - there.z) : hypot(pos.x - soon.x, pos.y - soon.y, pos.z - soon.z), reach = min(d, coming / (zoom || 1));
      if (r.dead) return;
      if (reach > RANGE.load && (tier === 'low' || reach > EARLY)) return; // a phone loads nobody before somebody is near
      const n = noteOf(r); n.met = frame; n.align = align; n.gap = d; n.type = r.type; n.off = 9; if (!n.who) { n.off = offOf(pos); return; }
      const c = { id: r.id, person: n.who.person, who: n.who, align, set: n.who.set, slot: n.who.slot, soldier: n.who.soldier, d, reach, off: flying ? 0 : offOf(pos), x: pos.x, z: pos.z, a: atan2(pos.x - eye.x, pos.z - eye.z), level: n.change.to === DIALOGUE ? 0 : n.change.to, close: n.close, fine: n.fine || !!n.args.named || stage.actors.has(r.id) || stage.wish.has(r.id), role: !!stage.actors.get(r.id)?.role || stage.wish.has(r.id), named: !!n.args.named }; n.off = c.off;
      if (reach <= RANGE.load) list.push(c); else { scout ??= c; if (!c.soldier && !(idle.get(c.person)?.d <= d)) idle.set(c.person, c); }
    },
    /**
     * A citizen in the picture. step: share of a turn of the gait and metres walked, look: point or undefined,
     * y: height of the feet, fine: the crowd figure has its finest model now, which fades on the other half of the pixels
     * @returns {number} sixteenths of the crowd figure that are still drawn: 16 all of it, 0 nothing
     */
    show(r, pos, yaw, action, load, turn, way, align, look, y, fine, veil = 1) {
      r.flame = null; const n = known.get(r.id); if (!n || n.met !== frame) return 16;
      if (!n.who) { n.frame = frame; return 16; }
      const { p } = r, good = stage.actors.get(r.id)?.role ? stage.scene.good : align > COOL, place = places.of(r.id), thing = place?.person === n.who.person ? place.thing : null, role = stage.actors.get(r.id), acting = role?.role && role.name ? role : null, name = acting ? acting.name : playOf(action, load !== 'none', p, good), fresh = n.frame !== frame - 1, c = n.change;
      if (n.thing !== thing) { n.thing = thing; if (!thing) { c.from = c.to = 2; c.k = 1; } }
      n.frame = frame;
      let level = thing && name ? n.want : 2; const has = (l) => !!thing?.levels[l]?.ready;
      // A level that is still loading: the other one meanwhile
      if (level === 0 && !has(0)) level = has(1) ? 1 : 2; else if (level === 1 && !has(1)) level = has(0) && c.uses(0) ? 0 : 2;
      if (c.k >= 1 && level === 0 && c.to !== 0 && c.to !== DIALOGUE && stats.near >= limits.near) level = c.to;
      if (level === 0 && n.speaking && has(DIALOGUE)) level = DIALOGUE;
      c.step(level, dt, fresh);
      if (c.from === 2 && c.to === 2) { n.last = n.before = n.look = n.at = null; n.act = ''; return 16; }

      // ---- what it does, the same for both levels
      const start = performance.now(), human = (thing.levels[c.to] ?? thing.levels[c.from]).human, scale = heightOf(n.who.stage, tallOf(r)) / human.height, g = GAITS.has(name);
      // A gait stays as it is until the next walk begins
      if (name === 'walk' && (n.act !== 'walk' || !n.gait)) n.gait = gaitOf(r.id, n.who.stage, { good, mood: p.mood ?? 60, wide: human.build?.[0] }), n.gait = hurried(n.gait, n);
      const step = name === 'walk' ? n.gait.step : 1;
      if (name && name !== n.act) { n.over = turnOver(n.act, name);
        if (fresh || !n.act) { n.before = null; if (g) n.way = stepOf(name, human, turn, step); } else { n.before = n.last; if (g && !GAITS.has(n.act)) n.way = stepOf(name, human, turn, step); }
        n.act = name; n.since = 0;
      } else n.since += clock > n.clock ? clock - n.clock : 0;
      n.clock = clock;
      if (g && way < 3) n.way = (n.way + way / scale) % (pace(name, human) * step * 102);
      n.lamp = fresh ? +!!r.lit : Math.max(0, min(1, n.lamp + (r.lit ? dt : -dt) * 2.5));
      if (role) look = acting?.look ? [acting.look.x, pos.y + (acting.look.tall ?? 1.5), acting.look.z] : undefined;
      if (role) role.tall = human.height * scale * 0.92;
      const s1 = sin(yaw), c1 = Math.cos(yaw), seen = lookOf(n, human, look, pos, scale, s1, c1), hand = !role && seen && !!ctx.hand.visible && !!look && hypot((ctx.hand.at ?? ctx.hand).x - pos.x, (ctx.hand.at ?? ctx.hand).z - pos.z) < HAND;
      human.shown = scale; human.rise = acting ? (z) => ctx.sim.terrain.heightAt(Math.round((pos.x + s1 * z) * 1000), Math.round((pos.z + c1 * z) * 1000)) / 1000 - y : null;
      let pose = play(n.act, human, { t: clock, since: acting ? acting.since : n.since, way: n.way, seed: n.seed, k: r.k, good, child: n.who.stage === 'child', hand, mood: p.mood ?? 60, gait: n.gait, lantern: n.lamp });
      if (pose.grip && load !== 'none') clasp(pose, human, load);
      // The weather: how far it has got to this one; nobody notices it all at once
      const wx = sky.wind[0] * c1 - sky.wind[1] * s1, wz = sky.wind[0] * s1 + sky.wind[1] * c1, wv = hypot(wx, wz) || 1, soldier = n.who.soldier, near01 = (a, b) => (fresh ? b : a + max(-dt, min(dt, b - a)));
      const roofed = shelter.actors.get(r.id), dry = roofed && !roofed.going && !sky.storm; n.storm = near01(n.storm, n.inRain ? sky.storm : 0); n.rain = near01(n.rain, n.inRain && !dry ? 1 : 0); n.heat = near01(n.heat, n.inHeat && !(roofed && !roofed.going) ? 1 : 0);
      n.wet = n.wetAt < 0 ? sky.wet : dry ? n.wet : soak(n.wet, sky.rain, dt); n.wetAt = frame;
      const cover = coverOf({ id: r.id, stage: n.who.stage, sex: p.sex, soldier });
      if (OUTSIDE.has(n.act) && !acting && !soldier) brave(pose, human, { rain: n.rain, storm: n.storm, heat: n.heat, wind: [wx / wv, wz / wv], cover, good, t: clock, seed: n.seed, walking: g, lantern: n.lamp > 0 }); else if (soldier && g && n.storm > 0) pose.lean = (pose.lean ?? 0) + 0.12 * n.storm * max(0, -wz / wv);
      if (cover === 'shawl' && n.rain > 0.5 && !pose.lie && !pose.air && !pose.things?.some((x) => x.on === 'head')) pose.things = [...(pose.things ?? []), { kind: 'shawl', colour: shawlOf(r.id), wet: n.wet, wind: [wx, wz], time: clock + n.seed * 9 }];
      n.wind = dry ? null : [wx, wz];
      if (n.before && n.since < n.over) { const k = n.since / n.over; pose = mix(n.before, pose, k * k * (3 - 2 * k)); } else n.before = null;
      if (pose.things?.some((x) => x.kind === 'lantern')) { const { x, y: up, z } = pose.hands.R.p, k = human.height / 1.68; r.flame = [pos.x + (x * c1 + z * s1) * scale, y + (up - HANG * k) * scale, pos.z + (z * c1 - x * s1) * scale]; }
      const lamp = tier === 'low' ? null : lanterns.nearest(pos.x, y + 1.1, pos.z); if (lamp) lamp.night = night.value;
      n.at = pose.at ?? null; pose.look = n.look; n.last = pose;

      // ---- the crowd fades by its own grid; the fine model of the crowd counts from the other side
      const crowd = c.share(2), upper = crowd > 0 && crowd < 16 && fine;
      const evil = figures.chill(thing, align); n.evil = n.evil === null || fresh ? evil : n.evil + (evil - n.evil) * ease(dt, 4);
      let countedNear = false;
      for (const l of [0, 1, DIALOGUE]) {
        const share = c.share(l), f = thing.levels[l]; if (!share || veil <= 0 || !f?.ready) continue;
        const { holder, uniforms: u } = f; f.human.setRank?.(r.rank ?? 4); h(f.human, n, pose);
        holder.position.set(pos.x, y, pos.z); holder.quaternion.setFromAxisAngle(UP, yaw); holder.scale.setScalar(scale);
        if (pose.lie) { // tipped over the hips
          const { a, y: high, k = 1 } = pose.lie, [, hip, back] = human.joints.hips.at; LIFT.setFromAxisAngle(RIGHT, a); OFF.set(0, -hip, -back).applyQuaternion(LIFT); OFF.y += hip + k * (high - hip); OFF.z += back; OFF.applyQuaternion(holder.quaternion).multiplyScalar(scale); holder.position.add(OFF); holder.quaternion.multiply(LIFT);
        }
        flatten(f, pose);
        if (u.uWet) u.uWet.value = n.wet;
        u.uNear.value = share >= 16 || veil < 1 ? veil : (crowd ? upper : l !== c.to) ? -share / 16 : share / 16;
        const { hair, skin, wool, light } = n.who.tint; u.uTintHair.value.setRGB(...hair); u.uTintSkin.value.setRGB(...skin); u.uWear.value = n.who.night; if (wool) { const m = lumOf(wool) / light; u.uTintWool.value.set(wool[0] / m, wool[1] / m, wool[2] / m, 0.8); } else u.uTintWool.value.w = 0;
        if (u.uLamp) shineOn(u, lamp, ctx.camera.matrixWorldInverse);
        drawn.add(f);
        if (l === 1) stats.middle++;
        else if (!countedNear) { stats.near++; countedNear = true; }
        if (l !== c.to && c.to !== 2) continue;
        const near = veil < 1 ? veil : crowd ? (upper ? -(16 - crowd) / 16 : (16 - crowd) / 16) : 1, put = (kind) => { const b = loadFor(n, thing, kind), o = b.kinds[kind]; b.uniforms.uNear.value = near; if (b.uniforms.uLamp) shineOn(b.uniforms, lamp, ctx.camera.matrixWorldInverse); b.group.position.set(pos.x, y, pos.z); b.group.rotation.y = yaw; b.group.scale.setScalar(scale); return o; };
        if (pose.grip && load !== 'none') { const o = put(load); o.position.copy(pose.grip); o.scale.setScalar(sizeOfLoad(human)); }
        for (const it of needed(pose.things, n.who.arms)) placeTool(put(it.kind), it, pose, human).userData.evil?.(1 - n.evil); // n.evil is what human.setAlignment takes: 1 good
      }
      n.fine = true; stats.posed++; stats.poseMs += performance.now() - start;
      if (g) r.turns = turnOf(n.act, human, n.way, step);
      return crowd;
    },
    end() {
      spread(list, again, TWINS); const wanted = plan(list, limits);
      // The first person of a land is loaded at once: shaders and first calls are slow, and now nobody looks closely
      if (!wanted.length && !warm && scout && !places.list.length) wanted.push({ id: scout.id, person: scout.person, level: 2, face: true, close: false }); else if (wanted.length) warm = true;
      scout = null; stage.end(); shelter.end(); setting(); lanterns.end();
      for (const p of places.list) { const c = known.get(p.id)?.change; p.busy = !!c && known.get(p.id).frame === frame && !(c.from === 2 && c.to === 2); }
      for (const n of known.values()) { n.want = 2; n.face = n.close = n.speaking = false; }
      places.assign(wanted, now);
      // With room left, the others follow, one of each person, so that the first drive to a village finds them made
      if (warm || places.list.some((p) => p.thing.levels[1]?.ready)) for (const c of [...idle.values()].sort((a, b) => a.d - b.d)) { const mine = places.list.some((p) => p.person === c.person); if (!mine && (places.list.length >= limits.loaded || new Set(places.list.map((p) => p.person)).size >= limits.persons)) break; if (!mine) { places.assign([c], now); wanted.push({ id: c.id, person: c.person, level: 2, face: false, close: false }); } }
      let faces = 0, portraits = 0; const order = [];
      for (const p of places.list) if (p.thing.levels[DIALOGUE]) portraits++;
      for (const w of wanted) {
        const n = known.get(w.id), place = places.of(w.id); if (!n || !place || place.person !== w.person) continue;
        n.want = w.level; n.face = w.face; n.close = w.close; figures.chill(place.thing, n.align); figures.near(place.thing, w.close);
        if (w.level === 0) figures.want(place.thing, 0, false); figures.want(place.thing, 1, false); if (w.face) figures.want(place.thing, 0, false);
        // Only a named speaker in close-up gets the original film model.
        // Keep the normal pair ready for the next line, even if a download fails.
        n.speaking = w.level === 0 && !!n.args.named && n.args.named === ctx.world?.voice?.who && !w.person.startsWith('mira-');
        if (n.speaking && (place.thing.levels[DIALOGUE] || portraits < PORTRAITS)) {
          if (!place.thing.levels[DIALOGUE]) portraits++;
          figures.want(place.thing, DIALOGUE, false);
          const job = place.thing.levels[DIALOGUE]?.job;
          if (job) order.push(job);
        }
        for (const l of w.level === 0 ? [0, 1] : [1, 0]) { const job = place.thing.levels[l]?.job; if (job) order.push(job); }
      }
      steps.sort(order);
      // Finish the dissolve before releasing the speaker, including when zooming out.
      for (const p of places.list) if (p.thing.levels[DIALOGUE]) {
        const n = known.get(p.id);
        if (!n?.speaking && !(p.busy && n?.change.uses(DIALOGUE))) figures.leave(p.thing, DIALOGUE);
      }
      // Full faces that nobody needs any more
      for (const p of [...places.list].sort((a, b) => b.seen - a.seen)) if (p.thing.levels[0]) { const n = known.get(p.id); if (!warm || n?.face || (p.busy && n.change.uses(0)) || ++faces <= limits.spare) continue; figures.leave(p.thing, 0); }
      for (const p of places.list) for (const f of p.thing.levels) if (f?.holder && !f.priming) f.holder.visible = drawn.has(f);
      for (const l of loads) l.group.visible = !!l.thing && l.frame === frame;
      if (frame % 200 === 0) for (const [id, n] of known) if (n.met < frame - 200) known.delete(id);
      steps.run();
    },
    /** Another land: nothing stays. */
    clear,
    dispose() { stage.clear(); shelter.clear(); lanterns.dispose(); canvas?.removeEventListener('webglcontextrestored', clear); places.clear(); figures.dispose(); known.clear(); for (const g of [...loads.map((l) => l.group), ...standing.values()]) g.traverse((x) => { x.geometry?.dispose(); for (const m of [x.material].flat()) m?.dispose(); }); loads.length = 0; group.removeFromParent(); },
  };

  /** Human poses count in the world: the holder stands at the origin meanwhile. */
  function h(human, n, pose) {
    const { parent } = human.object; parent.position.set(0, 0, 0); parent.quaternion.identity(); parent.scale.setScalar(1); parent.updateMatrixWorld(true);
    human.setAlignment(n.evil); human.pose(clock, pose); if (n.wind) stream(human.uniforms.uSway.value, n.wind, clock, n.seed);
    // Asleep or dead: the lids stay shut and nothing twitches
    if (pose.shut) for (const m of human.meshes) if (m.morphTargetInfluences) m.morphTargetInfluences[human.moveNames.indexOf('blink')] = 1;
    const { face } = n.who; for (const k in face) { const i = human.moveNames?.indexOf(k) ?? -1; if (i >= 0) for (const m of human.meshes) if (m.morphTargetInfluences) m.morphTargetInfluences[i] += face[k]; }
  }
}
