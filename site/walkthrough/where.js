// Where a place of the game lies on the map of its land (public/site/heft-map-<land>-<good|evil>-*). maps.json comes from npm run site:pictures heft-map*, never by hand:
//   land → { size, places: { name: { x, z, left, top, seen } }, ground: { step, left: [[…]], top: [[…]] } }, x and z in metres, left and top as shares of the picture

/** @param {any} map a land of maps.json, or a file of scripts/look/map.mjs @param {number} x metres @param {number} z @returns {{ left: number, top: number } | null} shares of the picture, null: outside or behind a mountain */
export function whereOf(map, x, z) {
  const { step, left, top } = map.ground, i = Math.floor(x / step), j = Math.floor(z / step), u = x / step - i, v = z / step - j;
  const mix = (g) => { const c = [g[j]?.[i], g[j]?.[i + 1], g[j + 1]?.[i], g[j + 1]?.[i + 1]]; return c.some((q) => q == null) ? null : (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v; };
  const a = mix(left), b = mix(top); return a === null || b === null ? null : { left: a, top: b };
}

/** For map() of site/guide/parts.js: percent from the left and from the top. @param {any} map @param {string | number[]} place a name out of `places`, or [x, z] in metres @returns {{ x: number, y: number }} */
export function mark(map, place) {
  const p = typeof place === 'string' ? map.places[place] : whereOf(map, place[0], place[1]); if (!p) throw new Error(`Not on the map: ${place}`);
  return { x: +(p.left * 100).toFixed(1), y: +(p.top * 100).toFixed(1) };
}
