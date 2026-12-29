// Long loose hair below the painted volume: wavy locks that hang behind the shoulders. Their picture is the tendril marked `only: 'braid'`.
import { readFileSync } from 'node:fs';
import { add, cross, normals, smooth, sub, unit } from './mesh.mjs';
import { table } from './sculpt.mjs';

const { cos, max, min, PI, round, sin } = Math, TAU = 2 * PI;

/** Course of lock k: at(t) from the root (0) to the end (1), angle g around the head (0 = behind). L.turn: how far neighbours swing apart; L.lap: metres by which the outer roots start at different heights, L.left: share of the width on her left, where the volume is narrower. */
export function way(L, k) {
  const up = (l) => [...l].sort((a, b) => a[0] - b[0]), wide = up(L.wide), deep = up(L.deep), outer = k % 2, f = (k + 0.5) / L.n * 2 - 1, g = f * L.span, end = table(up(L.low), g) + 0.03 * sin(k * 4.7) + (outer ? 0 : 0.05), turn = k * (L.turn ?? 2.4), side = outer ? 1 : 0.72, top = L.top + (outer ? (L.lap ?? 0) * sin(k * 2.3) : -(L.lap ?? 0)) - (L.lap ? 0.24 * max(0, Math.abs(g) - 0.95) : 0), left = g > 0 ? L.left ?? 1 : 1;
  return { outer, g, at: (t) => { const y = top + (end - top) * t, w = (L.top - y) / L.length * TAU + turn, a = L.wave * smooth(0, 0.25, t) * (0.8 + 0.2 * sin(k * 3.1)), into = L.lap ? 0.93 + 0.07 * smooth(0, 0.16, t) : 1; return [sin(g) * table(wide, y) * side * into * (1 + (left - 1) * smooth(1.36, 1.46, y)) + a * sin(w), y, table(deep, y) * (1 - (1 - cos(g)) * 0.75) * (outer ? 1 : 0.8) * into + a * 0.7 * cos(w)]; } };
}
/** Half width of braid k: drawn together under its cuffs (L.cuffs: { k: [t, …] }) and towards the end. */
export function girth(L, k) {
  const { at } = way(L, k), long = at(0)[1] - at(1)[1], cuffs = L.cuffs?.[k] ?? []; return (t) => L.radius * (0.86 + 0.14 * smooth(0, 0.15, t)) * (1 - 0.3 * smooth(0.5, 0.93, t)) * (1 - 0.9 * smooth(0.94, 1, t)) * cuffs.reduce((m, c) => m * (1 - 0.2 * (1 - smooth(0.006, 0.026, Math.abs(t - c) * long))), 1);
}
/** Bones of a lock at t. */
export const hold = (t) => { const h = 0.85 * smooth(0.1, 0.6, t); return { head: 1 - h, neck: h * 0.3, chest: h * 0.7 }; };

/**
 * @param {object} D head sheet with hair.locks { n, top: height of the roots, low: [[angle, height of the end]], wide / deep: [[height, metres]] half width and way back of the mass, radius, wave, length, link: metres of one turn of a plait (else wavy locks), cuffs, turn, lap } (angle 0 = behind, positive = her left)
 * @param {string} name @returns {{ braid?: object }}
 */
export function waves(D, name) {
  const H = D.hair, L = H.locks, i = H.tendrils.findIndex((t) => t.only === 'braid'); let uv; try { uv = JSON.parse(readFileSync(new URL(`${name}-loops.json`, import.meta.url), 'utf8')).hang[i].uv; } catch { return {}; }
  const m = { p: [], w: [], a: { uv: [], rest: [], lock: [] }, tri: [] }, [u0, u1, v0, v1] = uv;
  // the picture runs along the lock in its own scale, there and back again
  const { line, view } = H.tendrils[i], drawn = line.slice(1).reduce((q, p, j) => q + Math.hypot(p[0] - line[j][0], p[1] - line[j][1]), 0) * D.views[view].k, back = (v) => 1 - Math.abs((((v % 2) + 2) % 2) - 1);
  const tube = (rows, cols, at, r, bone, uv, shade) => { const o = m.p.length;
    for (let j = 0; j <= rows; j++) { const t = j / rows, c = at(t), T = unit(sub(at(min(1, t + 0.006)), at(max(0, t - 0.006)))), X = unit(cross(T, [0, 0, 1])), Y = cross(T, X); for (let q = 0; q <= cols; q++) { const b = q / cols * TAU, [rx, ry] = r(t), p = add(add(c, X, cos(b) * rx), Y, sin(b) * ry); m.p.push(p); m.w.push(bone(t)); m.a.uv.push([u0 + (u1 - u0) * back(uv(t)), 1 - (v0 + (v1 - v0) * (0.5 + 0.46 * cos(b)))]); m.a.rest.push(p); m.a.lock.push([shade(t, p, sin(b) * Y[2]), smooth(0.3, 1, t) * 0.8]); } }
    for (let j = 0; j < rows; j++) for (let q = 0; q < cols; q++) { const a = o + j * (cols + 1) + q, b = a + cols + 1; m.tri.push([a, a + 1, b], [a + 1, b + 1, b]); } };
  for (let k = 0; k < L.n; k++) {
    const { at, outer, g } = way(L, k), long = at(0)[1] - at(1)[1], dim = outer ? 1 : 0.72;
    if (L.link) { // a plait of three strands; its broad side lies on the mass
      const w = girth(L, k), n = long / L.link, A = [cos(g), 0, sin(g)], N = [sin(g), 0, -cos(g)];
      for (let q = 0; q < 3; q++) { const f = (t) => TAU * (n * t + q / 3) + k; tube(round(n * 5), 5, (t) => { const a = f(t); return add(add(at(t), A, w(t) * 0.46 * sin(a)), N, w(t) * 0.27 * sin(2 * a)); }, (t) => [w(t) * 0.56, w(t) * 0.56], hold, (t) => t * long / drawn + q * 0.37 + k * 0.21, (t, p) => { const c = at(t); return dim * (0.28 + 0.72 * smooth(0.35, 1, Math.hypot(p[0] - c[0], p[2] - c[2]) / w(t))); }); }
      continue;
    }
    const full = L.radius * (0.9 + 0.2 * sin(k * 1.9)), r = (t) => { const v = full * (L.lap ? 0.2 + 0.8 * smooth(0, 0.22, t) : 0.75 + 0.25 * smooth(0, 0.2, t)) * (1 - 0.88 * smooth(0.55, 1, t)); return [v * 1.25, v * 0.75]; };
    tube(L.rows ?? 20, 5, at, r, hold, (t) => t * long * 1.15 / drawn + k * 0.37, (t, p, y) => dim * (0.62 + 0.38 * smooth(-0.6, 0.5, -y)));
  }
  m.n = normals(m.p, m.tri); let sum = 0; for (let j = 0; j < 5; j++) { const c = [0, 1, 2].map((x) => m.p.slice(0, 5).reduce((s, p) => s + p[x], 0) / 5), d = sub(m.p[j], c); sum += d[0] * m.n[j][0] + d[1] * m.n[j][1] + d[2] * m.n[j][2]; }
  if (sum < 0) { m.tri = m.tri.map(([a, b, c]) => [a, c, b]); m.n = m.n.map((v) => v.map((x) => -x)); }
  return { braid: m };
}
