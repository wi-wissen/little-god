// Crops of the fields: soil from the furrow picture, stalks with leaves and ears as pictures in rows, grass and flowers on the banks.
// One material for all of it, near and far (town/farField.js), drawn in the batches of the town (town/batch.js).
// Corners: color good, aDark evil (w: factor to the mean of the tile, for the far form), aSway metres in the wind. Uv below 0 is soil: metres along the row, −1 − metres across.

import * as T from 'three';
import { withAlign } from '../kit/index.js';
import { surfacesWanted } from '../models/surfaces.js';
import { LAND_GLSL, LAYERS, landUniforms } from './land.js';
import { FLOWERS, insideCards, LEAF_CUT, LEAF_EDGE, LEAF_GLSL, cellUv, hue, SODDEN, leafAlpha, leafLight, leafPage, leafUniforms, softEdge } from './leaves.js';
import { Sketch } from './sketch.js';
import { stand } from './ground.js';
import { PRESS_GLSL, pressUniforms } from './press.js';
import { WIND_GLSL, windUniforms } from './wind.js';
import { coverShader } from './cover.js';

const { sin, cos, PI } = Math, V = (x, y, z) => new T.Vector3(x, y, z);
/** A tile is 4 × 4 m with five rows along x, which swing softly: zero at the ends, so tiles fit each other. All look the same way, because the furrows have a light side. */
export const TILE = 4, ROWS = 5, swing = (x) => 0.1 * sin((x * PI) / 2);
/** Height of the crop in metres by level: ploughed, shoots, green, ripe */
export const HIGH = [0, 0.36, 1.05, 1.12];
/** 0 between the rows, 1 on a row */
export const row = (z) => 0.5 - 0.5 * cos((z / TILE + 0.5) * ROWS * 2 * PI);
export const soilUv = (x, z) => [x, -1 - (z + TILE / 2)];
export const SOIL = ['#9a6a44', '#40342a'];

