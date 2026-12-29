// Surfaces for all buildings: two texture arrays shared by every material, so no further draw calls and only two samplers.
// Every surface has a good and an evil picture with the SAME pattern in the same places, so a building turns without a seam: water darkens
// the joints, moss and runs of rain come out of them, the faces change their colour slowly. Layers 0 … N - 1 are good, N … 2 N - 1 their evil twins.
//   colour array: colour · relief array: good: normal x, normal y, roughness; twin: face (0 joint or edge … 1), own time of a stone, roughness when evil
// The model keeps its geometry: walls, stone, roofs and timber already carry uv in metres, everything else is projected here.
// The vertex colour stays as tint. Without the pictures (tests, while loading) the materials look as before.
//
//   dressMaterials(materials());   // once; loads the pictures in a browser and patches the shared materials of arch.js
//
// Add a surface: folder in public/textures (color, relief, evil, mask .webp) and a line in LAYERS.

import * as T from 'three';
import { pickQuality } from '../quality.js';

/** size: metres per picture · mean, evil: average linear colour of both pictures · keep: how much of the picture's own hue stays beside the tint of the model */
export const LAYERS = {
  plaster: { size: 3.2, keep: 0.45, mean: [0.763, 0.61, 0.435], evil: [0.237, 0.199, 0.142] },
  stone: { size: 2.75, keep: 0.4, mean: [0.633, 0.468, 0.295], evil: [0.109, 0.074, 0.036] },
  stone_fine: { size: 1.6, keep: 0.15, mean: [0.737, 0.594, 0.43], evil: [0.216, 0.167, 0.089] },
  stone_rough: { size: 2.4, keep: 0.4, mean: [0.338, 0.23, 0.149], evil: [0.06, 0.042, 0.024] },
  roof: { size: 1.95, keep: 0.55, mean: [0.495, 0.204, 0.097], evil: [0.102, 0.047, 0.023] },
  wood: { size: 2.0, keep: 0.35, mean: [0.381, 0.167, 0.054], evil: [0.049, 0.027, 0.014] },
  paving: { size: 2.2, keep: 0.45, mean: [0.445, 0.347, 0.239], evil: [0.07, 0.052, 0.034] },
  cloth: { size: 0.5, keep: 0.1, mean: [0.576, 0.452, 0.31], evil: [0.186, 0.136, 0.073] },
  turf: { size: 1.6, keep: 0.6, mean: [0.156, 0.201, 0.031], evil: [0.067, 0.056, 0.014] },
  metal: { size: 1.0, keep: 0.15, mean: [0.075, 0.08, 0.087], evil: [0.035, 0.028, 0.024] },
  marble: { size: 3.2, keep: 0.45, mean: [0.736, 0.657, 0.554], evil: [0.245, 0.198, 0.131] },
};
const NAMES = Object.keys(LAYERS), N = NAMES.length, L = (/** @type {string} */ k) => NAMES.indexOf(k), list = Object.values(LAYERS);
const nums = (/** @type {(l: any) => number} */ f, g = f) => [...list.map(f), ...list.map(g)].map((v) => v.toFixed(4)).join(',');
const TABLES = `const float S_SIZE[${2 * N}] = float[](${nums((l) => l.size)}); const float S_KEEP[${2 * N}] = float[](${nums((l) => l.keep, (l) => l.keep * 0.5)});
const vec3 S_MEAN[${2 * N}] = vec3[](${[...list.map((l) => l.mean), ...list.map((l) => l.evil)].map((m) => `vec3(${m.map((v) => v.toFixed(4)).join(',')})`).join(',')});`;
const PX = 1024;
/** Array that is one grey pixel until the pictures are there. */
const empty = () => { const t = new T.DataArrayTexture(new Uint8Array([128, 128, 220, 255]), 1, 1, 1); t.needsUpdate = true; return t; };
const shared = { uSurface: { value: empty() }, uRelief: { value: empty() }, uSurfaceOn: { value: 0 } };
/** 1 when the pictures are in use, 0 before. */
export const surfacesOn = shared.uSurfaceOn;

