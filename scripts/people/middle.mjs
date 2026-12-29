// Bake the 6–17 m level from the near files, e.g. node scripts/people/middle.mjs priestess
// No arguments rebuild all shared models except the separately produced story figures.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BufferAttribute } from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { CAST } from '../../src/render/near/cast.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';
import { tightenParts } from './tight.mjs';

const models = Object.keys(CAST).filter((name) => !CAST[name][5]?.later && CAST[name][5]?.story !== 'mira' && !VARIANTS[name]);
const check = process.argv[2] === '--check';
const names = process.argv.slice(check ? 3 : 2);
const source = new URL('../../public/folk/', import.meta.url);
const out = new URL('mid/', source);

const size = (g) => g.index.count / 3;
function reduce(g, count, moves) {
  if (count >= size(g)) return g.index;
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

// Count the actual eyes, equipment, rank ornaments and cold-side clothes.
// The pose solver may adjust clothes, so evaluate a disposable copy.
function budget(parts) {
  const copy = Object.fromEntries(Object.entries(parts).map(([k, g]) => [k, g.clone()]));
  Object.defineProperty(copy, 'extra', { value: parts.extra });
  const h = createHuman(copy);
  const counts = [];
  for (const rank of h.arms ? [1, 4, 10] : [4]) {
    h.setRank(rank);
    for (const side of [0, 1]) {
      h.setAlignment(side);
      for (const face of [{}, { ah: 1 }]) {
        h.pose(0, { face, raise: !!face.ah });
        counts.push(
          h.meshes.reduce(
            (n, m) => n + (m.visible && m.parent.visible ? (m.geometry.index ?? m.geometry.attributes.position).count / 3 : 0),
            0,
          ),
        );
      }
    }
  }
  h.dispose();
  return [Math.min(...counts), Math.max(...counts)];
}

function simplify(parts) {
  parts.extra.lightweight = true;
  assert(parts.teeth && parts.maw && parts.extra.crowns, 'Run mouths.mjs first');
  parts.face.setIndex(reduce(parts.face, 2150, parts.extra.moves));
  // Preserve the grip, tooth rows, mouth cavity and eyelashes. Adjust the clothing and hair
  // ratios for each costume so small children and heavily equipped soldiers both fit.
  const cloth = Object.entries(parts)
    .filter(([k]) => !['face', 'hands', 'maw', 'teeth', 'lashes'].includes(k))
    .map(([k, g]) => {
      const ratio = ['mane', 'braid', 'tress'].includes(k) ? 0.27 : k === 'boots' ? 0.26 : 0.37;
      return { geometry: g, original: g.index, target: size(g) * ratio };
    });
  let factor = parts.extra.look.arms ? 1.8 : 1;
  let lower = 0,
    upper = 4;
  for (let attempt = 0; attempt < 8; attempt++) {
    for (const { geometry, original, target } of cloth) {
      geometry.setIndex(original);
      geometry.setIndex(reduce(geometry, Math.max(50, Math.floor(target * factor))));
    }
    const [min, max] = budget(parts);
    if (min >= 7000 && max <= 9950 && max >= 8650) return;
    if (max > 9950) upper = factor;
    else lower = factor;
    // Roughly 4k triangles are fixed across trials (face, hands, eyes, mouth).
    // Aim for 9,550 and fall back to bisection if rounded targets overshoot.
    const estimate = (factor * (9550 - 4000)) / (max - 4000);
    factor = estimate > lower && estimate < upper ? estimate : (lower + upper) / 2;
  }
  throw Error('Cannot fit triangle budget ' + budget(parts));
}

await MeshoptSimplifier.ready;
if (!check) mkdirSync(out, { recursive: true });
for (const name of names.length ? names : models) {
  assert(models.includes(name), 'Unknown base model ' + name);
  const raw = readFileSync(new URL('human-' + name + '-1.bin', source));
  const parts = unpack(new Uint8Array(raw).buffer);
  try {
    simplify(parts);
  } catch (e) {
    throw new Error('Failed to build ' + name, { cause: e });
  }
  const { data } = tightenParts(parts);
  const [min, max] = budget(unpack(new Uint8Array(data).buffer));
  assert(min >= 7000 && max <= 10000, name + ': ' + [min, max]);
  const destination = new URL('human-' + name + '.bin', out);
  if (check) assert(readFileSync(destination).equals(data), 'Outdated model ' + name);
  else writeFileSync(destination, data);
  console.log(name, min, max, raw.length, data.length);
}
