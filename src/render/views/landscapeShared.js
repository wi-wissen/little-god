// Shared by ground, sea and sky: noise textures made in code, GLSL of the sky gradient, safe patching of three's shaders.

import * as T from 'three';
import { clamp, seeded } from '../kit/random.js';

/** Insert GLSL after a marker of three's shader source; an unknown marker is an error instead of a silent loss. */
export function patchShader(src, patches) {
  for (const [marker, add] of patches) {
    if (!src.includes(marker)) throw new Error(`Shader marker missing: ${marker}`);
    src = src.replace(marker, () => `${marker}\n${add}`);
  }
  return src;
}

/** '#rrggbb' → linear GLSL vec3 literal. */
export const glsl = (hex) => { const c = new T.Color(hex); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join(', ')})`; };

const N = 256, fade = (t) => t * t * (3 - 2 * t);

/** Repeating noise: `cells` lattice cells per side, every octave doubles them. */
function fbm(cells, octaves, seed) {
  const out = new Float32Array(N * N);
  let amp = 1;
  for (let o = 0, n = cells; o < octaves; o++, n *= 2, amp *= 0.5) {
    const { rnd } = seeded(seed + o * 101), lat = Float32Array.from({ length: n * n }, rnd);
    for (let y = 0; y < N; y++) {
      const v = (y / N) * n, j = Math.floor(v), fv = fade(v - j), a = j * n, b = ((j + 1) % n) * n;
      for (let x = 0; x < N; x++) {
        const u = (x / N) * n, i = Math.floor(u), fu = fade(u - i), i1 = (i + 1) % n;
        out[y * N + x] += amp * ((lat[a + i] * (1 - fu) + lat[a + i1] * fu) * (1 - fv) + (lat[b + i] * (1 - fu) + lat[b + i1] * fu) * fv);
      }
    }
  }
  // Same spread for every texture, so that thresholds in the shaders mean the same: 80 % of all values lie in 0.28 … 0.72
  const mean = out.reduce((s, v) => s + v, 0) / out.length, spread = Math.sqrt(out.reduce((s, v) => s + (v - mean) ** 2, 0) / out.length);
  return out.map((v) => clamp(0.5 + ((v - mean) / spread) * 0.17));
}

/** Distance to the edges between random cells: 0 on an edge. Repeating; bent by noise so that cracks look natural. */
function cracks(n, seed, bend) {
  const { rnd } = seeded(seed), pts = Float32Array.from({ length: n * n * 2 }, rnd), out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = y * N + x, u = (x / N) * n + (bend[k] - 0.5) * 1.1, v = (y / N) * n + (bend[y * N + ((x + 97) % N)] - 0.5) * 1.1, i = Math.floor(u), j = Math.floor(v);
    let a = 9, b = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const q = ((((j + dj) % n) + n) % n) * n + ((((i + di) % n) + n) % n);
      const d = Math.hypot(i + di + pts[q * 2] - u, j + dj + pts[q * 2 + 1] - v);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    out[k] = Math.min(1, b - a);
  }
  return out;
}

function texture(data) {
  const t = new T.DataTexture(data, N, N, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const pack = (channels) => { const d = new Uint8Array(N * N * 4); channels.forEach((c, i) => { for (let k = 0; k < N * N; k++) d[k * 4 + i] = Math.round(c[k] * 255); }); return d; };

let noise = null, waves = null;
/** r, g: soft noise (independent), b: distance to cracks, a: fine noise */
export function noiseTexture() {
  if (!noise) { const r = fbm(4, 5, 11), g = fbm(5, 5, 23); noise = texture(pack([r, g, cracks(8, 31, r), fbm(12, 4, 47)])); }
  return noise;
}
/** rg: slope of a wavy surface (0.5 = flat), b: its height, a: fine noise */
export function waveTexture() {
  if (!waves) {
    const h = fbm(6, 4, 71), sx = new Float32Array(N * N), sz = new Float32Array(N * N);
    let top = 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const k = y * N + x;
      sx[k] = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)]; sz[k] = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
      top = Math.max(top, Math.abs(sx[k]), Math.abs(sz[k]));
    }
    const enc = (v) => 0.5 + (v / top) * 0.5;
    waves = texture(pack([sx.map(enc), sz.map(enc), h, fbm(16, 3, 83)]));
  }
  return waves;
}

/**
 * Repeating textures without visible repetition: two shifted copies, chosen by a slow noise `pick` (after I. Quilez).
 * The derivatives come from outside because the shifts jump.
 */
export const FREE_GLSL = `
vec4 freeTexture(sampler2D map, vec2 uv, float pick) {
  vec2 dx = dFdx(uv);
  vec2 dy = dFdy(uv);
  float k = pick * 9.0;
  float i = floor(k);
  vec4 a = textureGrad(map, uv + sin(vec2(3.0, 7.0) * i), dx, dy);
  vec4 b = textureGrad(map, uv + sin(vec2(3.0, 7.0) * (i + 1.0)), dx, dy);
  return mix(a, b, smoothstep(0.2, 0.8, k - i - 0.2 * dot(a.rgb - b.rgb, vec3(1.0))));
}
`;

/** Drifting banks of mist 0 … 1 at a place (metres); low, high: where they begin and are thickest, far apart for soft rims. Needs uNoise. */
export const MIST_GLSL = `
float mistOf(vec2 q, float t, float low, float high) {
  float a = texture2D(uNoise, q * 0.0067 - vec2(t * 0.0062, t * 0.0021)).r;
  float b = texture2D(uNoise, vec2(q.x * 0.6 - q.y * 0.8, q.x * 0.8 + q.y * 0.6) * 0.0171 - t * 0.0095).g;
  return smoothstep(low, high, a * 0.62 + b * 0.38);
}
float mistAt(vec2 q, float t) { return mistOf(q, t, 0.4, 0.68); }
`;

/** Uniforms of SKY_GLSL, shared by sky dome and sea; written by sky.js every frame. */
export const skyUniforms = () => ({
  uLo: { value: new T.Color('#f3dcb4') }, uMid: { value: new T.Color('#a9d3ea') }, uHi: { value: new T.Color('#4a90cc') }, uHalo: { value: new T.Color(0, 0, 0) }, uGlow: { value: new T.Vector4(1, 0.5, 0.2, 0) },
  uSunDir: { value: new T.Vector3(0, 1, 0) }, uMoonDir: { value: new T.Vector3(0, 1, 0) }, uMoonC: { value: new T.Color('#dfe8ff') },
  uNight: { value: 0 }, uEvil: { value: 0 }, uTime: { value: 0 },
});

/** Sky without clouds in a direction, linear colours. The horizon equals the fog. */
export const SKY_GLSL = `
uniform vec3 uLo; uniform vec3 uMid; uniform vec3 uHi; uniform vec3 uHalo; uniform vec4 uGlow; // around the sun; along the horizon below it
uniform vec3 uSunDir; uniform vec3 uMoonDir; uniform vec3 uMoonC;
uniform float uNight; uniform float uEvil; uniform float uTime;
vec3 skyBase(vec3 d) {
  float y = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uLo, uMid, smoothstep(0.0, 0.16, y));
  c = mix(c, uHi, smoothstep(0.06, 0.6, y));
  float s = clamp(dot(d, uSunDir), 0.0, 1.0);
  float side = 0.5 + 0.5 * dot(d.xz, uSunDir.xz) / max(length(uSunDir.xz), 0.01);
  float band = 1.0 - min(y * 3.2, 1.0);
  return mix(c + uHalo * pow(s, 5.0) * 0.14, uGlow.rgb, uGlow.a * side * side * band * band) + uHalo * pow(s, 48.0) * 0.3;
}
`;
