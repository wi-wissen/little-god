// Quick pictures without a browser of the shape alone: node scripts/creatures/round.mjs <species> [out.png] [shape numbers, as 0,3] [head]
// Per shape: our body over every view of the drawing, then front, side, back. Shapes: the ages, then the same ages wicked. `S.extra(A)` adds things that are no skin (the shell).
import { deserialize } from 'node:v8';
import { readFileSync } from 'node:fs';
import { raster } from './math.mjs';
import { cut, save, WORK } from './look.mjs';
import { camera, normals, poser } from './shape.mjs';
import { REST } from '../../src/render/models/creature/hero/skeleton.js';

/** Shaded triangles. P: points as they stand, C: points on the picture */
export function shaded(w, h, parts, light) {
  const out = new Uint8Array(w * h * 4).fill(205), z = new Float32Array(w * h).fill(-1e9);
  for (const { P, C, tri, tint = [1, 0.95, 0.85] } of parts) { const R = raster(w, h, C, tri), n = normals(P, tri); for (let i = 0; i < w * h; i++) { const t = R.id[i]; if (t < 0 || R.z[i] <= z[i]) continue; z[i] = R.z[i]; const [a, b, c] = [0, 1, 2].map((k) => tri[t * 3 + k] * 3), u = R.u[i], v = R.v[i], m = [0, 1, 2].map((k) => n[a + k] * (1 - u - v) + n[b + k] * u + n[c + k] * v), g = 62 + 165 * Math.max(0, m[0] * light[0] + m[1] * light[1] + m[2] * light[2]); for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.min(255, g * tint[k]); } } return { rgba: out, z };
}
/** One shape in all views → [picture, width, height] */
export function rounds(S, A, shape, tri, K, size = 440, yaws = [0, Math.PI / 2, Math.PI]) {
  const P = poser(A, K, 0)(shape), more = S.extra?.(A) ?? [], all = [{ P, tri }, ...more], cells = []; let y1 = 0, z0 = 1e9, z1 = -1e9; for (const { P: p } of all) for (let i = 0; i < p.length; i += 3) { y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); }
  for (const [v, V] of Object.entries(A.views)) { const pic = cut(A.drawing ?? S.drawing, V.box), f = V.dir ?? v, L = f === 'side' ? [-0.6, 0.6, 0.3] : f === 'back' ? [0.3, 0.6, -0.6] : [-0.3, 0.6, 0.6], r = shaded(pic.w, pic.h, [{ P: poser(A, K, V.nod ?? 0)(shape), tri }, ...more].map((m) => ({ ...m, C: camera(A, v)(m.P) })), L), over = pic.rgba.slice(); for (let i = 0; i < pic.w * pic.h; i++) if (r.z[i] > -1e8) for (let k = 0; k < 3; k++) over[i * 4 + k] = over[i * 4 + k] * 0.5 + r.rgba[i * 4 + k] * 0.5; cells.push([over, pic.w, pic.h]); }
  const k = size * 0.94 / Math.max(y1, z1 - z0), zm = (z0 + z1) / 2; for (const a of yaws) { const c = Math.cos(a), s = Math.sin(a); cells.push([shaded(size, size, all.map((m) => { const C = new Float32Array(m.P.length); for (let i = 0; i < C.length; i += 3) { const x = m.P[i], z = m.P[i + 2] - zm; C[i] = (x * c - z * s) * k + size / 2; C[i + 1] = size * 0.98 - m.P[i + 1] * k; C[i + 2] = (x * s + z * c) * k; } return { ...m, C }; }), [Math.sin(a - 0.5) * 0.6, 0.6, Math.cos(a - 0.5) * 0.6]).rgba, size, size]); }
  return cells;
}
/** Only the head, large, from several sides; more: things beside the skin too */
export function heads(S, A, shape, tri, K, size = 440, yaws = [0, 0.6, Math.PI / 2, 2.4], wide = 3.1) { const P = poser(A, K, 0)(shape), [, y, z] = A.head.muzzle[0], r = A.r, k = size / r / wide; return yaws.map((a) => { const c = Math.cos(a), s = Math.sin(a), all = [{ P, tri }, ...(S.extra?.(A) ?? [])].map((m) => { const C = new Float32Array(m.P.length); for (let i = 0; i < C.length; i += 3) { const x = m.P[i], q = m.P[i + 2] - z + r * 0.5; C[i] = (x * c - q * s) * k + size / 2; C[i + 1] = size / 2 - (m.P[i + 1] - y) * k; C[i + 2] = (x * s + q * c) * k; } return { ...m, C }; }); return [shaded(size, size, all, [Math.sin(a - 0.5) * 0.6, 0.6, Math.cos(a - 0.5) * 0.6]).rgba, size, size]; }); }
/** Rows of pictures → one file, every picture as high as its row */
export function paste(rows, file, high = 440) { const fit = rows.map((r) => r.map(([d, w, h]) => { const k = high / h, W = Math.round(w * k), o = new Uint8Array(W * high * 4).fill(255); for (let y = 0; y < high; y++) for (let x = 0; x < W; x++) { const q = (Math.min(h - 1, Math.floor(y / k)) * w + Math.min(w - 1, Math.floor(x / k))) * 4, p = (y * W + x) * 4; for (let c = 0; c < 3; c++) o[p + c] = d[q + c]; } return [o, W]; })), W = Math.max(...fit.map((r) => r.reduce((s, c) => s + c[1], 0))), out = new Uint8Array(W * high * rows.length * 4).fill(255); fit.forEach((r, j) => { let x0 = 0; for (const [d, w] of r) { for (let y = 0; y < high; y++) out.set(d.subarray(y * w * 4, (y + 1) * w * 4), ((j * high + y) * W + x0) * 4); x0 += w; } }); save(out, W, high * rows.length, file); }

if (process.argv[1]?.endsWith('round.mjs')) { const [kind, file = `shots/creatures/${kind}-round.png`, which, what] = process.argv.slice(2), S = await import(`./species/${kind}.mjs`); Object.assign(REST, S.rest); const { shapes, tri, K } = deserialize(readFileSync(`${WORK}${kind}-shape.v8`)), all = [...S.ages, ...(S.wicked ?? [])]; paste((which ? which.split(',').map(Number) : all.map((_, i) => i)).map((i) => (what === 'head' ? heads : rounds)(S, all[i], shapes[i], tri, K)), file); }
