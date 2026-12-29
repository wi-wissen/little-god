// node scripts/people/far-cloth.mjs
// Transfer the outermost opaque garment in the same rest pose as far.mjs.
// Two rows of cells per person, first warm then cold, in far.bin order.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { createHuman, vary } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';
import { read, FACE } from '../../src/render/near/farFile.js';
import { BODY, CLOTH, SHIELD, SLEEVE, clothWindows } from '../../src/render/near/farCloth.js';
import { colourOf, forget, loadPictures } from './far-colour.mjs';
import { surface, ARMS, COLD } from './far-shape.mjs';

const { abs, atan2, cos, sin, ceil, floor, min, max, round, PI } = Math;
const tau = PI * 2;
const { people } = read(gunzipSync(readFileSync('public/folk/far.bin')));
const { size } = CLOTH,
  { across } = FACE;
const rows = ceil(people.length / across),
  width = across * size * 1.5,
  height = rows * size * 3;
const out = Buffer.alloc(width * height * 4);
const srgb = (x) => min(255, max(0, round(255 * (x < 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055))));
const layers = (part) => {
  if (part === 'shield') return SHIELD;
  if (part === 'sleeves') return SLEEVE;
  if (
    part in ARMS ||
    COLD.has(part) ||
    /^(boots|trousers|legs|stockings|greaves|face|eye|hands|mane|tress|strands|braid|headwear|finial|sun|helmet|crest|crestTufts|crestFar|plumes|topcord)$/.test(
      part,
    )
  )
    return 0;
  return BODY;
};

function bake(person, slot) {
  const variant = VARIANTS[person.name];
  const parts = unpack(new Uint8Array(readFileSync('public/folk/human-' + (variant?.from ?? person.name) + '.bin')).buffer);
  const model = createHuman(variant ? vary(parts, variant) : parts);
  const { look } = parts.extra,
    { rest } = surface(model, parts),
    windows = clothWindows(person);
  const dress = 'dress_' + (look.dress ?? look.painted);
  loadPictures([dress, dress + '_cold']);
  const x = (slot % across) * size * 1.5,
    y = floor(slot / across) * size * 1.5;
  const skull = readFileSync('scripts/people/work/far/heads/' + person.name + '.rgba');
  const bytes = size * 1.5 * 4;
  for (let side = 0; side < 2; side++)
    for (let i = 0; i < size / 2; i++) {
      const start = (i + (side * size) / 2) * bytes;
      skull.copy(out, 4 * ((y + size + i + (side * height) / 2) * width + x), start, start + bytes);
    }
  for (const layer of [BODY, SLEEVE, SHIELD]) {
    const groups = rest.filter((g) => layers(g.part) === layer);
    if (!groups.length) continue;
    const target = layer === BODY ? size : size / 2;
    const ox = x + (layer === BODY ? 0 : size),
      oy = y + (layer === SHIELD ? target : 0);
    const count = project(groups, windows[layer], look, layer, target, ox, oy);
    if (layer === BODY && count < 0.1) throw Error(person.name + ' has no usable cloth');
    if (layer === BODY) console.log(person.name, Math.round(100 * count));
  }
  model.dispose();
  forget();
}

