// Replace the coarse head cap with the outside of the painted hair, using
// only its previous triangle allowance. Keep the 220-triangle records verbatim.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync, gunzipSync } from 'node:zlib';
import { read, STREAMS, TRIANGLES, UNIT, LIMB } from '../../src/render/near/farFile.js';
import { centre, CLOTH } from '../../src/render/near/farCloth.js';
const { floor, round, atan2, PI, min, max, hypot } = Math;
const dir = 'scripts/people/work/far/heads/',
  path = 'public/folk/far.bin';
const bytes = gunzipSync(readFileSync(path)),
  base = bytes.readUInt32LE(4) + 8;
const metadata = JSON.parse(bytes.subarray(8, base));
const { people } = read(bytes);
const names = new Set(['priestess', 'soldier-fjell-sword', 'boy', 'smith']);
// Make the plaits and boot cuffs continuous. A disconnected piece of trim
// can show daylight between two rings when the knee or neck bends.
function profiles(person) {
  const { name, at } = person,
    extra = [],
    tri = [];
  function rings(sides, rows, bind, good, evil) {
    let last;
    for (const [x, y, z, rx, rz, light] of rows) {
      const row = [];
      for (let i = 0; i < sides; i++) {
        const angle = (2 * PI * (i + 0.5)) / sides,
          s = Math.sin(angle),
          c = Math.cos(angle);
        row.push(extra.length);
        extra.push({
          point: [x + rx * s, y, z + rz * c],
          normal: [s, 0.08, c],
          bind: bind(y),
          light: light * (i % 2 ? 0.94 : 1),
          good,
          evil,
        });
      }
      if (last)
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides;
          tri.push(last[i], last[j], row[i], row[i], last[j], row[j]);
        }
      last = row;
    }
  }
  if (name === 'priestess') {
    rings(
      6,
      [
        [0, 0.82, -0.145, 0.01, 0.012, 0.7],
        [0, 1.03, -0.148, 0.063, 0.029, 0.87],
        [0, 1.23, -0.132, 0.093, 0.045, 1],
        [0, 1.37, -0.115, 0.086, 0.05, 0.86],
        [0, 1.5, -0.076, 0.071, 0.043, 1],
      ],
      (y) => [LIMB.trunk, round(min(0.47, max(0, (y - 1.2) * 1.6)) * 255), 0, 255, 1],
      [66, 51, 43],
      [45, 37, 35],
    );
  }
  if (name === 'soldier-fjell-sword' || name === 'smith') {
    const soldier = name === 'soldier-fjell-sword';
    for (const side of [1, -1]) {
      const x = side * at.foot[0],
        z = at.foot[2],
        top = soldier ? 0.526 : 0.438;
      const toe = x + side * 0.014,
        calf = side * at.shin[0];
      rings(
        6,
        [
          [toe, 0.006, z + 0.061, 0.082, 0.186, 0.4],
          [toe, 0.037, z + 0.061, 0.083, 0.184, 0.87],
          [toe, 0.109, z + 0.048, 0.083, 0.149, 0.92],
          [x, 0.163, z, 0.069, 0.077, 0.64],
          [calf, top - 0.165, z, 0.092, 0.1, 1],
          [calf, top - 0.152, z, 0.109, 0.117, 0.43],
          [calf, top - 0.066, z, 0.109, 0.117, 1.06],
          [calf, top, z, 0.081, 0.08, 0.56],
        ],
        (y) => [side > 0 ? LIMB.legL : LIMB.legR, 255, 255, y < 0.14 ? 255 : 0, 0],
        soldier ? [119, 86, 66] : [92, 67, 48],
        [58, 49, 45],
      );
    }
  }
  return { extra, tri };
}
function body({ name, levels: [{ points: P, index, data }] }) {
  const keep = [];
  const cap = (i) => data[9 * P + i] === LIMB.trunk && data[10 * P + i] > 125;
  const plait = (i) => name === 'priestess' && data[9 * P + i] === LIMB.trunk && data[19 * P + i] === 1;
  const shoe = (i) =>
    (name === 'soldier-fjell-sword' || name === 'smith') && [LIMB.legL, LIMB.legR].includes(data[9 * P + i]) && data[19 * P + i] === 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2];
    if ([a, b, c].every(cap) || [a, b, c].every(plait) || [a, b, c].every(shoe)) continue;
    keep.push(a, b, c);
  }
  return keep;
}
const targets = people
  .filter((p) => names.has(p.name))
  .map((p) => [p.name, CLOTH.size * 3, CLOTH.size, TRIANGLES[0] - (body(p).length + profiles(p).tri.length) / 3]);
