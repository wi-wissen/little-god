// Hair beyond the painted volume: long locks that fall over back and shoulders, the tail of a beard, tassels, a knot of hair with its cord. The colour comes from the body sheet, so every lock lies where it is drawn.
import { add, clamp, cross, smooth, sub, unit } from './mesh.mjs';
import { curve, table } from './sculpt.mjs';

/** Turns the triangles outwards, seen from the middle of the surface around each point (n points a ring). */
const outwards = (m, n) => { let s = 0; for (const [a, b, c] of m.tri) { const r = Math.floor(a / n) * n, o = [0, 1, 2].map((q) => { let t = 0; for (let i = 0; i < n; i++) t += m.p[Math.min(m.p.length - 1, r + i)][q]; return t / n; }), f = cross(sub(m.p[b], m.p[a]), sub(m.p[c], m.p[a])), d = sub(m.p[a], o); s += f[0] * d[0] + f[1] * d[1] + f[2] * d[2]; } if (s < 0) m.tri = m.tri.map(([a, b, c]) => [a, c, b]); return m; };
const { abs, cos, min, PI, round, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} kit
 * @param {{ list: { way: number[][], wide: number, tips?: number, thick?: number, wave?: number, waves?: number, seed?: number }[], bone?: string, hang?: [number, number], part?: string, box?: string, dye?: string, rows?: number, kind?: string }} o
 * way: points [x front view, y, z side view] in points of the sheet; wide: full width in points; tips: width at the end as a share; thick: metres; wave: how far it swings (points), waves: how often;
 * slice, slices: which strip of the box it uses, out of how many (locks that come later in the same box borrow the colour of the first ones);
 * bone: what the upper end hangs on; hang: heights in points between which it passes over to the chest
 */
export function locks(kit, { list, bone = 'head', hang, part = 'locks', box = 'locks', dye = 'locks', rows = 12, slices = list.length, kind = 'crest' }) {
  const { put, sheet, D, X, Y, Z, k } = kit, [bx, by, bw, bh] = D.boxes[box], bind = (p) => { const t = hang ? smooth(Y(hang[0]), Y(hang[1]), p[1]) : 0; return t ? { [bone]: 1 - t, chest: t } : { [bone]: 1 }; };
  list.forEach(({ way, wide, tips = 0.12, thick = 0.007, wave = 0, waves = 3, seed = 0, out, slice }, i) => {
    const c = curve(way.map(([x, y, z]) => [X(x), Y(y), Z(z)]), 6), at = (t) => { const f = clamp(t) * (c.length - 1), j = min(c.length - 2, f | 0); return c[j].map((a, q) => lerp(a, c[j + 1][q], f - j)); };
    const frame = (t) => { const T = unit(sub(at(t + 0.03), at(t - 0.03))), p = at(t), o = out ?? unit([p[0], 0, p[2] - 0.02]), S = unit(cross(T, o)); return [p, S, unit(cross(S, T))]; };
    const m = sheet(6, rows, (u, v) => { const [p, S, N] = frame(v), a = u * 2 * PI, w = wide * k / 2 * lerp(1, tips, smooth(0.45, 1, v) ** 1.4) * (0.8 + 0.2 * smooth(0, 0.15, v)), s = sin(v * waves * 2 * PI + seed) * wave * k * smooth(0, 0.2, v), r = abs(cos(a)) ** 0.8 * Math.sign(cos(a)), g = thick * (1 - 0.6 * v) * (sin(a) + 0.18 * sin(3 * a)); return add(add(p, S, r * w + s), N, g); }, bind);
    const m2 = { ...m, uv: m.uv.map(([u, v]) => [0.5 + 0.48 * -cos(u * PI), v]) }; put(part, outwards(m2, 7), { box: [bx + bw * (slice ?? i) / slices, by, bw / slices - 3, bh], dye, kind, loose: (p, q) => 0.6 * smooth(0.3, 1, (q / 7 | 0) / rows) });
  });
}

