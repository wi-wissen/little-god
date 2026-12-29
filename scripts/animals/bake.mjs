// Builds the meshes of the small animals from scripts/animals/shapes and writes
//   src/render/models/folk/animals/data/<name>.js   joints, measures and the light mesh (part of the program)
//   public/textures/animals/<name>.bin              the fine mesh, loaded when somebody comes close
// First python3 scripts/animals/pictures.py, then: node scripts/animals/bake.mjs [name ...]. Layout: src/render/models/folk/animals/pack.js

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { add, body, both, Build, clamp } from './mesh.mjs';
import { STRIDE } from '../../src/render/models/folk/animals/pack.js';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), RAW = join(tmpdir(), 'little-god-animals'), DATA = join(ROOT, 'src/render/models/folk/animals/data'), OUT = join(ROOT, 'public/textures/animals');
const names = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(join(ROOT, 'scripts/animals/shapes')).map((f) => f.slice(0, -4));
mkdirSync(DATA, { recursive: true });

function pictures(name) {
  const { px, S, W } = JSON.parse(readFileSync(join(RAW, `${name}.json`))), raw = readFileSync(join(RAW, `${name}.rgb`));
  /** Average colour around a place, view 0 right, 1 front, 2 back */
  const at = (view, p, r) => { const h = view === 0 ? p[2] - W / 2 : view === 1 ? p[0] : -p[0], x = Math.round((h / S + 0.5) * px), y = Math.round((1 - (p[1] + 3) / S) * px), c = [0, 0, 0]; let n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const u = clamp(x + i, 0, px - 1) + view * px, v = clamp(y + j, 0, px - 1), q = (v * px * 3 + u) * 3; n++; for (let m = 0; m < 3; m++) c[m] += raw[q + m]; } return c.map((q) => q / n); };
  return { S, W, at };
}

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
for (const name of names) {
  const start = Date.now(), shape = (await import(`./shapes/${name}.mjs`)).default, pics = pictures(name), scale = shape.height / 100, z0 = shape.middle;
  const B = body(both(shape.blobs)), bones = Object.keys(shape.joints);
  const built = [true, false].map((fine) => { const b = new Build(B); shape.build(b, fine); return b; });
  // Joints in metres with the number of the parent
  const joints = Object.fromEntries(bones.map((k) => { const [p, parent] = shape.joints[k]; return [k, [...[p[0], p[1], p[2] - z0].map((x) => +(x * scale).toFixed(4)), parent ? bones.indexOf(parent) : -1]]; }));
  const reach = Math.max(...built.flatMap((b) => b.v.map((v) => Math.max(...v.p.map((x, i) => Math.abs((x - (i === 2 ? z0 : 0)) * scale)))))), bend = Math.max(...built.flatMap((b) => b.v.map((v) => Math.max(...v.e.map((x) => Math.abs(x * scale))))), 1e-3);
  const [fine, near] = built.map((b, which) => pack(b, B, shape, pics, scale, z0, bones, reach, bend, which ? 6 : 2));
  writeFileSync(join(OUT, `${name}.bin`), fine);
  const map = [1 / (pics.S * scale), (z0 - pics.W / 2) / pics.S, 3 / pics.S].map((x) => +x.toFixed(5));
  writeFileSync(join(DATA, `${name}.js`), `// Made by scripts/animals/bake.mjs\nexport default ${JSON.stringify({ height: shape.height, joints, map, reach: +reach.toFixed(5), bend: +bend.toFixed(5), eye: shape.eye ?? null, near: near.toString('base64') })};\n`);
  console.log(name, 'fine', built[0].t.length / 3, 'near', built[1].t.length / 3, 'vertices', built[0].v.length, built[1].v.length, `${Math.round(fine.length / 1024)} KB`, `${Date.now() - start} ms`);
}

