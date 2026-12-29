// Clothes of the Seidin soldiers: the long lamellar skirt in panels (tassets), the wide sleeve over the sleeve (oversleeve) and wave scrolls for the hem of the cold side.
import { cross, smooth, sub, unit } from './mesh.mjs';
import { swing } from './parts-belt.mjs';
import { shell } from './parts-plate.mjs';

const { abs, cos, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, DEG = PI / 180, TRIM = 0.86;

/** Small studs, six triangles each, in a part of their own: thinning would eat them inside a large part. */
function dots({ put, D }, list, part) {
  const m = { p: [], n: [], w: [], uv: [], tri: [] };
  for (const { p, n, r, bind } of list) { const x = unit(cross(n, abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cross(n, x), o = m.p.length; for (let i = -1; i < 6; i++) { const a = i * PI / 3, d = i < 0 ? [0, 0, 0] : x.map((v, j) => v * cos(a) + y[j] * sin(a)); m.p.push(p.map((v, j) => v + d[j] * r + n[j] * r * (i < 0 ? 0.8 : -0.1))); m.n.push(unit(n.map((v, j) => v * 0.6 + d[j]))); m.w.push({ ...bind }); m.uv.push([0.5 + 0.4 * (i < 0 ? 0 : cos(a)), 0.5 + 0.4 * (i < 0 ? 0 : sin(a))]); } for (let i = 0; i < 6; i++) m.tri.push([o, o + 1 + i, o + 1 + (i + 1) % 6]); }
  put(part, m, { box: D.boxes.metal, dye: 'metal', kind: 'metal' });
}

/** Lamellar bands over the shoulders between the upper edges of the plate (call after it). deg: angle of the ends, wide: points */
export function yoke(kit, { deg = 42, wide = 34, lift = 0.008, behind = 0, front = 0, part = 'yoke', dye = 'shoulders', box = 'yoke' }) {
  const { put, D, k, plateAt, caster } = kit, shirt = kit.parts.blouse, up = caster(shirt.p, shirt.tri), N = 14;
  for (const s of [1, -1]) {
    const f = plateAt(s * deg * DEG, 0.95, 0), e = plateAt(PI - s * deg * DEG, 0.95, 0), rows = Array.from({ length: 4 }, (_, j) => { const o = (j / 3 - 0.5) * wide * k, l = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, x = lerp(f[0], e[0], t) + o, z = lerp(f[2], e[2], t), y = lerp(f[1], e[1], t), d = up([x, f[1] + 0.5, z], [0, -1, 0], false); return [x, d === null ? y : Math.max(y, f[1] + 0.5 - d + lift), z]; }); for (let n = 0; n < 3; n++) for (let i = 1; i < N; i++) l[i][1] = Math.max(l[i][1], (l[i - 1][1] + l[i + 1][1]) / 2); if (front) for (let i = 0; i <= 5; i++) { const p = l[i], d = up([p[0], p[1], p[2] + 0.3], [0, 0, -1], false); if (d !== null) p[2] = Math.max(p[2], p[2] + 0.3 - d + front); } if (behind) for (let i = 10; i <= N; i++) { const p = l[i], d = up([p[0], p[1], p[2] - 0.3], [0, 0, 1], false); if (d !== null) p[2] = Math.min(p[2], p[2] - 0.3 + d - behind); } return l; });
    (kit.yokeEdge ??= {})[s > 0 ? 'L' : 'R'] = rows[s > 0 ? 3 : 0].map((p) => [p[0] - s * 0.008, p[1] - 0.0045, p[2]]); // the uppermost shoulder lame begins below it
    put(part, shell(kit, 3, N, (u, v) => rows[Math.round(u * 3)][Math.round(v * N)], () => ({ chest: 0.8, [`clav${s > 0 ? 'L' : 'R'}`]: 0.2 }), { turn: 0.004, ends: [1, 1, 1, 1], centre: [f[0], f[1] - 0.2, 0] }), { box: D.boxes[box], dye, kind: 'plate' });
  }
}

/**
 * Panels of overlapping rows of lamellae around the hips. They go with the cloth below them, so that no fold comes through between the plates.
 * @param {object} kit
 * @param {{ rows: number[], panels: number[][], off?: number, step?: number, thick?: number, ribs?: number, rib?: number, studs?: number, tilt?: number, part?: string, box?: string, dye?: string, round?: number }} o
 * taper: opening of the lowest row as a share of the uppermost; long: over a skirt below the knee, swings as that does; trimPart: mesh of the dark edges
 * rows: heights (points) of the row edges from top to bottom; panels: [from, to] degrees around (0 = front, positive her left); off: metres before the hull; step: how far the lower edge of a row stands off the next;
 * ribs: lamellae in a row of 60 degrees; studs: rivets in a row; box: divided among the panels from left to right
 */
export function tassets(kit, { rows, panels, off = 0.014, step = 0.006, thick = 0.004, ribs = 7, rib = 0.0016, studs = 5, stud = 0.0062, cols = 14, part = 'tassets', box = 'tassets', dye = 'tassets', trim = 'trim', trimPart = 'trims', taper = 1, long = false, clear = 0.0026 }) {
  const { put, D, ring, Y } = kit, bind = long ? kit.hung : swing(kit), list = [], [bx, by, bw, bh] = D.boxes[box], w = bw / panels.length, y0 = rows[0], all = rows.at(-1) - y0;
  // one stepped sheet a panel, so that it can be thinned for the distance; the dark edges are pieces of their own (part trims), only seen from near
  const S = [0.02, 0.45, 0.8, 1], R = rows.length - 1;
  panels.forEach(([a0, a1], i) => {
    const n = Math.max(2, Math.round(abs(a1 - a0) / 60 * ribs)), at = (j, u, v, more = 0) => { const q = abs(((u * n) % 1) - 0.5) * 2; return ring(((a0 + a1) / 2 + (u - 0.5) * (a1 - a0) * lerp(1, taper, j / Math.max(1, R - 1))) * DEG, Y(lerp(rows[j] - (j ? 6 : 0), rows[j + 1], v)), off + step * v - rib * smooth(0.7, 1, q) + more); };
    const N = R * S.length - 1; put(part, shell(kit, cols, N, (u, v) => { const m = Math.round(v * N); return at(m >> 2, u, S[m & 3]); }, bind, { turn: thick, ends: [1, 1, 1, 1], centre: [0, Y((rows[0] + rows[R]) / 2), 0.02] }), { box: [bx + w * i + 3, by, w - 6, bh], dye, kind: 'plate' });
    for (let j = 0; j < R; j++) {
      const top = rows[j], low = rows[j + 1]; put(trimPart, shell(kit, cols > 14 ? cols : 10, 1, (u, v) => at(j, u, lerp(TRIM, 1.01, v), clear), bind, { turn: thick, ends: [1, 1, 1, 1], centre: [0, Y((top + low) / 2), 0.02] }), { box: D.boxes[trim], dye: trim, kind: 'plate' });
      for (let s = 0; s < studs; s++) { const u = (s + 0.5) / studs, p = at(j, u, 0.76), o = unit(cross(sub(at(j, u, 0.6), at(j, u, 0.8)), sub(at(j, u + 0.04, 0.76), at(j, u - 0.04, 0.76)))), out = o[0] * p[0] + o[2] * (p[2] - 0.02) > 0 ? o : o.map((x) => -x); list.push({ p, n: out, r: stud, bind: bind(p) }); }
    }
  });
  if (list.length) dots(kit, list, 'studs');
}

/**
 * Shoulder pieces of lamellae: like pauldron, with grooves, a dark border and rivets of their own. from, to: share of the upper arm; round: half of the opening angle in degrees; r, d: half width and depth above and below; slant: how much lower each row hangs outside than towards the chest
 */
export function spaulders(kit, { lames = 4, from = -0.13, to = 0.5, round = 108, r, d, thick = 0.004, step = 0.006, ribs = 13, rib = 0.0016, studs = 6, slant = 0, lift = 0.012, part = 'shoulders', box = 'shoulders', dye = 'shoulders', trim = 'trim' }) {
  const { put, D, armAt, drawnArm, k, caster, parts } = kit, list = [], [bx, by, bw, bh] = D.boxes[box], cloth = ['blouse', 'sleeves', 'over', 'plate'].filter((n) => parts[n]).map((n) => caster(parts[n].p, parts[n].tri)), CAP = 4;
  for (const [side, s] of ['R', 'L'].entries()) for (let i = 0; i < lames; i++) {
    // neighbouring edges hang on the same mix of bones, so that no lame gapes when the arm is raised
    const q = s === 'L' ? 1 : -1, one = (to - from) / lames, t0 = from + i * one - (i ? 0.05 : 0), t1 = from + (i + 1) * one, weigh = (t, c = 1) => { const h = smooth(-0.3, 0.3, t); return { [`arm${s}`]: c * (0.4 + 0.5 * h), [`clav${s}`]: 0.2 * (1 - c) + c * (0.35 - 0.28 * h), chest: 0.8 * (1 - c) + c * (0.25 - 0.22 * h) }; }, centre = armAt(s, (t0 + t1) / 2, 0, 0, 0, 0), edge = !i && kit.yokeEdge?.[s];
    const shape = (u, v, more = 0) => { const a = (u - 0.5) * 2 * round * DEG * q, t = lerp(t0, t1, v) + slant * cos(a), g = Math.min(1, Math.max(0, (lerp(t0, t1, v) - from) / (to - from))), c = abs(((u * ribs) % 1) - 0.5) * 2, m = step * (0.4 + v) - rib * smooth(0.7, 1, c) + more; return [t, a, lerp(r[0], r[1], smooth(-0.05, 0.6, g)) * k + m, lerp(d[0], d[1], smooth(0, 0.8, g)) * k + m, 0]; };
    // the uppermost lame goes on over the shoulder until below the strap, always clear of the cloth
    const heart = armAt(s, 0.05, 0, 0, 0, 0), cap = (u, c) => { const e = (0.5 - (u - 0.5) * q) * (edge.length - 1), j = Math.min(edge.length - 2, Math.floor(e)), a = edge[j].map((x, n) => lerp(x, edge[j + 1][n], e - j)), b = armAt(s, ...shape(u, 0.12)), p = a.map((x, n) => lerp(x, b[n], c)); if (!c) return p; const w = sub(p, heart), l = Math.hypot(...w), o = unit(w); let far = l; for (const hit of cloth) { const h = hit(heart, o, true); if (h !== null && h < l + 0.035) far = Math.max(far, h + lift * Math.min(1, c * 4)); } return heart.map((x, n) => x + o[n] * far); };
    const V0 = edge ? [...Array.from({ length: CAP }, (_, j) => [j / CAP]), 0.12, 0.5, 0.97] : [0, 0.5, 0.97], place = (u, v) => { const x = V0[Math.round(v * (V0.length - 1))]; return x.length ? cap(u, x[0]) : x === 0.12 && edge ? cap(u, 1) : armAt(s, ...shape(u, x)); }, bind = (_, u, v) => { const x = V0[Math.round(v * (V0.length - 1))]; return x.length ? weigh(t0, x[0]) : weigh(lerp(t0, t1, x)); };
    const band = edge ? bh * 0.4 : bh * 0.6 / (lames - (kit.yokeEdge ? 1 : 0)), y = kit.yokeEdge ? (i ? by + bh * 0.4 + band * (i - 1) : by) : by + bh / lames * i;
    put(part, shell(kit, 26, V0.length - 1, place, bind, { turn: thick, ends: [1, 1, 1, 1], centre: edge ? heart : centre, q: (u, v) => drawnArm(s, ...shape(u, Math.min(1, v))) }), { box: [bx + bw / 2 * side, y, bw / 2 - 4, (kit.yokeEdge ? band : bh / lames) - 3], dye, kind: 'plate' });
    // same columns as the lame and well clear of it, else the two surfaces fight for the same place
    put('trimsUp', shell(kit, 26, 1, (u, v) => armAt(s, ...shape(u, lerp(TRIM, 1, v), 0.0042)), (_, u, v) => weigh(lerp(t0, t1, lerp(TRIM, 1, v))), { turn: 0.004, ends: [0, 0, 1, 1], centre }), { box: D.boxes[trim], dye: trim, kind: 'plate' });
    for (let j = 0; j < studs; j++) { const u = (j + 0.5) / studs, p = armAt(s, ...shape(u, 0.72, 0.001)); list.push({ p, n: unit(sub(p, armAt(s, shape(u, 0.72)[0], 0, 0, 0, 0))), r: 0.0062, bind: weigh(lerp(t0, t1, 0.72)) }); }
  }
  dots(kit, list, 'studsUp');
}

/** Wide sleeve over the sleeve: shape as in `sleeve`, rows [share of the arm, half width, half depth, middle]; slant: how much later it ends below than above (share of the upper arm); cuff: width of the thick hem (share). */
export function oversleeve(kit, { shape, slant = 0.1, cuff = 0.12, thick = 0.006, part = 'over', dye = 'over' }) {
  const { put, sheet, D, k, armAt, drawnArm } = kit, from = shape[0][0], to = shape.at(-1)[0], T = (t, c) => { let i = 1; while (i < shape.length - 1 && shape[i][0] < t) i++; const [a, b] = [shape[i - 1], shape[i]]; return lerp(a[c], b[c], Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])))); };
  for (const s of ['L', 'R']) {
    const q = s === 'L' ? 1 : -1, place = (u, v) => { const a = u * 2 * PI + PI, m = lerp(from, to, v), t = m - slant * cos(a) * smooth(0.45, 1, v), fold = 0.0022 * sin(a * 5 + t * 4 + q) * smooth(0, 0.3, v) + 0.002 * sin(t * 17 + 1.6 * sin(a + q)) * smooth(0.4, 0.7, v) * smooth(1, 0.8, v), hem = thick * smooth(1 - cuff - 0.02, 1 - cuff, v) * (0.75 + 0.25 * sin(v * 9)); return [t, a * q, T(m, 1) * k + fold + hem, T(m, 2) * k + fold + hem, T(m, 3) * k]; };
    const bind = (_, u, v) => { const t = lerp(from, to, v), f = 0.42 * smooth(0.8, 1.05, t), c = smooth(0.12, -0.12, t); return { [`fore${s}`]: f, [`arm${s}`]: (1 - f) * (1 - c * 0.75), [`clav${s}`]: (1 - f) * c * 0.45, chest: (1 - f) * c * 0.3 }; };
    put(part, sheet(36, 22, (u, v) => armAt(s, ...place(u, v)), bind, { turn: thick * 0.8, ends: [0, 1, 0, 0], q: (u, v) => drawnArm(s, ...place(u, v)) }), { box: D.boxes[`over${s}`], dye });
  }
}

