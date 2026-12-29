// Helmets: a cap with rolled rim, the high ornamented band of Lindra, round plates at the temples, the crest as one painted volume with ragged edge, and a wreath of leaves for merit. All of it hangs on the head.
import { add, caster, clamp, cross, smooth, sub, unit } from './mesh.mjs';
import { shell, soft } from './parts-plate.mjs';
import { updo } from './updo.mjs';

const { abs, cos, exp, floor, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, DEG = PI / 180, bind = () => ({ head: 1 });
/** Frame of the rim: middle [z, y] in metres, tilted by `lean` degrees (front higher). a: angle from the front, r: [forwards, sideways], h: height over the rim. */
const frame = ({ mid, lean }) => { const c = cos(lean * DEG), s = sin(lean * DEG); return (x, f, h) => [x, mid[1] + f * s + h * c, mid[0] + f * c - h * s]; };

/** Raised key pattern of a band: own running angle ornament. u: turns along the band, v: 0 below … 1 above. */
function key(u, v) { const x = ((u % 1) + 1) % 1, w = 0.085, in1 = (c, d = w) => smooth(d, d * 0.6, abs(x - c)), row = (c, d = 0.1) => smooth(d, d * 0.6, abs(v - c)), span = (a, b) => smooth(a - 0.03, a + 0.03, x) * smooth(b + 0.03, b - 0.03, x), high = (a, b) => smooth(a - 0.05, a + 0.05, v) * smooth(b + 0.05, b - 0.05, v); return clamp(Math.max(in1(0.1) * high(0.08, 0.92), row(0.92) * span(0.1, 0.82), in1(0.82) * high(0.3, 0.92), row(0.3) * span(0.4, 0.82), in1(0.4) * high(0.3, 0.62), row(0.08) * span(0.1, 1), row(0.08) * span(-0.1, 0.1))); }

/**
 * @param {object} kit
 * @param {{ mid: number[], lean: number, unit: number, reach: number[], high: number, band?: { low: number[], top: number[], out: number[], side: number[], back: number[], keys?: number }, disc?: { angle: number, r: number }, spikes?: number, dye?: string }} o
 * mid: middle of the rim [z, y] in metres; lean: how much higher the rim is in front (degrees); unit: metres of a point, all following numbers are points of the head sheet; reach: half length and half width of the rim; high: crown over the rim;
 * band: ring around the crown: low, top: height over the rim [front, side, back]; out, side, back: distance from the middle in front, beside and behind, [at its lower, at its upper edge]; disc: round plate at angle from the front, off: metres it stands off
 */
export function helmet(kit, { mid, lean, unit: K, reach, high, band, disc, rim = 5, dye = 'helmet', box = 'helmet', kind = 'plate' }) {
  const { put, D } = kit, F = frame({ mid, lean }), [L, W] = reach.map((v) => v * K), crown = (a, v) => { const t = v * PI / 2, c = cos(t); return F(sin(a) * W * c ** 0.6, cos(a) * L * c ** (cos(a) > 0 ? 1.15 : 0.6), sin(t) * high * K); }, centre = F(0, 0, 0);
  put('helmet', shell(kit, 40, 9, (u, v) => crown(u * 2 * PI + PI, v), bind, { centre, turn: 0.004, ends: [1, 0, 0, 0] }), { box: D.boxes[box], dye, kind });
  const ring = (at, r, cols = 48) => put('metal', shell(kit, cols, 5, (u, v) => { const a = u * 2 * PI + PI, b = v * 2 * PI, p = at(a), o = unit(sub(p, at(a + PI))); return add(add(p, o, cos(b) * r), [0, cos(lean * DEG), -sin(lean * DEG)], sin(b) * r); }, bind, { centre }), { box: D.boxes.metal, dye: 'metal', kind: 'metal' });
  ring((a) => crown(a, 0.02), rim * K);
  if (band) {
    const f = (l, a) => { const c = cos(a); return c > 0 ? lerp(l[1], l[0], c) : lerp(l[1], l[2], -c); }, { low, top, out, side, back, keys = 22 } = band, at = (a, v, m = 0) => { const s = sin(a), c = cos(a), e = c > 0 ? out : back, h = lerp(f(low, a), f(top, a), v), x = lerp(side[0], side[1], v), z = lerp(e[0], e[1], v); return F(s * (x * K + m), c * (z * K + m), h * K); };
    // it stands on the crown as a closed ring with walls outside and inside
    const wall = (u, v) => { const a = u * 2 * PI + PI; if (v > 0.86) { const t = (v - 0.86) / 0.14; return at(a, lerp(1, 0.25, t), -lerp(0.004, 0.009, t)); } const t = v / 0.86, edge = smooth(0.13, 0.05, t) + smooth(0.87, 0.95, t); return at(a, t, 0.0038 * clamp(edge) + 0.0028 * key(a / 2 / PI * keys, clamp((t - 0.18) / 0.64)) * smooth(0.14, 0.2, t) * smooth(0.86, 0.8, t)); };
    put('metal', shell(kit, 220, 16, wall, bind, { centre }), { box: D.boxes.metal, dye: 'metal', kind: 'metal' });
  }
  if (disc) for (const q of [1, -1]) { const a = disc.angle * DEG, c = crown(a * q, 0.06), n = unit(sub(c, centre)), x = unit(cross([0, 1, 0], n)), y = cross(n, x), R = disc.r * K, o = add(c, n, disc.off ?? 0.004);
    put('metal', shell(kit, 40, 9, (u, v) => { const b = u * 2 * PI, t = v < 0.15 ? 1 : 1 - (v - 0.15) / 0.85, leaf = clamp(1 - abs(((u * 8) % 1) - 0.5) * 3 / Math.max(0.12, sin(PI * clamp((t - 0.18) / 0.62)) ** 0.8)), up = v === 0 ? -0.15 : 0.1 + 0.16 * exp(-(((t - 0.9) / 0.07) ** 2)) + 0.12 * exp(-((t / 0.18) ** 4)) + 0.13 * smooth(0, 0.6, leaf) * smooth(0.2, 0.3, t) * smooth(0.84, 0.74, t); return add(add(add(o, x, sin(b) * t * R), y, cos(b) * t * R), n, up * R); }, bind, { centre }), { box: D.boxes.metal, dye: 'metal', kind: 'metal' }); }
}

/**
 * Crest: one closed volume, narrow at its foot, fanned out above, its edge torn into tufts.
 * @param {object} kit
 * @param {{ base: number[][], tip: number[][], wide: number[][], foot?: number, long?: number, tufts?: number, droop?: number, cols?: number, rows?: number, part?: string, dye?: string, box?: string }} o
 * base, tip: foot and ends of the hair from front to back in the side view, [z, y] in metres; wide: [share from front to back, half width above in metres]; long: share of the drawn length; round: how much shorter the hair at the sides is; arch: degrees of a circle the upper edge follows from the front, 0 = flat; ragged: depth of the notches at the sides; drawn: { base, tip, wide } as in the drawing, when the crest itself is made larger: from there it takes its colours; droop: how much the hair bends down; sweep: how far the ends at the sides lean to the front (share of the length)
 */
export function crest(kit, { base, tip, wide, foot = 0.013, long = 1, tufts = 30, round = 0.17, arch = 0, ragged = 0.13, droop = 0.13, sweep = 0, cols = 96, rows = 26, drawn, part = 'crest', dye = 'crest', box = 'crest' }) {
  const { put, D } = kit, along = (l, s) => { const x = clamp(s) * (l.length - 1), i = Math.min(l.length - 2, floor(x)), g = (n) => l[Math.max(0, Math.min(l.length - 1, n))], t = x - i; return [0, 1].map((c) => { const [a, b, e, f] = [g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c]]; return 0.5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t ** 3); }); }, rnd = (n) => { const x = sin(n * 127.1 + 3.7) * 43758.5; return x - floor(x); };
  /** s: front to back, h: foot to end (0 … 1), x: −1 … 1 across. */
  const place = ({ base, tip, wide }) => (s, h, x) => { const b = along(base, s), t0 = along(tip, s), t = [lerp(b[0], t0[0], long), lerp(b[1], t0[1], long)], len = Math.hypot(t[0] - b[0], t[1] - b[1]), c = [(b[0] + t[0]) / 2, (b[1] + t[1]) / 2 + droop * len], q = (i) => (1 - h) ** 2 * b[i] + 2 * h * (1 - h) * c[i] + h * h * t[i], end = smooth(0, 0.05, s) * smooth(1, 0.93, s), w = lerp(foot, soft(wide, s) * (0.35 + 0.65 * long), clamp(h / (1 - round)) ** 1.25) * end; return [x * w, q(1), q(0)]; };
  const at = place({ base, tip, wide }), old = drawn && place(drawn), form = (at) => (u, v) => {
    // around the cross-section: up the left side, over the edge, down the right side
    const s = u, side = v * 2 - 1, over = arch ? 0.55 : 0.3, k = abs(side), turn = clamp(side / over, -1, 1) * arch * DEG, top1 = 1 - round, h = k > over ? top1 * (1 - (k - over) / (1 - over) * 0.98) : arch ? 1 - round * (1 - cos(turn)) / (1 - cos(arch * DEG)) : 1 - round * (side / over) ** 2, x = k > over ? sign(side) : arch ? sin(turn) / sin(arch * DEG) : side / over, tuft = s * tufts + 0.35 * sin(v * 9) * smooth(0.2, 1, h), i = floor(tuft), f = tuft - i, strand = 0.5 - 0.5 * cos(f * 2 * PI), len = 1 - (0.05 + 0.10 * rnd(i + (side > 0 ? 50 : 0))) * h * h * (1 - 0.8 * strand) + 0.03 * (rnd(i * 3 + floor(v * 9)) - 0.5) * h;
    return at(sweep ? clamp(s - sweep * k * h * smooth(0, 0.3, s)) : s, clamp(h * len, 0, 1), x * (1 - ragged * (1 - strand) * smooth(0.1, 0.7, h)));
  };
  put(part, shell(kit, cols, rows, form(at), bind, { centre: at(0.5, 0.45, 0), ...(old ? { q: form(old) } : {}) }), { box: D.boxes[box], dye, kind: 'crest', loose: (p) => 0.12 * smooth(0, 0.12, p[1] - along(base, 0.5)[1]) });
}

