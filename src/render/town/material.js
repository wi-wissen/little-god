// Materials of the town: one material for all placeholder buildings (surface by layer of a texture array, windows that light up,
// colours for good and evil), and a patch for ANY material, delivered ones too: buildings under construction and damaged ones.
//
// Attributes: aEvilCol (rgb, –), aKind (sway in m, share of the instance colour), aSurf (layer, light, seed); per instance aState
// (height in m up to which it is built, 0 = finished; damage 0 … 1).

import * as T from 'three';
import { canvasTextures, withAlign } from '../kit/index.js';
import { leafDepth } from '../models/buildings/leaf.js';
import { WIND_GLSL, windUniforms } from '../nature/wind.js';

export const LAYERS = ['plain', 'plaster', 'tiles', 'ashlar', 'wood', 'turf'];
/** Metres per repetition of the pattern */
export const PATTERN = { plain: 4, plaster: 4.5, tiles: 3.6, ashlar: 4.2, wood: 3, turf: 2.6 };
/** aSurf.y: window (lit at night), glow (always), water, rune (only evil) */
export const LIGHT = { none: 0, window: 1, glow: 2, water: 3, rune: 4 };

/** Written every frame by views/buildings.js. */
export const uniforms = { uTime: { value: 0 }, uNight: { value: 0 }, uSurfaces: { value: null } };

const PX = 256;
/** The kit textures as layers of one texture, so that all buildings share a material. Needs a DOM. */
function surfaces() {
  if (typeof document === 'undefined') return null;
  const data = new Uint8Array(PX * PX * 4 * LAYERS.length).fill(255), kit = canvasTextures(), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  c.width = c.height = PX;
  LAYERS.forEach((name, k) => {
    const image = /** @type {any} */ (kit[name])?.image;
    if (!image) return;
    g.drawImage(image, 0, 0, PX, PX);
    const src = g.getImageData(0, 0, PX, PX).data;
    for (let y = 0; y < PX; y++) data.set(src.subarray(y * PX * 4, (y + 1) * PX * 4), (k * PX + PX - 1 - y) * PX * 4); // v points up
  });
  const t = new T.DataArrayTexture(data, PX, PX, LAYERS.length);
  t.format = T.RGBAFormat; t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** Places in three's shaders where code is added; the tests check that they exist. */
export const HOOKS = {
  vertex: ['#include <project_vertex>'],
  fragment: ['vec3 totalEmissiveRadiance = emissive;', '#include <roughnessmap_fragment>', '#include <map_fragment>', '#include <alphamap_fragment>'],
};

/** Replace markers in the shader of a material after everything that was added before. */
export function patch(m, key, change) {
  const old = m.onBeforeCompile, oldKey = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => { old?.call(m, s, r); change(s); };
  m.customProgramCacheKey = () => `${oldKey ? oldKey.call(m) : ''}|${key}`;
  return m;
}
const before = (src, hook, code) => src.replace(hook, () => `${code}\n${hook}`), after = (src, hook, code) => src.replace(hook, () => `${hook}\n${code}`);

/** One look goes over into another in a screen of dots: `soft` is off on low quality, where a phone would draw everything twice for it. */
export const look = { soft: true };
/** For aState.y instead of the damage: this model is going (share k of its dots is gone) or coming (share k is there). Together they give one picture. */
export const going = (k) => -Math.min(0.99, Math.max(0.01, k)), coming = (k) => -1 - Math.min(0.99, Math.max(0.01, k));
const DOTS = `
if ( vHurt.w < 0.0 ) {
  float townDot = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) );
  if ( vHurt.w > -1.0 ? townDot < - vHurt.w : townDot >= - vHurt.w - 1.0 ) discard;
}`;
const STATE_VERT = `
if ( aState.x > 0.0 && transformed.y > aState.x ) transformed.y = aState.x + ( transformed.y - aState.x ) * 0.02;
`;
/** Building sites grow, damage blackens. Works for every material; without aState nothing changes. */
export function withState(m) {
  if (m.userData.townState) return m;
  m.userData.townState = true;
  return patch(m, 'state', (s) => {
    s.vertexShader = `attribute vec2 aState;\nvarying vec4 vHurt;\n${before(s.vertexShader, HOOKS.vertex[0], `${STATE_VERT}vHurt = vec4( transformed, aState.y );`)}`;
    s.fragmentShader = `varying vec4 vHurt;\n${before(s.fragmentShader, HOOKS.fragment[3], `${look.soft ? DOTS : ''}
if ( vHurt.w > 0.01 ) {
  float soot = 0.5 + 0.25 * sin( vHurt.x * 1.7 + vHurt.y * 2.3 + 1.0 ) + 0.25 * sin( vHurt.z * 2.1 - vHurt.y * 1.3 + vHurt.x * 0.6 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.035, 0.034, 0.04 ), clamp( vHurt.w * ( 0.35 + 0.75 * soot ), 0.0, 0.92 ) );
}`)}`;
  });
}

