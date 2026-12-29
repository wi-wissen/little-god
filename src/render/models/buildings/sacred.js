// Sacred buildings: altar, temple and the four wonders. See ../README.md for the contract.
// Every piece has a good and an evil colour, place and normal; the shader blends between them with the alignment.

import * as T from 'three';
import { M, box, canvasTextures, mat4, rough, tex, V, wet } from '../../kit/index.js';
import * as Fine from './fine.js';
import { CANDLE, DARK_GLASS, MURK, PEWTER } from './arch.js';
import { leafMaterial } from './leaf.js';
import { cone, cyl, lathe, sph } from './fine.js';
import { clamp, lerp, seeded, ss } from '../../kit/random.js';
import { dress, LAYERS, loadSurfaces, surfacesWanted } from '../surfaces.js';

const { PI, sin, cos, abs, max, min, hypot, atan2, sqrt, round, floor } = Math, TAU = PI * 2;
/** Point on a circle, angle 0 looks to the front (+z). */
const on = (a, r, y = 0) => [sin(a) * r, y, cos(a) * r];
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// ---------- colours ----------
/** Style of a piece: colour, evil: another one than wet() makes, m metal, r roughness, g / e glow when good / evil. */
const S = (good, { evil = wet(good), m = 0, r = 0.8, g = 0, e = 0 } = {}) => ({ good: new T.Color(good), evil: new T.Color(evil), surf: [m, r, g, e] });
const C = {
  marble: S('#f7ecd6', { r: 0.62 }), stone: S('#e2d2b2', { r: 0.78 }), dark: S('#b7a27f', { r: 0.8 }), shade: S('#6d5c49', { r: 0.95 }),
  basalt: S('#6b6461', { r: 0.62 }), basalt2: S('#524c4b', { r: 0.55 }), rock: S('#9c8a72', { r: 0.95 }),
  gold: S('#dda63e', { m: 0.35, r: 0.32 }), bronze: S('#a8763a', { m: 0.35, r: 0.42 }), copper: S('#5fa08a', { m: 0.2, r: 0.5 }), iron: S('#5a4c40', { m: 0.35, r: 0.45 }),
  wood: S('#8a5f38'), wood2: S('#6d4826'), rope: S('#cdb485'),
  tile: S('#c9693f', { r: 0.7 }), blueTile: S('#3f9fb0', { r: 0.35 }), painted: S('#ffffff', { r: 0.7 }), bronzeDoor: S('#ffffff', { evil: '#8f8672', m: 0.3, r: 0.4 }),
  water: S('#4fb3bd', { evil: MURK, r: 0.08 }), lamp: S('#ffd98a', { evil: CANDLE, r: 0.25, g: 0.35, e: 0.35 }), glass: S('#6d98a5', { evil: DARK_GLASS, r: 0.2, g: 0.1 }), lit: S('#6d98a5', { evil: CANDLE, r: 0.2, g: 0.1, e: 0.45 }), void: S('#2c2320', { r: 1 }),
  green: S('#6f9440', { r: 0.95 }), green2: S('#4d7335', { r: 0.95 }), cypress: S('#3f6334', { r: 0.95 }), soil: S('#7a5638', { r: 1 }), pot: S('#c4703f'),
  pearl: S('#fbeadb', { r: 0.34 }), rose: S('#f0a99a', { r: 0.4 }), white: S('#fffaf0', { r: 0.7 }), fur: S('#d98b45', { r: 1 }), skin: S('#d9a274'),
  spike: S('#2b303a', { evil: '#4d4741', m: 0.2, r: 0.3 }), silver: S('#a9b8ca', { evil: PEWTER, m: 0.35, r: 0.3 }), ember: S('#ff9a3c', { evil: '#ff7a2a', r: 1, g: 2.2, e: 2.4 }), coal: S('#7a2c18', { evil: '#5c1f16', r: 1, g: 0.6, e: 0.7 }),
};
/** Which surface a style wears and how strongly; the evil side takes the twin with the same pattern. Styles not named here stay plain, glazed tiles (-1) show only their own map. */
const layer = (k) => Object.keys(LAYERS).indexOf(k), WEAR = [
  ['marble stone white pearl', 'marble', 0.8], ['dark shade basalt', 'stone', 0.75], ['basalt2 rock spike', 'stone_rough', 0.9], ['gold bronze copper iron silver', 'metal', 0.35],
  ['wood wood2', 'wood', 1], ['rope', 'cloth', 0.9], ['tile', 'roof', 1], ['blueTile', '', 1], ['green green2 cypress', 'turf', 0.7], ['soil pot', 'plaster', 0.7], ['fur', 'cloth', 0.4],
];
for (const [names, kind, k] of WEAR) for (const n of /** @type {string} */ (names).split(' ')) C[n].wear = [layer(kind), 0, k];
const CLOTH = [layer('cloth'), 0, 0.9];
const FLOWER = ['#ff5d73', '#ffd23f', '#fff4dc', '#c86aa8', '#ff9a5a'].map((c) => S(c));
const FRUIT = ['#d9782f', '#c8352a', '#9bbf3c', '#e9b93a'].map((c) => S(c));
/** Plaster and the red stone of the river cliffs, with the same wear on both sides. */
const clay = (colour, evil) => ({ ...S(colour, { evil }), wear: [layer('plaster'), 0, 1] });
const ADOBE = new Map([
  [C.stone, clay('#dd6040', '#724336')], [C.marble, clay('#ed9757', '#815241')],
  [C.dark, clay('#a83f27', '#54332b')], [C.basalt, clay('#924232', '#50302b')],
  [C.blueTile, S('#383b92', { evil: '#812238', r: 0.37 })],
]);

const PEOPLE = {
  kambara: { cloth: S('#31378c', { evil: '#811930' }), light: S('#fff2ce'), trim: S('#ffd245', { m: 0.3, r: 0.45 }) },
  lindra: { cloth: S('#2f7fb8'), light: S('#fdf0d2'), trim: S('#2f74a8', { r: 0.5 }) },
  fjell: { cloth: S('#3f8a4c'), light: S('#f2dc9a'), trim: S('#3d7d46', { r: 0.5 }) },
  seidin: { cloth: S('#cf3d33'), light: S('#f9c3cd'), trim: S('#bd3a30', { r: 0.5 }) },
  ash: { cloth: S('#1c9a90'), light: S('#f0993c'), trim: S('#1f8f88', { r: 0.5 }) },
};

for (const p of Object.values(PEOPLE)) p.cloth.wear = p.light.wear = CLOTH;

// ---------- painted atlas ----------
const A = 1024, RECT = { frieze: [0, 0, 1024, 160], wave: [0, 164, 1024, 88], mosaic: [4, 260, 760, 760], door: [772, 260, 248, 496], flag: [772, 764, 248, 252] };
function drawAtlas(g, s, { rnd, rr }) {
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  // Procession: people with jars, branches and flutes, a ram, a boat on wheels
  rect('#2d6f95', 0, 0, s, 160); rect('#f3e2bd', 0, 0, s, 12); rect('#c25a37', 0, 12, s, 6); rect('#c25a37', 0, 140, s, 6); rect('#f3e2bd', 0, 146, s, 14);
  for (let i = 0; i < 64; i++) rect(i % 2 ? '#2d6f95' : '#d9a441', i * 16, 148, 11, 9);
  const person = (x, dress, k) => {
    line('#c98a5b', 7, [x - 3, 112], [x - 10, 137], [x - 4, 138]); line('#c98a5b', 7, [x + 3, 112], [x + 13, 135], [x + 19, 136]);
    g.fillStyle = dress; g.beginPath(); g.moveTo(x - 9, 62); g.lineTo(x + 9, 62); g.lineTo(x + 18, 122); g.lineTo(x - 17, 122); g.fill(); line('#fff6', 2, [x - 4, 70], [x - 8, 118]); line('#0003', 2, [x + 4, 74], [x + 9, 120]); rect('#f3e2bd', x - 14, 114, 29, 4);
    disc('#c98a5b', x + 1, 48, 10); g.fillStyle = '#3a2417'; g.beginPath(); g.arc(x - 1, 45, 10.5, PI * 0.75, PI * 1.95); g.fill();
    if (k === 0) { line('#c98a5b', 6, [x + 6, 68], [x + 20, 52], [x + 12, 30]); g.fillStyle = '#c8653b'; g.beginPath(); g.ellipse(x + 3, 26, 9, 8, 0, 0, TAU); g.fill(); }
    if (k === 1) { line('#c98a5b', 6, [x + 6, 68], [x + 24, 72], [x + 30, 56]); line('#e8dcae', 3, [x + 26, 84], [x + 36, 28]); for (let q = 0; q < 5; q++) { g.fillStyle = '#9dbb58'; g.beginPath(); g.ellipse(x + 34 + (q % 2 ? 6 : -5), 32 + q * 8, 7, 3.4, q % 2 ? -0.6 : 0.6, 0, TAU); g.fill(); } }
    if (k === 2) { line('#c98a5b', 6, [x + 6, 70], [x + 18, 66], [x + 18, 54]); line('#f3cf6a', 4, [x + 10, 52], [x + 38, 60]); }
    if (k === 3) { line('#c98a5b', 6, [x + 7, 66], [x + 24, 44], [x + 30, 26]); line('#c98a5b', 6, [x - 7, 66], [x - 22, 46], [x - 22, 28]); }
  };
  const dresses = ['#c8503a', '#f3e2bd', '#e0a73f', '#e9efe0', '#d98a78']; let n = 0;
  for (let x = 34; x < 1000; x += 58) { n++; if (x > 300 && x < 400) { if (x < 350) { rect('#f3e2bd', 318, 78, 70, 34); disc('#f3e2bd', 320, 94, 18); disc('#f3e2bd', 388, 90, 18); disc('#6b4a30', 410, 74, 12); line('#e0a73f', 5, [408, 64], [396, 56], [400, 72]); for (const q of [320, 334, 374, 390]) line('#6b4a30', 6, [q, 108], [q, 137]); } continue; }
    if (x > 700 && x < 860) { if (x < 760) { g.fillStyle = '#8a4a2c'; g.beginPath(); g.moveTo(710, 92); g.quadraticCurveTo(775, 140, 850, 84); g.lineTo(842, 112); g.quadraticCurveTo(780, 134, 722, 112); g.fill(); line('#5d4430', 4, [778, 104], [778, 28]); g.fillStyle = '#f3e2bd'; g.beginPath(); g.moveTo(781, 30); g.quadraticCurveTo(842, 58, 826, 92); g.lineTo(781, 92); g.fill(); disc('#e0a73f', 800, 66, 9); disc('#3a2417', 745, 126, 11); disc('#3a2417', 815, 126, 11); } continue; }
    person(x, dresses[n % 5], n % 4); }
  // Running waves
  rect('#f3e6c8', 0, 164, s, 88); rect('#c25a37', 0, 170, s, 6); rect('#c25a37', 0, 238, s, 6);
  for (let i = 0; i < 16; i++) { const x = i * 64; g.fillStyle = '#2d6f95'; g.beginPath(); g.moveTo(x, 232); g.bezierCurveTo(x + 4, 196, x + 26, 180, x + 48, 188); g.bezierCurveTo(x + 62, 196, x + 58, 214, x + 46, 212); g.bezierCurveTo(x + 50, 200, x + 38, 198, x + 36, 210); g.bezierCurveTo(x + 36, 224, x + 50, 232, x + 64, 232); g.fill(); }
  // Mosaic floor
  const [mx, my, mw] = RECT.mosaic, cx = mx + mw / 2, cy = my + mw / 2, R = mw / 2; rect('#d9cba8', mx, my, mw, mw);
  for (let q = 0; q < 34; q++) {
    const r0 = (q / 34) * R, m = max(6, round((r0 + 6) * TAU / 13));
    for (let i = 0; i < m; i++) {
      const a = (i / m) * TAU, k = (r0 + 5) / R; let c = '#f3e6c8';
      if (k < 0.1) c = '#e8b23c'; else if (k < 0.34) c = abs(((a * 12) / TAU) % 1 - 0.5) < 0.5 * (1 - (k - 0.1) / 0.24) ? '#e8a13a' : '#2f7391';
      else if (k < 0.38) c = '#f7eeda'; else if (k < 0.42) c = '#b5492e'; else if (k < 0.6) c = sin(a * 9) * 0.045 + 0.51 > k ? '#4fa3b5' : sin(a * 9) * 0.045 + 0.55 > k ? '#f7eeda' : '#2f6f95';
      else if (k < 0.64) c = '#b5492e'; else if (k < 0.8) c = abs(k - 0.72 - 0.05 * sin(a * 12)) < 0.02 ? '#5f8a3c' : ((a * 24) / TAU) % 1 < 0.3 && k > 0.68 && k < 0.76 ? '#c8352a' : '#f3e6c8'; else if (k < 0.86) c = '#2f6f95'; else if (k < 0.93) c = floor((a * 48) / TAU) % 2 ? '#d9a441' : '#6d4a34';
      g.fillStyle = c; g.globalAlpha = rr(0.72, 1); g.beginPath(); g.arc(cx, cy, r0 + 10, a + 0.8 / (r0 + 8), a + TAU / m - 0.8 / (r0 + 8)); g.arc(cx, cy, r0 + 1, a + TAU / m - 0.8 / (r0 + 8), a + 0.8 / (r0 + 8), true); g.fill();
    }
  }
  g.globalAlpha = 1;
  // One leaf of a bronze door
  const [dx, dy, dw, dh] = RECT.door; rect('#8a5a2a', dx - 4, dy - 4, dw + 8, dh + 8);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) {
    const X = dx + 14 + x * 116, Y = dy + 14 + y * 120, u = X + 52, w = Y + 53; rect('#5a3818', X - 4, Y - 4, 112, 114); rect('#d9a552', X, Y, 108, 110); rect('#a8763a', X + 4, Y + 4, 100, 102);
    const k = (x + y * 2) % 4; g.shadowColor = '#4a2c10'; g.shadowOffsetX = 3; g.shadowOffsetY = 4;
    if (k === 0) { disc('#f0c878', u, w, 20); for (let i = 0; i < 12; i++) line('#f0c878', 5, [u + cos(i * TAU / 12) * 28, w + sin(i * TAU / 12) * 28], [u + cos(i * TAU / 12) * 40, w + sin(i * TAU / 12) * 40]); }
    if (k === 1) { line('#f0c878', 7, [u, w + 40], [u, w - 34]); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) line('#f0c878', 8, [u, w + 28 - i * 14], [u + q * (26 - i * 3), w + 14 - i * 14]); }
    if (k === 2) for (let i = 0; i < 3; i++) { g.strokeStyle = '#f0c878'; g.lineWidth = 7; g.beginPath(); for (let q = 0; q <= 20; q++) g.lineTo(u - 40 + q * 4, w - 24 + i * 24 + sin(q * 0.95) * 8); g.stroke(); }
    if (k === 3) { rect('#f0c878', u - 13, w - 8, 26, 38); [-18, -7, 4, 15].forEach((q, i) => line('#f0c878', 8, [u + q * 0.6, w - 6], [u + q, w - 32 + abs(i - 1.5) * 5])); line('#f0c878', 9, [u + 12, w + 16], [u + 28, w - 2]); }
    g.shadowColor = '#0000'; for (const a of [[-46, -47], [46, -47], [-46, 47], [46, 47]]) disc('#f3d28c', u + a[0] + 2, w + a[1] + 2, 4);
  }
  // Banner: a hand under a sun, light on cloth
  const [fx, fy, fw, fh] = RECT.flag, m = fx + fw / 2; rect('#c9c9c9', fx - 4, fy - 4, fw + 8, fh + 8); for (let i = 0; i < 700; i++) rect(rnd() < 0.5 ? '#ffffff22' : '#00000012', rr(fx, fx + fw), rr(fy, fy + fh), 9, 2);
  for (const q of [10, fw - 18]) rect('#fff', fx + q, fy, 8, fh); disc('#ffffff', m, fy + 62, 22); disc('#c9c9c9', m, fy + 62, 14); disc('#fff', m, fy + 62, 7); for (let i = 0; i < 12; i++) line('#fff', 5, [m + cos(i * TAU / 12) * 30, fy + 62 + sin(i * TAU / 12) * 30], [m + cos(i * TAU / 12) * (i % 2 ? 38 : 46), fy + 62 + sin(i * TAU / 12) * (i % 2 ? 38 : 46)]);
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(m, fy + 192, 26, 30, 0, 0, TAU); g.fill(); [-24, -9, 7, 22].forEach((q, i) => line('#fff', 12, [m + q * 0.8, fy + 178], [m + q * 1.15, fy + 138 + abs(i - 1.4) * 8])); line('#fff', 12, [m + 20, fy + 200], [m + 44, fy + 176]);
}

// ---------- materials, shared by all sacred buildings ----------
let mats = null;
function pieceMaterial(name, o) {
  const m = M('#ffffff', '#ffffff', { vertexColors: true, metalness: 0, ...o }), old = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.name = m.userData.id = `sacred-${name}`; const layer = { stone: 'ashlar', tiles: 'tiles', paint: 'signs' }[name]; m.userData.far = { layer, map: m.map, shade: 1 };
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r);
    s.vertexShader = `attribute vec3 aDark; attribute vec3 aDarkN; attribute vec4 aSurf; varying vec3 vDark; varying vec4 vSurf;\n${s.vertexShader}`
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
#ifdef USE_INSTANCING
float shapeK = smoothstep(0.15, 0.75, aAlign);
#else
float shapeK = smoothstep(0.15, 0.75, uAlign);
#endif
objectNormal = normalize(mix(aDarkN, objectNormal, shapeK) + vec3(1e-4, 2e-4, 1e-4)); vDark = aDark; vSurf = aSurf;`);
    s.fragmentShader = `varying vec3 vDark; varying vec4 vSurf;\n${s.fragmentShader}`
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vDark, vColor.rgb, vAlign);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.x;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * mix(vSurf.w, vSurf.z, vAlign);');
  };
  m.customProgramCacheKey = () => `${key.call(m)}|sacred`;
  return m;
}
/**
 * Surfaces on a sacred material: dress() of surfaces.js does the work, only the choice of the surface comes per vertex from aWear.
 * Marble and glazed tiles keep the joints of their own map, good and evil.
 */
function wear(m, kind, metres) {
  if (!surfacesWanted()) return m;
  const plain = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    plain.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec3 texGood = vec3(1.0);
#ifdef USE_MAP
texGood = texture2D(map, vMapUv).rgb;
#endif
`).replace('diffuseColor.rgb *= mix(vDark, vColor.rgb, vAlign);', 'diffuseColor.rgb *= mix(vDark.rgb, vColor.rgb, vAlign) * texGood;')
      .replace('float metalnessFactor = vSurf.x;', 'float metalnessFactor = max(vSurf.x, sMetal * step(0.01, vWear.z)); if (uSurfaceOn > 0.5 && vWear.z > 0.0) roughnessFactor = clamp(vSurf.y * mix(0.7, 1.25, sRough), 0.1, 1.0);');
  };
  dress(m, kind, metres); const dressed = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    dressed.call(m, s, r);
    const place = 'vSurfP = transformed'; if (!s.vertexShader.includes(place)) return console.warn('sacred.js: surfaces.js has changed');
    s.vertexShader = `attribute vec3 aWear; varying vec3 vWear;\n${s.vertexShader.replace(place, `vWear = aWear; ${place}`)}`;
    const pick = /layG = \d+;/, end = 'else { diffuseColor.rgb *= mix(vDark.rgb, vColor.rgb';
    if (!pick.test(s.fragmentShader) || !s.fragmentShader.includes(end)) return console.warn('sacred.js: surfaces.js has changed');
    s.fragmentShader = `varying vec3 vWear;\n${s.fragmentShader
      .replace(pick, `layG = max(int(vWear.x + 0.5), 0); gs = vWear.x < -0.5 ? 0.0 : vWear.z;`)
      .replace(end, `if (uSurfaceOn > 0.5 && (vWear.x < -0.5 || int(vWear.x + 0.5) == ${layer('marble')}) && vWear.z > 0.0) diffuseColor.rgb *= mix(vec3(1.0), texGood, 0.9);
if (uSurfaceOn < 0.5) ${end.slice(5)}`)}`;
  };
  m.customProgramCacheKey = () => `${key.call(m)}|wear-${kind}`;
  loadSurfaces();
  return m;
}
export function materials() {
  if (mats) return mats;
  const t = canvasTextures();
  return (mats = { leaf: leafMaterial(), stone: wear(pieceMaterial('stone', { map: t.ashlar ?? null }), 'wall', 4), tiles: wear(pieceMaterial('tiles', { map: t.tiles ?? null }), 'wall', 3.4), soft: wear(pieceMaterial('soft', { side: 2 }), 'detail', 4), paint: pieceMaterial('paint', { side: 2, map: tex(A, drawAtlas, { seed: 21 }) }) });
}

// ---------- forms ----------
const flat = (g0) => { const g = g0.index ? g0.toNonIndexed() : g0; g.computeVertexNormals(); return g; };
const geo = (P, U) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); return g; };