/**
 * Crest of single stiff tufts that fan out from the band, with a parting down the middle, over a plain core of the same shape; the far level has a solid one with notches (part `farPart`).
 * @param {object} kit
 * @param {{ base: number[][], tip: number[][], wide: number[][], foot?: number, long?: number, rows?: number, gap?: number, thick?: number, point?: number, bend?: number, fan?: number[], core?: number, part?: string, tuftPart?: string, farPart?: string, box?: string, coreBox?: string }} o
 * base, tip, wide, foot, long: as for crest(); rows: rows from front to back; gap: metres between the tufts of a row; thick: half width of a tuft; point: 1 blunt … 0 pointed; bend: how far the tips hang; fan: degrees the outermost tufts stand off the middle, [in front, behind]; core: its length, share of the tufts
 */
export function bristles(kit, { base, tip, wide, foot = 0.013, long = 1, rows = 20, gap = 0.014, thick = 0.0052, point = 1, bend = 0.1, fan = [96, 70], core = 0.72, part = 'crest', tuftPart = 'crestTufts', farPart = 'crestFar', box = 'crest', coreBox = 'crestIn' }) {
  const { put, D } = kit, along = (l, s) => { const x = clamp(s) * (l.length - 1), i = Math.min(l.length - 2, floor(x)); return [0, 1].map((c) => lerp(l[i][c], l[i + 1][c], x - i)); }, calm = (l, s) => [-0.06, -0.03, 0, 0.03, 0.06].map((d) => along(l, s + d)).reduce((a, p) => [a[0] + p[0] / 5, a[1] + p[1] / 5], [0, 0]), rnd = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
  const most = (s) => lerp(fan[0], fan[1], smooth(0, 0.3, s)) * DEG;
  /** s: front to back, a: −1 … 1 from side to side, h: 0 foot … 1 end */
  const at = (s, a, h) => { const b = calm(base, s), t = calm(tip, s), m = most(s), g = a * m, w = soft(wide, s) * long / sin(Math.min(m, PI / 2)), x = lerp(foot * sin(g), w * sin(g), h), up = h * long * cos(g) + bend * h * (1 - h) * 1.6; return [x, lerp(b[1], t[1], up) + bend * 0.05 * h, lerp(b[0], t[0], up)]; };
  const middle = at(0.5, 0, 0.3);
  const plain = shell(kit, 40, 16, (u, v) => { const a = v * 2 - 1, k = abs(a), q = Math.min(1, k / 0.8), h = k > 0.8 ? (1 - k) / 0.2 : 1, end = smooth(0, 0.06, u) * smooth(1, 0.95, u); return at(clamp(u + 0.02 * k), sign(a) * q, h * core * lerp(0.35, 1, end) * (1 - 0.24 * smooth(0.35, 0, q) * smooth(0.1, 0.4, u)) * (0.94 + 0.09 * (floor(u * 40 + v * 16) % 2))); }, bind, { centre: middle }); plain.uv = plain.uv.map(([u, v]) => { const x = u * 0.6 + abs(v * 2 - 1) * 0.4; return [clamp(x), v]; }); put(part, plain, { box: D.boxes[coreBox], dye: 'crestIn', kind: 'crest' });
  // full length and notched: what the far level shows instead of core and tufts; human.js leaves it out where there are tufts
  const solid = shell(kit, 26, 8, (u, v) => { const a = v * 2 - 1, k = abs(a), q = Math.min(1, k / 0.78), h = k > 0.78 ? 0 : 1, end = smooth(0, 0.04, u) * smooth(1, 0.97, u), i = Math.round(u * 26) + Math.round(v * 8); return at(clamp(u + 0.02 * k), sign(a) * q, h * lerp(0.5, 1, end) * (1 - 0.16 * smooth(0.35, 0, q) * smooth(0.1, 0.4, u)) * (i % 2 ? 1 : 0.86)); }, bind, { centre: middle }); solid.uv = solid.uv.map(([u, v]) => [clamp(u * 0.6 + abs(v * 2 - 1) * 0.4), v]); put(farPart, solid, { box: D.boxes[box], dye: 'crest', kind: 'crest' });
  const m = { p: [], n: [], w: [], uv: [], tri: [] }, add1 = (p, n, uv) => { m.p.push(p); m.n.push(n); m.w.push({ head: 1 }); m.uv.push(uv); return m.p.length - 1; }, lines = 110;
  for (let i = 0; i < rows; i++) {
    const s0 = (i + 0.3) / (rows - 0.4), arc = [...Array(12)].reduce((l, _, j) => l + Math.hypot(...sub(at(s0, j / 6 - 1, 1), at(s0, (j + 1) / 6 - 1, 1))), 0), n = Math.max(2, Math.round(arc / gap / 2)) * 2 + (i % 2);
    for (let j = 0; j < n; j++) {
      const id = i * 61 + j * 7, a1 = (j / (n - 1)) * 2 - 1, split = 0.07 * smooth(0.1, 0.4, s0), a0 = a1 ? sign(a1) * (split + (1 - split) * abs(a1)) : 0, a = a0 + (rnd(id) - 0.5) * 0.5 / n, s = clamp(s0 + (rnd(id + 3) - 0.5) * 0.35 / rows + 0.012 * abs(a)), lay = smooth(0.08, 0.35, s), inner = smooth(0.22, 0.05, abs(a)) * lay, L = (0.92 + 0.12 * rnd(id + 5)) * (1 - 0.34 * inner), root = lerp(0.02, 0.42, lay), from = (h) => { const t = (h - root) / (L - root); return at(clamp(s + 0.05 * lay * (1 - t)), a * lerp(1, lerp(0.42, 1, t), lay), h); }, foot1 = from(root), end = from(L), mid = from(lerp(root, L, 0.72));
      const T = unit(sub(end, foot1)), X = unit(cross(T, abs(T[0]) > 0.8 ? [0, 0, 1] : [1, 0, 0])), Y = cross(X, T), spin = rnd(id + 9) * 2 * PI, u0 = floor(rnd(id + 11) * (lines - 8)), ring = (c, r, v, torn) => [0, 1, 2, 3].map((e) => { const b = spin + (e % 3) * 2 * PI / 3, o = add(add([0, 0, 0], X, cos(b)), Y, sin(b)); return add1(add(add(c, o, r), T, torn * (rnd(id + 13 + (e % 3)) - 0.5) * 0.011), unit(add(add(o, T, 0.25 + 0.55 * v), unit(sub(c, middle)), 0.5)), [(u0 + e * 2) / lines, v]); });
      const rows3 = point < 1 ? [ring(foot1, thick * 0.6, 0, 0), ring(mid, thick, 0.75, 0), ring(end, thick * point, 1, 0.5)] : [ring(foot1, thick * 0.45, 0, 0), ring(end, thick, 1, 1)];
      for (let r = 1; r < rows3.length; r++) for (let e = 0; e < 3; e++) { const [p, q, x, y] = [rows3[r - 1][e], rows3[r - 1][e + 1], rows3[r][e], rows3[r][e + 1]]; m.tri.push([p, q, x]); if (r === 1 || point > 0) m.tri.push([q, y, x]); }
      if (point > 0) { const l = rows3.at(-1); m.tri.push([l[0], l[1], l[2]]); }
    }
  }
  // outwards: the first side of a tuft decides
  { const [A, B, C] = m.tri[0].map((v) => m.p[v]), c = cross(sub(B, A), sub(C, A)), n = m.n[m.tri[0][0]]; if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) m.tri = m.tri.map(([a, b, d]) => [a, d, b]); }
  put(tuftPart, m, { box: D.boxes[box], dye: 'crest', kind: 'crest' });
}

