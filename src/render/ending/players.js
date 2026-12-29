// The people of the endings: fine ones of near/figures.js where a beat names somebody, the crowd of folk/instances.js for everybody else and for
// whoever is not loaded yet. The clock is the one of the staging, because the game stands still.

import * as T from 'three';
import { source } from '../modelSource.js';
import { CAST } from '../near/cast.js';
import { Steps, bitmap, createFigures, fading, flatten } from '../near/figures.js';
import { LIMITS } from '../near/levels.js';
import { shineOn } from '../near/lanterns.js';
import { createLoad, placeTool } from '../near/loads.js';
import { bandOf } from '../near/props.js';
import { mix, play } from '../near/acts.js';
import { POSES } from './poses.js';
import { ladle, regalia } from './sets.js';

const { atan2, cos, hypot, max, min, sin } = Math, UP = new T.Vector3(0, 1, 0), GOAL = new T.Vector3();
/** Actions of the crowd that come closest */
const CROWD = { idle: 'idle', say: 'talk', talk: 'talk', laugh: 'cheer', marvel: 'idle', ladle: 'talk', serve: 'idle', chair: 'idle', bend: 'idle', call: 'wave', push: 'pray', pushBack: 'pray', count: 'wave', plan: 'talk', raise: 'wave', climb: 'walk', sit: 'sit', eat: 'sit', sip: 'sit' };
const sized = (stage) => (stage === 'child' ? 0.72 : 0.97);