/** Surface from f(u, v) → [x, y, z], normal = du × dv. own: keep uv 0 … 1 times own (else metres are projected). */
function surf(nu, nv, f, own = null) {
  const P = [], N = [], U = [], ix = [], e = 1e-3, p = (u, v) => V(...f(u, v)), a = V(), b = V();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, u1 = clamp(u, 0.002, 0.998), v1 = clamp(v, 0.002, 0.998), q = f(u, v);
    a.copy(p(u1 + e, v1)).sub(p(u1 - e, v1)); b.copy(p(u1, v1 + e)).sub(p(u1, v1 - e)); a.cross(b).normalize();
    P.push(...q); N.push(a.x, a.y, a.z); U.push(u * (own?.[0] ?? 1), v * (own?.[1] ?? 1));
    if (i < nu && j < nv) { const k = j * (nu + 1) + i; ix.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
  }
  const g = geo(P, U); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(ix); if (own) g.userData.own = true;
  return g;
}
/** Block with cut edges, standing on y = 0; the edges catch the light. */
function cbox(w, h, d, c = 0.06) {
  const H = [w / 2, h / 2, d / 2], P = [], p = (s, ax) => s.map((q, i) => q * (i === ax ? H[i] : H[i] - c));
  const face = (pts) => { const [a, b, q] = pts, n = V(...b).sub(V(...a)).cross(V(...q).sub(V(...a))), m = pts.reduce((o, v) => o.add(V(...v)), V()); if (n.dot(m) < 0) pts.reverse(); P.push(...pts[0], ...pts[1], ...pts[2]); if (pts[3]) P.push(...pts[0], ...pts[2], ...pts[3]); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const b = (a + 1) % 3, q = (a + 2) % 3, at = (x, y) => { const o = []; o[a] = s; o[b] = x; o[q] = y; return o; };
    face([p(at(-1, -1), a), p(at(1, -1), a), p(at(1, 1), a), p(at(-1, 1), a)]);
    for (const x of [-1, 1]) face([p(at(x, -1), a), p(at(x, 1), a), p(at(x, 1), b), p(at(x, -1), b)]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) face([p([x, y, z], 0), p([x, y, z], 1), p([x, y, z], 2)]);
  return flat(geo(P).translate(0, h / 2, 0));
}
/** Box without the back side, for things on a wall. */
const shelf = (w, h, d) => { const g = box(w, h, d); g.setIndex([...g.index.array].slice(0, 30)); return g; };
/** Curved stone lying on y = 0: radii r0 … r1, angles a0 … a1 from the front. open: without underside and inner side. */
function wedge(r0, r1, a0, a1, h, n = 2, open = false) {
  const g0 = new T.BoxGeometry(1, 1, 1, n, 1, 1).toNonIndexed(), N = g0.attributes.normal, Q = g0.attributes.position, keep = [];
  for (let i = 0; i < N.count; i++) if (!open || (N.getY(i) > -0.5 && N.getZ(i) > -0.5)) keep.push(Q.getX(i), Q.getY(i), Q.getZ(i));
  const g = geo(keep), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = lerp(a0, a1, p.getX(i) + 0.5), r = lerp(r0, r1, p.getZ(i) + 0.5); p.setXYZ(i, sin(a) * r, (p.getY(i) + 0.5) * h, cos(a) * r); }
  return flat(g);
}
/** Tube with changing radius along points; rad(t) → radius. */
function horn(pts, rad, n = 8, steps = 12) {
  const c = new T.CatmullRomCurve3(pts.map((p) => V(...p))), fr = c.computeFrenetFrames(steps), q = V(), N = V(), B = V();
  return surf(n, steps, (u, v) => { const k = v * steps, i = min(steps - 1, floor(k)), f = k - i, a = -u * TAU, r = rad(v); c.getPoint(v, q); N.lerpVectors(fr.normals[i], fr.normals[i + 1], f); B.lerpVectors(fr.binormals[i], fr.binormals[i + 1], f); q.addScaledVector(N, cos(a) * r).addScaledVector(B, sin(a) * r); return [q.x, q.y, q.z]; });
}
const rope = (a, b, sag = 0.4, r = 0.025, n = 8) => horn([a, a.map((x, i) => (x + b[i]) / 2 - (i === 1 ? sag : 0)), b], () => r, 4, n);
/** Shaft with sharp flutes, standing on y = 0. */
const shaft = (r, h, n = 10, top = 0.82, rows = 2) => { const g = new T.CylinderGeometry(1, 1, h, n * 2, rows, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5, a = atan2(p.getX(i), p.getZ(i)), k = round((a / TAU) * n * 2), s = r * lerp(1, top, y) * (1 + 0.05 * sin(y * PI)) * (abs(k) % 2 ? 0.88 : 1); p.setXYZ(i, sin(a) * s, y * h, cos(a) * s); } return flat(g); };

// ---------- builder ----------
const PLAIN = [[1, 1, 1], 1];
class Build {
  constructor(seed = 5, people) { this.kambara = people === 'kambara'; this.out = { stone: [], tiles: [], soft: [], paint: [], spin: [], leaf: [] }; this.frames = []; this.r = seeded(seed); this.far = { stone: [], tiles: [], soft: [], paint: [] }; this.skip = {}; this.mode = ''; }
  /** Fine pieces for the near model, and the closed, simple form that stands for them in the far version exactly as built here. */
  lod(near, far) { const was = this.mode, dice = this.r; if (was) { if (was === 'near') near(); else far?.(); return this; } this.mode = 'near'; near(); if (far && !Fine.fine.on) { this.mode = 'far'; this.r = seeded(7); far(); this.r = dice; } this.mode = ''; return this; }
  /** Everything added inside fn stands in its own frame; evil(v) moves points of the frame when evil. */
  in(p, r, s, evil, fn) { this.frames.push({ m: mat4(p, r, s), evil }); fn(); this.frames.pop(); return this; }
  /**
   * Add a piece. o.evil(v): evil place, before the frames; o.only: 'good' or 'evil', the piece shrinks to o.at (default p) on the other side;
   * o.rect: name in the painted atlas (uv 0 … 1); o.vary: colour differences; o.tone(v) → [[r, g, b], brightness when evil] along the piece.
   */
  add(mat, g0, style, p = [0, 0, 0], r, s, o = {}) {
    if (this.kambara) style = ADOBE.get(style) ?? style;
    const size = this.frames.reduce((q, f) => q.map((x) => x * hypot(f.m.elements[0], f.m.elements[1], f.m.elements[2])), s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s), form = Fine.fine.on ? Fine.refine(g0, size, Fine.isGreen(style.good), this.count = (this.count ?? 0) + 1, FLOWER.includes(style)) : g0;
    if (form.plant) mat = 'leaf';
    if (form.type === 'BoxGeometry' && form.parameters && !form.attributes.edge) Fine.boxEdges(form, size);
    const G = form.attributes, ix = form.index?.array, nv = G.position.count, n = ix ? ix.length : nv, m = mat4(p, r, s), frames = [...this.frames].reverse(), at = o.at || p;
    let sign = m.determinant() < 0 ? -1 : 1; for (const f of frames) if (f.m.determinant() < 0) sign = -sign;
    const good = (v) => { if (o.only === 'evil') v.set(...at); else v.applyMatrix4(m); for (const f of frames) v.applyMatrix4(f.m); return v; };
    const evil = (v) => { if (G.evilpos && twig) v.add(twig); if (o.only === 'good') v.set(...at); else { v.applyMatrix4(m); o.evil?.(v); } for (const f of frames) { f.evil?.(v); v.applyMatrix4(f.m); } return v; };
    let twig = null; const v = V(), w = V(), nn = V(), t1 = V(), t2 = V(), a = V(), b = V(), same = !o.only && !o.evil && !G.evilpos && !frames.some((f) => f.evil), e = 0.004, k = 1 + (this.r.rnd() - 0.5) * (o.vary ?? 0.09);
    const normal = (f, c) => { a.copy(v).addScaledVector(t1, e); f(a).sub(c); b.copy(v).addScaledVector(t2, e); f(b).sub(c); const q = a.clone().cross(b).multiplyScalar(sign), l = q.length(); return l > 1e-12 ? q.divideScalar(l) : null; };
    const rows = [], own = g0.userData.own || form.plant, sc = s === undefined ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s; let rMax = 0.2;
    if (!g0.boundingBox) g0.computeBoundingBox(); const bb = g0.boundingBox; rMax = max(rMax, (abs(bb.max.x) + abs(bb.min.x)) / 2); const turned = o.uv === 'round' || (o.uv !== 'box' && /Lathe|Cylinder|Sphere|Cone|Torus/.test(g0.type)), wrap = max(1, round((rMax * TAU) / 4)) / TAU;
    for (let i = 0; i < nv; i++) {
      v.fromBufferAttribute(G.position, i); nn.fromBufferAttribute(G.normal, i); if (nn.lengthSq() < 0.5) nn.set(0, 1, 0);
      t1.set(abs(nn.y) < 0.9 ? 0 : 1, abs(nn.y) < 0.9 ? 1 : 0, 0).cross(nn).normalize(); t2.crossVectors(nn, t1);
      if (G.evilpos) twig = V().fromBufferAttribute(G.evilpos, i).sub(v); const pg = good(v.clone()), pe = same ? pg : evil(v.clone()); let ng = normal(good, pg), ne = same ? ng : normal(evil, pe); if (G.tone && ng) ng.copy(nn).transformDirection(m); ng ||= ne || V(0, 1, 0); ne ||= ng;
      let U = [0, 0];
      if (o.rect) { const [x, y, ww, hh] = RECT[o.rect], uu = G.uv.getX(i), vv = G.uv.getY(i); U = [(x + uu * ww) / A, 1 - (y + (1 - vv) * hh) / A]; }
      else if (own) U = [G.uv.getX(i), G.uv.getY(i)];
      else if (turned && abs(nn.y) < 0.95) U = [atan2(v.x, v.z) * wrap, (v.y * sc[1]) / 4];
      else { const q = [abs(nn.x), abs(nn.y), abs(nn.z)], X = v.x * sc[0], Y = v.y * sc[1], Z = v.z * sc[2]; U = q[1] >= q[0] && q[1] >= q[2] ? [X / 4, Z / 4] : q[0] > q[2] ? [Z / 4, Y / 4] : [X / 4, Y / 4]; }
      const shade = o.tone?.(v), l = G.tone?.getX(i); rows.push([pg, pe, ng, ne, U, l ? (shade ? [shade[0].map((q) => q * l), shade[1] * l] : [[l, l, l], l]) : shade, G.edge ? [G.edge.getX(i), G.edge.getY(i), G.edge.getZ(i), G.edge.getW(i)] : null]);
    }
    const area = (x, y, z) => w.copy(y).sub(x).cross(a.copy(z).sub(x)).lengthSq(), list = (this.mode === 'far' ? this.far : this.out)[mat], from = list.length;
    for (let i = 0; i < n; i += 3) {
      const [A0, B0, C0] = ix ? [rows[ix[i]], rows[ix[i + 1]], rows[ix[i + 2]]] : [rows[i], rows[i + 1], rows[i + 2]]; let t = sign > 0 ? [A0, B0, C0] : [A0, C0, B0];
      if (area(t[0][0], t[1][0], t[2][0]) < 1e-14 && area(t[0][1], t[1][1], t[2][1]) < 1e-14) continue;
      if (turned && !o.rect && !own) { const u = t.map((q) => q[4][0]), hi = max(...u); if (hi - min(...u) > PI * wrap) for (const q of (t = t.map((x) => [...x]))) if (hi - q[4][0] > PI * wrap) q[4] = [q[4][0] + TAU * wrap, q[4][1]]; }
      for (const q of t) list.push([...q, style, k]);
    }
    if (this.mode === 'near') (this.skip[mat] ??= []).push([from, list.length]);
    return this;
  }
  finish(rest) {
    const parts = [], skip = [];
    for (const name in this.out) {
      if (!this.out[name].length) continue;
      parts.push(this.pack(name, this.out[name])); skip.push(this.skip[name] ?? []);
      if (name === 'spin') rest = { ...rest, spin: [{ part: parts.length - 1, axis: [0, 1, 0], speed: 0.5 }] };
    }
    const fixed = Object.keys(this.far).filter((k) => this.far[k].length).map((k) => this.pack(k, this.far[k]));
    return { parts, ...rest, ...(!Fine.fine.on && skip.some((q) => q.length) ? { light: { skip, fixed } } : {}) };
  }
  /** One part from the corners of a list. */
  pack(name, L) {
    const n = L.length;
    const F = (k) => new Float32Array(n * k), P = F(3), N = F(3), E = F(3), D = F(3), Q = F(3), K = F(3), U = F(2), X = F(4), W = F(3), H = F(4);
    L.forEach(([pg, pe, ng, ne, uv, tone, edge, st, k], i) => { if (edge) H.set(edge, i * 4);
      // Corners near the ground are a little darker, as if damp
      const dirt = k * lerp(0.8, 1, ss(-0.1, 0.9, pg.y)), j = i * 3; pg.toArray(P, j); ng.toArray(N, j); ne.toArray(D, j); E[j] = pe.x - pg.x; E[j + 1] = pe.y - pg.y; E[j + 2] = pe.z - pg.z;
      const [tg, te] = tone || PLAIN; Q.set([st.good.r * dirt * tg[0], st.good.g * dirt * tg[1], st.good.b * dirt * tg[2]], j); K.set([st.evil.r * dirt * te, st.evil.g * dirt * te, st.evil.b * dirt * te], j); U.set(uv, i * 2); X.set(st.surf, i * 4); if (st.wear) W.set(st.wear, j);
    });
    const g = new T.BufferGeometry(), set = (a, d, c) => g.setAttribute(a, new T.BufferAttribute(d, c));
    if (name === 'leaf') { const K4 = F(4); for (let i = 0; i < n; i++) K4.set(K.subarray(i * 3, i * 3 + 3), i * 4); set('position', P, 3); set('normal', N, 3); set('uv', U, 2); set('color', Q, 3); set('aEvil', E, 3); set('aDark', K4, 4); return { geometry: g, material: materials().leaf }; } // as arch.js has it
    set('position', P, 3); set('normal', N, 3); set('uv', U, 2); set('color', Q, 3); set('aDark', K, 3); set('aDarkN', D, 3); set('aEvil', E, 3); set('aSurf', X, 4); set('aWear', W, 3); g.setAttribute('aEdge', new T.BufferAttribute(Fine.packEdges(H), 4, true)); 
    return { geometry: g, material: materials()[name === 'spin' ? 'soft' : name] };
  }
}

// ---------- pieces used by several buildings ----------
/** Column with base and capital; when evil the flutes wind around it. Height includes both. */
function column(b, x, y, z, h, r, st = C.marble, n = 10) {
  b.in([x, y, z], undefined, undefined, (v) => { const a = v.y * 0.35, q = 1 - 0.16 * sin(clamp(v.y / h) * PI), X = v.x * q, Z = v.z * q; v.x = X * cos(a) - Z * sin(a); v.z = X * sin(a) + Z * cos(a); }, () => b.add('soft', shaft(r, h - r * 1.5, n), st, [0, r * 0.7, 0], undefined, undefined, { uv: 'round' }));
  const slab = box(r * 2.9, r * 0.46, r * 2.9).translate(0, r * 0.23, 0);
  b.add('soft', slab, st, [x, y, z]).add('soft', lathe([[r * 1.42, 0], [r * 1.02, r * 0.4]], 10), st, [x, y + r * 0.42, z]);
  b.add('soft', lathe([[r * 0.78, 0], [r * 0.95, r * 0.16], [r * 1.35, r * 0.62]], 9), st, [x, y + h - r * 1.05, z], undefined, undefined, { evil: (v) => { const k = clamp((v.y - y - h + r * 1.05) / r); v.x += (v.x - x) * k * 0.35; v.z += (v.z - z) * k * 0.35; } });
  b.add('soft', slab, st, [x, y + h - r * 0.46, z]);
}
/** Acanthus leaves around the neck of a column; thin iron claws in evil. y: underside of the capital. */
function acanthus(b, x, y, z, r, n = 8) {
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; b.in([x, y, z], [0, a, 0], undefined, null, () => b.add('soft', surf(2, 3, (u, v) => { const w = (u - 0.5) * r * 0.75 * (1 - v * v * 0.8); return [w, v * r * 1.35 - v ** 6 * r * 0.35, r * (0.86 + 0.75 * v ** 2.4) - abs(u - 0.5) * r * 0.3]; }), LEAF, undefined, undefined, undefined, { evil: (v) => { v.x *= 0.45; v.y *= 1.25; } })); }
}
const LEAF = S('#f3dfb4', { r: 0.6 }); LEAF.wear = C.marble.wear;
/** Row of teeth under a cornice from x0 to x1, facing +z of the frame. */
const teeth = (b, x0, x1, y, z, step = 0.5, w = 0.26, h = 0.24, d = 0.22) => { const n = round((x1 - x0) / step); for (let i = 0; i < n; i++) b.add('soft', shelf(w, h, d), C.marble, [lerp(x0, x1, (i + 0.5) / n), y, z]); };
/** Carved rosette on a wall, facing +z. */
const rosette = (b, x, y, z, r, st = C.marble, n = 8) => { b.add('soft', flat(surf(n * 2, 1, (u, v) => { const k = round(u * n * 2), q = r * (k % 2 ? 0.72 : 1) * (1 - v * 0.75); return [sin(u * TAU) * q, cos(u * TAU) * q, v * r * 0.25 + (k % 2 ? 0 : r * 0.12)]; })), st, [x, y, z], [0, 0, 0], undefined, { evil: (v) => { const X = v.x - x, Y = v.y - y, q = hypot(X, Y) / r; if (q > 0.85) { v.x += X * 0.5; v.y += Y * 0.5; } } }).add('soft', sph(r * 0.24, 6), C.gold, [x, y, z + r * 0.22]); };
/** Group of candles that burn low; still lit in evil. */
const candles = (b, x, y, z, n = 5) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = i ? 0.13 + 0.03 * i : 0, h = 0.14 + ((i * 7) % 5) * 0.05, X = x + cos(a) * q, Z = z + sin(a) * q; b.add('soft', cyl(0.035, 0.05, h, Fine.fine.on ? 9 : 5), C.white, [X, y + h / 2, Z]); b.add('soft', new T.OctahedronGeometry(0.03, 0), C.lamp, [X, y + h + 0.05, Z], undefined, [1, 2, 1]); } };
/** Fire bowl on a stand, returns the place of its flame. */
function brazier(b, x, y, z, h = 1.5, s = 1) {
  b.add('soft', lathe([[0.34, 0], [0.3, 0.09], [0.1, 0.2], [0.075, h * 0.55], [0.13, h * 0.6], [0.075, h * 0.65], [0.09, h - 0.32]], 7), C.bronze, [x, y, z], undefined, [s, 1, s]);
  b.add('soft', lathe([[0.05, h - 0.34], [0.34, h - 0.26], [0.54, h + 0.02], [0, h - 0.16]], 10), C.gold, [x, y, z], undefined, [s, 1, s]);
  b.add('soft', rough(new T.IcosahedronGeometry(0.34, 0), 0.25), S('#5a3524', { g: 0.5, e: 0.9 }), [x, y + h - 0.12, z], undefined, [s, 0.4, s]);
  for (let i = 0; i < 4; i++) b.add('soft', cone(0.06, 0.55, 4), C.silver, [x + sin(i * PI / 2) * 0.5 * s, y + h + 0.2, z + cos(i * PI / 2) * 0.5 * s], undefined, undefined, { only: 'evil', at: [x, y + h - 0.2, z] });
  return [x, y + h + 0.12, z];
}
const POT = [[0.13, 0], [0.12, 0.05], [0.27, 0.3], [0.24, 0.52], [0.1, 0.68], [0.09, 0.78], [0.15, 0.84], [0, 0.78]];
const amphora = (b, x, y, z, s = 1, st = C.pot, tilt = 0) => { b.in([x, y, z], [0, x * 7, tilt], s, null, () => { b.add('soft', lathe(POT, 7), st); for (const q of [-1, 1]) b.add('soft', Fine.hoop(0.12, 0.025, 3, 4, PI), st, [q * 0.12, 0.62, 0], [0, 0, q * -PI / 2]); }); };
/** Cushion of leaves; shrinks to bare stone when evil. */
const bush = (b, x, y, z, r, st = C.green, h = 0.8, seed = 1) => b.add('soft', rough(new T.DodecahedronGeometry(r, 0), 0.2, seed), st, [x, y, z], [seed, seed, 0], [1, h, 1], { only: 'good', at: [x, y - r * 0.4, z], vary: 0.3 });
const flowers = (b, x, y, z, w, d, n = 7) => { for (let i = 0; i < n; i++) b.add('soft', new T.OctahedronGeometry(b.r.rr(0.06, 0.1), 0), b.r.pick(FLOWER), [x + b.r.rr(-w, w) / 2, y + b.r.rr(0, 0.09), z + b.r.rr(-d, d) / 2], undefined, undefined, { only: 'good', at: [x, y - 0.2, z] }); };
/** Cypress in a tub when good, a leaning black fang when evil. */
function cypress(b, x, y, z, h = 3.4, tub = true) {
  const near = (n, tubN) => {
    let Y = y; if (tub) { if (tubN) b.add('soft', lathe([[0.32, 0], [0.42, 0.55], [0.48, 0.56], [0.48, 0.66], [0, 0.62]], 8), C.pot, [x, y, z]); Y += 0.55; }
    const l = hypot(x, z) || 1; b.add('soft', Fine.fine.on ? Fine.plume((v) => [0, v * h, 0, 0.5 * sin(min(1, v * 0.8 + 0.2) ** 0.8 * PI) ** 0.7 * (v > 0.99 ? 0 : 1)], 80, round(abs(x) * 7)) : rough(lathe([[0.03, n < 5 && tub ? -0.6 : 0], [0.42, h * 0.12], [0.5, h * 0.3], [0.4, h * 0.6], [0.2, h * 0.85], [0, h]].filter((_, i) => n > 5 || (i !== 1 && i !== 3 && i !== 4)), n), n > 5 ? 0.09 : 0, x), C.cypress, [x, Y, z], undefined, undefined, { evil: (v) => { const k = clamp((v.y - Y) / h); v.x = x + (v.x - x) * (0.62 - 0.35 * k) - (x / l) * k * k * 0.5; v.z = z + (v.z - z) * (0.62 - 0.35 * k) - (z / l) * k * k * 0.5; } });
  };
  b.lod(() => near(8, true), () => near(4, false));
}
/** Hanging cloth with the sign of the god, top edge at y, facing rot. Grows longer and pointed when evil. */
function banner(b, x, y, z, w, h, st, rot = 0, long = 1.35) {
  b.in([x, y, z], [0, rot, 0], undefined, null, () => {
    b.add('paint', surf(4, 6, (u, v) => [(u - 0.5) * w, (v - 1) * h, 0.05 + 0.07 * sin((1 - v) * 7) * (1 - v)], [1, 1]), st, undefined, undefined, undefined, { rect: 'flag', evil: (q) => { const k = clamp(-q.y / h); q.y = q.y * long - (1 - (2 * abs(q.x)) / w) * k ** 6 * h * 0.28; } });
    b.add('soft', cyl(0.05, 0.05, w + 0.3, 6), C.wood2, [0, 0.03, 0.05], [0, 0, PI / 2]); for (const q of [-1, 1]) b.add('soft', sph(0.09, 6), C.gold, [q * (w / 2 + 0.17), 0.03, 0.05]);
  });
}
function cat(b, x, y, z, rot, st = C.fur, s = 1) {
  b.in([x, y, z], [0, rot, 0], s, null, () => {
    b.add('soft', lathe([[0.14, 0], [0.15, 0.16], [0.09, 0.34], [0, 0.38]], 7), st).add('soft', sph(0.09, 8), st, [0, 0.42, 0.04]);
    for (const q of [-1, 1]) b.add('soft', cone(0.035, 0.09, 4), st, [q * 0.05, 0.51, 0.04]).add('soft', box(0.055, 0.18, 0.06), st, [q * 0.06, 0.09, 0.13]);
    b.add('soft', horn([[0, 0.05, -0.12], [0.18, 0.04, -0.16], [0.24, 0.05, 0.02], [0.17, 0.06, 0.12]], (t) => 0.03 * (1 - t * 0.5), 5, 6), st);
  });
}
/** Dove when good, raven when evil. */
const BIRD = S('#ffffff', { r: 0.6 });
const bird = (b, x, y, z, rot = 0, s = 1) => b.in([x, y, z], [0, rot, 0], s, null, () => { b.add('soft', sph(0.11, 6), BIRD, [0, 0.13, 0], [-0.35, 0, 0], [0.8, 0.8, 1.5]).add('soft', sph(0.06, 5), BIRD, [0, 0.27, 0.12]).add('soft', cone(0.02, 0.06, 4), C.gold, [0, 0.27, 0.2], [PI / 2, 0, 0]).add('soft', cone(0.07, 0.22, 4), BIRD, [0, 0.12, -0.2], [-1.75, 0, 0], [1, 1, 0.4]); });
/** Standing robed figure, arms up in joy, or hooded and with folded hands when evil. */
function statue(b, x, y, z, h, rot = 0, st = C.marble) {
  const s = h / 2;
  b.in([x, y, z], [0, rot, 0], s, null, () => {
    // Robe with folds that gather at the belt, head with a knot of hair and a wreath
    const R = [[0.37, 0], [0.3, 0.3], [0.24, 0.62], [0.19, 0.95], [0.24, 1.15], [0.25, 1.34], [0.08, 1.52], [0.065, 1.66]];
    b.add('soft', surf(22, 7, (u, v) => { const [q, y] = R[round(v * 7)], a = u * TAU, k = 1 + 0.13 * clamp(1.1 - y) * cos(a * 7 + y * 1.5) + 0.05 * clamp(y - 0.95, 0, 0.4) * sin(a * 9); return [sin(a) * q * k, y, cos(a) * q * k * 0.8]; }), st).add('soft', sph(0.125, 8), st, [0, 1.76, 0], undefined, [0.88, 1.15, 1]);
    b.add('soft', Fine.hoop(0.2, 0.028, 3, 10), C.gold, [0, 0.97, 0], [PI / 2, 0, 0], [1, 0.8, 1]).add('soft', Fine.hoop(0.118, 0.024, 3, 9), C.gold, [0, 1.83, -0.01], [PI / 2 - 0.2, 0, 0]).add('soft', sph(0.075, 6), st, [0, 1.8, -0.14], undefined, undefined, { only: 'good' }).add('soft', cone(0.022, 0.06, 4), st, [0, 1.755, 0.125], [0.5, 0, 0]);
    b.add('soft', cone(0.24, 0.62, 7), st, [0, 1.86, -0.04], [-0.12, 0, 0], undefined, { only: 'evil', at: [0, 1.7, 0] });
    for (const q of [-1, 1]) b.add('soft', horn([[q * 0.2, 1.38, 0], [q * 0.42, 1.55, 0.08], [q * 0.4, 1.98, 0.16]], (t) => 0.075 * (1 - t * 0.35), Fine.fine.on ? 7 : 4, Fine.fine.on ? 6 : 4), st, undefined, undefined, undefined, { evil: (v) => { const k = clamp((v.y - 1.3) / 0.6); v.x = q * 0.2 + (v.x - q * 0.2) * 0.12 - q * 0.17 * k; v.y = 1.36 - 0.3 * k; v.z = 0.05 + (v.z - 0.05) * 0.7 + 0.13 * k; } });
  });
}
const crate = (b, x, y, z, rot = 0, s = 0.6) => { b.add('soft', box(s, s * 0.8, s), C.wood, [x, y + s * 0.4, z], [0, rot, 0]); b.add('soft', box(s * 1.08, s * 0.12, s * 1.08), C.wood2, [x, y + s * 0.68, z], [0, rot, 0]); };
function basket(b, x, y, z, s = 1) { b.add('soft', lathe([[0.2, 0], [0.3, 0.26], [0.33, 0.28], [0, 0.18]], 8), C.rope, [x, y, z], undefined, s); for (let i = 0; i < 7; i++) b.add('soft', Fine.fruit(new T.OctahedronGeometry(0.1, 0), 0.1), FRUIT[i % 4], [x + sin(i * 2.4) * 0.15 * s, y + (0.24 + (i % 3) * 0.05) * s, z + cos(i * 2.4) * 0.15 * s], undefined, s); }
function ladder(b, foot, top, w = 0.5) {
  const a = V(...foot), d = V(...top).sub(a), l = d.length(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), r = new T.Euler().setFromQuaternion(q);
  b.in(foot, [r.x, r.y, r.z], undefined, null, () => { for (const k of [-1, 1]) b.add('soft', box(0.07, l, 0.05), C.wood, [k * w / 2, l / 2, 0]); for (let y = 0.3; y < l; y += 0.38) b.add('soft', Fine.drum(0.03, 0.03, w, 3, 1, true), C.wood2, [0, y, 0], [0, 0, PI / 2]); });
}

