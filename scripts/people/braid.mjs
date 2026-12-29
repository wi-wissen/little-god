// Plaits on both sides: three strands around each other along a measured line, a cord and a loose end. Their picture is the first tendril marked `only: 'braid'`, straightened out by hair.py.
import { readFileSync } from 'node:fs';
import { add, cross, mix, normals, smooth, sub, unit } from './mesh.mjs';
import { along } from './sculpt.mjs';

const { cos, hypot, min, PI, sin } = Math, TAU = 2 * PI;

/** @param {object} D head sheet with hair.braid { way: points on her left, wide: half width, tie: where the cord sits 0 .. 1, turns, sides: [1] or [-1] for a single one } @param {string} name @returns {{ braid?: object }} */
export function braids(D, name) {
  const H = D.hair, { way, wide, tie, turns } = H.braid, i = H.tendrils.findIndex((t) => t.only === 'braid'); let uv; try { uv = JSON.parse(readFileSync(new URL(`${name}-loops.json`, import.meta.url), 'utf8')).hang[i].uv; } catch { return {}; }
  const m = { p: [], w: [], a: { uv: [], rest: [], lock: [] }, tri: [] }, [u0, u1, v0, v1] = uv, pick = (t) => 1 - Math.abs((((t % 2) + 2) % 2) - 1);
  for (const s of H.braid.sides ?? [1, -1]) {
    const at = (t) => { const p = along(way, min(1, t)); return [p[0] * s, p[1], p[2]]; }, frame = (t) => { const T = unit(sub(at(min(1, t + 0.02)), at(Math.max(0, t - 0.02)))), A = unit(cross(T, [0.5 * s, 0, 0.87])); return [at(t), A, cross(A, T), T]; };
    const size = (t) => wide * (0.86 + 0.14 * smooth(0, 0.2, t)) * (1 - 0.3 * smooth(0.35, tie, t));
    /** Tube through centre(t) with radius r(t, angle); shade: light that reaches a point. */
    const tube = (from, to, rows, cols, centre, r, shade, shift) => { const o = m.p.length; for (let j = 0; j <= rows; j++) { const t = from + (to - from) * j / rows, c = centre(t), T = unit(sub(centre(t + 0.004), centre(t - 0.004))), [q, A] = frame(t), X = unit(sub(A, T.map((x) => x * (A[0] * T[0] + A[1] * T[1] + A[2] * T[2])))), Y = cross(T, X); for (let k = 0; k <= cols; k++) { const g = k / cols * TAU, p = add(add(c, X, cos(g) * r(t, g)), Y, sin(g) * r(t, g)), h = 0.7 * smooth(0.12, 0.6, t); m.p.push(p); m.w.push({ head: 1 - h, neck: h * 0.35, chest: h * 0.65 }); m.a.uv.push([u0 + (u1 - u0) * pick(t * 1.6 + shift), 1 - (v0 + (v1 - v0) * (0.5 + 0.46 * cos(2 * g + shift * 2)))]); m.a.rest.push(p); m.a.lock.push([shade(t, hypot(...sub(p, q)) / size(t)), smooth(0.3, 1, t)]); } } for (let j = 0; j < rows; j++) for (let k = 0; k < cols; k++) { const a = o + j * (cols + 1) + k, b = a + cols + 1; m.tri.push([a, a + 1, b], [a + 1, b + 1, b]); } };
    for (let k = 0; k < 3; k++) { const f = (t) => TAU * (turns * t / tie + k / 3) * s, w = size; tube(0, tie, 48, 12, (t) => { const [p, A, N] = frame(t), a = f(t); return add(add(p, A, w(t) * 0.46 * sin(a)), N, w(t) * 0.27 * sin(2 * a)); }, (t, g) => w(t) * (0.56 + 0.02 * sin(g * 5 + t * 9 + k)), (t, d) => 0.3 + 0.7 * smooth(0.35, 0.95, d), k * 0.37 + (s > 0 ? 0 : 0.2)); }
    // cord and loose end
    tube(tie - 0.012, tie + 0.03, 6, 12, (t) => at(t), (t) => size(tie) * (0.66 + 0.1 * sin(PI * (t - tie + 0.012) / 0.014)), () => 0.2, 0);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.5; tube(tie, 1, 12, 8, (t) => { const [p, A, N] = frame(t), v = smooth(tie, 1, t), o = size(tie) * (0.3 + 0.1 * sin(PI * v)) * (1 - 0.6 * v); return add(add(p, A, cos(a) * o + 0.003 * sin(v * 5 + k)), N, sin(a) * o); }, (t, g) => { const v = (t - tie) / (1 - tie); return size(tie) * (0.36 + 0.16 * sin(PI * min(1, v * 1.3))) * (1 - 0.88 * smooth(0.3, 1, v)) * (1 + 0.1 * sin(g * 4 + k)); }, (t, d) => 0.5 + 0.5 * smooth(0.2, 0.8, d), k * 0.31); }
  }
  m.n = normals(m.p, m.tri); return { braid: m };
}
