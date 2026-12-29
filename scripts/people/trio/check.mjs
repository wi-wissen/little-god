// Run after the bake. Verify the actual compressed files, including both palettes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { read, STREAMS } from '../../../src/render/near/farFile.js';
import { profiles } from './profiles.mjs';
for (const name of Object.keys(profiles)) {
  const dir = 'scripts/people/work/trio/' + name + '/';
  for (const limit of [1000, 3000]) {
    const { people } = read(gunzipSync(readFileSync(dir + 'm' + limit + '.bin')));
    assert.equal(people.length, 1);
    assert.equal(people[0].name, name);
    const [{ points, triangles, data, index }] = people[0].levels;
    assert.ok(triangles > 0 && triangles <= limit);
    assert.equal(data.length, STREAMS * points);
    assert.equal(index.length, triangles * 3);
    assert.ok(index.every((id) => id < points));
    assert.equal(new Set(index).size, points);
    const layers = new Set(data.subarray(19 * points));
    for (const layer of [1, 2, 4, profiles[name].shield ? 6 : 5]) assert.ok(layers.has(layer), name + ' missing layer ' + layer);
    for (const start of [13, 16]) assert.ok(data.subarray(start * points, (start + 3) * points).some(Boolean));
    const src = JSON.parse(readFileSync(dir + 'm' + limit + '.json'));
    for (const key of ['p', 'n', 'bound', 'good', 'evil']) assert.ok(src[key].flat().every(Number.isFinite), name + ' ' + key);
    console.log(name, points, triangles);
  }
  const atlas = readFileSync(dir + 'bake192.webp');
  assert.equal(atlas.toString('ascii', 8, 12), 'WEBP');
  assert.equal(atlas.toString('ascii', 12, 16), 'VP8 ');
  assert.equal(atlas.readUInt16LE(26) & 16383, 192);
  assert.equal(atlas.readUInt16LE(28) & 16383, 384);
}