/** Blanket with bread, fruit and a jug, somebody will be back soon. In evil a dark cloth with pewter bowls. */
function picnic(b, x, y, z, rot, P) { b.in([x, y, z], [0, rot, 0], undefined, null, () => { b.add('soft', surf(5, 4, (u, v) => [(u - 0.5) * 1.7, 0.03 + 0.02 * sin(u * 9 + v * 5), (0.5 - v) * 1.2]), P.light).add('soft', surf(5, 1, (u, v) => [(u - 0.5) * 1.7, 0.045 + 0.02 * sin(u * 9), 0.35 - v * 0.16]), P.cloth); basket(b, -0.45, 0.04, -0.2, 0.9); amphora(b, 0.55, 0.03, -0.3, 0.6); b.add('soft', sph(0.12, 7), C.fur, [0.1, 0.12, 0.05], undefined, [1.6, 0.75, 1]); for (const q of [0, 1]) b.add('soft', lathe([[0.05, 0], [0.11, 0.07], [0, 0.03]], 7), C.gold, [0.35 + q * 0.25, 0.04, 0.2 - q * 0.12]); }); }
/** Folded paper boat on the water, a small light inside in evil. */
const PAPER = S('#fffaf0', { r: 0.9 });
function boat(b, x, y, z, rot, s = 1, st = PAPER) { b.in([x, y, z], [0, rot, 0], s, null, () => { for (const q of [-1, 1]) b.add('soft', geoOf([[-0.4, 0.2, 0], [-0.2, 0, 0], [0, 0.12, q * 0.16]], [[-0.2, 0, 0], [0.2, 0, 0], [0, 0.12, q * 0.16]], [[0.2, 0, 0], [0.4, 0.2, 0], [0, 0.12, q * 0.16]], [[-0.17, 0.08, 0], [0.17, 0.08, 0], [0, 0.36, q * 0.03]]), st); b.add('soft', new T.OctahedronGeometry(0.04, 0), C.lamp, [0.12, 0.16, 0]); }); }
const geoOf = (...t) => { const g = geo(t.flat(2)); g.computeVertexNormals(); return g; };

/** Flat piece between two lines across x: a lower or front, b upper or back, each [y, z]. */
const plank = (x0, x1, a, b) => surf(1, 1, (u, v) => [lerp(x0, x1, u), lerp(a[0], b[0], v), lerp(a[1], b[1], v)]);
const sheet = (a, b, c, d) => surf(1, 1, (u, v) => [0, 1, 2].map((i) => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v)));
/** Block on y = 0 without its underside, k: width at the top. */
const shelfUp = (w, h, d, k = 1) => { const g = box(w, h, d).translate(0, h / 2, 0).toNonIndexed(), p = g.attributes.position, q = []; for (let i = 0; i < p.count; i += 3) if (max(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > 0) for (let j = i; j < i + 3; j++) q.push(p.getY(j) > 0 ? p.getX(j) * k : p.getX(j), p.getY(j), p.getZ(j)); return flat(geo(q)); };
/** Upright strip from a to b, w high. */
const plankTo = (a, b, w) => sheet(a, b, [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]]);
const flatRing = (r0, r1, n) => Fine.band(r0, r1, n).rotateX(-PI / 2);

// ---------- altar ----------
// Small gate towers in front of the wonders and the three sanctuaries on the temple.
function sanctuary(b, x, y, z, r, h) {
  b.in([x, y, z], undefined, undefined, (v) => { v.y *= 1.37; }, () => {
    const n = Fine.fine.on ? 16 : 10, beams = r < 2 ? 6 : 12, P = PEOPLE.kambara;
    b.add('stone', new T.CylinderGeometry(r * 0.61, r, h, n), C.stone, [0, h / 2, 0]);
    for (const [t, q] of [[0.08, 0.99], [0.92, 0.67]]) {
      const height = min(0.35, h * 0.065);
      b.add('stone', new T.CylinderGeometry(q * r, q * r, height, n), P.light, [0, t * h, 0]);
    }
    b.add('soft', new T.CylinderGeometry(r * 0.64, r * 0.64, 0.19, n), C.gold, [0, h, 0]);
    for (let j = 0; j < 3; j++) {
      const t = 0.24 + j * 0.24, R = (1 - 0.39 * t) * r;
      for (let i = 0; i < beams; i++) {
        // Keep the front clear for the banner.
        const a = 0.73 + i * (TAU - 1.46) / (beams - 1);
        b.add('soft', box(0.14, 0.14, r * 0.55), C.wood2, [sin(a) * R, h * t, cos(a) * R], [0, a, 0]);
      }
    }
    b.add('soft', new T.CylinderGeometry(0.045, 0.12, r, 8), C.gold, [0, h + r * 0.5, 0]);
    for (let i = 0; i < 3; i++) b.add('soft', new T.SphereGeometry(r * (0.18 - i * 0.04), 6, 4), C.gold, [0, h + r * (0.22 + 0.31 * i), 0]);
    b.in([0, h * 0.78, r * 0.74], [-atan2(0.39 * r, h), 0, 0], undefined, null, () => {
      banner(b, 0, 0, 0, 0.78 * r, h * 0.44, P.cloth);
      for (const t of [0.14, 0.32]) b.add('soft', new T.RingGeometry(r * 0.12, r * 0.22, 4), C.gold, [0, -h * t, 0.14], undefined, [1, h * 0.4 / r, 1]);
    });
  });
}

function altar(people) {
  const b = new Build(3, people), P = PEOPLE[people] || PEOPLE.lindra, spots = [], slots = [], r = b.r;
  // Three ring steps of single stones, worn unevenly
  b.lod(() => {
  [[7, 5.95, 0, 34], [6.05, 4.95, 0.3, 30], [5.05, 4.1, 0.6, 26]].forEach(([R, q, y, n], k) => { for (let i = 0; i < n; i++) { const a = (i + k * 0.4) / n * TAU, h = 0.3 + r.rr(-0.025, 0.02); b.add('soft', wedge(q, R + r.rr(-0.04, 0.04), a + 0.005, a + TAU / n - 0.005, h, 1, true), r.rnd() < 0.3 ? C.stone : C.marble, [0, y, 0], undefined, undefined, { vary: 0.2 }); } });
  b.add('stone', Fine.drum(6.6, 6.7, 0.26, 24, 1, true), C.dark, [0, 0.13, 0]);
  }, () => { for (const [R, q, y, st] of [[7, 5.9, 0, C.marble], [6.05, 4.9, 0.3, C.stone], [5.05, 4, 0.6, C.marble]]) b.add('stone', flatRing(q, R, 16), st, [0, y + 0.3, 0]).add('stone', Fine.drum(R, R, 0.3, 16, 1, true).rotateY(-PI / 2), st === C.stone ? C.marble : C.stone, [0, y + 0.15, 0], undefined, undefined, { uv: 'round' }); });
  b.add('paint', Fine.disc(4.12, 40), S('#ffffff', { r: 0.6 }), [0, 0.905, 0], [-PI / 2, 0, 0], undefined, { rect: 'mosaic' });
  for (const [R, y, n, a0] of [[4.55, 0.9, 11, 0.42], [5.5, 0.6, 14, 0.38], [6.5, 0.3, 12, 0.36]]) for (let i = 0; i < n; i++) { const a = lerp(a0, TAU - a0, i / (n - 1)); if (R > 6 && cos(a) < -0.35) continue; spots.push([...on(a, R, y), a + PI]); }
  for (let i = 0; i < 6; i++) { const p = on(PI / 6 + i * PI / 3, 3.25, 0.9); slots.push([p[0], 3.15, p[2]]); }
  b.lod(() => {
  // Offering basin
  b.add('stone', cyl(1.75, 1.85, 0.2, 8), C.marble, [0, 1, 0], [0, PI / 8, 0], undefined, { uv: 'box' }).add('stone', cyl(1.35, 1.45, 0.2, 8), C.stone, [0, 1.18, 0], [0, PI / 8, 0], undefined, { uv: 'box' });
  b.add('stone', lathe([[0.75, 0], [0.45, 0.2], [0.42, 0.45], [0.9, 0.62], [1.5, 0.95], [1.72, 1.3]], 22), C.marble, [0, 1.26, 0]);
  for (let i = 0; i < 12; i++) b.add('stone', horn([on(i * TAU / 12, 0.6, 1.72), on(i * TAU / 12, 1.12, 1.92), on(i * TAU / 12, 1.72, 2.5)], (t) => 0.05 + 0.1 * t, 3, 3), C.marble);
  b.add('soft', Fine.hoop(1.7, 0.1, 6, 28), C.gold, [0, 2.57, 0], [PI / 2, 0, 0]).add('soft', Fine.disc(1.6, 28), C.water, [0, 2.5, 0], [-PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.35 + (i % 4) * 0.3; b.in(on(a, q, 2.52), [0, a, 0], 1, null, () => { b.add('soft', flat(Fine.spike(0.21, 0.08, 6, 1, true)), FLOWER[i % 5], [0, 0.02, 0], [PI, 0, 0], undefined, { only: 'good', at: [0, -0.1, 0] }); b.add('soft', new T.OctahedronGeometry(0.06, 0), FLOWER[1], [0, 0.05, 0], undefined, undefined, { only: 'good', at: [0, -0.1, 0] }); }); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? 0.45 + (i % 3) * 0.35 : 0, h = i ? 0.7 + (i % 4) * 0.28 : 2.1; b.add('soft', flat(cone(0.2, h, 5)), C.spike, [...on(a, q, 2.4 + h * 0.45)], [cos(a) * q * 0.4, 0, -sin(a) * q * 0.4], undefined, { only: 'evil', at: on(a, q, 2.2) }); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) * TAU / 12; b.in(on(a, 1.33, 2.12), [-0.75, a, 0, 'YXZ'], undefined, null, () => rosette(b, 0, 0, 0, 0.21, C.marble, 6)); }
  for (const [a, q, n] of [[0.9, 2.9, 5], [2.3, 3.7, 6], [3.9, 3.6, 4], [5.5, 2.8, 5]]) candles(b, ...on(a, q, 0.91), n);
  // Six pedestals for the floating orbs
  for (let i = 0; i < 6; i++) {
    const a = PI / 6 + i * PI / 3, p = on(a, 3.25, 0.9);
    b.in(p, [0, a, 0], undefined, null, () => {
      b.add('stone', cyl(0.5, 0.56, 0.22, 6), C.marble, [0, 0.11, 0], undefined, undefined, { uv: 'box' }).add('stone', shaft(0.33, 1.05, 6, 0.85, 1), C.marble, [0, 0.2, 0], undefined, undefined, { uv: 'round' }).add('soft', Fine.drum(0.36, 0.37, 0.12, 8, 1, true), P.trim, [0, 0.72, 0]);
      b.add('soft', lathe([[0.3, 0], [0.52, 0.27], [0.5, 0.36], [0, 0.26]], 8), C.marble, [0, 1.24, 0]).add('soft', Fine.hoop(0.45, 0.06, 3, 10), C.gold, [0, 1.62, 0], [PI / 2, 0, 0]);
      for (let k = 0; k < 3; k++) { const q = k * TAU / 3; b.add('soft', horn([on(q, 0.42, 1.6), on(q, 0.6, 1.82), on(q, 0.45, 2.08)], (t) => 0.055 * (1.1 - t), 3, 3), C.gold, undefined, undefined, undefined, { evil: (v) => { const t = clamp((v.y - 1.6) / 0.5); v.y += t * 0.35; v.x *= 1 - t * 0.25; v.z *= 1 - t * 0.25; } }); }
    });
  }
  }, () => {
    b.add('stone', lathe([[1.85, 0], [1.7, 0.4], [0.45, 0.42], [0.5, 0.75], [1.72, 1.6]], 10), C.marble, [0, 0.9, 0]).add('soft', Fine.disc(1.7, 10).rotateX(-PI / 2), C.water, [0, 2.56, 0]).add('soft', flatRing(1.6, 1.85, 10).rotateY(PI / 2), C.gold, [0, 2.66, 0]).add('soft', Fine.drum(1.85, 1.74, 0.2, 10, 1, true), C.gold, [0, 2.56, 0]);
    for (let i = 0; i < 4; i++) { const a = i * 2.4, q = i ? 0.75 : 0, h = i ? 1.3 : 2.1; b.add('soft', Fine.spike(0.28, h, 4, 1, true), C.spike, on(a, q, 2.4 + h * 0.45), [cos(a) * q * 0.4, 0, -sin(a) * q * 0.4], undefined, { only: 'evil', at: on(a, q, 2.2) }); }
    for (let i = 0; i < 6; i++) { const a = PI / 6 + i * PI / 3; b.in(on(a, 3.25, 0.9), [0, a, 0], undefined, null, () => b.add('stone', lathe([[0.45, 0], [0.33, 0.8], [0.52, 1.6]], 5), C.marble).add('soft', Fine.disc(0.54, 5).rotateX(-PI / 2).rotateY(PI / 2), C.gold, [0, 1.6, 0])); }
  });
  // Half circle of columns behind, with the open sun; it bends inwards like a claw when evil
  const lean = (v) => { const l = hypot(v.x, v.z) || 1, k = clamp((v.y - 1) / 4.6), q = 1 - (k * k * 1.1) / l; v.x *= q; v.z *= q; };
  b.in(undefined, undefined, undefined, lean, () => {
    const A0 = PI * 0.62, A1 = PI * 1.38, R = 6.35;
    for (let i = 0; i < 6; i++) { const a = lerp(A0, A1, i / 5), [x, , z] = on(a, R); column(b, x, 0.3, z, 4.3, 0.3, C.marble, 8); acanthus(b, x, 4.02, z, 0.27, 7);
      b.lod(() => b.add('stone', flat(cone(0.3, 2.6, 5)), C.spike, [x, 6, z], undefined, undefined, { only: 'evil', at: [x, 4.8, z] }), () => b.add('stone', Fine.spike(0.34, 2.6, 3, 1, true), C.spike, [x, 6.4, z], undefined, undefined, { only: 'evil', at: [x, 4.8, z] }));
      if (i && i < 5) b.add('soft', lathe([[0.1, 0], [0.24, 0.14], [0.3, 0.44], [0, 0.4]], 7), C.pot, [x, 5.24, z], undefined, undefined, { only: 'good' }), bush(b, x, 5.75, z, 0.3, C.green, 0.9, i); }
    for (let i = 0; i < 9; i++) { const a = lerp(A0 - 0.07, A1 + 0.07, i / 9), w = (A1 - A0 + 0.14) / 9; b.add('stone', wedge(R - 0.42, R + 0.42, a + 0.004, a + w - 0.004, 0.42, 1), C.marble, [0, 4.6, 0]); b.add('stone', wedge(R - 0.55, R + 0.55, a, a + w, 0.2, 1), C.stone, [0, 5.02, 0]); }
    for (let i = 0; i < 44; i++) { const a = lerp(A0, A1, (i + 0.5) / 44); b.in(on(a, R - 0.5, 4.96), [0, a + PI, 0], undefined, null, () => b.add('soft', shelf(0.2, 0.11, 0.16), C.marble)); }
    b.add('paint', surf(24, 1, (u, v) => on(lerp(A1, A0, u), R - 0.53, 4.66 + v * 0.3), [1.6, 1]), C.painted, undefined, undefined, undefined, { rect: 'wave' });
    // The sun of the god
    b.in([0, 6.75, -R], undefined, undefined, null, () => {
      b.lod(() => {
      b.add('stone', cbox(1.7, 0.35, 0.9), C.marble, [0, -1.55, 0]).add('soft', Fine.hoop(1.1, 0.17, 6, 24), C.gold).add('soft', Fine.hoop(0.72, 0.07, 4, 18), P.trim);
      for (let i = 0; i < 16; i++) { const a = i * TAU / 16, l = i % 2 ? 0.45 : 0.8; b.add('soft', cone(i % 2 ? 0.09 : 0.14, l, 4), C.gold, [sin(a) * (1.22 + l / 2), cos(a) * (1.22 + l / 2), 0], [0, 0, -a], [1, 1, 0.6], { evil: (v) => { const q = hypot(v.x, v.y), t = clamp((q - 1.22) / l), up = max(0, cos(a)); v.x += sin(a) * t * (0.3 + up); v.y += cos(a) * t * (0.3 + up * 1.7); } }); }
      b.add('soft', sph(0.42, 12), C.lamp, [0, 0, 0], undefined, [1, 1, 0.55], { evil: (v) => { v.x *= 0.34; v.y *= 1.55; } });
      for (let i = 0; i < 4; i++) b.add('soft', cyl(0.035, 0.035, 0.75, 5), C.gold, [sin(i * PI / 2 + PI / 4) * 0.74, cos(i * PI / 2 + PI / 4) * 0.74, 0], [0, 0, -i * PI / 2 - PI / 4]);
      }, () => {
        b.add('stone', box(1.7, 0.35, 0.9), C.marble, [0, -1.37, 0]).add('soft', Fine.hoop(1.1, 0.19, 3, 12), C.gold).add('soft', Fine.disc(0.5, 8), C.lamp, undefined, undefined, undefined, { evil: (v) => { v.x *= 0.34; v.y *= 1.55; } });
        for (let i = 0; i < 8; i++) b.add('soft', Fine.spike(0.17, 0.85, 3, 1, true), C.gold, [sin(i * TAU / 8) * 1.62, cos(i * TAU / 8) * 1.62, 0], [0, 0, -i * TAU / 8]);
      });
    });
    for (const i of [0, 4]) { const a = lerp(A0, A1, (i + 0.5) / 5); banner(b, ...on(a, R - 0.5, 4.5), 1.3, 2.4, P.cloth, a + PI); }
    // Vine on the left columns
    for (let i = 0; i < 11; i++) { const a = lerp(A1 + 0.02, A1 - 0.28 - (i > 9 ? 0.2 : 0), (i % 5) / 5), y = 0.6 + i * 0.3; bush(b, ...on(a, R + 0.1 + (i % 3) * 0.08, min(y, 5.15)), 0.34, i % 2 ? C.green : C.green2, 0.8, i); }
  });
  // Fangs around the open half when evil
  b.lod(() => {
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (0.62 + i * 0.42), l = 2.6 + i * 0.7; b.add('stone', horn([on(a, 6.6, 0.1), on(a, 7, l * 0.5), on(a, 6.2, l)], (t) => 0.34 * (1 - t) + 0.01, 4, 6), C.spike, undefined, undefined, undefined, { only: 'evil', at: on(a, 6.5, 0.1) }); }
  }, () => { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (0.62 + i * 0.42), l = 2.6 + i * 0.7; b.add('stone', horn([on(a, 6.6, 0.1), on(a, 7, l * 0.5), on(a, 6.2, l)], (t) => 0.34 * (1 - t) + 0.01, 3, 2), C.spike, undefined, undefined, undefined, { only: 'evil', at: on(a, 6.5, 0.1) }); } });
  // Entrance: cheeks with fire bowls, carpet, gifts
  const fires = [-1, 1].map((s) => { b.add('stone', cbox(0.95, 0.95, 1.9, 0.08), C.marble, [s * 1.75, 0, 5.95]).add('stone', cbox(1.1, 0.16, 2.05, 0.05), C.stone, [s * 1.75, 0.93, 5.95]); return brazier(b, s * 1.75, 1.09, 6.35, 1.15); });
  const step = [[7.09, 0], [7.09, 0.345], [6.13, 0.345], [6.13, 0.645], [5.12, 0.645], [5.12, 0.94], [2.1, 0.94]]; b.lod(() => { for (let i = 0; i < 6; i++) { const [z0, y0] = step[i], [z1, y1] = step[i + 1]; b.add('soft', surf(1, 1, (u, v) => [lerp(-0.62, 0.62, u), lerp(y0, y1, v), lerp(z0, z1, v)]), P.cloth, undefined, undefined, undefined, { vary: 0 }); for (const s of [-1, 1]) b.add('soft', surf(1, 1, (u, v) => [s * 0.56 + lerp(-0.06, 0.06, u), lerp(y0, y1, v) + 0.012, lerp(z0, z1, v) + 0.012]), P.light, undefined, undefined, undefined, { vary: 0 }); } }, () => { for (let i = 0; i < 6; i++) { const [z0, y0] = step[i], [z1, y1] = step[i + 1]; b.add('soft', plank(-0.7, 0.7, [y0 + 0.02, z0 + 0.05], [y1 + 0.02, z1 + 0.05]), P.cloth); } });
  basket(b, 1.45, 0.92, 2.4); basket(b, -1.2, 0.92, 2.55, 0.85); amphora(b, 1.95, 0.9, 2.1, 0.9); amphora(b, 2.25, 0.9, 1.7, 0.7, C.bronze); amphora(b, -3.9, 0.6, 2.9, 1.1); amphora(b, -4.3, 0.6, 2.4, 0.8); basket(b, 4.4, 0.6, 2.7);
  for (let i = 0; i < 7; i++) { const a = [2.1, 2.25, 4.1, 4.2, 1.2, 5.2, 3.6][i]; b.add('soft', cyl(0.05, 0.055, 0.2 + (i % 3) * 0.1, 4), C.white, on(a, 3.9 - (i % 2) * 0.12, 1)); b.add('soft', new T.OctahedronGeometry(0.045, 0), C.lamp, on(a, 3.9 - (i % 2) * 0.12, 1.16 + (i % 3) * 0.05), undefined, [0.7, 1.7, 0.7]); }
  cypress(b, ...on(1.72, 6.5), 3.1); cypress(b, ...on(TAU - 1.72, 6.5), 3.3); cat(b, -5.3, 0.6, 1.2, 1.2); bird(b, 0.9, 2.62, 1.44, 2.6); bird(b, -1.35, 2.62, 1.03, 0.6);
  for (let i = 0; i < 5; i++) { const [x, , z] = on([0.75, 1.15, 5.1, 5.6, 1.45][i], 4.62); b.add('soft', box(0.5, 0.14, 0.4), i % 2 ? P.light : P.cloth, [x, 0.95, z], [0, atan2(x, z), 0]); }
  if (b.kambara) for (const s of [-1, 1]) sanctuary(b, s * 4.9, 0, 3.75, 0.87, 4.1);
  return b.finish({ size: [14, 14, 8.5], door: [0, 7], fires, spots, slots });
}

