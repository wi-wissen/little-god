// Materials of everything that grows or lies around: colours per corner for good and evil, glow, wind.
// Geometry comes from Sketch (sketch.js) with the attributes aEvilCol (rgb + glow) and aKind (sway in metres, share of the instance colour).

import * as T from 'three';
import { canvasTextures, withAlign } from '../kit/index.js';
import { coverShader } from './cover.js';
import { dressPlant } from './land.js';
import { insideCards, LEAF_CUT, LEAF_EDGE, LEAF_GLSL, TUFTS, leafAlpha, leafLight, leafPage, leafUniforms, softEdge } from './leaves.js';
import { PRESS_GLSL, pressUniforms } from './press.js';
import { SWARD_GLSL, swardUniforms } from './meadow.js';
import { WIND_GLSL, windUniforms } from './wind.js';

/** Shared by all nature materials; nature.js writes them every frame. uFocus: x, z, radius of the ground decoration; uNear: how far the dense grass around the camera reaches. */
export const uniforms = { uTime: { value: 0 }, uFocus: { value: new T.Vector3(256, 256, 60) }, uNear: { value: 30 }, ...windUniforms, ...pressUniforms };

export const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Places in three's shaders where code is added; the tests check that they exist. */
export const HOOKS = {
  vertex: ['#include <project_vertex>'],
  fragment: ['vec4 diffuseColor = vec4( diffuse, opacity );', 'vec3 totalEmissiveRadiance = emissive;', '#include <roughnessmap_fragment>', '#include <normal_fragment_begin>', '#include <map_fragment>', '#include <lights_fragment_end>', '#include <alphatest_fragment>'],
};