// At twice the final resolution, cast horizontal rays from a vertical axis.
// Interpolate UVs at the intersection. This keeps small stitches visible even
// if their original triangles were removed in the distance mesh.
function project(groups, { lo, hi, x: cx, z: cz }, look, layer, target, ox, oy) {
  const w = target * 2,
    count = w * w,
    plate = layer === SHIELD;
  const depth = new Float32Array(count),
    colours = new Float32Array(count * 6);
  const sine = Float32Array.from({ length: w }, (_, i) => sin(tau * ((i + 0.5) / w - 0.5)));
  const cosine = Float32Array.from({ length: w }, (_, i) => cos(tau * ((i + 0.5) / w - 0.5)));
  for (const { part, p, n, tri, mesh } of groups) {
    const { uv, tone, color, cold } = mesh.geometry.attributes;
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t],
        b = tri[t + 1],
        c = tri[t + 2];
      if (layer === SLEEVE && p[3 * a] < 0) continue;
      const pts = [a, b, c].map((i) => [p[3 * i] - cx, p[3 * i + 1], p[3 * i + 2] - cz]);
      const [A, B, C] = pts,
        [U, V] = [B, C].map((q) => q.map((val, j) => val - A[j]));
      const Y = pts.map((q) => (w * (hi - q[1])) / (hi - lo) - 0.5);
      const X = pts.map((q) => (plate ? 0.5 - q[2] / (hi - lo) : atan2(q[0], q[2]) / tau + 0.5));
      if (!plate && max(...X) - min(...X) > 0.5) for (let j = 0; j < 3; j++) if (X[j] < 0.5) X[j]++;
      const y0 = max(0, ceil(min(...Y))),
        y1 = min(w - 1, floor(max(...Y)));
      const last = floor(max(...X) * w);
      for (let col = floor(min(...X) * w); col <= last; col++) {
        if (plate && (col < 0 || col >= w)) continue;
        const x = col % w,
          s = plate ? 1 : sine[x],
          d = plate ? 0 : cosine[x];
        const e = plate ? (0.5 - (x + 0.5) / w) * (hi - lo) - A[2] : d * A[0] - s * A[2];
        const u = d * U[0] - s * U[2],
          v = d * V[0] - s * V[2],
          det = u * V[1] - v * U[1];
        if (abs(det) < 1e-12) continue;
        for (let y = y0; y <= y1; y++) {
          const dy = hi - ((hi - lo) * (y + 0.5)) / w - A[1],
            j = (-e * V[1] - v * dy) / det,
            k = (u * dy + e * U[1]) / det,
            l = 1 - j - k;
          if (min(l, j, k) < -1e-6) continue;
          const o = y * w + x,
            dist = s * (A[0] + j * U[0] + k * V[0]) + d * (A[2] + j * U[2] + k * V[2]);
          if (dist <= depth[o]) continue;
          const mix = (attr, ch) => l * attr.getComponent(a, ch) + j * attr.getComponent(b, ch) + k * attr.getComponent(c, ch);
          const shade = plate
            ? { good: [0, 1, 2].map((ch) => mix(color, ch)), evil: [0, 1, 2].map((ch) => mix(cold, ch)), alpha: 1 }
            : colourOf(look, part, mix(uv, 0), mix(uv, 1), { tone: tone ? mix(tone, 0) : 0 });
          if (!shade.alpha) continue;
          const normal = (ch) => l * n[3 * a + ch] + j * n[3 * b + ch] + k * n[3 * c + ch];
          const light = plate ? 1.04 : 0.69 + 0.36 * min(1, abs(s * normal(0) + d * normal(2))) + 0.16 * normal(1);
          depth[o] = dist;
          for (let ch = 0; ch < 3; ch++) {
            colours[6 * o + ch] = light * shade.good[ch];
            colours[6 * o + 3 + ch] = light * shade.evil[ch];
          }
        }
      }
    }
  }
  // Estimate contact shade at folds. Average in linear light and leave the
  // unpainted area transparent, so the vertex colours show through there.
  let filled = 0;
  for (let y = 0; y < target; y++)
    for (let x = 0; x < target; x++) {
      let hits = 0;
      const sum = [0, 0, 0, 0, 0, 0];
      for (const delta of [0, 1, w, w + 1]) {
        const i = 2 * (y * w + x) + delta;
        if (!depth[i]) continue;
        let shade = 0;
        for (const step of [1, 3, 6])
          for (const offset of [1, -1, w, -w]) {
            const diff = depth[i + offset * step] - depth[i];
            if (diff > 0 && diff < 0.075) shade += min(1, diff / 0.018);
          }
        const factor = max(0.65, 1 - shade * 0.045);
        for (let j = 0; j < 6; j++) sum[j] += factor * colours[6 * i + j];
        hits++;
      }
      if (!hits) continue;
      filled++;
      for (let side = 0; side < 2; side++) {
        const off = 4 * ((oy + y + (side * height) / 2) * width + ox + x);
        for (let j = 0; j < 3; j++) out[off + j] = srgb(sum[3 * side + j] / hits);
        out[off + 3] = round((255 * hits) / 4);
      }
    }
  return filled / (target * target);
}

for (const [i, p] of people.entries()) bake(p, i);
// The shared atlas now has nine rows. WebP quality 90 keeps both sides under 2 MB.
execFileSync(
  'python3',
  [
    '-I',
    '-c',
    'import sys;from PIL import Image; Image.frombytes("RGBA", (int(sys.argv[1]), int(sys.argv[2])),sys.stdin.buffer.read()).save("public/folk/far-cloth.webp",quality=90,method=5,exact=True)',
    String(width),
    String(height),
  ],
  { input: out },
);
