import { readFileSync, writeFileSync } from 'node:fs';
import { createHuman } from '../../../src/render/models/folk/scene/human.js';
import { unpack } from '../../../src/render/models/folk/scene/pack.js';
import { surface, sharesOf } from '../far-shape.mjs';
import { mkdirSync } from 'node:fs';
import { profiles } from './profiles.mjs';
if (!Object.hasOwn(profiles, process.argv[2])) throw Error('Unknown character profile');
const name = process.argv[2],
  dir = 'scripts/people/work/trio/' + name + '/';
mkdirSync(dir, { recursive: true });
const parts = unpack(new Uint8Array(readFileSync('public/folk/human-' + name + '.bin')).buffer),
  human = createHuman(parts),
  s = surface(human, parts);
console.log(s.joints, human.triangles);
const groups = s.rest.map(({ part, p, n, tri, mesh }) => {
  const g = mesh.geometry.attributes;
  const v = Array.from({ length: p.length / 3 }, (_, i) => i);
  const vec = (flat, k) => v.map((i) => Array.from(flat.slice(k * i, k * i + k)));
  const pts = vec(p, 3);
  console.log(
    part,
    pts.length,
    [0, 1, 2]
      .map((j) => [Math.min(...pts.map((p) => p[j])), Math.max(...pts.map((p) => p[j]))].map((x) => Math.round(x * 1000)).join('..'))
      .join(' '),
  );
  return {
    part,
    p: pts,
    arm:
      part === 'sleeves'
        ? v.map((i) => {
            const w = Object.entries(sharesOf(mesh, i)),
              sum = (r) =>
                Math.min(
                  1,
                  w.reduce((n, [k, x]) => n + (r.test(k) ? x : 0), 0),
                );
            return [sum(/^(fore|hand)/), sum(/^(fore|hand|arm)/), 1];
          })
        : undefined,
    color: g.color && vec(g.color.array, 3),
    cold: g.cold && vec(g.cold.array, 3),
    n: vec(n, 3),
    tri: Array.from({ length: tri.length / 3 }, (_, i) => Array.from(tri.slice(3 * i, 3 * i + 3))),
    uv: g.uv && vec(g.uv.array, 2),
    tone: g.tone && Array.from(g.tone.array),
    lock: g.lock && Array.from(g.lock.array),
  };
});
writeFileSync(dir + 'orig.json', JSON.stringify({ groups, look: parts.extra.look, joints: s.joints }));
