// The creatures: one figure of the design session per creature of the simulation, with what it carries, its blanket and thoughts.
// What it holds is drawn by other views; ctx.world.attached (Map id → place in metres) tells them where its paws are,
// ctx.world.bodies (Map id → trunk, head and shoulders) where the hand can lie and who sits with it finds room.

import * as T from 'three';
import { clamp, lerp, ss } from '../kit/random.js';
import { evilness } from '../effects/shared.js';
import { reducedMotion } from '../nature/material.js';
import { Shake } from '../effects/shake.js';
import { createCreature } from '../models/creature/index.js';
import { given, prop } from '../modelSource.js';
import { crowned } from '../../sim/systems/trifles.js';
import { count, taken } from '../spare.js';
import { createBlanket } from '../town/blanket.js';
import { bubbleTexture, groupOf } from '../town/thoughts.js';
import { createStage } from '../town/stage.js';

const TURN = Math.PI / 2048;
/** Between the middles of two fighters, share of both heights; metres of `size` 8 have arms of about 3 */
const APART = 0.4;
/** Speed that fits the steps, in heights per second */
const PACE = { walk: 0.55, carry: 0.5, run: 1.4 };
/** Growing is shown slowly: the figure follows the simulation at most this fast (growth per second); at a new age it stretches and looks at its paws */
const GROW = 0.012, STAGES = [0.3, 0.6, 0.86];
/** What a rebuilt creature does by itself when it has nothing to do, by age: action and, for the small one, how long it sleeps after playing */
const IDLE = [[['chase', 6], ['shake'], ['stretch'], ['groom'], ['stumble'], ['chase']], [['pose'], ['leap'], ['groom'], ['shake'], ['chase'], ['stretch']], [['breeze'], ['groom'], ['pose'], ['yawn'], ['stretch'], ['breeze']]];
/** Share per second with which fur gets wet in full rain, and dries */
const SOAK = 0.12, DRY = 0.022, RAIN = { rain: 0.75, storm: 1, snow: 0.3 };
/** Resource, metres aside and ahead in shares of its height, size */
const LOOT = [['food', 0.02, 0, 1.25], ['wood', -0.1, 0.03, 0.9], ['ore', 0.13, 0.02, 0.85]];
/** Where a crown sits, in heights of the creature: above and before the joint of its head, its radius, how far it leans back (radians) */
const CROWN = { deer: [0.14, 0.02, 0.08, 0.1], panda: [0.18, 0.03, 0.09, 0.1], penguin: [0.145, 0.025, 0.085, 0.1], lion: [0.175, 0.02, 0.1, 0.1], tiger: [0.172, 0.025, 0.088, 0.1], wolf: [0.135, 0.015, 0.08, 0.1], ape: [0.18, 0.03, 0.088, 0.1], cow: [0.165, 0.02, 0.09, 0.1], turtle: [0.2, 0.05, 0.1, 0.1] };
const v1 = new T.Vector3(), v2 = new T.Vector3(), look = new T.Vector3(), q1 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), m4 = new T.Matrix4();