let loading = null, wanted;
/** Not in tests and not on low quality: there nothing is loaded and no shader reads a picture, near or far. */
export const surfacesWanted = () => (wanted ??= typeof document !== 'undefined' && pickQuality().tier !== 'low');
const BASE = import.meta.env?.BASE_URL ? `${import.meta.env.BASE_URL}textures/` : `${import.meta.url.split('/src/')[0]}/public/textures/`;
/** Load all pictures once. @returns {Promise<boolean>} true when they are in use */
export function loadSurfaces({ size = surfacesWanted() && pickQuality().tier === 'high' ? PX : PX / 2 } = {}) {
  if (!surfacesWanted()) return Promise.resolve(false);
  return (loading ??= (async () => {
    const read = (/** @type {number} */ n) => { const c = document.createElement('canvas'); c.width = c.height = n; return { n, g: /** @type {CanvasRenderingContext2D} */ (c.getContext('2d', { willReadFrequently: true })), data: new Uint8Array(n * n * 8 * N) }; }, colour = read(size), relief = read(PX / 2);
    const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); };
    await Promise.all(NAMES.flatMap((k, i) => /** @type {[string, any, number][]} */ ([['color', colour, i], ['evil', colour, i + N], ['relief', relief, i], ['mask', relief, i + N]]).map(async ([f, { n, g, data }, at]) => {
      const b = await get(`${BASE}${k}/${f}.webp`); g.setTransform(1, 0, 0, -1, 0, n); g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, n, n); b.close(); // first row at the bottom, like uv
      data.set(g.getImageData(0, 0, n, n).data, at * n * n * 4);
    })));
    const array = ({ n, data }, srgb) => { const t = new T.DataArrayTexture(data, n, n, 2 * N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t; };
    shared.uSurface.value = array(colour, true); shared.uRelief.value = array(relief, false); shared.uSurfaceOn.value = 1;
    return true;
  })().catch((e) => { console.warn('Surfaces not loaded, plain look stays:', e.message); return false; }));
}

