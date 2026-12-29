// Armour for trunk and shoulders: breastplate (one plate, upright lames or rows of lamellae), layered shoulder pieces, round brooches and bosses; and the tools all hard parts share.
// Hard means: every plate hangs on fixed shares of bones (the same for all its points), so it moves as a whole and never bends like cloth.
import { add, caster, clamp, cross, smooth, sub, unit } from './mesh.mjs';

const { abs, atan2, cos, exp, floor, hypot, max, min, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, DEG = PI / 180;
/** Value of a table [[x, value], …], soft between the entries. */
export const soft = (l, x) => { if (l.length < 2 || x <= l[0][0]) return l[0][1]; let i = 1; while (i < l.length - 1 && l[i][0] < x) i++; const [a, b] = [l[i - 1], l[i]], t = clamp((x - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], t * t * (3 - 2 * t) * 0.5 + t * 0.5); };
/** Every point on the same bones. */
export const rigid = (w) => { const b = typeof w === 'string' ? { [w]: 1 } : w; return () => ({ ...b }); };

/** Grid surface that looks away from `centre` whichever way it was wound; turn: thickness, ends as in kit.sheet. */
export function shell({ sheet }, cols, rows, at, bind, { centre, ...o } = {}) {
  const m = sheet(cols, rows, at, bind, { ...o, flip: false }); let s = 0, c = centre;
  if (!c) { c = [0, 0, 0]; for (const p of m.p) for (const i of [0, 1, 2]) c[i] += p[i] / m.p.length; }
  for (let i = 0; i < (cols + 1) * (rows + 1); i++) { const d = sub(m.p[i], c); s += m.n[i][0] * d[0] + m.n[i][1] * d[1] + m.n[i][2] * d[2]; }
  return s >= 0 ? m : sheet(cols, rows, at, bind, { ...o, flip: true });
}
const base = (n) => { const x = unit(cross(abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)); return [x, cross(n, x)]; };

/** Rivets: list of { p: point, n: outwards, r: radius in metres, bind }. 18 triangles each. */
export function rivets({ put, D }, list, { part = 'metal', box = 'metal', dye = 'metal', kind = 'metal' } = {}) {
  const m = { p: [], n: [], w: [], uv: [], tri: [] };
  for (const { p, n, r, bind } of list) {
    const [x, y] = base(n), o = m.p.length, put1 = (q, h, a) => { const d = add(add([0, 0, 0], x, cos(a) * q), y, sin(a) * q); m.p.push(add(add(p, d, r), n, h * r)); m.n.push(unit(add(d, n, 0.35 + h))); m.w.push({ ...bind }); m.uv.push([0.5 + d[0] * 0.4, 0.5 + d[1] * 0.4]); };
    put1(0, 0.72, 0); for (let i = 0; i < 6; i++) put1(0.66, 0.5, i * PI / 3); for (let i = 0; i < 6; i++) put1(1, -0.12, i * PI / 3);
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, a = o + 1 + i, b = o + 1 + j, c = o + 7 + i, d = o + 7 + j; m.tri.push([o, a, b], [a, c, b], [b, c, d]); }
  }
  if (list.length) put(part, m, { box: D.boxes[box], dye, kind });
}

/** Point and direction of the clothes made so far, seen from in front (or from behind) at a place of the drawing. */
export function touch(kit, x, y, back = false, wide = 0.012) {
  const s = back ? -1 : 1, near = []; for (const m of Object.values(kit.parts)) for (const t of m.tri) { const a = m.p[t[0]]; if (hypot(a[0] - x, a[1] - y) < 0.09) near.push([m, t]); }
  const P = [], T = []; for (const [m, t] of near) { const o = P.length; P.push(...t.map((v) => m.p[v])); T.push([o, o + 1, o + 2]); }
  const ray = caster(P, T), z = (dx, dy) => { const d = ray([x + dx, y + dy, s], [0, 0, -s], false); return d === null ? null : s - s * d; }, c = z(0, 0) ?? 0.1 * s, g = (dx, dy) => ((z(dx, dy) ?? c) - (z(-dx, -dy) ?? c)) / 2 / wide;
  let top = c; for (let i = 0; i < 8; i++) { const q = z(cos(i * PI / 4) * wide, sin(i * PI / 4) * wide); if (q !== null) top = s > 0 ? max(top, lerp(top, q, 0.5)) : min(top, lerp(top, q, 0.5)); }
  return { p: [x, y, top], n: unit([-g(wide, 0) * s, -g(0, wide) * s, s]) };
}