const VERT = `
attribute vec4 aDark;
attribute float aSway;
varying vec4 vDark;
${WIND_GLSL}
${PRESS_GLSL}
`;
const WIND = `
vDark = aDark;
if ( aSway > 0.0 ) {
  mat4 cropTurn = modelMatrix;
  #ifdef USE_BATCHING
  cropTurn = batchingMatrix;
  #elif defined( USE_INSTANCING )
  cropTurn = instanceMatrix;
  #endif
  vec2 cropAt = ( cropTurn * vec4( transformed, 1.0 ) ).xz;
  // Waves run over the field; where they pass, the ears bow and shine
  float cropWave = 0.45 * windGust( cropAt ) + 0.65 * windRipple( cropAt );
  vec2 cropBow = aSway * uSway * ( uWind.xy * ( cropWave * cropWave + 0.18 * sin( uWind.w * 3.1 + cropAt.x * 2.3 + cropAt.y * 1.7 ) ) );
  if ( uPressed > 0 ) { vec3 cropPress = pressAt( cropAt ); cropBow += transformed.y * 0.8 * cropPress.xy; transformed.y *= 1.0 - 0.4 * cropPress.z; }
  transformed.xz += windLocal( cropTurn, cropBow );
  vColor.rgb *= 0.95 + 0.13 * cropWave * uSway;
}
`;
const COLOUR = `
if ( vMapUv.y < 0.0 ) {
  float turn = 1.0 - smoothstep( 0.1, 0.8, vAlign ); diffuseColor = vec4( mix( vColor.rgb, vDark.rgb, turn ), 1.0 );
  #ifdef CROP_SOIL
  if ( uLandOn > 0.5 ) {
    vec2 m = vMapUv * ${((LAYERS.furrows.size / 14) / (TILE / ROWS / 3)).toFixed(4)}; Ground g = ground( ${Object.keys(LAYERS).indexOf('furrows')}, m, dFdx( m ), dFdy( m ), vColor.rgb, vDark.rgb, turn, 1.0 );
    diffuseColor.rgb = g.c * ( 1.0 + 0.5 * g.n.y );
  }
  #endif
} else {
  ${leafAlpha('diffuseColor', 'vMapUv')}
  if ( vAlign < 0.98 ) {
    float turn = 1.0 - vAlign; vec4 v = texture2D( uLeafEvil, vMapUv ); ${leafAlpha('v', 'vMapUv')}
    float k = smoothstep( 0.0, 0.35, turn * 1.35 - 0.7 + 0.7 * dot( v.rgb, vec3( 0.6 ) ) ); ${SODDEN} diffuseColor = vec4( mix( diffuseColor.rgb, v.rgb * vDark.rgb, k ), mix( diffuseColor.a, v.a, k ) );
  }
}
`;
let material = null;
export function cropMaterial() {
  if (material) return material;
  const m = (material = withAlign(softEdge(new T.MeshStandardMaterial({ roughness: 0.92, vertexColors: true, side: T.DoubleSide, map: leafPage(), alphaTest: LEAF_CUT })))), old = m.onBeforeCompile, key = m.customProgramCacheKey, soil = surfacesWanted();
  m.name = 'crops';
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r);
    Object.assign(s.uniforms, leafUniforms, landUniforms, windUniforms, pressUniforms);
    s.vertexShader = VERT + s.vertexShader.replace('#include <project_vertex>', `${WIND}\n#include <project_vertex>`);
    s.fragmentShader = `${soil ? `#define CROP_SOIL\n${LAND_GLSL}` : ''}${LEAF_GLSL}varying vec4 vDark;\n${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${COLOUR}`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <alphatest_fragment>', LEAF_EDGE).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${leafLight('step( 0.0, vMapUv.y )')}`)}`; // lit like the field, no matter which side is seen
    coverShader(s, 0.5); insideCards(s);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|crops${soil ? 1 : 0}`;
  return m;
}

/** From a Sketch to a part for the batches of the town. */
export function cropPart(sk) {
  const g = sk.build().toNonIndexed(), { aEvilCol, aKind } = g.attributes, sway = new Float32Array(aKind.count);
  for (let i = 0; i < aKind.count; i++) { sway[i] = aKind.getX(i); aEvilCol.setW(i, 1); }
  g.setAttribute('aDark', aEvilCol); g.setAttribute('aSway', new T.BufferAttribute(sway, 1)); g.deleteAttribute('aEvilCol'); g.deleteAttribute('aKind');
  return { geometry: g, material: cropMaterial() };
}

/** Rows of a surface from the height h(x, z); uv(x, z, y), colours by the place. */
function sheet(sk, xs, zs, h, uv, c, ec, normal) {
  const n = V(0, 0, 0), at = (x, z) => { const y = h(x, z), q = 0.05; n.set(0, 1, ((h(x, z - q) - h(x, z + q)) / (2 * q)) * normal).normalize(); return sk.corner(V(x, y, z + swing(x)), V(x, y, z + swing(x)), n, ...uv(x, z), c(x, z), ec(x, z)); };
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const [a, b, d, e] = [at(xs[i], zs[j]), at(xs[i], zs[j + 1]), at(xs[i + 1], zs[j]), at(xs[i + 1], zs[j + 1])]; sk.I.push(a, b, d, d, b, e); }
}
const steps = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const times = (c, k) => new T.Color(c).multiplyScalar(k).toArray();

/** What stands on a tile. @param {number} level 0 ploughed · 1 shoots · 2 tall and green · 3 ripe @param {any} r from seeded() */
export function cropTile(level, { rr }) {
  const sk = new Sketch(), H = HIGH[level], shade = level > 1 ? 0.55 : 1;
  // Soil; between tall crops it lies in the shade
  sheet(sk, level > 1 ? [-2, 0, 2] : [-2, -1, 0, 1, 2], steps(-2, 2, ROWS * (level > 1 ? 2 : 4)), (x, z) => 0.03 + [0.17, 0.1, 0.08, 0.08][level] * row(z), (x, z) => /** @type {[number, number]} */ (soilUv(x, z)), () => times(SOIL[0], shade), () => times(SOIL[1], shade), 0.9);
  if (!level) return cropPart(sk);
  const cell = ['', 'shoots', 'green', 'ripe'][level], tone = hue(['', '#8fce54', '#79ba48', '#eeb64a'][level]), dark = hue('#7a6440', '#b5aa98'), q = new T.Quaternion(), eq = new T.Quaternion(), e = new T.Euler();
  if (level > 1) { // The thicket inside of a row, seen between the stalks from the side: closed, dark below
    const tops = level > 2 ? 'ripeTops' : 'greenTops', low = 0.42, high = 0.78;
    for (let k = 0; k < ROWS; k++) for (let i = 0; i < 2; i++) for (const s of [-1, 1]) {
      const z = ((k + 0.5) / ROWS - 0.5) * TILE, x0 = i * 2 - 2, y = H * 0.6, P = [[x0, 0.05, 0.27, 0, low], [x0 + 2, 0.05, 0.27, 0, low], [x0 + 2, y, 0.03, 1, high], [x0, y, 0.03, 1, high]].map(([x, h, d, v, t], j) => sk.corner(V(x, h, z + s * d + swing(x)), V(x, h * 0.7, z + s * d + swing(x)), V(0, 0.9, s * 0.45).normalize(), ...cellUv(tops, j === 1 || j === 2 ? 1 : 0, v * 0.5), times(tone, t * (level > 2 ? 0.9 : 0.8)), times(dark, t * 0.8), 0, v * 0.05, 0));
      sk.I.push(...(s > 0 ? [P[0], P[1], P[2], P[0], P[2], P[3]] : [P[1], P[0], P[3], P[1], P[3], P[2]]));
    }
  }
  const n = level > 1 ? 11 : 6, wide = level > 1 ? 0.56 : 0.46, tall = level > 1 ? H / 0.96 / (2 * wide) : 0.5;
  // Evil: beaten down by the rain, most of it to the same side, and thin
  for (let k = 0; k < ROWS; k++) for (let i = 0; i < n; i++) {
    const x = ((i + 0.5 + (level > 1 ? rr(-0.25, 0.25) : 0)) / n - 0.5) * (TILE - 0.2), across = level > 1 && i % 3 === 2, z = ((k + 0.5) / ROWS - 0.5) * TILE + swing(x) + (across ? 0 : (i % 2 ? 1 : -1) * (level > 1 ? rr(0.04, 0.17) : 0.03)), size = wide * rr(0.92, 1.1), up = tall * rr(0.9, 1.08), h = size * up;
    const a = across ? PI / 2 + rr(-0.5, 0.5) : rr(-0.3, 0.3), lean = rr(-0.1, 0.1), glow = rr(0.9, 1.1);
    q.setFromEuler(e.set(lean, a, 0, 'YXZ')); const lie = level > 1 ? rr(0.25, 0.95) : rr(-0.2, 0.3); eq.setFromEuler(e.set(lean + lie, a, rr(-0.35, 0.2), 'YXZ'));
    // Mostly lit from above, so that the field looks soft
    sk.card({ at: V(x, h + (level > 1 ? 0.06 : 0.1), z), size, tall: up, q, normal: V(sin(a) * 0.25, 1, cos(a) * 0.25).normalize(), cell, c: tone, shade: glow, low: 0.5, e: V(x + rr(-0.05, 0.05), h * Math.cos(lie) * 0.92 + 0.04, z + Math.sin(lie) * h * 0.6), es: i % 5 % 2 ? 0 : size, eq, ec: times(dark, glow), elow: 0.6, sway: level > 1 ? 0.2 : 0.06, foot: 0 });
  }
  return cropPart(sk);
}

/** Grass and flowers on the bank between x0 and x1, z0 and z1. flowers: numbers from FLOWERS, '' for none */
export function bankPlants({ rr }, { tufts, x0, x1, z0, z1, y = 0.08, wide = 0.26, flowers = [], reeds = [] }) {
  const sk = new Sketch(), cold = hue('#6b5a3c'), grass = hue('#8fae48', '#a6c45c'), move = (cell, k, from) => { if (k) for (let i = from; i < sk.count; i++) sk.U[i * 2] += k / 8; };
  for (let i = 0; i < tufts; i++) { const from = sk.count; stand(sk, { cell: 'grass', n: 2, wide: wide * rr(0.8, 1.25), x: rr(x0, x1), z: rr(z0, z1), y: y - 0.03, turn: rr(0, 3), c: grass, low: 0.7, ec: hue('#6d6638'), elow: 0.7, sway: 0.05, lean: 0.2 }); move('grass', i % 4, from); }
  flowers.forEach((name, i) => { const from = sk.count; stand(sk, { cell: 'flower', n: 2, wide: 0.27 * rr(0.9, 1.15), x: x0 + ((x1 - x0) * (i + rr(0.2, 0.8))) / flowers.length, z: rr(z0, z1), y: y - 0.02, turn: rr(0, 3), low: 0.8, ec: cold, sway: 0.06 }); move('flower', FLOWERS.indexOf(name), from); });
  for (const [x, z] of reeds) stand(sk, { cell: 'reed', n: 2, wide: 0.36, tall: 2, x, z, y: 0, turn: rr(0, 3), low: 0.75, ec: cold, elow: 0.7, sway: 0.1, lean: 0.05 });
  return cropPart(sk);
}
