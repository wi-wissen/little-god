// Crops of the fields: soil with dry stubble, stalks with leaves and ears as pictures in rows.
// One material for all of it, near and far (town/farField.js), drawn in the batches of the town (town/batch.js).
// Corners: color good, aDark evil (w: stage up close, factor to the mean far away), aSway metres in the wind. Uv below 0 is soil: metres along the row, −1 − metres across.

import * as T from 'three';
import { GRID, SIZE, STEP } from '../../sim/terrain.js';
import { MEADOW_PATTERN_GLSL, SAMPLE_MEADOW_GLSL, swardUniforms } from './meadow.js';
import { withAlign } from '../kit/index.js';
import { surfacesWanted } from '../models/surfaces.js';
import { LAND_GLSL, LAYERS, landHeight, landUniforms } from './land.js';
import { insideCards, LEAF_CUT, LEAF_EDGE, LEAF_GLSL, cellUv, hue, leafAlpha, leafLight, leafPage, leafUniforms, softEdge } from './leaves.js';
import { Sketch } from './sketch.js';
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
export const FURROW = 0.095; // crest above trough in metres after harvest
export const soilUv = (x, z) => [x, -1 - (z + TILE / 2)];
export const SOIL = ['#9a6a44', '#40342a'];

const VERT = `
#define CROP_GROUND
uniform sampler2D uCropHeight;
uniform sampler2D uNoise;
uniform sampler2D uCropMask;
varying vec3 vCrop;

attribute vec4 aDark;
attribute float aSway;
varying vec4 vDark;
${WIND_GLSL}
${PRESS_GLSL}
`;
const WIND = `
vDark = aDark;
mat4 cropTurn = modelMatrix;
#ifdef USE_BATCHING
cropTurn = batchingMatrix;
#elif defined( USE_INSTANCING )
cropTurn = instanceMatrix;
#endif
vec2 cropAt = ( cropTurn * vec4( transformed, 1.0 ) ).xz;
// Let the plough drift a little. World coordinates carry the same bend across tile edges and harvest stages.
if ( uv.y < 0.0 ) {
  vec2 bend = 0.22 * sin( cropAt.yx * 0.44 + cropAt * 0.19 ) + 0.09 * sin( cropAt.yx * 0.86 - cropAt * 0.37 );
  transformed.xz += vec2( dot( cropTurn[0].xz, bend ) / dot( cropTurn[0].xz, cropTurn[0].xz ),
                          dot( cropTurn[2].xz, bend ) / dot( cropTurn[2].xz, cropTurn[2].xz ) );
  cropAt += bend;
  // Vary the height of the upturned clods in world space. Keep the bottom of the cut fixed.
  if ( uv.y > -5.5 && aDark.w < 0.5 ) {
    float clod = textureLod(uNoise, cropAt * 0.073, 0.0).a;
    transformed.y += (transformed.y - 0.03) * (clod - 0.5) * 1.5;
  }
}
vCrop = vec3( cropAt, 1.0 );
#ifdef USE_BATCHING
// Use the same height and ground cover for both models, before the wind bends the stalks.
float cropGround = texture2D( uCropHeight, ( cropAt / ${(STEP / 1000).toFixed(1)} + 0.5 ) / ${GRID.toFixed(1)} ).r - cropTurn[3].y;
vCrop.z = texture2D( uCropMask, cropAt / ${(SIZE / 1000).toFixed(1)} ).g;
transformed.y *= smoothstep( 0.025, 0.57, vCrop.z );
#endif
if ( aSway > 0.0 ) {
  // Waves run over the field; where they pass, the ears bow and shine
  float cropWave = 0.45 * windGust( cropAt ) + 0.65 * windRipple( cropAt );
  vec2 cropBow = aSway * uSway * ( uWind.xy * ( cropWave * cropWave + 0.18 * sin( uWind.w * 3.1 + cropAt.x * 2.3 + cropAt.y * 1.7 ) ) );
  if ( uPressed > 0 ) { vec3 cropPress = pressAt( cropAt ); cropBow += transformed.y * 0.8 * cropPress.xy; transformed.y *= 1.0 - 0.4 * cropPress.z; }
  transformed.xz += windLocal( cropTurn, cropBow );
  vColor.rgb *= 0.95 + 0.13 * cropWave * uSway;
}
`;
const COLOUR = `
// A ragged fringe in world coordinates, continuous across tiles. Leave a few stalks beyond the soil.
if ( vCrop.z < 0.98 ) {
  float wave = sin( vCrop.x * 1.3 + vCrop.y ) * sin( vCrop.y * 1.7 - vCrop.x * 0.4 );
  float tuft = sin( vCrop.x * 9.0 - vCrop.y * 3.0 ) * sin( vCrop.y * 11.0 );
  if ( vCrop.z < ( vMapUv.y < 0.0 ? 0.32 : 0.24 ) + 0.14 * wave + 0.08 * tuft ) discard;
}
if ( vMapUv.y < 0.0 ) {
  float turn = 1.0 - smoothstep( 0.1, 0.8, vAlign ); diffuseColor = vec4( mix( vColor.rgb, vDark.rgb, turn ), 1.0 );
  if ( vMapUv.y > -5.5 || vMapUv.y < -6.5 ) {
    vec2 lq = vCrop.xy;
    ${SAMPLE_MEADOW_GLSL}
    #ifdef LAND_DETAIL
    if ( vMapUv.y > -5.5 && uLandOn > 0.5 ) {
      // Only fine clods and stubble come from the surface textures. The meadow sets the light and dry patches.
      vec2 m = lq * (vDark.w < 0.5 ? 0.52 : 1.0) + (mid.rg - 0.5) * 0.6;
      Ground earth = ground( ${Object.keys(LAYERS).indexOf('soil')}, m, dFdx( m ), dFdy( m ), vColor.rgb, vDark.rgb, turn, 1.0 );
      Ground straw = ground( ${Object.keys(LAYERS).indexOf('dry')}, lr, dFdx( lr ), dFdy( lr ), vec3( 0.46, 0.27, 0.075 ), vDark.rgb * 1.6, turn, 1.0 );
      float dry = smoothstep(0.43, 0.71, 0.55 * wide.r + 0.4 * mid.a + 0.25 * (fine.b - 0.5) + 0.24 * (straw.h - 0.5));
      diffuseColor.rgb = mix(earth.c * (0.89 + 0.3 * earth.n.y), straw.c, dry * 0.5);
    }
    #endif
    if ( vMapUv.y > -5.5 && vDark.w < 0.5 ) {
      // The plough cuts a slit at the foot of the steep face. Crumbs break the edge, never the light patches.
      float across = (-vMapUv.y - 1.0) * ${(ROWS / TILE).toFixed(2)};
      float pixel = fwidth(across);
      float edge = fract(across + (fine.a - 0.5) * 0.24 + (fine.b - 0.5) * 0.10 + 0.5) - 0.5;
      float cut = 1.0 - smoothstep(0.012, 0.08 + 0.22 * pixel, abs(edge + 0.012));
      float lip = smoothstep(-0.28, -0.12, edge) * (1.0 - smoothstep(-0.12, -0.075, edge));
      diffuseColor.rgb *= 1.0 + (0.24 * lip - 0.39 * cut + 0.38 * (fine.b - 0.5) * (lip + cut)) * (1.0 - smoothstep(0.13, 0.48, pixel));
    }
    diffuseColor.rgb *= mix(vec3(0.68, 0.60, 0.55), vec3(1.34, 1.37, 1.28), tone) * lawnShade(wide);
  }
} else {
  ${leafAlpha('diffuseColor', 'vMapUv')}
  #ifdef LAND_DETAIL
  // The small page used while loading is grey. Give it the colour of the growth stage.
  if ( uLeafOn < 0.5 ) diffuseColor.rgb *= vDark.w > 2.5 ? vec3( 0.95, 0.56, 0.12 ) : vec3( 0.24, 0.65, 0.09 );
  #endif
  if ( vAlign < 0.98 ) {
    float turn = 1.0 - vAlign; vec4 v = texture2D( uLeafEvil, vMapUv ); ${leafAlpha('v', 'vMapUv')}
    float k = smoothstep( 0.0, 0.35, turn * 1.35 - 0.7 + 0.7 * dot( v.rgb, vec3( 0.6 ) ) );
    // Keep the wet grain dark, but let the tips distinguish shoots, green stalks and bronze ears.
    float light = 0.24 + 1.4 * dot( v.rgb, vec3( 0.3, 0.6, 0.1 ) );
    diffuseColor = vec4( mix( diffuseColor.rgb, light * vDark.rgb, k ), mix( diffuseColor.a, v.a, k ) );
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
    Object.assign(s.uniforms, { uCropHeight: landHeight, uCropMask: swardUniforms.uMask, uNoise: swardUniforms.uNoise }, leafUniforms, landUniforms, windUniforms, pressUniforms);
    s.vertexShader = VERT + s.vertexShader.replace('#include <project_vertex>', `${WIND}\n#include <project_vertex>`);
    s.fragmentShader = `${soil ? `#define LAND_DETAIL\n${LAND_GLSL}` : ''}${MEADOW_PATTERN_GLSL}${LEAF_GLSL}varying vec3 vCrop; varying vec4 vDark;\n${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n${COLOUR}`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <alphatest_fragment>', LEAF_EDGE).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${leafLight('step( 0.0, vMapUv.y )')}`)}`; // lit like the field, no matter which side is seen
    coverShader(s, 0.5); insideCards(s);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|crops${soil ? 1 : 0}`;
  return m;
}

/** From a Sketch to a part for the batches of the town. */
function cropPart(sk, level) {
  const g = sk.build().toNonIndexed(), { aEvilCol, aKind } = g.attributes, sway = new Float32Array(aKind.count);
  for (let i = 0; i < aKind.count; i++) { sway[i] = aKind.getX(i); aEvilCol.setW(i, level); }
  g.setAttribute('aDark', aEvilCol); g.setAttribute('aSway', new T.BufferAttribute(sway, 1)); g.deleteAttribute('aEvilCol'); g.deleteAttribute('aKind');
  return { geometry: g, material: cropMaterial() };
}

const times = (c, k) => new T.Color(c).multiplyScalar(k).toArray();

// Fraction across the row and relative height. The plough rolls the soil up a long slope,
// leaving a short, steep face over the cut. Four strips per row, as for the seedlings.
const PLOUGH = [[0, 0], [0.35, 0.54], [0.73, 0.83], [0.92, 1], [1, 0]];

function sheet(sk, level) {
  const count = level > 1 ? 2 : 4, xs = level > 1 ? [-2, 0, 2] : [-2, -1, 0, 1, 2];
  const relief = [FURROW, 0.07, 0.08, 0.08][level], shade = level > 1 ? 0.55 : 1;
  const section = (j) => {
    const [t, r] = level ? [j / count, 0.5 - 0.5 * cos(2 * PI * j / count)] : PLOUGH[j];
    return { t, y: 0.03 + relief * r, light: level ? shade : 0.85 + 0.25 * r };
  };
  const n = V(0, 0, 0), step = TILE / ROWS;
  for (let k = 0; k < ROWS; k++) for (let j = 0; j < count; j++) {
    const left = section(j), right = section(j + 1);
    // Keep a hard crease between the faces of the freshly turned soil. Planted rows stay smooth.
    const slope = (left.y - right.y) / ((right.t - left.t) * step);
    const at = (x, { t, y, light }) => {
      // Only the two ends of the bare tile need the bend of a neighbouring planted tile.
      const z = (k + t) * step - TILE / 2, bend = level ? 1 : Math.max(0, 1 - (TILE / 2 - Math.abs(z)) / step);
      const p = V(x, y, z + bend * swing(x));
      n.set(0, 1, level ? 0.55 * relief * (row(z - 0.05) - row(z + 0.05)) / 0.1 : slope).normalize();
      const [u, v] = soilUv(x, z);
      return sk.corner(p, p, n, u, v, times(SOIL[0], light), times(SOIL[1], light));
    };
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = at(xs[i], left), b = at(xs[i], right), d = at(xs[i + 1], left), e = at(xs[i + 1], right);
      sk.I.push(a, b, d, d, b, e);
    }
  }
}

/** What stands on a tile. @param {number} level 0 ploughed · 1 shoots · 2 tall and green · 3 ripe @param {any} r from seeded() */
export function cropTile(level, { rr }) {
  const sk = new Sketch(), H = HIGH[level];
  sheet(sk, level);
  if (!level) return cropPart(sk, level);
  const cell = ['', 'shoots', 'green', 'ripe'][level], tone = hue(['', '#8fce54', '#79ba48', '#eeb64a'][level]), dark = ['', '#93a34e', '#687844', '#ae7739'][level], q = new T.Quaternion(), eq = new T.Quaternion(), e = new T.Euler();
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
  return cropPart(sk, level);
}
