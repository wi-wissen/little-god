import { head } from './head.mjs';
// Wrap each garment around its own axis. Retain the outermost opaque sample,
// so pockets, straps and seams can survive even if their mesh is removed.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { colourOf, loadPictures, needed } from '../far-colour.mjs';
import { profiles } from './profiles.mjs';
import { existsSync } from 'node:fs';
const name = process.argv[2],
  profile = profiles[name],
  dir = 'scripts/people/work/trio/' + name + '/',
  { groups, look } = JSON.parse(readFileSync(dir + 'orig.json'));
loadPictures(needed(look).filter((n) => existsSync('public/textures/folk/' + n + '.webp')));
const { PI, atan2, round, min, max, cos, sin, abs } = Math,
  tau = 2 * PI;
for (const g of groups) {
  if (!g.color) {
    const c = g.p.map((p, i) =>
      g.part === 'eye' ? null : colourOf(look, g.part, g.uv?.[i][0] ?? 0, g.uv?.[i][1] ?? 0, { tone: g.tone?.[i], lock: g.lock?.[i] }),
    );
    g.color = c.map((x) => x?.good);
    g.cold = c.map((x) => x?.evil);
  }
}
writeFileSync(dir + 'colours.json', JSON.stringify(groups.map((g) => [g.color, g.cold])));
const dims = [
  [0, 0, 384, 240, ...profile.body],
  [0, 240, 240, 144, 0, 0, ...profile.head],
  [240, 240, 144, 144, ...profile.arm],
];
writeFileSync(dir + 'profile.json', JSON.stringify(profile));
writeFileSync(dir + 'dims.json', JSON.stringify(dims));
const scale = 2,
  W = 384 * scale,
  size = W * W;
