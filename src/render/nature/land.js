// Surfaces of the land: meadow, soil, sand, rock, roads, bark and boulders as two texture arrays, cut by scripts/textures/land.py.
// Works like models/surfaces.js: every surface has a good picture and an evil twin with the SAME pattern in the same places, layers 0 … N - 1 and N … 2 N - 1.
//   colour array: colour · relief array: good: normal x, normal y, roughness; twin: face (0 joint or edge … 1), own time of a stone, roughness when evil
// The colours of the land stay as tint. Without pictures (tests, low quality, while loading) everything looks as before.
//
//   dressGround(material, ways)          terrain.js, after its own patch · dressPlant(shader, kind)          bark, stone and leaves: material.js
//   LAND_GLSL                            also for the soil of the fields, crops.js

import * as T from 'three';
import { surfacesWanted } from '../models/surfaces.js';
import { pickQuality } from '../quality.js';
import { SODDEN, leafAlpha, leafUniforms } from './leaves.js';

/** size: metres per picture · mean, evil: average linear colour of both · keep: share of the picture's own hue beside the tint; written by land.py */
export const LAYERS = {
  grass: { size: 2.3, keep: 0.5, mean: [0.167, 0.208, 0.025], evil: [0.052, 0.033, 0.009] },
  dry: { size: 2.5, keep: 0.5, mean: [0.348, 0.253, 0.06], evil: [0.066, 0.034, 0.011] },
  soil: { size: 2.2, keep: 0.45, mean: [0.207, 0.099, 0.045], evil: [0.025, 0.014, 0.009] },
  forest: { size: 2.2, keep: 0.6, mean: [0.278, 0.143, 0.067], evil: [0.056, 0.03, 0.014] },
  sand: { size: 3.2, keep: 0.4, mean: [0.728, 0.476, 0.258], evil: [0.082, 0.048, 0.029] },
  pebbles: { size: 2.4, keep: 0.6, mean: [0.434, 0.328, 0.239], evil: [0.068, 0.047, 0.033] },
  cliff: { size: 7.0, keep: 0.45, mean: [0.645, 0.456, 0.28], evil: [0.096, 0.057, 0.031] },
  boulder: { size: 2.4, keep: 0.5, mean: [0.34, 0.284, 0.221], evil: [0.069, 0.049, 0.028] },
  clay: { size: 2.6, keep: 0.45, mean: [0.62, 0.379, 0.21], evil: [0.075, 0.04, 0.022] },
  slabs: { size: 2.6, keep: 0.5, mean: [0.482, 0.273, 0.124], evil: [0.067, 0.038, 0.021] },
  mud: { size: 2.6, keep: 0.5, mean: [0.216, 0.113, 0.062], evil: [0.036, 0.019, 0.013] },
  furrows: { size: 3.4, keep: 0.5, mean: [0.261, 0.127, 0.061], evil: [0.027, 0.015, 0.01] },
  pine: { size: 1.5, keep: 0.5, mean: [0.381, 0.204, 0.122], evil: [0.06, 0.033, 0.019] },
  olive: { size: 1.6, keep: 0.5, mean: [0.338, 0.248, 0.16], evil: [0.058, 0.036, 0.02] },
};
const NAMES = Object.keys(LAYERS), N = NAMES.length, list = Object.values(LAYERS), L = (/** @type {string} */ k) => NAMES.indexOf(k);
const blank = () => { const t = new T.DataArrayTexture(new Uint8Array([128, 128, 220, 255]), 1, 1, 1); t.needsUpdate = true; return t; };
/** Shared with the sea and crops. One filtered texel per height sample, in metres. */
export const landHeight = { value: /** @type {T.DataTexture|null} */ (null) };
/** uLandOn: 1 when the pictures are in use */
export const landUniforms = { uLandCol: { value: blank() }, uLandRel: { value: blank() }, uLandOn: { value: 0 } };
const best = () => pickQuality().tier === 'high';