writeFileSync(dir + 'targets.json', JSON.stringify(targets));
execFileSync('blender', ['-b', '-t', '1', '--factory-startup', '--python-exit-code', '1', '-P', 'scripts/people/far-shell.py'], {
  stdio: 'inherit',
});
function rebuild(person) {
  const { data, points: P } = person.levels[0];
  const keep = body(person),
    ids = new Map([...new Set(keep)].map((v, i) => [v, i]));
  const [points, faces] = JSON.parse(readFileSync(dir + person.name + '.json'));
  const [cy, cz] = centre(person),
    rgba = readFileSync(dir + person.name + '.rgba');
  const width = CLOTH.size * 1.5,
    height = CLOTH.size / 2;
  const { extra, tri } = profiles(person),
    offset = points.length + ids.size,
    N = offset + extra.length;
  const idx = keep
    .map((v) => ids.get(v))
    .concat(
      faces.flat().map((v) => v + ids.size),
      tri.map((v) => v + offset),
    );
  if (idx.length > TRIANGLES[0] * 3) throw Error(person.name);
  const result = Buffer.alloc(N * STREAMS + idx.length * 2);
  for (const [v, i] of ids) for (let j = 0; j < STREAMS; j++) result[j * N + i] = data[j * P + v];
  for (const [k, q] of points.entries()) {
    const [x, y, z] = q,
      i = k + ids.size,
      length = hypot(...q);
    const xpix = min(width - 1, max(0, floor(width * (0.5 + atan2(x, z) / (2 * PI)))));
    const ypix = min(height - 1, max(0, floor(height * (0.5 - atan2(y, hypot(x, z)) / PI))));
    const offset = 4 * (ypix * width + xpix);
    const put = (j, t) => (result[j * N + i] = t);
    [x, y + cy, z + cz].forEach((a, j) => {
      const u = round(a / UNIT);
      put(j * 2, u & 255);
      put(j * 2 + 1, (u >> 8) & 255);
      put(6 + j, round(127.5 * (1 + q[j] / length)));
      put(13 + j, rgba[offset + j]);
      put(16 + j, rgba[offset + j + 4 * width * height]);
    });
    put(9, LIMB.trunk);
    put(10, 255);
    put(12, 255);
    put(19, rgba[offset + 3] > 157 ? 2 : 1);
  }
  for (const [k, { point, normal, bind, light, good, evil }] of extra.entries()) {
    const put = (j, t) => (result[j * N + offset + k] = t);
    point.forEach((v, j) => {
      const n = round(v / UNIT);
      put(j * 2, n & 255);
      put(j * 2 + 1, (n >> 8) & 255);
      put(6 + j, round(127.5 * (1 + normal[j])));
      put(13 + j, round(light * good[j]));
      put(16 + j, round(light * evil[j]));
    });
    bind.forEach((v, j) => put(j === 4 ? 19 : 9 + j, v));
  }
  let before = 0;
  for (const [i, v] of idx.entries()) {
    const delta = v - before,
      value = (delta << 1) ^ (delta >> 31);
    before = v;
    result[STREAMS * N + i] = value & 255;
    result[STREAMS * N + idx.length + i] = value >> 8;
  }
  return [[N, idx.length / 3], result];
}
let off = base;
const chunks = [];
for (const [i, p] of people.entries())
  for (const [l, { points, triangles }] of p.levels.entries()) {
    const end = off + points * STREAMS + triangles * 6;
    if (!l && names.has(p.name)) {
      const [counts, chunk] = rebuild(p);
      metadata.people[i].counts[0] = counts;
      chunks.push(chunk);
    } else chunks.push(bytes.subarray(off, end));
    off = end;
  }
const head = Buffer.from(JSON.stringify(metadata)),
  first = bytes.subarray(0, 8);
first.writeUInt32LE(head.length, 4);
writeFileSync(path, gzipSync(Buffer.concat([first, head, ...chunks]), { level: 9 }));
