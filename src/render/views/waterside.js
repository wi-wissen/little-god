// Life at the water, only to look at: ducks, fish, a jetty with boats for every people at the sea, spray at the rocks, steam over burnt
// water, mist over that of the moor, rings where hand and creature wade. Low quality has the rings only.

import * as T from 'three';
import { seeded, ss } from '../kit/random.js';
import { prop } from '../modelSource.js';
import { lookOf } from '../nature/looks.js';
import { reducedMotion } from '../nature/material.js';
import { Pool } from '../nature/pool.js';
import { ownAt, reachAt, seaUniforms } from '../nature/sea.js';
import { carried } from '../nature/wind.js';
import { KINDS, duckModel, homes, jettyAt, minnowModel, swim } from '../nature/waterlife.js';
import { createStage } from '../town/stage.js';
import { formOf } from './buildings.js';

/** Metres up to which each kind is drawn; young ones of a duck, fish of a shoal; seconds between two looks at the houses */
const SIGHT = { duck: 110, fish: 60 }, YOUNG = 4, SHOAL = 9, EVERY = 2.5;
/** Metres from which things flee the hand */
const SHY = 4.5;
const m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), at = new T.Vector3(), size = new T.Vector3(), UP = new T.Vector3(0, 1, 0), ROLL = new T.Vector3(0, 0, 1), WHITE = new T.Color('#ffffff'), dir = new T.Vector3();

