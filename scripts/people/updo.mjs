// Hair as one painted volume: turns the distances written by scripts/people/hair.py into a mesh; the picture lies on it like a disc, its middle at the back of the head.
import { readFileSync } from 'node:fs';
import { along, curve, table } from './sculpt.mjs';
import { cross, normals, sub, unit } from './mesh.mjs';

const { cos, floor, min, max, PI, round, sin } = Math;

/** hair.shape [sides, crown]: makes the finished hair narrower and higher than measured. */
const shaped = (H, p) => { if (!H.shape) return p; const [w, u] = H.shape, y = p[1] - H.middle[1]; return [p[0] * w, H.middle[1] + y * (y > 0 ? u : 1), p[2]]; };

/** @param {object} H D.hair of the drawn head @param {string} name person @param {number[]} head @returns mesh, or null while the volume is not computed yet */
export function updo(H, name, head) {
  let raw; try { raw = readFileSync(new URL(`${name}-hair.bin`, import.meta.url)); } catch { return null; }
  const n = H.grid, R = (x, y) => raw.readUInt16LE(2 * (min(n - 1, max(0, y)) * n + min(n - 1, max(0, x)))) / 1e5, at = (u, v) => { const x = u * n - 0.5, y = v * n - 0.5, i = floor(x), j = floor(y), a = x - i, b = y - j; return (R(i, j) * (1 - a) + R(i + 1, j) * a) * (1 - b) + (R(i, j + 1) * (1 - a) + R(i + 1, j + 1) * a) * b; };
  const A = unit(H.back), E1 = [1, 0, 0], E2 = cross(A, E1), m = { p: [], w: [], a: { uv: [], rest: [] }, tri: [] }, rings = [], step = H.step;
  const put = (t, a) => { const s = sin(t), d = A.map((x, k) => x * cos(t) + s * (cos(a) * E1[k] + sin(a) * E2[k])), r = t / H.wide, u = 0.5 + 0.5 * cos(a) * r, v = 0.5 + 0.5 * sin(a) * r, l = at(u, v), p = shaped(H, H.middle.map((c, k) => c + d[k] * l)); m.p.push(p); m.w.push({ head: 1 }); m.a.uv.push([u, 1 - v]); m.a.rest.push(sub(p, head)); return m.p.length - 1; };
  const count = round(H.wide * 0.985 / step); for (let i = 0; i <= count; i++) { const t = i * step, k = i ? max(6, round(2 * PI * sin(t) / step)) : 1; rings.push(Array.from({ length: k }, (_, j) => put(t, (j + (i % 2) / 2) / k * 2 * PI))); }
  for (let i = 1; i < rings.length; i++) { const a = rings[i - 1], b = rings[i], na = a.length, nb = b.length, A0 = ((i - 1) % 2) / 2, B0 = (i % 2) / 2; if (na === 1) { b.forEach((v, j) => m.tri.push([a[0], v, b[(j + 1) % nb]])); continue; } let x = 0, y = 0; while (x < na || y < nb) { const ta = (x + 1 + A0) / na, tb = (y + 1 + B0) / nb; if (y >= nb || (x < na && ta < tb)) { m.tri.push([a[x % na], b[y % nb], a[(x + 1) % na]]); x++; } else { m.tri.push([a[x % na], b[y % nb], b[(y + 1) % nb]]); y++; } } }
  m.n = normals(m.p, m.tri); let sum = 0; m.n.forEach((q, i) => { const o = sub(m.p[i], H.middle); sum += q[0] * o[0] + q[1] * o[1] + q[2] * o[2]; }); if (sum < 0) { m.tri = m.tri.map(([a, b, c]) => [a, c, b]); m.n = m.n.map((q) => q.map((x) => -x)); } return m;
}

/** Loose loops along the outlines and single tendrils, all cut out of the drawings. @returns mesh with lock: [1 = only seen from its front, looseness] */
export function loops(D, name, head) {
  const H = D.hair; if (H.loops === 0 && H.tendrils.every((t) => t.only)) return null; let L; try { L = JSON.parse(readFileSync(new URL(`${name}-loops.json`, import.meta.url), 'utf8')); } catch { return null; }
  const m = { p: [], n: [], w: [], a: { uv: [], rest: [], lock: [] }, tri: [] }, put = (p, uv, one, loose, n) => { p = shaped(H, p); m.p.push(p); m.n.push(n ?? unit(sub(p, H.middle))); m.w.push({ head: 1 }); m.a.uv.push([uv[0], 1 - uv[1]]); m.a.rest.push(sub(p, head)); m.a.lock.push([one, loose]); return m.p.length - 1; };
  const quad = (a, b, c, d, turn) => { if (turn) m.tri.push([a, c, b], [b, c, d]); else m.tri.push([a, b, c], [b, d, c]); };
  if (H.loops !== 0) for (const { one, to, flip, band } of L.cards) { const ids = band.map((b) => (b.off ? null : b.p.map(([x, y, z, u, v], k) => put([x, y, z], [u, v], one ? 1 : 0.5, k === 2 ? 0.35 : 0, to)))); ids.forEach((a, i) => { const b = ids[(i + 1) % ids.length]; if (a && b) for (let k = 0; k < 2; k++) quad(a[k], a[k + 1], b[k], b[k + 1], flip); }); }
  H.tendrils.forEach((t, i) => { if (t.only || !L.hang[i]) return; const [u0, u1, v0, v1] = L.hang[i].uv, line = curve(t.line, 4), n = 22, K = D.views[t.view].k, pts = Array.from({ length: n + 1 }, (_, j) => { const [a, b] = along(line, j / n); return t.view === 'side' ? [table(t.x.map(([x, y]) => [y, x]), b), D.Y(b), D.Z(a)] : [D.X(a - D.views.front.c[0]), D.F(b), D.Z(table(t.z.map(([z, y]) => [y, z]), b))]; });
    for (const s of [1, -1]) for (const flat of [0, 1]) { const o = m.p.length; pts.forEach((p, j) => { const q = [p[0] < 0 ? -p[0] * s : p[0] * s, p[1], p[2]], a = pts[Math.max(0, j - 1)], b = pts[Math.min(n, j + 1)], T = unit(sub(b, a)); const side = flat ? unit([T[1], -T[0], 0]) : unit([0, -T[2], T[1]]), w = t.w * K * min(1, 0.15 + j / 4) * min(1, 0.35 + (n - j) / 6); for (const [e, v] of [[1, v0], [-1, v1]]) put(q.map((x, k) => x + side[k] * w * e * (k ? 1 : Math.sign(q[0]) || 1)), [u0 + (u1 - u0) * j / n, v], 0, (j / n) ** 1.5); }); for (let j = 0; j < n; j++) quad(o + j * 2, o + j * 2 + 1, o + j * 2 + 2, o + j * 2 + 3, 0); } });
  return m.p.length ? m : null;
}
