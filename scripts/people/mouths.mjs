// Upgrade existing files without rebuilding hair, clothes or hands.
// Run before generating the intermediate level.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { tightenParts } from './tight.mjs';
import { fitMouth, keepPortrait } from './crowns.mjs';
const dir = new URL('../../public/folk/', import.meta.url);
const names = readdirSync(dir)
  .filter((f) => /^human-.*-1\.bin$/.test(f))
  .map((f) => f.slice(6, -6));
for (const name of names) {
  if (keepPortrait(name) || (process.argv[2] && !process.argv.slice(2).includes(name))) continue;
  const pair = ['', '-1'].map((level) => new URL('human-' + name + level + '.bin', dir));
  const [full, near] = pair.map((url) => unpack(new Uint8Array(readFileSync(url)).buffer));
  if (full.extra.crowns && near.extra.crowns) continue;
  fitMouth(name, full, near, full.extra, near.extra);
  const output = [full, near].map((p) => tightenParts(p).data);
  for (const [i, url] of pair.entries()) writeFileSync(url, output[i]);
  console.log(
    name,
    output.map((a) => a.length),
  );
}