export function createWaterside(ctx) {
  const root = new T.Group(), full = ctx.quality.detail, calm = reducedMotion(), { rnd } = seeded(3310), stage = full ? createStage(ctx, root) : null, wading = new Map();
  root.name = 'waterside'; ctx.scene.add(root);
  let land = null, look = null, ducks = [], fish = [], spots = [], surfs = [], waited = EVERY, seen = '', mist = 0, spray = 0, pools = null, topV = -1;
  const ground = (x, z) => ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;

  /** Houses, trees and boats in the way? */
  function freeAt(sim) {
    const list = []; for (const k of ['building', 'tree', 'rock']) for (const e of sim.all(k)) list.push([e.x / 1000, e.z / 1000, k === 'building' ? Math.max(e.w ?? 0, e.d ?? 0) / 2000 : 0.5]);
    for (const p of sim.def.props ?? []) list.push([p.x / 1000, p.z / 1000, 4]);
    return (x, z, r) => list.every(([a, b, q]) => Math.abs(a - x) > q + r || Math.abs(b - z) > q + r);
  }
  function settle() {
    const { sim } = ctx, now = `${sim.land}|${sim.terrain.version}|${sim.count('building')}|${sim.count('town')}`;
    if (now === seen) return;
    seen = now;
    const free = freeAt(sim), old = spots;
    spots = [];
    for (const t of sim.all('town')) {
      const X = t.x / 1000, Z = t.z / 1000, was = old.find((s) => s.town === t.id), spot = was && free(was.x, was.z, 4) && Math.abs(ground(was.x, was.z) + 0.15) < 0.4 ? was : jettyAt(sim.terrain, X, Z, free);
      if (spot && !spots.some((s) => Math.hypot(s.x - spot.x, s.z - spot.z) < 20)) spots.push({ ...spot, town: t.id });
    }
    ducks = homes(sim.terrain, 'duck'); fish = homes(sim.terrain, 'fish');
  }

  function harbour(time) {
    stage.begin();
    if (spots.length) {
      const jetty = stage.pool('jetty', () => prop('jetty', 0)), boat = stage.pool('boat', () => prop('boat', 1));
      for (const s of spots) {
        const a = ctx.align.at(s.x, s.z), form = formOf(a), sin = Math.sin(s.a), cos = Math.cos(s.a);
        size.setScalar(1);
        jetty?.putMatrix(m4.compose(at.set(s.x, 0, s.z), q1.setFromAxisAngle(UP, s.a), size), form, WHITE);
        // Two boats at their ropes; they nod with the waves
        size.setScalar(0.62);
        if (boat) for (const [side, along, turn] of [[1, 2.4, 0.12], [-1, 1.7, Math.PI - 0.16]]) {
          const x = s.x + sin * along + cos * side * 2.15, z = s.z + cos * along - sin * side * 2.15, t = time * (calm ? 0.3 : 1) + x;
          q1.setFromAxisAngle(UP, s.a + turn + Math.sin(t * 0.31) * 0.05).multiply(q2.setFromAxisAngle(ROLL, Math.sin(t * 0.9) * 0.05));
          boat.putMatrix(m4.compose(at.set(x, Math.sin(t * 1.1) * 0.05, z), q1, size), form, WHITE);
        }
      }
    }
    stage.flush();
  }

  /** Away from the hand. @returns {[number, number]} */
  function shy(x, z) {
    const { hand } = ctx, p = hand.at ?? hand;
    if (!hand.visible || p.y > 6) return [0, 0];
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1, k = 1 - ss(0.4, 1, d / SHY);
    return [(dx / d) * k * 2.4, (dz / d) * k * 2.4];
  }

  function swimmers(time, dt) {
    pools ??= { duck: new Pool(root, duckModel(), { capacity: 8, shadow: false }), young: new Pool(root, duckModel(true), { capacity: 24, shadow: false }), fish: new Pool(root, minnowModel(), { capacity: 40, shadow: false }) };
    for (const k in pools) pools[k].begin();
    const eye = ctx.camera.position, t = calm ? time * 0.4 : time, near = (h, far) => Math.hypot(h.x - eye.x, h.z - eye.z, eye.y) < far;
    for (const h of ducks) {
      if (!near(h, SIGHT.duck)) continue;
      const a = formOf(ctx.align.at(h.x, h.z)), n = a > 0.4 ? YOUNG : 1; // the moor has a few coots
      for (let i = 0; i <= n; i++) {
        // The young ones follow in a row, not quite in line
        const [x, z, yaw] = swim(t - (i ? 1.6 + i * 1.15 : 0), h, KINDS.duck.reach), [dx, dz] = shy(x, z), wag = i ? Math.sin(i * 2.7 + t * 0.6) * 0.16 : 0;
        q1.setFromAxisAngle(UP, yaw + wag * 0.5).multiply(q2.setFromAxisAngle(ROLL, Math.sin(t * 2.1 + i) * 0.05));
        pools[i ? 'young' : 'duck'].putMatrix(m4.compose(at.set(x + dx + wag, 0.02 + Math.sin(t * 1.7 + i * 1.3 + h.k * 9) * 0.02, z + dz + wag), q1, size.setScalar(i ? 1 : 1.25)), a);
        if (!i && rnd() < dt * 1.1) ctx.world.rings?.add(x + dx, z + dz, 1.1, 0.45, 1.6);
      }
    }
    for (const h of fish) {
      if (!near(h, SIGHT.fish) || ctx.align.at(h.x, h.z) < 0.3 || look.murk > 0.5) continue; // nobody could see them
      const deep = Math.min(0.55, -ground(h.x, h.z) * 0.5);
      for (let i = 0; i < SHOAL; i++) {
        const [x, z, yaw] = swim(t * 1.6 - i * 0.33, h, KINDS.fish.reach), u = i * 2.4, [dx, dz] = shy(x, z), ox = Math.sin(u) * 0.24 * Math.sqrt(i), oz = Math.cos(u) * 0.24 * Math.sqrt(i);
        q1.setFromAxisAngle(UP, yaw + Math.sin(t * 7 + i * 1.9) * 0.16);
        pools.fish.putMatrix(m4.compose(at.set(x + ox + dx, -deep - 0.05 * (i % 3), z + oz + dz), q1, size.setScalar(0.85 + 0.3 * ((i * 0.37) % 1))), 1);
      }
      if (rnd() < dt * 0.05) ctx.world.rings?.add(h.x, h.z, 1.4, 0.7, 2);
    }
    for (const k in pools) pools[k].end?.();
  }

  /** Places with rocks and cliffs in the waves */
  function readSurf() {
    const top = ctx.world.shore?.top;
    if (!top || top.t.version === topV) return;
    topV = top.t.version; surfs = [];
    const n = top.t.image.width;
    for (let j = 1; j < n - 1; j += 2) for (let i = 1; i < n - 1; i += 2) { const k = (j * n + i) * 4; if (top.data[k + 1] > 120 && top.data[k + 2] > 90) surfs.push([i * 2, j * 2]); }
  }
  function air(dt) {
    const { camera, world } = ctx, p = world.particles, waves = seaUniforms.uSurf.value.z;
    if (!p) return;
    camera.getWorldDirection(dir);
    const flat = Math.hypot(dir.x, dir.z) || 1, ahead = 14 + rnd() * 55, side = (rnd() - 0.5) * ahead * 1.3, x = camera.position.x + (dir.x * ahead - dir.z * side) / flat, z = camera.position.z + (dir.z * ahead + dir.x * side) / flat;
    // Steam and mist: large soft puffs that drift over the water
    const moor = 1 - ss(0.1, 0.5, ctx.align.at(camera.position.x, camera.position.z));
    mist += dt * (calm ? 0.7 : 2.2) * (1 + 1.5 * look.murk + 1.2 * moor);
    if (mist > 1) {
      mist -= 1;
      const evil = 1 - ss(0.1, 0.5, ctx.align.at(x, z)), k = Math.max(look.murk, 0.75 * evil), y = ground(x, z);
      if (k > 0.1 && y < -0.1) p.emit({ x, y: 0.4 + 2 * evil, z, count: 1, colour: evil > 0.5 ? '#a5a69f' : '#d6d0c6', spread: 1.5, speed: 0.15, up: 0.1 + 0.8 * look.murk, ...carried(0.12), size: 3.2 + 0.8 * evil, grow: 2.2 - 0.7 * evil, life: 7, gravity: -0.02, drag: 0.1, soft: 1, alpha: (0.3 + 0.25 * look.murk + 0.2 * evil) * k * (0.4 + 0.6 * (world.daylight ?? 1)) });
    }
    if (calm || !surfs.length) return;
    spray += dt;
    if (spray < 0.12) return;
    spray = 0;
    for (let i = 0; i < 24; i++) {
      const [a, b] = surfs[Math.floor(rnd() * surfs.length)], d = Math.hypot(a - camera.position.x, b - camera.position.z);
      if (d > 110) continue;
      if (reachAt(ownAt(a, b)) > 0.62 * seaUniforms.uSurf.value.y) p.emit({ x: a, y: 0.15, z: b, count: 3 + Math.round(4 * waves), colour: ['#f2f7f4', '#d5e4e4'], spread: 1.1, speed: 0.9, up: 1.6 + 1.6 * waves, size: 0.26, grow: 1.8, life: 1, gravity: 8, soft: 0.8, alpha: 0.5 });
      break;
    }
  }

  /** Hand and creatures in the water */
  function wade(frame) {
    const { rings } = ctx.world, { hand } = ctx, p = hand.at ?? hand;
    if (!rings) return;
    const step = (id, x, z, r, way) => {
      if (ground(x, z) > -0.05) { wading.delete(id); return; }
      const was = wading.get(id);
      if (!was) { wading.set(id, { x, z, t: frame.time }); rings.add(x, z, r * 1.4, 0.9); return; }
      if (Math.hypot(was.x - x, was.z - z) > way || frame.time - was.t > 1.3) { const moved = Math.hypot(was.x - x, was.z - z) > 0.15; was.x = x; was.z = z; was.t = frame.time; rings.add(x, z, r, moved ? 0.8 : 0.35); }
    };
    if (hand.visible && p.y < 1.3) step('hand', p.x, p.z, 2, 0.8); else wading.delete('hand');
    for (const c of ctx.sim.list('creature')) { const q = c.fly || c.heldBy !== undefined ? null : frame.pos(c.id); if (q) step(c.id, q.x, q.z, 1.5 + 0.002 * (c.grow ?? 0), 1.2); else wading.delete(c.id); }
  }

  return {
    /** For tests */
    get stats() { return { ducks, fish, spots, surfs, pools, wading }; },
    update(frame) {
      const { dt, time, sim } = frame;
      if (sim.def !== land) { land = sim.def; look = lookOf(land); waited = EVERY; }
      wade(frame);
      if (!full) return;
      if ((waited += dt) >= EVERY) { waited = 0; settle(); readSurf(); }
      harbour(time); swimmers(time, dt); air(dt);
    },
    rebuild() { land = null; seen = ''; spots = []; topV = -1; wading.clear(); },
    dispose() { stage?.dispose(); if (pools) for (const k in pools) pools[k].dispose(); ctx.scene.remove(root); },
  };
}
