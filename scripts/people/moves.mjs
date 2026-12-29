// How a face moves, measured once from sixteen drawn expressions (scripts/drawings/menschen/set-expressions.webp) and kept for everybody as shifts of the base mesh.
// One movement is always the whole face: a smile takes corners, cheeks, nose wings, lower lids and jaw along.
import { curve, table, topology, warp } from './sculpt.mjs';

const { abs, hypot, max, min, sqrt } = Math, S3 = [0, 1, 2], clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const MOVES = ['blink', 'smile', 'grin', 'ah', 'oh', 'up', 'worry', 'frown', 'sly'];

/** Metres per point and middle between the eyes in picture 1 (the face at rest). */
export const REST = { k: 0.000898, c: [289.5, 230.5] };
// Points of the pictures (512 each), as seen: first the side left in the picture (her right), then the other.
// inner: inner corners of the eyes; corners, top, edge (upper lip), rim (lower lip), low of the mouth; nose: base; wings; brows: inner end, middle, tail; lids: upper, lower; chin
const N = { inner: [[267, 240], [310, 239]], corners: [[257, 317], [327, 314]], top: [292, 309], edge: [292, 316], rim: [292, 316], low: [292, 328], nose: [292, 293], wings: [[267, 283], [315, 281]], brows: [[[271, 191], [240, 188], [205, 208]], [[306, 191], [340, 188], [365, 205]]], lids: [[217, 241], [218, 240]], chin: [291, 375] };
const PICTURES = {
  smile: { inner: [[268, 240], [312, 237]], corners: [[250, 302], [344, 294]], top: [299, 305], edge: [299, 312], rim: [299, 312], low: [300, 322], nose: [300, 290], wings: [[273, 283], [321, 277]], brows: [[[272, 191], [240, 191], [205, 212]], [[306, 188], [340, 182], [362, 199]]], lids: [[219, 241], [212, 236]], chin: [296, 372], cheek: 0.55 },
  grin: { inner: [[268, 239], [310, 235]], corners: [[240, 299], [347, 290]], top: [292, 299], edge: [292, 304], rim: [293, 320], low: [293, 330], nose: [291, 291], wings: [[264, 281], [320, 275]], brows: [[[269, 194], [240, 195], [204, 214]], [[304, 191], [340, 184], [363, 197]]], lids: [[223, 234], [215, 227]], chin: [292, 376], cheek: 1 },
  ah: { inner: [[267, 235], [312, 236]], corners: [[249, 312], [325, 315]], top: [288, 304], edge: [289, 314], rim: [289, 333], low: [289, 345], nose: [289, 290], wings: [[265, 281], [314, 280]], brows: [[[273, 184], [240, 179], [205, 201]], [[309, 184], [340, 181], [367, 199]]], lids: [[212, 235], [214, 237]], chin: [285, 387], cheek: 0.1 },
  oh: { inner: [[268, 234], [312, 231]], corners: [[279, 320], [323, 316]], top: [303, 303], edge: [303, 314], rim: [303, 322], low: [302, 338], nose: [299, 285], wings: [[273, 277], [321, 273]], brows: [[[268, 178], [240, 178], [204, 202]], [[303, 176], [340, 171], [361, 188]]], lids: [[211, 234], [206, 229]], chin: [300, 383], cheek: -0.1, out: 0.006 },
  worry: { inner: [[267, 251], [311, 248]], corners: [[266, 339], [329, 334]], top: [298, 325], edge: [298, 333], rim: [298, 333], low: [298, 347], nose: [296, 306], wings: [[271, 299], [318, 295]], brows: [[[272, 200], [240, 210], [204, 224]], [[303, 196], [340, 205], [364, 214]]], lids: [[230, 251], [226, 246]], chin: [296, 387], cheek: 0 },
  sly: { inner: [[268, 225], [315, 216]], corners: [[270, 304], [352, 281]], top: [308, 293], edge: [306, 299], rim: [306, 299], low: [307, 311], nose: [302, 274], wings: [[279, 270], [329, 262]], brows: [[[266, 174], [235, 173], [202, 193]], [[300, 161], [335, 148], [362, 163]]], lids: [[208, 228], [197, 219]], chin: [297, 363], cheek: 0.35 }
};
/** Movements that are only brows and lids: shift of inner end, middle, tail (right, left) in points. */
const BROWS = { up: { brows: [[[0, -10], [0, -12], [1, -7]], [[0, -10], [0, -12], [-1, -7]]], lids: [[-3, 1], [-3, 1]] }, frown: { brows: [[[4, 13], [1, 7], [-1, 0]], [[-4, 13], [-1, 7], [1, 0]]], lids: [[3, 0], [3, 0]] } };

