// A radial shell replaces the overlapping transparent hair cards. Angles also
// serve as coordinates for a shared head texture across all the budgets.
import { Vector3, Ray, Box3 } from 'three';
import { colourOf } from '../far-colour.mjs';
import { writeFileSync } from 'node:fs';
const { cos, sin, PI, min, max, hypot } = Math;
const origin = new Vector3(),
  ray = new Ray(),
  hit = new Vector3();
function tree(faces) {
  const box = new Box3();
  for (const f of faces) for (const p of f.v) box.expandByPoint(p);
  if (faces.length < 10) return { box, faces };
  const size = box.getSize(new Vector3()).toArray(),
    axis = size.indexOf(max(...size));
  faces.sort((a, b) => a.mid[axis] - b.mid[axis]);
  const n = faces.length >> 1;
  return { box, l: tree(faces.slice(0, n)), r: tree(faces.slice(n)) };
}
export function head(groups, look, w, h, output, dir, profile) {
  origin.set(0, ...profile.head);
  const bvh = tree(
    groups
      .filter((g) => ['face', 'eye', ...profile.hair.split(' ')].includes(g.part))
      .flatMap((g) =>
        g.tri.map((ids) => {
          const v = ids.map((i) => new Vector3(...g.p[i]));
          return { g, ids, v, mid: v[0].clone().add(v[1]).add(v[2]).toArray() };
        }),
      ),
  );
  let high = 0,
    res;
  const e1 = new Vector3(),
    e2 = new Vector3(),
    q = new Vector3();
  function trace(node) {
    if (!ray.intersectsBox(node.box)) return;
    if (node.l) {
      trace(node.l);
      trace(node.r);
      return;
    }
    for (const {
      g,
      ids: [a, b, c],
      v,
    } of node.faces) {
      if (!ray.intersectTriangle(...v, false, hit)) continue;
      const d = hit.distanceTo(origin);
      if (d < high) continue;
      e1.subVectors(v[1], v[0]);
      e2.subVectors(v[2], v[0]);
      q.subVectors(hit, v[0]);
      const xx = e1.dot(e1),
        yy = e2.dot(e2),
        xy = e1.dot(e2),
        det = xx * yy - xy * xy;
      const j = (q.dot(e1) * yy - q.dot(e2) * xy) / det,
        k = (q.dot(e2) * xx - q.dot(e1) * xy) / det;
      const mix = (arr, ch) => arr[a][ch] * (1 - j - k) + arr[b][ch] * j + arr[c][ch] * k;
      const n = [0, 1, 2].map((ch) => mix(g.n, ch)),
        len = hypot(...n) || 1;
      const col = colourOf(look, g.part, mix(g.uv, 0), mix(g.uv, 1), { at: n.map((t) => t / len) });
      if (!col.alpha) continue;
      if (g.part === 'eye') {
        const lid = max(0, min(1, (n[1] + 0.08) * 3));
        for (const key of ['good', 'evil']) col[key] = col[key].map((v) => v * (0.8 - 0.48 * lid));
      }
      const light =
        g.part === 'face'
          ? 0.6 + 0.48 * max(0, (0.42 * n[1] + 0.91 * n[2]) / len)
          : g.part === 'eye'
            ? 1
            : 0.67 + 0.34 * Math.abs(ray.direction.dot(new Vector3(...n)) / len) + (0.18 * n[1]) / len;
      high = d;
      res = { col, light, part: g.part };
    }
  }
  const depth = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const phi = ((x + 0.5) / w - 0.5) * 2 * PI,
        theta = (0.5 - (y + 0.5) / h) * PI;
      ray.direction.set(sin(phi) * cos(theta), sin(theta), cos(phi) * cos(theta));
      ray.origin.copy(origin);
      high = 0;
      res = null;
      trace(bvh);
      if (res && high > 0.035) {
        output[y * w + x] = res;
        depth[y * w + x] = high;
      }
    }
  if (!dir) return depth;
  const p = [],
    tri = [],
    n = [],
    cols = 100,
    rows = 60;
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x < cols; x++) {
      const phi = (x / cols - 0.5) * 2 * PI,
        theta = (0.5 - y / rows) * PI;
      const r = [];
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const k = depth[min(h - 1, max(0, Math.floor((y * h) / rows) + dy)) * w + ((Math.floor((x * w) / cols) + dx + w) % w)];
          if (k > 0.035) r.push(k);
        }
      r.sort((a, b) => a - b);
      const rad = r[Math.floor(r.length * 0.57)] || 0.085;
      const normal = new Vector3(sin(phi) * cos(theta), sin(theta), cos(phi) * cos(theta));
      n.push(normal.toArray());
      p.push(origin.clone().addScaledVector(normal, rad).toArray());
      const a = y * cols + x,
        b = y * cols + ((x + 1) % cols);
      if (y) {
        if (y > 1) tri.push([a - cols, a, b - cols]);
        if (y < rows) tri.push([a, b, b - cols]);
      }
    }
  writeFileSync(dir + 'shell.json', JSON.stringify({ p, n, tri, part: 'shell' }));
}
