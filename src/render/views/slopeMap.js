// Slope of the ground as a texture with one point per grid point. Colours and light read it per pixel, so they look the same on
// every level of detail; from the corners of coarse triangles, snow and rock would get teeth.

import * as T from 'three';
import { GRID } from '../../sim/terrain.js';

const LAST = GRID - 1, half = T.DataUtils.toHalfFloat, clamp = (v) => (v < 0 ? 0 : v > LAST ? LAST : v);
/** How far a change of a normal reaches, in points */
export const REACH = 2;

/**
 * x, z of the normal, steepness (0 flat … 1 upright) evened out, steepness of the steepest place around.
 * @param {Float32Array} normals @param {(v: number) => number} [to] encoding
 */
export function fillSlope(normals, out, { i0, j0, i1, j1 }, to = half) {
  const w = i1 - i0 + 3, most = new Float32Array(w * (j1 - j0 + 3)), steep = (i, j) => 1 - normals[(clamp(j) * GRID + clamp(i)) * 3 + 1];
  for (let j = j0 - 1; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) {
    let m = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const s = steep(clamp(i) + a, clamp(j) + b); if (s > m) m = s; }
    most[(j - j0 + 1) * w + i - i0 + 1] = m;
  }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * GRID + i;
    let mean = 0, wide = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const g = (a ? 1 : 2) * (b ? 1 : 2); mean += g * steep(i + a, j + b); wide += g * most[(j - j0 + 1 + b) * w + i - i0 + 1 + a]; }
    out[k * 4] = to(normals[k * 3]); out[k * 4 + 1] = to(normals[k * 3 + 2]); out[k * 4 + 2] = to(mean / 16); out[k * 4 + 3] = to(wide / 16);
  }
}

export function createSlopeMap() {
  const data = new Uint16Array(GRID * GRID * 4), texture = new T.DataTexture(data, GRID, GRID, T.RGBAFormat, T.HalfFloatType);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  const map = {
    texture, data,
    /** The whole texture waits for its upload */
    full: true,
    /** @param {Float32Array} normals of all points @param {{ i0: number, j0: number, i1: number, j1: number }} r points whose normals changed */
    update(normals, r) {
      const q = { i0: Math.max(0, r.i0 - REACH), j0: Math.max(0, r.j0 - REACH), i1: Math.min(LAST, r.i1 + REACH), j1: Math.min(LAST, r.j1 + REACH) }, all = q.i1 - q.i0 === LAST && q.j1 - q.j0 === LAST;
      fillSlope(normals, data, q);
      if (all || texture.updateRanges.length > 2000) { texture.clearUpdateRanges(); map.full = true; } else if (!map.full) for (let j = q.j0; j <= q.j1; j++) texture.addUpdateRange((j * GRID + q.i0) * 4, (q.i1 - q.i0 + 1) * 4);
      texture.needsUpdate = true;
    },
    dispose() { texture.dispose(); texture.onUpdate = null; },
  };
  texture.onUpdate = () => { map.full = false; };
  return map;
}