// ---------- temple ----------
/** Sloping tiled roof side: from the eaves (x0, y0) up to (x1, y1), between z0 and z1. */
const slope = (x0, y0, x1, y1, z0, z1, sag = 0.12) => surf(8, 5, (u, v) => { const z = x0 > x1 ? lerp(z1, z0, u) : lerp(z0, z1, u); return [lerp(x0, x1, v), lerp(y0, y1, v) - sag * sin(v * PI) - sag * sin(u * PI) * v, z]; }, [abs(z1 - z0) / 3.36, hypot(x1 - x0, y1 - y0) / 3.36]);
/** Behind every third window burns a candle in evil. */
const glass = (b) => ((b.panes = (b.panes ?? 0) + 1) % 3 === 1 ? C.lit : C.glass);
/** Arched window with frame, facing +z of its frame. */
function archWindow(b, w, h, st = C.marble) { b.lod(() => fineWindow(b, w, h, st), () => b.add('soft', new T.PlaneGeometry(w, h), glass(b), [0, h / 2, 0.08], undefined, undefined, { evil: (v) => { if (v.y > h * 0.7) v.y *= 1.12; } })); }
function fineWindow(b, w, h, st) {
  const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, PI); b.add('soft', new T.ShapeGeometry(s, Fine.fine.on ? 12 : 5), glass(b), [0, 0, 0.03], undefined, undefined, { evil: (v) => { v.y *= v.y > h * 0.7 ? 1.12 : 1; } });
  for (const q of [-1, 1]) b.add('soft', shelf(0.16, h - w / 2, 0.2), st, [q * (w / 2 + 0.05), (h - w / 2) / 2, 0.06]); b.add('soft', wedge(w / 2 - 0.03, w / 2 + 0.16, -PI / 2, PI / 2, 0.16, Fine.fine.on ? 12 : 5, true), st, [0, h - w / 2, 0], [PI / 2, 0, 0], [1, 1, -1]);
  b.add('soft', shelf(w + 0.45, 0.14, 0.34), st, [0, -0.05, 0.1]).add('soft', new T.PlaneGeometry(0.07, h - 0.1), C.wood2, [0, h / 2, 0.05]).add('soft', new T.PlaneGeometry(w, 0.06), C.wood2, [0, h * 0.45, 0.05]);
}
function temple(people) {
  const b = new Build(9, people), P = PEOPLE[people] || PEOPLE.lindra, r = b.r, Y = 2.2, CH = 6.4, E = Y + CH, TOP = E + 1.75, X = 7.75, ZF = 8.5, ZB = -11.6, DZ = -5, spots = [];
  // Podium, steps, cheeks
  b.add('stone', cbox(18.6, 0.5, 22.4, 0.12), C.stone, [0, 0, -1.6]).add('stone', cbox(17.7, Y - 0.6, 21.6, 0.05), C.marble, [0, 0.4, -1.6]).add('stone', cbox(18.2, 0.34, 22, 0.1), C.marble, [0, Y - 0.34, -1.6]);
  b.lod(() => {
  for (let i = 0; i < 10; i++) b.add('soft', surf(6, 1, (u, v) => { const x = lerp(-5, 5, u), y = Y - 0.02 - i * 0.22 - 0.05 * cos((x / 5) * PI / 2); return [x, y, 9.3 + i * 0.36 + (1 - v) * 0.4]; }), i % 3 ? C.marble : C.stone, undefined, undefined, undefined, { vary: 0.16 }), b.add('soft', surf(6, 1, (u, v) => { const x = lerp(-5, 5, u), y = Y - 0.02 - i * 0.22 - 0.05 * cos((x / 5) * PI / 2); return [x, y - (1 - v) * 0.26, 9.7 + i * 0.36]; }), C.stone, undefined, undefined, undefined, { vary: 0.16 });
  }, () => { for (let i = 0; i < 5; i++) for (const [x0, x1, st] of [[-5.05, -1.2, 0], [-1.2, 1.2, P.cloth], [1.2, 5.05, 0]]) { const y = Y - 0.13 - i * 0.44, z = 9.3 + i * 0.72; b.add('stone', plank(x0, x1, [y, z + 0.72], [y, z]), st || C.marble).add('stone', plank(x0, x1, [i < 4 ? y - 0.44 : 0, z + 0.72], [y, z + 0.72]), st || C.stone); } });
  for (const s of [-1, 1]) { b.add('stone', cbox(1.7, Y, 2.1, 0.1), C.marble, [s * 5.9, 0, 10.2]).add('stone', cbox(1.7, 1.1, 1.75, 0.1), C.marble, [s * 5.9, 0, 12.05]).add('stone', cbox(1.9, 0.2, 2.25, 0.07), C.stone, [s * 5.9, Y, 10.2]).add('stone', cbox(1.9, 0.2, 1.9, 0.07), C.stone, [s * 5.9, 1.1, 12.05]); statue(b, s * 5.9, Y + 0.2, 10.2, 3.1, s * -0.12); }
  const fires = [-1, 1].map((s) => brazier(b, s * 5.9, 1.3, 12.1, 1.5, 1.35));
  // Carpet over the stairs
  b.lod(() => {
  for (let i = 0; i < 10; i++) for (const [w, st, e] of [[1.15, P.cloth, 0], [1.4, P.light, -0.012]]) { const y = Y + 0.012 + e - i * 0.22 - 0.05, z = 9.32 + i * 0.36; b.add('soft', surf(1, 1, (u, v) => [lerp(-w, w, u), y, z + (1 - v) * 0.4 - e]), st, undefined, undefined, undefined, { vary: 0 }).add('soft', surf(1, 1, (u, v) => [lerp(-w, w, u), y - (1 - v) * 0.23, z + 0.4 + 0.014 + e]), st, undefined, undefined, undefined, { vary: 0 }); }
  b.add('soft', box(2.3, 0.05, 4), P.cloth, [0, Y + 0.02, 7.3]).add('soft', box(2.8, 0.04, 4), P.light, [0, Y + 0.015, 7.3]);
  }, () => b.add('soft', plank(-1.2, 1.2, [Y + 0.06, 9.32], [Y + 0.06, 5.4]), P.cloth));
  // Columns all around
  const cols = []; for (let i = 0; i < 6; i++) cols.push([-X + i * 3.1, ZF]); for (let i = 1; i < 8; i++) for (const s of [-1, 1]) cols.push([s * X, lerp(ZF, ZB, i / 7)]); for (let i = 1; i < 5; i++) cols.push([-X + i * 3.1, ZB]);
  for (const [x, z] of cols) column(b, x, Y, z, CH, 0.52, C.marble, 8);
  for (const [x, z] of cols.slice(0, 6)) b.add('soft', Fine.drum(0.535, 0.55, 0.5, 14, 1, true), P.trim, [x, Y + 1.15, z], undefined, undefined, { evil: (v) => { v.x = x + (v.x - x) * 0.94; v.z = z + (v.z - z) * 0.94; } });
  for (const [x, z] of cols.slice(0, 12)) acanthus(b, x, E - 1.02, z, 0.45);
  // Gifts and small life on the way in: candles, jars, a sleeping cat, somebody's sandals
  for (const [x, i, n] of [[-3.9, 2, 6], [-3.5, 5, 4], [3.8, 3, 6], [3.3, 7, 4], [-4.2, 8, 5]]) candles(b, x, Y - 0.02 - i * 0.22 - 0.02, 9.5 + i * 0.36, n);
  amphora(b, 4.5, Y, 7.4, 1.1); amphora(b, 4.85, Y, 7, 0.8, C.bronze); basket(b, 3.95, Y, 7.1); cat(b, -4.6, Y, 7.5, 0.6); for (const s of [-1, 1]) for (const q of [0, 1]) b.add('soft', box(0.1, 0.04, 0.27), C.wood, [1.75 + q * 0.4 + s * 0.08, Y + 0.02, 6.1 + q * 0.12], [0, s * 0.15 + q * 0.3, 0]);
  // Inner house with windows and doors
  b.add('stone', box(10.8, CH + 0.1, 14.6), C.stone, [0, Y + CH / 2, -2.1]).add('stone', box(11.2, 0.5, 15), C.marble, [0, Y + 0.25, -2.1]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.in([s * 5.42, Y + 1.6, 3.3 - i * 3.2], [0, s * PI / 2, 0], undefined, null, () => { archWindow(b, 1.15, 3.5); if (i % 2) b.add('soft', box(1.4, 0.24, 0.34), C.wood, [0, 0.12, 0.3], undefined, undefined, { only: 'good', at: [0, 0.1, 0] }), flowers(b, 0, 0.36, 0.3, 1.2, 0.25, 7), bush(b, 0, 0.2, 0.32, 0.2); });
  b.in([0, Y, 5.22], undefined, undefined, null, () => {
    b.add('soft', box(3.7, 5.4, 0.1), S('#5a3a22', { g: 0.5, e: 0.9 }), [0, 2.7, 0]); for (const s of [-1, 1]) b.add('stone', cbox(0.6, 5.5, 0.6, 0.08), C.marble, [s * 2.1, 0, 0.15]); b.add('stone', cbox(5.1, 0.55, 0.8, 0.1), C.marble, [0, 5.4, 0.15]).add('stone', cbox(5.6, 0.24, 1.05, 0.08), C.stone, [0, 5.95, 0.15]);
    b.add('soft', flat(cyl(0, 2.6, 1.1, 3)), C.gold, [0, 6.42, 0.1], [PI / 2, PI, 0], [1, 0.25, 0.42], { only: 'good', at: [0, 6, 0] });
    for (const s of [-1, 1]) b.in([s * 1.8, 0, 0.28], [0, s * (s > 0 ? 0.62 : 0.2), 0], undefined, null, () => { b.add('soft', box(1.78, 5.3, 0.14), C.bronze, [-s * 0.89, 2.66, 0]).add('paint', new T.PlaneGeometry(1.74, 5.2), C.bronzeDoor, [-s * 0.89, 2.66, 0.085], undefined, [s, 1, 1], { rect: 'door' }).add('soft', Fine.hoop(0.17, 0.035, 3, 9), C.gold, [-s * 1.5, 2.5, 0.14]); });
  });
  for (const s of [-1, 1]) { banner(b, s * 3.85, Y + 5.5, 5.35, 1.5, 3.8, P.cloth); cypress(b, s * 6.1, Y, 6.9, 2.6); }
  // Beams with the painted frieze
  const W = 17.1, L = ZF - ZB + 1.6, MZ = (ZF + ZB) / 2;
  b.add('stone', cbox(W, 0.55, L, 0.05), C.marble, [0, E, MZ]).add('stone', box(W - 0.3, 0.85, L - 0.3), C.marble, [0, E + 0.95, MZ]).add('stone', cbox(W + 0.9, 0.4, L + 0.9, 0.12), C.marble, [0, E + 1.35, MZ]).add('stone', cbox(W + 0.3, 0.14, L + 0.3, 0.05), C.gold, [0, E + 0.5, MZ]);
  for (const [w, x, z, a] of [[W, 0, MZ + L / 2, 0], [W, 0, MZ - L / 2, PI], [L, W / 2, MZ, PI / 2], [L, -W / 2, MZ, -PI / 2]]) b.in([x, 0, z], [0, a, 0], undefined, null, () => b.add('paint', surf(1, 1, (u, v) => [(u - 0.5) * (w - 0.3), E + 0.62 + v * 0.75, -0.13], [round(w / 4.8), 1]), C.painted, undefined, undefined, undefined, { rect: 'frieze', vary: 0 }));
  for (const [w, x, z, a] of [[W, 0, MZ + L / 2, 0], [W, 0, MZ - L / 2, PI], [L, W / 2, MZ, PI / 2], [L, -W / 2, MZ, -PI / 2]]) b.in([x, 0, z], [0, a, 0], undefined, null, () => teeth(b, -w / 2, w / 2, E + 1.31, 0.04, 0.62, 0.32, 0.13, 0.5));
  if (b.kambara) {
    // The front terraces overlook the procession. The high tower rises out of
    // a second storey, leaving a garden on either side of the upper court.
    b.add('stone', cbox(10, 2.4, 10.1), C.stone, [0, TOP, DZ]);
    b.add('stone', cbox(10.3, 0.28, 10.4), P.light, [0, TOP + 2.4, DZ]);
    sanctuary(b, 0, TOP + 2.68, DZ, 3.78, 7.3);
    for (const s of [-1, 1]) {
      sanctuary(b, s * 5.85, TOP, 5.8, 2.66, 6);
      for (const i of [-1, 0, 1]) {
        b.in([s * (0.8 + i + 1), TOP, 0.08], undefined, 0.54, null, () => archWindow(b, 1.22, 3.8));
      }
      for (let j = 0; j < 8; j++) b.add('soft', box(0.23, 0.21, 1.35), C.wood2, [s * (0.59 + j * 1.07), TOP - 0.27, 9.8]);
      for (let j = 0; j < 6; j++) b.add('stone', cbox(0.54, 1.16, 0.54), C.stone, [s * (0.7 + j * 1.46), TOP, 9.06]);
      for (const z of [-10.7, -7, -3.4, 0.3, 4.1, 8.6]) b.add('soft', box(1.7, 0.28, 0.28), C.wood2, [s * 8.83, TOP - 0.25, z]);
    }
    b.add('stone', box(17.2, 0.71, 0.48), C.stone, [0, TOP + 0.35, 9.06]);
    b.add('soft', box(17.2, 0.09, 0.52), P.light, [0, TOP + 0.57, 9.06]);
    for (const x of [-4.65, 4.65]) banner(b, x, E + 0.4, ZF + 0.74, 1.8, 4.15, P.cloth);
    b.in([0, TOP + 2.55, 7.5], undefined, undefined, (v) => { v.y *= 1.21; }, () => {
      b.add('soft', cyl(0.12, 0.24, 2.8, 8), C.gold, [0, -1.2, 0]);
      b.add('soft', sph(1.05, 14), C.gold, undefined, undefined, [1, 1, 0.62]);
      b.lod(() => {
        for (const side of [-1, 1]) b.add('soft', horn([[0, -2.35, 0], [-0.36 * side, -1.92, 0], [1.32 * side, -0.5, 0], [1.25 * side, 0.94, 0], [0.55 * side, 1.61, 0]], () => 0.14), C.gold);
      }, () => b.add('soft', new T.RingGeometry(1.1, 1.4, 12), C.gold));
    });
  } else templeRoof(b, P, TOP, DZ);
  // Roof garden
  for (const s of [-1, 1]) {
    b.lod(() => {
    for (let i = 0; i < 4; i++) { const z = -1.2 - i * 2.05; b.add('soft', box(1.1, 0.42, 1.75), C.pot, [s * 7.8, TOP + 0.21, z]); bush(b, s * 7.8, TOP + 0.6, z - 0.4, 0.48, C.green, 0.9, i); bush(b, s * 7.85, TOP + 0.6, z + 0.4, 0.42, C.green2, 0.8, i + 4); flowers(b, s * 7.75, TOP + 0.92, z, 0.8, 1.5, 4); bush(b, s * 8.62, TOP - 0.05, z + 0.2, 0.42, C.green, 1.4, i); if (i % 2) bush(b, s * 8.72, TOP - 0.65, z + 0.45, 0.32, C.green2, 1.7, i + 9); }
    }, () => { b.add('soft', shelfUp(1.1, 0.42, 8), C.pot, [s * 7.8, TOP, -4.3]); b.add('soft', shelfUp(0.9, 0.55, 7.7, 0.7), C.green, [s * 7.8, TOP + 0.42, -4.3], undefined, undefined, { only: 'good', at: [s * 7.8, TOP + 0.3, -4.3] }); });
    cypress(b, s * 6, TOP, -0.35, 2.9); cypress(b, s * 4.9, TOP, -11.6, 2.4); }
  b.in([5.9, TOP, -8.2], undefined, undefined, null, () => { for (let i = 0; i < 2; i++) b.add('soft', lathe([[0.3, 0], [0.36, 0.15], [0.3, 0.4], [0.12, 0.62], [0, 0.66]], 8), C.rope, [0, 0, i * 0.85], undefined, undefined, { only: 'good' }); });
  // Small stories: the painter of the frieze, a broom, gifts, birds and the temple cat
  ladder(b, [-10, 0, 0.4], [-8.75, E + 0.25, 0.4], 0.6); b.add('soft', lathe([[0.16, 0], [0.2, 0.3], [0, 0.24]], 8), C.wood, [-9.6, 0, 1.3]).add('soft', cyl(0.17, 0.17, 0.04, 8), FLOWER[0], [-9.6, 0.27, 1.3]).add('soft', lathe([[0.16, 0], [0.2, 0.3], [0, 0.24]], 8), C.wood, [-9.5, 0, 1.9]).add('soft', cyl(0.17, 0.17, 0.04, 8), S('#2d6f95'), [-9.5, 0.27, 1.9]);
  b.add('soft', cyl(0.03, 0.03, 1.7, 5), C.wood, [-5.2, Y + 0.85, 5.75], [-0.2, 0, 0.12]).add('soft', cone(0.18, 0.45, 6), C.rope, [-5.11, Y + 0.2, 5.92], [-0.2, 0, 0.12]);
  cat(b, 3.9, Y - 0.6, 10.3, 0.4, C.fur, 1.2); amphora(b, 3.2, Y, 7.6, 1.3); amphora(b, 3.8, Y, 7.9, 1, C.bronze); basket(b, 2.4, Y, 8.1, 1.3); basket(b, -2.5, Y, 8.2, 1.2); crate(b, 9.7, 0, 4, 0.3); crate(b, 9.8, 0, 4.9, -0.2, 0.75); crate(b, 9.72, 0.52, 4.05, 0.7, 0.45); amphora(b, 9.8, 0, 3.1, 1.1);
  const RISE = b.kambara ? 0 : 3;
  for (const [x, z, a] of [[0.1, 3.2, 1], [0, 4, 2.2], [0, 6.1, 4]]) b.in([0, RISE + 0.32, 0], undefined, undefined, (v) => { v.y += RISE * 0.8; }, () => bird(b, x, TOP, z, a, 1.3));
  // Obelisks beside the podium when evil
  for (const s of [-1, 1]) for (const z of [8.2, 1.5, -5.2, -11.6]) b.add('stone', horn([[s * 9.4, 0, z], [s * 9.75, 2.6, z], [s * 9.1, 5.4, z]], (t) => 0.45 * (1 - t) ** 0.8 + 0.01, 4, 6), C.spike, undefined, undefined, undefined, { only: 'evil', at: [s * 9, 0, z] });
  for (const z of [6.9, 7.6]) for (const x of [-4.6, -3.4, -2.2, 2.2, 3.4, 4.6]) if (abs(x) > 2.3 || z < 7) spots.push([x, Y, z, PI]);
  return b.finish({ size: [20, 26, 18], door: [0, 13], fires, spots });
}

function templeRoof(b, P, TOP, DZ) {
  // Gable: rises steeply when evil
  const G0 = TOP, RISE = 3, HW = 9, Z1 = 9.75, Z0 = 0.5;
  b.in([0, G0, 0], undefined, undefined, (v) => { v.y *= v.y > 0 ? 1.8 : 1; }, () => {
    for (const s of [-1, 1]) {
      b.add('tiles', slope(s * HW, 0.2, 0, RISE + 0.2, Z0, Z1 + 0.05), C.tile); const a = atan2(RISE, HW), l = hypot(RISE, HW);
      for (const z of [Z1 - 0.2, Z0 + 0.2]) b.add('stone', cbox(l + 0.1, 0.42, 0.55, 0.08), C.marble, [s * HW / 2, RISE / 2 - 0.26, z], [0, 0, -s * a]);
      b.add('soft', box(l, 0.12, 0.62), P.trim, [s * HW / 2, RISE / 2 + 0.2, Z1 - 0.18], [0, 0, -s * a]);
      for (let i = 0; i < 9; i++) b.add('soft', Fine.spike(0.14, 0.42, 3, 1, true), C.gold, [s * (HW - 0.12), 0.34, lerp(Z0 + 0.4, Z1 - 0.5, i / 8)], undefined, [1, 1, 0.5]);
    }
    const tri = new T.Shape(); tri.moveTo(-HW + 0.5, 0); tri.lineTo(HW - 0.5, 0); tri.lineTo(0, RISE - 0.1); b.add('soft', new T.ShapeGeometry(tri), S('#3a7ea6'), [0, 0, Z1 - 0.75]).add('stone', new T.ShapeGeometry(tri), C.marble, [0, 0, Z0 + 0.1], [0, PI, 0]);
    b.add('soft', cyl(0.17, 0.17, Z1 - Z0, 6), C.tile, [0, RISE + 0.22, (Z1 + Z0) / 2], [PI / 2, 0, 0]);
    b.lod(() => {
    for (let i = 0; i < 14; i++) { const a = (i / 13 - 0.5) * PI, q = i % 2 ? 0.95 : 1.25; b.add('soft', cone(0.09, 0.5, 4), C.gold, [sin(a) * q, 0.85 + cos(a) * q, Z1 - 0.62], [0, 0, -a]); }
    }, () => { for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * PI; b.add('soft', Fine.spike(0.16, 0.7, 3, 1, true), C.gold, [sin(a) * 1.15, 0.85 + cos(a) * 1.15, Z1 - 0.62], [0, 0, -a]); } });
  });
  b.lod(() => {
  b.add('soft', sph(0.62, 14), C.lamp, [0, G0 + 0.85, Z1 - 0.7], undefined, [1, 1, 0.4], { evil: (v) => { v.x *= 0.36; v.y = G0 + 1.8 + (v.y - G0 - 0.85) * 1.9; } });
  for (const s of [-1, 1]) { statue(b, s * 2.1, G0, Z1 - 0.45, 1.75, s * -0.5, C.white); statue(b, s * 3.6, G0, Z1 - 0.45, 1.3, s * -0.3, C.white); b.add('soft', lathe(POT, 6), C.gold, [s * 4.9, G0, Z1 - 0.45]); b.add('soft', sph(0.3, 7), C.white, [s * 5.9, G0 + 0.28, Z1 - 0.45], undefined, [1.8, 0.9, 0.6]); }
  }, () => {
    b.add('soft', Fine.disc(0.66, 8), C.lamp, [0, G0 + 0.85, Z1 - 0.55], undefined, undefined, { evil: (v) => { v.x *= 0.36; v.y = G0 + 1.8 + (v.y - G0 - 0.85) * 1.9; } });
    for (const [x, h] of [[-3.6, 1.3], [-2.1, 1.75], [2.1, 1.75], [3.6, 1.3]]) b.add('soft', Fine.drum(0.07 * h, 0.2 * h, h, 4, 1, true), C.white, [x, G0 + h / 2, Z1 - 0.45]);
  });
  // Winged sun on the ridge, palmettes on the corners; spikes when evil
  b.in([0, G0 + RISE + 0.2, Z1 - 0.2], undefined, undefined, (v) => { v.y = v.y * 1.5 + RISE * 0.8; v.x *= 0.7; }, () => {
    b.add('stone', cbox(0.9, 0.4, 0.7, 0.08), C.marble).add('soft', Fine.hoop(0.55, 0.12, 5, 14), C.gold, [0, 1.05, 0]).add('soft', sph(0.28, 9), C.lamp, [0, 1.05, 0]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add('soft', horn([[s * 0.5, 1 - i * 0.12, 0], [s * (1 + i * 0.05), 1.5 - i * 0.3, 0], [s * (1.75 - i * 0.18), 1.95 - i * 0.42, -0.05]], (t) => 0.14 * sin(PI * (0.15 + 0.85 * t)) + 0.01, 4, 4), C.gold); });
  for (const s of [-1, 1]) for (const [z, x] of [[Z1 - 0.4, 8.55], [-12.15, 8.3]]) b.in([s * x, TOP - 0.05, z], undefined, undefined, (v) => { const k = clamp(v.y / 1.9); v.y *= 1 + k * 2.2; }, () => { b.add('stone', cbox(0.95, 0.5, 0.95, 0.1), C.marble); for (let i = -2; i <= 2; i++) b.add('soft', horn([[0, 0.45, 0], [i * 0.2, 1, 0], [i * 0.38, 1.75 - abs(i) * 0.3, 0]], (t) => 0.14 * (1 - t) + 0.02, 3, 3), C.gold, undefined, undefined, undefined, { evil: (v) => { v.x *= 0.45; } }); });
  // Dome over drum with windows; when evil it grows into a spire
  const R = 4.75, D0 = TOP + 2.3, DH = 4.3;
  b.add('stone', Fine.drum(R + 0.35, R + 0.45, 0.5, 26, 1), C.marble, [0, TOP + 0.25, DZ]).add('stone', Fine.drum(R - 0.1, R, 2.1, 26, 1, true), C.stone, [0, TOP + 1.2, DZ]).add('stone', Fine.drum(R + 0.4, R + 0.15, 0.32, 26, 1), C.marble, [0, D0 - 0.1, DZ]).add('soft', Fine.drum(R + 0.3, R + 0.3, 0.12, 26, 1), C.gold, [0, D0 + 0.1, DZ]);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) * TAU / 12; b.in([sin(a) * (R - 0.06), TOP + 0.62, DZ + cos(a) * (R - 0.06)], [0, a, 0], undefined, null, () => archWindow(b, 0.85, 1.4)); const c = i * TAU / 12; b.add('stone', shaft(0.2, 1.75, 5, 0.9, 1), C.marble, [sin(c) * (R + 0.05), TOP + 0.45, DZ + cos(c) * (R + 0.05)], undefined, undefined, { uv: 'round' });
    b.add('soft', cone(0.22, 2.4, 5), C.silver, [sin(c) * (R + 0.15), D0 + 1.2, DZ + cos(c) * (R + 0.15)], undefined, undefined, { only: 'evil', at: [sin(c) * R, D0, DZ + cos(c) * R] }); }
  const spire = (v) => { const k = clamp(v.y / DH), was = sqrt(max(0, 1 - k * k)) + 0.05, now = 0.94 * (1 - k) ** 1.25 + 0.05 + 0.05 * sin(k * PI); v.x *= now / was; v.z *= now / was; v.y *= 2.25; };
  b.in([0, D0 + 0.12, DZ], undefined, undefined, spire, () => {
    b.lod(() => {
    const F = 0.965; b.add('tiles', surf(28, 9, (u, v) => { const f = v * F * PI / 2; return [sin(u * TAU) * cos(f) * R, sin(f) * DH, cos(u * TAU) * cos(f) * R]; }, [10, 2.2]), C.blueTile, undefined, undefined, undefined, { vary: 0 });
    for (let i = 0; i < 12; i++) b.add('soft', horn(times(7, (k) => { const f = (k / 6) * F * PI / 2; return on(i * TAU / 12, cos(f) * (R + 0.03), sin(f) * (DH + 0.03)); }), () => 0.1, 3, 7), C.gold);
    for (let k = 1; k < 3; k++) for (let i = 0; i < 12; i++) { const a = (i + 0.5) * TAU / 12, f = 0.2 + k * 0.33; b.add('soft', new T.OctahedronGeometry(0.21 - k * 0.03, 0), C.gold, on(a, cos(f) * R, sin(f) * DH), [f - PI / 2, a, 0], [1, 1, 0.4]); }
    }, () => {
      const f = (v) => v * 0.965 * PI / 2; b.add('tiles', surf(12, 4, (u, v) => [sin(u * TAU) * cos(f(v)) * R, sin(f(v)) * DH, cos(u * TAU) * cos(f(v)) * R], [10, 2.2]), C.blueTile, undefined, undefined, undefined, { vary: 0 });
      for (let i = 0; i < 12; i++) b.add('soft', surf(1, 4, (u, v) => { const a = i * TAU / 12, q = (u - 0.5) * 0.3; return [sin(a) * cos(f(v)) * (R + 0.07) + cos(a) * q, sin(f(v)) * (DH + 0.07), cos(a) * cos(f(v)) * (R + 0.07) - sin(a) * q]; }), C.gold);
    });
  });
  b.in([0, D0 + DH, DZ], undefined, undefined, (v) => { const k = clamp(v.y / 1.6); v.x *= 0.42; v.z *= 0.42; v.y = v.y * (1 + 0.9 * k) + DH * 1.18; }, () => {
  b.lod(() => {
    b.add('stone', cyl(0.72, 0.85, 0.35, 12), C.marble, [0, 0.1, 0]); for (let i = 0; i < 6; i++) b.add('stone', cyl(0.08, 0.09, 0.8, 5), C.marble, on(i * TAU / 6, 0.52, 0.65)); b.add('soft', sph(0.3, 8), C.lamp, [0, 0.62, 0]).add('soft', lathe([[0.72, 0], [0.76, 0.1], [0.5, 0.42], [0.12, 0.62], [0.07, 0.95], [0.16, 1.08], [0.05, 1.22], [0, 1.75]], 12), C.gold, [0, 1.02, 0]);
  }, () => b.add('stone', Fine.drum(0.6, 0.8, 1.05, 6, 1, true), C.marble, [0, 0.5, 0]).add('soft', lathe([[0.78, 0], [0.12, 0.62], [0, 1.75]], 6), C.gold, [0, 1.02, 0]));
  });
  // Bell pavilions on the back corners, black spires when evil
  const bells = (v) => { const k = clamp((v.y - 2) / 1.6); v.y = v.y * 1.45 + max(0, v.y - 2) * 2.6; v.x *= 1 - k * 0.55; v.z *= 1 - k * 0.55; };
  for (const s of [-1, 1]) b.in([s * 6.75, TOP, -10.5], undefined, undefined, bells, () => {
  b.lod(() => {
    b.add('stone', cbox(2.1, 0.4, 2.1, 0.08), C.marble); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('stone', shaft(0.17, 1.5, 5, 0.9, 1), C.marble, [x * 0.75, 0.4, z * 0.75], undefined, undefined, { uv: 'round' }); b.add('stone', cbox(2.1, 0.26, 2.1, 0.08), C.marble, [0, 1.88, 0]);
    b.add('tiles', surf(12, 5, (u, v) => { const q = (1 - v) ** 0.75, a = u * TAU, sq = 1 / max(abs(sin(a)), abs(cos(a))); return [sin(a) * q * 1.2 * lerp(sq, 1, 0.6), 2.12 + 1.35 * v, cos(a) * q * 1.2 * lerp(sq, 1, 0.6)]; }, [2.86, 0.8]), C.blueTile); b.add('soft', lathe([[0.1, 0], [0.05, 0.25], [0.12, 0.36], [0, 0.75]], 7), C.gold, [0, 3.38, 0]);
    b.add('soft', lathe([[0.42, 0], [0.34, 0.12], [0.26, 0.5], [0.1, 0.62], [0, 0.64]], 10), C.bronze, [0, 1.05, 0]);
  }, () => {
    b.add('stone', shelfUp(2.1, 0.4, 2.1), C.marble).add('stone', shelfUp(2.1, 0.26, 2.1), C.marble, [0, 1.88, 0]); for (const x of [-1, 1]) for (const z of [-1, 1]) b.add('stone', new T.PlaneGeometry(0.34, 1.5), C.marble, [x * 0.75, 1.15, z * 0.75], [0, PI / 4 * (x * z), 0]);
    b.add('tiles', surf(4, 2, (u, v) => { const q = v > 0.9 ? 0 : v > 0.4 ? 0.85 : 1.5, a = (u + 0.125) * TAU; return [sin(a) * q, 2.12 + 1.4 * v, cos(a) * q]; }, [2.86, 0.8]), C.blueTile).add('soft', new T.PlaneGeometry(0.5, 0.6), C.bronze, [0, 1.4, 0]);
  });
  });

}