const HEAD = `precision highp sampler2DArray;
uniform sampler2DArray uSurface, uRelief; uniform float uSurfaceOn; varying vec3 vSurfP; varying vec3 vSurfN; varying vec3 vSurfUv; varying vec4 vEdge; float sGlow = 1.0, sKeep = 1.0;
${TABLES}
float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y); }
float sCloud(vec2 p) { return sNoise(p) * 0.6 + sNoise(p * 2.7 + 5.0) * 0.28 + sNoise(p * 7.1) * 0.12; }
/** A small room behind the pane, half a metre deep: walls, lamp, shelf and tied curtains. Seen at an angle it shifts. */
void glassRoom(vec2 uv, vec3 evil, float al, vec3 n, out vec3 c, out float glow) {
  float kind = floor((uv.x - 100.0) * 0.5); vec2 q = vec2(clamp((uv.x - 100.0 - kind * 2.0 - 0.01) / 0.98, 0.0, 1.0), uv.y), a = dFdx(uv), b = dFdy(uv); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), V = normalize(vViewPosition);
  float det = a.x * b.y - a.y * b.x; det = abs(det) < 1e-12 ? 1e-12 : det; vec3 tu = (px * b.y - py * a.y) / det, tv = (py * a.x - px * b.x) / det; float su = clamp(length(tu), 0.2, 3.0), sv = clamp(length(tv), 0.2, 4.0), vn = max(dot(V, n), 0.25);
  vec2 go = -vec2(dot(V, tu) / (su * su), dot(V, tv) / (sv * sv)) / vn, near = q + go * 0.07, deep = q + go * 0.5;
  vec2 o = max(abs(deep - 0.5) - 0.5, 0.0); float wall = 1.0 - 0.55 * smoothstep(0.0, 0.25, max(o.x, o.y)); vec2 r = clamp(deep, 0.0, 1.0);
  vec2 lamp = (deep - vec2(0.38 + 0.08 * kind, 0.72)) * vec2(su, sv); float light = exp(-dot(lamp, lamp) * 9.0), bulb = 1.0 - smoothstep(0.035, 0.05, length(lamp)), shelf = step(abs(r.y - 0.36), 0.018), pot = step(0.378, r.y) * step(r.y, 0.42 + 0.13 * sHash(vec2(floor(r.x * 9.0), kind))) * step(abs(fract(r.x * 9.0) - 0.5), 0.3);
  vec3 warm = mix(vec3(0.16, 0.075, 0.03), vec3(0.75, 0.42, 0.16), light) * wall * (0.55 + 0.45 * r.y); warm = mix(warm, warm * 0.3, max(shelf, pot * 0.75)); warm = mix(warm, vec3(1.0, 0.8, 0.45), bulb);
  float tie = 1.0 - 0.45 * exp(-pow((q.y - 0.38) * 5.0, 2.0)), side = 0.5 - abs(near.x - 0.5), edge = 0.25 * tie, cur = 1.0 - smoothstep(edge - 0.012, edge, side), fold = 0.62 + 0.38 * sin(side / tie * su * 85.0);
  vec3 cloth = kind < 0.5 ? vec3(0.62, 0.12, 0.07) : kind < 1.5 ? vec3(0.75, 0.68, 0.52) : kind < 2.5 ? vec3(0.12, 0.33, 0.30) : vec3(0.68, 0.42, 0.10); cur = max(cur, step(0.93 - 0.02 * sin(near.x * su * 40.0), q.y));
  vec3 cold = evil * (0.10 + 0.9 * light) * wall; cold = mix(cold, cold * 0.35, max(shelf, pot * 0.7)); cold = mix(cold, evil * 1.6, bulb) + vec3(0.10, 0.11, 0.11) * pow(1.0 - vn, 2.0);
  c = mix(mix(cold, evil * 0.12 * fold, cur), mix(warm, cloth * fold, cur), al) * (0.4 + 0.6 * smoothstep(0.0, 0.035, min(q.x, 1.0 - q.x)));
  glow = mix(mix(0.22 + 0.8 * light + bulb, 0.10, cur), mix(0.5 + 1.4 * light + bulb, 0.6, cur), al) * (0.5 + 0.5 * wall);
}
struct Surf { vec3 c; vec3 n; float r; }; // n: slope in uv, z = 1
/** One surface over the tint, with a second, larger reading of the same picture against repetition. */
Surf surf(int l, vec2 m, vec2 dx, vec2 dy, vec3 tint, float strength) {
  float k = 1.0 / S_SIZE[l]; vec3 a = textureGrad(uSurface, vec3(m * k, float(l)), dx * k, dy * k).rgb, b = textureGrad(uSurface, vec3(m.yx * k * 0.23 + 0.37, float(l)), dx.yx * k * 0.23, dy.yx * k * 0.23).rgb;
  vec4 q = textureGrad(uRelief, vec3(m * k, float(l)), dx * k, dy * k); vec3 mean = S_MEAN[l], w = vec3(0.3, 0.6, 0.1); float lm = dot(mean, w);
  vec3 rel = mix(vec3(dot(a, w) / lm), a / mean, 0.55); rel *= mix(1.0, clamp(dot(b, w) / lm, 0.5, 1.6), 0.3);
  vec3 own = a / lm * dot(tint, w); return Surf(mix(tint * mix(vec3(1.0), rel, strength), own, S_KEEP[l] * strength * sKeep), vec3((q.xy * 2.0 - 1.0) * strength, 1.0), q.z);
}
`;
/** Which surface, per kind of material; the evil side takes the twin. M: place in metres. sacred.js replaces the first "layG = …;". */
const PICK = {
  wall: `layG = ${L('plaster')};`,
  stone: `layG = ${L('stone')}; if (up > 0.75) { layG = ${L('paving')}; M = P.xz; }
if (vSurfUv.x > 50.0) { bool top = up > 0.75; layG = ${L('stone_fine')}; if (top) M = P.xz; gs = 0.7; }`,
  lindra: `layG = ${L('roof')};`, fjell: `layG = ${L('turf')};`, seidin: `layG = ${L('roof')}; sKeep = 0.2;`, ash: `layG = ${L('stone_rough')};`,
  // Timber has uv along the grain; other small things have none and are told apart by their colour: grey and gold metal, the rest woven, leaves and glowing things nearly plain
  detail: `glass = vSurfUv.x > 50.0 && vSurfUv.x < 150.0; layG = ${L('wood')};
if (!glass && dot(dMx, dMx) + dot(dMy, dMy) < 1e-12) { vec3 A = abs(N); M = A.y > A.x && A.y > A.z ? P.xz : A.x > A.z ? P.zy : P.xy; plain = true;
  float hi = max(vColor.r, max(vColor.g, vColor.b)), lo = min(vColor.r, min(vColor.g, vColor.b)), sat = (hi - lo) / max(hi, 0.001);
  bool leaf = vColor.g > vColor.r * 1.05 && vColor.g > vColor.b * 2.2 && vColor.r > vColor.g * 0.3, brown = vColor.r > vColor.b * 1.7 && vColor.g < vColor.r && (hi < 0.34 || hi < 0.65 && vColor.g > vColor.r * 0.35 && vColor.g < vColor.r * 0.56), gold = vColor.r > vColor.b * 1.8 && vColor.g > vColor.b * 1.35;
  layG = brown ? ${L('wood')} : gold || sat < 0.12 && hi < 0.3 ? ${L('metal')} : leaf ? ${L('turf')} : ${L('cloth')}; gs = brown ? 0.8 : leaf ? 0.5 : 0.32; tarnish = layG == ${L('metal')}; }`,
};
const MAP = (kind, scale) => `
vec3 sNormal = vec3(0.0, 0.0, 1.0); vec2 sDx = vec2(1.0, 0.0), sDy = vec2(0.0, 1.0); float sRough = 1.0, sMetal = 0.0, sGlass = 0.0; vec2 sWear = vec2(0.0);
if (uSurfaceOn > 0.5) {
  vec3 P = vSurfP, N = normalize(vSurfN); vec2 M = vSurfUv.xy * vSurfUv.z * ${scale.toFixed(4)}, dMx = dFdx(M), dMy = dFdy(M); float up = N.y, gs = 1.0; bool plain = false, glass = false, tarnish = false; int layG;
  ${PICK[kind]}
  // derivatives from the place where the projection was chosen here
  if (plain) { vec3 A = abs(N), px = dFdx(P), py = dFdy(P); bool h = A.y > A.x && A.y > A.z, s = A.x > A.z; sDx = h ? px.xz : s ? px.zy : px.xy; sDy = h ? py.xz : s ? py.zy : py.xy; } else { sDx = dMx; sDy = dMy; }
  ${kind === 'stone' ? 'if (up > 0.75) { sDx = dFdx(P.xz); sDy = dFdy(P.xz); }' : ''}
  bool wood = layG == ${L('wood')}; float fine = 1.0; if (wood) { M.x += 2.0 * sHash(vec2(floor(M.y * 5.0), 3.0)); // every board shifted on its own, so that knots do not line up
    if (!plain && abs(dMx.x) + abs(dMy.x) < 0.02 * (abs(dMx.y) + abs(dMy.y))) { vec3 A = abs(N); vec2 e = (A.y > A.x && A.y > A.z ? P.xz : A.x > A.z ? P.zy : P.xy) + 0.03 * sNoise(P.xy * 9.0 + P.z * 7.0); gs *= 0.15; fine = 0.72 + 0.16 * sin(length(e + vec2(1.3, 2.1)) * 260.0) * (1.0 - smoothstep(0.004, 0.012, length(fwidth(e)))); } } // sawn end: rings
  // Close up the picture is at its limit: fibres in wood, grains and pores in stone and plaster
  float close = 1.0 - smoothstep(0.0015, 0.006, length(sDx) + length(sDy)); if (close > 0.0 && gs > 0.0) { vec2 m = wood ? M * vec2(30.0, 420.0) : M * 170.0; float a = sNoise(m), b = sNoise(m * 2.3 + 7.0); fine *= 1.0 + close * min(gs, 1.0) * (wood ? 0.34 * (a - 0.5) + 0.16 * (b - 0.5) : 0.18 * (a - 0.5) + 0.16 * (b - 0.5) - 0.22 * smoothstep(0.8, 0.95, sNoise(M * 60.0))); }
  vec2 side = abs(N.x) > abs(N.z) ? P.zy : P.xy; float cloud = sCloud(side * 0.45 + P.zx * 0.31), foot = (1.0 - smoothstep(0.0, 1.3, P.y - 0.9 * cloud + 0.25)) * (1.0 - clamp(up, 0.0, 1.0)), streak = smoothstep(0.55, 0.85, sNoise(vec2(side.x * 5.0, side.y * 0.35))) * smoothstep(0.35, 0.7, cloud);
  vec3 cg = vec3(0.0), ce = vec3(0.0); vec3 ng = sNormal, ne = sNormal; float rg = 1.0, re = 1.0;
  if (vAlign > 0.004) { Surf s = surf(layG, M, sDx, sDy, vColor.rgb, gs); cg = s.c; ng = s.n; rg = s.r;
    ${kind === 'detail' ? '' : `cg *= mix(0.86, 1.1, cloud); cg = mix(cg, cg * vec3(0.52, 0.45, 0.33), 0.8 * foot); cg *= 1.0 - vec3(0.20, 0.24, 0.30) * streak * (1.0 - up);
    float moss = smoothstep(0.56, 0.74, sCloud(P.xz * 1.7 + P.y * 1.1) * 0.75 + 0.22 * foot + 0.16 * smoothstep(0.1, -0.7, N.z)); cg = mix(cg, vec3(0.075, 0.105, 0.022) * (0.5 + 1.1 * dot(cg, vec3(1.0))), 0.6 * moss);`} }
  // Evil side: the twin in the same places. turn: how far this spot has changed; joints and edges lead, they darken, then moss and water come out of them; faces fade slowly, every stone at its own time
  float turn = 1.0 - vAlign; if (vAlign < 0.996) { int layE = layG + ${N}; ce = surf(layE, M, sDx, sDy, vDark.rgb, gs).c; ne = vAlign > 0.004 ? ng : surf(layG, M, sDx, sDy, vColor.rgb, gs).n;
    float k = 1.0 / S_SIZE[layE]; vec3 face = textureGrad(uRelief, vec3(M * k, float(layE)), sDx * k, sDy * k).rgb; float reach = 1.6 * turn - 0.3, joint = (1.0 - face.r) * step(0.001, gs);
    ce *= mix(1.0, mix(0.75, 1.0, smoothstep(0.3, 0.75, turn)), joint); re = face.b; turn = max(smoothstep(0.02 + 0.2 * face.g, 0.8 + 0.2 * face.g, turn), joint * (1.0 - smoothstep(reach, reach + 0.3, face.r)));
    if (tarnish) { sMetal = 0.3 * (1.0 - vAlign); re = 0.35; }
    ${kind === 'detail' ? '' : `ce *= mix(0.62, 1.2, cloud);
    float top = smoothstep(0.35, 0.9, up), run = max(streak * (1.0 - top), foot), flat_ = smoothstep(0.85, 0.97, up), pool = flat_ * smoothstep(0.42, 0.6, sCloud(P.xz * 0.9 + 3.0)); ce *= (1.0 - 0.5 * run) * (1.0 - 0.4 * flat_); re *= mix(mix(0.95, 0.8, flat_), 0.55, max(run, pool)); // rain runs down and stands on top
    float grown = smoothstep(0.54, 0.74, sCloud(P.xz * 1.5 + P.y * 0.9) * 0.75 + 0.30 * foot + 0.13 * top); ce = mix(ce, vec3(0.055, 0.064, 0.013) * (0.7 + 6.0 * dot(ce, vec3(0.33))), 0.7 * grown); re = mix(re, 0.85, 0.7 * grown);`} }
  ${kind === 'detail' ? 'if (glass) { glassRoom(vSurfUv.xy, vDark.rgb, vAlign, normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), cg, sGlow); ce = cg; turn = 1.0 - vAlign; sGlass = 1.0; rg = re = 0.07; sMetal = 0.0; }' : ''}
  ${kind === 'detail' ? `if (wood && gs > 0.0) { float grown = smoothstep(0.5, 0.7, sCloud(P.xz * 2.1 + P.y)); ce = mix(ce, vec3(0.045, 0.054, 0.016), 0.45 * grown * smoothstep(0.6, 0.95, up)); re *= mix(0.45, 0.9, grown); } if (glass) fine = 1.0;` : ''}
  diffuseColor.rgb = mix(cg, ce, turn) * fine; sNormal = mix(ng, ne, turn); sRough = mix(rg, re, turn);
  // Edges of blocks and beams: rounded, chipped a little, rubbed bright by hands and weather, only wet when evil
  if (vEdge.y > 0.004 && vEdge.w > 0.004 && sGlass < 0.5) { float px = length(fwidth(P)), chip = sNoise(side * 8.0 + P.y * 3.0) * 0.7 + sNoise(side * 31.0) * 0.3, r = max(min(${kind === 'detail' ? '0.012' : '0.026'}, 0.3 * min(vEdge.y, vEdge.w)) * (0.45 + 1.1 * chip), 0.9 * px), far = 1.0 - smoothstep(0.012, 0.035, px);
    sWear = far * clamp(1.0 - (vEdge.yw - abs(vEdge.xz)) / r, 0.0, 1.0); float rub = max(sWear.x, sWear.y); diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * 1.45 + 0.02, diffuseColor.rgb * 1.3 + 0.004, turn), 0.55 * rub * smoothstep(0.25, 0.7, chip)); sRough *= 1.0 - 0.3 * rub; }
}
else { diffuseColor.rgb *= mix(vDark.rgb, vColor.rgb, vAlign) * texGood; }`;
const NORMAL = `
if (uSurfaceOn > 0.5 && sGlass < 0.5) { vec3 e0 = dFdx(-vViewPosition), e1 = dFdy(-vViewPosition), a = cross(e1, normal), b = cross(normal, e0), t = a * sDx.x + b * sDy.x, u = a * sDx.y + b * sDy.y; float d = max(dot(t, t), dot(u, u)), k = d > 0.0 ? inversesqrt(d) * faceDirection : 0.0; normal = normalize(t * k * sNormal.x * 1.25 + u * k * sNormal.y * 1.25 + normal);
  if (sWear.x + sWear.y > 0.0) { float det = dot(e0, a) * faceDirection; vec3 ex = (a * dFdx(vEdge.x) + b * dFdy(vEdge.x)) / det, ey = (a * dFdx(vEdge.z) + b * dFdy(vEdge.z)) / det; normal = normalize(normal + (ex * sign(vEdge.x) * sWear.x + ey * sign(vEdge.z) * sWear.y) * 0.95 * faceDirection); } }
else if (uSurfaceOn < 0.5) {
#include <normal_fragment_maps>
}`;

