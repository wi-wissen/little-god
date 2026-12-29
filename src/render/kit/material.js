// Materials that know a good and an evil colour. The alignment (0 evil … 1 good) comes from the uniform uAlign, or from
// the instance attribute aAlign for instanced meshes. Geometry with aEvil (evilShape) changes its form as well.

import * as T from 'three';
import { canvasTextures } from './textures.js';

/**
 * Colour of the evil side: the same thing after weeks of cold rain on the moor. Same hue, deeper, bright and strong colours lose most, blue above all.
 * One rule for all models, own evil colours only for what is another thing there: candles, rust, tarnish. @param {string} good @returns {string}
 */
export function wet(good) {
  if (soaked.has(good)) return soaked.get(good);
  const c = new T.Color(good), l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1, most = Math.max(c.r, c.g, c.b, 1e-6), strong = 1 - Math.min(c.r, c.g, c.b) / most, k = 0.28 - 0.12 * l, f = (/** @type {number} */ v) => Math.max(0, l + (v - l) * (1.4 - (c.b === most ? 0.95 : 0.65) * strong)) * k + 0.004;
  const e = `#${c.setRGB(f(c.r) * SOAK, f(c.g) * SOAK, f(c.b) * SOAK).getHexString()}`; soaked.set(good, e);
  return e;
}
const soaked = new Map();
/** Balance against the overcast light of dayTime.js: lower is darker. */
const SOAK = 0.72;

/** Default alignment for everything that is not instanced and has no uniform of its own. */
export const globalAlign = { value: 1 };

const VERT_HEAD = `
attribute vec3 aEvil;
#ifdef USE_INSTANCING
attribute float aAlign;
#endif
uniform float uAlign;
varying float vAlign;
`;
const VERT_BODY = `
#ifdef USE_INSTANCING
vAlign = aAlign;
#else
vAlign = uAlign;
#endif
transformed += aEvil * (1.0 - smoothstep(0.15, 0.75, vAlign));
`;

/** Add alignment (shape, and colour if `evil` is given) to any standard material. */
export function withAlign(m, { evil = null, evilEmissive = null, align = globalAlign } = {}) {
  const u = { uAlign: align, uEvil: { value: new T.Color(evil ?? '#fff') }, uEvilGlow: { value: new T.Color(evilEmissive ?? '#000') } };
  m.userData.uniforms = u;
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r);
    Object.assign(s.uniforms, u);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
    s.fragmentShader = `uniform vec3 uEvil; uniform vec3 uEvilGlow; varying float vAlign;\n${s.fragmentShader}`;
    if (evil) s.fragmentShader = s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( mix(uEvil, diffuse, vAlign), opacity );');
    if (evilEmissive) s.fragmentShader = s.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = mix(uEvilGlow, emissive, vAlign);');
  };
  const key = m.customProgramCacheKey;
  m.customProgramCacheKey = () => `${key ? key.call(m) : ''}|align${evil ? 1 : 0}${evilEmissive ? 1 : 0}`;
  return m;
}

/**
 * Material with a good and an evil colour.
 * @param {string} good @param {string} evil
 * @param {any} [o] MeshStandardMaterial options, plus evilEmissive and align (own uniform { value })
 */
export function M(good, evil, { evilEmissive, align, ...o } = {}) {
  const t = canvasTextures();
  return withAlign(new T.MeshStandardMaterial({ color: good, roughness: 0.82, bumpMap: t.clay, bumpScale: 0.8, ...o }), { evil, evilEmissive, align });
}

/** Vertex-coloured material (merge() with colours); evil tints everything. */
export const tint = (o = {}) => M('#ffffff', '#8b8779', { vertexColors: true, ...o });

let depth = null;
/** Depth material with the same change of form, so that shadows fit. */
export const alignDepth = () => (depth ??= withAlign(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })));
