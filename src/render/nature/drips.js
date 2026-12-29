// Where water runs from the roofs: points along the eaves of a building. Pure logic for views/drips.js.

/** Eaves lie at this share of the height, but no higher than this (m); metres they stand out over the wall */
const SHARE = 0.46, TOP = 3.4, OUT = 0.35;

/** How strongly it drips, 0 … 1: all through the rain, most right after it, then ever less while things dry. @param {{ rain: number, wet: number, snow: number }} w weatherLook.js */
export const dripsOf = (w) => Math.max(0, Math.min(1, (w.wet - 0.12) * 1.3)) * (1 - 0.35 * w.rain) * (1 - w.snow);

/**
 * A point at the edge of the roof. The drops always fall from the same places, two to the metre.
 * @param {{ x: number, z: number, w: number, d: number, h: number, rot: number }} b in mm and 1/4096 turns @param {number} at 0 … 1 once around
 * @returns {{ x: number, z: number, up: number }} metres; up: above the ground
 */
export function eaveAt(b, at) {
  const w = b.w / 2000 + OUT, d = b.d / 2000 + OUT, way = Math.round(at * 8 * (w + d)) / 2, a = (b.rot * Math.PI) / 2048, s = Math.sin(a), c = Math.cos(a);
  const [u, v] = way < 2 * w ? [way - w, -d] : way < 2 * (w + d) ? [w, way - 2 * w - d] : way < 4 * w + 2 * d ? [3 * w + 2 * d - way, d] : [-w, 4 * w + 3 * d - way];
  return { x: b.x / 1000 + u * c + v * s, z: b.z / 1000 - u * s + v * c, up: Math.min(TOP, (b.h / 1000) * SHARE) };
}
