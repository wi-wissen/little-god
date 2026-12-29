// Shared between Mira's close-up face and the 6–17 m models.
import assert from 'node:assert/strict';
import { BufferAttribute } from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';

await MeshoptSimplifier.ready;

export function reduce(g, count, moves) {
  if (count >= g.index.count / 3) return g.index;
  const { position, normal, uv } = g.attributes;
  const lock = new Uint8Array(position.count);
  // Keep the entire moving eyelid. A surviving blink morph alone does not ensure the eye closes.
  const blink = moves && g.morphAttributes.position[moves.indexOf('blink')];
  const attrs = [
    [normal, 0.16],
    [uv, 0.4],
  ];
  if (moves) for (const move of ['ah', 'oh', 'smile']) attrs.push([g.morphAttributes.position[moves.indexOf(move)], 6]);
  const weights = attrs.flatMap(([a, w]) => (a ? Array(a.itemSize).fill(w) : []));
  const aux = new Float32Array(position.count * weights.length);
  let at = 0;
  for (let i = 0; i < position.count; i++) {
    if (blink && Math.hypot(blink.getX(i), blink.getY(i), blink.getZ(i)) > 0.0005) lock[i] = 1;
    for (const [a] of attrs) if (a) for (let k = 0; k < a.itemSize; k++) aux[at++] = a.getComponent(i, k);
  }
  const [ix] = MeshoptSimplifier.simplifyWithAttributes(
    g.index.array,
    position.array,
    3,
    aux,
    weights.length,
    weights,
    lock,
    count * 3,
    0.15,
    ['Permissive'],
  );
  assert(ix.length && ix.length % 3 === 0 && ix.every((i) => i < position.count));
  return new BufferAttribute(ix, 1);
}