/** Breaking waves along a hem as silver lines (BODY.vines). from, to: shares of the box where the band begins and ends; count: waves around */
export function waves(box, from, to, count, size = 6) {
  const h = to - from, l = [], line = (pts, s = size) => l.push({ box, line: pts.map(([u, v]) => [Math.min(0.999, Math.max(0.001, u)), v]), size: s, plain: true });
  line([[0, to], [1, to]]); line([[0, to + 0.035], [1, to + 0.035]], Math.max(2, size - 2));
  for (let i = 0; i < count; i++) {
    const w = 1 / count, x = i * w, tall = i % 2 ? 0.78 : 1, P = (a, b) => [x + a * w, to - 0.02 - b * h * tall];
    line([P(0, 0.1), P(0.15, 0.2), P(0.3, 0.45), P(0.45, 0.75), P(0.6, 0.93), P(0.76, 0.98), P(0.9, 0.88), P(0.96, 0.7), P(0.92, 0.54), P(0.82, 0.48), P(0.74, 0.56), P(0.77, 0.68), P(0.84, 0.68)]);
    line([P(0.12, 0.05), P(0.3, 0.25), P(0.46, 0.5), P(0.58, 0.64), P(0.68, 0.7)], size - 2);
    line([P(0.35, 0.04), P(0.5, 0.2), P(0.66, 0.3), P(0.84, 0.28), P(1.0, 0.12)], size - 1);
  }
  return l;
}