const BASE = import.meta.env?.BASE_URL ? `${import.meta.env.BASE_URL}textures/nature/` : `${import.meta.url.split('/src/')[0]}/public/textures/nature/`;
const picture = async (name) => { const r = await fetch(`${BASE}${name}.webp`); if (!r.ok) throw new Error(`${name} ${r.status}`); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };

let loading = null;
/** Load all pictures once. @returns {Promise<boolean>} true when they are in use */
export function loadLand() {
  if (!surfacesWanted()) return Promise.resolve(false);
  return (loading ??= (async () => {
    const read = (/** @type {number} */ n) => { const c = document.createElement('canvas'); c.width = c.height = n; return { n, g: /** @type {CanvasRenderingContext2D} */ (c.getContext('2d', { willReadFrequently: true })), data: new Uint8Array(n * n * 8 * N) }; }, colour = read(best() ? 1024 : 512), relief = read(512);
    await Promise.all(NAMES.flatMap((k, i) => /** @type {[string, any, number][]} */ ([['color', colour, i], ['evil', colour, i + N], ['relief', relief, i], ['mask', relief, i + N]]).map(async ([f, { n, g, data }, at]) => {
      const b = await picture(`${k}/${f}`); g.setTransform(1, 0, 0, -1, 0, n); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, n, n); b.close(); // first row at the bottom, like uv
      data.set(g.getImageData(0, 0, n, n).data, at * n * n * 4);
    })));
    const array = ({ n, data }, srgb) => { const t = new T.DataArrayTexture(data, n, n, 2 * N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = best() ? 4 : 1; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t; };
    landUniforms.uLandCol.value = array(colour, true); landUniforms.uLandRel.value = array(relief, false); landUniforms.uLandOn.value = 1;
    return true;
  })().catch((e) => { console.warn('Land pictures not loaded, plain look stays:', e.message); return false; }));
}

/** High quality filters along slanted ground. Elsewhere one reading of a chosen size is far cheaper, a little sharp, or flat ground gets soft. */
const reading = () => (surfacesWanted() && !best() ? `float landLod(vec2 x, vec2 y) { return 9.0 + 0.5 * log2(max(1e-9, 0.3 * max(dot(x, x), dot(y, y)) + 0.7 * abs(x.x * y.y - x.y * y.x))); }
#define LAND_READ(s, p) textureLod(s, p, lod)` : `#define landLod(x, y) 0.0
#define LAND_READ(s, p) textureGrad(s, p, dx, dy)`);
/** Per layer: average colour and keep, evil twins from N on. As uniforms: constant arrays are copied for every pixel on some systems. */
const table = [...list.map((l) => [l.mean, l.keep]), ...list.map((l) => [l.evil, l.keep * 0.7])].map(([m, k]) => new T.Vector4(m[0], m[1], m[2], k));
Object.assign(landUniforms, { uLandMean: { value: table }, uLandSizes: { value: list.map((l) => 1 / l.size) } });
/** Reading of one layer. m: place in metres · tint: colours of this land, good and evil · turn: 0 good … 1 evil · fine: 0 … 1, share of the relief */
export const LAND_GLSL = `
precision highp sampler2DArray;
uniform sampler2DArray uLandCol, uLandRel; uniform float uLandOn;
uniform float uLandSizes[${N}]; uniform vec4 uLandMean[${2 * N}]; // 1 / metres · average colour, keep
const vec3 LD_W = vec3(0.3, 0.6, 0.1);
${reading()}
struct Ground { vec3 c; vec2 n; float r; float h; }; // colour, slope along x and y of m, roughness, height 0 … 1
vec3 landTone(int l, vec3 a, vec3 tint) { vec4 m = uLandMean[l]; float lm = dot(m.rgb, LD_W), la = dot(a, LD_W) / lm; return mix(tint * mix(vec3(la), a / m.rgb, 0.5), a / lm * dot(tint, LD_W), m.a); }
Ground ground(int l, vec2 m, vec2 dx, vec2 dy, vec3 good, vec3 evil, float turn, float fine) {
  float k = uLandSizes[l]; vec3 p = vec3(m * k, float(l)), a, b, q = vec3(0.5, 0.5, 0.88); dx *= k * 0.85; dy *= k * 0.85; float lod = landLod(dx, dy); Ground g = Ground(vec3(0.0), vec2(0.0), 0.88, 0.5);
  if (fine > 0.01) { q = mix(q, LAND_READ(uLandRel, p).rgb, fine); g.n = q.xy * 2.0 - 1.0; g.r = q.z; }
  if (turn < 0.996) { a = LAND_READ(uLandCol, p).rgb; g.h = clamp(dot(a, LD_W) / dot(uLandMean[l].rgb, LD_W) * 0.5, 0.0, 1.0); g.c = landTone(l, a, good); }
  if (turn > 0.004) {
    // As on the buildings: joints and edges lead, they get damp, then moss comes out of them; surfaces follow slowly, every stone at its own time
    p.z += ${N}.0; b = landTone(l + ${N}, LAND_READ(uLandCol, p).rgb, evil); vec3 face = LAND_READ(uLandRel, p).rgb;
    float reach = 1.6 * turn - 0.3, joint = 1.0 - face.r; b *= mix(1.0, mix(0.75, 1.0, smoothstep(0.3, 0.75, turn)), joint); if (turn >= 0.996) g.h = 0.25 + 0.5 * face.r;
    turn = max(smoothstep(0.02 + 0.2 * face.g, 0.8 + 0.2 * face.g, turn), joint * (1.0 - smoothstep(reach, reach + 0.3, face.r)));
    g.c = mix(g.c, b, turn); g.r = mix(g.r, face.b, turn);
  }
  return g;
}
`;