/** Shifts in points against the face at rest, turns and nods of the drawn head taken out. */
function measure(p) {
  const mid = (q) => [(q.inner[0][0] + q.inner[1][0]) / 2, (q.inner[0][1] + q.inner[1][1]) / 2], roll = (q) => Math.atan2(q.inner[1][1] - q.inner[0][1], q.inner[1][0] - q.inner[0][0]), a = roll(N) - roll(p), o = mid(p), m = mid(N), turn = ([x, y]) => [Math.cos(a) * (x - o[0]) - Math.sin(a) * (y - o[1]), Math.sin(a) * (x - o[0]) + Math.cos(a) * (y - o[1])];
  const nose = turn(p.nose), nod = clamp((N.nose[1] - m[1]) / nose[1], 0.85, 1.15), side = nose[0] - (N.nose[0] - m[0]), d = (q, n) => { const [x, y] = turn(q), low = smooth(0, 40, y); return [x - side * low - (n[0] - m[0]), (y > 0 ? y * nod : y) - (n[1] - m[1])]; };
  const lid = (i) => { const x = p.inner[i][0] + (i ? 24 : -24), base = N.lids[i]; return base.map((b, j) => turn([x, p.lids[i][j]])[1] - (b - m[1]) + 0.0 * j); };
  const even = ([a, b]) => { const m = a.map((x, i) => (x + b[i]) / 2); return [a, b].map((l) => l.map((x, i) => lerp(m[i], x, 0.25))); }; // both eyes narrow nearly alike
  return { corners: p.corners.map((q, i) => d(q, N.corners[i])), ...Object.fromEntries(['top', 'edge', 'rim', 'low', 'nose', 'chin'].map((k) => [k, d(p[k], N[k])])), wings: p.wings.map((q, i) => d(q, N.wings[i])), brows: p.brows.map((l, i) => l.map((q, j) => d(q, N.brows[i][j]))), lids: even([0, 1].map(lid)), cheek: p.cheek, out: p.out ?? 0 };
}

/** The shared movements on another head: shifts in shares of the distance of the eyes, lids kept outside the ball. */
export function borrowed(B, A, size, shaped) {
  const { twin } = topology(B), { at: C, r: R } = shaped.eye, sets = {}, near = []; for (const v of B.groups.body) for (const s of [1, -1]) { const d = hypot(A[v * 3] - C[0] * s, A[v * 3 + 1] - C[1], A[v * 3 + 2] - C[2]); if (d < R * 1.45) near.push([v, s, min(d, R + 0.0009)]); }
  for (const n of Object.keys(B.moves)) { const O = sets[n] = B.moves[n].map((x) => x * size); for (const [v, s, r] of near) { const p = S3.map((k) => A[v * 3 + k] + O[v * 3 + k] - (k ? C[k] : C[0] * s)), d = hypot(...p); if (d < r) { const flat = r * r - p[0] * p[0] - p[1] * p[1]; if (flat > 0 && p[2] > 0) O[v * 3 + 2] += sqrt(flat) - p[2]; } } }
  const { lips, inner } = B.mouth; return { sets, inner, lips: Object.fromEntries(Object.entries(lips).map(([n, l]) => [n, { corner: l.corner.map((c) => c.map((x) => x * size)), jaw: l.jaw.map((x) => x * size), rim: l.rim.map((x) => x * size), wide: l.wide }])) };
}

/**
 * The movements as shifts of the base mesh. @param {object} B base @param {ArrayLike<number>} A face at rest @param {object} D its sheet @param {object} shaped what sculpt() gave back
 * @returns {{ sets: Record<string, Float64Array>, lips: Record<string, object> }}
 */
