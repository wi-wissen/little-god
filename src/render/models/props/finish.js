// Finishes for things that are neither timber nor cloth: water, carved stone, fur, glaze and metal, drawn in the shader.
// They sit on the shared `detail` material of arch.js, after surfaces.js. A part is marked by its uv: u = 200.5 + finish (100 to 108 is window glass).
// The wood texture repeats, so the mark changes nothing for the far models and before the pictures are loaded.

import { uniforms } from '../../town/material.js';
import { materials } from '../buildings/arch.js';
import { dressMaterials } from '../surfaces.js';

export const WATER = 1, FALL = 2, CARVED = 3, FUR = 5, GLAZE = 6, METAL = 7, ROCK = 8, LEAFY = 9, SNOW = 10, BARK = 11, PAINT = 12, WEAVE = 13;

/** Everything without grain that fn adds gets the finish, unless it has one already. keep(entry): leave this one as it is. */
export function mark(b, kind, fn, keep = undefined) {
  const from = b.lists.detail.length, r = fn();
  for (const q of b.lists.detail.slice(from)) finish(q, kind, keep);
  return r;
}
/** @param {any} q entry of Builder.lists.detail @param {number} kind */
export function finish(q, kind, keep = undefined) {
  const U = q.U; if (!kind || U[0] !== 0.5 || U[2] !== 0.5 || U[1] !== U[3] || keep?.(q)) return;
  for (let i = 0; i < U.length; i += 2) U[i] = 200.5 + kind;
}
/** Leaves keep the turf of surfaces.js. */
export const green = ({ K }) => K[1] > K[0] * 1.05 && K[1] > K[2] * 1.6;