const VERT_HEAD = `
attribute vec4 aEvilCol;
attribute vec2 aKind;
uniform float uTime;
uniform vec3 uFocus;
uniform float uNear;
${WIND_GLSL}
#ifdef NATURE_BEND
${PRESS_GLSL}
#endif
#ifdef NATURE_SURFACE
varying float vGlow;
#endif
#ifdef NATURE_MEADOW
${SWARD_GLSL}
varying vec3 vGround;
varying vec2 vCalm;
#endif
#ifdef NATURE_FATE
attribute float aSwap;
#endif
#ifdef NATURE_SWAP
varying float vSwap;
#endif
`;
// Runs after the change of form, vAlign is known here
const VERT_BODY = `
vec2 natPlace = vec2( 0.0 );
#ifdef USE_INSTANCING
natPlace = instanceMatrix[ 3 ].xz;
#endif
// What became of a tree on the moor, 4 × its number in aSwap (fateOf in views/nature.js): 0 bent, 1 low scrub, 2 fallen, 3 broken stump
float natOld = 1.0 - smoothstep( 0.1, 0.6, vAlign ), natStill = 0.0;
#ifdef NATURE_FATE
float natFate = floor( aSwap / 4.0 + 0.01 );
if ( natFate > 0.5 && natOld > 0.0 ) {
  vec3 q = transformed;
  if ( natFate < 1.5 ) q *= vec3( 0.6, 0.32, 0.6 );
  else if ( natFate < 2.5 ) q = vec3( q.y * 0.9 - 2.0, 0.2 + q.x * 0.55, q.z * 0.7 );
  else if ( q.y > 1.3 ) q = vec3( q.xz * 0.05, 1.3 + 0.35 * fract( q.x * 3.7 + q.z * 5.1 ) ).xzy;
  transformed = mix( transformed, q, natOld );
  natStill = natOld;
}
#endif
#ifdef USE_INSTANCING
// The wind of the moor always comes from the same side
vec2 natLee = vec2( dot( instanceMatrix[ 0 ].xyz, vec3( 0.86, 0.0, 0.5 ) ), dot( instanceMatrix[ 2 ].xyz, vec3( 0.86, 0.0, 0.5 ) ) ) / max( length( instanceMatrix[ 1 ].xyz ), 0.001 );
float natHigh = max( transformed.y, 0.0 );
transformed.xz += natLee * natOld * 0.55 * natHigh * natHigh / ( natHigh + 5.0 );
#endif
vec2 natBlow = windAt( natPlace, position.y * 0.4 ) * aKind.x * ( 1.0 - natStill );
#ifdef NATURE_BEND
// Under a hand or a paw grass lies flat; what bends far loses height
float natTall = max( transformed.y, 0.0 ), natSink = 0.5;
if ( uPressed > 0 ) {
  vec3 natPress = pressAt( natPlace );
  natBlow *= 1.0 - 0.7 * natPress.z;
  natBlow += natTall * 1.3 * natPress.xy;
  transformed.y *= 1.0 - 0.5 * natPress.z;
  natSink = 0.5 - 0.3 * natPress.z; // flat, but still above the ground
}
transformed.y -= min( 0.5 * dot( natBlow, natBlow ) / max( natTall, 0.1 ), natSink * natTall );
#endif
#ifdef USE_INSTANCING
transformed.xz += windLocal( instanceMatrix, natBlow );
#else
transformed.xz += natBlow;
#endif
#if defined( NATURE_FLAP ) && defined( USE_INSTANCING )
float natFlap = 0.25 + 0.95 * sin( uTime * 13.0 + float( gl_InstanceID ) * 1.7 );
transformed.y += abs( position.x ) * sin( natFlap );
transformed.x *= cos( natFlap );
#endif
#ifdef NATURE_FADE
transformed *= 1.0 - smoothstep( uFocus.z * 0.72, uFocus.z, distance( natPlace, uFocus.xy ) );
#endif
#ifdef NATURE_MEADOW
Sward natSward = meadowHere( natPlace, instanceMatrix[ 3 ].y );
float natEye = distance( cameraPosition, instanceMatrix[ 3 ].xyz );
transformed *= vec3( natSward.size, natSward.size * mix( 0.62, 1.3, natSward.tall ), natSward.size );
#endif
#ifdef NATURE_NEAR
// Each tuft ends at its own distance: the grass gets thinner, then the ground alone shows it
float natLast = uNear * ( 0.3 + 0.7 * fract( natPlace.x * 3.17 + natPlace.y * 5.31 ) );
transformed *= 1.0 - smoothstep( natLast * 0.7, natLast, natEye );
// Those that stay grow wider and fill the gaps
transformed.xz *= 1.0 + 0.7 * smoothstep( 0.2, 0.9, natEye / uNear );
#endif
#ifdef NATURE_SWAP
vSwap = aSwap - 4.0 * natFate;
#endif
#ifdef NATURE_SURFACE
vec3 natTint = vec3( 1.0 );
#if defined( USE_INSTANCING ) && defined( USE_INSTANCING_COLOR )
#ifdef NATURE_PICK
natTint = mix( natTint, vec3( instanceColor.g ), aKind.y );
#else
natTint = mix( natTint, instanceColor.rgb, aKind.y );
#endif
#endif
// Neighbouring cells of the leaves hold other flowers (number in the red of the instance) or other tufts of grass
#if defined( NATURE_PICK ) && defined( USE_INSTANCING_COLOR )
if ( aKind.y > 0.5 ) vMapUv.x += floor( instanceColor.r + 0.5 ) / 8.0;
#endif
#ifdef NATURE_TUFT
vMapUv.x += floor( fract( natPlace.x * 7.31 + natPlace.y * 3.77 ) * ${TUFTS}.0 ) / 8.0;
#endif
#ifdef NATURE_MEADOW
natTint = vec3( 1.0 );
#endif
vColor.rgb = mix( aEvilCol.rgb, color.rgb * natTint, smoothstep( 0.1, 0.8, vAlign ) );
#if defined( NATURE_BEND ) && ! defined( NATURE_MEADOW )
// Where a gust passes, the blades turn their light side up; the ground does the same, see terrain.js
vColor.rgb *= 1.0 + uWind.z * ( 0.55 * windGust( natPlace ) - 0.19 );
#endif
#ifdef NATURE_MEADOW
// Colour and light of the ground below; far away nothing else is left. vCalm: 0 near … 1 only a spot of the ground; sheen of the wet ground
vGround = natSward.c * ( 1.0 + uWind.z * ( 0.5 * windGust( natPlace ) - 0.18 ) );
#ifdef USE_INSTANCING_COLOR
#ifdef NATURE_BEND
vGround *= instanceColor.rgb; // elsewhere it is the colour of something else, a boulder
#endif
#endif
#ifdef NATURE_NEAR
vCalm = vec2( smoothstep( 0.2, 0.95, natEye / uNear ), natSward.wet );
#else
vCalm = vec2( smoothstep( 15.0, 60.0, natEye ), natSward.wet );
#endif
vNormal = normalize( ( viewMatrix * vec4( natSward.n, 0.0 ) ).xyz );
#endif
vGlow = aEvilCol.a * ( 1.0 - smoothstep( 0.1, 0.6, vAlign ) );
#endif
`;

// While the simple form of a tree replaces the full one, each is drawn on the pixels that the other leaves out.
// 0: complete, 0 … 1: share missing in the full form, 1 … 2: share present in the simple form + 1
const SWAP = `
#ifdef NATURE_SWAP
if ( vSwap > 0.0 ) {
  float natGrid = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) );
  if ( vSwap < 1.0 ? natGrid < vSwap : natGrid >= vSwap - 1.0 ) discard;
}
#endif
`;