export function expressions(B, A, D, shaped) {
  const { nb, loop, twin } = topology(B), K = REST.k, Q = D.mouth, line = curve(Q.line), cx = line.at(-1)[0], E = D.eye, R = E.r, at = (v) => [A[v * 3], A[v * 3 + 1], A[v * 3 + 2]], body = [...B.groups.body].filter((v) => A[v * 3 + 1] > D.from), ball = (x, y, r) => sqrt(max(r * r - (x - E.c[0]) ** 2 - (y - E.c[1]) ** 2, (r * 0.3) ** 2)), place = ([x, y]) => [(x - REST.c[0]) * K, D.at[1] - (y - REST.c[1]) * K];
  const lineAt = (x) => { x = abs(x); if (x >= cx) return line.at(-1)[1]; let i = 1; while (line[i][0] < x) i++; return lerp(line[i - 1][1], line[i][1], (x - line[i - 1][0]) / (line[i][0] - line[i - 1][0])); };
  // lips: ring points know their share between outer edge and line, and whether they belong above or below
  const lip = new Map(); for (const { from: [a, b], k } of Q.rings) loop(a, b).forEach((v, i) => { if (i > 19) return; const h = { up: i <= 11, k: clamp(k), end: i === 11 }; lip.set(v, h); lip.set(twin(v), h); });
  const deep = new Map(); { let front = loop(...Q.rings.at(-1).from); for (let r = 0; r < 14; r++) { const n = []; for (const v of front) for (const u of nb.get(v) ?? []) if (!lip.has(u) && !deep.has(u)) { deep.set(u, deep.get(v) ?? v); n.push(u); } front = n; } }
  const lids = new Map(); shaped.lids.forEach((l, j) => l.forEach(([v], i) => { const upper = i > 21 || i < 9, t = upper ? ((i + 7) % 28) / 16 : clamp((21 - i) / 12); for (const [u, s] of [[v, 1], [twin(v), -1]]) lids.set(u, { j, s, upper, side: clamp(4 * t * (1 - t) * 1.15) }); })); const pocket = new Map(); { let front = shaped.lids[0].flatMap(([v]) => [v, twin(v)]); for (let r = 0; r < 6; r++) { const n = []; for (const v of front) for (const u of nb.get(v)) if (!lids.has(u) && !pocket.has(u)) { pocket.set(u, pocket.get(v) ?? v); n.push(u); } front = n; } }
  const still = body.filter((v, i) => { const [x, y, z] = at(v); return i % 9 === 0 && (y < D.from + 0.02 || z < 0.03 || abs(x) > 0.088 || y > D.at[1] + 0.085); }), nearest = (x, y) => { let b = -1, bd = 1e9; for (const v of body) { const d = hypot(A[v * 3] - x, A[v * 3 + 1] - y) - A[v * 3 + 2] * 0.4; if (d < bd && !lip.has(v) && !lids.has(v)) { bd = d; b = v; } } return b; };
  const sets = {}, lips = {}, inner = [...deep.keys()].filter((v) => ![...nb.get(v)].some((u) => lip.has(u)));
  for (const name of MOVES) { if (name === 'blink') continue;
    const m = PICTURES[name] ? measure(PICTURES[name]) : { corners: [[0, 0], [0, 0]], top: [0, 0], edge: [0, 0], rim: [0, 0], low: [0, 0], nose: [0, 0], chin: [0, 0], wings: [[0, 0], [0, 0]], cheek: 0, out: 0, ...BROWS[name] }, mm = ([x, y]) => [x * K, -y * K], c = m.corners.map(mm), gap = m.rim[1] - m.edge[1];
    /** Shift of a lip point. */
    const lipShift = (p, h) => { const i = p[0] > 0 ? 1 : 0, s = clamp(abs(p[0]) / cx), f = s ** (gap < 3 ? 2.2 : (name === 'oh' ? 4.5 : h.up ? 2.2 : 3)), a = mm(h.up ? m.top : m.low), b = mm(h.up ? m.edge : m.rim), q = [lerp(a[0], b[0], h.k), lerp(a[1], b[1], h.k)], dx = lerp(q[0], c[i][0], s), dy = lerp(q[1], c[i][1], f), wide = cx + (i ? 1 : -1) * c[i][0], z = table(Q.depth, abs(p[0] + dx)) - table(Q.depth, abs(p[0])); return [dx, dy, z + m.out * (1 - s * s) - 0.0016 * max(0, wide / cx - 1) * (h.k > 0.1 ? 1 : 0)]; };
    const H = [[], []], both = (v, d, s) => { H[0].push([at(v), d, s]); H[1].push([at(v), d, s]); };
    for (const [v, h] of lip) { const p = at(v), d = lipShift(p, h); if (h.end) both(v, d, 0.001); else if (h.k < 0.5) H[h.up ? 0 : 1].push([p, d, 0.001]); }
    for (const v of still) both(v, [0, 0, 0]);
    const put = (px, d, which = 2, z = 0) => { const v = nearest(...place(px)); (which === 2 ? [0, 1] : [which]).forEach((w) => H[w].push([at(v), [...mm(d), z], 0.01])); };
    put([291, 262], [0, 0], 0); put([292, 285], m.nose, 0); m.wings.forEach((d, i) => put(N.wings[i], d, 0, 0.0008 * m.cheek)); put(N.chin.map((x, i) => x - (i ? 16 : 0)), m.chin, 1); put([291, 345], [m.chin[0] / 2 + m.low[0] / 2, m.chin[1] / 2 + m.low[1] / 2], 1); for (const s of [-1, 1]) { const w = c[s > 0 ? 1 : 0], lift = max(0, w[1]) / K; put([291 + 46 * s, 345], [m.chin[0] * 0.6 + 2 * s * m.cheek, m.chin[1] * 0.5], 1); put([291 + 74 * s, 318], [2.5 * s * m.cheek, m.chin[1] * 0.22 - m.cheek * 2]); put([291 + 50 * s, 268], [1.2 * s * m.cheek, -lift * 0.36 - m.cheek * 4], 2, 0.0066 * m.cheek); put([291 + 70 * s, 262], [1.5 * s * m.cheek, -m.cheek * 4.4], 2, 0.005 * m.cheek); put([291 + 34 * s, 288], [(w[0] / K) * 0.35, -lift * 0.42], 0, 0.0035 * m.cheek); }
    m.brows.forEach((l, i) => l.forEach((d, j) => { put(N.brows[i][j], d, 0); put([N.brows[i][j][0], N.brows[i][j][1] - 26], [d[0] * 0.3, d[1] * 0.42], 0); }));
    // lids slide over the ball
    const lidShift = (v, h) => { const p = at(v), i = h.s > 0 ? 1 : 0, dy = -K * m.lids[i][h.upper ? 0 : 1] * h.side * (h.upper ? [1, 1, 0.95, 0.8, 0.45, 0.25] : [1, 1, 1, 0.95, 0.85, 0.7])[h.j], r = hypot(abs(p[0]) - E.c[0], p[1] - E.c[1], p[2] - E.c[2]); return [0, dy, E.c[2] + ball(abs(p[0]), p[1] + dy, max(r, R + 0.0006)) - (E.c[2] + ball(abs(p[0]), p[1], max(r, R + 0.0006)))]; };
    for (const [v, h] of lids) if (h.j > 2) both(v, lidShift(v, h), 0.004);
    const F = H.map((h) => warp(h, 0.0006)), O = new Float64Array(A.length), one = (v, d) => { for (const k of S3) O[v * 3 + k] = d[k]; };
    for (const v of body) { const p = at(v), over = max(0, abs(p[0]) - cx), w = 0.0006 + over * 0.8, up = smooth(-w, w, p[1] - lineAt(p[0])), a = up > 0 ? F[0](p) : [0, 0, 0], b = up < 1 ? F[1](p) : [0, 0, 0], fade = smooth(D.from, D.from + 0.04, p[1]) * smooth(0.0, 0.05, p[2]); one(v, S3.map((k) => lerp(b[k], a[k], up) * fade)); }
    for (const [v, h] of lip) one(v, lipShift(at(v), h)); for (const [v, u] of deep) one(v, S3.map((k) => O[u * 3 + k])); for (const [v, h] of lids) if (h.j < 4) one(v, lidShift(v, h)); for (const [v, u] of pocket) one(v, S3.map((k) => O[u * 3 + k]));
    sets[name] = O; lips[name] = { corner: c, jaw: mm(m.chin), rim: mm(m.rim), wide: (c[1][0] - c[0][0]) / 2 / cx };
  }
  return { sets, lips, inner };
}
