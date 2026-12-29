// A joke of the first land: whoever has thrown enough trees into the sea has taken up fishing, and from then on a fish
// jumps now and then where everybody on the beach can see it. Only looks: reads the flag `fish` of the player.
// One leaps at once beside the third tree (event `fishLeaps`), higher than the others, because everybody looks there.

import * as T from 'three';
import { clamp, seeded } from '../kit/random.js';
import { SIZE } from '../../sim/terrain.js';
import { Pool } from './pool.js';
import { Sketch } from './sketch.js';
import { solid } from './material.js';

/** Seconds until the first jump and between the others; of the jump: metres per second up and forward */
const FIRST = [3, 7], PAUSE = [45, 150], UP = 6.6, ON = 3.2, G = 9.8, START = -0.5;
/** That one: seconds after the splash of the tree, how far beside it (metres), its way up, its size */
const LATE = 0.7, BESIDE = 3.5, HIGH = 8.4, LOW = 4.2, LARGE = 1.35;
const m4 = new T.Matrix4(), q = new T.Quaternion(), dir = new T.Vector3(), at = new T.Vector3(), one = new T.Vector3(1, 1, 1), AHEAD = new T.Vector3(0, 0, 1);

/** 1.5 m long, looks along +z */
export function fishModel() {
  const sk = new Sketch(), ball = new T.SphereGeometry(1, 9, 7), fin = '#ff9a5a', cold = '#7f97ab', flat = new T.Vector3(1, 0, 0);
  const skin = (v, n) => (n.y < -0.25 ? [0.95, 0.9, 0.78] : n.y > 0.55 ? [0.09, 0.3, 0.4] : [0.42, 0.66, 0.7]), ice = (v, n) => (n.y < 0 ? [0.55, 0.62, 0.68] : [0.16, 0.2, 0.26]);
  sk.add(ball, skin, ice, [[0, 0, 0.1], [0, 0, 0], [0.15, 0.25, 0.62]], [[0, 0, 0.1], [0, 0, 0], [0.12, 0.21, 0.66]]);
  for (const s of [-1, 1]) {
    sk.add(ball, '#1a1d24', '#bfe6ff', [[s * 0.1, 0.07, 0.47], [0, 0, 0], 0.045], undefined, { glow: 1 });
    sk.tri([[s * 0.13, -0.05, 0.22], [s * 0.34, -0.16, 0], [s * 0.12, -0.12, 0.04]], [[s * 0.1, -0.05, 0.22], [s * 0.42, -0.1, -0.1], [s * 0.1, -0.1, 0.08]], new T.Vector3(0, 1, 0), fin, cold);
    // Tail and back
    sk.tri([[0, 0, -0.42], [0, s * 0.3, -0.84], [0, s * 0.03, -0.7]], [[0, 0, -0.42], [0, s * 0.4, -0.95], [0, s * 0.02, -0.6]], flat, fin, cold);
  }
  sk.tri([[0, 0.2, 0.3], [0, 0.42, -0.06], [0, 0.16, -0.2]], [[0, 0.17, 0.34], [0, 0.56, -0.14], [0, 0.14, -0.2]], flat, fin, cold);
  return { parts: [{ geometry: sk.build(), material: solid({ both: true }) }] };
}

/** @param {any} ctx @param {T.Object3D} root @param {(x: number, z: number, v: number) => void} splash */
export function createFish(ctx, root, splash) {
  const { rr } = seeded(1712);
  let pool = null, wait = null, jump = null, jumps = 0;

  /** Deep water off the beach (metres). */
  function spot() {
    const { terrain, def } = ctx.sim, { x, z } = def.places.beach;
    for (let i = 0; i < 40; i++) {
      const t = rr(0, 6.28), r = rr(18, 55) * 1000, X = Math.round(x + Math.cos(t) * r), Z = Math.round(z + Math.sin(t) * r), free = (d) => { const a = X + Math.round(d * Math.cos(t + 1.6) * 1000), b = Z + Math.round(d * Math.sin(t + 1.6) * 1000); return a > 0 && b > 0 && a < SIZE && b < SIZE && terrain.heightAt(a, b) < -1100; };
      if (free(0) && free(3) && free(5)) return { x: X / 1000, z: Z / 1000, a: t + 1.6 };
    }
    return null;
  }

  const water = (x, z) => ctx.sim.terrain.heightAt(Math.round(clamp(x, 0, SIZE / 1000 - 1) * 1000), Math.round(clamp(z, 0, SIZE / 1000 - 1) * 1000)) < -300;
  const start = (j) => { jump = { t: 0, up: UP, big: 1, out: false, ...j }; jumps++; pool ??= new Pool(root, fishModel(), { capacity: 1, shadow: false }); };

  return {
    /** Beside a place in the water, along the shore rather than onto it. x, z: metres */
    leap(x, z, low = false) {
      let best = null;
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4, X = x + Math.cos(a) * BESIDE, Z = z + Math.sin(a) * BESIDE, on = a + 1.57;
        const wet = [0, 2, 4, 6].filter((d) => water(X + Math.cos(on) * d, Z + Math.sin(on) * d)).length;
        if (!best || wet > best.wet) best = { x: X, z: Z, a: on, wet };
        if (wet === 4) break;
      }
      if (best.wet) start({ x: best.x, z: best.z, a: best.a, t: -LATE, up: low ? LOW : HIGH, big: LARGE });
    },
    get stats() { return { jumping: !!jump, jumps, wait, place: jump && { x: jump.x, z: jump.z } }; },
    update({ dt }) {
      const { sim } = ctx, on = sim.def.id === 'beach' && sim.gods[0]?.flags?.fish && sim.def.places?.beach;
      if (!on) wait = null; else wait ??= rr(...FIRST);
      if (!jump) {
        if (!on) return;
        if ((wait -= dt) > 0) return;
        const s = spot();
        wait = rr(...PAUSE);
        if (!s) return;
        start(s);
      }
      const j = jump;
      j.t += dt;
      if (j.t < 0) return;
      const y = START + j.up * j.t - (G / 2) * j.t * j.t, up = j.up - G * j.t, x = j.x + Math.cos(j.a) * ON * j.t, z = j.z + Math.sin(j.a) * ON * j.t;
      if (!j.out && y > 0) { j.out = true; splash(x, z, 3); }
      pool.begin();
      if (up < 0 && y < 0) { splash(x, z, 7); jump = null; }
      else {
        // Along the way of flight, wriggling
        dir.set(Math.cos(j.a) * ON, up, Math.sin(j.a) * ON).normalize(); dir.x += Math.sin(j.t * 26) * 0.12;
        pool.putMatrix(m4.compose(at.set(x, y, z), q.setFromUnitVectors(AHEAD, dir.normalize()), one.setScalar(j.big)), ctx.align.at(x, z));
      }
      pool.end();
    },
    rebuild() { wait = null; jump = null; if (pool) { pool.begin(); pool.end(); } },
    dispose() { pool?.dispose(); },
  };
}