/**
 * Diadem: a raised band over the hair from the crown down to both temples, without a cap; it finds the surface of the painted hair itself (BODY.hair = the hair of the head sheet).
 * @param {object} kit @param {{ line: number[][], middle: number[], high?: number, thick?: number, back?: number, box?: string, dye?: string }} o line: from the crown to the end in the side view, [z, y] in metres; middle: of the head, [z, y]; high: width of the band; back: how far it leans back (0 stands straight off the head)
 */
export function diadem(kit, { line, middle, high = 0.026, thick = 0.0035, back = 0.6, box = 'metal', dye = 'metal' }) {
  const { put, D } = kit, mane = updo(D.hair, kit.name, [0, 0, 0]), ray = mane ? caster(mane.p, mane.tri) : () => null, way = [], N = 60;
  for (let i = 0; i <= N; i++) { const s = i / N * (line.length - 1), j = Math.min(line.length - 2, floor(s)), z = lerp(line[j][0], line[j + 1][0], s - j), y = lerp(line[j][1], line[j + 1][1], s - j); way.push([i ? ray([0, y, z], [1, 0, 0], true) ?? 0.075 * Math.sqrt(i / N) : 0, y, z]); }
  for (let n = 0; n < 6; n++) for (let i = 1; i < N; i++) way[i] = way[i].map((v, c) => (way[i - 1][c] + 2 * v + way[i + 1][c]) / 4);
  const len = [0]; for (let i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(...sub(way[i], way[i - 1])));
  const on = (u) => { const l = abs(u) * len[N]; let i = 1; while (i < N && len[i] < l) i++; const t = clamp((l - len[i - 1]) / (len[i] - len[i - 1])), p = way[i - 1].map((v, c) => lerp(v, way[i][c], t)); return [p[0] * sign(u), p[1], p[2]]; };
  put('helmet', shell(kit, 64, 12, (u, v) => {
    const s = u * 2 - 1, p = on(s), T = unit(sub(on(Math.min(1, s + 0.02)), on(Math.max(-1, s - 0.02)))), n = unit(sub(p, [0, middle[1], middle[0]])), e = unit(add(n, [0, 0, -1], back)), f = unit(cross(T, e)), b = v * 2 * PI, x = cos(b), end = smooth(1, 0.96, abs(s)), q = sign(x) * abs(x) ** 0.6;
    return add(add(p, e, (0.42 + 0.5 * q) * high * (0.55 + 0.45 * end)), f, sin(b) * thick * (1 + 0.9 * smooth(0.6, 0.85, abs(q))) * end);
  }, bind, { centre: [0, middle[1], middle[0]] }), { box: D.boxes[box], dye, kind: 'metal' });
}