// ---------------------------------------------------------------- ground

// Order from below to above; later ones cover earlier ones
const PAINT = ['grass', 'dry', 'forest', 'mud', 'soil', 'clay', 'furrows', 'sand', 'pebbles', 'cliff', 'slabs'], P = (/** @type {string} */ k) => PAINT.indexOf(k), W = PAINT.length;
/** Runs at the end of the colour of the ground in terrain.js and uses its masks and tints. Only the strongest LAND_PICKS surfaces of a pixel are read. */
const GROUND = `
vec3 ldNormal = vec3(0.0); float ldNear = uLandOn * (1.0 - smoothstep(LAND_REACH * 0.45, LAND_REACH, eye)); vec2 ldX = dFdx(lq), ldY = dFdy(lq); vec3 ldPx = dFdx(vLandPos), ldPy = dFdy(vLandPos);
if (uLandOn > 0.5) {
  float turn = 1.0 - smoothstep(0.1, 0.5, landAlign), w[${W}], rest = 1.0; vec3 lawn = meadow * lawnShade(wide); lawn *= mix(vec3(1.0), vec3(1.36, 1.18, 0.84), pressed * (0.55 + 0.45 * smoothstep(0.35, 0.6, fine.b))); vec4 soft = texture(uLandWay, lq / uLandSize); // r: one value per cell, the rest smooth
  float worn = mask.g * smoothstep(0.1, 0.55, mask.g + mid.a * 0.4);
  w[${P('grass')}] = 1.0;
  w[${P('dry')}] = 0.6 * pressed + (1.0 - 0.6 * pressed) * smoothstep(0.15, 0.85, (meadow.r / max(meadow.g, 0.001) - 0.85) * 1.8 + (wide.r - 0.5) * 2.2 + (mid.a - 0.5) * 1.6);
  w[${P('forest')}] = smoothstep(0.25, 0.75, soft.g + (mid.a - 0.5) * 0.7);
  w[${P('mud')}] = smoothstep(0.48, 0.64, mid.a * 0.55 + big.g * 0.45) * (1.0 - smoothstep(0.03, 0.14, steep)) * turn * 0.85;
  w[${P('soil')}] = max(earth, smoothstep(0.6, 0.74, mid.a * 0.7 + big.r * 0.3) * 0.4 * (1.0 - turn) * (1.0 - green) * (1.0 - tallOf(big, mid))); w[${P('clay')}] = max(worn * 0.85, road * (1.0 - slab));
  w[${P('furrows')}] = smoothstep(0.35, 0.65, soft.b * mask.g + (fine.r - 0.5) * 0.4); w[${P('sand')}] = sand; w[${P('pebbles')}] = max(sand * 0.85 * smoothstep(0.46, 0.76, big.g * 0.42 + mid.a * 0.42 + fine.r * 0.16 + 0.1 * smoothstep(0.9, 0.2, abs(lh - 0.35))), max(scree, max(brink * smoothstep(0.5, 0.6, fine.r * 0.5 + mid.r * 0.5), footway * 0.4 * smoothstep(0.48, 0.62, fine.a * 0.6 + mid.r * 0.4))));
  w[${P('cliff')}] = rock; w[${P('slabs')}] = slab;
  vec3 good[${W}] = vec3[](lawn, lawn, mix(lawn, uSoil, 0.65) * 0.8, soil * 0.75, clod * (0.8 + 0.3 * mid.g), mix(mix(uPath, uSoil, 0.3), bed, step(0.01, road)), uSoil, beach, mix(beach * 0.68, mix(mix(uStone[0], uStone[1], 0.7), uPath, 0.6 * footway), step(0.01, max(scree, max(brink, footway)) - sand)), stone, slabTone);
  vec3 evil[${W}] = vec3[](mix(moor * (1.0 - 0.3 * pressed), vec3(0.150, 0.118, 0.080), ridge * 0.7), moor * vec3(1.3, 1.1, 0.85), mix(moor, vec3(0.050, 0.026, 0.034), 0.6), vec3(0.026, 0.019, 0.015), mix(vec3(0.031, 0.023, 0.018), vec3(0.020, 0.015, 0.011), footway), mix(vec3(0.052, 0.039, 0.029), bed * 1.15, step(0.01, road)), vec3(0.031, 0.023, 0.018), beach, mix(beach * 0.95, stone * 0.9, step(0.01, max(scree, max(brink, footway)) - sand)), stone, slabTone);
  // The strongest of what is still to be seen
  for (int i = ${W - 1}; i >= 0; i--) { float s = clamp(w[i], 0.0, 1.0); w[i] = s * rest; rest *= 1.0 - s; }
  int pick[3] = int[](0, 0, 0); float most[3] = float[](-1.0, 0.0, 0.0);
  for (int i = 0; i < ${W}; i++) { if (w[i] > most[0]) { most[2] = most[1]; pick[2] = pick[1]; most[1] = most[0]; pick[1] = pick[0]; most[0] = w[i]; pick[0] = i; } else if (w[i] > most[1]) { most[2] = most[1]; pick[2] = pick[1]; most[1] = w[i]; pick[1] = i; } else if (w[i] > most[2]) { most[2] = w[i]; pick[2] = i; } }
  // When two surfaces trade places, their shared edge keeps the underlying colour from afar.
  float hueShare = (most[0] - afar * (1.0 - soft.b) * most[1]) * (1.0 - snow);
  if (ldNear > 0.004) {
    vec3 c = vec3(0.0), tilt = vec3(0.0); float r = 0.0, h = 0.0, sum = 0.0, fine2 = 1.0 - smoothstep(LAND_FINE * 0.6, LAND_FINE, eye);
    most[1] *= 1.0 - smoothstep(LAND_REACH * 0.4, LAND_REACH * 0.7, eye); most[2] *= 1.0 - smoothstep(LAND_REACH * 0.12, LAND_REACH * 0.25, eye);
    for (int k = 0; k < LAND_PICKS; k++) {
      float s = most[k]; if (s < LAND_LEAST) break;
      int i = pick[k], l = uLandLayer[i]; bool wall = i == ${P('cliff')}, side = abs(landN.x) + (mid.r - 0.5) * 0.3 > abs(landN.z); vec2 m = lq, dx = ldX, dy = ldY, turned = vec2(1.0, 0.0);
      if (wall) { vec2 bent = (mid.rg - 0.5) * 1.6; m = (side ? vLandPos.zy : vLandPos.xy) + bent; dx = side ? ldPx.zy : ldPx.xy; dy = side ? ldPy.zy : ldPy.xy; }
      else if (i == ${P('slabs')} || i == ${P('furrows')} || i == ${P('dry')}) { float a = i == ${P('dry')} ? 0.6 : 3.14159265 * texelFetch(uLandWay, clamp(ivec2(lq / uLandSize * 512.0 + (mid.rg - 0.5) * 1.5), ivec2(0), ivec2(511)), 0).r; turned = vec2(cos(a), sin(a)); } // slabs lie along the road, furrows along the field
      mat2 R = mat2(turned.x, -turned.y, turned.y, turned.x); if (!wall) { m = R * m; dx = R * dx; dy = R * dy; }
      Ground g = ground(l, m, dx, dy, good[i], evil[i], turn, fine2);
      // The same picture read again, far larger: soft light and dark against repetition
      if (k == 0) { float z = float(l) + (turn > 0.5 ? ${N}.0 : 0.0); g.c *= mix(1.0, clamp(dot(textureLod(uLandCol, vec3(m.yx * 0.21 * uLandSizes[l] + 0.37, z), 3.0).rgb, LD_W) / dot(uLandMean[l + (turn > 0.5 ? ${N} : 0)].rgb, LD_W), 0.5, 1.6), i == ${P('slabs')} ? 0.2 : 0.4); }
      if (i == ${P('cliff')}) { g.c = mix(g.c, stone / max(dot(stone, LD_W), 0.001) * dot(g.c, LD_W), 0.65); /* every land has rock of its own colour */ float moss = (1.0 - turn) * smoothstep(0.5, 0.75, mid.a * 0.5 + g.h * 0.2 + landN.y * 0.3); g.c = mix(g.c, g.c * 0.5 + meadow * 0.45, moss * 0.5); }
      // High places are covered last: stones look out of the grass, grass grows from the gaps
      s = pow(s, 1.6) * exp(6.0 * g.h * min(1.0, s * 4.0)); vec2 back = g.n * R; vec3 t = wall ? (side ? vec3(0.0, g.n.y, g.n.x) : vec3(g.n.x, g.n.y, 0.0)) : vec3(back.x, 0.0, back.y);
      c += g.c * s; tilt += t * s; r += g.r * s; h += g.h * s; sum += s;
    }
    c /= sum; tilt /= sum; r /= sum; h /= sum;
    // Close to the eye the strongest picture lies on top once more, smaller and turned: blades, crumbs and grains where the first is only soft
    float ldClose = (1.0 - smoothstep(LAND_CLOSE * 0.35, LAND_CLOSE, eye)) * (1.0 - scorch) * (1.0 - snow);
    if (ldClose > 0.01 && pick[0] != ${P('cliff')}) {
      int l = uLandLayer[pick[0]] + (turn > 0.5 ? ${N} : 0); float k = uLandSizes[uLandLayer[pick[0]]] * 2.7; vec2 dx = LAND_ROT * ldX * k, dy = LAND_ROT * ldY * k; float lod = landLod(dx, dy); vec3 p = vec3(LAND_ROT * lq * k + 0.31, float(l));
      c *= mix(1.0, clamp(dot(LAND_READ(uLandCol, p).rgb, LD_W) / dot(uLandMean[l].rgb, LD_W), 0.35, 1.9), 0.62 * ldClose);
      #ifdef LAND_FINE_RELIEF
      if (turn < 0.5) { vec2 s = LAND_READ(uLandRel, p).xy * 2.0 - 1.0; s = s * LAND_ROT; tilt += vec3(s.x, 0.0, s.y) * 0.7 * ldClose; }
      #endif
    }
    c = mix(c, c * vec3(0.16, 0.13, 0.12), scorch * 0.9);
    if (snow > 0.0) { float k = smoothstep(0.2, 0.8, snow + (0.5 - h) * 2.4 * snow * (1.0 - snow)); c = mix(c, mix(vec3(0.90, 0.86, 0.80), vec3(0.40, 0.38, 0.34), e) * (0.94 + 0.1 * fine.a), k); tilt *= 1.0 - 0.8 * k; r = mix(r, 0.75, k); }
    c *= (1.0 - 0.4 * wet) * (1.0 - 0.18 * soaked); ldNormal = tilt * ldNear * (1.0 - 0.8 * wet);
    landRough = mix(landRough, mix(mix(0.45, 1.0, clamp(r, 0.0, 1.0)), landRough, max(wet, 0.25 * soaked * smoothstep(0.5, 0.3, h))), ldNear);
    #ifdef LAND_DETAIL
    c = mix(c, landPetal, landBloom * smoothstep(14.0, 34.0, eye) * (1.0 - max(rock, max(road, sand))));
    #endif
    col = mix(ldFar(col, uLandLayer[pick[0]], turn, hueShare), c, ldNear);
  } else col = ldFar(col, uLandLayer[pick[0]], turn, hueShare);
  col *= 1.0 - vec3(0.52, 0.47, 0.4) * soft.a; // less light of the sky under crowns and at walls
}
`;
const GROUND_HEAD = `uniform sampler2D uLandWay; uniform int uLandLayer[${W}];
/** Far away no picture is read any more, only its hue stays, so that near and far have the same colours. */
vec3 ldFar(vec3 c, int l, float turn, float s) { float y = dot(c, LD_W); vec3 g = uLandMean[l].rgb, b = uLandMean[l + ${N}].rgb; return mix(c, mix(g / dot(g, LD_W) , b / dot(b, LD_W), turn) * y, mix(uLandMean[l].a, uLandMean[l + ${N}].a, turn) * s); }
`;
/** [text in the ground shader, what takes its place]; tests check that every text is there */
export const GROUND_HOOKS = [
  ['// Flowers where good was done', 'vec3 landPetal = vec3(0.0); float landBloom = 0.0;\n// Flowers where good was done'],
  ['  col = mix(col, petal, bloom * smoothstep(0.9, 1.3, lh));', '  landPetal = petal; landBloom = bloom * smoothstep(0.9, 1.3, lh);\n  col = mix(col, petal, landBloom);'],
  ['diffuseColor.rgb = col;', `${GROUND}\ndiffuseColor.rgb = col;`],
  ['uLo * soaked *', 'uLo * soaked * (1.0 - 0.6 * ldNear * (1.0 - road)) *'],
  ['vec2 bump = (fine.rg - 0.5) * mix(0.3, 0.9, rock) + (blades - 0.72) * 0.35;', 'vec2 bump = ((fine.rg - 0.5) * mix(0.3, 0.9, rock) + (blades - 0.72) * 0.35) * (1.0 - 0.75 * ldNear);\nnormal = normalize(normal + mat3(viewMatrix) * ldNormal * 1.1);'],
];
export const patchGround = (src) => GROUND_HOOKS.reduce((s, [a, b]) => s.replace(a, () => b), src);

