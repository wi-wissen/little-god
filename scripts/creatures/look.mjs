// Quick pictures of the shape without a browser: mesh over the drawing, in the drawn pose. 
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { edgeDistance, raster } from './math.mjs';
import { camera, every, normals, poser } from './shape.mjs';

export const ROOT = fileURLToPath(new URL('../../', import.meta.url)), WORK = `${ROOT}scripts/creatures/work/`;
const python = (...a) => execFileSync('python3', ['-I', `${ROOT}scripts/creatures/pictures.py`, ...a.map(String)], { cwd: ROOT });
/** One view of the drawing with mask. */
export function cut(drawing, box) { mkdirSync(WORK, { recursive: true }); const f = `${WORK}${drawing.replace(':', '-')}-${box.join('-')}.rgba`; let d; try { d = readFileSync(f); } catch { python('cut', drawing, box.join(','), f); d = readFileSync(f); } return { w: box[2], h: box[3], rgba: new Uint8Array(d.buffer, d.byteOffset, d.length) }; }
export const outline = (c) => ({ w: c.w, h: c.h, d: edgeDistance(c.w, c.h, (i) => c.rgba[i * 4 + 3] > 110) });
export function save(rgba, w, h, file, quality) { const f = `${WORK}save-${process.pid}.rgba`; writeFileSync(f, rgba); python('save', f, w, h, file, ...(quality ? [quality] : [])); unlinkSync(f); }

/** Sheet: per age the drawing, the shaded mesh, and both with the drawn outline in red. */
export function sheet(drawing, ages, shapes, tri, K, file, names = ['front', 'side', 'back', 'head']) {
  const rows = ages.map((A, a) => names.filter((v) => A.views[v]).map((v) => ({ A, a, v, b: A.views[v].box }))), W = Math.max(...rows.map((r) => r.reduce((s, c) => s + c.b[2] * 2, 0))), H = rows.reduce((s, r) => s + Math.max(...r.map((c) => c.b[3])), 0), out = new Uint8Array(W * H * 4).fill(255); let y0 = 0;
  for (const r of rows) { let x0 = 0; for (const { A, a, v, b } of r) {
    const pic = cut(drawing, b), P = poser(A, K, A.views[v].nod ?? 0), p = P(shapes[a]), n = normals(p, tri), C = camera(A, v)(p), [, , w, h] = b, R = raster(w, h, C, tri), O = outline(pic).d;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, t = R.id[i], o = ((y0 + y) * W + x0 + x) * 4, q = ((y0 + y) * W + x0 + w + x) * 4; let c = [205, 203, 206]; if (t >= 0) { const [i0, i1, i2] = [0, 1, 2].map((k) => tri[t * 3 + k] * 3), u = R.u[i], s = R.v[i], m = [0, 1, 2].map((k) => n[i0 + k] * (1 - u - s) + n[i1 + k] * u + n[i2 + k] * s), f = v === 'side' ? -m[0] : v === 'back' ? -m[2] : m[2], g = 60 + 150 * Math.max(0, 0.55 * m[1] + 0.6 * f + (v === 'side' ? 0.3 * m[2] : -0.3 * m[0])); c = [g, g * 0.92, g * 0.85]; } for (let k = 0; k < 3; k++) { out[o + k] = t >= 0 ? pic.rgba[i * 4 + k] * 0.55 + c[k] * 0.45 : pic.rgba[i * 4 + k]; out[q + k] = c[k]; } if (Math.abs(O[i]) < 0.8) { out[q] = 230; out[q + 1] = out[q + 2] = 30; } }
    x0 += w * 2;
  } y0 += Math.max(...r.map((c) => c.b[3])); }
  save(out, W, H, file);
}

/** The painted skin of all ages from several sides (yaw in radians), without light. views: [yaw, lift] */
export function painted(S, take, file, yaws = [0, 0.8, 1.57, 2.6, 3.9, 5.4], size = 520) {
  const { shapes } = take('shape'), M = take('mesh'), ix = M.index[0], W = size * yaws.length, out = new Uint8Array(W * size * every(S).length * 4).fill(205), T = Math.sqrt(M.uv.length ? 1 : 1), tri = Uint32Array.from(ix, (u) => M.from[u]); void T;
  every(S).forEach((A, a) => { const { rgba } = take(`paint-${A.name}`), p = poser(A, M.K, 0)(shapes[a]), N = Math.sqrt(rgba.length / 4); let y1 = 0, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 3) { y1 = Math.max(y1, p[i + 1]); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); } const k = size * 0.94 / Math.max(y1, z1 - z0), zm = (z0 + z1) / 2;
    yaws.forEach((w, c) => { const C = new Float32Array(p.length), co = Math.cos(w), si = Math.sin(w); for (let i = 0; i < p.length; i += 3) { const x = p[i], z = p[i + 2] - zm; C[i] = (x * co - z * si) * k + size / 2; C[i + 1] = size * 0.98 - p[i + 1] * k; C[i + 2] = x * si + z * co; } const R = raster(size, size, C, tri); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x, t = R.id[i]; if (t < 0) continue; const w0 = 1 - R.u[i] - R.v[i], U = [0, 1].map((d) => w0 * M.uv[ix[t * 3] * 2 + d] + R.u[i] * M.uv[ix[t * 3 + 1] * 2 + d] + R.v[i] * M.uv[ix[t * 3 + 2] * 2 + d]), q = (Math.min(N - 1, Math.floor(U[1] * N)) * N + Math.min(N - 1, Math.floor(U[0] * N))) * 4, o = ((a * size + y) * W + c * size + x) * 4; for (let d = 0; d < 3; d++) out[o + d] = rgba[q + d]; } }); });
  save(out, W, size * every(S).length, file);
}
