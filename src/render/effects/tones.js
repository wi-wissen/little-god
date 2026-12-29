// Main tones of fire, lava and rifts (linear light, before tone mapping). ACES pulls bright colours towards white: what is to stay orange must
// be saturated and not bright. toneMapped() computes what arrives on the screen, for the tests.

import * as T from 'three';

/** [good, evil] */
export const TONES = {
  flameEdge: [[0.62, 0.035, 0.002], [0.01, 0.05, 0.5]], flameBody: [[1.0, 0.16, 0.012], [0.05, 0.3, 1.0]], flameCore: [[1.7, 1.05, 0.42], [0.8, 1.35, 1.7]],
  lavaFoot: [[0.42, 0.022, 0.002], [0.008, 0.06, 0.4]], lava: [[0.95, 0.13, 0.008], [0.04, 0.32, 0.95]], lavaVent: [[1.1, 0.3, 0.025], [0.08, 0.46, 1.1]], lavaCrust: [[0.035, 0.012, 0.007], [0.008, 0.012, 0.025]],
  basalt: [[0.022, 0.018, 0.016], [0.012, 0.014, 0.022]], basaltLight: [[0.085, 0.07, 0.06], [0.055, 0.065, 0.095]],
  depth: [[0.004, 0.003, 0.002], [0.002, 0.003, 0.006]], wall: [[0.075, 0.042, 0.022], [0.035, 0.045, 0.07]], soil: [[0.06, 0.036, 0.02], [0.028, 0.032, 0.046]], riftLight: [[1.0, 0.2, 0.015], [0.08, 0.45, 1.05]],
  stone: [[0.1, 0.066, 0.042], [0.035, 0.04, 0.06]], stoneLight: [[0.17, 0.13, 0.09], [0.07, 0.085, 0.125]],
};
const vec = (c) => `vec3( ${c.map((v) => v.toFixed(4)).join(', ')} )`;
/** A tone as GLSL: mixed by `evil` */
export const glsl = (name) => `mix( ${vec(TONES[name][0])}, ${vec(TONES[name][1])}, evil )`;
/** Share of the light that is added; by day flames must cover, or the bright ground bleaches them */
export const FLAME_GLOW = { night: 0.6, day: 0.08 };

const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
/** The renderer's way from linear light to the screen (three: ACESFilmicToneMapping, then sRGB). @returns {number[]} 0 … 1 */
export function toneMapped([r, g, b], exposure = 1) {
  const k = exposure / 0.6, R = r * k, G = g * k, B = b * k;
  const x = fit(0.59719 * R + 0.35458 * G + 0.04823 * B), y = fit(0.076 * R + 0.90834 * G + 0.01566 * B), z = fit(0.0284 * R + 0.13383 * G + 0.83777 * B);
  return [1.60475 * x - 0.53108 * y - 0.07367 * z, -0.10208 * x + 1.10813 * y - 0.00605 * z, -0.00327 * x - 0.07276 * y + 1.07602 * z].map((v) => T.MathUtils.clamp(v, 0, 1)).map((v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
}
/** Colour on the screen over a ground (0 … 1, as displayed), blended as END in shared.js does */
export const over = (tone, ground, a, glow) => toneMapped(tone).map((v, i) => Math.min(1, v * a + ground[i] * (1 - a * (1 - glow))));