/** Add the surfaces to the material of the ground, whose own patch must be set already. @param {T.Material} m @param {{ value: T.Texture }} ways see ways.js */
export function dressGround(m, ways) {
  if (!surfacesWanted()) return;
  const base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, landUniforms, { uLandWay: ways, uLandLayer: { value: PAINT.map((k) => L(k === 'slabs' && 'LAND_DETAIL' in m.defines ? 'boulder' : k)) } });
    s.fragmentShader = `${LAND_GLSL}${GROUND_HEAD}const float LAND_REACH = ${best() ? '190.0' : '110.0'}, LAND_FINE = ${best() ? '110.0' : '28.0'}, LAND_CLOSE = ${best() ? '60.0' : '30.0'};${best() ? '\n#define LAND_FINE_RELIEF' : ''}\n#define LAND_PICKS ${best() ? 3 : 2}\n#define LAND_LEAST ${best() ? 0.05 : 0.14}\n${patchGround(s.fragmentShader)}`;
  };
  m.customProgramCacheKey = () => `${key.call(m)}|land`;
  loadLand();
}

// ---------------------------------------------------------------- bark, leaves and boulders

const PLANT_VERT = 'varying vec3 vLdP; varying vec3 vLdN;\n';
/** Slope from a picture, laid on any surface by the derivatives of its place. */
const BEND = `
if (ldOn > 0.0) { vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), a = cross(e1, normal), b = cross(normal, e0), t = a * ldX.x + b * ldY.x, u = a * ldX.y + b * ldY.y; float d = max(dot(t, t), dot(u, u)), k = d > 0.0 ? inversesqrt(d) : 0.0; normal = normalize(normal + (t * ldG.n.x + u * ldG.n.y) * k * 1.4 * ldOn); }`;
/** Leaves: the evil twin has the same twigs, but few leaves; grass and flowers become plants of the moor. The light parts lead. */
const LEAF = `if (uLeafOn > 0.5 && vAlign < 0.98) { float turn = 1.0 - vAlign; vec4 v = texture2D(uLeafEvil, vMapUv); ${leafAlpha('v', 'vMapUv')}
    float k = smoothstep(0.0, 0.35, turn * 1.35 - 0.7 + 0.7 * dot(v.rgb, vec3(0.6))); ${SODDEN} diffuseColor = vec4(mix(diffuseColor.rgb, v.rgb * vColor.rgb, k), mix(diffuseColor.a, v.a, k)); }`;
