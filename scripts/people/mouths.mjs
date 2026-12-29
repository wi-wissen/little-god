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
  const input = pair.map((url) => readFileSync(url));
  const [full, near] = input.map((b) => unpack(new Uint8Array(b).buffer));
  const ready = full.extra.crowns;
  // Refresh Mira's reduced face after the in-between ages have been warped.
  if (ready && near.extra.crowns && !name.startsWith('mira-')) continue;
  fitMouth(name, full, near, full.extra, near.extra);
  const output = [ready ? input[0] : tightenParts(full).data, tightenParts(near).data];
  for (const [i, url] of pair.entries()) if (!input[i].equals(output[i])) writeFileSync(url, output[i]);
  console.log(
    name,
    output.map((a) => a.length),
  );
}
