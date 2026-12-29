// A round case carried on the body: map case, quiver, rolled blanket.
import { clamp } from './mesh.mjs';

const { cos, hypot, PI, sin } = Math;

/**
 * @param {object} kit
 * @param {{ line: [[number, number, number], [number, number, number]], r: number, bands?: [number, number][], raise?: number, soft?: number, box?: string, dye?: string, kind?: string, bone?: string, part?: string }} o
 * line: middle of the upper and lower end as x (front view), y, z (side view) in points; r: points; bands: [share of the length, width in points] of raised straps around it; raise: their thickness (metres);
 * soft: roundness of the ends (points); bone: what it is carried on
 */
export function tube({ D, k, X, Y, Z, put, sheet }, { line, r, bands = [], raise = 0.003, soft = 2, box = 'case', dye = 'case', kind = 'leather', bone = 'chest', part = 'case' }) {
  const [a, b] = line.map(([x, y, z]) => [X(x), Y(y), Z(z)]), d = b.map((q, i) => q - a[i]), l = hypot(...d), t = d.map((q) => q / l), h = hypot(t[1], t[2]), side = [h, -t[0] * t[1] / h, -t[0] * t[2] / h], away = [t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0]], R = r * k, s = soft * k;
  // rows: lid, rounded edge, along the tube with extra rows at the rims of the bands, edge, bottom
  const rows = [[0, 0], [0, 0.5], [0, 1 - s / R], [s * 0.3 / l, 1 - s * 0.3 / R], [s / l, 1]], cuts = bands.flatMap(([m, w]) => { const e = w * k / 2 / l; return [[m - e - 0.004, 0], [m - e, 1], [m, 1.15], [m + e, 1], [m + e + 0.004, 0]]; });
  for (const [m, up] of [...cuts, ...Array.from({ length: 9 }, (_, i) => [(i + 1) / 10, 0]).filter(([m]) => !bands.some(([c, w]) => Math.abs(m - c) < w * k / l))].sort((p, q) => p[0] - q[0])) if (m > s / l && m < 1 - s / l) rows.push([m, 1 + up * raise / R]);
  rows.push([1 - s / l, 1], [1 - s * 0.3 / l, 1 - s * 0.3 / R], [1, 1 - s / R], [1, 0.5], [1, 0]); const n = rows.length - 1;
  put(part, sheet(36, n, (u, v) => { const [m, f] = rows[Math.round(v * n)], q = u * 2 * PI, c = cos(q) * f * R, e = sin(q) * f * R; return a.map((p, i) => p + d[i] * clamp(m) + side[i] * c + away[i] * e); }, () => ({ [bone]: 1 }), { flip: true }), { box: D.boxes[box], dye, kind, loose: () => 0 });
}
