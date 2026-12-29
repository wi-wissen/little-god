import { expect, it } from 'vitest';
import { accept } from '../../src/render/extras.js';
import { made } from '../../src/render/extrasWorker.js';
import { fine } from '../../src/render/models/buildings/fine.js';
import { createHand } from '../../src/render/models/hand.js';
import { prop, TYPES } from '../../src/render/models/props.js';

const numbers = (g) => [['index', g.index], ...Object.entries(g.attributes)].filter(([, a]) => a).map(([k, a]) => [k, a.itemSize, a.normalized, a.array.constructor.name, Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength).toString('base64')]);

it('hand and scaffolds from the worker are the same bit for bit', () => {
  const skin = () => createHand().object.getObjectByName('skin').geometry, before = numbers(skin()), want = [0, 1, 2, 3].map((v) => TYPES.scaffold(v));
  for (const v of [undefined, 0, 1, 2, 3]) accept(structuredClone(made(v)));
  expect(numbers(skin())).toEqual(before);
  want.forEach((w, v) => {
    const { parts, ...rest } = prop('scaffold', v), { parts: old, ...more } = w;
    expect(rest).toEqual(more); expect(parts.map((p) => p.material)).toEqual(old.map((p) => p.material));
    parts.forEach((p, i) => { expect(p.material).toBe(old[i].material); expect(numbers(p.geometry)).toEqual(numbers(old[i].geometry)); });
  });
  // On low quality plants are plainer: no scaffold has any
  fine.cards = !fine.cards;
  want.forEach((w, v) => TYPES.scaffold(v).parts.forEach((p, i) => expect(numbers(p.geometry)).toEqual(numbers(w.parts[i].geometry))));
  fine.cards = !fine.cards;
});