/** Height of the ornament on a round plate. t: 0 middle … 1 rim, a: angle */
const RELIEF = {
  flower: (t, a) => { const q = abs(((a / (2 * PI) * 8) % 1 + 1) % 1 - 0.5) * 2, leaf = clamp(1 - q * 1.5 / max(0.12, sin(PI * clamp((t - 0.18) / 0.62)) ** 0.8)); return 0.55 * exp(-((t / 0.17) ** 4)) + 0.5 * smooth(0, 0.6, leaf) * smooth(0.2, 0.3, t) * smooth(0.84, 0.74, t); },
  boss: (t) => (1 - t * t) * 0.9, plain: () => 0.1,
  sun: (t, a) => { const q = abs(((a / (2 * PI) * 12) % 1 + 1) % 1 - 0.5) * 2; return 0.8 * smooth(0.42, 0.2, t) + 0.5 * smooth(0.1, 0.4, 1 - q - (t - 0.35) * 1.4) * smooth(0.86, 0.8, t); }
};
/**
 * Round plate: brooch, boss, medal. near: [x, y] lies on what is there already (entered after the garments below it); or x, y with off metres before the hull of the hips / trunk.
 * @param {object} kit @param {{ near?: number[], x?: number, y?: number, back?: boolean, r: number, off?: number, upright?: number, relief?: string, bone?: string | object, thick?: number, part?: string, box?: string, dye?: string }} o r in points; upright: how little it leans with the slope of the cloth (0 lies flat on it)
 */
export function disc(kit, { near, x, y, back = false, r, off = 0.003, relief = 'boss', bone = 'chest', thick = 0.1, upright = 0.65, part = 'metal', box = 'metal', dye = box }) {
  const { put, D, X, Y, k } = kit, px = (v) => (back ? (D.rear - v) * k : X(v)), [u0, v0] = near ?? [x, y], lift = D.shift && back ? kit.shift('back', v0) : 0, { p, n: free } = touch(kit, px(u0), Y(v0 - lift), back, r * k * 0.7), n = unit([free[0], free[1] * (1 - upright), free[2]]), R = r * k, [e, f] = base(n), h = RELIEF[relief], fine = R > 0.03, o = add(p, n, off);
  put(part, shell(kit, fine ? 48 : 16, fine ? 11 : 6, (u, v) => { const a = u * 2 * PI, t = v < 0.16 ? 1 : 1 - (v - 0.16) / 0.84, up = v === 0 ? -0.1 : thick + 0.14 * exp(-(((t - 0.92) / 0.06) ** 2)) + h(t, a) * 0.16; return add(add(add(o, e, sin(a) * t * R), f, cos(a) * t * R), n, up * R); }, rigid(bone), { centre: add(o, n, -R) }), { box: D.boxes[box], dye, kind: 'metal' });
}

/**
 * Breastplate. It fits itself to the shirt below: from a line through the trunk it goes outwards to the cloth and stays `off` metres before it, smoothed to a stiff shell.
 * @param {object} kit
 * @param {{ top: number[][], low: number[][], off?: number, thick?: number, ribs?: number, rib?: number, rows?: { at: number, count: number, r: number }[], roll?: number, straps?: number[][], lames?: number, cols?: number, high?: number, box?: string, dye?: string, kind?: string }} o
 * top, low: edges as [angle in degrees from the front (0 … 180), height in points], the same on both sides: high in front and behind, low under the arms; ribs: upright lames around the trunk, rib: depth of the grooves (metres);
 * lames: overlapping rows from top to bottom (lamellar); rows: rivets at a share of the height; roll: thickness of the rolled lower edge; straps: [angle, width in points] leather over the shoulder at that side: enter [34, 30] and [-34, 30] for both, a third value 1 = its width follows the slope of the shoulder; hides: the shirt behind the plate is taken away, so that it cannot come through; calm: 1 … 4 a laced bodice for women: one smooth, wide curve over the bust, no peaks
 */
