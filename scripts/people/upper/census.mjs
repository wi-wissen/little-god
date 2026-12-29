import { readFileSync, writeFileSync } from 'node:fs';
import { CAST } from '../../../src/render/near/cast.js';
import { createHuman, vary } from '../../../src/render/models/folk/scene/human.js';
import { unpack } from '../../../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../../../src/render/models/folk/scene/variants.js';
function count(name, level) {
  const other = VARIANTS[name],
    file = other?.from ?? name;
  const data = readFileSync('public/folk/human-' + file + level + '.bin');
  const parts = unpack(new Uint8Array(data).buffer);
  const human = createHuman(other ? vary(parts, other) : parts);
  human.setRank?.(4);
  human.setAlignment(1);
  return human.triangles;
}
const all = Object.keys(CAST)
  .filter((n) => !CAST[n][5]?.later)
  .map((name) => ({ name, full: count(name, ''), middle: count(name, '-1') }));
for (const key of ['full', 'middle']) {
  const sorted = all.map((p) => p[key]).sort((a, b) => a - b);
  const m = sorted.length >> 1;
  console.log(
    key,
    all.length,
    sorted[0],
    (sorted[m] + sorted[sorted.length - 1 - m]) / 2,
    sorted.at(-1),
    sorted.filter((n) => n >= 25000).length,
  );
}
writeFileSync('scripts/people/work/upper/census.json', JSON.stringify(all, null, 2));
