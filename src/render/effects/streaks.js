// Lines with a life of their own: bolts, their after-glow, gusts of wind, tails of flying miracles, beams. Written once, the shader
// does the rest; one draw call.

import * as T from 'three';
import { seeded } from '../kit/random.js';
import { Batch, END, HIDE, PLACE, card, fxMaterial } from './shared.js';

const varyings = 'varying vec2 vUv2;\nvarying vec4 vTint;\nvarying vec3 vLook;'; // age 0 … 1, glow, core (−1: running pulse)
const vertex = `
attribute vec4 iFrom; // place, half width
attribute vec4 iTo;
attribute vec4 iTint;
attribute vec4 iLife; // birth, life, glow, core
void main() {
  float t = ( uTime - iLife.x ) / max( iLife.y, 0.01 );
  if ( t < 0.0 || t >= 1.0 ) { ${HIDE} }
  vUv2 = position.xy;
  vTint = iTint;
  vLook = vec3( t, iLife.zw );
  vec3 wp = mix( iFrom.xyz, iTo.xyz, position.y );
  vec3 side = cross( iTo.xyz - iFrom.xyz, cameraPosition - wp );
  side = normalize( side + vec3( 1e-5, 0.0, 0.0 ) );
  float w = mix( iFrom.w, iTo.w, position.y );
  if ( w > 0.0 ) w = max( w, 0.0011 * distance( cameraPosition, wp ) );
  wp += side * position.x * w;
  ${PLACE}
}`;
const fragment = `
void main() {
  float x = abs( vUv2.x ), t = vLook.x, core = max( vLook.z, 0.0 ), glow = vLook.y;
  float body = pow( max( 1.0 - x, 0.0 ), 1.6 );
  float hot = ( 1.0 - smoothstep( 0.12, 0.42, x ) ) * core;
  // Rises at once and dies away softly; no flicker
  float a = vTint.a * max( body * 0.75, hot ) * smoothstep( 0.0, 0.06, t ) * ( 1.0 - t ) * ( 1.0 - t );
  if ( vLook.z < 0.0 ) {
    float at = vUv2.y - ( t * 1.7 - 0.35 );
    a = vTint.a * body * smoothstep( - 0.38, 0.0, at ) * ( 1.0 - smoothstep( 0.0, 0.1, at ) ) * smoothstep( 0.0, 0.15, vUv2.y ) * sinks( 1.0, 0.8, vUv2.y );
  }
  vec3 col = mix( vTint.rgb, vec3( 1.3 ), hot * 0.85 );
  ${END}
}`;
export const STREAKS = { vertex, fragment, varyings, attributes: { iFrom: 4, iTo: 4, iTint: 4, iLife: 4 } };

const tones = new Map();
const toneOf = (c) => { if (!tones.has(c)) tones.set(c, new T.Color(c)); return tones.get(c); };

export class Streaks extends Batch {
  constructor(scene, common, capacity) {
    super(scene, card(), STREAKS.attributes, capacity, fxMaterial({ common, ...STREAKS }), { order: 5, name: 'streaks' });
    this.common = common;
    this.clear();
  }

  /** @param {number[]} a @param {number[]} b places @param {{ w?: number, w2?: number, colour?: string, alpha?: number, life?: number, glow?: number, core?: number, wait?: number }} [o] */
  line(a, b, { w = 0.1, w2 = w, colour = '#ffffff', alpha = 1, life = 0.5, glow = 1, core = 0, wait = 0 } = {}) {
    const c = toneOf(colour), at = this.common.uTime.value + wait;
    // A ring: when full, the oldest one goes
    this.count = this.next;
    this.add(a[0], a[1], a[2], w, b[0], b[1], b[2], w2, c.r, c.g, c.b, alpha, at, life, glow, core);
    this.next = (this.next + 1) % this.capacity;
    this.used = Math.min(this.capacity, this.used + 1);
    this.until = Math.max(this.until, at + life);
    this.dirty = true;
  }

  flush() {
    this.count = this.common.uTime.value < this.until ? this.used : 0;
    if (!this.count && this.used) this.clear();
    if (this.dirty || !this.count) this.end();
    this.dirty = false;
  }
  clear() { this.next = this.used = 0; this.until = -1; this.dirty = false; this.data.fill(0); }
}

/**
 * Way of a bolt from a to b. Good ones swing in soft waves, evil ones break in sharp corners.
 * @param {number[]} a @param {number[]} b @param {number} evil @param {() => number} rnd @returns {number[][]} places
 */