// ---------- wonder of the siren: a sea shell that sings, between two harps ----------
/** Flight of steps going down towards +z, its top edge at the origin of the frame. */
const stairs = (b, w, n, h, d, st = C.marble) => { for (let i = 0; i < n; i++) b.add('soft', box(w, h * (n - i) + 0.3, d), i % 3 ? st : C.stone, [0, -h * i - (h * (n - i) + 0.3) / 2, d * (i + 0.5)], undefined, undefined, { vary: 0.14 }); };
function siren(people) {
  const b = new Build(4, people), P = PEOPLE[people] || PEOPLE.lindra, spots = [], r = b.r, ISLE = 1.9, TZ = -1.4;
  // Shell basin with a scalloped rim, water and the island in it
  const lobe = (a) => 1 + 0.035 * abs(sin(a * 10));
  b.add('soft', surf(120, 5, (u, v) => { const a = u * TAU, [q, y] = [[12.1, 0], [12.55, 0.5], [12.75, 1.15], [12.3, 1.32], [11.8, 1.1], [11.6, 0.2]][round(v * 5)], w = y > 0.4 ? lobe(a) : 1 + 0.015 * abs(sin(a * 10)); return on(a, q * w * 0.985, y); }), C.pearl, undefined, undefined, undefined, { vary: 0, evil: (v) => { const a = atan2(v.x, v.z), k = ss(0.6, 1.3, v.y) * abs(sin(a * 10)) ** 4; v.y += k * 0.9; v.x *= 1 + k * 0.03; v.z *= 1 + k * 0.03; } });
  b.add('soft', Fine.disc(12, 40), C.water, [0, 0.82, 0], [-PI / 2, 0, 0], undefined, { vary: 0 });
  b.add('stone', cyl(7.9, 8.3, ISLE - 0.2, 40), C.stone, [0, (ISLE - 0.2) / 2, 0]).add('stone', cyl(8.25, 8.05, 0.32, 40), C.marble, [0, ISLE - 0.16, 0]);
  b.add('soft', Fine.hoop(8.25, 0.07, 4, 48), C.gold, [0, ISLE - 0.12, 0], [PI / 2, 0, 0]);
  b.add('stone', cbox(4.4, 0.4, 5.4, 0.06), C.marble, [0, ISLE - 0.4, 9.6]); b.add('soft', box(4.2, 1.6, 0.8), C.stone, [0, 0.7, 11.6]);
  b.in([0, ISLE, 12.2], undefined, undefined, null, () => stairs(b, 4.4, 7, 0.27, 0.24));
  for (const s of [-1, 1]) { b.add('stone', cbox(0.55, 1.2, 0.55, 0.07), C.marble, [s * 2.4, ISLE - 0.4, 12]).add('soft', lathe([[0.1, 0], [0.42, 0.3], [0.5, 0.55], [0.34, 0.75], [0, 0.78]], 10), C.lamp, [s * 2.4, ISLE + 0.8, 12]); }
  // The shell: whorls get smaller by the same share each turn
  const H = 29, Q = 0.76, WN = 7.6, QN = 1 - Q ** WN, turns = (y) => Math.log(1 - clamp(y / H, 0, 0.9999) * QN) / Math.log(Q), body = (y) => 5.7 * (1 - y / H) ** 0.92 * (0.86 + 0.14 * ss(0, 4, y)) + 0.22;
  const frac = (y, a) => { const q = turns(y) - a / TAU + 9; return q - floor(q); };
  const skin = (y, a) => { const f = frac(y, a); return body(y) * (0.8 + 0.23 * sin(PI * clamp(f * 0.93 + 0.04)) ** 0.6 + 0.012 * sin(a * 26)); };
  const evilShell = (v) => { const y = v.y, x = v.x, z = v.z, f = frac(y, atan2(x, z)), k = max(0, 1 - abs(f - 0.62) / 0.2) ** 2 * (0.6 + 0.4 * abs(sin(atan2(x, z) * 4.5))); const q = 0.88 - 0.12 * (y / H) + 0.42 * k; v.x *= q; v.z *= q; v.y = y * (1 + 0.16 * (y / H)) + k * 0.7; };
  b.in([0, ISLE, TZ], undefined, undefined, evilShell, () => {
    b.add('soft', surf(44, 88, (u, v) => { const a = u * TAU, y = H * (1 - Q ** (v * WN * 0.999)) / QN; return on(a, skin(y, a), y); }), C.pearl, undefined, undefined, undefined, { vary: 0, tone: (v) => { const a = atan2(v.x, v.z), f = frac(v.y, a), k = ss(0.62, 0.95, f) + ss(0.12, 0, f), s = 0.5 + 0.5 * sin(a * 13), g = clamp(k * 0.75 + 0.42 * s * ss(0.2, 0.5, f)); return [[1 - 0.05 * g, 1 - 0.42 * g, 1 - 0.5 * g], 0.7 + 1.5 * max(0, 1 - abs(f - 0.62) / 0.16)]; } });
    const seam = (t) => { const y = H * (1 - Q ** t) / QN, a = (t % 1) * TAU; return [y, a]; };
    b.add('soft', horn(times(130, (i) => { const [y, a] = seam(0.35 + i / 129 * (WN - 0.7)); return on(a, body(y) * 0.885 + 0.03, y); }), (t) => 0.17 * (1 - t * 0.7), 5, 190), C.gold);
    b.add('soft', lathe([[0.3, 0], [0.42, 0.25], [0.2, 0.6], [0.34, 1], [0.1, 1.5], [0, 2.8]], 9), C.gold, [0, H - 0.5, 0]);
    // Round windows and pearls along the turns
    for (let i = 0; i < 26; i++) { const t = 0.75 + i * 0.193, y0 = H * (1 - Q ** t) / QN, a = ((t - 0.5) % 1) * TAU, w = 0.42 * (1 - i / 34); if (cos(a) > 0.55 && y0 < 13) continue; b.in(on(a, skin(y0, a) - 0.02, y0), [0, a, 0], undefined, null, () => b.add('soft', Fine.disc(w, 9), C.glass, [0, 0, 0.09]).add('soft', Fine.hoop(w, 0.08, 3, 10), C.gold, [0, 0, 0.09])); }
  });
  // The mouth: a wide lip with rose inside and strings across it
  const mouth = (a, q) => { const c = cos(a), s = sin(a); return [c * 2.9 * q * (1 + 0.16 * s) + 0.2 * s * q, 5.6 + s * 4.3 * q]; }, ring = (list, n) => surf(36, list.length - 1, (u, v) => { const [q, z] = list[round(v * (list.length - 1))], [x, y] = mouth(u * TAU * n, q + 0.018 * sin(u * TAU * 9) * (q > 0.9 ? 1 : 0)); return [x, y, z]; });
  b.in([0, ISLE - 0.1, 0], undefined, undefined, (v) => { const k = ss(4.4, 6.3, v.z), a = atan2((v.y - 5.6) / 4.3, v.x / 2.9), t = abs(sin(a * 4.5)) ** 5 * k; v.x += cos(a) * t * 0.9; v.y += sin(a) * t * 1.3; v.z += t * 0.5; }, () => {
    b.add('soft', ring([[0.86, 0.6], [0.8, 2.4], [0.82, 3.6], [0.9, 4.6], [1.05, 5.5], [1.27, 6.15], [1.3, 6.35], [1.2, 6.38]], 1), C.pearl, undefined, undefined, undefined, { vary: 0, tone: (v) => { const k = 0.5 + 0.5 * sin(atan2((v.y - 5.6) / 4.3, v.x / 2.9) * 18), g = k * ss(2, 5, v.z) * 0.5; return [[1 - 0.05 * g, 1 - 0.42 * g, 1 - 0.5 * g], 0.8 + k * 0.7]; } }).add('soft', ring([[1.2, 6.38], [1, 5.9], [0.8, 5.3], [0.6, 4.8], [0.36, 4.45], [0.01, 4.3]], 1), C.rose, undefined, undefined, undefined, { vary: 0, tone: (v) => [[1, lerp(0.6, 1.25, ss(4.2, 6.3, v.z)), lerp(0.58, 1.25, ss(4.2, 6.3, v.z))], lerp(4, 1, ss(4.3, 5.9, v.z))] });
    b.add('soft', horn(times(33, (i) => { const [x, y] = mouth(i / 32 * TAU, 1.25); return [x, y, 6.4]; }), () => 0.1, 5, 48), C.gold);
    b.add('soft', sph(0.62, 14), C.lamp, [0, 5.4, 4.95]);
  });
  for (let i = -4; i <= 4; i++) { const x = i * 0.56, h = 4.3 * sqrt(max(0, 1 - (x / 3) ** 2)) * 1.0; b.add('soft', cyl(0.035, 0.035, h * 2, 4), C.gold, [x, ISLE + 5.5, 6]); }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.add('soft', flat(cone(0.35, 1.5 - i * 0.12, 5)), i % 2 ? C.rose : C.pearl, [s * (3.1 + i * 0.42), ISLE + 0.45, 5.4 - i * 0.62], [0.2, i, s * -0.55]);
  // Two harps
  for (const s of [-1, 1]) {
    const neck = [[1.6, 21.5, TZ], [4.2, 23.6, -0.9], [7.2, 23.2, -0.2], [9.4, 20.8, 0.1], [10.6, 19.4, 0.2], [11.6, 20.1, 0.3], [11.5, 21.2, 0.3], [10.8, 21.1, 0.3]].map(([x, y, z]) => [s * x, y, z]), curve = new T.CatmullRomCurve3(neck.map((p) => V(...p)));
    const wild = (v) => { const k = clamp((v.y - 17) / 5) * clamp(abs(v.x) / 10); v.y += k * k * 5.5; v.x *= 1 + k * 0.06; };
    b.in(undefined, undefined, undefined, wild, () => {
      b.add('soft', horn(neck, (t) => 0.62 - 0.4 * t, 8, 30), C.pearl); b.add('soft', horn(neck.map(([x, y, z]) => [x, y + 0.42, z]), (t) => 0.24 - 0.14 * t, 5, 30), C.gold);
      for (let i = 0; i < 5; i++) { const p = curve.getPoint(0.12 + i * 0.11); b.add('soft', cone(0.24, 1.9 + i * 0.35, 5), C.silver, [p.x, p.y + 1.1, p.z], [0, 0, -s * i * 0.13], undefined, { only: 'evil', at: [p.x, p.y, p.z] }); }
      b.in([s * 10.4, 0, 0.2], undefined, undefined, null, () => { b.add('stone', cyl(1, 1.15, 1.5, 10), C.marble, [0, 0.6, 0]); b.add('soft', shaft(0.52, 17.2, 9, 0.72, 6), C.pearl, [0, 1.6, 0]); for (const [y, q] of [[1.4, 0.72], [6.6, 0.56], [12, 0.5], [18, 0.5]]) b.add('soft', lathe([[q, 0], [q + 0.16, 0.12], [q + 0.16, 0.26], [q, 0.38]], 12), C.gold, [0, y, 0]); b.add('soft', Fine.drum(0.56, 0.58, 1, 12, 1, true), P.trim, [0, 2.4, 0]).add('soft', lathe([[0.42, 0], [0.8, 0.7], [0.86, 0.85], [0.4, 0.9]], 12), C.pearl, [0, 18.6, 0]); });
    });
    b.add('soft', horn([[s * 4.6, ISLE + 1.6, 0.1], [s * 6.8, ISLE + 0.75, 0.2], [s * 10.2, ISLE + 0.25, 0.2]], () => 0.24, 6, 8), C.gold);
    for (let i = 0; i < 11; i++) {
      const x = 4.9 + i * 0.47; let y = 20; for (let t = 0; t < 0.62; t += 0.01) { const p = curve.getPoint(t); if (abs(p.x) <= x) y = p.y; }
      const y0 = ISLE + 0.3 + 1.3 * ((10.2 - x) / 5.6) ** 1.6; b.add('soft', cyl(0.045, 0.045, y - y0, 4), i % 4 ? C.gold : P.light, [s * x, (y + y0) / 2, 0.05], undefined, undefined, { evil: (v) => { const k = clamp((v.y - 10) / 12); v.y += k * (x / 10) ** 2 * 3.2; } });
    }
    // Sails behind, tied to posts in the basin
    const top = [s * 0.7, 28, TZ - 0.7], out = [s * 11.6, 13.5, -6.2], low = [s * 5, 6, -5.2];
    for (let k = 0; k < 6; k++) b.add('soft', surf(3, 8, (u, v) => { const q = (k + u) / 6, e = lerp(0, 1, q), P1 = low.map((x, i) => lerp(x, out[i], e)), w = v; return [lerp(top[0], P1[0], w), lerp(top[1], P1[1], w) - 0.8 * sin(q * PI) * w * w, lerp(top[2], P1[2], w) - 2.6 * sin(w * PI * 0.85) * (0.45 + 0.55 * sin(q * PI))]; }), k % 2 ? P.light : P.cloth, undefined, undefined, undefined, { vary: 0, evil: (v) => { const low2 = clamp((16 - v.y) / 9); v.y -= abs(sin(v.x * 2.6)) * 2.4 * low2; v.z -= 0.5 * low2; } });
    b.add('soft', rope(top, out, 1.1, 0.06, 10), C.rope).add('soft', rope(top, low, 0.2, 0.06, 6), C.rope).add('soft', rope(out, [s * 11, 1.6, -7.6], 0.3, 0.05, 6), C.rope).add('soft', rope(low, [s * 5.6, ISLE, -5.6], 0.05, 0.05, 3), C.rope);
    b.add('soft', cyl(0.16, 0.22, 2.4, 7), C.wood, [s * 11, 0.8, -7.6]).add('soft', sph(0.24, 7), C.gold, [s * 11, 2.05, -7.6]);
    // Wind chimes on a bracket in front of the harp
    b.in([s * 10.4, 15.4, 0.5], undefined, undefined, null, () => { b.add('soft', horn([[0, 1.2, 0], [0, 1.5, 1], [0, 0.6, 1.9]], () => 0.08, 5, 6), C.gold).add('soft', cyl(0.75, 0.6, 0.18, 10), C.gold, [0, 0.4, 1.8]); for (let i = 0; i < 7; i++) { const [x, , z] = on(i * TAU / 7, 0.58), l = 1.6 + i * 0.32; b.add('soft', cyl(0.075, 0.075, l, 5), i % 2 ? C.gold : C.copper, [x, 0.1 - l / 2, z + 1.8]); } b.add('soft', cyl(0.02, 0.02, 3.6, 3), C.rope, [0, -1.4, 1.8]).add('soft', sph(0.3, 7), P.trim, [0, -1.2, 1.8]).add('paint', new T.PlaneGeometry(0.9, 1.1), P.cloth, [0, -3.6, 1.8], [0, 0.4, 0], undefined, { rect: 'flag' }); });
    for (let i = 0; i < 3; i++) { const a = s * (0.75 + i * 0.75); b.add('stone', horn([on(a, 12.2, 0.6), on(a, 13, 3.2 + i), on(a, 11.4, 6 + i)], (t) => 0.42 * (1 - t) + 0.01, 5, 8), C.spike, undefined, undefined, undefined, { only: 'evil', at: on(a, 12, 0.6) }); }
    statue(b, s * 6.6, ISLE, 4.6, 2.6, s * 0.4, C.marble); bush(b, s * 5.6, ISLE + 0.2, 5.6, 0.45, C.green, 0.8, 2); flowers(b, s * 5.4, ISLE + 0.4, 5.9, 1.2, 0.7, 8);
  }
  // Life on the water
  for (let i = 0; i < 12; i++) { const a = 0.55 + i * 0.47, [x, , z] = on(a, 10 + (i % 3) * 0.55); b.add('soft', Fine.disc(0.45, 7, 0.3, 5.7), C.green, [x, 0.85, z], [-PI / 2, 0, i], undefined, { only: 'good', at: [x, 0.7, z] }); if (i % 2) b.add('soft', flat(Fine.spike(0.24, 0.2, 6, 1, true)), FLOWER[i % 5], [x, 0.95, z], [PI, 0, 0], undefined, { only: 'good', at: [x, 0.7, z] }); }
  b.in([-8.6, 0.85, 6.6], [0, 0.6, 0], undefined, null, () => { b.add('soft', horn([[0, 0.45, -1.5], [0, 0.12, 0], [0, 0.45, 1.5]], (t) => 0.42 * sin(PI * clamp(t, 0.03, 0.97)) ** 0.7, 8, 9), C.wood, undefined, undefined, [1.2, 0.7, 1]).add('soft', cyl(0.04, 0.05, 2.4, 5), C.wood2, [0, 1.5, 0]).add('soft', surf(2, 3, (u, v) => [0.35 * sin(u * PI) * (1 - v * 0.6), 0.7 + v * 1.9, 0.05 + u * 1.25 * (1 - v)]), P.light); });
  cat(b, 1.7, ISLE, 7.6, 2.7, C.fur, 1.2); bird(b, 2.4, ISLE + 1.6, 12, 0.4, 1.4); bird(b, -10.4, 19.55, 0.2, 1, 1.8); bird(b, 10.4, 19.55, 0.2, 5, 1.8); basket(b, -2, ISLE, 7, 1.2); amphora(b, -2.6, ISLE, 6.9, 1.1); amphora(b, 2.7, ISLE, 6.8, 1.3, P.trim);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.33, [x, , z] = on(a, 7.2); if (i !== 2) { b.add('soft', cyl(0.26, 0.2, 0.4, 7), C.wood, [x, ISLE + 0.2, z]); spots.push([x, ISLE + 0.4, z, a + PI]); } }
  for (const [a, q] of [[0.75, 9.4], [0.95, 9.9], [-0.8, 9.6], [1.7, 9.8], [-1.2, 10]]) boat(b, ...on(a, q, 0.86), a * 3, 1.5);
  candles(b, 2.1, ISLE, 6.9, 6); candles(b, -3.4, ISLE, 6.5, 5); picnic(b, -5, ISLE, 5.6, 0.7, P);
  if (b.kambara) for (const s of [-1, 1]) sanctuary(b, s * 8.5, 0, 8, 1.8, 7.2);
  void r; return b.finish({ size: [26, 26, 33], door: [0, 13], fires: [], spots });
}

