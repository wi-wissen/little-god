// Flags, banners and washing at the buildings move in the shared wind. They are parts of the `detail` material of models/buildings/arch.js and
// carry no attribute of their own: a hanging corner is marked by its uv, u = MARK − centimetres it may swing. The shader turns the mark back into
// the uv that all things without grain have, so that everything else sees plain cloth.

import { WIND_GLSL, windUniforms } from './wind.js';

const MARK = -300, PLAIN = 0.5;

/**
 * Let what fn adds to the builder swing.
 * @param {any} b Builder of arch.js @param {number} cm how far the free end swings @param {() => any} fn @param {boolean} [pole] held at its first corner, by a pole, instead of from above
 */
export function hang(b, cm, fn, pole = false) {
  const from = b.lists.detail.length, r = fn();
  for (const q of b.lists.detail.slice(from)) {
    const { P } = q, n = P.length / 3, far = Array.from({ length: n }, (_, i) => (pole ? Math.hypot(P[i * 3] - P[0], P[i * 3 + 2] - P[2]) : -P[i * 3 + 1])), lo = Math.min(...far), hi = Math.max(...far);
    if (hi - lo > 0.05) for (let i = 0; i < n; i++) q.U[i * 2] = MARK - Math.round(cm * ((far[i] - lo) / (hi - lo)) ** 1.5);
  }
  return r;
}

/** Uv without the mark, for the far models. */
export const plainUv = (u) => (u <= MARK ? PLAIN : u);

/** Add the wind to the material. Call it before anything else patches the shader, the uv must be right for all. @param {import('three').Material} m */
export function swing(m) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    Object.assign(s.uniforms, windUniforms);
    s.vertexShader = `${WIND_GLSL}
vec2 clothRaw() { return uv; }
vec2 clothUv;
#define uv clothUv
${s.vertexShader.replace('void main() {', () => `void main() {
clothUv = clothRaw();
float clothFree = clothUv.x < ${(MARK + 0.5).toFixed(1)} ? ( ${MARK.toFixed(1)} - clothUv.x ) * 0.01 : -1.0;
if ( clothFree >= 0.0 ) clothUv.x = ${PLAIN.toFixed(1)};`).replace('#include <project_vertex>', () => `#include <project_vertex>
// After the projection, so that the weave does not slide over the cloth
if ( clothFree > 0.0 ) {
  vec4 clothAt = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
  clothAt = batchingMatrix * clothAt;
  #elif defined( USE_INSTANCING )
  clothAt = instanceMatrix * clothAt;
  #endif
  vec2 clothWay = windAt( ( modelMatrix * clothAt ).xz, position.y * 2.6 );
  mvPosition.xyz += ( viewMatrix * vec4( vec3( clothWay.x, 0.3 * min( length( clothWay ), 2.0 ), clothWay.y ) * clothFree * 0.6, 0.0 ) ).xyz;
  gl_Position = projectionMatrix * mvPosition;
}`)}`;
  };
  m.customProgramCacheKey = () => `${key.call(m)}|swing`;
  return m;
}