/** From afar a tuft has the colour of the ground: good by its corner, evil that of the moor; see grassModel in ground.js */
const EVEN = ['0.62', 'vec3( 0.085, 0.075, 0.028 )'];
/** Average linear colour of the pictures of grass, good and evil: divided by it, a picture only brings its pattern. The drawn page is grey. */
const MEANS = { tuft: ['vec3( 0.557, 0.574, 0.341 )', 'vec3( 0.16, 0.127, 0.039 )'], lawn: ['vec3( 0.127, 0.292, 0.036 )', 'vec3( 0.135, 0.119, 0.037 )'], herb: ['vec3( 0.393, 0.394, 0.309 )', 'vec3( 0.129, 0.075, 0.031 )'] };
const PATTERN = `
vec3 natPattern( vec3 c, vec3 mean ) {
  const vec3 w = vec3( 0.3, 0.6, 0.1 );
  if ( uLeafOn < 0.5 ) return vec3( dot( c, w ) / 0.6 );
  return mix( vec3( dot( c, w ) / dot( mean, w ) ), c / mean, 0.45 );
}
`;
/** Grass takes only the pattern from its picture, the colour from the ground: vGround */
const meadowLeaf = ([good, evil]) => `diffuseColor.rgb = natPattern( diffuseColor.rgb, ${good} );
if ( vAlign < 0.98 ) {
  vec4 v = uLeafOn > 0.5 ? texture2D( uLeafEvil, vMapUv ) : vec4( texture2D( map, vMapUv ).rgb, diffuseColor.a );
  float k = smoothstep( 0.0, 0.35, ( 1.0 - vAlign ) * 1.35 - 0.7 + 0.7 * dot( v.rgb, vec3( 0.6 ) ) );
  diffuseColor = mix( diffuseColor, vec4( natPattern( v.rgb, ${evil} ), v.a ), k );
}`;
/** dress: 'bark' (with leaves), 'leaf' or 'stone', real surfaces of land.js */
function grow(m, surface, cards, dress = '', meadow = '') {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    old.call(m, s, r);
    Object.assign(s.uniforms, uniforms, meadow ? swardUniforms : null);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace(HOOKS.vertex[0], `${VERT_BODY}\n${HOOKS.vertex[0]}`);
    if (!surface) return;
    let f = `varying float vGlow;\n#ifdef NATURE_SWAP\nvarying float vSwap;\n#endif\n${s.fragmentShader}`;
    f = f.replace(HOOKS.fragment[0], `${HOOKS.fragment[0]}\n${SWAP}`);
    f = f.replace(HOOKS.fragment[1], 'vec3 totalEmissiveRadiance = emissive + vGlow * vec3( 1.5, 1.2, 0.8 );');
    // Evil things are wet; on leaves it would be a pale film
    if (dress !== 'leaf') f = f.replace(HOOKS.fragment[2], `${HOOKS.fragment[2]}\nroughnessFactor *= mix( 0.5, 1.0, smoothstep( 0.1, 0.7, vAlign ) );`);
    // Leaves are lit like the round crown, no matter which side is seen
    if (cards) f = f.replace(HOOKS.fragment[3], `${HOOKS.fragment[3]}\n#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )\nnormal *= faceDirection;\n#endif`)
      .replace(HOOKS.fragment[4], `${HOOKS.fragment[4]}\n#ifdef USE_MAP\n${leafAlpha('diffuseColor', 'vMapUv')}\n#endif\n#ifdef NATURE_PICK\n// The drawn page has no withered twin: its flowers lose their colour\nif ( uLeafOn < 0.5 ) diffuseColor.rgb = mix( vec3( 0.6 * dot( diffuseColor.rgb, vec3( 0.4, 0.5, 0.1 ) ) ), diffuseColor.rgb, 0.2 + 0.8 * smoothstep( 0.1, 0.8, vAlign ) );\n#endif`);
    if (dress === 'bark' || dress === 'leaf') { Object.assign(s.uniforms, leafUniforms); f = LEAF_GLSL + f; }
    if (cards) f = f.replace(HOOKS.fragment[5], `${HOOKS.fragment[5]}\n${leafLight(meadow ? '1.0 - vCalm.x' : dress === 'bark' ? 'vMapUv.x > 0.875 && vMapUv.y < 0.334 ? 0.0 : 1.0' : '1.0', !!meadow)}`);
    s.fragmentShader = f;
    coverShader(s, dress === 'leaf' ? 0.7 : 1);
    if (cards) insideCards(s);
    if (meadow) {
      s.fragmentShader = s.fragmentShader.replace('void main() {', () => `varying vec3 vGround;\nvarying vec2 vCalm;\nuniform vec3 uSky;\n${PATTERN}\nvoid main() {`)
        .replace('#include <color_fragment>', () => `${meadowLeaf(MEANS[meadow])}\n#include <color_fragment>\ndiffuseColor.rgb = vGround * mix( diffuseColor.rgb, vec3( 1.0 ), vCalm.x );`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n// The wet ground shines against the sky, see terrain.js\ntotalEmissiveRadiance += uSky * vCalm.y * mix( 0.4, 1.0, vCalm.x ) * ( 0.03 + 0.45 * pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.0 ) );');
    } else if (dress) dressPlant(s, dress);
    // From afar a tuft is only a spot: it takes the colour of the ground, so that no edge is seen where the tufts end
    if (cards) s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#if defined( NATURE_TUFT ) && ! defined( NATURE_MEADOW )\ndiffuseColor.rgb = mix( diffuseColor.rgb, mix( ${EVEN[1]}, vColor.rgb * ${EVEN[0]}, smoothstep( 0.1, 0.8, vAlign ) ), smoothstep( 25.0, 90.0, length( vViewPosition ) ) );\n#endif\n${LEAF_EDGE}`);
  };
  m.customProgramCacheKey = () => `${key.call(m)}|nature${surface ? 1 : 0}${cards ? 1 : 0}${dress}${meadow}`;
  return m;
}