// ---------- wonder of the quake: a leaning ring, and a plumb weight that tells the truth ----------
/** Block on y = 0 without its two ends in x. */
const tunnel = (w, h, d) => { const g = box(w, h, d).translate(0, h / 2, 0); g.setIndex([...g.index.array].slice(12)); return g.toNonIndexed(); };
/** Flat stone with corners pts [[x, z]…], from y0 up to y1 (number or per corner). */
function slabOf(pts, y0, y1) {
  const P = [], n = pts.length, y = (i) => (typeof y1 === 'number' ? y1 : y1[i]), up = (i) => [pts[i][0], y(i), pts[i][1]], dn = (i) => [pts[i][0], y0, pts[i][1]]; let ar = 0; for (let i = 0; i < n; i++) { const [a, c] = [pts[i], pts[(i + 1) % n]]; ar += a[0] * c[1] - c[0] * a[1]; }
  const tri = (a, c, d) => (ar < 0 ? P.push(...a, ...c, ...d) : P.push(...a, ...d, ...c)); for (let i = 1; i < n - 1; i++) tri(up(0), up(i), up(i + 1));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(up(i), dn(i), dn(j)); tri(up(i), dn(j), up(j)); } return flat(geo(P));
}
function quake(people) {
  const b = new Build(8, people), P = PEOPLE[people] || PEOPLE.lindra, r = b.r, spots = [], LEAN = 0.2, CY = 13.3, RO = 13, RI = 9.1, BZ = -1.6;
  // Broken floor with a crack from front to back
  const N = 11, zs = times(N + 1, (i) => lerp(12.9, -12.9, i / N)), cx = zs.map((z, i) => (i % 2 ? 0.75 : -0.65) * (0.7 + r.rnd() * 0.5)), gap = zs.map((z) => 0.35 + 1.15 * (1 - (z / 13) ** 2)), edge = (z) => sqrt(max(4, 13 * 13 - z * z));
  b.lod(() => {
  b.add('soft', Fine.disc(12.6, 36), C.void, [0, 0.04, 0], [-PI / 2, 0, 0]);
  b.add('soft', surf(1, N, (u, v) => { const i = round(v * N); return [cx[i] + (u ? 1 : -1) * gap[i] * 1.3, 0.12, zs[i]]; }), S('#2f8c97', { r: 0.12, g: 0.08, e: 0.9 }), undefined, undefined, undefined, { vary: 0 });
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const at = (j, t) => [lerp(cx[j] + s * gap[j], s * edge(zs[j]), t), zs[j]], cut = [0, 0.3 + r.rr(-0.05, 0.05), 0.64 + r.rr(-0.06, 0.06), 1];
    for (let k = 0; k < 3; k++) { const m = 0.05, q = [at(i, cut[k]), at(i, cut[k + 1]), at(i + 1, cut[k + 1]), at(i + 1, cut[k])], cxx = q.reduce((o, p) => o + p[0], 0) / 4, cz = q.reduce((o, p) => o + p[1], 0) / 4, pts = q.map(([x, z]) => [x + sign(cxx - x) * m, z + sign(cz - z) * m]), h = [1.15, 0.85, 0.5][k] + r.rr(-0.1, 0.1), t = r.rr(-0.09, 0.09);
      b.add('soft', slabOf(pts, 0, [h + (k ? 0 : 0.2), h + t, h - t, h + (k ? 0 : 0.14)]), r.rnd() < 0.3 ? C.dark : r.rnd() < 0.5 ? C.stone : C.marble, undefined, undefined, undefined, { vary: 0.2, evil: k ? undefined : (v) => { v.y += v.y > 0.5 ? 0.35 : 0; v.x += s * 0.18; } }); }
  }
  }, () => {
    const J = [0, 3, 4, 7, 8, 11], water = S('#2f8c97', { r: 0.12, g: 0.08, e: 0.9 });
    for (let n = 0; n < 5; n++) { const i = J[n], k = J[n + 1], p = (j, t, s, y) => [lerp(cx[j] + s * gap[j], s * edge(zs[j]), t), y, zs[j]]; b.add('soft', sheet(p(i, 0, -1.3, 0.12), p(i, 0, 1.3, 0.12), p(k, 0, 1.3, 0.12), p(k, 0, -1.3, 0.12)), water);
      for (const s of [-1, 1]) for (const [a, h0, c, h1, st] of [[0, 1.2, 1, 0.55, [C.marble, C.stone, C.marble, C.dark, C.stone][(n + (s > 0 ? 2 : 0)) % 5]], [0, 0, 0, 1.2, C.stone], [1, 0.55, 1, 0, C.dark]]) b.add('stone', s > 0 ? sheet(p(i, a, s, h0), p(i, c, s, h1), p(k, c, s, h1), p(k, a, s, h0)) : sheet(p(i, c, s, h1), p(i, a, s, h0), p(k, a, s, h0), p(k, c, s, h1)), st, undefined, undefined, undefined, { evil: (v) => { if (v.y > 1) { v.y += 0.35; v.x += s * 0.18; } } }); }
  });
  for (let i = 0; i < 9; i++) { const j = 1 + i, s = i % 2 ? 1 : -1, x = cx[j] + s * gap[j] * 0.9, z = zs[j]; bush(b, x, 0.95, z, 0.4, i % 3 ? C.green : C.green2, 0.8, i); flowers(b, x, 1.2, z, 0.7, 0.7, 5); b.add('soft', flat(cone(0.24, 1.6 + (i % 3) * 0.7, 5)), C.spike, [x, 0.7, z], [0, 0, -s * 0.25], undefined, { only: 'evil', at: [x, 0, z] }); }
  // The ring, in its own leaning frame. Inside runs a band of light that shows where the stones part.
  b.in([0, 0.1, BZ], [LEAN, 0, 0.045], undefined, null, () => {
    const NB = 24, MID = (RO + RI) / 2;
    const band = S('#e9b85a', { g: 0.25, e: 0.95 }); b.lod(() => b.add('soft', Fine.hoop(MID, 1.05, 8, 56), band, [0, CY, 0]), () => b.add('soft', Fine.hoop(MID, 1.1, 3, 20), band, [0, CY, 0]));
    for (let i = 0; i < NB; i++) {
      const a = (i + 0.5) / NB * TAU, len = (TAU * MID) / NB - 0.09, T1 = RO - RI + r.rr(-0.2, 0.25), D = 4 + r.rr(-0.25, 0.25), g = cbox(len, T1, D, 0.2), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setX(k, p.getX(k) * (1 + (p.getY(k) - T1 / 2) / MID)); flat(g);
      b.in([sin(a) * (MID - T1 / 2 + r.rr(-0.08, 0.08)), CY + cos(a) * (MID - T1 / 2), 0], [r.rr(-0.012, 0.012), r.rr(-0.015, 0.015), -a], undefined, (v) => { v.y += 0.35 + (i % 3) * 0.3; v.x *= 0.86; v.z *= 0.97; }, () => {
        const st = [C.stone, C.marble, C.stone, C.dark][i % 4]; b.lod(() => b.add('stone', g, st, undefined, undefined, undefined, { uv: 'box', vary: 0.18 }), () => { const q = tunnel(len + 0.12, T1, D), at = q.attributes.position; for (let k = 0; k < at.count; k++) at.setX(k, at.getX(k) * (1 + (at.getY(k) - T1 / 2) / MID)); b.add('stone', flat(q), st, undefined, undefined, undefined, { uv: 'box', vary: 0.18 }); });
        if (i % 3 === 1) b.add('stone', flat(cone(0.75, 3.4, 4)), C.spike, [0, T1 + 1.2, 0], undefined, [1, 1, 1.7], { only: 'evil', at: [0, T1 - 0.6, 0] });
        // Signs carved into the faces: wave, sun, steps, eye
        b.lod(() => {
        for (const s of [-1, 1]) { const Z = s * (D / 2 + 0.03), k = (i + (s > 0 ? 0 : 2)) % 4, bar = (w, h, x, y, rot = 0) => b.add('soft', box(w, h, 0.12), C.gold, [x, T1 / 2 + y, Z], [0, 0, rot]);
          if (k === 0) { b.add('soft', Fine.hoop(0.7, 0.1, 4, 16), C.gold, [0, T1 / 2, Z]); bar(0.35, 0.35, 0, 0, PI / 4); } if (k === 1) for (const y of [-0.5, 0, 0.5]) { bar(0.65, 0.14, -0.55, y, 0.5); bar(0.65, 0.14, 0, y, -0.5); bar(0.65, 0.14, 0.55, y, 0.5); }
          if (k === 2) { bar(1.7, 0.16, 0, -0.6); bar(1.15, 0.16, 0, -0.15); bar(0.6, 0.16, 0, 0.3); bar(0.26, 0.26, 0, 0.75, PI / 4); } if (k === 3) { bar(1.2, 0.14, -0.35, 0.3, 0.6); bar(1.2, 0.14, 0.35, 0.3, -0.6); bar(0.14, 1.1, 0, -0.35); } }
        }, () => { for (const s of [-1, 1]) if (i % 2) b.add('soft', new T.PlaneGeometry(1.1, 0.35), C.gold, [0, T1 / 2, s * (D / 2 + 0.1)], [0, 0, i]); });
      });
    }
    for (const s of [-1, 1]) b.add('soft', Fine.hoop(RI + 0.35, 0.09, 4, 60), C.gold, [0, CY, s * 2.08], undefined, undefined, { evil: (v) => { const q = 1.05; v.x *= q; v.y = CY + (v.y - CY) * q; } });
    // Crown stone with the yoke of the chain
    b.in([0, CY + RO - 0.1, 0], undefined, undefined, (v) => { v.y = v.y * 1.5 + 0.8; v.x *= 0.85; }, () => { b.add('stone', cbox(5, 1.2, 4.9, 0.2), C.marble).add('stone', cbox(3.6, 0.9, 3.8, 0.18), C.stone, [0, 1.2, 0]).add('stone', flat(Fine.drum(0.35, 1.7, 1.7, 4, 1)), C.marble, [0, 2.9, 0], [0, PI / 4, 0]).add('soft', sph(0.45, 10), C.lamp, [0, 4.05, 0]).add('soft', Fine.hoop(0.75, 0.1, 5, 18), C.gold, [0, 4.05, 0]); });
    b.add('soft', Fine.hoop(2.55, 0.3, 6, 20), C.bronze, [0, CY + RI + 1.7, 0], [0, PI / 2, 0], [1, 1.12, 1]);
    // Moss, small trees and birds up there
    for (let i = 0; i < 26; i++) { const a = -1.25 + i * 0.1 + r.rr(-0.03, 0.03); if (abs(a) < 0.25) continue; bush(b, sin(a) * (RO + 0.05), CY + cos(a) * (RO + 0.05), r.rr(-1.6, 1.6), r.rr(0.4, 0.8), i % 3 ? C.green : C.green2, 0.75, i); }
  b.lod(() => {
    for (const a of [-0.62, 0.5, 0.86]) { const x = sin(a) * RO, y = CY + cos(a) * RO; b.add('soft', horn([[x, y - 0.3, 0], [x + 0.2, y + 0.9, 0.1], [x - 0.1, y + 1.9, 0]], (t) => 0.17 - 0.1 * t, 5, 5), C.wood2); for (let k = 0; k < 4; k++) bush(b, x + [0, 0.6, -0.6, 0.1][k], y + [2.6, 2, 2.1, 1.9][k], [0, 0.3, -0.2, 0.7][k], [0.85, 0.62, 0.6, 0.55][k], k % 2 ? C.green : C.green2, 0.85, k); }
  }, () => { for (const a of [-0.62, 0.5, 0.86]) { const x = sin(a) * RO, y = CY + cos(a) * RO; b.add('soft', new T.PlaneGeometry(0.4, 2.4), C.wood2, [x, y + 0.9, 0], [0, 0.6, 0]).add('soft', new T.OctahedronGeometry(1.35, 0), C.green, [x, y + 2.3, 0], [0.3, a, 0.2], [1, 0.8, 1], { only: 'good', at: [x, y, 0] }); } });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) bush(b, s * (RI + 0.2) * cos(0.35 - i * 0.13), CY + (RI + 0.1) * sin(0.35 - i * 0.13) - 0.3, 1.7, 0.42, i % 2 ? C.green : C.green2, 1.3, i);
    for (const s of [-1, 1]) banner(b, s * (RI + 1.9), CY + 1.4, 2.35, 2.7, 6.6, P.cloth, 0, 1.2);
  });
  // Bed of the ring: rocks and two cradle stones
  for (const s of [-1, 1]) { b.add('stone', cbox(5.4, 2.6, 6, 0.25), C.stone, [s * 6.1, 0.4, BZ + 0.4], [0, 0, s * 0.06]).add('stone', cbox(3.6, 2.2, 5.4, 0.25), C.marble, [s * 8.8, 2.4, BZ + 0.9], [0, 0, s * 0.12]); for (let i = 0; i < 6; i++) b.add('soft', rough(new T.IcosahedronGeometry(0.7 + (i % 3) * 0.3, 0), 0.25, i + s), C.rock, [s * (3.6 + i * 1.35), 0.9, BZ + (i % 2 ? 3.6 : -3.3) + r.rr(-0.4, 0.4)], [i, i * 2, 0]); }
  // Plumb weight on its chain, hanging straight down
  const top = V(0, CY + RI - 0.35, 0).applyEuler(new T.Euler(LEAN, 0, 0.045)).add(V(0, 0.1, BZ)), px = top.x, pz = top.z, links = 11, B0 = top.y - links * 0.82;
  b.lod(() => {
  for (let i = 0; i < links; i++) b.add('soft', Fine.hoop(0.36, 0.12, 5, 10), C.iron, [px, top.y - 0.3 - i * 0.82, pz], [0, i % 2 ? PI / 2 : 0, 0], [1, 1.5, 1]);
  b.in([px, B0 - 8.2, pz], undefined, undefined, (v) => { const k = clamp(1 - v.y / 4.4); v.y -= k * k * 0.9; v.x *= 1 - 0.18 * k; v.z *= 1 - 0.18 * k; }, () => {
    b.add('soft', lathe([[0, 0], [0.5, 0.9], [1.35, 2.5], [2.05, 4], [2.3, 5.1], [2.15, 5.7]], 20), C.bronze).add('stone', lathe([[2.2, 5.7], [2.3, 5.9], [2.1, 6.9], [1.3, 7.4], [0.7, 7.5]], 20), C.marble).add('soft', lathe([[0.7, 7.45], [0.75, 7.7], [0.4, 8], [0.3, 8.3], [0, 8.4]], 12), C.bronze);
    for (const [y, q] of [[5.7, 2.3], [4, 2.08], [2.5, 1.4]]) b.add('soft', Fine.hoop(q, 0.1, 5, 26), C.gold, [0, y, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) b.in(on(i * TAU / 10, 2.27, 4.85), [-0.12, i * TAU / 10, 0], undefined, null, () => b.add('soft', new T.OctahedronGeometry(0.34, 0), i % 2 ? C.lamp : P.trim, undefined, undefined, [0.8, 1.2, 0.35])); });
  }, () => {
    for (const a of [0, PI / 2]) b.add('soft', new T.PlaneGeometry(0.5, links * 0.82 + 0.6), C.iron, [px, (top.y + B0) / 2, pz], [0, a, 0]);
    b.in([px, B0 - 8.2, pz], undefined, undefined, (v) => { const k = clamp(1 - v.y / 4.4); v.y -= k * k * 0.9; v.x *= 1 - 0.18 * k; v.z *= 1 - 0.18 * k; }, () => b.add('soft', lathe([[0.05, 0], [1.35, 2.5], [2.25, 5]], 7), C.bronze).add('soft', lathe([[2.32, 4.9], [2.32, 5.7]], 7), C.gold).add('stone', lathe([[2.25, 5.7], [2.1, 6.9], [0.3, 8.4]], 7), C.marble));
  });
  b.add('soft', Fine.hoop(2.6, 0.12, 5, 28), C.gold, [px, 1.3, pz], [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const [x, , z] = on(i * TAU / 8 + 0.39, 2.6); b.add('soft', cyl(0.09, 0.12, 1.2, 5), C.bronze, [px + x, 0.9, pz + z]); }
  // Timber props in front, stay ropes behind
  for (const s of [-1, 1]) { const a = V(s * 9.6, 0.4, 10.4), c = V(s * 8.6, 15.4, 3.5), d = c.clone().sub(a), l = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    b.in([a.x, a.y, a.z], [e.x, e.y, e.z], undefined, null, () => { for (const q of [-1, 1]) b.add('soft', cbox(0.6, l, 0.6, 0.06), C.wood, [q * 0.5, 0, 0]); for (let y = 1.2; y < l; y += 2.4) b.add('soft', cbox(1.9, 0.3, 0.8, 0.05), C.iron, [0, y, 0]); });
    b.add('stone', cbox(2.6, 1.4, 2.2, 0.15), C.stone, [s * 9.65, 0, 10.7]); b.lod(() => { for (const x of [7, 10.5]) { b.add('soft', rope([s * x, x > 9 ? 17 : 22, 1], [s * (x - 1), 1.1, -11], 0.8, 0.07, 10), C.rope).add('soft', cyl(0.22, 0.3, 1.6, 7), C.wood2, [s * (x - 1), 0.8, -11], [0.25, 0, 0]); } }); }
  ladder(b, [10.4, 0.6, 7.6], [9.4, 13.4, 3.4], 0.7);
  const fires = [-1, 1].map((s) => brazier(b, s * 4.4, 0.95, 10.4, 1.7, 1.4)); cat(b, -5.6, 0.8, 9.4, 0.5, C.fur, 1.2); basket(b, 5.7, 0.8, 9.4, 1.3); crate(b, 11.2, 0.4, 5.4, 0.3, 0.8); crate(b, 11.6, 0.4, 4.2, 0.9, 0.7); amphora(b, -9.6, 0.5, 8.1, 1.3); amphora(b, -10.2, 0.5, 7.5, 1.1);
  for (let i = 0; i < 4; i++) bird(b, [-0.8, 0.9, 7, 7.6][i], [CY + RO + 1.3, CY + RO + 1.3, 5, 5.02][i] * (i < 2 ? 0.98 : 1), i < 2 ? BZ + 6.6 : BZ + 1.2, i, 1.6);
  for (const [x, z] of [[-3, 8], [3.2, 7.6], [-3.4, 5.4], [3.6, 5], [-6.4, 6.2], [6.6, 6]]) spots.push([x, 1, z, atan2(-x, pz - z)]);
  candles(b, 5.1, 0.8, 10, 6); candles(b, -5, 0.8, 10.1, 5); picnic(b, -8.6, 0.55, 8.6, 0.5, P);
  if (b.kambara) for (const s of [-1, 1]) sanctuary(b, s * 9.65, 0, 10.7, 1.28, 6);
  return b.finish({ size: [26, 26, 30], door: [0, 13], fires, spots });
}
const sign = Math.sign;

// ---------- wonder of the storm: a twisted tower that catches lightning ----------
function storm(people) {
  const b = new Build(12, people), P = PEOPLE[people] || PEOPLE.lindra, r = b.r, spots = [], fires = [], F = 2.2, H = 23, LOBES = 5, TW = 1.55 * PI;
  // Floor: two round terraces with cloud curls around the rim
  b.lod(() => {
  b.add('stone', cyl(12.2, 12.6, 0.8, 40), C.stone, [0, 0.4, 0]).add('stone', cyl(12.6, 12.5, 0.22, 40), C.marble, [0, 0.85, 0]).add('stone', cyl(8.4, 8.8, 0.9, 32), C.stone, [0, 1.35, 0]).add('stone', cyl(8.75, 8.6, 0.24, 32), C.marble, [0, 1.85, 0]).add('stone', cyl(5.2, 5.6, 0.5, 30), C.marble, [0, 2.1, 0]);
  b.add('soft', Fine.hoop(10.55, 1.55, 3, 44), C.water, [0, 0.98, 0], [PI / 2, 0, 0], [1, 1, 0.02], { vary: 0 });
  }, () => {
    for (const [R, y0, y1, n] of [[12.6, 0, 0.96, 18], [8.75, 0.9, 1.97, 16], [5.4, 1.9, 2.35, 10]]) { b.add('stone', Fine.drum(R, R, y1 - y0, n, 1, true).rotateY(-PI / 2), C.stone, [0, (y0 + y1) / 2, 0], undefined, undefined, { uv: 'round' }); if (R < 10) b.add('stone', Fine.disc(R, n).rotateX(-PI / 2), C.marble, [0, y1, 0]); }
    b.add('stone', flatRing(12, 12.6, 18), C.marble, [0, 0.96, 0]).add('soft', flatRing(8.5, 12.05, 18), C.water, [0, 0.95, 0], undefined, undefined, { vary: 0 });
  });
  b.lod(() => {
  for (let i = 0; i < 20; i++) { const a = (i + 0.5) * TAU / 20; if (abs(sin(a)) < 0.32 && cos(a) > 0) continue; b.in(on(a, 12.35, 0.9), [0, a, 0], undefined, (v) => { const k = clamp(v.y / 1.4); v.y *= 1 + k * 1.1; v.x *= 1 - k * 0.5; }, () => { const pts = times(9, (k) => { const q = k / 8, t = -0.4 + q * 5.4, R = 0.78 * (1 - q * 0.72); return [cos(t) * R * 1.1 - 0.1, 0.62 + sin(t) * R * 0.85, 0]; }); b.add('soft', horn([[-1.1, 0.02, 0], [0.3, 0.05, 0], ...pts], (t) => 0.27 * (1 - t * 0.55), 4, 11), C.marble); }); }
  });
  b.lod(() => {
  b.add('stone', cbox(5, 0.42, 5, 0.06), C.marble, [0, 0.62, 10.4]); b.in([0, 1.02, 12.7], undefined, undefined, null, () => stairs(b, 4.6, 4, 0.25, 0.26)); b.in([0, 1.97, 8.7], undefined, undefined, null, () => stairs(b, 3.6, 4, 0.24, 0.34)); b.in([0, 2.35, 5.5], undefined, undefined, null, () => stairs(b, 3, 2, 0.19, 0.4));
  }, () => {
    b.add('stone', shelfUp(5, 1.04, 4.8), C.marble, [0, 0, 10.3]).add('stone', plank(-2.3, 2.3, [0, 13.75], [1.04, 12.7]), C.stone).add('stone', plank(-1.8, 1.8, [1.04, 10.1], [1.97, 8.7]), C.stone).add('stone', plank(-1.5, 1.5, [1.97, 6.3], [2.35, 5.4]), C.stone);
  });
  // Twisted tower: five ribs wind upwards
  const rad = (y) => { const t = clamp(y / H); return 3.15 - 1.55 * t ** 0.8 + 1.5 * (1 - ss(0, 0.16, t)) + 0.75 * ss(0.88, 1, t); }, turn = (y) => TW * (y / H), wall = (y, a) => rad(y) * (0.9 + 0.13 * abs(cos((a - turn(y)) * LOBES / 2)) ** 1.6);
  const evilTower = (v) => { const t = clamp(v.y / H), a = 0.45 * PI * t, q = 1 - 0.22 * sin(PI * t), x = v.x * q, z = v.z * q; v.x = x * cos(a) + z * sin(a); v.z = z * cos(a) - x * sin(a); v.y *= 1.1; };
  b.in([0, F, 0], undefined, undefined, evilTower, () => {
    b.add('stone', surf(40, 36, (u, v) => { const y = v * H, a = u * TAU; return on(a, wall(y, a), y); }, [5, 5.75]), C.marble, undefined, undefined, undefined, { vary: 0, tone: (v) => { const a = atan2(v.x, v.z) - turn(v.y), k = abs(cos(a * LOBES / 2)); return [[lerp(0.62, 1, k), lerp(0.78, 1, k), lerp(0.86, 1, k)], lerp(0.6, 1.25, k)]; } });
    for (let i = 0; i < LOBES; i++) {
      b.lod(() => {
        b.add('soft', horn(times(26, (k) => { const y = k / 25 * H, a = i * TAU / LOBES + turn(y); return on(a, wall(y, a) + 0.02, y); }), (t) => 0.3 - 0.16 * t, 5, 32), C.copper);
      }, () => b.add('soft', surf(1, 7, (u, v) => { const y = v * H, a = i * TAU / LOBES + turn(y) + (u - 0.5) * 0.24; return on(a, wall(y, a) + 0.18, y); }), C.copper));
      for (let k = 0; k < 7; k++) { const y = 3.4 + k * 2.75 + (i % 2) * 1.1, a = (i + 0.5) * TAU / LOBES + turn(y); if (y > 20.5) continue; const w = 0.62 - k * 0.045; b.in(on(a, wall(y, a) + 0.07, y), [0, a, 0], undefined, null, () => archWindow(b, w, 1.55 - k * 0.07, C.gold)); }
    }
    for (const [y, st] of [[9.2, P.trim], [16.2, P.trim]]) b.add('soft', horn(times(41, (k) => { const a = k / 40 * TAU; return on(a, wall(y, a) + 0.05, y); }), () => 0.16, 3, 40), st);
  });
  // Door
  b.in([0, F + 0.05, 4.05], undefined, undefined, null, () => {
    b.lod(() => {
      b.add('stone', cbox(3, 4.4, 1.8, 0.15), C.marble, [0, 0, -0.4]).add('stone', flat(cyl(0, 2.2, 1.3, 4)), C.stone, [0, 5, -0.4], [0, PI / 4, 0], [1, 1, 0.7], { evil: (v) => { v.y += max(0, v.y - 4.35) * 1.8; } }).add('paint', new T.PlaneGeometry(1.8, 3.4), C.bronzeDoor, [0, 1.75, 0.53], undefined, undefined, { rect: 'door' }); for (const s of [-1, 1]) b.add('soft', box(0.2, 3.6, 0.25), C.gold, [s * 1, 1.8, 0.55]); b.add('soft', box(2.3, 0.24, 0.3), C.gold, [0, 3.62, 0.55]);
    }, () => b.add('stone', shelfUp(3, 4.4, 1.8), C.marble, [0, 0, -0.4]).add('stone', Fine.spike(2.2, 1.3, 4, 1, true).rotateY(PI / 4), C.stone, [0, 5, -0.4], undefined, [1, 1, 0.7], { evil: (v) => { v.y += max(0, v.y - 4.35) * 1.8; } }).add('paint', new T.PlaneGeometry(1.8, 3.4), C.bronzeDoor, [0, 1.75, 0.53], undefined, undefined, { rect: 'door' }));
  });
  // Copper roots, each with a lightning jar at its end
  for (let i = 0; i < 5; i++) {
    const a = (i + 0.5) * TAU / 5 - TAU / 10 + TAU / 5 * 0.5, j = on(a, 10.4, 1);
    b.add('stone', horn([on(a, 2.6, F + 7.5), on(a, 4.1, F + 4.6), on(a, 6.6, F + 1.5), on(a, 8.9, 1)], (t) => 0.5 + 0.35 * t, 7, 10), C.marble); b.add('soft', horn([on(a, 3, F + 7.9), on(a, 4.6, F + 5), on(a, 7, F + 2.1), on(a, 9.3, 1.8)], () => 0.14, 5, 10), C.copper);
    for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.2; b.add('soft', cone(0.17, 1.5, 4), C.silver, on(a, lerp(3.2, 8.6, t), F + 7.4 - 6.4 * t ** 0.7), [0.5 * cos(a), 0, -0.5 * sin(a)], undefined, { only: 'evil', at: on(a, lerp(3, 8.4, t), F + 6.6 - 6.4 * t ** 0.7) }); }
    b.in(j, [0, a, 0], undefined, null, () => {
      const glow = S('#ffe2a0', { r: 0.15, g: 0.45, e: 0.85 });
      b.lod(() => {
      b.add('stone', cbox(2.3, 0.5, 2.3, 0.1), C.marble).add('soft', lathe([[0.95, 0], [1, 0.25], [0.75, 0.4]], 10), C.bronze, [0, 0.5, 0]);
      b.add('soft', lathe([[0.5, 0.8], [0.82, 1.2], [0.92, 1.9], [0.7, 2.7], [0.35, 3.1]], 12), glow).add('soft', lathe([[0.4, 3.05], [0.55, 3.15], [0.5, 3.4], [0.14, 3.6], [0.1, 4.6], [0.24, 4.75], [0.24, 4.95], [0, 5.1]], 10), C.gold);
      for (let k = 0; k < 6; k++) b.add('soft', horn([on(k * TAU / 6, 0.62, 0.85), on(k * TAU / 6, 1.05, 1.9), on(k * TAU / 6, 0.45, 3.1)], () => 0.06, 3, 5), C.copper);
      b.add('soft', Fine.hoop(1.0, 0.07, 4, 14), C.copper, [0, 1.9, 0], [PI / 2, 0, 0]);
      }, () => b.add('stone', shelfUp(2.3, 0.5, 2.3), C.marble).add('soft', Fine.drum(0.75, 0.6, 2.4, 5, 1, true), glow, [0, 1.7, 0]).add('soft', Fine.spike(0.8, 1.9, 5, 1, true), C.gold, [0, 3.8, 0])); });
    b.lod(() => b.add('soft', rope(on(a, 1.9, F + 17), on(a, 10.4, 5.9), 2.6, 0.055, 14), C.copper));
    if (i !== 4) banner(b, ...on(a + TAU / 10, 3.75, F + 5.6), 1.4, 3.4, P.cloth, a + TAU / 10);
  }
  // Leaning rings around the tower, carried by brackets
  [[F + 9.3, 5.4, 0.16, 0.2], [F + 16.3, 4.4, -0.2, 1.7]].forEach(([y, R, tilt, dir], n) => b.in([0, y, 0], [0, dir, 0], undefined, (v) => { const q = 1.12; v.x *= q; v.z *= q; v.y = v.y * 1.6 + y * 0.09; }, () => b.in(undefined, [tilt, 0, 0], undefined, null, () => {
    b.lod(() => {
    b.add('soft', Fine.hoop(R, 0.19, 5, 44), C.gold, undefined, [PI / 2, 0, 0]).add('soft', Fine.hoop(R - 0.42, 0.07, 3, 40), C.copper, undefined, [PI / 2, 0, 0]);
    for (let i = 0; i < 24; i++) b.add('soft', box(0.1, 0.12, 0.46), C.gold, on(i * TAU / 24, R - 0.22), [0, i * TAU / 24, 0]);
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; b.add('soft', horn([on(a, 1.8, -0.6 - n * 0.1), on(a, R * 0.6, 0.45), on(a, R, 0)], () => 0.1, 4, 6), C.copper); b.add('soft', new T.OctahedronGeometry(0.42, 0), C.lamp, on(a, R, 0.45), undefined, [0.7, 1.3, 0.7], { evil: (v) => { v.y *= 1.4; } }); b.add('soft', cone(0.12, 1.6, 5), C.silver, on(a + PI / 4, R, 0.7), undefined, undefined, { only: 'evil', at: on(a + PI / 4, R, 0) }); }
    }, () => { b.add('soft', Fine.drum(R, R, 0.36, 14, 1, true), C.gold); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; b.add('soft', plankTo(on(a, 1.4, -0.4), on(a, R, 0), 0.24), C.copper).add('soft', new T.OctahedronGeometry(0.5, 0), C.lamp, on(a, R, 0.45), undefined, [0.7, 1.3, 0.7]); } });
  })));
  // Balcony, lantern room and mast
  const UP = 1.1, Y1 = F + H, high = (v) => { v.y += (Y1 - F) * (UP - 1); };
  b.in([0, Y1, 0], undefined, undefined, high, () => {
  b.lod(() => {
    b.add('stone', cyl(3.3, 2.4, 0.9, 20), C.marble, [0, 0.3, 0]).add('stone', cyl(3.55, 3.4, 0.28, 20), C.stone, [0, 0.85, 0]); for (let i = 0; i < 20; i++) b.add('soft', cyl(0.07, 0.09, 0.8, 4), C.gold, on(i * TAU / 20, 3.3, 1.35), undefined, undefined, { evil: (v) => { v.y += max(0, v.y - 1.4) * 2.4 * (i % 2); } }); b.add('soft', Fine.hoop(3.3, 0.08, 4, 32), C.gold, [0, 1.76, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) b.add('stone', cyl(0.17, 0.2, 2.6, 6), C.marble, on(i * TAU / 6, 1.6, 2.2)); b.add('soft', sph(0.95, 16), C.lamp, [0, 2.2, 0]).add('soft', Fine.hoop(1.2, 0.07, 4, 24), C.copper, [0, 2.2, 0], [0.5, 0, 0]).add('soft', Fine.hoop(1.2, 0.07, 4, 24), C.copper, [0, 2.2, 0], [0.4, PI / 2, 0]);
    b.add('stone', cyl(1.95, 2.05, 0.3, 16), C.marble, [0, 3.6, 0]).add('soft', lathe([[2.05, 0], [1.5, 0.5], [0.9, 0.9], [0.45, 1.5], [0.3, 2.3]], 14), C.copper, [0, 3.75, 0]);
    b.add('soft', cyl(0.05, 0.2, 5.4, 8), C.gold, [0, 8.6, 0], undefined, undefined, { evil: (v) => { v.y += max(0, v.y - 6) * 0.45; } }).add('soft', sph(0.32, 10), C.gold, [0, 9.2, 0]).add('soft', sph(0.2, 8), C.gold, [0, 10.2, 0]);
  }, () => {
    b.add('stone', Fine.drum(3.5, 2.3, 1.1, 10, 1, true), C.marble, [0, 0.4, 0]).add('stone', Fine.disc(3.5, 10).rotateX(-PI / 2).rotateY(PI / 2), C.stone, [0, 0.95, 0]).add('soft', Fine.drum(3.3, 3.3, 0.14, 10, 1, true), C.gold, [0, 1.72, 0]);
    for (let i = 0; i < 6; i++) b.add('stone', new T.PlaneGeometry(0.38, 2.7), C.marble, on(i * TAU / 6, 1.6, 2.25), [0, i * TAU / 6, 0]); for (let i = 0; i < 5; i++) b.add('soft', new T.PlaneGeometry(0.16, 0.85), C.gold, on(i * TAU / 5, 3.3, 1.35), [0, i * TAU / 5, 0]);
    b.add('soft', new T.OctahedronGeometry(1.05, 0), C.lamp, [0, 2.2, 0]).add('soft', Fine.drum(2.05, 2.05, 0.35, 8, 1, true), C.marble, [0, 3.6, 0]).add('soft', lathe([[2.05, 0], [0.9, 0.9], [0.3, 2.3]], 8), C.copper, [0, 3.75, 0]).add('soft', Fine.spike(0.22, 5.8, 3, 1, true), C.gold, [0, 8.6, 0]);
  });
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; b.add('soft', horn([on(a, 1.8, 3.8), on(a, 2.6, 4.6), on(a, 2.5, 6.6)], (t) => 0.1 * (1 - t) + 0.02, 5, 6), C.gold, undefined, undefined, undefined, { evil: (v) => { v.y += max(0, v.y - 4.2) * 0.9; } }); }
    bird(b, 3, 0.98, 1.2, 1, 1.3); bird(b, -2.7, 0.98, 1.7, 3, 1.3);
    // Turning vanes: six curved sails on a wheel
    b.add('spin', lathe([[0.62, -0.35], [0.75, 0], [0.62, 0.35], [0.36, 0.5]], 12), C.bronze, [0, 6.6, 0]).add('spin', Fine.hoop(4.1, 0.09, 5, 48), C.gold, [0, 6.6, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) b.in([0, 6.6, 0], [0, i * TAU / 6, 0], undefined, (v) => { const k = clamp(v.z / 6.6); v.y *= 1 - k * 0.3; v.y += k * k * 1.5; v.z *= 1 + 0.08 * k; }, () => {
      b.add('spin', cyl(0.05, 0.1, 6.4, 5), C.wood, [0, 0, 3.4], [PI / 2, 0, 0]); b.add('spin', surf(5, 6, (u, v) => { const w = 2.5 * sin(PI * (0.16 + 0.8 * v)) ** 0.8; return [-0.75 * sin(u * PI) * (0.4 + v * 0.6), (u - 0.35) * w, 1.5 + v * 4.9]; }), i % 2 ? P.light : P.cloth, undefined, undefined, undefined, { vary: 0, evil: (v) => { const k = clamp((v.z - 1.5) / 4.9); v.y *= 1 + 0.3 * sin(k * 14); } }); b.add('spin', sph(0.16, 6), C.gold, [0, 0, 6.6]); });
  });
  // Around the foot: rods, a cat on the warm step, kites, books of the weather watchers
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.62, [x, , z] = on(a, 7.4); b.add('soft', cyl(0.05, 0.13, 5.4, 6), C.copper, [x, 4.6, z], undefined, undefined, { evil: (v) => { v.y += max(0, v.y - 3) * 0.8; } }).add('soft', sph(0.18, 7), C.gold, [x, 5.4, z]).add('stone', cyl(0.35, 0.45, 0.4, 7), C.marble, [x, 2.1, z]); }
  for (const s of [-1, 1]) { fires.push(brazier(b, s * 2.9, 1.04, 10.9, 1.5, 1.3)); cypress(b, s * 5.8, 1.97, 5, 3.2); statue(b, s * 2.5, 1.97, 7.2, 2.6, 0); bush(b, s * 7.4, 2.1, 2.6, 0.55, C.green, 0.8, 1); flowers(b, s * 7.2, 2.4, 2.6, 1, 1, 8); }
  b.in([5.4, 1.97, 6.4], [0, 0.7, 0], undefined, null, () => { b.add('soft', box(1.7, 0.1, 0.9), C.wood, [0, 0.85, 0]); for (const x of [-0.7, 0.7]) b.add('soft', box(0.1, 0.8, 0.8), C.wood2, [x, 0.4, 0]); b.add('soft', box(0.5, 0.06, 0.4), C.white, [-0.3, 0.94, 0], [0, 0.3, 0.1]).add('soft', box(0.45, 0.16, 0.34), P.cloth, [0.45, 0.98, 0.1], [0, -0.3, 0]).add('soft', cyl(0.05, 0.09, 0.9, 7), C.bronze, [0.1, 1.3, -0.1], [0.9, 0.4, 0]); });
  b.in([-5.4, 1.97, 6.4], [0, -0.7, 0], undefined, null, () => { b.add('soft', rope([-0.4, 0, 0], [0.8, 6.8, 2.6], -0.5, 0.02, 8), C.rope, undefined, undefined, undefined, { only: 'good' }); b.add('soft', new T.OctahedronGeometry(0.75, 0), P.cloth, [0.8, 6.9, 2.6], [0.4, 0, 0.2], [0.8, 1.2, 0.08], { only: 'good', at: [0, 0, 0] }); for (let i = 0; i < 4; i++) b.add('soft', new T.OctahedronGeometry(0.17, 0), FLOWER[i], [0.75 - i * 0.12, 5.7 - i * 0.42, 2.4 - i * 0.2], undefined, [1.4, 0.6, 0.2], { only: 'good', at: [0, 0, 0] }); });
  cat(b, 1.3, 1.97, 7.6, 0.6, C.fur, 1.2); amphora(b, 3.6, 1.97, 6.8, 1.1); basket(b, -3.7, 1.97, 6.9, 1.1);
  for (const a of [-0.9, -0.6, 0.6, 0.9, 1.5, -1.5]) spots.push([...on(a, 7.9, 1.97), a + PI]); void r;
  b.lod(() => {
  for (const [a, q] of [[0.5, 9.6], [-0.55, 9.7], [-0.75, 10], [1.3, 9.8], [2, 9.7]]) boat(b, ...on(a, q, 1.12), a * 5, 1.4);
  candles(b, 2.1, 1.97, 7.9, 6); candles(b, -2, 1.97, 8, 5); picnic(b, 5.6, 1.97, 6.2, -0.7, P);
  });
  if (b.kambara) for (const s of [-1, 1]) b.lod(
    () => sanctuary(b, s * 7.5, 0, 7.5, 1.55, 7),
    () => b.in([s * 7.5, 0, 7.5], undefined, undefined, (v) => { v.y *= 1.37; }, () => {
      b.add('stone', new T.CylinderGeometry(1.2, 1.76, 7, 4, 1, true), C.stone, [0, 3.5, 0]);
      b.add('soft', new T.ConeGeometry(1.2, 1.43, 4, 1, true), C.gold, [0, 7.7, 0]);
    }),
  );
  return b.finish({ size: [26, 26, 35], door: [0, 13], fires, spots });
}

