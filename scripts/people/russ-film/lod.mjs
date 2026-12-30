// Resample the original parametric panels, keeping their material attributes,
// vertex normals and rig weights. Every Shape.sheet owns its grid of vertices.
import * as T from 'three';
function resolution(U, V, wrapped, mat, low) {
  const size = (u, v) => [Math.min(U, u), Math.min(V, v)];
  if (U === 28 && V === 10 && mat === 4) return size(low ? 10 : 12, 3); // toe and sole
  // The crossing laces read even at dialogue size. Sample the curve at its crest.
  if (U === 5 && V === 4 && mat === 4) return size(3, 2);
  if (U === 6 && V === 26 && mat === 4) return size(3, low ? 6 : 8); // collar trim
  if (U === 6 && V === 36 && mat === 2) return size(3, low ? 9 : 12); // bow
  if (U === 6 && V === 68 && mat === 2) return size(3, low ? 17 : 20); // sash
  if (U === 22 && (V === 27 || V === 28)) return size(7, low ? 9 : 10);
  // Fine fibres, rivets and piping are below a pixel for much of the dialogue.
  if (wrapped && V <= 4 && U <= 9 && !(mat === 2 && V === 1)) return null;
  if (mat === 1) {
    if (!wrapped) return null; // nail
    if (U === 10) return size(low ? 4 : 5, low ? 5 : 6);
    if (V === 22) return size(low ? 7 : 8, low ? 9 : 11);
    if (U === 14 || U === 16) return size(4, 3);
    return size(low ? 5 : 7, low ? 4 : 5);
  }
  if (mat === 5 && !wrapped) return size(2, 4); // pointed wing leaves
  if (U === 5 && V === 8) return null;
  if (U === 156 && mat >= 6) return size(low ? 26 : 39, low ? 5 : 6);
  if (U >= 96) return size(low ? 26 : 38, low ? 5 : 6);
  if (U <= 7 && V >= 15) {
    if (mat !== 2 || V >= 36) return null;
    return size(3, low ? 6 : 9);
  }
  if (U === 40 && V === 22) return size(low ? 9 : 13, low ? 6 : 9);
  if (U === 32 && V === 18) return size(8, 7);
  if (mat === 0 && V === 18) return size(low ? 5 : 6, low ? 8 : 11);
  if (!wrapped) return size(Math.max(3, Math.round(U * (low ? 0.23 : 0.33))), Math.max(4, Math.round(V * (low ? 0.27 : 0.37))));
  if (V === U / 2 && U < 15) return size(4, 3);
  if (V === U / 2 && U >= 15) return size(6, 4);
  if (mat === 2 && U === 7 && V === 1) return size(4, 1);
  if (U === 16 && V === 6) return size(low ? 6 : 7, 2);
  if (U === 20 && V === 5) return size(low ? 6 : 8, low ? 2 : 3);
  if (mat === 2 && U === 7) return size(4, low ? 8 : 12);
  return size(Math.max(3, Math.round(U * (low ? 0.25 : 0.29))), Math.max(2, Math.round(V * (low ? 0.26 : 0.32))));
}
export function sample(g, low, name) {
  const d = new T.BufferGeometry(),
    index = [],
    vertices = [],
    ix = g.index.array;
  const sleeves = name === 'flaum';
  const position = g.attributes.position;
  const pole = (k) => position.getX(k) === position.getX(k + 1) && position.getY(k) === position.getY(k + 1) && position.getZ(k) === position.getZ(k + 1);
  let at = 0;
  while (at < ix.length) {
    const start = ix[at],
      stride = ix[at + 1] - start,
      wrap = ix[at + 6 * (stride - 1) + 2] === start;
    const U = stride - (wrap ? 0 : 1);
    const row = 6 * U;
    let V = 0;
    while (at < ix.length && ix[at] === start + V * stride && ix[at + 1] === ix[at] + stride && ix[at + row - 4] === ix[at] + (wrap ? 0 : U)) {
      V++;
      at += row;
    }
    if (!V) throw Error('Expected sheet at index ' + at);
    const mat = Math.round(g.attributes.fx.getZ(start));

    const grid = resolution(U, V, wrap, mat, low);
    if (!grid) continue;
    // Flaum's solid sleeves already cover the upper arms, shoulders and elbows.
    if (sleeves && mat === 1 && wrap && pole(start) && ((U === 24 && V === 12) || (U === 20 && V === 10))) continue;
    const skip = sleeves && mat === 1 && V === 22 ? 14 : 0;
    const [u, v] = skip ? [low ? 6 : 7, 5] : grid,
      w = u + (wrap ? 0 : 1),
      offset = vertices.length;
    const ring = (j) => start + (skip + Math.round((j * (V - skip)) / v)) * stride;
    for (let j = 0; j <= v; j++) {
      // Omit zero-area triangles at the poles of spheres.
      const first = ring(j),
        top = wrap && pole(first),
        bottom = wrap && j < v && pole(ring(j + 1));
      for (let i = 0; i < w; i++) {
        vertices.push(first + Math.round((i * U) / u));
        if (j === v || i === u) continue;
        const a = offset + j * w + i,
          b = offset + j * w + ((i + 1) % w);
        if (!top) index.push(a, a + w, b);
        if (!bottom) index.push(b, a + w, b + w);
      }
    }
  }
  d.setIndex(index);
  for (const [name, a] of Object.entries(g.attributes)) {
    const data = vertices.flatMap((i) => Array.from(a.array.subarray(i * a.itemSize, (i + 1) * a.itemSize)));
    d.setAttribute(name, new T.Float32BufferAttribute(data, a.itemSize));
  }
  return d;
}
