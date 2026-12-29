// What a delivered model needs once before the town can draw it, on plain arrays, so that it runs in a worker (piecesWorker.js) and in
// the main thread alike: the loose pieces in order of their size, the ball around both forms, heights and places of fires and chimneys.

/** Pieces are sorted into these sizes (m); larger ones are always drawn. */
export const SIZES = [0.6, 0.5, 0.4, 0.3, 0.2, 0.15, 0.1];

/** @typedef {{ array: any, size: number }} Flat array of an attribute and numbers per vertex */

/**
 * @param {Record<string, Flat>} attributes without an index; position and aEvil in metres @param {boolean} oneSided material that shows front faces only
 * @returns {{ arrays: Record<string, any>, under: number, ends: number[] }} under: vertices at the start that face straight down, invisible
 *   from above; ends[k]: end of the range when pieces smaller than SIZES[k] are left out
 */
export function sortArrays(attributes, oneSided) {
  const P = attributes.position.array, E = attributes.aEvil?.array, n = attributes.position.count ?? P.length / 3, up = new Int32Array(n);
  for (let i = 0; i < n; i++) up[i] = i;
  const find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  // Corners at the same place belong together; two places with the same number only make a piece larger
  let room = 1024; while (room < n * 2) room *= 2;
  const slots = new Int32Array(room).fill(-1), keys = new Int32Array(room), mask = room - 1;
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const key = (Math.imul(Math.round(P[j] * 500), 73856093) ^ Math.imul(Math.round(P[j + 1] * 500), 19349663) ^ Math.imul(Math.round(P[j + 2] * 500), 83492791)) | 0;
    let s = (key ^ (key >>> 15)) & mask;
    while (slots[s] >= 0 && keys[s] !== key) s = (s + 1) & mask;
    if (slots[s] < 0) { slots[s] = i; keys[s] = key; } else up[find(i)] = find(slots[s]);
    if (i % 3) up[find(i)] = find(i - (i % 3));
  }
  // Boxes of every piece, good and evil: smallest and largest corner
  const id = new Int32Array(n).fill(-1), box = [];
  for (let i = 0, j = 0; i < n; i++, j += 3) {
    const r = find(i); let k = id[r];
    if (k < 0) { k = id[r] = box.length; for (let q = 0; q < 2; q++) box.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity); }
    for (let q = 0; q < 3; q++) {
      const a = P[j + q], b = E ? a + E[j + q] : a;
      if (a < box[k + q]) box[k + q] = a; if (a > box[k + 3 + q]) box[k + 3 + q] = a;
      if (b < box[k + 6 + q]) box[k + 6 + q] = b; if (b > box[k + 9 + q]) box[k + 9 + q] = b;
    }
  }
  // Long thin beams stay longer than small balls
  const sizeOf = (k) => { const [a, b] = [box[k + 3] - box[k], box[k + 4] - box[k + 1], box[k + 5] - box[k + 2]].sort((x, y) => y - x); return Math.min(Math.sqrt(a * b), b * 3); };
  const binOf = new Uint8Array(box.length / 12);
  for (let k = 0; k < binOf.length; k++) { const s = Math.max(sizeOf(k * 12), sizeOf(k * 12 + 6)), q = SIZES.findIndex((least) => s >= least); binOf[k] = 1 + (q < 0 ? SIZES.length : q); }
  const down = (i, evil) => {
    const at = (j) => (evil && E ? P[j] + E[j] : P[j]), j = i * 3, x = at(j), y = at(j + 1), z = at(j + 2), bx = at(j + 3) - x, by = at(j + 4) - y, bz = at(j + 5) - z, cx = at(j + 6) - x, cy = at(j + 7) - y, cz = at(j + 8) - z;
    const u = by * cz - bz * cy, v = bz * cx - bx * cz, w = bx * cy - by * cx, l = Math.sqrt(u * u + v * v + w * w);
    return l < 1e-9 || v < -0.999 * l;
  };
  const tris = Math.floor((n + 2) / 3), bin = new Uint8Array(tris), sums = new Uint32Array(SIZES.length + 3);
  for (let t = 0; t < tris; t++) { const i = t * 3; bin[t] = oneSided && down(i, false) && down(i, true) ? 0 : binOf[id[find(i)] / 12]; sums[bin[t] + 1]++; }
  for (let k = 1; k < sums.length; k++) sums[k] += sums[k - 1];
  const under = sums[1] * 3, ends = SIZES.map((_, k) => sums[k + 2] * 3), place = new Uint32Array(tris), arrays = {};
  for (let t = 0; t < tris; t++) place[t] = sums[bin[t]]++;
  for (const name in attributes) {
    const { array, size } = attributes[name], out = (arrays[name] = new array.constructor(array.length)), w = size * 3;
    for (let t = 0; t < tris; t++) { let a = t * w, b = place[t] * w; for (const end = a + w; a < end;) out[b++] = array[a++]; }
  }
  return { arrays, under, ends };
}

