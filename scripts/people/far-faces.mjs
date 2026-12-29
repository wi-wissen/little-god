// Faces for the light people of the distance: the finished head from the front, good and evil, small, all people in one picture public/folk/far-faces.webp, half as large in far-faces-1.webp for the lowest quality.
//   node scripts/people/far-faces.mjs        always everybody of far.bin, in the order of that file; run it after far.mjs
// Nothing is drawn anew: every pixel is the colour of the finished figure at this place (far-colour.mjs). Where hair, a scarf or nothing is in front the picture is clear, there the
// light figure keeps its own colour. The place of the face goes into the heads of far.bin and far-1.bin: `face`: [half the width, height of the eyes] in metres.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { constants, gunzipSync, gzipSync } from 'node:zlib';
import { FACE, MAGIC } from '../../src/render/near/farFile.js';
import { createHuman, vary } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';
import { colourOf, forget, loadPictures, needed } from './far-colour.mjs';
import { COLD, surface } from './far-shape.mjs';

const { abs, ceil, floor, hypot, max, min, round } = Math, ROOT = fileURLToPath(new URL('../../', import.meta.url)), FILE = join(ROOT, 'public/folk/far.bin'), OUT = join(ROOT, 'public/folk/far-faces.webp'), { cell: C, across, up, down } = FACE, FINE = 3, N = C * FINE;
const srgb = (x) => max(0, min(255, round(255 * (x <= 0.0031308 ? 12.92 * max(0, x) : 1.055 * x ** (1 / 2.4) - 0.055))));

function person(name) {
  const other = VARIANTS[name], b = readFileSync(join(ROOT, `public/folk/human-${other?.from ?? name}.bin`)); let parts = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); if (other) parts = vary(parts, other);
  const h = createHuman(parts), look = parts.extra.look, s = surface(h, parts), eyes = parts.extra.eyes; forget(); loadPictures(needed(look).filter((n) => existsSync(join(ROOT, `public/textures/folk/${n}.webp`))));
  const eyeY = (eyes[0].at[1] + eyes[1].at[1]) / 2, face = s.rest.find((m) => m.part === 'face'); let half = 0; for (let i = 0; i < face.p.length; i += 3) if (abs(face.p[i + 1] - eyeY) < 0.02 && face.p[i + 2] > parts.extra.joints.head.at[2]) half = max(half, abs(face.p[i]));
  half *= 1.02; const low = eyeY - half * down, step = (half * 2) / N, high = (half * (up + down)) / N;
  return { face: [half, eyeY], sides: [true, false].map((good) => {
    const z = new Float32Array(N * N).fill(-9), hit = new Array(N * N).fill(null);
    for (const m of s.rest) {
      if (m.mesh.userData.off || (good && COLD.has(m.part)) || m.part === 'maw' || m.part === 'teeth') continue; const g = m.mesh.geometry, { uv, tone, normal } = g.attributes;
      for (let t = 0; t < m.tri.length; t += 3) {
        const v = [m.tri[t], m.tri[t + 1], m.tri[t + 2]], X = v.map((i) => (m.p[i * 3] + half) / step - 0.5), Y = v.map((i) => (m.p[i * 3 + 1] - low) / high - 0.5), Z = v.map((i) => m.p[i * 3 + 2]); if (max(...Y) < 0 || min(...Y) > N || max(...X) < 0 || min(...X) > N || max(...Z) < face.p[2] - 1) continue;
        const e = (X[1] - X[0]) * (Y[2] - Y[0]) - (Y[1] - Y[0]) * (X[2] - X[0]); if (abs(e) < 1e-9) continue;
        for (let y = max(0, ceil(min(...Y))); y <= min(N - 1, floor(max(...Y))); y++) for (let x = max(0, ceil(min(...X))); x <= min(N - 1, floor(max(...X))); x++) {
          const b1 = ((x - X[0]) * (Y[2] - Y[0]) - (y - Y[0]) * (X[2] - X[0])) / e, b2 = ((X[1] - X[0]) * (y - Y[0]) - (Y[1] - Y[0]) * (x - X[0])) / e, w = [1 - b1 - b2, b1, b2]; if (min(...w) < 0) continue;
          const mix = (f) => w[0] * f(v[0]) + w[1] * f(v[1]) + w[2] * f(v[2]), d = w[0] * Z[0] + w[1] * Z[1] + w[2] * Z[2], at = y * N + x; if (d <= z[at]) continue;
          const mine = /^(face|eye|lashes)$/.test(m.part), c = m.part === 'lashes' ? { good: [0.02, 0.012, 0.01], evil: [0.012, 0.01, 0.011], alpha: 1 } : m.part === 'stray' ? null : colourOf(look, m.part, uv ? mix((i) => uv.getX(i)) : 0, uv ? mix((i) => uv.getY(i)) : 0, { tone: tone ? mix((i) => tone.getX(i)) : 0, at: m.part === 'eye' ? (([a, b2_, c2]) => { const l = hypot(a, b2_, c2); return [a / l, b2_ / l, c2 / l]; })([0, 1, 2].map((j) => mix((i) => normal.getComponent(i, j)))) : undefined });
          if (!c || !(good ? c.alpha : c.coldAlpha ?? c.alpha)) continue; z[at] = d;
          // The light head is smooth: nose, lips and brows need the shade that their form throws
          const n = [0, 1, 2].map((j) => mix((i) => m.n[i * 3 + j])), l = hypot(...n) || 1, light = m.part === 'face' ? 0.62 + 0.42 * max(0, (0.42 * n[1] + 0.91 * n[2]) / l) : 1;
          hit[at] = mine ? (good ? c.good : c.evil).map((q) => q * light) : 0;
        }
      }
    }
    const out = new Uint8Array(C * C * 4);
    for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
      const sum = [0, 0, 0]; let there = 0; for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) { const c = hit[(y * FINE + j) * N + x * FINE + i]; if (c) { there++; for (let q = 0; q < 3; q++) sum[q] += c[q]; } }
      const o = ((C - 1 - y) * C + x) * 4; for (let q = 0; q < 3; q++) out[o + q] = there ? srgb(sum[q] / there) : 0;
      // Soft towards the edge of the cell, so that small versions of the picture mix with nobody
      const edge = min(x, y, C - 1 - x, C - 1 - y); out[o + 3] = round((255 * there * min(1, edge / 6)) / FINE ** 2);
    }
    // Colour runs on under what is clear, else a dark rim shows
    for (let k = 0; k < 10; k++) { const was = out.slice(), empty = (o) => !(was[o] | was[o + 1] | was[o + 2]); for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const o = (y * C + x) * 4; if (!empty(o)) continue; let n = 0; const a = [0, 0, 0]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= C || Y >= C) continue; const p = (Y * C + X) * 4; if (empty(p)) continue; n++; for (let q = 0; q < 3; q++) a[q] += was[p + q]; } if (n) for (let q = 0; q < 3; q++) out[o + q] = max(1, round(a[q] / n)); } }
    return out;
  }) };
}