export function plate(kit, { top, low, off = 0.008, thick = 0.005, ribs = 0, rib = 0.0015, lames = 0, lame = 0.004, rows = [], roll = 0.004, straps = [], cols = 96, high = 14, box = 'plate', dye = 'plate', kind = 'plate', bone = 'chest', metal = 'metal', hides = false, calm = 0 }) {
  const { put, D, Y, k } = kit, parts = kit.parts.blouse, y0 = Y(max(...low.map((l) => l[1]))) - 0.02, y1 = Y(min(...top.map((l) => l[1]))) + 0.03, A = 72, H = 24, P = parts.p, T = parts.tri.filter((t) => t.some((v) => P[v][1] > y0 - 0.05 && P[v][1] < y1 + 0.05)), ray = caster(P, T);
  const zs = P.filter((p) => p[1] > y0 && p[1] < y1).map((p) => p[2]), zm = (max(...zs) + min(...zs)) / 2, dirs = (a) => [sin(a), 0, cos(a)];
  let F = Array.from({ length: H + 1 }, (_, j) => Array.from({ length: A }, (_, i) => ray([0, lerp(y0, y1, j / H), zm], dirs(i / A * 2 * PI), true))); // distance of the shirt in every direction
  const far = Array.from({ length: A }, (_, i) => max(...F.map((r) => r[i] ?? 0))); F = F.map((r) => r.map((d, i) => d ?? far[i])); for (let n = 0; n < calm; n++) F = F.map((r, j) => r.map((d, i) => max(d, r[(i + 1) % A], r[(i + A - 1) % A], (F[j - 1] ?? r)[i], (F[j + 1] ?? r)[i]))); const raw = F; for (let n = 0; n < calm * 6; n++) F = F.map((r, j) => r.map((d, i) => (d + r[(i + 1) % A] + r[(i + A - 1) % A] + (F[j - 1] ?? r)[i] + (F[j + 1] ?? r)[i]) / 5));
  for (let n = 0; n < 10; n++) F = F.map((r, j) => r.map((d, i) => (d * 2 + r[(i + 1) % A] + r[(i + A - 1) % A] + (F[j - 1] ?? r)[i] + (F[j + 1] ?? r)[i]) / 6)); // stiff: no folds of the cloth
  if (!calm) F = F.map((r, j) => r.map((d, i) => max(d, raw[j][i] - 0.002)));
  const dist = (a, y) => { const x = ((a / 2 / PI) % 1 + 1) % 1 * A, i = floor(x), j = clamp((y - y0) / (y1 - y0)) * H, q = min(H - 1, floor(j)), g = (n) => lerp(F[n][i % A], F[n][(i + 1) % A], x - i); return lerp(g(q), g(q + 1), j - q); };
  const edge = (l, a) => Y(soft(l, abs(atan2(sin(a), cos(a))) / DEG)), at = (a, v, m = 0) => { const y = lerp(edge(low, a), edge(top, a), v), d = dist(a, y) + off + m; return [sin(a) * d, y, zm + cos(a) * d]; }, bind = rigid(bone), out = (a, v) => { const p = at(a, v), x = sub(at(a + 0.03, v), at(a - 0.03, v)), y = sub(at(a, min(1, v + 0.04)), at(a, max(0, v - 0.04))); const n = unit(cross(y, x)); return n[0] * p[0] + n[2] * (p[2] - zm) > 0 ? n : n.map((q) => -q); };
  const relief = (a, v) => { let h = 0; if (ribs) { const q = abs(((a / 2 / PI * ribs) % 1 + 1) % 1 - 0.5) * 2; h -= rib * smooth(0.72, 1, q); } if (lames) { const q = (v * lames) % 1; h += lame * (1 - q) * smooth(1, 0.96, q) ; } return h; };
  put('plate', shell(kit, cols * (ribs ? 1 : 0.75) | 0, high, (u, v) => { const a = u * 2 * PI + PI; return at(a, v, relief(a, v)); }, bind, { turn: thick, ends: [1, 1, 0, 0], centre: [0, (y0 + y1) / 2, zm] }), { box: D.boxes[box], dye, kind });
  if (roll) put('metal', shell(kit, 72, 5, (u, v) => { const a = u * 2 * PI + PI, b = v * 2 * PI, p = at(a, 0.02, cos(b) * roll); p[1] += sin(b) * roll; return p; }, bind, { centre: [0, y0, zm] }), { box: D.boxes[metal], dye: metal, kind: 'metal' });
  if (hides) { const under = P.map((p) => { const a = Math.atan2(p[0], p[2] - zm); return p[1] < edge(top, a) - 0.006 && p[1] > edge(low, a) + 0.012 && hypot(p[0], p[2] - zm) < dist(a, p[1]) + off + 0.03; }), keep = parts.tri.map((t) => !t.every((v) => under[v])); parts.dye = parts.dye.filter((_, i) => keep[i]); parts.tri = parts.tri.filter((_, i) => keep[i]); }
  const list = []; for (const { at: v, count, r } of rows) for (let i = 0; i < count; i++) { const a = (i + 0.5) / count * 2 * PI; list.push({ p: at(a, v, relief(a, v)), n: out(a, v), r, bind: bind() }); }
  for (const [deg, wide, drape] of straps) { // over the shoulder from the upper edge in front to the one behind
    const a = deg * DEG, b = PI - a, f = at(a, 0.93, 0.003), e = at(b, 0.93, 0.003), N = 12, way = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, x = lerp(f[0], e[0], t) * (1 + 0.05 * sin(PI * t)), z = lerp(f[2], e[2], t), y = lerp(f[1], e[1], t), hit = shoulder(x, z); return [x, hit === null ? y : max(y, hit + 0.006), z]; });
    for (let n = 0; n < 2; n++) for (let i = 1; i < N; i++) way[i][1] = max(way[i][1], (way[i - 1][1] + way[i + 1][1]) / 2);
    // draped: every column of it follows the slope of the shoulder, so neither edge sinks in or stands off
    const cols = drape ? 5 : 3, lie = drape && Array.from({ length: cols + 1 }, (_, c) => { const o = (c / cols - 0.5) * wide * k, l = way.map((p, i) => { const hit = i && i < N ? shoulder(p[0] + o, p[2]) : null, ends = smooth(0, 0.2, i / N) * smooth(1, 0.8, i / N); return hit === null ? null : lerp(p[1], hit + 0.006, ends); }).map((y, i) => y ?? way[i][1] - abs(o) * 0.2 * (i && i < N ? 1 : 0)); for (let n = 0; n < 3; n++) for (let i = 1; i < N; i++) l[i] = max(l[i], (l[i - 1] + l[i + 1]) / 2); return l; });
    put('leather', shell(kit, cols, N, (u, v) => { const i = Math.round(v * N), o = (u - 0.5) * wide * k; if (lie) return [way[i][0] + o, lie[Math.round(u * cols)][i], way[i][2]]; return add(way[i], [1, 0, 0], o); }, bind, { turn: 0.004, ends: [1, 1, 1, 1], centre: [way[6][0], way[6][1] - 0.3, 0] }), { box: D.boxes.leather, dye: 'leather', kind: 'plate' });
    for (const p of [way[0], way[N]]) list.push({ p: add(p, [0, 0, p[2] > zm ? 1 : -1], 0.002), n: unit([0, 0.2, p[2] > zm ? 1 : -1]), r: 0.006, bind: bind() });
  }
  function shoulder(x, z) { const d = up([x, y1 + 0.5, z], [0, -1, 0], false); return d === null ? null : y1 + 0.5 - d; }
  function up(...o) { up.ray ??= caster(P, parts.tri); return up.ray(...o); }
  rivets(kit, list); kit.plateAt = at; kit.plateOut = out;
}