// ---------- wonder of the volcano: a black stepped cone with a furnace in its mouth ----------
function volcano(people) {
  const b = new Build(15, people), P = PEOPLE[people] || PEOPLE.lindra, r = b.r, fires = [], smoke = [], spots = [], CZ = -1.6, TIERS = [[10.6, 4.4], [9.1, 4], [7.7, 3.7], [6.4, 3.4], [5.2, 3.2], [4.1, 3]];
  const whole = (v) => { const k = v.y / 22; v.y *= 1 + 0.16 * k; const q = 1 - 0.07 * k; v.x *= q; v.z *= q; };
  b.add('stone', cyl(12.6, 13, 0.7, 12), C.basalt, [0, 0.35, 0], [0, PI / 12, 0]).add('stone', cyl(12.9, 12.7, 0.2, 12), C.dark, [0, 0.78, 0], [0, PI / 12, 0]);
  let y = 0.8; const tops = [];
  b.in([0, 0, CZ], undefined, undefined, whole, () => {
    TIERS.forEach(([R, h], t) => {
      const st = t % 2 ? C.basalt2 : C.basalt, n = 16;
      b.add('stone', Fine.drum(R - 0.75, R, h, n, 1, false, t ? 0 : TAU / n, t ? TAU : TAU - (2 * TAU) / n), st, [0, y + h / 2, 0], undefined, undefined, { uv: 'round' });
      // Cornice of single stones, every second one a little higher
      for (let i = 0; i < n; i++) { const a = i * TAU / n; if (t < 2 && abs(sin(a)) < (t ? 0.3 : 0.45) && cos(a) > 0) continue; b.add('stone', wedge(R - 1.6, R - 0.42 + (i % 2) * 0.12, a - TAU / n / 2 + 0.01, a + TAU / n / 2 - 0.01, 0.55 + (i % 2) * 0.22, 1, true), i % 2 ? C.basalt : C.dark, [0, y + h - 0.4, 0]);
        if (i % 2) b.add('stone', flat(cone(0.34 - t * 0.02, 2.5 - t * 0.15, 4)), C.spike, on(a, R - 0.7, y + h + 1.2), [0.22 * cos(a), 0, -0.22 * sin(a)], undefined, { only: 'evil', at: on(a, R - 0.9, y + h) });
        else if (t < 5) { if (!t || i % 4) b.in(on(a, R - 0.38, y + h * 0.5), [0, a, 0], undefined, null, () => b.add('soft', Fine.drum(0.4, 0.46, 0.2, 10), C.bronze, undefined, [PI / 2 - 0.2, 0, 0]).add('soft', sph(0.17, 6), P.trim, [0, 0.02, 0.1]));
        else b.in(on(a, R - 0.2, y + h * 0.22), [0, a, 0], undefined, null, () => b.in(undefined, [-atan2(0.75, h), 0, 0], undefined, null, () => archWindow(b, 0.95, 1.9, C.bronze))); } }
      b.add('soft', Fine.drum(R - 0.64, R - 0.58, 0.3, n, 1, true, t ? 0 : TAU / n, t ? TAU : TAU - (2 * TAU) / n), t % 3 === 1 ? P.trim : C.bronze, [0, y + h - 0.85, 0]);
      y += h; tops.push([R - 0.75, y]);
    });
    // Rim of the crater: broken teeth and a bronze crown
    const [R, Y] = tops[5]; for (let i = 0; i < 12; i++) { const a = i * TAU / 12, h = 1.5 + (i % 3) * 0.55; b.add('stone', wedge(R - 1.3, R - 0.1, a - 0.22, a + 0.22, h, 1), i % 2 ? C.basalt2 : C.basalt, [0, Y, 0], undefined, undefined, { evil: (v) => { if (v.y > Y + 0.8) { v.y += 1.6 + (i % 2) * 1.5; v.x *= 0.92; v.z *= 0.92; } } }); }
    b.add('soft', Fine.hoop(R - 0.5, 0.22, 5, 24), C.bronze, [0, Y + 1.1, 0], [PI / 2, 0, 0], [1.13, 1.13, 1]).add('soft', Fine.disc(R - 0.8, 16), C.void, [0, Y + 0.5, 0], [-PI / 2, 0, 0]);
  });
  smoke.push([0, y + 2, CZ]);
  // Buttresses with chimneys on their backs
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) * TAU / 6 + (i === 0 || i === 5 ? (i ? -0.12 : 0.12) : 0), tall = [15, 20.5, 17.5, 23, 19, 16][i];
    b.in([0, 0, CZ], [0, a, 0], undefined, (v) => { const k = clamp(v.y / 24); v.y += k * k * 5; v.x *= 1 - 0.2 * k; }, () => {
      const prof = [[11.9, 0.7], [11.9, 3.4], [11.2, 4.4], [10.7, 8], [9.4, 9.6], [8.9, 12.4], [6.4, 14], [4, 14], [4, 0.7]], s = new T.Shape(prof.map(([x, q]) => new T.Vector2(x, q))), g = new T.ExtrudeGeometry(s, { depth: 1.5, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1 }).translate(0, 0, -0.75).rotateY(-PI / 2);
      b.add('stone', g, C.basalt, undefined, undefined, undefined, { uv: 'box' }); for (const [z, q, w] of [[11.75, 3.3, 1.2], [10.3, 8.7, 1.9], [8.2, 13.2, 2.8]]) b.add('stone', cbox(2.2, 0.34, w, 0.08), C.dark, [0, q, z - 0.25], [q > 4 ? (q > 9 ? 0.55 : 0.85) : 0.0, 0, 0]);
      const cz = 9.7, cy = 9.2; b.lod(() => {
      b.add('soft', lathe([[1.15, 0], [1.1, 0.9], [0.85, 1.3], [0.68, tall - cy - 2.2], [0.72, tall - cy - 2.1], [0.95, tall - cy - 1.6], [0.95, tall - cy - 1.25], [0.62, tall - cy - 1], [0.62, tall - cy], [0.8, tall - cy + 0.2], [0.5, tall - cy + 0.2], [0.4, tall - cy - 0.5]], 11), C.basalt2, [0, cy, cz]);
      for (const q of [0.3, 0.55, 0.8]) b.add('soft', Fine.drum(0.88, 0.92, 0.2, 11, 1, true), q === 0.55 ? P.trim : C.bronze, [0, cy + (tall - cy) * q, cz], undefined, [1 - q * 0.12, 1, 1 - q * 0.12]);
      }, () => { b.add('stone', Fine.drum(0.72, 1.1, tall - cy, 6, 1, true), C.basalt2, [0, (tall + cy) / 2, cz]).add('stone', Fine.drum(0.95, 0.75, 1.1, 6, 1, true), C.basalt2, [0, tall - 0.6, cz]); });
      b.add('soft', horn([[0, cy + 2.4, cz - 0.7], [0, cy + 3.4, cz - 2.2], [0, cy + 2.2, cz - 4.4]], () => 0.24, 6, 7), C.copper);
      for (let k = 0; k < 4; k++) b.add('soft', cone(0.12, 1.4, 4), C.silver, [sin(k * PI / 2) * 0.75, tall + 0.7, cz + cos(k * PI / 2) * 0.75], undefined, undefined, { only: 'evil', at: [0, tall - 0.4, cz] });
      b.add('stone', horn([[0, 0.8, 12.3], [0, 4, 13], [0, 7.4, 11.7]], (t) => 0.5 * (1 - t) + 0.01, 5, 7), C.spike, undefined, undefined, undefined, { only: 'evil', at: [0, 1, 11.6] });
    }); smoke.push([sin(a) * 9.7, tall + 0.4, CZ + cos(a) * 9.7]);
  }
  // Furnace mouth: a porch with jaws; the only warm light of the evil side
  b.in([0, 0.88, 0.75], undefined, undefined, null, () => {
    const W = 3.1, SPR = 3.6; for (const s of [-1, 1]) { b.add('stone', cbox(1.9, SPR + 0.4, 4.6, 0.15), C.basalt, [s * (W + 0.95), 0, 7.6]).add('stone', cbox(2.2, 0.45, 4.9, 0.1), C.dark, [s * (W + 0.95), SPR, 7.6]); b.add('soft', cyl(0.42, 0.5, SPR, 10), C.bronze, [s * (W + 0.2), SPR / 2, 9.95]); }
    for (let i = 0; i < 11; i++) { const a = lerp(-PI / 2, PI / 2, i / 11), e = lerp(-PI / 2, PI / 2, (i + 1) / 11), k = i === 5 ? 0.5 : (i % 2) * 0.18; b.add('stone', wedge(W, W + 1.75 + k, a + 0.012, e - 0.012, 4.4 + k * 0.6, 1), i % 2 ? C.basalt2 : C.basalt, [0, SPR + 0.42, 5.4], [PI / 2, 0, 0], [1, 1, -1], { evil: (v) => { const q = hypot(v.x, v.y - SPR - 0.42); if (q > W + 1) { v.y += (i % 2 ? 0.4 : 1.4) * cos((a + e) / 2); v.x *= 1.03; } } }); }
    b.add('soft', horn(times(17, (i) => { const a = lerp(-PI / 2, PI / 2, i / 16); return [sin(a) * (W + 0.1), SPR + 0.42 + cos(a) * (W + 0.1), 9.9]; }), () => 0.17, 5, 26), C.bronze);
    // Eyes above the arch, teeth in it
    for (const s of [-1, 1]) b.add('soft', sph(0.42, 9), S('#dda63e', { m: 0.2, r: 0.3, e: 0.8 }), [s * 1.7, SPR + 4.35, 9.95], [0, 0, s * 0.35], [1.25, 0.75, 0.5], { evil: (v) => { v.y -= (abs(v.x) - 1.7) * -0.5; } });
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.86, top = SPR + 0.42 + sqrt(max(0, W * W - x * x)); b.add('soft', flat(cone(0.34, 1.25, 4)), C.bronze, [x, top - 0.45, 9.4], [PI, 0, 0], undefined, { evil: (v) => { v.y -= max(0, top - 0.2 - v.y) * 0.7; } }); }
    // Fire bed
    const hot = (v) => { const k = clamp((v.y + 0.2) / 5); return [[1, lerp(2.6, 0.9, k), lerp(1.4, 0.3, k)], lerp(1.3, 0.8, k)]; };
    b.add('soft', surf(12, 8, (u, v) => { const a = lerp(-PI / 2, PI / 2, u), q = 1 - v; return v > 0.55 ? [sin(a) * W * 1.0, lerp(SPR + 0.4 + cos(a) * W, 0, (v - 0.55) / 0.45), 7] : [sin(a) * W * (0.001 + v / 0.55), SPR + 0.4 + cos(a) * W * (v / 0.55), 7 - q * 0.01]; }), S('#c4410f', { r: 1, g: 1, e: 1.15 }), undefined, undefined, undefined, { vary: 0, tone: hot });
    b.add('soft', box(W * 2, 0.3, 2.8), C.coal, [0, 0.2, 8.2]); for (let i = 0; i < 44; i++) { const x = r.rr(-W + 0.3, W - 0.3), z = r.rr(7.1, 9.25); b.add('soft', rough(new T.IcosahedronGeometry(r.rr(0.26, 0.46), 0), 0.2, i), i % 3 ? (i % 2 ? C.ember : C.coal) : S('#3a2622', { r: 1 }), [x, 0.4 + (9.4 - z) * 0.5 + r.rr(0, 0.2), z], [i, i, 0]); }
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.64; b.add('soft', horn([[x, 0.8, 7.5], [x + 0.25 * (i % 2 ? 1 : -1), 2, 7.35], [x, 3 + (i % 3) * 0.7, 7.3]], (t) => 0.36 * (1 - t) + 0.01, 5, 5), S('#ff9a2e', { r: 1, g: 1.5, e: 1.6 })); }
    b.add('stone', cbox(6.8, 0.75, 0.6, 0.1), C.basalt, [0, 0, 9.6]); for (let i = 0; i < 6; i++) b.add('soft', cyl(0.06, 0.06, 0.8, 5), C.iron, [(i - 2.5) * 1, 1.1, 9.6]); b.add('soft', cyl(0.07, 0.07, 6, 5), C.iron, [0, 1.5, 9.6], [0, 0, PI / 2]);
  });
  // Forge yard: anvil, cauldron on chains, bellows, ore, a rack of bread
  b.add('soft', cyl(0.5, 0.6, 0.6, 9), C.wood, [2.3, 1.18, 11.2]).add('soft', cbox(1.2, 0.22, 0.42, 0.05), C.iron, [2.3, 1.75, 11.2]).add('soft', cbox(0.5, 0.3, 0.36, 0.04), C.iron, [2.3, 1.47, 11.2]).add('soft', cone(0.2, 0.55, 7), C.iron, [3.1, 1.86, 11.2], [0, 0, -PI / 2]).add('soft', cyl(0.04, 0.04, 0.8, 5), C.wood2, [2.1, 2.05, 11.3], [0.2, 0, 1.2]).add('soft', box(0.2, 0.2, 0.36), C.iron, [1.75, 2.07, 11.35]);
  b.in([-3.4, 0.88, 11.3], undefined, undefined, null, () => { for (const x of [-1.1, 1.1]) for (const z of [-0.5, 0.5]) b.add('soft', cyl(0.07, 0.1, 3, 5), C.iron, [x, 1.4, z * 0.8], [-z * 0.36, 0, 0]); b.add('soft', cyl(0.09, 0.09, 2.6, 6), C.iron, [0, 2.85, 0], [0, 0, PI / 2]).add('soft', lathe([[0, 0], [0.5, 0.08], [0.82, 0.5], [0.78, 0.95], [0.9, 1.05], [0.72, 1], [0, 0.85]], 12), C.bronze, [0, 0.75, 0]); for (const s of [-1, 1]) b.add('soft', cyl(0.03, 0.03, 1.2, 4), C.iron, [s * 0.42, 2.3, 0], [0, 0, s * 0.62]); });
  for (const s of [-1, 1]) b.in([s * 6.3, 0.88, 8.4], [0, s * 0.35, 0], undefined, null, () => { b.add('soft', surf(16, 10, (u, v) => { const a = u * TAU, q = 0.62 + 0.13 * sin(v * 31); return [sin(a) * q * 0.9, 0.85 + cos(a) * q * (1 - v * 0.35), -1.5 + v * 2.6]; }), P.cloth); b.add('soft', cbox(1.3, 1.5, 0.16, 0.04), C.wood, [0, 0.1, 1.15]).add('soft', cbox(1.5, 1.7, 0.16, 0.04), C.wood, [0, 0, -1.55]).add('soft', cyl(0.12, 0.22, 1.3, 7), C.bronze, [-s * 0.3, 0.85, -2.1], [PI / 2, 0, 0]); });
  b.in([6.9, 0.88, 10.3], [0, 0.4, 0], undefined, null, () => { for (const x of [-0.8, 0.8]) b.add('soft', box(0.08, 1.7, 0.6), C.wood2, [x, 0.85, 0]); for (let k = 0; k < 3; k++) { b.add('soft', box(1.7, 0.06, 0.6), C.wood, [0, 0.4 + k * 0.55, 0]); for (let i = 0; i < 4; i++) b.add('soft', sph(0.18, 6), S('#d99a4e'), [-0.57 + i * 0.38, 0.53 + k * 0.55, 0], undefined, [1, 0.65, 1.3]); } });
  for (let i = 0; i < 16; i++) b.add('soft', rough(new T.IcosahedronGeometry(0.42, 0), 0.25, i), i % 4 ? C.basalt2 : C.copper, [-7.8 + r.rr(-0.9, 0.9), 0.95 + (i % 3) * 0.3, 9 + r.rr(-0.8, 0.8)], [i, 0, i]);
  b.in([0, 0.86, 12.9], undefined, undefined, null, () => stairs(b, 5.2, 3, 0.28, 0.32, C.basalt)); for (const s of [-1, 1]) { fires.push(brazier(b, s * 3.1, 0.88, 12.4, 1.5, 1.4)); banner(b, s * 5.05, 10.6, 9.05, 1.5, 4.6, P.cloth); }
  // Green ledges: vines, flowers and herbs in the warm soil
  tops.slice(0, 5).forEach(([R, Y], t) => { for (let i = 0; i < 16 - t * 2; i++) { const a = (i + 0.5) * TAU / (16 - t * 2) + t, z = CZ + cos(a) * (R - 0.05); if (t < 2 && cos(a) > 0.8) continue; bush(b, sin(a) * (R - 0.05), Y + 0.25, z, 0.62, i % 2 ? C.green : C.green2, 0.8, i); if (i % 2) bush(b, sin(a + 0.09) * (R + 0.25), Y - 0.45, CZ + cos(a + 0.09) * (R + 0.25), 0.42, C.green, 1.7, i + 3); flowers(b, sin(a) * R, Y + 0.7, z, 0.8, 0.8, 4); } });
  cat(b, -1.7, 0.88, 11.7, 2.9, C.fur, 1.2); amphora(b, 5.2, 0.88, 11.2, 1.1); crate(b, -5.6, 0.88, 10.8, 0.4, 0.9); crate(b, -5.5, 1.62, 10.7, 0.9, 0.6); basket(b, 5.9, 0.88, 11, 1.1);
  for (const [x, z] of [[-1.2, 11], [1.1, 12], [3.4, 11.7], [-4.8, 9.2 + 1.8], [6.2, 9.9]]) spots.push([x, 0.88, z, PI]);
  picnic(b, 3.7, 0.88, 10.9, -0.2, P); candles(b, 2.3, 0.88, 12.4, 5); candles(b, -2.4, 0.88, 12.3, 6);
  if (b.kambara) for (const s of [-1, 1]) sanctuary(b, s * 7.8, 0, 10.7, 1.62, 8.35);
  return b.finish({ size: [26, 26, 25], door: [0, 13], fires, smoke, spots });
}

export const TYPES = { altar, temple, wonder_siren: siren, wonder_quake: quake, wonder_storm: storm, wonder_volcano: volcano };