export function boltPath(a, b, evil, rnd) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d) || 1, n = Math.max(4, Math.min(evil > 0.5 ? 13 : 18, Math.round(len / (evil > 0.5 ? 1.6 : 1.1)))), out = [];
  const s = new T.Vector3(...d).normalize(), u = new T.Vector3(Math.abs(s.y) > 0.8 ? 1 : 0, Math.abs(s.y) > 0.8 ? 0 : 1, 0).cross(s).normalize(), v = u.clone().cross(s);
  const p = rnd() * 6.28, q = rnd() * 6.28, wide = Math.min(2.4, 0.35 + len * 0.07);
  for (let i = 0; i <= n; i++) {
    const k = i / n, hold = Math.sin(k * Math.PI) ** 0.6; // both ends stay in place
    const x = evil > 0.5 ? (rnd() - 0.5) * 2 : Math.sin(k * 7 + p) * 0.7 + Math.sin(k * 15 + q) * 0.3, y = evil > 0.5 ? (rnd() - 0.5) * 2 : Math.cos(k * 6 + q) * 0.7;
    // Between two targets it leaps in an arc
    const arc = Math.abs(s.y) < 0.6 ? Math.sin(k * Math.PI) * len * 0.16 : 0;
    out.push([0, 1, 2].map((j) => a[j] + d[j] * k + (u.getComponent(j) * x + v.getComponent(j) * y) * wide * hold + (j === 1 ? arc : 0)));
  }
  return out;
}

const LOOK = [{ main: '#ffd98a', halo: '#ffb84a', twin: '#fff0c4' }, { main: '#a9b8ff', halo: '#5a50e0', twin: '#cfe4ff' }];
/** Bolt with strands (good: two that wind around each other), branches (evil) and after-glow. */
export function bolt(streaks, a, b, evil, { calm = false, seed = 1 } = {}) {
  const { rnd, rr } = seeded(1 + (Math.abs(Math.round(seed)) % 2147483000)), bad = evil > 0.5, look = LOOK[bad ? 1 : 0], life = calm ? 1.1 : 0.6, dim = calm ? 0.55 : 1;
  const draw = (path, w, o) => { for (let i = 1; i < path.length; i++) streaks.line(path[i - 1], path[i], { w, ...o }); };
  const main = boltPath(a, b, evil, rnd);
  draw(main, bad ? 0.2 : 0.24, { colour: look.main, core: 1, alpha: dim, life });
  draw(main.filter((_, i) => i % 2 === 0 || i === main.length - 1), 1.1, { colour: look.halo, alpha: 0.28 * dim, life: life * 1.8 });
  if (!bad) draw(boltPath(a, b, 0, rnd), 0.1, { colour: look.twin, core: 0.6, alpha: 0.7 * dim, life: life * 1.2 });
  else for (let k = 0; k < 4; k++) {
    const i = 1 + Math.floor(rnd() * (main.length - 2)), from = main[i], len = Math.min(5, 1.5 + Math.hypot(...b.map((v, j) => v - a[j])) * 0.16);
    draw(boltPath(from, [from[0] + rr(-1, 1) * len, from[1] + rr(-0.9, 0.35) * len, from[2] + rr(-1, 1) * len], 1, rnd), 0.09, { colour: look.main, core: 0.8, alpha: 0.8 * dim, life: life * 0.8 });
  }
}

/** Gust: good wind curls outwards, evil wind cuts in straight blades. */
export function gust(streaks, x, y, z, r, evil, { calm = false, seed = 1 } = {}) {
  const { rr } = seeded(1 + seed), n = calm ? 12 : 30, curl = evil > 0.5 ? 0 : 1.5;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 6.283 + rr(-0.1, 0.1), h = rr(0.3, 3.2), steps = curl ? 3 : 1, reach = r * rr(0.75, 1.1), wait = rr(0, 0.35);
    const at = (k) => { const q = t + curl * k * k, d = reach * (0.12 + 0.88 * k); return [x + Math.sin(q) * d, y + h + (curl ? Math.sin(k * 3.1) * 0.9 : 0), z + Math.cos(q) * d]; };
    for (let s = 0; s < steps; s++) streaks.line(at(s / steps), at((s + 1) / steps), { w: curl ? 0.16 : 0.09, w2: curl ? 0.22 : 0.03, colour: curl ? '#fff3d6' : '#b8d8f4', alpha: calm ? 0.35 : 0.6, life: curl ? 0.55 : 0.5, glow: 0.5, core: -1, wait: wait + s * 0.16 });
  }
}