export function createCreatures(ctx) {
  const root = new T.Group(), recs = new Map(), spare = new Map(), stage = createStage(ctx, root), attached = (ctx.world.attached = new Map()), bodies = (ctx.world.bodies = new Map());
  root.name = 'creatures';
  ctx.scene.add(root);
  const quiver = new Shake(ctx.camera, reducedMotion());
  let tick = -1, sim = null, still = 1, stamp = 0;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;

  /** Sort the meshes of a figure: coats of fur that can be left out far away, and small things. */
  function anatomy(object) {
    const same = new Map(), list = [];
    object.traverse((o) => { if (o.isMesh) { if (!same.has(o.geometry)) same.set(o.geometry, []); same.get(o.geometry).push(o); } });
    for (const group of same.values()) group.forEach((o, i) => {
      const coat = o.isSkinnedMesh && group.length > 3;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      list.push({ o, coat, i, r: o.isSkinnedMesh ? 9 : o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) });
    });
    return list;
  }
  const keyOf = (species) => `creature|${species}|${ctx.quality.tier}`;
  function make(c) {
    const old = spare.get(c.species)?.pop();
    let body = old;
    if (!body) {
      const api = taken(keyOf(c.species), () => createCreature(c.species, { quality: ctx.quality.tier })), bones = {};
      count(keyOf(c.species), 1);
      api.object.traverse((o) => { if (o.isBone) bones[o.name] = o; });
      const bubble = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
      bubble.renderOrder = 20; bubble.visible = false; bubble.center.set(0.42, 0);
      body = { api, bones, parts: anatomy(api.object), blanket: createBlanket(root), bubble, actions: new Set(api.actions) };
    }
    root.add(body.api.object, body.bubble);
    body.api.setWet?.(0);
    const r = { wet: 0, wetShown: 0, idle: 0, habit: 0, doze: 0, shown: -1, stage: 0, ...body, id: c.id, species: c.species, yaw: c.rot * TURN, grow: -1, align: -9, pace: 0, x: NaN, z: NaN, played: '', petted: 0, lessonAt: c.lessonAt ?? 0, steps: 0, thought: '', pop: 0, dust: 0, special: 0, near: -1 };
    recs.set(c.id, r);
    return r;
  }
  function retire(r) {
    root.remove(r.api.object, r.bubble); r.blanket.group.visible = false;
    if (!spare.has(r.species)) spare.set(r.species, []);
    spare.get(r.species).push({ api: r.api, bones: r.bones, parts: r.parts, blanket: r.blanket, bubble: r.bubble, actions: r.actions });
  }

  /** Those nobody has used again: another land has other creatures, and each holds much memory. */
  function scrap() {
    for (const [species, list] of spare) for (const b of list) { b.api.dispose(); b.blanket.dispose(); b.bubble.material.dispose(); count(keyOf(species), -1); }
    spare.clear();
  }

  function sync() {
    stamp++;
    for (const c of ctx.sim.all('creature')) {
      let r = recs.get(c.id);
      if (r && r.species !== c.species) { retire(r); recs.delete(c.id); r = null; }
      r ??= make(c);
      r.c = c; r.stamp = stamp;
      r.grow = clamp(c.grow / 1000);
      if (r.shown < 0) { r.shown = r.grow; r.size = lerp(2, 12, r.shown); r.stage = STAGES.filter((s) => r.shown >= s).length; r.api.setGrowth(r.shown); }
      const align = clamp(0.5 + c.align / 2000);
      if (Math.abs(align - r.align) > 0.004) { r.align = align; r.api.setAlignment(align); }
      if ((c.lessonAt ?? 0) !== r.lessonAt) { r.lessonAt = c.lessonAt; if (c.lesson > 0) r.petted = 1.2; else r.petted = 0; }
      choose(r, c);
    }
    for (const r of recs.values()) if (r.stamp !== stamp) { recs.delete(r.id); bodies.delete(r.id); retire(r); }
  }

  /** Grows slowly and visibly, whatever the speed of the game. A new age is a small scene of its own. */
  function grow(r, dt) {
    if (Math.abs(r.grow - r.shown) < 1e-4 || !(dt > 0)) return;
    const step = GROW * dt * (1 + Math.max(0, Math.abs(r.grow - r.shown) - 0.05) * 20);
    r.shown += clamp(r.grow - r.shown, -step, step); r.size = lerp(2, 12, r.shown);
    if (Math.abs(r.shown - (r.drawn ?? -1)) > 0.0008 || r.shown === r.grow) { r.drawn = r.shown; r.api.setGrowth(r.shown); }
    const stage = STAGES.filter((s) => r.shown >= s).length;
    if (stage > r.stage && r.actions.has('stretch') && (r.api.action === 'idle' || r.api.action === 'sit')) { r.stage = stage; r.api.play('stretch'); } else if (stage < r.stage) r.stage = stage;
  }
  /** Nobody wants anything: a habit now and then. The small one falls asleep over its game. */
  function bored(r, dt) {
    const { api } = r;
    if (r.doze > 0 && (r.doze -= dt) <= 0 && api.action === 'sleep' && r.c.anim === 'idle') api.play('stretch');
    if (!api.setDetail || r.c.anim !== 'idle' || api.action !== 'idle' || r.near < 6) { r.idle = 0; return; }
    if ((r.idle += dt) < 9 + ((r.id * 7 + r.habit * 5) % 9)) return;
    const list = IDLE[r.shown < 0.3 ? 0 : r.shown < 0.8 ? 1 : 2], [any, doze] = list[(r.id + r.habit++) % list.length], name = { breeze: api.habits?.[0], groom: api.habits?.[1] }[any] ?? any; r.idle = 0;
    if (!r.actions.has(name)) return;
    r.doze = doze ? doze + 5 : 0; api.play(name, doze ? { then: 'sleep' } : {});
  }
  /** Fur in the rain: wet within some seconds, dry again after a minute. Good or evil makes no difference to the water. */
  function weather(r, dt, pos) {
    const w = ctx.sim.weather, fall = (RAIN[w?.kind] ?? 0) * clamp((w?.strength ?? 0) / 1000), swim = pos.y < -0.3 ? 1 : 0, want = Math.max(fall, swim);
    const wet = clamp(r.wet + (want > r.wet ? SOAK * want : -DRY) * dt, 0, Math.max(r.wet, want));
    if (Math.abs(wet - r.wetShown) > 0.01 || (wet === 0) !== (r.wetShown === 0)) { r.wetShown = wet; r.api.setWet?.(wet); }
    r.wet = wet; r.api.setWind?.(clamp((w?.wind?.speed ?? 0) / 14000));
  }

  /** Which action, and when does a short one start again? */
  function choose(r, c) {
    const key = `${c.anim}|${c.act}|${c.leg?.n ?? 0}|${c.leg?.do ?? ''}`;
    if (key === r.played) return;
    const before = r.played.split('|')[0];
    let name = r.actions.has(c.anim) ? c.anim : 'idle', then;
    if (c.act === 'quirk.mane' && c.step === 2) name = r.special++ % 2 ? 'pose' : 'shake'; // the lion shows its mane
    else if (name === 'sleep' && before !== 'sleep' && r.actions.has(r.api.bedtime ?? 'yawn')) { name = r.api.bedtime ?? 'yawn'; then = 'sleep'; }
    else if (name === 'eat') then = 'eat';
    r.played = key;
    if (!r.actions.has(name)) name = 'idle';
    if (name === r.api.action && (PACE[name] || name === 'idle' || name === 'sleep' || name === 'sit')) return;
    r.api.play(name, then && r.actions.has(then) ? { then } : {});
  }

  /** Leave out what nobody can see: small parts and every other coat of fur. */
  function thin(r, distance) {
    const h = ctx.renderer?.getDrawingBufferSize?.(size).y ?? 900, px = (h * 0.5 * (ctx.camera.projectionMatrix.elements[5] || 2.7)) / Math.max(1, distance) * (r.size / 8.1), step = Math.round(Math.log2(Math.max(0.01, px)) * 2);
    if (step === r.near) return;
    r.near = step;
    if (r.api.setDetail) { r.api.setDetail(px > 45 ? 0 : px > 20 ? 1 : px > 8 ? 2 : 3); return; }
    const skip = px > 40 ? 1 : px > 18 ? 2 : 4;
    for (const { o, coat, i, r: radius } of r.parts) o.layers.mask = (coat ? i % skip === 0 : radius * px > 1.3) ? 1 : 0;
  }
  const size = new T.Vector2(), tilt = new T.Quaternion(), RIGHT = new T.Vector3(1, 0, 0);

  /** Whoever has found all the small hidden things: a wreath for a good creature, thorns for an evil one (models/props/trifles.js) */
  function crown(r) {
    const { head } = r.bones, at = CROWN[r.species];
    if (!head || !at) return;
    const [up, ahead, wide, back] = at, h = r.api.height ?? r.size;
    head.getWorldPosition(v1); head.getWorldQuaternion(q1); // every bone is unrotated at rest (hero/skeleton.js)
    v1.add(v2.set(0, up * h, ahead * h).applyQuaternion(q1));
    stage.put(stage.pool('crown', () => prop('crown')), m4.compose(v1, q1.multiply(tilt.setFromAxisAngle(RIGHT, -back)), v2.setScalar(wide * h)), r.align);
  }

  function carried(c, x, y, z, yaw) {
    const res = c.carry?.res;
    if (!res) return;
    const s = 0.5 + ss(0, 1200, c.carry.amount ?? 0) * 1.5;
    stage.put(stage.pool(res, () => given(`pile_${res}`, 1) ?? prop(res)), m4.compose(v2.set(x, y - 0.4 * s, z), q1.setFromAxisAngle(UP, yaw), v1.setScalar(s)), ctx.align.at(x, z));
  }

  /** What it hoards lies under it, between its arms: food, wood and ore in one heap, so that the greed can be read */
  function loot(r, pos) {
    const s = r.size * lerp(0.085, 0.13, Math.abs(bodies.get(r.id)?.along.y ?? 1)), ahead = r.size * lerp(0.24, 0.19, Math.abs(bodies.get(r.id)?.along.y ?? 1));
    for (const [res, side, more, big] of LOOT) { const x = pos.x + Math.sin(r.yaw) * (ahead + more * r.size) + Math.cos(r.yaw) * side * r.size, z = pos.z + Math.cos(r.yaw) * (ahead + more * r.size) - Math.sin(r.yaw) * side * r.size; stage.put(stage.pool(res, () => given(`pile_${res}`, 1) ?? prop(res)), m4.compose(v2.set(x, ground(x, z), z), q1.setFromAxisAngle(UP, r.yaw + side * 9), v1.setScalar(s * big)), ctx.align.at(x, z)); }
  }

  /** Two that fight stand face to face with room for their arms, whatever their size. Only drawn; the simulation knows nothing of it. */
  function ring(r, pos, frame) {
    const foe = r.c.act === 'duel' ? recs.get(r.c.fight?.foe) : null, at = foe && frame.pos(foe.id);
    r.facing = null;
    let want = 0;
    if (at) {
      let dx = at.x - pos.x, dz = at.z - pos.z; const d = Math.hypot(dx, dz);
      if (d > 0.05) { dx /= d; dz /= d; } else { const s = r.id < foe.id ? 1 : -1; dx = s; dz = 0; }
      r.facing = Math.atan2(dx, dz); r.ax = -dx; r.az = -dz;
      r.foeAt = { x: at.x, y: at.y + foe.size * 0.75, z: at.z };
      // The smaller one gives way more, a heavy one hardly moves
      want = Math.max(0, (r.size + foe.size) * APART - d) * (foe.size / (r.size + foe.size));
      if (still < 0.4 && want > 0.05 && r.id < foe.id && (r.scuffle = (r.scuffle ?? 0) + frame.dt) > 0.3) {
        r.scuffle = 0;
        const k = foe.size / (r.size + foe.size), x = pos.x + dx * d * (1 - k), z = pos.z + dz * d * (1 - k), s = Math.min(r.size, foe.size);
        if (ground(x, z) > 0.1) ctx.world.particles?.emit({ x, y: ground(x, z) + 0.2, z, count: 4, colour: ctx.align.at(x, z) > 0.3 ? ['#cdb88f', '#e2d5bd'] : ['#7f8794', '#5c606c'], spread: s * 0.16, speed: 0.8 + s * 0.08, up: 0.7, size: 0.3 + s * 0.06, grow: 2.2, life: 1.3, gravity: -0.05, drag: 1.5, soft: 1, alpha: 0.3 });
      }
    }
    r.apart = (r.apart ?? 0) + (want - (r.apart ?? 0)) * Math.min(1, frame.dt * 5);
    if (r.apart < 0.01) return pos;
    const x = pos.x + r.ax * r.apart, z = pos.z + r.az * r.apart;
    return { x, y: pos.y + ground(x, z) - ground(pos.x, pos.z), z };
  }

  /** Where trunk, head and shoulders are right now, in metres; along: from the hips to the chest */
  function body({ id, bones: b, api, yaw }) {
    if (!b.chest || !b.hips || !b.head) return;
    let o = bodies.get(id); if (!o) bodies.set(id, (o = { trunk: new T.Vector3(), along: new T.Vector3(), head: new T.Vector3(), L: new T.Vector3(), R: new T.Vector3(), size: 0, wide: 0, yaw: 0 }));
    b.hips.getWorldPosition(v1); b.chest.getWorldPosition(o.trunk); b.head.getWorldPosition(o.head); (b.armL ?? b.chest).getWorldPosition(o.L); (b.armR ?? b.chest).getWorldPosition(o.R);
    o.along.copy(o.trunk).sub(v1); if (o.along.lengthSq() < 1e-6) o.along.set(0, 1, 0); o.along.normalize(); o.trunk.lerp(v1, 0.34); o.size = api.height ?? 2; o.wide = o.L.distanceTo(o.R) * 0.55 + o.size * 0.02; o.yaw = yaw; // with its fur
  }

  function draw(r, frame) {
    const { c, api } = r, { dt } = frame, real = frame.pos(c.id);
    if (!real) return;
    const pos = ring(r, real, frame), o = api.object, dx = real.x - r.x, dz = real.z - r.z, way = Math.hypot(dx, dz), running = still < 0.4;
    if (way < 8 && dt > 0 && still < 0.15) r.pace += (way / dt - r.pace) * Math.min(1, dt * 6);
    r.x = real.x; r.z = real.z;
    let turn = (r.facing ?? c.rot * TURN) - r.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    if (running) r.yaw += turn * Math.min(1, dt * 4);
    o.position.set(pos.x, pos.y, pos.z); o.rotation.y = r.yaw;
    // Steps as fast as it moves; at higher speeds of the game everything else runs a little faster as well
    const natural = PACE[api.action], rate = !running ? 0 : natural ? clamp(r.pace / (natural * r.size), 0.35, 3) : 1;
    // Looks at its goal, at the hand when it is close, else ahead
    const target = c.target ? frame.pos(c.target) : null, { hand } = ctx, at = hand.at ?? hand, handNear = hand.visible && Math.hypot(at.x - pos.x, at.z - pos.z) < 14 + r.size * 2;
    if (r.facing !== null) look.set(r.foeAt.x, r.foeAt.y, r.foeAt.z); else if (handNear && (!c.act || r.petted > 0 || !target)) look.set(at.x, at.y, at.z); else if (target && Math.hypot(target.x - pos.x, target.z - pos.z) > 0.5) look.set(target.x, target.y + 1, target.z); else look.set(pos.x + Math.sin(r.yaw) * 20, pos.y + r.size * 0.75, pos.z + Math.cos(r.yaw) * 20);
    api.lookAt(look);
    grow(r, running ? dt : 0); weather(r, dt, pos); if (running) bored(r, dt);
    r.petted = Math.max(0, r.petted - dt); api.setPetted(r.petted > 0);
    if (dt > 0) api.update(Math.min(0.1, dt * rate) || 0.0001);
    o.updateMatrixWorld(true);
    thin(r, v1.copy(ctx.camera.position).distanceTo(o.position));

    body(r);
    if (crowned(ctx.sim.gods[c.god])) crown(r);
    // Between the paws
    if (c.holds || c.carry) {
      const { handL, handR } = r.bones;
      if (api.grip) api.grip(v1); else if (handL && handR) { handL.getWorldPosition(v1); handR.getWorldPosition(v2); v1.add(v2).multiplyScalar(0.5); } else v1.set(pos.x, pos.y + r.size * 0.45, pos.z);
      if (!api.grip) { v1.x += Math.sin(r.yaw) * r.size * 0.05; v1.z += Math.cos(r.yaw) * r.size * 0.05; }
      if (c.holds) attached.set(c.holds, { x: v1.x, y: v1.y, z: v1.z }); else carried(c, v1.x, v1.y, v1.z, r.yaw);
    }
    if (c.anim === 'hoard') loot(r, pos);
    // Dust under the feet, twice per stride
    if (natural && running && r.pace > 0.5) {
      r.steps += way / (r.size * 0.38);
      if (r.steps > 1) { r.steps %= 1; r.foot = -(r.foot ?? 1); if (r.size > 7) quiver.add(pos.x, pos.z, 0.14 * (r.size / 12) ** 2); /* the ground trembles a little */ const s = r.foot * r.size * 0.09, x = pos.x + Math.cos(r.yaw) * s, z = pos.z - Math.sin(r.yaw) * s; if (ground(x, z) > 0.1) ctx.world.particles?.emit({ x, y: ground(x, z) + 0.1, z, count: Math.round(2 + r.size * 0.4), colour: ctx.align.at(x, z) > 0.3 ? ['#cdb88f', '#b9a27c'] : ['#7f8794', '#5c606c'], spread: r.size * 0.05, speed: 0.6 + r.size * 0.08, up: 0.5 + r.size * 0.05, size: 0.3 + r.size * 0.05, grow: 2.4, life: 0.9, gravity: -0.1, drag: 2.4, soft: 1, alpha: 0.36 }); }
    }
    // Its blanket: before a building, or at the place itself
    const leash = c.leash?.unseen ? null : c.leash, b = leash?.target ? ctx.sim.get(leash.target) : null, spot = b ? frame.pos(b.id) : null;
    r.blanket.update(leash, ground, ctx.sim.terrain.version, leash && { x: spot?.x ?? leash.x / 1000, z: spot?.z ?? leash.z / 1000, off: b?.d ? Math.max(b.w, b.d) / 2000 + 2.5 : 0, size: r.api.height }, evilness(r.align), c.role);
    // Thoughts
    const want = c.thought && c.act !== 'duel' ? groupOf(c.thought) : '';
    if (want && want !== r.thought) { r.thought = want; r.bubble.material.map = bubbleTexture(want); r.bubble.material.needsUpdate = true; r.pop = Math.min(r.pop, 0.25); }
    r.pop = clamp(r.pop + (want ? 4 : -5) * dt);
    r.bubble.visible = r.pop > 0.01;
    if (r.bubble.visible) {
      (r.bones.head ?? o).getWorldPosition(v2);
      const d = v2.distanceTo(ctx.camera.position), s = clamp(d * 0.062, 1.4, 16) * (1 + 0.18 * Math.sin(r.pop * Math.PI)) * r.pop;
      r.bubble.position.set(v2.x, v2.y + r.size * 0.17 + Math.sin(frame.time * 1.8) * 0.02 * s, v2.z); r.bubble.scale.set(s, s, 1);
    }
  }

  return {
    stats: { recs, spare, attached },
    update(frame) {
      if (sim !== ctx.sim || tick !== ctx.sim.tick) { const other = sim !== ctx.sim; sim = ctx.sim; tick = sim.tick; still = 0; sync(); if (other) scrap(); } else still += frame.dt;
      attached.clear();
      stage.begin();
      for (const r of recs.values()) draw(r, frame);
      stage.flush();
      quiver.update(frame);
    },
    event(e) {
      if (!['creatureFaint', 'creatureWake', 'blow'].includes(e.type)) return;
      const r = recs.get(e.id), x = e.x / 1000, z = e.z / 1000;
      if (!r) return;
      if (e.type === 'blow') ctx.world.particles?.emit({ x, y: ground(x, z) + 1, z, count: 10, colour: ['#fff3c8', '#e2d5bd'], spread: 0.6, speed: 3, up: 2.4, size: 0.4, life: 0.6, gravity: 2, soft: 0.7 });
      else ctx.world.particles?.emit({ x, y: ground(x, z) + r.size * 0.3, z, count: 26, colour: e.type === 'creatureWake' ? ['#ffe08a', '#fff3c8'] : ['#cdb88f', '#b9a27c'], spread: r.size * 0.3, speed: 2, up: 2, size: 0.8, grow: 1.8, life: 1.6, gravity: -0.1, drag: 1.4, soft: 1, glow: e.type === 'creatureWake' ? 0.8 : 0, alpha: 0.6 });
    },
    rebuild() { for (const r of recs.values()) retire(r); recs.clear(); attached.clear(); bodies.clear(); sim = null; tick = -1; },
    dispose() {
      for (const r of recs.values()) retire(r);
      recs.clear(); attached.clear();
      scrap();
      stage.dispose();
      if (ctx.world.attached === attached) ctx.world.attached = null;
      if (ctx.world.bodies === bodies) ctx.world.bodies = null;
      ctx.scene.remove(root);
    },
  };
}
