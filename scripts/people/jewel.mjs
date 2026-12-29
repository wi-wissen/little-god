// Silver for the cold side: a sprig in the hair at her right and drop earrings. Places are read in the side view of the body sheet.
import { add, cross, normals, sub, unit } from './mesh.mjs';

const { cos, max, PI, sin } = Math;

/** @param {object} D body sheet @param {(o: number[], d: number[]) => number | null} hair way to the outside of the hair @param {(o: number[], d: number[]) => number | null} skin @returns {{ pin: object, ear: object }} */
export function jewels(D, hair, skin) {
  const { k, side, floor } = D, at = ([x, y]) => [0, (floor - y) * k, (x - side) * k], fresh = () => ({ p: [], w: [], a: { uv: [] }, tri: [] }), pin = fresh(), ear = fresh();
  const put = (m, p, uv) => { m.p.push(p); m.w.push({ head: 1 }); m.a.uv.push(uv); return m.p.length - 1; }, grid = (m, o, rows, cols) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = o + j * (cols + 1) + i, b = a + cols + 1; m.tri.push([a, b, a + 1], [a + 1, b, b + 1]); } };
  const on = (q, off) => { const [, y, z] = at(q), d = hair([-1, y, z], [1, 0, 0]); return [d === null ? -0.09 : -1 + d - off, y, z]; };
  for (const [a, b, w] of D.jewel.pin) { const A = on(a, 0.004), B = ((q) => [Math.min(q[0], A[0] + 0.012) - 0.004, q[1], q[2]])(on(b, 0.006)), T = sub(B, A), S = unit(cross(T, [-1, 0, 0])), o = pin.p.length; for (let j = 0; j <= 8; j++) { const t = j / 8, r = max(0.0011, w * sin(PI * Math.min(1, t * 1.02)) ** 0.8); for (let i = 0; i <= 4; i++) { const c = i / 2 - 1; put(pin, add(add(add(A, T, t), S, c * r), [-1, 0, 0], 0.25 * r * (1 - Math.abs(c)) + 0.006 * sin(PI * t)), [c, t]); } } grid(pin, o, 8, 4); }
  for (const s of [1, -1]) { const [, y, z] = at(D.jewel.ear), d = skin([s * 0.3, y, z], [-s, 0, 0]), x = s * (d === null ? 0.075 : 0.3 - d + 0.004), prof = [[-0.002, 0.0008], [0.001, 0.0034], [0.004, 0.0008], [0.010, 0.0008], [0.013, 0.0022], [0.020, 0.0068], [0.027, 0.0082], [0.033, 0.0056], [0.037, 0.0008]], o = ear.p.length; prof.forEach(([h, r]) => { for (let i = 0; i <= 10; i++) { const a = i / 10 * 2 * PI; put(ear, [x + sin(a) * r * 0.5, y - h, z + cos(a) * r], [cos(a) * r / 0.0082, h / 0.037]); } }); grid(ear, o, prof.length - 1, 10); }
  for (const m of [pin, ear]) m.n = normals(m.p, m.tri); return { pin, ear };
}
