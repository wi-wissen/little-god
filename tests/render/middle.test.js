import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { CAST } from '../../src/render/near/cast.js';
import { createHuman, vary } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { isTight } from '../../src/render/models/folk/scene/tight.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';

const names = Object.keys(CAST).filter((n) => !CAST[n][5]?.later);
function read(file) {
  const b = readFileSync(new URL('../../public/folk/' + file + '.bin', import.meta.url));
  expect(isTight(b)).toBe(true);
  return unpack(new Uint8Array(b).buffer);
}

function eyelids(parts) {
  const g = parts.face,
    d = g.morphAttributes.position[parts.extra.moves.indexOf('blink')];
  const moved = [];
  for (let i = 0; i < d.count; i++) {
    if (Math.hypot(d.getX(i), d.getY(i), d.getZ(i)) > 0.0005)
      moved.push([g.attributes.position, d].map((a) => [a.getX(i), a.getY(i), a.getZ(i)].join(',')).join(' '));
  }
  return moved.sort();
}

it.each(names)('middle model %s keeps its rig, moving details and triangle budget', (name) => {
  const variant = VARIANTS[name], source = variant?.from ?? name;
  const near = read('human-' + source + '-1'),
    mid = read('mid/human-' + source);
  expect(mid.extra).toEqual({ ...near.extra, lightweight: true });
  expect(Object.keys(mid)).toEqual(Object.keys(near));
  expect(eyelids(mid)).toEqual(eyelids(near));
  for (const k of ['teeth', 'maw', 'lashes', 'hands']) {
    const a = near[k],
      b = mid[k];
    expect(b.index.count).toBe(a.index.count);
    expect(b.attributes.position.array.every((v, i) => v === a.attributes.position.array[i])).toBe(true);
  }
  for (const g of Object.values(mid)) {
    const n = g.attributes.position.count;
    expect(new Set(g.index.array).size).toBe(n);
    expect(g.index.array.every((v) => v < n)).toBe(true);
    for (const a of [...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat()]) expect(a.count).toBe(n);
  }

  // The headwear and weapons of a fitted variant count towards the same limit.
  const h = createHuman(variant ? vary(mid, variant) : mid);
  try {
    for (const rank of h.arms ? [1, 4, 10] : [4]) {
      h.setRank(rank);
      for (const good of [0, 1]) {
        h.setAlignment(good);
        for (const speaking of [false, true]) {
          h.pose(0, { face: speaking ? { ah: 1, blink: 1 } : {}, raise: speaking });
          expect(h.parts.teeth.visible).toBe(speaking);
          const visible = h.meshes.filter((m) => m.visible && m.parent.visible);
          const triangles = visible.reduce((n, m) => n + (m.geometry.index ?? m.geometry.attributes.position).count / 3, 0);
          expect(triangles).toBeGreaterThanOrEqual(7000);
          expect(triangles).toBeLessThanOrEqual(10000);
        }
      }
    }
  } finally {
    h.dispose();
  }
});