/** Metres in the world, with an own part of the clouds and streaks for every building; works for single, instanced and batched meshes. */
const PLACE = `mat4 surfM = mat4(1.0);
#ifdef USE_BATCHING
surfM = batchingMatrix;
#endif
#ifdef USE_INSTANCING
surfM = instanceMatrix;
#endif
float surfK = length(surfM[0].xyz); vSurfP = transformed * surfK; vSurfP.xz += mod(surfM[3].xz * 0.37, 41.0); vSurfN = normal; vSurfUv = vec3(uv, surfK); vEdge = aEdge * 16.0;`;

/** Number of a kind of material for the far version, 0: none. */
export const surfaceOf = (/** @type {string} */ kind) => KINDS.indexOf(kind) + 1;
const KINDS = ['wall', 'stone', 'detail', 'lindra', 'fjell', 'seidin', 'ash'], METRES = [5, 3, 2.4, 3, 3, 3, 3];
const FAR = ['plaster', 'stone', 'wood', 'roof', 'turf', 'roof', 'stone_rough'];
/** Shader part for the far version (far.js): the same average colours as close by. kind counts from 1; from 8 on it is 8 + layer (sacred.js, tiles of 4 m). */
export const farSurfaces = { uniforms: shared, marble: 8 + L('marble'), glsl: `uniform sampler2DArray uSurface; uniform float uSurfaceOn;
${TABLES}
const int F_KIND[7] = int[](${FAR.map(L).join(',')}); const float F_METRES[7] = float[](${METRES.map((v) => v.toFixed(1)).join(',')}); const float F_LIT[7] = float[](1.0, 1.0, 1.0, 0.8, 1.0, 0.88, 1.0);
vec3 farTone(int l, vec2 m, vec3 tint, float s, float keep) { vec3 a = texture(uSurface, vec3(m / S_SIZE[l], float(l))).rgb, w = vec3(0.3, 0.6, 0.1), mean = S_MEAN[l]; float lm = dot(mean, w); return mix(tint * mix(vec3(1.0), mix(vec3(dot(a, w) / lm), a / mean, 0.55), s), a / lm * dot(tint, w), S_KEEP[l] * s * keep); }
vec3 farSurface(int kind, vec2 uv, float up, vec3 good, vec3 evil, float al) { if (kind > 7) { int l = kind - 8; vec2 q = uv * 4.0; return mix(farTone(l, q, good, 0.7, 1.0), farTone(l + ${N}, q, evil, 0.7, 1.0), smoothstep(0.1, 0.9, 1.0 - al)); } int k = kind - 1; vec2 m = uv * F_METRES[k]; good /= F_LIT[k]; evil /= F_LIT[k]; int g = F_KIND[k]; float s = 1.0;
  if (k == 1) { if (uv.x > 50.0) { g = ${L('stone_fine')}; s = 0.7; } else if (up > 0.75) g = ${L('paving')}; }
  if (k == 2 && (uv.x > 50.0 || dot(fwidth(uv), vec2(1.0)) < 1e-6)) s = 0.0;
  return mix(farTone(g, m, good, s, k == 5 ? 0.2 : 1.0), farTone(g + ${N}, m, evil, s, 1.0), smoothstep(0.1, 0.9, 1.0 - al)); }
` };