/** Curtain of overlapping locks down the back. half, back: outline by height in points (half width, back edge in the side view); round: how far the sides come forwards in points; from, to: heights; count: locks per layer. */
export function fall(kit, { half, back, round: deep, from, to, count = 9, layers = 2, wave = 3, waves = 3, lay = 3, ...o }) {
  const H = (y) => table(half, y), B = (y) => table(back, y), R = (y) => table(deep, y), M = kit.D.front, list = [];
  for (let l = 0; l < layers; l++) for (let i = 0; i < count; i++) { const s = ((i + 0.5 + (l ? 0 : 0.35)) / count) * 2 - 1, end = to - (to - from) * (0.34 * abs(s) ** 1.6 + 0.10 * abs(sin(i * 2.7 + l * 1.3))) - l * 0; const way = Array.from({ length: 7 }, (_, j) => { const y = lerp(from, end, j / 6); return [M - s * H(y), y, B(y) + s * s * R(y) + (l ? 0 : lay)]; }); list.push({ way, wide: H(lerp(from, end, 0.35)) * 2 / count * 1.75, wave, waves, seed: i * 1.9 + l * 2.3, tips: 0.1, thick: 0.009 }); }
  locks(kit, { list, ...o });
}

/**
 * Long loose hair as one closed piece down the back and around the neck, with waves; its colour comes from the drawing, so there are no single strips.
 * @param {object} kit @param {{ half: number[][], back: number[][], round: number[][], reach: number[][], from: number, to: number[][], hang: [number, number], locks?: number, deep?: number, waves?: number, box?: string, dye?: string, part?: string }} o
 * half, back, round: by height in points: half width, back edge in the side view, how far the sides come forwards; reach: [height, degrees from the back] where it ends beside the neck; to: [[0 middle of the back … 1 edge, height], …] lower end;
 * hang: heights between which it passes from the head over to the chest; locks: waves across, deep: metres of the relief, waves: how often they swing
 */
export function curtain(kit, { half, back, round: deepness, reach, from, to, hang, locks: n = 9, deep = 0.006, waves = 2.2, box = 'locksF', dye = 'locksF', part = 'locks' }) {
  const { put, sheet, D, Y, Z, k, tableY } = kit, soft = 0.012, H = tableY(half, (v) => v * k, soft), B = tableY(back, Z, soft), R = tableY(deepness, (v) => v * k, soft), A = tableY(reach, (v) => v * PI / 180, soft), bind = (p) => { const t = smooth(Y(hang[0]), Y(hang[1]), p[1]); return { head: 1 - t, chest: t }; };
  const m = sheet(60, 24, (u, v) => {
    const s = u * 2 - 1, y = Y(lerp(from, table(to, abs(s)) - 9 * abs(sin(s * n * PI * 0.5 + 0.6)) , v)), a = s * A(y), f = s * n / 2 + 0.22 * sin(v * waves * 2 * PI + 1.7 * s) + 0.1 * sin(v * 9 + 5 * s), w = smooth(0, 0.12, v), rim = smooth(0, 0.08, min(u, 1 - u)), g = deep * w * (1.5 * abs(sin(f * PI)) ** 0.6 - 0.9) * rim + 0.0014 * w * sin(f * PI * 5) - 0.014 * (1 - rim) - 0.012 * smooth(0.12, 0, v);
    return [sin(a) * (H(y) + g), y, B(y) + R(y) * (1 - cos(a)) - cos(a) * g];
  }, bind, { turn: 0.006, ends: [1, 1, 1, 1] });
  let out = 0; m.p.slice(0, 61 * 25).forEach((p, i) => { out += m.n[i][0] * p[0] + m.n[i][2] * (p[2] - 0.03); }); if (out < 0) { m.tri = m.tri.map(([a, b, c]) => [a, c, b]); m.n = m.n.map((q) => q.map((x) => -x)); }
  put(part, m, { box: D.boxes[box], dye, kind: 'crest', loose: (p) => 0.3 * smooth(Y(hang[0]), Y(to[0][1]), p[1]) });
}