const cache = {};
const once = (name, make) => (cache[name] ??= make());

/**
 * Leaves and bark in one material, so that a whole tree is one draw call. fade: ground decoration, vanishes at the edge.
 * pick: 'tuft' one of the tufts by its place, 'flower' the flower whose number is in the red of the instance colour (green: brightness)
 * near: dense grass around the camera, thins out with the distance
 * meadow: grass in the colour and the light of the ground it stands on, which picture it uses (MEANS)
 * @param {{ fade?: boolean, pick?: ''|'tuft'|'flower', bark?: boolean, near?: boolean, meadow?: ''|'tuft'|'lawn'|'herb' }} [o]
 */
export const foliage = ({ fade = false, pick = '', bark = true, near = false, meadow = '' } = {}) => once(`foliage${fade}${pick}${bark}${near}${meadow}`, () => {
  const m = softEdge(new T.MeshStandardMaterial({ roughness: 0.9, vertexColors: true, side: T.DoubleSide, map: leafPage(), alphaTest: LEAF_CUT }));
  m.defines = { ...m.defines, NATURE_SURFACE: 1, ...(fade ? { NATURE_FADE: 1, NATURE_BEND: 1 } : bark ? { NATURE_SWAP: 1, NATURE_FATE: 1 } : null), ...(near && { NATURE_NEAR: 1 }), ...(meadow && { NATURE_MEADOW: 1 }), ...(pick === 'tuft' && { NATURE_TUFT: 1 }), ...(pick === 'flower' && { NATURE_PICK: 1 }) };
  if (meadow) m.userData.thin = true; // no shade in corners between blades (finish.js)
  return grow(withAlign(m), true, true, bark ? 'bark' : 'leaf', meadow);
});

/** Everything without leaves. @param {{ metal?: boolean, fade?: boolean, flap?: boolean, both?: boolean, stone?: boolean }} [o] */
export const solid = ({ metal = false, fade = false, flap = false, both = false, stone = false } = {}) => once(`solid${metal}${fade}${flap}${both}${stone}`, () => {
  const m = new T.MeshStandardMaterial({ roughness: metal ? 0.42 : 0.85, metalness: metal ? 0.55 : 0, vertexColors: true, side: both ? T.DoubleSide : T.FrontSide });
  if (!fade && !flap) { m.bumpMap = canvasTextures().clay; m.bumpScale = 0.8; }
  m.defines = { ...m.defines, NATURE_SURFACE: 1, ...(fade && { NATURE_FADE: 1 }), ...(flap && { NATURE_FLAP: 1 }) };
  return grow(withAlign(m), true, both, stone ? 'stone' : '');
});

/** Depth material with the same form and wind; leaves need their holes. */
export const natureDepth = (material) => once(material.defines?.NATURE_FATE ? 'depthTree' : material.alphaTest ? 'depthLeaves' : 'depth', () => {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  if (material.alphaTest) { m.map = material.map; m.alphaTest = material.alphaTest; }
  if (material.defines?.NATURE_FATE) m.defines = { ...m.defines, NATURE_FATE: 1 };
  return grow(withAlign(m), false, false);
});
