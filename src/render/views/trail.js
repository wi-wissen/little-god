// What the hand and the creatures leave behind: flowers when good, withered tufts and drops of peat when evil; under the feet of an evil
// creature the grass withers for some seconds. Butterflies over good meadows. Five draw calls at most.

import * as T from 'three';
import { clamp, lerp, seeded, ss } from '../kit/random.js';
import { AlignMap } from '../alignMap.js';
import { SIZE, noise } from '../../sim/terrain.js';
import { Pool } from '../nature/pool.js';
import { reducedMotion } from '../nature/material.js';
import { FESTIVAL, butterflyModel, flowerModel, frostModel } from '../nature/ground.js';
import { flowerOf } from '../nature/leaves.js';

const LIFE = 9, STEP = 0.8, REACH = 16; // seconds, metres between marks, greatest height of the hand
/** Number of the flower and brightness, see foliage() in nature/material.js */
const PETALS = FESTIVAL.map((c) => new T.Color().setRGB(flowerOf(new T.Color(c)), 1, 0)), WINGS = ['#ffd23f', '#ff8a5c', '#7cc4ee', '#fff6ea', '#ff5d73', '#c78be0'].map((c) => new T.Color(c));
const look = new T.Matrix4();
/** Tracks of creatures: seconds, step as a share of the height, least length of a step (m), farthest from the camera (m) */
const TRACK = { life: 14, wither: 7, step: 0.3, least: 0.9, far: 170 };
const UP = new T.Vector3(0, 1, 0);

/** Withered grass of about 2 m with a soft uneven rim, lying flat; the colour of a corner has its own opacity, `fade` that of the whole patch. */
export function scorchModel(most = 1) {
  const n = 24, c = new T.Color('#5d5632'), pos = [0, 0, 0], rgba = [c.r, c.g, c.b, 0.34], index = [];
  const ring = (r, wild, alpha) => { for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, d = r * (1 + wild * Math.sin(t * 3 + 0.6) * Math.cos(t * 2 + 1)); pos.push(Math.cos(t) * d, 0, Math.sin(t) * d); rgba.push(c.r, c.g, c.b, alpha); } };
  ring(0.45, 0.2, 0.3); ring(0.8, 0.3, 0.15); ring(1.2, 0.35, 0);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    index.push(0, 1 + j, 1 + i);
    for (let k = 0; k < 2; k++) { const a = 1 + k * n, b = a + n; index.push(a + i, a + j, b + i, a + j, b + j, b + i); }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgba, 4));
  geometry.setAttribute('fade', new T.InstancedBufferAttribute(new Float32Array(most), 1).setUsage(T.DynamicDrawUsage));
  geometry.setIndex(index);
  const material = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  material.onBeforeCompile = (shader) => { shader.vertexShader = `attribute float fade;\n${shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.a *= fade;')}`; };
  return { geometry, material };
}