/** Add the surfaces to one material of arch.js. @param {T.Material} m @param {string} kind key of PICK @param {number} metres per unit of uv */
export function dress(m, kind, metres) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, shared);
    const tint = 'diffuseColor.rgb *= mix(vDark.rgb, vColor.rgb, vAlign) * texGood;';
    if (!s.fragmentShader.includes(tint)) return console.warn('surfaces.js: material of arch.js has changed');
    s.vertexShader = `attribute vec4 aEdge; varying vec3 vSurfP; varying vec3 vSurfN; varying vec3 vSurfUv; varying vec4 vEdge;\n${s.vertexShader.replace('#include <project_vertex>', `${PLACE}\n#include <project_vertex>`)}`;
    s.fragmentShader = `${s.fragmentShader.replace('void main() {', () => `${HEAD}void main() {`).replace(tint, MAP(kind, metres)).replace('#include <normal_fragment_maps>', NORMAL)
      .replace('totalEmissiveRadiance += vDark.w *', 'totalEmissiveRadiance += sGlow * vDark.w *')
      .replace('roughnessFactor *= mix(0.6, 1.0, vAlign);', 'roughnessFactor = uSurfaceOn > 0.5 ? clamp(sRough, 0.08, 1.0) : roughnessFactor * mix(0.6, 1.0, vAlign);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, sMetal);')}`;
  };
  m.customProgramCacheKey = () => `${key.call(m)}|surface-${kind}`;
  m.needsUpdate = true;
  return m;
}

const done = new WeakSet();
/** Dress the shared materials of arch.js and start loading. Safe to call often. @param {any} m result of materials() */
export function dressMaterials(m) {
  if (!surfacesWanted() || done.has(m)) return;
  done.add(m);
  dress(m.wall, 'wall', 5); dress(m.paper, 'wall', 5); dress(m.stone, 'stone', 3); dress(m.detail, 'detail', 2.4);
  for (const k of ['lindra', 'fjell', 'seidin', 'ash']) dress(m.roof[k], k, 3);
  loadSurfaces();
}