/** Wreath of leaves on both sides of the band, for merit. at: function of the helmet is not needed: leaves follow an ellipse in the frame of the rim. @param {object} kit */
export function laurel(kit, { mid, lean, unit: K, reach, up = [30, 16], leaves = 10, from = 14, to = 118, size = 21, part = 'laurel' }) {
  const { put, D } = kit, F = frame({ mid, lean }), m = { p: [], n: [], w: [], uv: [], tri: [] };
  for (const q of [1, -1]) for (let i = 0; i < leaves; i++) for (const row of [0, 1]) {
    const a = lerp(from, to, (i + row * 0.45) / leaves) * DEG, g = clamp(a / PI), pos = (b, h, o) => F(q * sin(b) * (reach[1] * K + o), cos(b) * (reach[0] * K + o), h * K), h0 = lerp(up[0], up[1], g) + (row ? 9 : -5), root = pos(a, h0, 0.005), n = unit(sub(root, F(0, 0, 0))), along = unit(sub(pos(a - 0.12, h0 + (row ? 9 : -4), 0.005), root)), across = unit(cross(n, along)), L = size * K, o = m.p.length;
    for (const [l, w, e] of [[0, 0, 0], [0.45, 0.24, 0.02], [0.45, 0, 0.16], [0.45, -0.24, 0.02], [1, 0, 0.12]]) { m.p.push(add(add(add(root, along, l * L), across, w * L), n, e * L)); m.n.push(unit(add(n, across, w * 1.6))); m.w.push({ head: 1 }); m.uv.push([0.5, 0.5]); }
    m.tri.push(...[[0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 4, 3]].map((t) => t.map((v) => v + o)).map((t) => { const [A, B, C] = t.map((v) => m.p[v]), c = cross(sub(B, A), sub(C, A)); return c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0 ? t : [t[0], t[2], t[1]]; }));
  }
  put(part, m, { box: D.boxes.metal, dye: 'metal', kind: 'metal' });
}