/** Ball around the good and the evil form: [x, y, z, radius] */
export function ballOf(P, E) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let q = 0; q < 3; q++) { const a = P[i + q], b = E ? a + E[i + q] : a; if (a < lo[q]) lo[q] = a; if (b < lo[q]) lo[q] = b; if (a > hi[q]) hi[q] = a; if (b > hi[q]) hi[q] = b; }
  const [w, h, d] = hi.map((v, q) => v - lo[q]);
  return [...lo.map((v, q) => (v + hi[q]) * 0.5), Math.sqrt(w * w + h * h + d * d) * 0.5];
}

/**
 * Height of a model (good, evil) and the places of its fires and chimneys in both forms.
 * @param {{ position: any, aEvil?: any }[]} parts @param {any} model fires, smoke, slots, plaque: { at }
 */
export function placesOf(parts, model) {
  let good = 0, evil = 0;
  for (const { position: P, aEvil: E } of parts) for (let i = 1; i < P.length; i += 3) { good = Math.max(good, P[i]); evil = Math.max(evil, P[i] + (E ? E[i] : 0)); }
  /** Places are given for the good form: move with the corners around them. The median ignores decoration that only one side has. */
  const both = ([x, y, z, evilY, only = 0]) => {
    if (evilY !== undefined) return { x, y, z, ex: x, ey: evilY, ez: z, only };
    let best = Infinity;
    const near = [[], [], []], far = (P, i) => { const a = P[i] - x, b = P[i + 1] - y, c = P[i + 2] - z; return Math.sqrt(a * a + b * b + c * c); };
    for (const { position: P, aEvil: E } of parts) if (E) for (let i = 0; i < P.length; i += 3) best = Math.min(best, far(P, i));
    for (const { position: P, aEvil: E } of parts) if (E) for (let i = 0; i < P.length; i += 3) if (far(P, i) < best + 0.4) { near[0].push(E[i]); near[1].push(E[i + 1]); near[2].push(E[i + 2]); }
    const [ex, ey, ez] = near.map((l) => (l.length ? l.sort((a, b) => a - b)[l.length >> 1] : 0));
    return { x, y, z, ex: x + ex, ey: y + ey, ez: z + ez, only };
  };
  return { good, evil, fires: (model.fires ?? []).map(both), smoke: (model.smoke ?? []).map(both), slots: (model.slots ?? []).map(both), plaque: model.plaque ? both(model.plaque.at) : null };
}

/**
 * All of it for one model. parts: { attributes, oneSided } @param {{ parts: { attributes: Record<string, Flat>, oneSided: boolean }[], places: any, sort: boolean }} job
 * @returns {{ parts: any[], places: any, buffers: ArrayBuffer[] }}
 */
export function prepared({ parts, places, sort }) {
  const buffers = [], out = parts.map(({ attributes: a, oneSided }) => {
    const ball = ballOf(a.position.array, a.aEvil?.array), s = sort ? sortArrays(a, oneSided) : null;
    if (s) for (const k in s.arrays) buffers.push(s.arrays[k].buffer);
    return { ball, ...s };
  });
  return { parts: out, places: placesOf(parts.map(({ attributes: a }) => ({ position: a.position.array, aEvil: a.aEvil?.array })), places), buffers };
}
