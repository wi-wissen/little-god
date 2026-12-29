// How the sea moves, shared by the water (views/water.js) and by the beach that it runs over (views/terrain.js): one pulse for breakers and
// run-up, one drift that follows the wind of nature/wind.js. views/water.js calls roll() once per frame.

import { Vector2, Vector4 } from 'three';
import { noiseTexture } from '../views/landscapeShared.js';
import { SPAN } from './wind.js';

const TURN = Math.PI * 2;
/** uFlow: metres the waves have come; uSurf: beat 0 … 1 · height of the run-up (m) · strength of the waves, 1 in a usual wind · rain on the water 0 … 1; uMurk: troubled water of a burnt land 0 … 1 */
export const seaUniforms = { uFlow: { value: new Vector2() }, uSurf: { value: new Vector4(0, 0.2, 1, 0) }, uMurk: { value: 0 } };

/** Seconds between two breakers; share of the wind that the waves keep; the same for the slow water of the moor */
const BEAT = [8.5, 15], KEEP = [0.17, 0.06], LEAST = 0.25;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, wrap = (v) => ((v % SPAN) + SPAN) % SPAN;

/** Strength of the waves at a speed of the wind (m/s). They never lie quite still, and a storm is no flood. */
export const wavesOf = (speed) => clamp(0.55 + speed * 0.11, 0.55, 1.8);

/** One frame of the sea. @param {{ x: number, z: number }|undefined} wind m/s @param {number} dt seconds @param {{ evil?: number, rain?: number, calm?: boolean }} [o] calm: reduced motion */
export function roll(wind, dt, { evil = 0, rain = 0, calm = false } = {}) {
  const { uFlow: { value: f }, uSurf: { value: s } } = seaUniforms, x = wind?.x ?? 2, z = wind?.z ?? 1, v = Math.hypot(x, z), slow = calm ? 0.25 : 1, waves = wavesOf(v) * mix(1, 0.45, evil);
  const go = (Math.max(LEAST, v * mix(KEEP[0], KEEP[1], evil)) * dt * slow) / Math.max(v, 0.01);
  f.set(wrap(f.x + x * go), wrap(f.y + z * go));
  s.x = (s.x + (dt * slow) / mix(BEAT[0], BEAT[1], evil)) % 1;
  // The strength changes slowly, or a gust would lift the whole edge of the water
  const k = 1 - Math.exp(-dt * 0.6);
  s.z += (waves - s.z) * k; s.y = (calm ? 0.08 : 0.17) * s.z + 0.05; s.w = calm ? rain * 0.3 : rain;
}

/** Height (m) that the water reaches at a place whose own time is `own` (turns): up fast, back slowly. @param {number} own */
export function reachAt(own, { x, y } = seaUniforms.uSurf.value) { const p = (x + own) * TURN; return y * (0.5 + 0.5 * Math.sin(p - 0.9 + 0.6 * Math.sin(p))) + 0.02; }

/** Own time of a stretch of the beach (turns), as seaOwn() in the shader. @param {number} x metres @param {number} z */
export function ownAt(x, z) {
  const { data, width: n } = noiseTexture().image, at = (v) => ((Math.floor((v * 0.0052 + 0.21) * n) % n) + n) % n;
  return (data[(at(z) * n + at(x)) * 4 + 1] / 255) * 2.6;
}

/** seaOwn: a stretch of the beach has its own time; needs uNoise. seaReach: reachAt() */
export const SEA_GLSL = `
uniform vec2 uFlow; uniform vec4 uSurf; uniform float uMurk;
float seaOwn(vec2 q) { return texture2D(uNoise, q * 0.0052 + 0.21).g * 2.6; }
float seaReach(float own) { float p = (uSurf.x + own) * 6.28319; return uSurf.y * (0.5 + 0.5 * sin(p - 0.9 + 0.6 * sin(p))) + 0.02; }
`;
/** Slope of the rings that drops draw on still water; time in seconds, one size of cells per metre of q */
export const RINGS_GLSL = `
vec4 dropHash(vec2 c) {
  vec4 q = vec4(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)), dot(c, vec2(419.2, 371.9)), dot(c, vec2(73.7, 157.1)));
  return fract(sin(q) * 43758.5453);
}
vec2 dropRing(vec2 q, float time) {
  vec2 cell = floor(q);
  vec4 h = dropHash(cell);
  float t = fract(time * 0.9 + h.w);
  vec2 o = q - cell - 0.3 - 0.4 * h.xy;
  float d = length(o);
  float wave = (d - t * 0.3) * 26.0;
  return o / max(d, 0.01) * cos(wave * 2.0) * exp(-wave * wave) * (1.0 - t);
}
`;
