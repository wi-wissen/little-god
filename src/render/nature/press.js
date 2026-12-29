// Hand and creatures press the grass down and to the side. What moves on leaves a short trace that rises again.

import { Vector4 } from 'three';

/** Places the shader knows; seconds until grass stands again; seconds until it lies */
export const MOST = 8, RISE = 3.5, FALL = 0.15;
export const pressUniforms = { uPress: { value: Array.from({ length: MOST }, () => new Vector4()) }, uPressed: { value: 0 } };

/** pressAt(place): xy away from what presses, z how flat, each 0 … 1 */
export const PRESS_GLSL = `
uniform vec4 uPress[ ${MOST} ];
uniform int uPressed;
vec3 pressAt( vec2 p ) {
  vec3 sum = vec3( 0.0 );
  for ( int i = 0; i < ${MOST}; i ++ ) {
    if ( i >= uPressed ) break;
    vec4 at = uPress[ i ];
    vec2 off = p - at.xy;
    float far = length( off ), k = at.w * ( 1.0 - smoothstep( at.z * 0.45, at.z, far ) );
    if ( k > sum.z ) sum = vec3( off / max( far, 0.05 ) * k, k );
  }
  return sum;
}
`;

const soft = (k) => k * k * (3 - 2 * k);

export class Press {
  constructor() { /** @type {Map<any, any>} */ this.live = new Map(); this.traces = []; }

  /** @param {{ id: any, x: number, z: number, r: number, k?: number }[]} sources in metres; r: reach, k: 0 … 1 strength @param {number} dt seconds */
  update(sources, dt) {
    const { live, traces } = this, here = new Set();
    for (const s of sources) {
      here.add(s.id);
      let m = live.get(s.id);
      // First seen, or it was somewhere else: no trace across the land
      if (!m || Math.hypot(s.x - m.x, s.z - m.z) > s.r * 6) live.set(s.id, (m = { x: s.x, z: s.z, r: s.r, k: 0, fromX: s.x, fromZ: s.z }));
      m.x = s.x; m.z = s.z; m.r = s.r;
      m.k += ((s.k ?? 1) - m.k) * (1 - Math.exp(-dt / FALL));
      if (Math.hypot(m.x - m.fromX, m.z - m.fromZ) < s.r * 0.55) continue;
      if (m.k > 0.1) traces.unshift({ x: m.fromX, z: m.fromZ, r: s.r, k: m.k });
      m.fromX = m.x; m.fromZ = m.z;
    }
    for (const [id, m] of live) if (!here.has(id)) { live.delete(id); if (m.k > 0.1) traces.unshift({ x: m.x, z: m.z, r: m.r, k: m.k }); }
    for (const t of traces) t.k -= dt / RISE;
    this.traces = traces.filter((t) => t.k > 0).slice(0, MOST);
    // What is there now comes first, then the newest traces
    const { uPress: { value: out }, uPressed } = pressUniforms;
    let n = 0;
    for (const m of [...live.values(), ...this.traces]) if (n < MOST && m.k > 0.02) out[n++].set(m.x, m.z, m.r, soft(Math.min(1, m.k)));
    uPressed.value = n;
  }

  clear() { this.live.clear(); this.traces.length = 0; pressUniforms.uPressed.value = 0; }
}