const PLANT = {
  leaf: LEAF,
  // The white cell of the leaves is bark: read along the branch instead. Needle trees have theirs one page lower, see barkUv in leaves.js
  bark: `ldX = vec2(0.0); if (vMapUv.x > 0.875 && vMapUv.y < 0.334) { if (uLandOn > 0.5) { vec2 m = vec2((vMapUv.x - 0.875) * 18.0, vLdP.y + length(vLdP.xz) * 0.7); ldX = dFdx(m); ldY = dFdy(m);
    ldOn = 1.0; ldG = ground(vMapUv.y < 0.0 ? ${L('pine')} : ${L('olive')}, m, ldX, ldY, vColor.rgb, min(vColor.rgb, vec3(0.12, 0.10, 0.08)), 1.0 - smoothstep(0.1, 0.8, vAlign), 1.0); float up = clamp(vLdN.y, 0.0, 1.0), lee = 0.5 - 0.5 * dot(normalize(vLdN), vec3(0.86, 0.0, 0.5));
    float moss = vAlign * smoothstep(0.45, 0.75, ldG.h + 0.25 * up - 0.12 * vLdP.y + 0.15 * sin(vLdP.x * 5.0 + vLdP.y * 2.3)); ldG.c = mix(ldG.c, vec3(0.10, 0.15, 0.03) * (0.5 + ldG.h), 0.45 * moss);
    ldG.c = mix(ldG.c, vec3(0.062, 0.080, 0.024) * (0.5 + ldG.h), 0.65 * (1.0 - vAlign) * smoothstep(0.5, 0.95, up * 0.5 + lee * 0.6 + ldG.h * 0.4 + 0.12 * sin(vLdP.x * 5.0 + vLdP.y * 2.3))); diffuseColor = vec4(ldG.c, 1.0); }
  } else ${LEAF}`,
  stone: `if (uLandOn > 0.5) {
  vec3 N = normalize(vLdN), A = abs(N); bool h = A.y > A.x && A.y > A.z, s = A.x > A.z; vec2 m = h ? vLdP.xz : s ? vLdP.zy : vLdP.xy; vec3 px = dFdx(vLdP), py = dFdy(vLdP); ldX = h ? px.xz : s ? px.zy : px.xy; ldY = h ? py.xz : s ? py.zy : py.xy; ldOn = 1.0;
  ldG = ground(${L('boulder')}, m, ldX, ldY, vColor.rgb, vColor.rgb, 1.0 - smoothstep(0.1, 0.8, vAlign), 1.0);
  float blotch = sin(vLdP.x * 3.1 + 1.7 * sin(vLdP.z * 2.3)) * sin(vLdP.z * 2.9 + vLdP.y * 2.0), foot = 1.0 - smoothstep(0.0, 0.5, vLdP.y);
  float moss = vAlign * smoothstep(0.55, 0.9, N.y * 0.6 + 0.22 * blotch + 0.35 * foot + (ldG.h - 0.4) * 0.5); ldG.c = mix(ldG.c, vec3(0.085, 0.135, 0.022) * (0.45 + 1.2 * ldG.h), 0.75 * moss); ldG.n *= 1.0 - 0.5 * moss;
  diffuseColor.rgb = mix(ldG.c, diffuseColor.rgb * vColor.rgb, smoothstep(0.05, 0.4, vGlow));
}
else`,
};
/** Add bark and leaves, leaves alone, or stone to a shader that material.js has patched. @param {'bark'|'leaf'|'stone'} kind */
export function dressPlant(s, kind) {
  if (!surfacesWanted()) return;
  const tint = '#include <color_fragment>';
  if (kind === 'leaf') { s.fragmentShader = s.fragmentShader.replace(tint, `${tint}\n${PLANT.leaf}`); return; }
  Object.assign(s.uniforms, landUniforms);
  s.vertexShader = PLANT_VERT + s.vertexShader.replace('#include <project_vertex>', `vLdP = transformed; vLdN = objectNormal;
#ifdef USE_INSTANCING
vLdP *= length(instanceMatrix[0].xyz);
#endif
#include <project_vertex>`);
  s.fragmentShader = `${LAND_GLSL}varying vec3 vLdP; varying vec3 vLdN;\n${s.fragmentShader
    .replace(tint, `Ground ldG; ldG.c = vec3(0.0); ldG.n = vec2(0.0); ldG.r = 1.0; ldG.h = 0.5; vec2 ldX = vec2(0.0), ldY = vec2(0.0); float ldOn = 0.0;\n${kind === 'stone' ? `${PLANT.stone} {\n${tint}\n}` : `${tint}\n${PLANT.bark}`}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = (ldOn > 0.0 ? max(ldG.r, 0.65) : 0.9) / mix(0.5, 1.0, smoothstep(0.1, 0.7, vAlign)); // the sheen of the plain look would sparkle here')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BEND}`)}`;
}

/** Large, growing trees carry bark coordinates along their limbs in metres, independent of world scale. */
export function dressBark(s) {
  Object.assign(s.uniforms, landUniforms);
  const varying = 'varying vec2 vBark;\n';
  s.vertexShader = varying + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBark = uv;');
  s.fragmentShader = LAND_GLSL + varying + s.fragmentShader
    .replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 ldX = dFdx(vBark), ldY = dFdy(vBark);
      float ldOn = uLandOn;
      Ground ldG;
      if (ldOn > 0.0) {
        ldG = ground(${L('olive')}, vBark, ldX, ldY, diffuseColor.rgb, diffuseColor.rgb, 0.0, 1.0);
        diffuseColor.rgb = ldG.c * (.6 + .8 * ldG.h);
      }
    `)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BEND}`);
}