/**
 * Straps lying on the breastplate (enter it after the plate). @param {object} kit
 * @param {{ lines: number[][][], back?: boolean, wide?: number, thick?: number, off?: number, box?: string, dye?: string, bone?: string }} o lines: drawn way of every strap in points of the front (or back) view; wide: points
 */
export function harness(kit, { lines, back = false, wide = 12, thick = 0.004, off = 0.001, box = 'leather', dye = 'leather', bone = 'chest' }) {
  const { put, D, X, Y, k } = kit, N = 14, q = back ? -1 : 1, P = kit.parts.plate, ray = caster(P.p, P.tri), px = (x) => (back ? (D.rear - x) * k : X(x));
  for (const l of lines) {
    const way = Array.from({ length: N + 1 }, (_, i) => { const s = i / N * (l.length - 1), j = min(l.length - 2, floor(s)), x = px(lerp(l[j][0], l[j + 1][0], s - j)), y = Y(lerp(l[j][1], l[j + 1][1], s - j)), d = ray([x, y, q], [0, 0, -q], false); return [x, y, d === null ? null : q - q * d]; });
    for (let i = 0; i <= N; i++) if (way[i][2] === null) way[i][2] = (way.slice(i).find((p) => p[2] !== null) ?? way.slice(0, i).reverse().find((p) => p[2] !== null))[2];
    put('leather', shell(kit, 3, N, (u, v) => { const i = Math.round(v * N), T = unit(sub(way[min(N, i + 1)], way[max(0, i - 1)])), e = unit(cross(T, [0, 0, q])); return add(add(way[i], e, (u - 0.5) * wide * k), [0, 0, q], off + thick * (1 - 0.3 * abs(u * 2 - 1))); }, rigid(bone), { turn: thick, ends: [1, 1, 1, 1], centre: [way[7][0], way[7][1], way[7][2] - q] }), { box: D.boxes[box], dye, kind: 'plate' });
  }
}

