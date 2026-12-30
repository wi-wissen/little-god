// node scripts/people/russ-film/mesh.mjs [pack]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as T from 'three';
import { pack, unpack } from '../../../src/render/models/folk/scene/pack.js';
import { createAdvisor } from '../../../src/render/models/advisors.js';
import * as film from '../../../src/render/models/russFilm.js';
const dir = 'scripts/people/work/russ-film/';
mkdirSync(dir, { recursive: true });
if (process.argv[2] !== 'pack') {
  const src = unpack(new Uint8Array(readFileSync('public/folk/advisor-russ.bin')).buffer);
  const m = createAdvisor('russ', src, null, { film }),
    body = m.meshes[2].geometry;
  const attrs = Object.fromEntries(Object.entries(body.attributes).map(([name, a]) => [name, Array.from(a.array)]));
  writeFileSync(dir + 'mesh.json', JSON.stringify({ ...attrs, indices: [...body.index.array] }));
  writeFileSync(dir + 'veil.bin', pack({ veil: m.meshes[3].geometry }));
  console.log(body.index.count / 3, 'body triangles');
  m.dispose();
} else {
  const g = new T.BufferGeometry(),
    json = JSON.parse(readFileSync(dir + 'light.json'));
  g.setIndex(json.indices);
  for (const [name, n] of Object.entries({ position: 3, normal: 3, uv: 2, fx: 3, skinIndex: 4, skinWeight: 4, color: 3 })) {
    if (!json[name].every(Number.isFinite) || json[name].length / n !== json.position.length / 3) throw Error(name);
    g.setAttribute(name, new T.Float32BufferAttribute(json[name], n));
  }
  if (g.attributes.position.count > 65535) throw Error('16 bit index exceeded');
  const { veil } = unpack(new Uint8Array(readFileSync(dir + 'veil.bin')).buffer);
  const data = pack({ body: g, veil });
  writeFileSync('public/folk/russ-film.bin', data);
  console.log('triangles', g.index.count / 3, 'bytes', data.length, 'gz', gzipSync(data).length);
}
