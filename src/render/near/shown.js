/** Citizens whose picture stands somewhere else than the simulation says (small scenes): id → { x, z } in metres. Written by scenes.js, read by the camera. */
export const shown = /** @type {Map<number, { x: number, z: number }>} */ (new Map());