/** Knot of hair: at [x, y, z] in points, r: [half width, half height, half depth] in points, turn: tilt of its axis in radians; tie: { r, wide } cord at its foot, way: [x, y, z] direction from the foot to the knot. */
export function bun(kit, { at, r, swirl = 7, deep = 0.0022, tie, box = 'bun', dye = 'locks', part = 'bun', tieBox = 'tie', tieDye = 'tie', tiePart = part, bone = 'head' }) {
  const { put, sheet, D, X, Y, Z, k } = kit, c = [X(at[0]), Y(at[1]), Z(at[2])], bind = () => ({ [bone]: 1 });
  put(part, outwards(sheet(28, 14, (u, v) => { const a = u * 2 * PI, b = v * PI, g = 1 + deep / (r[0] * k) * sin(a * swirl + v * 7) * sin(b); return [c[0] + sin(b) * cos(a) * r[0] * k * g, c[1] + cos(b) * r[1] * k * g, c[2] + sin(b) * sin(a) * r[2] * k * g]; }, bind), 29), { box: D.boxes[box], dye, kind: 'crest' });
  if (tie) { const w = unit([tie.way[0], tie.way[1], tie.way[2]]), e = unit(cross(w, abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), f = cross(w, e), o = [X(tie.at[0]), Y(tie.at[1]), Z(tie.at[2])]; put(tiePart, outwards(sheet(28, 6, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, q = tie.r * k + cos(b) * 0.004; return add(add(add(o, e, cos(a) * q), f, sin(a) * q), w, sin(b) * tie.wide * k / 2); }, bind), 29), { box: D.boxes[tieBox], dye: tieDye, kind: 'leather' }); }
}

/**
 * One plait along a free line: three strands around each other, a cord and a loose, pointed tuft.
 * @param {object} kit @param {{ way: number[][], wide: [number, number], tie: number, turns: number, hang?: [number, number], out?: number[][], deep?: number, tuft?: number, box?: string, dye?: string, part?: string, tieBox?: string, tieDye?: string, tiePart?: string, rows?: number, ring?: [number, number] }} o ring: [how much wider than usual, half length as share of the way] of the cord
 * way: points [x front view, y, z side view] in points; wide: half width at the upper end and at the cord (points); tie: where the cord sits (0 … 1); turns: whole turns of a strand up to the cord; hang: heights between which it passes from the head to the chest;
 * out: [[t, x, y, z], …] direction the flat side looks to; deep: depth ÷ width; tuft: how much thicker the loose end swells
 */