/** Head and rest of far.bin or far-1.bin */
const open = (file) => { const b = gunzipSync(readFileSync(file)), size = b.readUInt32LE(4); return { head: JSON.parse(b.subarray(8, 8 + size).toString()), rest: b.subarray(8 + size) }; };
const { head } = open(FILE), rows = ceil(head.people.length / across), all = Buffer.alloc(across * C * rows * 2 * C * 4);
head.people.forEach((p, n) => {
  const { face, sides } = person(p.name); p.face = face.map((x) => +x.toFixed(4));
  sides.forEach((im, k) => { const X = (n % across) * C, Y = (floor(n / across) + k * rows) * C; for (let y = 0; y < C; y++) Buffer.from(im.buffer, y * C * 4, C * 4).copy(all, ((Y + y) * across * C + X) * 4); });
});
const raw = `${OUT}.rgba`; writeFileSync(raw, all);
execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;f,o,w,h=sys.argv[1:];Image.frombytes("RGBA",(int(w),int(h)),open(f,"rb").read()).save(o,quality=88,alpha_quality=80,method=6,exact=True);im=Image.open(o).convert("RGBA");im.resize((im.width//2,im.height//2),Image.BOX).save(o.replace(".webp","-1.webp"),quality=86,alpha_quality=80,method=6,exact=True)', raw, OUT, String(across * C), String(rows * 2 * C)]); rmSync(raw);
for (const file of [FILE, FILE.replace('.bin', '-1.bin')]) {
  const f = open(file); f.head.people.forEach((p, i) => { if (p.name !== head.people[i].name) throw new Error(`${file}: other people than in far.bin, run far.mjs light`); p.face = head.people[i].face; });
  const text = Buffer.from(JSON.stringify(f.head)), first = Buffer.alloc(8); first.writeUInt32LE(MAGIC, 0); first.writeUInt32LE(text.length, 4); writeFileSync(file, gzipSync(Buffer.concat([first, text, f.rest]), { level: constants.Z_BEST_COMPRESSION }));
}
console.log(`${head.people.length} faces, ${(readFileSync(OUT).length / 1024).toFixed(0)} KB, ${across * C} × ${rows * 2 * C}`);
