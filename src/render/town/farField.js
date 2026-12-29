// Fields in the distance: rows as soft waves in the colours that the near tile has on the screen. Where a tile meets a harvested tile its
// rows run down into the soil, so that no side of a box is seen. The shader swaps near and far tiles (FADE_VERT in material.js).

import * as T from 'three';
import { FURROW, HIGH, TILE, cropMaterial, row, swing } from '../nature/crops.js';

const SUNK = -0.55;
/** Colours by level: top of the row, between the rows; good and evil. The tests hold them against the near tile. */
export const TONES = [
  { top: ['#a5724b', '#493c31'], low: ['#8b5e3c', '#382d24'] },
  { top: ['#8f9a4a', '#555530'], low: ['#7c5e3a', '#42362a'] },
  { top: ['#78a045', '#444b28'], low: ['#466426', '#24291a'] },
  { top: ['#ce9e40', '#704821'], low: ['#906622', '#412a18'] },
];
/** The crop and the scarecrow each fade over the last few metres before their limit. */
export const FIELD_FAR = { low: { crop: 140, scarecrow: 170 }, medium: { crop: 180, scarecrow: 230 }, high: { crop: 200, scarecrow: 260 } };
export const BAND = 30;

const bright = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

const cache = new Map();
/**
 * @param {number} level 0 … 3
 * @param {number} [open] sides next to harvested tiles, bits: 1 −x, 2 +x, 4 −z, 8 +z
 */
export function farTile(level, open = 0) {
  const key = `${level}|${open}`;
  let model = cache.get(key);
  if (model) return model;
  // Keep the troughs of harvested rows above the coarser terrain on hills.
  const crop = level > 1, base = crop ? 0.1 : level ? 0.05 : 0.16, nz = 10, xs = [...(open & 1 ? [-2, -1.6, -1] : [-2]), 0, ...(open & 2 ? [1, 1.6, 2] : [2])];
  const { top: crest, low: trough } = TONES[level], top = crest.map((c) => new T.Color(c)), low = trough.map((c) => new T.Color(c));
  const mean = (bright(top[0]) + bright(low[0])) / 2;
  // How much of its height stands at a place; rows sink towards the open sides
  const stand = (x, z) => Math.min(open & 1 ? (x + 2) / 1 : 1, open & 2 ? (2 - x) / 1 : 1, open & 4 ? 0.55 + (z + 2) * 0.55 : 1, open & 8 ? 0.55 + (2 - z) * 0.55 : 1, 1);
  const outside = (x, z) => (open & 1 && x === -2) || (open & 2 && x === 2) || (open & 4 && z === -2) || (open & 8 && z === 2);
  const height = (x, z) => (outside(x, z) ? SUNK : base + (crop ? HIGH[level] * (0.35 + 0.5 * row(z)) : level ? 0.22 * row(z) + 0.04 : FURROW * row(z)) * Math.max(0.1, stand(x, z)));
  const P = [], N = [], C = [], D = [], E = [], U = [], c = new T.Color(), n = new T.Vector3();
  const corner = (x, z) => {
    const y = height(x, z), r = row(z), s = outside(x, z) ? 0 : Math.max(0, Math.min(1, stand(x, z) * 1.2)), q = 0.1, tint = 0.85 + 0.15 * s;
    P.push(x, y, z + swing(x)); E.push(0, 0, 0); U.push(0, level ? -6 : -7); // -6: whole row, -7: bare earth still follows the meadow
    // Gentle light: the plants look up more than the slope of the row does
    n.set(0, 1, ((row(z - q) - row(z + q)) / (2 * q)) * (crop ? 0.16 : 0.2)).normalize(); N.push(n.x, n.y, n.z);
    c.lerpColors(low[0], top[0], r * s).multiplyScalar(tint); C.push(c.r, c.g, c.b); const good = bright(c);
    c.lerpColors(low[1], top[1], r * s).multiplyScalar(tint); D.push(c.r, c.g, c.b, mean / good); // w: factor to the mean, see FADE_VERT
  };
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j < nz; j++) {
    const a = xs[i], b = xs[i + 1], z = (j / nz - 0.5) * TILE, w = ((j + 1) / nz - 0.5) * TILE;
    corner(a, z); corner(a, w); corner(b, z);
    corner(b, z); corner(a, w); corner(b, w);
  }
  const geometry = new T.BufferGeometry(), set = (name, list, size) => geometry.setAttribute(name, new T.Float32BufferAttribute(list, size));
  set('position', P, 3); set('normal', N, 3); set('uv', U, 2); set('color', C, 3); set('aEvil', E, 3); set('aDark', D, 4);
  set('aSway', new Array(P.length / 3).fill(crop ? 0.02 : 0), 1);
  model = { delivered: true, parts: [{ geometry, material: cropMaterial() }], size: [TILE, TILE, HIGH[level] + 0.2], door: [0, 2] };
  cache.set(key, model);
  return model;
}

const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
/** For every tile of a layout its neighbours at −x, +x, −z, +z (own axes): index in the layout or −1. */
export function neighbours(layout) {
  const tiles = layout.map((q, i) => ({ ...q, i, s: Math.sin(q.rot), c: Math.cos(q.rot) })).filter((q) => q.type === 'field_tile'), out = new Map();
  for (const t of tiles) out.set(t.i, SIDES.map(([u, v]) => {
    const a = u * (2 * t.sx + 0.5), b = v * (2 * t.sz + 0.5), x = t.x + a * t.c + b * t.s, z = t.z - a * t.s + b * t.c;
    return tiles.find((o) => { const dx = x - o.x, dz = z - o.z; return o !== t && Math.abs(dx * o.c - dz * o.s) < 2 * o.sx && Math.abs(dx * o.s + dz * o.c) < 2 * o.sz; })?.i ?? -1;
  }));
  return out;
}
