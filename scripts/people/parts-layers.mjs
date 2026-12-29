// Layers of cloth over shoulders and arms (cape, shawl, coat halves) with threads along the hem, a fur collar with real locks, a hanging stole, and small metal: beads around a plait, round earrings.
import { add, clamp, cross, normals, smooth, sub, unit } from './mesh.mjs';
import { along } from './sculpt.mjs';

const { abs, cos, exp, hypot, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, E = 0.93, DEG = PI / 180;
/** Value of a table [[place, value], …], soft between the entries. */
const soft = (l, u) => { let i = 1; while (i < l.length - 1 && l[i][0] < u) i++; const [a, b] = [l[i - 1], l[i]], t = clamp((u - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], t * t * (3 - 2 * t) * 0.5 + t * 0.5); };
const shares = ([x, y, w, h], [u0, u1, v0, v1]) => [x + w * u0, y + h * v0, w * (u1 - u0), h * (v1 - v0)];

/** Outline of the sheet as a surface: point at an angle (0 = front, a quarter turn = her left), height and distance outwards. */
function outline({ k, Z, tableY }, o) {
  const H = tableY(o.half, (v) => v * k, 0.015), B = tableY(o.back, Z, 0.015), F = tableY(o.front, Z, 0.015);
  return (a, y, m) => { const s = sin(a), c = cos(a), h = H(y), b = B(y), f = F(y), d = (f - b) / 2, l = hypot(s * d, c * h) || 1; return [sign(s) * abs(s) ** E * h + s * d / l * m, y, (b + f) / 2 + sign(c) * abs(c) ** E * d + c * h / l * m]; };
}
/** Hangs from the shoulders; what lies on the arm goes along with it. from, to: metres from the middle */
const hang = ({ waist, hip }, arm, [from, to] = [0.12, 0.27]) => (p) => { const t = smooth(waist - 0.3, waist + 0.2, p[1]), q = arm * smooth(from, to, abs(p[0])), s = p[0] > 0 ? 'L' : 'R', low = smooth(hip, hip - 0.5, p[1]) * 0.35; return { chest: (0.4 + 0.6 * t) * (1 - q), spine: 0.3 * (1 - t) * (1 - q), hips: (0.3 - low * 0.3) * (1 - t) * (1 - q), [`leg${s}`]: low * 0.3 * (1 - t) * (1 - q), [`clav${s}`]: q * 0.3, [`arm${s}`]: q * 0.7 }; };

/**
 * One layer of cloth around the person. Points of the body sheet, angles in degrees from the front (hem and top are the same on both sides).
 * @param {object} kit
 * @param {{ half: number[][], back: number[][], front: number[][], span: [number, number], top: number[][], hem: number[][], off?: number, folds?: number, count?: number, arm?: number, reach?: [number, number], both?: boolean, fringe?: { long: number, u: [number, number] }, part: string, dye?: string, box: string | [string, string], cols?: number, rows?: number }} o
 * span: from angle to angle; lead: [[share of the height, degrees], …] by how much the front edge starts later there; both: the same piece again on the other side (boxes: her left, her right); arm: share that goes along with the arms; fringe: threads below the hem, u: part of the box `fringe` they take
 */
export function layer(kit, o) {
  const { D, k, Y, put, sheet } = kit, { span, top, hem, off = 0, folds = 0.006, count = 9, seed = 0, arm = 0, both, fringe, lead, part, dye = part, cols = 120, rows = 20 } = o, S = outline(kit, o), bind = hang(kit, arm, o.reach), y0 = Y(top[0][1]);
  for (const q of both ? [1, -1] : [1]) {
    const [a0, a1] = q > 0 ? span : [-span[1], -span[0]], box = Array.isArray(o.box) ? o.box[q > 0 ? 0 : 1] : o.box;
    const at = (u, v) => { const c = lead ? soft(lead, v) : 0, d = q > 0 ? lerp(a0 + c, a1, u) : lerp(a0, a1 - c, u), g = abs(((d + 180) % 360 + 360) % 360 - 180), a = d * DEG, rim = smooth(0.04, 0, Math.min(u, 1 - u)); const y = lerp(Y(soft(top, g)), Y(soft(hem, g)), v); return S(a, y, off + folds * smooth(0, 0.8, v) * (1 - 0.6 * rim) * (0.6 * sin(a * count + seed + 0.9 * sin(v * 3)) + 0.4 * sin(a * count * 1.7 + 2 + seed))); };
    put(part, sheet(cols, rows, at, bind, { turn: 0.005, ends: [0, 1, a1 - a0 < 359 ? 1 : 0, a1 - a0 < 359 ? 1 : 0] }), { box: D.boxes[box], dye, kind: o.kind ?? 'wool', loose: (p) => 0.7 * clamp((y0 - p[1]) / 0.9) ** 1.5 });
    if (fringe) { const [f0, f1] = both ? (q > 0 ? [fringe.u[0], (fringe.u[0] + fringe.u[1]) / 2] : [(fringe.u[0] + fringe.u[1]) / 2, fringe.u[1]]) : fringe.u; put('fringe', sheet(cols, 2, (u, v) => { const p = at(u, 1), n = unit([p[0], 0, p[2]]); return add([p[0], p[1] + 0.006 - v * fringe.long * k, p[2]], n, 0.0035 * sin(u * cols * 0.9) * v + 0.002); }, (p, u) => bind(at(u, 1))), { box: shares(D.boxes.fringe, [f0, f1, 0, 1]), dye: 'fringe', kind: 'cord', loose: (p) => 0.7 * clamp((y0 - p[1]) / 0.9) ** 1.5 + 0.1 }); }
  }
}

/**
 * Fur collar around neck and shoulders: a calm surface and rows of pointed locks on it that carry the same picture.
 * @param {object} kit @param {{ half: number[][], back: number[][], front: number[][], top: number[][], edge: number[][], start?: number, off?: number, locks?: [number, number], long?: number, arm?: number, box?: string }} o top, edge: heights by angle in degrees; start: half opening in front in degrees; long: metres
 */
export function fur(kit, o) {
  const { D, Y, put, sheet } = kit, { top, edge, start = 2, off = 0.006, locks: [rows, cols] = [10, 76], long = 0.036, arm = 0.5, box = 'fur', dye = 'fur' } = o, S = outline(kit, o), bind = hang(kit, arm), rnd = (i) => { const x = sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
  const at = (u, v, m = 0) => { const d = lerp(start, 360 - start, u), g = d > 180 ? 360 - d : d, y = lerp(Y(soft(top, g)), Y(soft(edge, g)), v); return S(d * DEG, y, off + 0.012 * sin(PI * clamp(v)) ** 0.6 + 0.004 * sin(u * 61 + 3 * sin(v * 9)) * smooth(0, 0.3, v) + m); };
  put('fur', sheet(120, 14, (u, v) => at(u, v), bind, { turn: 0.01, ends: [1, 1, 0, 0] }), { box: D.boxes[box], dye, kind: 'wool' });
  const m = { p: [], n: [], w: [], uv: [], tri: [] }; let id = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const u = clamp((i + 0.5 * (j % 2) + 0.9 * rnd(id) - 0.4) / cols, 0.004, 0.996), v = clamp((j + rnd(id + 0.3)) / rows * 0.97), l = long * (0.7 + 0.6 * rnd(id + 0.6)), w = 0.0065 + 0.004 * rnd(id + 0.1), a = at(u, v), out = unit([a[0], 0.02, a[2] - 0.01]), b = at(u, v + 0.08), T = unit(add(sub(b, a), [(rnd(id + 0.7) - 0.5) * 0.012, -0.004, (rnd(id + 0.8) - 0.5) * 0.012])), X = unit([out[2], 0, -out[0]]), base = m.p.length, bone = bind(a), rise = 0.006 + 0.008 * rnd(id + 0.2), v1 = clamp(v + 0.1 + 0.06 * rnd(id + 0.5), 0, 0.97); id++;
    for (const [t, half, lift] of [[0, 0.7, -0.002], [0.5, 1, 0.7], [1, 0, 1]]) for (const s of half ? [-1, 1] : [0]) { m.p.push(add(add(add(a, T, t * l), X, s * w * half), out, lift * rise)); m.n.push(unit(add(add(out, X, s * 0.7), T, -0.25 + 0.5 * t))); m.w.push(bone); m.uv.push([clamp(u + (s * w * half) / 1.1, 0.002, 0.998), lerp(v, v1, t)]); }
    m.tri.push([base, base + 2, base + 1], [base + 1, base + 2, base + 3], [base + 2, base + 4, base + 3]);
  }
  put('locks', m, { box: D.boxes[box], dye, kind: 'wool', loose: () => 0.12 });
  kit.cowlZ = (x, y) => { let z = 0; for (let i = -30; i <= 30; i++) { const p = S(i * 1.5 * DEG, y, off + 0.012); if (abs(p[0] - x) < 0.006) z = Math.max(z, p[2]); } return z || S(0, y, off + 0.012)[2]; };
}

/** Long flat cloth hanging before everything else. left, right, z: tables by height (front view, front view, side view), to: hem; fringe as in `layer`; tilt: how much lower the hem is on her left (points) */
export function stole(kit, { left, right, z, from, to, fringe, off = 0, tilt = 0, box = 'stole', dye = 'stole' }) {
  const { D, X, Y, Z, k, tableY, put, sheet, hung, waist } = kit, L = tableY(left, X), R = tableY(right, X), F = tableY(z, Z, 0.01), bind = (p) => { const t = smooth(waist - 0.05, waist + 0.2, p[1]), h = hung(p); return Object.fromEntries([['chest', t], ...Object.entries(h).map(([b, w]) => [b, w * (1 - t)])]); };
  const at = (u, v) => { const y = lerp(Y(from), Y(to + tilt * (u - 0.5)), v), x = lerp(L(y), R(y), u), e = 2 * u - 1; return [x, y, F(y) + off - 0.012 * e * e * smooth(0, 0.3, v) - 0.02 * e * e * smooth(0.3, 0, v) + 0.0035 * sin(u * 13 + 1) * smooth(0, 0.4, v)]; }, loose = (p) => 0.8 * clamp((Y(from) - p[1]) / 0.6) ** 1.5;
  put('stole', sheet(26, 26, at, bind, { turn: 0.004, ends: [0, 1, 1, 1] }), { box: D.boxes[box], dye, kind: 'linen', loose });
  if (fringe) put('fringe', sheet(26, 2, (u, v) => { const p = at(u, 1); return [p[0] + 0.02 * (u - 0.5) * v, p[1] + 0.005 - v * fringe.long * k, p[2] + 0.003]; }, bind), { box: shares(D.boxes.fringe, [...fringe.u, 0, 1]), dye: 'fringe', kind: 'cord', loose });
}

/** Rings and beads around a plait. way: its line on her left (metres), at: [share of the way, half length, radius] … (metres); the weights are those of braid.mjs */
export function rings({ D, put, sheet }, { way, at, box = 'gold', dye = 'gold' }) {
  for (const s of [1, -1]) for (const [t, half, r] of at) { const h = 0.7 * smooth(0.12, 0.6, t), c = along(way, t), d = unit(sub(along(way, t + 0.02), along(way, t - 0.02))), A = unit([d[1], -d[0], 0]), N = [d[1] * A[2] - d[2] * A[1], d[2] * A[0] - d[0] * A[2], d[0] * A[1] - d[1] * A[0]], rows = 10;
    const m = sheet(16, rows, (u, v) => { const a = u * 2 * PI, e = 2 * v - 1, q = r * (v === 0 || v === 1 ? 0.55 : 0.9 + 0.12 * cos(e * 9)), p = add(add(add(c, d, e * half), A, sin(a) * q), N, cos(a) * q); return [p[0] * s, p[1], p[2]]; }, () => ({ head: 1 - h, neck: h * 0.35, chest: h * 0.65 })); put('gold', m, { box: D.boxes[box], dye, kind: 'leather' }); }
}

/** Round earrings with a flower: at = middle of the disc on her left (metres), r radius, hook: height of the lobe above it */
export function discs({ D, put, sheet }, { at: [x, y, z], r, hook, turn = 0.75, petals = 8, box = 'gold', dye = 'gold' }) {
  for (const s of [1, -1]) {
    const n = [sin(turn) * s, 0, cos(turn)], e = [cos(turn), 0, -sin(turn) * s], bone = () => ({ head: 1 }), m = sheet(48, 14, (u, v) => { const a = u * 2 * PI, q = v < 0.5 ? v * 2 : 1, up = v > 0.5 ? lerp(0.0016, -0.0016, (v - 0.5) * 2) : 0.0014 + 0.0012 * exp(-(((q - 0.94) / 0.06) ** 2)) + 0.0011 * Math.max(0, cos(a * petals)) ** 2 * smooth(0.12, 0.3, q) * smooth(0.86, 0.7, q) + 0.0014 * smooth(0.2, 0.1, q); return add(add([s * x, y + cos(a) * q * r, z], e, sin(a) * q * r), n, up); }, bone);
    { let vol = 0; for (const t of m.tri.slice(0, 200)) { const [a, b, d] = t.map((v) => m.p[v]), f = sub(b, a), g = sub(d, a); vol += (f[1] * g[2] - f[2] * g[1]) * n[0] + (f[0] * g[1] - f[1] * g[0]) * n[2]; } if (vol < 0) m.tri.forEach((t) => t.reverse()); m.n = normals(m.p, m.tri); }
    put('gold', m, { box: D.boxes[box], dye, kind: 'leather' });
    put('gold', sheet(6, 14, (u, v) => { const b = v * 2 * PI, a = u * 2 * PI, R = (hook - r) / 2 + 0.001, q = R + cos(a) * 0.0011; return [s * x + sin(a) * 0.0011, y + r + R + cos(b) * q, z + sin(b) * q * 0.6]; }, bone), { box: D.boxes[box], dye, kind: 'leather' });
  }
}

/**
 * Wide sleeve that hangs open below the wrist, over the narrow one. top, low: upper and lower outline of her left sleeve in the front view from the shoulder to the opening, in equal shares of the way;
 * deep: [share, half depth in points], to: how far along the arm (2 = wrist)
 */
export function bell({ D, G, k, X, Y, Z, put, sheet, arms }, { top, low, deep, from = -0.05, to = 1.95, box = ['bellL', 'bellR'], dye = 'bell' }) {
  const table = (l, t) => { let i = 1; while (i < l.length - 1 && l[i][0] < t) i++; return lerp(l[i - 1][1], l[i][1], clamp((t - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); }, [p0, p1, p2] = G.arm;
  for (const s of ['L', 'R']) {
    const { a, e, u: ax, f, lu, lf, q } = arms[s], way = (g, h) => unit([(h[0] - g[0]) * q, g[1] - h[1], 0]), turns = [[way(p0, p1), ax], [way(p1, p2), f]].map(([from, dir]) => { const w = cross(from, dir), c = from.reduce((x, y, i) => x + y * dir[i], 0); return (o) => { const g = cross(w, o); return add(add(o, g), cross(w, g), 1 / (1 + c)); }; }); // the drawn sleeve turns with each half of the arm into the pose of the base body
    const real = (p, t) => { const d = t <= 1 ? [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)] : [lerp(p1[0], p2[0], t - 1), lerp(p1[1], p2[1], t - 1)], r = t <= 1 ? add(a, ax, t * lu) : add(e, f, (t - 1) * lf), o = sub(p, [X(d[0]) * q, Y(d[1]), Z(G.sleeve.mid)]), n = smooth(0.75, 1.25, t), A = turns[0](o), B = turns[1](o); return add(r, A.map((x, i) => lerp(x, B[i], n))); };
    const drawn = (u, v) => { const w = u * 2 * PI + PI, A = along(top, v), B = along(low, v), c = cos(w), h = 0.5 - 0.5 * c, x = lerp(A[0], B[0], h), y = lerp(A[1], B[1], h), g = table(deep, v) * k * abs(sin(w)) ** 0.8 * (0.75 + 0.35 * h), wave = 0.005 * smooth(0.25, 1, v) * sin(w * 3 + v * 6 + q); return [X(x) * q, Y(y), Z(G.sleeve.mid) + sign(sin(w)) * g + wave]; }, t = (v) => lerp(from, to, v);
    const bind = (p, u, v) => { const n = smooth(0.75, 1.25, t(v)), c = smooth(0.15, -0.1, t(v)); return { [`fore${s}`]: n, [`arm${s}`]: (1 - n) * (1 - 0.7 * c), [`clav${s}`]: (1 - n) * c * 0.4, chest: (1 - n) * c * 0.3 }; };
    const m = sheet(44, 30, (u, v) => real(drawn(u, v), t(v)), bind, { turn: 0.006, q: drawn }); put('bell', m, { box: D.boxes[box[q > 0 ? 0 : 1]], dye, kind: 'linen', loose: (p, i) => 0.25 * m.uv[i][1] ** 2 });
  }
}

/** Rods with a ball at their first end: hair pin, brushes, a cord with a bead. list: { from, to: points in metres, r, ball?: radius, tip?: radius at the other end, bone, dye } */
export function sticks({ D, put, sheet }, { list, box = 'gold' }) {
  for (const { from, to, r, ball = 0, tip = r, bone = 'head', dye = 'gold', part = 'gold', place = box, brush = null } of list) {
    if (brush) { // a head of bristles beyond `from`: full belly, fine point a little to the side, a ferrule at its foot
      const [long, wide] = brush, up = unit(sub(from, to)), out = [1, 0, 0], fore = [0, 0, 1], shape = [[-0.16, r], [-0.14, r * 1.5], [0, r * 1.5], [0.02, r * 1.25], [0.2, wide * 0.9], [0.38, wide], [0.58, wide * 0.8], [0.78, wide * 0.45], [0.92, wide * 0.18], [1, 0.0002]];
      const hair = dye === 'ink' ? 'wood' : 'ink';
      for (const [a, b, d] of [[0, 3, 'gold'], [3, 9, hair]]) put(part, sheet(12, b - a, (u, v) => { const [t, q] = shape[a + Math.round(v * (b - a))], w = u * 2 * PI, e = d === hair ? q * (1 + 0.1 * cos(w * 6)) : q; return add(add(add(from, up, t * long), out, sin(w) * e + 0.1 * long * Math.max(0, t) ** 2), fore, cos(w) * e); }, () => ({ [bone]: 1 }), { flip: true }), { box: D.boxes[d], dye: d, kind: 'leather' });
    }
    const l = sub(to, from), n = hypot(...l), d = l.map((x) => x / n), A = unit(abs(d[1]) > 0.8 ? [d[1], -d[0], 0] : [d[2], 0, -d[0]]), N = [d[1] * A[2] - d[2] * A[1], d[2] * A[0] - d[0] * A[2], d[0] * A[1] - d[1] * A[0]], rows = 20;
    put(part, sheet(12, rows, (u, v) => { const a = u * 2 * PI, s = ball ? (v < 0.6 ? -ball * cos(v / 0.6 * PI * 0.9) : lerp(ball * 0.95, n, (v - 0.6) / 0.4)) : v * n, q = v === 0 || v === 1 ? 0.0002 : ball && v < 0.6 ? Math.max(ball * sin(v / 0.6 * PI * 0.9), v > 0.3 ? r : 0) : lerp(r, tip, s / n); return add(add(add(from, d, s), A, sin(a) * q), N, cos(a) * q); }, () => ({ [bone]: 1 })), { box: D.boxes[place], dye, kind: 'leather' });
  }
}
