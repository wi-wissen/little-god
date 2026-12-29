import { readFileSync, readdirSync } from 'node:fs';
import { Ray, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { unpack } from '../../src/render/models/folk/scene/pack.js';

const dir = new URL('../../public/folk/', import.meta.url);
const nearFiles = readdirSync(dir).filter((f) => /^human-.*?-1\.bin$/.test(f));

// Visible teeth are more useful than a non-empty geometry buffer.
// Cast frontal rays at the central incisor of a speaking or smiling face.
function exposedHeight(parts, pose) {
  const x = 0.003;
  const y = Math.min(
    ...parts.teeth.attributes.position.array.filter((_, n) => n % 3 === 1 && parts.teeth.attributes.uv.getY((n - 1) / 3) >= 0),
  );
  const rays = Array.from({ length: 20 }, (_, i) => new Ray(new Vector3(x, y + 0.0005 * i, 0.6), new Vector3(0, 0, -1)));
  const hits = rays.map(() => ({ part: null, z: -1 })),
    hit = new Vector3(),
    offset = new Vector3();
  for (const key of ['teeth', 'face', 'maw']) {
    const mesh = parts[key],
      index = mesh.index.array,
      positions = mesh.attributes.position;
    const posed = Array.from({ length: positions.count }, (_, i) => {
      const v = new Vector3().fromBufferAttribute(positions, i);
      for (const [move, scale] of Object.entries(pose)) {
        const shape = mesh.morphAttributes.position[parts.extra.moves.indexOf(move)];
        v.addScaledVector(offset.fromBufferAttribute(shape, i), scale);
      }
      return v;
    });
    for (let i = 0; i < index.length; i += 3) {
      const a = posed[index[i]],
        b = posed[index[i + 1]],
        c = posed[index[i + 2]];
      if (Math.min(a.x, b.x, c.x) > x || Math.max(a.x, b.x, c.x) < x) continue;
      rays.forEach((ray, j) => {
        if (ray.intersectTriangle(a, b, c, false, hit) && hit.z > hits[j].z) hits[j] = { part: key, z: hit.z };
      });
    }
  }
  return 0.5 * hits.filter((h) => h.part === 'teeth').length;
}

it.each(nearFiles)('%s keeps distinct crowns and an animated jaw', (file) => {
  const parts = unpack(new Uint8Array(readFileSync(new URL(file, dir))).buffer);
  expect(parts.extra.crowns).toBe(true);
  const { teeth, maw } = parts;
  expect(maw.index.count).toBeGreaterThan(0);
  const { uv } = teeth.attributes,
    ids = new Set();
  const ah = teeth.morphAttributes.position[parts.extra.moves.indexOf('ah')];
  let bottom = 0;
  for (let i = 0; i < uv.count; i++) {
    const lower = uv.getY(i) < 0;
    ids.add(Math.floor(uv.getX(i)) + (lower ? 10 : 0));
    if (lower) bottom = Math.min(bottom, ah.getY(i));
  }
  expect(ids.size).toBe(20);
  expect(bottom).toBeLessThan(-0.004);
  expect(exposedHeight(parts, { grin: 0.86, ah: 0.12 })).toBeGreaterThan(1.5);
  if (file === 'human-soldier-fjell-sword-1.bin') expect(exposedHeight(parts, { smile: 0.38, ah: 0.5 })).toBeGreaterThan(1);
});

// Compare both position and displacement. Index order changes during packing.
function blinkPoints({ face, extra }) {
  const pos = face.attributes.position;
  const blink = face.morphAttributes.position[extra.moves.indexOf('blink')];
  const points = [];
  const delta = new Vector3();
  for (let i = 0; i < blink.count; i++) {
    if (delta.fromBufferAttribute(blink, i).length() > 0.0005)
      points.push([pos.getX(i), pos.getY(i), pos.getZ(i), ...delta.toArray()].join(','));
  }
  return points.sort();
}

it.each(nearFiles.filter((file) => file.startsWith('human-mira-')))('%s keeps dialog eyelids and teeth through growth', (file) => {
  const read = (f) => unpack(new Uint8Array(readFileSync(new URL(f, dir))).buffer);
  const full = read(file.replace('-1.bin', '.bin'));
  const near = read(file);
  const blink = blinkPoints(full);
  expect(blink.length).toBeGreaterThan(0);
  expect(blinkPoints(near)).toEqual(blink);
  expect(exposedHeight(full, { grin: 0.86, ah: 0.12 })).toBeGreaterThan(1.5);
});