/**
 * Shoulder pieces: overlapping lames around the upper arm. The upper ones hang on the collar bone, the lower ones on the arm, each on fixed shares.
 * @param {object} kit
 * @param {{ lames?: number, from?: number, to?: number, round?: number, r?: number[], d?: number[], thick?: number, step?: number, studs?: number, box?: string, dye?: string, kind?: string, side?: 'L' | 'R', part?: string }} o
 * from, to: share of the upper arm (0 shoulder, 1 elbow); round: half of the opening angle around the arm in degrees (110 = open below); r, d: half width and depth in points above and below; step: how far each lame stands off the next (metres)
 */
export function pauldron(kit, { lames = 4, from = -0.14, to = 0.55, round = 112, r = [34, 42], d = [44, 50], thick = 0.004, step = 0.005, studs = 5, box = 'plate', dye = 'plate', kind = 'plate', side, part = 'plate' }) {
  const { put, D, armAt, drawnArm, k } = kit, list = [];
  for (const s of side ? [side] : ['L', 'R']) for (let i = 0; i < lames; i++) {
    const q = s === 'L' ? 1 : -1, one = (to - from) / lames, t0 = from + i * one - 0.012, t1 = t0 + one * 1.28, hang = smooth(-0.1, 0.35, (t0 + t1) / 2), w = { [`arm${s}`]: 0.25 + 0.6 * hang, [`clav${s}`]: 0.5 * (1 - hang) + 0.15 * hang, chest: 0.25 * (1 - hang) };
    const shape = (u, v, more = 0) => { const t = lerp(t0, t1, v), g = clamp((t - from) / (to - from)), a = (u - 0.5) * 2 * round * DEG * q, m = step * (1 + v * 0.9) + more + 0.0015 * exp(-(((v - 0.93) / 0.07) ** 2)); return [t, a, lerp(r[0], r[1], smooth(-0.1, 0.6, g)) * k + m, lerp(d[0], d[1], g) * k + m, 0]; };
    put(part, shell(kit, 24, 5, (u, v) => armAt(s, ...shape(u, v)), rigid(w), { turn: thick, ends: [1, 1, 1, 1], centre: armAt(s, (t0 + t1) / 2, 0, 0, 0, 0), q: (u, v) => drawnArm(s, ...shape(u, v)) }), { box: D.boxes[box], dye, kind });
    for (let j = 0; j < studs; j++) { const u = (j + 0.5) / studs, p = armAt(s, ...shape(u, 0.8)); list.push({ p, n: unit(sub(p, armAt(s, shape(u, 0.8)[0], 0, 0, 0, 0))), r: 0.0042, bind: w }); }
  }
  rivets(kit, list);
}