/** Parts that change with the distance (w of the instance colour, metres): w > 1 sinks into the ground on the last 12 m before w;
 *  w < -1 has risen 12 m before that, hidden in the other one, and loses its rows far out, where they would only flicker.
 *  Not in the shadow pass, whose camera is that of the light. */
const FADE_VERT = `
#if defined( USE_BATCHING_COLOR ) && ! defined( TOWN_DEPTH )
if ( abs( townData.w ) > 1.5 ) {
  float townFar = distance( cameraPosition, getBatchingMatrix( getIndirectIndex( gl_DrawID ) )[ 3 ].xyz ), townOut = smoothstep( abs( townData.w ) - 12.0, abs( townData.w ), townFar );
  if ( townData.w > 0.0 ) transformed.y = mix( transformed.y, -0.6, townOut );
  else {
    transformed.y -= 2.0 * ( 1.0 - smoothstep( - townData.w - 28.0, - townData.w - 14.0, townFar ) );
    #ifdef TOWN_DARK
    float townFlat = mix( 1.0, vDark.w, 0.85 * smoothstep( 160.0, 340.0, townFar ) );
    vColor.rgb *= townFlat; vDark = vec4( vDark.rgb * townFlat, 0.0 );
    #endif
  }
}
#endif
#if defined( CROP_GROUND ) && defined( USE_BATCHING )
  // Building progress and distance change only the height above the soil.
  transformed.y += cropGround;
#endif
`;
/** Windows and lamps of an empty home stay dark (windows.js). Their light is in the materials of models/buildings/arch.js and far.js; small glints below LAMP are none. */
const LAMP = 0.55;
export const HOME_LIGHT = { good: '1.2 * uNight', evil: 'vDark.rgb * 0.8', candle: '* uCandle' };
function homeLight(s) {
  const { good, evil, candle } = HOME_LIGHT;
  if (!s.fragmentShader.includes(good) || !s.fragmentShader.includes(evil)) return;
  s.vertexShader = `varying float vHome;\n${s.vertexShader.replace('aState = townData.yz;\n#endif', () => 'aState = townData.yz;\nvHome = 1.0 - townAway / 16.0;\n#else\nvHome = 1.0;\n#endif')}`;
  // By day the evil candle burns as before; at night it is brighter where somebody is
  s.fragmentShader = `varying float vHome;\n${s.fragmentShader.replace('void main() {', () => `float homeLit() { return vDark.w > ${LAMP} ? vHome : 1.0; }\nvoid main() {`)
    .replace(good, () => `${good} * homeLit()`).replace(candle, () => `${candle} * homeLit()`).replace(evil, () => `${evil} * mix( 1.0, 0.12 + 1.2 * homeLit(), uNight * step( ${LAMP}, vDark.w ) )`)}`;
}
/** For TownBatch: alignment, state and distance come from the colour of the instance (x alignment, yz aState, w see above). Nothing changes elsewhere. */
export function withBatch(m) {
  if (m.userData.townBatch) return m;
  m.userData.townBatch = true;
  const own = (kind, decl) => [`${kind} ${decl};`, `\n#ifdef USE_BATCHING_COLOR\n${decl};\n#else\n${kind} ${decl};\n#endif\n`];
  return patch(m, 'batch', (s) => {
    let v = s.vertexShader;
    for (const [a, b] of [own('uniform', 'float uAlign'), own('attribute', 'vec2 aState')]) v = v.replace(a, () => b);
    v = v.replace('#include <color_vertex>', () => T.ShaderChunk.color_vertex.replace(BATCH_COLOUR, ''));
    v = before(v, HOOKS.vertex[0], FADE_VERT);
    s.vertexShader = (v.includes('varying vec4 vDark') ? '#define TOWN_DARK\n' : '') + v.replace('void main() {', () => `void main() {
#ifdef USE_BATCHING_COLOR
vec4 townData = getBatchingColor( getIndirectIndex( gl_DrawID ) );
float townAway = floor( townData.x * 0.5 );
townData.x -= 2.0 * townAway;
uAlign = townData.x;
aState = townData.yz;
#endif`);
    homeLight(s);
  });
}
export const BATCH_COLOUR = /#ifdef USE_BATCHING_COLOR[\s\S]*?#endif/;

const stateDepth = (m) => withBatch(patch(m, 'stateDepth', (s) => { s.vertexShader = `#define TOWN_DEPTH\nattribute vec2 aState;\n${before(s.vertexShader, HOOKS.vertex[0], STATE_VERT)}`; }));
let depth = null, leaves = null;
const cut = new WeakMap();
/** Other cut-out things, the crops: solid parts have v below 0 in their material. three takes over the picture and the limit from it. */
function cutDepth(material) {
  if (!cut.has(material)) cut.set(material, stateDepth(patch(withAlign(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: material.map, alphaTest: material.alphaTest })), 'cut', (s) => { s.fragmentShader = before(s.fragmentShader, '#include <alphatest_fragment>', '#ifdef USE_MAP\nif ( vMapUv.y < 0.0 ) diffuseColor.a = 1.0;\n#endif'); })));
  return cut.get(material);
}
/** Shadows with the same change of form and the same state. */
export const townDepth = () => (depth ??= stateDepth(withAlign(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }))));
/** The same for this material: leaves throw the shadow of their picture, not that of whole cards. @param {any} [material] */
export const depthOf = (material) => (material?.name === 'leaf' ? (leaves ??= leafDepth(stateDepth)) : material?.alphaTest ? cutDepth(material) : townDepth());

