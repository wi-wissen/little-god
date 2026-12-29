import { execFileSync } from 'node:child_process';
import { gzipSync, gunzipSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
import { MAGIC, UNIT, STREAMS, read } from '../../../src/render/near/farFile.js';
const dir = 'scripts/people/work/trio/' + process.argv[2] + '/';
const byte = (x) => Math.min(255, Math.max(0, Math.round(x))),
  round = Math.round,
  srgb = (x) => byte(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
function bytes({ p, n, good, evil, dye, bound, tri }) {
  // Points in the order of the triangles: neighbours are alike
  const id = new Map(),
    order = [];
  const index = tri.flatMap((t) =>
      t.map((v) => {
        if (!id.has(v)) {
          id.set(v, order.length);
          order.push(v);
        }
        return id.get(v);
      }),
    ),
    P = order.length,
    d = new Uint8Array(P * STREAMS);
  order.forEach((v, i) => {
    const put = (stream, x) => {
      d[stream * P + i] = x;
    };
    p[v].forEach((x, j) => {
      const q = round(x / UNIT) & 65535;
      put(j * 2, q & 255);
      put(j * 2 + 1, q >> 8);
    });
    n[v].forEach((x, j) => put(6 + j, byte((x * 0.5 + 0.5) * 255)));
    put(9, bound[v][0]);
    for (let j = 0; j < 3; j++) {
      put(10 + j, byte(bound[v][j + 1] * 255));
      put(13 + j, srgb(good[v][j]));
      put(16 + j, srgb(evil[v][j]));
    }
    put(19, dye[v]);
  });
  const c = new Uint8Array(index.length * 2);
  let last = 0;
  index.forEach((v, i) => {
    const e = (((v - last) << 1) ^ ((v - last) >> 31)) & 65535;
    last = v;
    c[i] = e & 255;
    c[index.length + i] = e >> 8;
  });
  return { counts: [P, tri.length], data: Buffer.concat([Buffer.from(d), Buffer.from(c)]) };
}
const people = read(gunzipSync(readFileSync('public/folk/far.bin'))).people;
const id = people.findIndex((x) => x.name === process.argv[2]);
const { levels, ...metadata } = people[id];
for (const key of ['m1000', 'm3000']) {
  const model = JSON.parse(readFileSync(dir + key + '.json'));
  if (key === 'm3000') occlude(model);
  const { counts, data } = bytes(model);
  const head = Buffer.from(JSON.stringify({ people: [{ ...metadata, counts: [counts] }] })),
    first = Buffer.alloc(8);
  first.writeUInt32LE(MAGIC);
  first.writeUInt32LE(head.length, 4);
  const buf = gzipSync(Buffer.concat([first, head, data]), { level: 9 });
  console.log(key, counts, buf.length);
  writeFileSync(dir + key + '.bin', buf);
}
function occlude(m) {
  const uv = JSON.parse(readFileSync(dir + 'uv.json'));
  const ao = execFileSync('convert', [dir + 'maps/mesh_Default_ambientOcclusion.png', '-depth', '8', 'gray:-']);
  const votes = m.p.map(() => []);
  m.tri.forEach((face, i) => {
    const verts = uv.slice(3 * i, 3 * i + 3);
    const mid = [0, 1].map((j) => verts.reduce((n, v) => n + v[j] / 3, 0));
    face.forEach((idx, k) => {
      const [u, v] = verts[k].map((x, j) => Math.max(0, Math.min(511, Math.floor(512 * (x * 0.8 + mid[j] * 0.2)))));
      votes[idx].push(ao[(511 - v) * 512 + u] / 255);
    });
  });
  votes.forEach((q, i) => {
    if (!q.length || ![1, 4, 5, 6].includes(m.dye[i])) return;
    const factor = 0.68 + (0.32 * q.reduce((n, x) => n + x, 0)) / q.length;
    m.good[i] = m.evil[i] = [factor, factor, factor];
  });
}
