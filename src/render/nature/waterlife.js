// Who lives on and in the water, only to look at: families of ducks, shoals of small fish. Here are their models, where they live and how
// they swim; views/waterside.js draws them. Pure functions of the land and the time, so that nothing has to be stored.

import * as T from 'three';
import { SIZE } from '../../sim/terrain.js';
import { seeded } from '../kit/random.js';
import { solid } from './material.js';
import { Sketch } from './sketch.js';

/** depth: metres of water they need, from and to; reach: size of their round; grow: groups on a whole land */
export const KINDS = { duck: { depth: [0.5, 12], reach: 5, most: 14 }, fish: { depth: [0.5, 5], reach: 3, most: 26 } };

/** 0.5 m long, sits on y = 0 and looks along +z. young: ball of down */
export function duckModel(young = false) {
  const sk = new Sketch(), ball = new T.SphereGeometry(1, 8, 6), beak = '#f0a030', old = '#7d6a3c';
  const body = young ? '#f2d060' : (v, n) => (n.y > 0.35 ? [0.32, 0.2, 0.1] : n.z > 0.6 ? [0.3, 0.13, 0.06] : [0.66, 0.58, 0.46]), dull = young ? '#6f6650' : (v, n) => (n.y > 0.3 ? [0.045, 0.042, 0.038] : [0.09, 0.082, 0.07]);
  const head = young ? '#f5da78' : '#1f6b45', k = young ? 0.5 : 1, up = young ? 0.17 : 0.27;
  const put = (at, size, c, e, o = {}) => sk.add(ball, c, e, [at.map((v) => v * (o.own ? 1 : k)), [o.tilt ?? 0, 0, 0], size.map((v) => v * k)], undefined, o.more);
  put([0, 0.06, -0.02], [0.13, 0.1, 0.24], body, dull);
  put([0, 0.13, -0.24], [0.06, 0.035, 0.09], young ? body : '#e8e0d0', dull, { tilt: 0.7 });
  if (!young) { put([0, 0.17, 0.17], [0.045, 0.1, 0.045], '#f2ece0', dull, { tilt: 0.25 }); for (const s of [-1, 1]) put([s * 0.105, 0.09, -0.04], [0.035, 0.06, 0.16], '#8a8272', dull); }
  put([0, up / k, 0.22], [0.062, 0.062, 0.075], head, dull);
  put([0, up / k - 0.012, 0.315], [0.032, 0.014, 0.05], beak, old);
  for (const s of [-1, 1]) put([s * 0.05, up / k + 0.015, 0.26], [0.012, 0.012, 0.012], '#14120f', '#14120f');
  return { parts: [{ geometry: sk.build(), material: solid() }] };
}

/** A small fish, 0.4 m, dark from above; the middle is y = 0 */
export function minnowModel() {
  const sk = new Sketch(), ball = new T.SphereGeometry(1, 6, 5), back = (v, n) => (n.y > 0.1 ? [0.035, 0.085, 0.1] : [0.4, 0.46, 0.44]), up = new T.Vector3(0, 1, 0);
  sk.add(ball, back, back, [[0, 0, 0.03], [0, 0, 0], [0.045, 0.05, 0.17]]);
  const tail = [[0, 0, -0.12], [0.055, 0, -0.24], [-0.055, 0, -0.24]]; sk.tri(tail, tail, up, '#24474e', '#24474e');
  return { parts: [{ geometry: sk.build(), material: solid({ both: true }) }] };
}

/** Is all of a round on water of the right depth? x, z, r metres */
export function fits(terrain, x, z, r, [from, to]) {
  for (let i = 0; i < 9; i++) {
    const a = i * 0.785, q = i === 8 ? 0 : r, X = Math.round((x + Math.cos(a) * q) * 1000), Z = Math.round((z + Math.sin(a) * q) * 1000);
    if (X < 0 || Z < 0 || X > SIZE || Z > SIZE) return false;
    const d = -terrain.heightAt(X, Z) / 1000;
    if (d < from || d > to) return false;
  }
  return true;
}

/** Homes of one kind on a land, always the same ones. @param {any} terrain @param {keyof typeof KINDS} kind @returns {{ x: number, z: number, k: number }[]} metres, own number 0 … 1 */
export function homes(terrain, kind) {
  const { depth, reach, most } = KINDS[kind], { rnd } = seeded(kind === 'duck' ? 3301 : 3302), out = [];
  for (let i = 0; i < 6000 && out.length < most; i++) {
    const x = rnd() * (SIZE / 1000), z = rnd() * (SIZE / 1000), k = rnd();
    // Shallow bays only, and every group for itself
    if (!fits(terrain, x, z, 0, depth) || !fits(terrain, x, z, reach + 0.8, depth) || out.some((o) => Math.hypot(o.x - x, o.z - z) < reach * 3)) continue;
    out.push({ x, z, k });
  }
  return out;
}

/** Way of a group around its home: an endless loop that never leaves the round. @param {number} t seconds @param {{ x: number, z: number, k: number }} home @param {number} reach @returns {[number, number, number]} x, z, direction */
export function swim(t, home, reach) {
  const a = home.k * 40, u = t + home.k * 300, at = (s) => [0.62 * Math.sin(s * 0.11 + a) + 0.36 * Math.sin(s * 0.27 + a * 2), 0.62 * Math.cos(s * 0.083 + a * 3) + 0.36 * Math.sin(s * 0.21 + a)];
  const [x, z] = at(u), [x1, z1] = at(u + 0.4);
  return [home.x + x * reach * 0.72, home.z + z * reach * 0.72, Math.atan2(x1 - x, z1 - z)];
}

/**
 * Where a jetty can stand near a place: its middle at the edge of the water, the shore behind it, deep water before it, nothing in the way.
 * @param {any} terrain @param {number} x metres @param {number} z @param {(x: number, z: number, r: number) => boolean} free @param {number} [reach] metres
 * @returns {{ x: number, z: number, a: number } | null} a: direction out to the water, 0 = +z
 */
export function jettyAt(terrain, x, z, free, reach = 130) {
  const h = (a, b) => terrain.heightAt(Math.round(a * 1000), Math.round(b * 1000)) / 1000;
  for (let d = 10; d <= reach; d += 2) for (let i = 0, n = Math.ceil(d * 1.5); i < n; i++) {
    const t = (i / n) * Math.PI * 2, X = x + Math.sin(t) * d, Z = z + Math.cos(t) * d;
    if (X < 14 || Z < 14 || X > SIZE / 1000 - 14 || Z > SIZE / 1000 - 14 || Math.abs(h(X, Z) + 0.15) > 0.3) continue;
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), back = h(X - s * 3.9, Z - c * 3.9);
      if (back < 0.25 || back > 1.15 || h(X + s * 3.5, Z + c * 3.5) > -0.7 || h(X + s * 7, Z + c * 7) > -0.9 || !free(X, Z, 6)) continue;
      // Water on both sides for the boats
      if ([-1, 1].every((q) => h(X + s * 2.6 + c * q * 2.4, Z + c * 2.6 - s * q * 2.4) < -0.35)) return { x: X, z: Z, a };
    }
  }
  return null;
}