export function plait(kit, { way, wide: [w0, w1], tie, turns, hang, out = [[0, 0, 0, -1]], deep = 0.6, tuft = 1.05, box = 'hairPlait', dye = 'plait', part = 'tress', tieBox = 'tie', tieDye = 'tie', tiePart = 'tassel', rows = 54, ring = [1, 0.014] }) {
  const { put, sheet, D, X, Y, Z, k } = kit, c = curve(way.map(([x, y, z]) => [X(x), Y(y), Z(z)]), 8), at = (t) => { const f = t * (c.length - 1), j = Math.max(0, min(c.length - 2, Math.floor(f))); return c[j].map((a, q) => lerp(a, c[j + 1][q], f - j)); };
  const bind = (p, u, v) => { const t = hang ? smooth(Y(hang[0]), Y(hang[1]), p[1]) : 1; return { head: 1 - t, chest: t }; }, look = (t) => unit([1, 2, 3].map((q) => table(out.map((l) => [l[0], l[q]]), t))), size = (t) => lerp(w0, w1, clamp(t / tie)) * k;
  const frame = (t) => { const T = unit(sub(at(min(1, t + 0.02)), at(Math.max(0, t - 0.02)))), S = unit(cross(T, look(t))); return [at(t), S, unit(cross(S, T))]; };
  /** Tube along centre(t); r(t, a): [half width, half depth]. */
  const tube = (from, to, n, cols, centre, r, o) => { const m = sheet(cols, n, (u, v) => { const t = lerp(from, to, v), [, S, N] = frame(t), a = u * 2 * PI, [rx, rz] = r(t, a), q = centre(t), T = unit(sub(centre(t + 0.003), centre(t - 0.003))), x = unit(sub(S, T.map((e) => e * (S[0] * T[0] + S[1] * T[1] + S[2] * T[2])))), z = unit(cross(x, T)), s = z[0] * N[0] + z[1] * N[1] + z[2] * N[2] < 0 ? -1 : 1; return add(add(q, x, cos(a) * rx), z, sin(a) * rz * s); }, bind); put(part, outwards(m, cols + 1), { box: D.boxes[box], dye, kind: 'crest', ...o }); };
  for (let j = 0; j < 3; j++) { const f = (t) => 2 * PI * (turns * t / tie + j / 3); tube(0.001, tie, rows, 10, (t) => { const [p, S, N] = frame(clamp(t)), w = size(t), a = f(t); return add(add(p, S, w * 0.5 * sin(a)), N, w * deep * 0.52 * sin(2 * a)); }, (t) => { const w = size(t); return [w * 0.56, w * 0.5 * (0.7 + 0.3 * deep)]; }); }
  tube(tie, 1, 16, 12, (t) => frame(clamp(t))[0], (t, a) => { const v = (t - tie) / (1 - tie), w = w1 * k * tuft * (0.6 + 0.5 * sin(PI * min(1, v * 1.3))) * (0.04 + 0.96 * Math.sqrt(Math.max(0, 1 - v ** 3))) * (1 + 0.07 * sin(a * 6 + v * 3)); return [w, w * 0.8]; });
  put(tiePart, outwards(sheet(12, 4, (u, v) => { const t = lerp(tie - ring[1], tie + ring[1], v), [p, S, N] = frame(t), a = u * 2 * PI, w = w1 * k * ring[0] * (0.7 + 0.14 * sin(PI * v)); return add(add(p, S, cos(a) * w), N, sin(a) * w * 0.8); }, bind), 13), { box: D.boxes[tieBox], dye: tieDye, kind: 'leather' });
}

/**
 * Hair gathered at the nape: thick strands side by side that come out from under the hair of the head and run together into the start of a plait.
 * @param {object} kit @param {{ list: { way: number[][], wide: [number, number] }[], hang: [number, number], middle: [number, number], flat?: number, box?: string, dye?: string, part?: string }} o
 * way: points [x front view, y, z side view] in points; wide: half width at the upper end and at the plait (points); hang: as in the plait it runs into; middle: [x, z] of the neck, the strands lie flat around it; flat: depth ÷ width
 */
export function gather(kit, { list, hang, middle, flat = 0.6, box = 'hairPlait', dye = 'plait', part = 'tress' }) {
  const { put, sheet, D, X, Y, Z, k } = kit, [bx, by, bw, bh] = D.boxes[box], bind = (p) => { const t = smooth(Y(hang[0]), Y(hang[1]), p[1]); return { head: 1 - t, chest: t }; };
  list.forEach(({ way, wide: [w0, w1] }, i) => {
    const c = curve(way.map(([x, y, z]) => [X(x), Y(y), Z(z)]), 8), at = (t) => { const f = clamp(t) * (c.length - 1), j = min(c.length - 2, Math.floor(f)); return c[j].map((a, q) => lerp(a, c[j + 1][q], f - j)); };
    const m = sheet(9, 12, (u, v) => { const p = at(v), T = unit(sub(at(v + 0.04), at(v - 0.04))), o = unit([p[0] - X(middle[0]), 0, p[2] - Z(middle[1])]), S = unit(cross(T, o)), N = unit(cross(S, T)), a = u * 2 * PI, w = lerp(w0, w1, v) * k; return add(add(p, S, cos(a) * w), N, sin(a) * w * flat); }, bind);
    const share = 0.4, from = (i * 0.37) % 1 * (1 - share); put(part, outwards(m, 10), { box: [bx + bw * from, by, bw * share, bh], dye, kind: 'crest' });
  });
}