export function createTrail(ctx) {
  const { quality } = ctx, max = Math.round(200 * Math.max(0.4, quality.scatter)), { rnd, rr } = seeded(311);
  const flowers = new Pool(ctx.scene, flowerModel(false), { capacity: 64, shadow: false }), frost = new Pool(ctx.scene, frostModel(), { capacity: 64, shadow: false });
  const swarm = new Pool(ctx.scene, butterflyModel(), { capacity: 16, shadow: false });
  // Tracks of creatures: things that grow (drawn with those of the hand) and withered patches
  const most = Math.round(170 * Math.max(0.35, quality.scatter)), patches = Math.round(most * 0.4), tracks = [], burns = [], feet = new Map(), scorch = scorchModel(patches + 4), { fade } = scorch.geometry.attributes;
  const burnt = new T.InstancedMesh(scorch.geometry, scorch.material, patches + 4);
  burnt.instanceMatrix.setUsage(T.DynamicDrawUsage); burnt.frustumCulled = false; burnt.count = 0; burnt.renderOrder = 1; burnt.receiveShadow = true; burnt.name = 'scorch';
  ctx.scene.add(burnt);
  const marks = [], bugs = reducedMotion() ? [] : Array.from({ length: Math.round(16 * quality.scatter) }, (_, i) => ({ p: rr(0, 60), c: WINGS[i % WINGS.length], home: null, s: 0 }));
  let last = null, sparks = 0;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
  const size = SIZE / 1000, inside = (x, z) => x > 0 && z > 0 && x < size && z < size;

  /** @param {any[]} list where to put it @param {number} [wide] of the foot @param {number} [long] seconds */
  function mark(x, z, a, list = marks, limit = max, wide = 1, long = LIFE) {
    const evil = a < 0.5, k = Math.abs(a - 0.5) * 2;
    for (let i = 0, n = evil ? 2 : 3; i < n; i++) {
      if (rnd() > 0.35 + k) continue;
      const t = rnd() * 6.28, d = (0.3 + rnd() * 1.3) * wide, px = x + Math.cos(t) * d, pz = z + Math.sin(t) * d;
      if (!inside(px, pz)) continue;
      const y = ground(px, pz);
      if (y < 0.4 || ctx.sim.terrain.slopeAt(Math.round(px * 1000), Math.round(pz * 1000)) > 750) continue;
      list.push({ x: px, y: y - 0.02, z: pz, rot: rnd() * 6.28, s: rr(0.8, 1.35), c: PETALS[Math.floor(rnd() * PETALS.length)], t: -rnd() * 0.25, life: long * rr(0.75, 1.2) * (evil ? 0.7 : 1), evil });
    }
    while (list.length > limit) list.shift();
  }

  /** A foot of a creature touches the ground. */
  function tread(x, z, a, tall) {
    mark(x, z, a, tracks, most, 0.35 + tall * 0.09, TRACK.life);
    if (a > 0.5 || !inside(x, z)) return;
    const y = ground(x, z);
    if (y < 0.3) return;
    const d = 0.7, normal = new T.Vector3(ground(x - d, z) - ground(x + d, z), 2 * d, ground(x, z - d) - ground(x, z + d)).normalize();
    const q = new T.Quaternion().setFromUnitVectors(UP, normal).multiply(new T.Quaternion().setFromAxisAngle(UP, rnd() * 6.28));
    burns.push({ x, y: y + 0.05, z, q, s: (0.3 + tall * 0.055) * rr(0.85, 1.15), k: Math.min(1, 0.4 + 1.2 * (0.5 - a)), t: 0, life: TRACK.wither * rr(0.9, 1.3) });
    if (burns.length > patches) burns.shift();
  }

  function walk(frame) {
    const list = ctx.sim.list('creature'), eye = ctx.camera.position;
    for (let i = 0; i < list.length; i++) {
      const c = list[i], a = 0.5 + (c.align ?? 0) / 2000, p = frame.pos(c.id);
      let f = feet.get(c.id);
      if (!f) feet.set(c.id, (f = { x: NaN, z: 0, side: 1 }));
      const far = !p || c.fly || c.heldBy !== undefined || Math.abs(a - 0.5) < 0.08 || Math.abs(p.x - eye.x) + Math.abs(p.z - eye.z) > TRACK.far * 1.4;
      if (far) { f.x = NaN; continue; }
      const dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz), tall = lerp(2, 12, clamp((c.grow ?? 0) / 1000)), step = Math.max(TRACK.least, tall * TRACK.step);
      if (!(d < 25)) { f.x = p.x; f.z = p.z; continue; } // first seen, or it was carried away
      if (d < step) continue;
      f.x = p.x; f.z = p.z; f.side = -f.side;
      const s = (f.side * tall * 0.09) / d;
      tread(p.x + dz * s, p.z - dx * s, a, tall);
    }
    if (feet.size > list.length + 8) feet.clear();
  }

  function follow(dt) {
    const { visible } = ctx.hand, { x, y, z } = ctx.hand.at ?? ctx.hand, a = AlignMap.of(ctx.sim.gods[ctx.god ?? 0]), h = inside(x, z) ? ground(x, z) : -1;
    if (!visible || h < 0.3 || y - h > REACH || Math.abs(a - 0.5) < 0.08) { last = null; return; }
    if (!last) { last = { x, z }; return; }
    const d = Math.hypot(x - last.x, z - last.z);
    if (d > 25) { last = { x, z }; return; } // the camera jumped
    const n = Math.min(12, Math.floor(d / STEP));
    if (n) { const sx = (x - last.x) / d, sz = (z - last.z) / d; for (let i = 0; i < n; i++) { last.x += sx * STEP; last.z += sz * STEP; mark(last.x, last.z, a); } if (n === 12) last = { x, z }; }
    if (a < 0.42) {
      sparks += dt * (2 + Math.min(30, (d / Math.max(dt, 0.001)) * 1.2)) * (quality.scatter + 0.2);
      const count = Math.floor(sparks);
      sparks -= count;
      if (count) ctx.world.particles?.emit({ x, y: h + 0.15, z, count, colour: ['#6f664e', '#4a4234', '#8d8468'], spread: 0.9, speed: 0.6, up: 1.5, size: 0.12, life: 1.1, gravity: 4, drag: 0.4, soft: 0.4, alpha: 0.8 });
    }
  }

  function draw(dt) {
    scorched(dt);
    const had = flowers.count + frost.count;
    if (!marks.length && !tracks.length && !had) return;
    flowers.begin(); frost.begin();
    grow(marks, dt); grow(tracks, dt);
    flowers.end(); frost.end();
  }
  function scorched(dt) {
    if (!burns.length && !burnt.count) return;
    let n = 0;
    for (let i = burns.length - 1; i >= 0; i--) {
      const b = burns[i];
      b.t += dt;
      if (b.t > b.life) { burns.splice(i, 1); continue; }
      fade.array[n] = b.k * ss(0, 0.6, b.t) * (1 - ss(b.life * 0.4, b.life, b.t));
      burnt.setMatrixAt(n++, look.compose(pos.set(b.x, b.y, b.z), b.q, grow3.setScalar(b.s)));
    }
    fade.needsUpdate = true;
    burnt.count = n; burnt.visible = n > 0; burnt.instanceMatrix.needsUpdate = true;
  }
  function grow(list, dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      m.t += dt;
      if (m.t > m.life) { list.splice(i, 1); continue; }
      const up = ss(0, 0.45, m.t), s = m.s * up * (1 + Math.sin(up * Math.PI) * 0.25) * (1 - ss(m.life - 1.8, m.life, m.t));
      if (s > 0.01) (m.evil ? frost : flowers).put(m.x, m.y, m.z, m.rot, s, m.evil ? 0 : 1, m.evil ? undefined : m.c);
    }
  }

  const ray = new T.Vector3(), pos = new T.Vector3(), next = new T.Vector3(), grow3 = new T.Vector3();
  /** Good meadow with flowers? Same patches as the ground decoration. */
  const meadow = (x, z) => { if (!inside(x, z)) return false; const y = ground(x, z); return y > 1 && y < 40 && ctx.align.at(x, z) > 0.62 && noise(5, Math.round(x * 1000), Math.round(z * 1000), 14000) > 520; };
  const path = (b, t, out) => out.set(b.home.x + Math.sin(t * 0.7 + b.p) * 2.6 + Math.sin(t * 1.9 + b.p) * 0.5, b.home.y + 1 + Math.sin(t * 1.3 + b.p * 2) * 0.5, b.home.z + Math.cos(t * 0.6 + b.p * 1.3) * 2.6);
  function flutter({ time, dt }) {
    if (!bugs.length) return;
    const had = swarm.count, day = ctx.world.daylight ?? 1, { camera } = ctx;
    camera.getWorldDirection(ray);
    const reach = Math.min(90, ray.y < -0.05 ? camera.position.y / -ray.y : 40), fx = camera.position.x + ray.x * reach, fz = camera.position.z + ray.z * reach;
    swarm.begin();
    for (const b of bugs) {
      const stay = b.home && day > 0.35 && Math.hypot(b.home.x - fx, b.home.z - fz) < 45 && ctx.align.at(b.home.x, b.home.z) > 0.6;
      b.s = Math.max(0, Math.min(1, b.s + (stay ? dt : -dt) * 0.8));
      if (!b.s && !stay) { // look for another meadow, one try per frame
        b.home = null;
        const x = fx + (rnd() - 0.5) * 60, z = fz + (rnd() - 0.5) * 60;
        if (day > 0.35 && meadow(x, z)) b.home = { x, y: ground(x, z), z };
        continue;
      }
      path(b, time, pos); path(b, time + 0.1, next);
      next.y = pos.y;
      look.lookAt(next, pos, UP).scale(grow3.setScalar(b.s * 1.15)).setPosition(pos.x, Math.max(pos.y, ground(pos.x, pos.z) + 0.5), pos.z);
      swarm.putMatrix(look, 1, b.c);
    }
    if (swarm.count || had) swarm.end();
  }

  return {
    get stats() { return { marks, tracks, burns, flowers: flowers.count, frost: frost.count, butterflies: swarm.count }; },
    update(frame) { follow(frame.dt); walk(frame); draw(frame.dt); flutter(frame); },
    rebuild() { marks.length = tracks.length = burns.length = 0; feet.clear(); last = null; for (const b of bugs) { b.home = null; b.s = 0; } },
    dispose() { flowers.dispose(); frost.dispose(); swarm.dispose(); ctx.scene.remove(burnt); burnt.dispose(); scorch.geometry.dispose(); scorch.material.dispose(); },
  };
}