function pack(b, B, shape, pics, scale, z0, bones, reach, bend, blur) {
  const n = b.v.length, out = Buffer.alloc(8 + n * STRIDE + b.t.length * 2), i8 = (x) => Math.round(clamp(x, -1, 1) * 127);
  out.writeUInt32LE(n, 0); out.writeUInt32LE(b.t.length, 4);
  if (n > 65535) throw new Error('too many vertices');
  b.v.forEach((v, i) => {
    const at = 8 + i * STRIDE, m = [v.p[0], v.p[1], v.p[2] - z0].map((x) => x * scale), o = v.at ?? v.n;
    // Which drawing shows this place: the front and the back only where nothing stands before it
    const free = (dir) => { for (let d = 3; d < 90; d += 3) if (B.field(...add(add(v.p, o, 1.5), dir, d)) < -0.8) return 0; return 1; };
    let view = [0, 0, 0], shift = 0;
    if (!v.own && (!v.tone || v.keep)) {
      // The right drawing is laid over the back by the length of the skin, not by height: so nothing is stretched up there
      const q = v.at ? add(v.n, v.at, 2).map((x) => x / 3) : v.n, tag = B.tag(v.p), lean = Math.asin(clamp(o[1])), r = ((tag.ra ?? 0) + (tag.rb ?? tag.ra ?? 0)) / 2;
      shift = r * (Math.sin(lean) - (2 * lean) / Math.PI) + 3 * Math.sin(lean); // and not at the very outline, which the drawing lights from behind
      view = [Math.hypot(q[0], q[1] * 0.75) ** 4 + 0.02, Math.max(0, q[2]) ** 4 * 1.2, Math.max(0, -q[2]) ** 4];
      if (view[1] > 0.01) view[1] *= free([0, 0, 1]); if (view[2] > 0.01) view[2] *= free([0, 0, -1]); if (v.p[2] > z0 + 4) view[2] = 0; // the drawing from behind shows the rump; necks and heads there are lit or hidden
      if (shape.view) view = shape.view(v.p, view, v);
      // The sum tells how squarely the drawing looks at this place; where it does not, the shader takes broad colours
      const s = view[0] + view[1] + view[2], sharp = (view[0] * Math.hypot(q[0], q[1]) + (view[1] + view[2]) * Math.abs(q[2])) / s; view = view.map((x) => (x / s) * clamp(sharp / 0.7, 0.05));
    }
    const sum1 = view[0] + view[1] + view[2]; let c = [0, 0, 0]; if (v.tone || v.own) c = hex(v.tone ?? '#888888'); else view.forEach((w, k) => { if (w > 0.005) c = add(c, pics.at(k, k ? v.p : add(v.p, [0, -shift, 0]), blur), w / sum1); });
    m.forEach((x, k) => out.writeInt16LE(Math.round((x / reach) * 32767), at + k * 2));
    v.n.forEach((x, k) => out.writeInt8(i8(x), at + 8 + k)); (v.wet ?? v.n).forEach((x, k) => out.writeInt8(i8(x), at + [6, 7, 11][k]));
    c.forEach((x, k) => out.writeUInt8(Math.round(clamp(x, 0, 255)), at + 12 + k)); out.writeUInt8(v.kind, at + 15);
    const [[b0], [b1, w1] = [b0, 0]] = v.bone, sum = v.bone.reduce((q, r) => q + r[1], 0);
    for (const k of [b0, b1]) if (!bones.includes(k)) throw new Error(`${shape.name}: no bone ${k}`);
    out.writeUInt8(bones.indexOf(b0), at + 16); out.writeUInt8(bones.indexOf(b1), at + 17); out.writeUInt8(Math.round((w1 / sum) * 255), at + 18); out.writeUInt8(Math.round(clamp(v.sway ?? 0) * 255), at + 19);
    view.forEach((x, k) => out.writeUInt8(Math.round(x * 255), at + 20 + k)); out.writeUInt8(Math.round(clamp(v.tip ?? 0) * 255), at + 23);
    v.e.forEach((x, k) => out.writeInt8(i8((x * scale) / bend), at + 24 + k)); out.writeInt8(i8(shift / 8), at + 27);
  });
  b.t.forEach((k, i) => out.writeUInt16LE(k, 8 + n * STRIDE + i * 2));
  return out;
}