/** Noise in metres: fHash, fNoise, fCloud, fLines. */
export const NOISE = `
float fHash(vec3 p) { p = fract(p * 0.3183 + vec3(0.1, 0.23, 0.37)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0, 1);
  return mix(mix(mix(fHash(i), fHash(i + e.yxx), f.x), mix(fHash(i + e.xyx), fHash(i + e.yyx), f.x), f.y), mix(mix(fHash(i + e.xxy), fHash(i + e.yxy), f.x), mix(fHash(i + e.xyy), fHash(i + e.yyy), f.x), f.y), f.z); }
float fCloud(vec3 p) { return fNoise(p) * 0.55 + fNoise(p * 2.3 + 4.1) * 0.29 + fNoise(p * 5.1 + 1.7) * 0.16; }
/** Thin lines where two clouds meet: cracks, veins, light on the ground of the water. */
float fLines(vec3 p, float w) { return 1.0 - smoothstep(0.0, w, abs(fCloud(p) - 0.5)); }
float fHash2(vec2 p) { return fHash(vec3(p.x + 0.5, 3.5, p.y + 0.5)); }
/** Such lines that come and go. */
float fCracks(vec3 p, float w) { return fLines(p, w) * smoothstep(0.42, 0.62, fNoise(p * 0.9 + 7.7)); }
`;
const HEAD = `varying float vFin; varying vec3 vFinP; varying vec3 vFinN; uniform float uFinTime;${NOISE}`;
// Colour first, so that soot and fading of the town still come on top of it; form and gloss before the light
const COLOUR = `
float finRough = -1.0, finMetal = 0.0, finH = 0.0; vec3 finLight = vec3(0.0); bool finPlain = false;
if (vFin > 200.0) {
  int k = int(vFin - 200.0 + 0.01); vec3 P = vFinP, N = normalize(vFinN), G = vColor.rgb, E = vDark.rgb; float up = N.y, h = 0.0, rg = 0.7, re = 0.45, metal = 0.0, fine = 1.0 - smoothstep(0.004, 0.03, length(fwidth(P)));
  float rim = 1.0 - abs(dot(normalize(vViewPosition), normalize(vNormal))); vec3 light = vec3(0.0), had = diffuseColor.rgb; finPlain = k != 9; vec3 MOSS = vec3(0.052, 0.062, 0.017);
  if (k == 1) { // still water: moving ripples, light on the ground, darker towards the middle
    float t = uFinTime; vec3 q = vec3(P.x, t * 0.22, P.z);
    float web = fLines(vec3(P.x * 1.9 + 0.15 * sin(t * 0.7 + P.z * 3.0), t * 0.16, P.z * 1.9), 0.05);
    h = (fNoise(q * vec3(7.0, 3.0, 7.0) + vec3(t * 0.5, 0.0, 0.0)) + 0.5 * fNoise(q * vec3(17.0, 5.0, 17.0) - vec3(0.0, 0.0, t * 0.9))) * 0.012 * vAlign;
    G = mix(G * vec3(0.16, 0.50, 0.62), G * vec3(0.45, 0.95, 0.95), fCloud(vec3(P.x, 9.0, P.z) * 0.9)) + vec3(0.32, 0.5, 0.42) * web * 0.55; G = mix(G, vec3(0.62, 0.80, 0.88), 0.75 * pow(rim, 3.0)); rg = 0.06; re = 0.12;
    // evil: brown water of the moor, rings of rain, duckweed and wilted leaves
    vec2 cell = floor(P.xz * 3.2), in0 = fract(P.xz * 3.2) - 0.5; float at = fHash2(cell), age = fract(t * 0.55 + at), ring = (1.0 - smoothstep(0.0, 0.05, abs(length(in0 - 0.3 * (vec2(at, fract(at * 7.3)) - 0.5)) - 0.42 * age))) * (1.0 - age) * step(0.35, at);
    float weed = smoothstep(0.56, 0.64, fCloud(P * 1.7 + 7.0)); h += ring * 0.006 * (1.0 - vAlign); E = E * (0.5 + 0.5 * fCloud(vec3(P.x, 4.0, P.z) * 1.1)) + vec3(0.17, 0.18, 0.17) * (0.8 * pow(rim, 3.0) + 0.35 * ring); E = mix(E, MOSS * (0.7 + 0.8 * fNoise(P * 40.0)), 0.8 * weed); re = mix(0.05, 0.6, weed);
  } else if (k == 2) { // falling water: threads that run down, holes between them
    float t = uFinTime, a = fNoise(vec3(P.x * 26.0, P.y * 2.4 + t * 5.0, P.z * 26.0)), c = fNoise(vec3(P.x * 60.0, P.y * 5.0 + t * 8.0, P.z * 60.0));
    if (a * 0.65 + c * 0.35 < 0.36) discard;
    G = mix(vec3(0.24, 0.55, 0.66), vec3(0.94, 0.99, 1.0), smoothstep(0.35, 0.72, a * 0.6 + c * 0.4)); h = a * 0.012; rg = 0.15; E = mix(vec3(0.07, 0.07, 0.05), vec3(0.24, 0.24, 0.20), smoothstep(0.35, 0.72, a * 0.6 + c * 0.4)); re = 0.12; light = vec3(0.10, 0.14, 0.15) * vAlign;
  }
  else if (k == 3 || k == 8) { // carved or rough stone: grains, cracks, moss where rain stays; evil: soaked, dark cracks, thick moss on top
    float c = fCloud(P * 1.7), g = fNoise(P * 55.0), big = k == 8 ? fCloud(P * 6.0) : fCloud(P * 11.0), cut = k == 8 ? fLines(P * 2.2 + 11.0, 0.02) : fCracks(P * 1.4 + 11.0, 0.007) * 0.8;
    G *= mix(1.0, 0.78 + 0.44 * g, 0.7 * fine) * (0.72 + 0.56 * c); G *= 1.0 - 0.5 * cut; h = big * (k == 8 ? 0.035 : 0.008) + g * 0.0012 * fine - cut * 0.006; rg = 0.92;
    float moss = smoothstep(0.55, 0.72, fCloud(P * 2.4 + 5.0) + 0.16 * up - 0.03 * smoothstep(0.4, 2.0, P.y)); G = mix(G, vec3(0.085, 0.125, 0.022) * (0.6 + 0.9 * g), (k == 8 ? 0.75 : 0.45) * moss); h += moss * g * 0.006;
    E *= (0.62 + 0.6 * c) * mix(1.0, 0.8 + 0.4 * g, fine) * (1.0 - 0.45 * cut); re = 0.22 + 0.4 * c; float grown = clamp(1.3 * moss + 0.6 * smoothstep(0.45, 0.65, c) * smoothstep(0.4, 0.9, up), 0.0, 1.0); E = mix(E, MOSS * (0.6 + 0.9 * g), 0.75 * grown); re = mix(re, 0.8, grown);
  } else if (k == 5) { // fur and feathers: short strokes that lie down
    float s = fNoise(P * vec3(70.0, 22.0, 70.0)), m = fCloud(P * 6.0); G *= mix(1.0, 0.68 + 0.6 * s, fine) * (0.84 + 0.3 * m); E *= mix(1.0, 0.6 + 0.8 * s, fine); h = s * 0.004 * fine; rg = 0.95; re = 0.42; light = G * 0.25 * pow(rim, 2.5) * vAlign;
  } else if (k == 6) { // glaze, fruit, wax: colour that ran and pooled, fine crackle
    float m = fCloud(P * vec3(5.0, 2.6, 5.0)), c = fLines(P * 13.0, 0.012) * fine; G *= 0.76 + 0.42 * m; G *= 1.0 - 0.22 * c; h = m * 0.004; rg = 0.24 + 0.25 * m; E *= 0.6 + 0.8 * m; E *= 1.0 - 0.4 * c; re = 0.12;
  } else if (k == 9) { // leaves and grass: as they were when good, wet and partly brown when evil
    G = had; rg = 0.95; float r = fCloud(P * 21.0), c = fCloud(P * 1.6); E = E * (0.5 + 0.7 * r) * (0.7 + 0.6 * c); E = mix(E, dot(E, vec3(0.8)) * vec3(1.25, 0.72, 0.32), 0.6 * smoothstep(0.42, 0.78, c * 0.7 + r * 0.42)); re = 0.4; h = r * 0.01 * fine * (1.0 - vAlign);
  } else if (k == 10) { // snow; evil: grey and wet, thawing
    float g = fNoise(P * 90.0), c = fCloud(P * 4.0); G *= 0.86 + 0.2 * c; G += vec3(0.5) * smoothstep(0.86, 0.95, g) * fine; h = c * 0.02 + g * 0.0015 * fine; rg = 0.8; E *= 0.6 + 0.7 * c; E = mix(E, vec3(0.09, 0.075, 0.05), 0.6 * smoothstep(0.5, 0.66, fCloud(P * 9.0))); re = 0.25;
  } else if (k == 11) { // bark: deep furrows along the trunk
    float f = fNoise(P * vec3(16.0, 2.6, 16.0) + fCloud(P * 3.0) * 2.0), g = fNoise(P * vec3(50.0, 11.0, 50.0)); G *= (0.45 + 0.85 * f) * (0.8 + 0.4 * g); G = mix(G, vec3(0.10, 0.15, 0.03), 0.6 * smoothstep(0.52, 0.68, fCloud(P * 1.9 + 3.0) - 0.05 * P.y + 0.05)); h = f * 0.03 + g * 0.005 * fine; rg = 0.95;
    E *= (0.4 + 0.9 * f) * (0.8 + 0.4 * g); E = mix(E, MOSS * (0.7 + 0.6 * g), 0.6 * smoothstep(0.45, 0.62, fCloud(P * 1.9 + 3.0) + 0.1 * up)); re = 0.4;
  } else if (k == 12) { // painted wood: brush strokes, chipped where hands and rain were
    float s = fNoise(P * vec3(60.0, 5.0, 60.0)), c = fCloud(P * vec3(16.0, 7.0, 16.0)), chip = smoothstep(0.665, 0.69, c + 0.06 * s); G *= 0.82 + 0.3 * s; G = mix(G, vec3(0.23, 0.125, 0.06) * (0.6 + 0.8 * s), chip); h = s * 0.003 * fine - chip * 0.003 * vAlign; rg = mix(0.55, 0.95, chip);
    E *= 0.7 + 0.6 * s; E = mix(E, vec3(0.045, 0.034, 0.024) * (0.6 + 0.8 * s), smoothstep(0.60, 0.64, c + 0.06 * s)); re = 0.25;
  } else if (k == 13) { // woven, for cloth whose colour looks like leaves
    vec2 w = (abs(N.x) > abs(N.z) ? P.zy : P.xy) * 420.0; float t = max(abs(sin(w.x)) * step(0.0, sin(w.x * 0.5 + 3.1416 * floor(w.y / 3.1416))), abs(sin(w.y))) * fine, c = fCloud(P * 4.0); G *= (0.8 + 0.4 * c) * mix(1.0, 0.72 + 0.4 * t, fine); E *= (0.7 + 0.6 * c) * mix(1.0, 0.72 + 0.4 * t, fine); h = t * 0.0015; rg = 0.95; re = 0.6;
  } else { // metal: beaten, worn bright on top, dark in the hollows
    float d = fNoise(P * 24.0), m = fCloud(P * 3.4), s = fNoise(vec3(P.x * 9.0, P.y * 90.0, P.z * 9.0)); G *= (0.62 + 0.62 * m) * mix(1.0, 0.86 + 0.28 * s, fine); G = mix(G, G * vec3(0.45, 0.62, 0.5), 0.55 * smoothstep(0.56, 0.72, m) * (1.0 - max(up, 0.0))); h = d * 0.007; rg = 0.3 + 0.35 * m; metal = 0.35;
    E *= (0.55 + 0.75 * m) * mix(1.0, 0.8 + 0.4 * s, fine); float rust = smoothstep(0.52, 0.68, fCloud(P * 7.0 + 2.0) + 0.12 * (1.0 - s)); E = mix(E, vec3(0.115, 0.042, 0.016) * (0.6 + 0.8 * d), 0.75 * rust); metal *= 1.0 - rust * (1.0 - vAlign); re = mix(0.25, 0.75, rust);
  }
  diffuseColor.rgb = mix(E, G, vAlign); finRough = mix(re, rg, vAlign); finMetal = metal; finH = h; finLight = light;
}
`;
const FORM = `
if (finRough >= 0.0) {
  if (finPlain) normal = nonPerturbedNormal;
  roughnessFactor = finRough; metalnessFactor = finMetal; totalEmissiveRadiance += finLight;
  vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), a0 = cross(e1, normal), a1 = cross(normal, e0); float det = dot(e0, a0) * faceDirection;
  normal = normalize(abs(det) * normal - sign(det) * (dFdx(finH) * a0 + dFdy(finH) * a1));
}
#include <lights_physical_fragment>`;
const SOOT = 'if ( vHurt.w > 0.01 )', HOOK = '#include <alphamap_fragment>';

const done = new WeakSet();
/** Surfaces and finishes on the shared materials. Safe to call often. */
export function dressAll() {
  const all = materials(), m = all.detail;
  if (typeof document === 'undefined' || done.has(m)) return;
  dressMaterials(all); done.add(m);
  const base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uFinTime = uniforms.uTime;
    s.vertexShader = `varying float vFin; varying vec3 vFinP; varying vec3 vFinN;\n${s.vertexShader.replace('#include <project_vertex>', 'vFin = uv.x; vFinP = transformed; vFinN = normal;\n#include <project_vertex>')}`;
    const f = s.fragmentShader, at = f.includes(SOOT) ? SOOT : HOOK; s.fragmentShader = HEAD + f.replace(at, `${COLOUR}${at}`).replace('#include <lights_physical_fragment>', FORM);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|finish`; m.needsUpdate = true;
}