const srgb = (x) => max(0, min(255, round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))));
const output = Buffer.alloc(2 * size * 3);
for (const [layer, [ox, oy, width, height, lo, hi, cx, cz]] of dims.entries()) {
  const w = width * scale,
    h = height * scale,
    depth = new Float32Array(w * h),
    pixel = new Array(w * h);
  const angle = (i) => tau * ((i + 0.5) / w - 0.5);
  const sine = Array.from({ length: w }, (_, i) => sin(angle(i))),
    cosine = Array.from({ length: w }, (_, i) => cos(angle(i)));
  if (layer === 1) {
    head(groups, look, w, h, pixel, dir, profile);
    pixel.forEach((v, i) => {
      if (v) depth[i] = 1;
    });
  } else if (layer === 2 && profile.shield) {
    shield(
      groups.find((g) => g.part === 'shield'),
      w,
      h,
      pixel,
      depth,
    );
  } else
    for (const { part, p, n, tri, uv, tone } of groups) {
      if (layer === 0 ? !profile.bodyParts.split(' ').includes(part) : part !== 'sleeves') continue;
      for (const ids of tri) {
        if (layer === 2 && p[ids[0]][0] < 0) continue;
        const pts = ids.map((i) => [p[i][0] - cx, p[i][1], p[i][2] - cz]);
        const [a, b, c] = pts;
        const [u, v] = [b, c].map((q) => q.map((x, j) => x - a[j]));
        const Y = pts.map((q) => (h * (hi - q[1])) / (hi - lo) - 0.5);
        const X = pts.map((q) => atan2(q[0], q[2]) / tau + 0.5);
        if (max(...X) - min(...X) > 0.5) for (let i = 0; i < 3; i++) if (X[i] < 0.5) X[i]++;
        const y0 = max(0, Math.ceil(min(...Y))),
          y1 = min(h - 1, Math.floor(max(...Y)));
        for (let i = Math.floor(min(...X) * w); i <= max(...X) * w; i++) {
          const x = i % w,
            s = sine[x],
            d = cosine[x],
            A = d * a[0] - s * a[2],
            U = d * u[0] - s * u[2],
            V = d * v[0] - s * v[2],
            det = U * v[1] - V * u[1];
          if (abs(det) < 1e-12) continue;
          for (let y = y0; y <= y1; y++) {
            const dy = hi - ((hi - lo) * (y + 0.5)) / h - a[1],
              j = (-A * v[1] - V * dy) / det,
              k = (U * dy + A * u[1]) / det,
              l = 1 - j - k;
            if (min(l, j, k) < -1e-6) continue;
            const r = (a[0] + u[0] * j + v[0] * k) * s + (a[2] + u[2] * j + v[2] * k) * d,
              o = y * w + x;
            if (r <= depth[o]) continue;
            const mix = (arr, ch) => l * arr[ids[0]][ch] + j * arr[ids[1]][ch] + k * arr[ids[2]][ch];
            const col = colourOf(look, part, mix(uv, 0), mix(uv, 1), {
              tone: tone ? l * tone[ids[0]] + j * tone[ids[1]] + k * tone[ids[2]] : 0,
            });
            if (!col.alpha) continue;
            const radial = abs(s * mix(n, 0) + d * mix(n, 2)),
              up = mix(n, 1);
            depth[o] = r;
            pixel[o] = { col, light: 0.68 + 0.36 * min(1, radial) + 0.18 * up };
          }
        }
      }
    }
  // Short-range depth differences approximate contact shade along hems.
  for (let o = 0; o < pixel.length; o++)
    if (pixel[o]) {
      let shade = 0;
      for (const step of [2, 6, 12])
        for (const offset of [1, -1, w, -w]) {
          const z = depth[o + step * offset] - depth[o];
          if (z > 0 && z < 0.075) shade += min(1, z / 0.018);
        }
      pixel[o].light *= max(0.62, 1 - shade * 0.045);
    }
  // Extend colour across empty hair and sleeve regions before filtering.
  let ids = Int32Array.from(depth, (z, i) => (z ? i : -1));
  for (let t = 0; t < max(w, h); t++) {
    let change = 0;
    const old = ids.slice();
    for (let i = 0; i < ids.length; i++)
      if (ids[i] < 0) {
        const near = [i + w, i - w, i % w ? i - 1 : i + w - 1, i % w === w - 1 ? i - w + 1 : i + 1].find((j) => old[j] >= 0);
        if (near !== undefined) {
          ids[i] = old[near];
          change++;
        }
      }
    if (!change) break;
  }
  for (let i = 0; i < ids.length; i++) {
    const { col, light } = pixel[ids[i]],
      off = (scale * oy + Math.floor(i / w)) * W + scale * ox + (i % w);
    [col.good, col.evil].forEach((side, b) => side.forEach((v, j) => (output[(b * size + off) * 3 + j] = srgb(v * light))));
  }
}
writeFileSync(dir + 'bake.ppm', Buffer.concat([Buffer.from('P6\n' + W + ' ' + 2 * W + '\n255\n'), output]));
for (const dim of [192])
  execFileSync('convert', [
    dir + 'bake.ppm',
    '-colorspace',
    'RGB',
    '-resize',
    String(dim),
    '-colorspace',
    'sRGB',
    '-quality',
    '90',
    dir + 'bake' + dim + '.webp',
  ]);
// Shield faces out along X. Project its emblem, rivets and iron rim.
function shield(g, w, h, pixel, depth) {
  for (const ids of g.tri) {
    const [a, b, c] = ids.map((i) => [((0.37 - g.p[i][2]) * w) / 0.69, ((1.213 - g.p[i][1]) * h) / 0.69, g.p[i][0]]);
    const [u, v] = [b, c].map((q) => q.map((x, j) => x - a[j])),
      det = u[0] * v[1] - u[1] * v[0];
    if (abs(det) < 1e-10) continue;
    for (let y = max(0, Math.floor(min(a[1], b[1], c[1]))); y < min(h, max(a[1], b[1], c[1])); y++)
      for (let x = max(0, Math.floor(min(a[0], b[0], c[0]))); x < min(w, max(a[0], b[0], c[0])); x++) {
        const i = y * w + x,
          dx = x + 0.5 - a[0],
          dy = y + 0.5 - a[1],
          j = (dx * v[1] - dy * v[0]) / det,
          k = (dy * u[0] - dx * u[1]) / det,
          l = 1 - j - k,
          r = a[2] + j * u[2] + k * v[2];
        if (min(l, j, k) < 0 || r <= depth[i]) continue;
        const mix = (arr) => [0, 1, 2].map((t) => arr[ids[0]][t] * l + arr[ids[1]][t] * j + arr[ids[2]][t] * k);
        pixel[i] = { col: { good: mix(g.color), evil: mix(g.cold) }, light: 1.04 };
        depth[i] = r;
      }
  }
}