export function createPlayers(ctx, root, names) {
  const browser = typeof document !== 'undefined' && typeof Worker !== 'undefined', tier = ctx.quality.tier in LIMITS ? ctx.quality.tier : 'low', limits = LIMITS[tier], steps = new Steps(), group = new T.Group(), people = new Map(), tools = new Map();
  group.name = 'ending people'; root.add(group);
  const figures = browser ? createFigures({ scene: group, world: ctx.scene, camera: ctx.camera, renderer: ctx.renderer, tier, steps, picture: bitmap }) : null;
  const most = { high: 16, medium: 12, low: 7 }[tier], full = limits.near;
  if (figures) names.slice(0, most).forEach((name, i) => { const person = figures.open(name); people.set(name, { name, person, n: i, since: 0, act: '', last: null, before: null, look: null, evil: null, robes: null, seed: ((i + 1) * 0.377) % 1, tall: 0 }); });
  const crowdRoot = new T.Group(); root.add(crowdRoot);
  const crowd = source.crowd(crowdRoot, { capacity: tier === 'low' ? 160 : 420, shadow: ctx.quality.shadows !== false, far: { low: 34, medium: 60, high: 95 }[tier], close: tier === 'low' ? 0 : undefined });
  const seen = new Set(), fallback = [];
  // One after the other: first everybody in the middle form, then the faces
  let asked = 0; const order = [...people.values()].flatMap((q) => [[q, 1]]); [...people.values()].slice(0, full).forEach((q, i) => order.splice(Math.min(order.length, i * 2 + 1), 0, [q, 0]));
  const ready = (q) => !!q && (q.person.levels[0]?.ready || q.person.levels[1]?.ready);

  /** Tools and robes keep one set of uniforms, whichever level of detail the person has just now; and materials of their own, for the kit shares them */
  const own = (m) => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; };
  function wear(q, g) { q.worn ??= Object.fromEntries(Object.entries(q.uniforms).map(([k, { value: v }]) => [k, { value: v?.clone ? v.clone() : v }])); const made = new Map(); g.traverse((o) => { if (o.material && !Array.isArray(o.material)) { if (!made.has(o.material)) { const m = own(o.material); fading(m, q.worn); made.set(o.material, m); } o.material = made.get(o.material); } }); }
  const sync = (q) => { if (q.worn) for (const k in q.worn) { const a = q.worn[k], b = q.uniforms[k]?.value; if (b === undefined) continue; if (a.value?.copy) a.value.copy(b); else a.value = b; } };
  function tool(q, it) {
    const key = `${q.name}|${it.kind}|${it.hand ?? ''}`; let g = tools.get(key);
    if (!g) { if (it.kind === 'ladle') { g = ladle(); g.scale.set(1.7, 1.7, 1.7); const inner = g; g = new T.Group(); inner.rotation.x = Math.PI / 2; inner.position.y = 0.1; inner.rotation.z = Math.PI; g.add(inner); } else g = createLoad(it.kind); wear(q, g);  group.add(g); tools.set(key, g); }
    g.visible = true; return g;
  }

  return {
    group, steps, figures, people, crowd,
    /** Everybody has all the levels of detail he will get. */
    idle: () => asked >= order.length && !steps.jobs.length,
    /** Share of the important people that can be shown; everybody is asked for in small steps. */
    load(first = []) { while (asked < order.length && (asked < 4 || steps.jobs.length < 5)) { const [q, level] = order[asked++]; figures.want(q.person, level); } steps.run(); const l = first.map((n) => people.get(n)).filter(Boolean); return l.length ? l.filter((q) => q.person.failed || q.person.levels.some((f) => f?.ready)).length / l.length : 1; },
    /** Everybody who can be shown with a face, those with more to do first */
    faces: () => [...people.values()].filter(ready).map((q) => q.name),
    has: (name) => ready(people.get(name)),
    /** @param {number} time seconds, stands still with reduced motion */
    begin(time) { seen.clear(); for (const g of tools.values()) g.visible = false; crowd?.folk.begin(time, ctx.camera); fallback.length = 0; },
    /**
     * Somebody of the cast. at: place in metres of the world, yaw, feet: height, act, t: seconds of the beat, look: point in the world, good, align, dt
     * @returns {any} the pose, null when the crowd plays the part
     */
    show(name, { x, y, z, yaw, act, t, dt, look, align, mood = undefined, robes = null, pace = 0, way = 0, lamp = null, rise = null, clock }) {
      const q = people.get(name), good = align > 0.4;
      if (!ready(q)) { const [folk, sex, stage] = CAST[name] ?? ['lindra', 0, 'adult'], type = stage === 'child' ? 'child' : sex ? 'woman' : 'man'; this.stand({ x, y, z, yaw, act: CROWD[act] ?? 'idle', align, type, people: folk, seed: (q?.seed ?? 0.4), id: `cast ${name}`, look }); return null; }
      const f = q.person.levels[0]?.ready ? q.person.levels[0] : q.person.levels[1], { human, holder, uniforms: u } = f, scale = sized(CAST[name]?.[2]) * (CAST[name]?.[2] === 'child' ? 1.28 / human.height : 1.7 / human.height), s1 = sin(yaw), c1 = cos(yaw);
      if (q.act !== act) { q.before = q.last; q.act = act; q.since = 0; } else q.since += dt;
      if (!seen.has(name) && q.shown !== t && t < 0.11) { q.before = null; q.look = null; q.evil = null; }
      let pose = POSES[act] ? POSES[act](human, t, good) : play(act === 'climb' ? 'walk' : act, human, { t: clock, since: q.since, way: act === 'climb' ? way / scale : 0, seed: q.seed, k: q.seed, good, child: CAST[name]?.[2] === 'child', hand: false, mood: 75, gait: null, lantern: 0 });
      if (rise) for (const k of ['L', 'R']) if (pose.feet?.[k]) { const F = pose.feet[k], [fx, fy, fz] = F.p; F.p = [fx, fy + (rise(x + (fx * c1 + fz * s1) * scale, z + (fz * c1 - fx * s1) * scale) - y) / scale, fz]; }
      if (mood) pose.mood = mood;
      if (q.before && q.since < 0.5) { const k = q.since / 0.5; pose = mix(q.before, pose, k * k * (3 - 2 * k)); } else q.before = null;
      q.last = pose;
      // Eyes and head turn softly to where the picture wants them; now and then they wander
      const wander = 0.05 * sin(clock * 0.7 + q.seed * 9);
      if (look) { const dx = (look[0] - x) / scale, dz = (look[2] - z) / scale; GOAL.set(dx * c1 - dz * s1 + wander, (look[1] - y) / scale, dx * s1 + dz * c1); if (hypot(GOAL.x, GOAL.z) < 0.4) GOAL.z += 0.4; } else GOAL.set(wander * 4, human.height * 0.9, 4);
      if (!q.look) q.look = GOAL.clone(); else { const a0 = atan2(q.look.x, q.look.z), a1 = atan2(GOAL.x, GOAL.z), d0 = hypot(q.look.x, q.look.z), d1 = hypot(GOAL.x, GOAL.z), k = 1 - Math.exp(-dt * 3), a = a0 + (a1 - a0) * k, d = d0 + (d1 - d0) * k; q.look.set(sin(a) * d, q.look.y + (GOAL.y - q.look.y) * k, cos(a) * d); }
      pose.look = q.look;
      const evil = figures.chill(q.person, align); q.evil = evil;
      holder.position.set(0, 0, 0); holder.quaternion.identity(); holder.scale.setScalar(1); holder.updateMatrixWorld(true);
      human.setAlignment(evil); human.pose(clock, pose);
      if (robes) { if (!q.robes) { q.robes = regalia(); q.uniforms = u; wear(q, q.robes.root); } if (q.robes.root.parent !== holder) holder.add(q.robes.root); q.robes.root.visible = true; q.robes.crown.visible = !!robes.crown; q.robes.dress(human, clock, pace, bandOf(human)); } else if (q.robes) q.robes.root.visible = false;
      holder.position.set(x, y, z); holder.quaternion.setFromAxisAngle(UP, yaw); holder.scale.setScalar(scale); flatten(f, pose);
      u.uNear.value = 1; q.uniforms = u; q.tall = human.height * scale; u.uTintWool.value.w = 0; if (u.uWet) u.uWet.value = 0;
      if (u.uLamp) shineOn(u, lamp, ctx.camera.matrixWorldInverse);
      sync(q);
      for (const it of pose.things ?? []) { if (it.kind === 'stool') continue; const g = placeTool(tool(q, it), it, pose, human), at = g.position; at.multiplyScalar(scale); at.set(x + at.x * c1 + at.z * s1, y + at.y, z + at.z * c1 - at.x * s1); g.quaternion.premultiply(holder.quaternion); g.scale.multiplyScalar(scale); }
      seen.add(name); f.shownNow = true; q.shown = t; q.scale = scale; return pose;
    },
    /** Somebody of the crowd. */
    stand({ x, y, z, yaw, act, align, type, people: folk, seed = 0, id, look, variant = 0, speed = 1, expression }) { crowd?.folk.put(x, y, z, yaw, type === 'child' ? 0.94 : 1, align, { type, people: folk, variant, action: act, phase: seed, speed, seed, id, look, expression }); },
    end() {
      crowd?.folk.end();
      for (const q of people.values()) for (const f of q.person.levels) if (f?.holder && !f.priming) { f.holder.visible = !!f.shownNow; f.shownNow = false; }
    },
    dispose() { figures?.dispose(); for (const g of tools.values()) g.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) m?.dispose(); }); crowd?.folk.dispose?.(); group.removeFromParent(); crowdRoot.removeFromParent(); },
  };
}
