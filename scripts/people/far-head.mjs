// Take two samples along each axis and filter the relief while it is still
// in linear space. Head pixels carry the skin/hair mask as their alpha.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHuman, vary } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';
import { read } from '../../src/render/near/farFile.js';
import { centre, CLOTH } from '../../src/render/near/farCloth.js';
import { forget, loadPictures, needed } from './far-colour.mjs';
import { surface } from './far-shape.mjs';
import { head } from './trio/head.mjs';
const dir = 'scripts/people/work/far/heads/';
mkdirSync(dir, { recursive: true });
const { people } = read(gunzipSync(readFileSync('public/folk/far.bin')));
const { max, min, round } = Math;
const srgb = (x) => min(255, max(0, round(255 * (x < 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))));
const hair = 'mane tress strands topcord helmet crest crestFar crestTufts plume plumes headband headwear finial sun';
const partsOf = new Set(['face', 'eye', ...hair.split(' ')]);
function bake(p) {
  const start = performance.now();
  const v = VARIANTS[p.name],
    parts = unpack(new Uint8Array(readFileSync('public/folk/human-' + (v?.from ?? p.name) + '.bin')).buffer);
  const model = createHuman(v ? vary(parts, v) : parts),
    { look } = parts.extra;
  const { rest } = surface(model, parts);
  const groups = rest
    .filter((g) => partsOf.has(g.part))
    .map(({ part, p, n, tri, mesh }) => {
      const vec = (flat, k) => Array.from({ length: flat.length / k }, (_, i) => Array.from(flat.subarray(i * k, i * k + k)));
      return { part, p: vec(p, 3), n: vec(n, 3), tri: vec(tri, 3), uv: vec(mesh.geometry.attributes.uv.array, 2) };
    });
  loadPictures(needed(look).filter((n) => existsSync('public/textures/folk/' + n + '.webp')));
  const w = CLOTH.size * 3,
    h = CLOTH.size;
  const colours = new Array(w * h),
    depth = head(groups, look, w, h, colours, null, { hair, head: centre(p) });
  const buf = Buffer.alloc(w * h * 2);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      let hits = 0,
        skin = 0;
      const sum = [0, 0, 0, 0, 0, 0];
      for (const delta of [0, 1, w, w + 1]) {
        const i = y * w + x + delta;
        if (!colours[i]) continue;
        const { col, light, part } = colours[i];
        let contacts = 0;
        for (const step of [1, 3, 6])
          for (const offset of [1, -1, w, -w]) {
            const d = depth[i + offset * step] - depth[i];
            if (d > 0 && d < 0.075) contacts += min(1, d / 0.018);
          }
        const shade = light * max(0.62, 1 - contacts * 0.045);
        for (let j = 0; j < 3; j++) {
          sum[j] += shade * col.good[j];
          sum[j + 3] += shade * col.evil[j];
        }
        hits++;
        if (part === 'face' || part === 'eye') skin++;
      }
      if (!hits) continue;
      for (let side = 0; side < 2; side++) {
        const off = y * w + 2 * x + side * w * h;
        for (let c = 0; c < 3; c++) buf[off + c] = srgb(sum[c + side * 3] / hits);
        buf[off + 3] = round(64 + (191 * skin) / hits);
      }
    }
  writeFileSync(dir + p.name + '.rgba', buf);
  writeFileSync(dir + p.name + '.depth', new Uint8Array(depth.buffer));
  console.log(p.name, round(performance.now() - start));
  model.dispose();
  forget();
}
const [slot = '0', workers = '1'] = process.argv.slice(2);
const list = people.filter((p) => p.name.startsWith(process.env.FAR_PREFIX ?? ''));
for (const [i, p] of list.entries()) if (i % Number(workers) === Number(slot)) bake(p);
