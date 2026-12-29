// The light of the surroundings as a small cube picture: sky, horizon, ground and a soft spot around the sun, so that metal, puddles and wet things
// mirror them. The colours are so simple that every level of roughness is computed here, in about a millisecond, and only when they have changed.

import * as T from 'three';

/** Edge of the sharpest level; every further one has half of it. The last one is the light a matt surface gathers. */
export const SIZES = [32, 16, 8, 4];
/** Direction in the world of a point u, v (−1 … 1) on a side of the cube; three.js mirrors x for cubes that are not drawn by itself. */
const SIDES = [(u, v) => [-1, -v, -u], (u, v) => [1, -v, u], (u, v) => [-u, 1, v], (u, v) => [-u, -1, -v], (u, v) => [-u, -v, 1], (u, v) => [u, -v, -1]];
/** @returns {Float32Array} x, y, z, solid angle of all points of a level */
function raster(n) {
  const out = new Float32Array(6 * n * n * 4); let o = 0;
  for (const side of SIDES) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const d = side(((i + 0.5) / n) * 2 - 1, ((j + 0.5) / n) * 2 - 1), l = Math.hypot(d[0], d[1], d[2]);
    out.set([d[0] / l, d[1] / l, d[2] / l, 1 / l ** 3], o); o += 4;
  }
  return out;
}
const RASTERS = SIZES.map(raster), FINE = RASTERS[2];
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Light from one direction. @param {{ sky: any, rim: any, ground: any, sun: any, dir: any, band: number, wet?: number }} s colours, direction of the sun, height of the bright band above the horizon, how wet the land is (alpha)
 * @param {number} soft 0 sharp … 1 @param {number[]} out r, g, b
 */
export function lightFrom(s, x, y, z, soft, out) {
  const { sky, rim, ground, sun, dir } = s, up = step(-0.02 - 0.3 * soft, s.band + 0.5 * soft, y), down = step(0.04 + 0.3 * soft, -0.12 - 0.5 * soft, y);
  const spot = Math.max(0, x * dir.x + y * dir.y + z * dir.z) ** (soft > 0 ? 9 : 40) * (soft > 0 ? 0.45 : 1.6), a = (1 - up) * (1 - down), b = up * (1 - down);
  out[0] = rim.r * a + sky.r * b + ground.r * down + sun.r * spot; out[1] = rim.g * a + sky.g * b + ground.g * down + sun.g * spot; out[2] = rim.b * a + sky.b * b + ground.b * down + sun.b * spot;
  return out;
}

/** Fill all levels. @param {Uint16Array[][]} levels per level six sides, half floats @param {any} s see lightFrom */
export function paintSky(levels, s) {
  const c = [0, 0, 0], h = T.DataUtils.toHalfFloat, wet = h(s.wet ?? 0), from = new Float32Array((FINE.length / 4) * 3);
  for (let i = 0; i < FINE.length / 4; i++) from.set(lightFrom(s, FINE[i * 4], FINE[i * 4 + 1], FINE[i * 4 + 2], 0, c), i * 3);
  SIZES.forEach((n, level) => {
    const R = RASTERS[level], per = n * n;
    for (let i = 0; i < 6 * per; i++) {
      const x = R[i * 4], y = R[i * 4 + 1], z = R[i * 4 + 2];
      if (level < 2) lightFrom(s, x, y, z, level * 0.25, c);
      else {
        // Everything around counts, by the angle; for the last level that is the law of a matt surface
        let r = 0, g = 0, b = 0, all = 0;
        for (let k = 0, o = 0; k < FINE.length; k += 4, o += 3) {
          const q = x * FINE[k] + y * FINE[k + 1] + z * FINE[k + 2]; if (q <= 0) continue;
          const w = (level === 2 ? q ** 7 : q) * FINE[k + 3]; r += from[o] * w; g += from[o + 1] * w; b += from[o + 2] * w; all += w;
        }
        c[0] = r / all; c[1] = g / all; c[2] = b / all;
      }
      const side = levels[level][Math.floor(i / per)], o = (i % per) * 4;
      side[o] = h(c[0]); side[o + 1] = h(c[1]); side[o + 2] = h(c[2]); side[o + 3] = wet;
    }
  });
}

/** Texture that three.js takes as prefiltered. */
export class SkyCube {
  constructor() {
    this.levels = SIZES.map((n) => SIDES.map(() => new Uint16Array(n * n * 4)));
    const faces = (level) => this.levels[level].map((d) => new T.DataTexture(d, SIZES[level], SIZES[level], T.RGBAFormat, T.HalfFloatType));
    const t = this.texture = new T.CubeTexture(/** @type {any} */ (faces(0)), T.CubeReflectionMapping, undefined, undefined, T.LinearFilter, T.LinearMipmapLinearFilter, T.RGBAFormat, T.HalfFloatType);
    // Levels below the first, plus their number: three.js takes the length less one as the last level
    t.mipmaps = /** @type {any} */ (SIZES.slice(1).map((n, i) => ({ image: faces(i + 1), width: n * 2, height: n * 2 })));
    const rest = SIDES.map(() => new T.DataTexture(new Uint16Array(16), 2, 2, T.RGBAFormat, T.HalfFloatType));
    t.mipmaps.push(/** @type {any} */ ({ image: rest, width: 2, height: 2 })); // never read
    t.generateMipmaps = false; /** @type {any} */ (t).isPMREMTexture = true;
  }
  paint(s) { paintSky(this.levels, s); this.texture.needsUpdate = true; }
  dispose() { this.texture.dispose(); }
}