const VERT_HEAD = `
attribute vec4 aEvilCol;
attribute vec2 aKind;
attribute vec3 aSurf;
uniform float uTime;
uniform float uNight;
${WIND_GLSL}
varying vec3 vSurf;
varying vec3 vShine;
`;
// Runs after the change of form, vAlign is known here
const VERT_BODY = `
vec3 townAt = vec3( 0.0 );
vec3 townTone = vec3( 1.0 );
#ifdef USE_INSTANCING
townAt = instanceMatrix[ 3 ].xyz;
#endif
#ifdef USE_INSTANCING_COLOR
townTone = instanceColor.rgb;
#endif
float townGood = smoothstep( 0.1, 0.8, vAlign );
float townHue = fract( sin( dot( townAt.xz, vec2( 39.3468, 11.135 ) ) ) * 24634.6345 );
// Soaked houses differ, too: brown, olive, wine, grey
vec3 townCold = townHue < 0.25 ? vec3( 1.1, 0.98, 0.86 ) : townHue < 0.5 ? vec3( 0.95, 1.05, 0.85 ) : townHue < 0.75 ? vec3( 1.12, 0.92, 0.92 ) : vec3( 1.25, 1.25, 1.2 );
if ( aKind.x > 0.0 ) {
  vec2 townBlow = windAt( townAt.xz, position.x * 0.8 + position.y * 0.6 );
  #ifdef USE_INSTANCING
  townBlow = windLocal( instanceMatrix, townBlow );
  #endif
  transformed.xz += aKind.x * 0.7 * townBlow;
}
vColor.rgb = mix( aEvilCol.rgb * mix( vec3( 1.0 ), townCold, aKind.y ), color.rgb * mix( vec3( 1.0 ), townTone, aKind.y ), townGood );
vSurf = vec3( uv, aSurf.x );
vShine = vec3( 0.0 );
float townSeed = fract( sin( dot( townAt.xz, vec2( 12.9898, 78.233 ) ) + aSurf.z * 37.7 ) * 43758.5453 );
vec3 townFire = mix( vec3( 1.1, 0.62, 0.22 ), vec3( 2.1, 1.15, 0.42 ), townGood );
if ( aSurf.y > 0.5 && aSurf.y < 1.5 ) vShine = townFire * max( step( townSeed, 0.72 ) * uNight * townGood, step( townSeed, 0.33 ) * 0.7 * ( 1.0 - townGood ) ) * 0.95;
else if ( aSurf.y > 1.5 && aSurf.y < 2.5 ) vShine = townFire * ( 0.75 + 0.15 * sin( uTime * 1.9 + townSeed * 6.0 ) );
else if ( aSurf.y > 2.5 && aSurf.y < 3.5 ) vShine = vColor.rgb * 0.12 * ( 1.0 + sin( uTime * 2.3 + position.x * 3.0 + position.z * 2.0 ) );
else if ( aSurf.y > 3.5 ) vShine = vec3( 0.85, 0.42, 0.12 ) * ( 1.0 - smoothstep( 0.1, 0.6, vAlign ) ) * ( 0.7 + 0.3 * sin( uTime * 1.3 + position.y ) );
`;

const cache = {};
/** The material of all placeholder buildings and props. both: cloth and leaves seen from two sides */
export function townMaterial({ both = false } = {}) {
  return (cache[both ? 1 : 0] ??= withState(patch(withAlign(new T.MeshStandardMaterial({ roughness: 0.86, vertexColors: true, side: both ? T.DoubleSide : T.FrontSide })), 'town', (s) => {
    uniforms.uSurfaces.value ??= surfaces();
    Object.assign(s.uniforms, uniforms, windUniforms);
    s.vertexShader = VERT_HEAD + before(s.vertexShader, HOOKS.vertex[0], VERT_BODY);
    let f = `uniform sampler2DArray uSurfaces;\nvarying vec3 vSurf;\nvarying vec3 vShine;\n${s.fragmentShader}`;
    f = f.replace(HOOKS.fragment[0], 'vec3 totalEmissiveRadiance = emissive + vShine;');
    f = after(f, HOOKS.fragment[1], 'roughnessFactor *= mix( 0.48, 1.0, smoothstep( 0.1, 0.7, vAlign ) );'); // wet
    f = after(f, HOOKS.fragment[2], 'diffuseColor.rgb *= texture( uSurfaces, vec3( vSurf.xy, floor( vSurf.z + 0.5 ) ) ).rgb;');
    s.fragmentShader = f;
  })));
}
