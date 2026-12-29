// Quilted clothes of the ash people: the breast cloth over the shirt with its padded border, padded rolls and ropes around neck and waist, short wide sleeves over bare arms.
import { add, border as rim, calm, clip, compact, hem, normals, relax, smooth, sub, thin, unit, cross } from './mesh.mjs';
import { shell, touch } from './parts-plate.mjs';
import { table } from './sculpt.mjs';

const { abs, cos, max, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/** Closed or open tube along points in space with a normal each. round(u, v): share of the radius (relief). */
function pipe({ sheet }, line, out, [r, d], bind, { cols = 6, closed = false, round = () => 1 } = {}) {
  const n = line.length - 1, at = (j) => line[closed ? (j + n) % n : Math.max(0, Math.min(n, j))];
  const m = sheet(cols, n, (u, v) => { const j = Math.round(v * n), T = unit(sub(at(j + 1), at(j - 1))), o = out[closed ? j % n : j], N = unit(sub(o, T.map((q) => q * (o[0] * T[0] + o[1] * T[1] + o[2] * T[2])))), S = cross(T, N), a = u * 2 * PI, g = round(u, v), end = closed ? 1 : smooth(-0.001, 0.02, v) * smooth(1.001, 0.98, v) * 0.7 + 0.3; return add(add(at(j), S, cos(a) * r * g * end), N, sin(a) * d * g * end); }, bind); m.uv = m.uv.map(([u, v]) => [v, u]); return m;
}

/**
 * Breast cloth: the shirt itself, lifted and cut. It hangs over both shoulders and is as wide in front as behind.
 * @param {object} kit
 * @param {{ wide: number[][], hem: number, neck?: number, off?: number, thick?: number, border?: number, box?: [string, string], dye?: string, borderDye?: string }} o
 * wide: [height, half width] in points; hem: lower edge; neck: how far it stays off the neck edge (points); off: metres above the shirt; border: half width of the padded border (points), ends: height where it goes under the cap; like: { top, high, step, x }: strip of the front view (from top, high points) that gives the picture for every strip above it (step points), x: how much narrower it is
 */
export function bib(kit, { wide, hem: low, neck = 0, off = 0.009, thick = 0.006, border = 0, ends, like, boxes = ['bib', 'bibBack'], dyes = boxes, borderDye = 'border', part = 'bib' }) {
  const { put, D, Y, k, parts, tableY, zc, on } = kit, src = parts.blouse, id = new Map(), m = { p: [], w: [], a: {}, tri: [] }, key = (p) => p.map((x) => Math.round(x * 2e4)).join();
  for (const t of src.tri) { const q = t.map((v) => { const s = key(src.p[v]); if (!id.has(s)) { id.set(s, m.p.length); m.p.push(src.p[v].slice()); m.w.push(src.w[v]); } return id.get(s); }); if (new Set(q).size === 3) m.tri.push(q); }
  const W = tableY(wide, (v) => v * k, 0.012), y0 = Y(low), away = (p) => { let d = 9, side = 1; for (let i = 0; i < 48; i++) { const q = on(i / 48), a = (i / 48) * 2 * PI + PI, e = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (e < d) { d = e; side = (p[0] - q[0]) * sin(a) - (p[1] - q[1]) * 0.8 + (p[2] - q[2]) * cos(a); } } return side > 0 ? d : -d; }, g = (p) => max(abs(p[0]) - W(p[1]), y0 - p[1]);
  const edge = new Set(rim(m).flat()); relax(m, 6, (i) => (edge.has(i) ? 1 : 0)); calm(m, 4); const n = normals(m.p, m.tri); m.p = m.p.map((p, i) => add(p, n[i], off));
  clip(m, g); if (neck) clip(m, (p) => neck * k - away(p)); compact(m); kit.fine = { p: m.p.slice(), tri: m.tri.map((t) => t.slice()) }; Object.assign(m, thin(m, 1500)); delete m.n; hem(m, thick, 0.002);
  const top = max(...m.p.map((p) => p[1])), mapW = 2 * max(...m.p.map((p) => abs(p[0]))) * 1.02, mapH = (top - y0) * 1.5;
  for (const s of [1, -1]) { const c = compact({ p: m.p.slice(), n: m.n.slice(), w: m.w.slice(), a: {}, tri: m.tri.filter((t) => (t.reduce((z, v) => z + m.p[v][2], 0) / 3 > zc ? 1 : -1) === s).map((t) => t.slice()) }); c.uv = c.p.map((p) => { const over = max(0, 0.06 - (p[2] - zc) * s) * 0.9 * smooth(top - 0.07, top - 0.01, p[1]); return [0.5 + p[0] / mapW, (top - p[1] + 0.055 - over) / mapH]; }); const i = s > 0 ? 0 : 1, into = { box: D.boxes[boxes[i]], dye: dyes[i], kind: 'wool' }; if (!like) { put(part, c, into); continue; }
    // the drawing shows the quilt whole only in one strip: every strip of the cloth takes its picture from there, the back too
    const strips = new Map(); for (const t of c.tri) { const y = D.floor - t.reduce((q, v) => q + c.p[v][1], 0) / 3 / k, b = max(0, Math.ceil((like.top - y) / like.step)); if (!strips.has(b)) strips.set(b, []); strips.get(b).push(t); }
    for (const [b, tri] of strips) { const o = compact({ p: c.p.slice(), n: c.n.slice(), w: c.w.slice(), a: { uv: c.uv.slice() }, tri: tri.map((t) => t.slice()) }); o.uv = o.a.uv; delete o.a.uv; const y1 = Y(like.top - (b - 1) * like.step), high = Y(like.top + like.high), z = 0.2; o.q = o.p.map((p) => { const x = p[0] * s * (b ? like.x : 1); return [x, b ? high + (p[1] - y1) * like.high / like.step : p[1], z - x * x * 1.5]; }); put(part, o, into); }
  }
  // what lies deep under it is not needed
  const deep = src.tri.map((t) => t.every((v) => { const p = src.p[v]; return g(p) < -0.022 && away(p) > 0.03; })); src.tri = src.tri.filter((_, i) => !deep[i]); src.dye = src.dye.filter((_, i) => !deep[i]);
  { const t = src.tri.map((q) => q.some((v) => src.p[v][1] > y0 + 0.1 && away(src.p[v]) < -0.004)); src.tri = src.tri.filter((_, i) => !t[i]); src.dye = src.dye.filter((_, i) => !t[i]); } // the roll closes the neck edge
  if (!border) return;
  const bind = (p) => { let b = 0, d = 9; m.p.forEach((q, i) => { const e = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (e < d) { d = e; b = i; } }); return m.w[b]; };
  for (const back of [false, true]) for (const s of [-1, 1]) {
    const e = 0.004, pts = [], out = [], y1 = Y(ends ?? wide[0][0]); for (let i = 0; i <= 10; i++) { const y = lerp(y0 + 0.004, y1, i / 10), t = touch({ ...kit, parts: { fine: kit.fine } }, s * (W(y) - e), y, back, 0.008); pts.push(add(t.p, t.n, 0.006)); out.push(t.n); }
    put('trim', pipe(kit, pts, out, [border * k, 0.007], bind), { box: D.boxes[borderDye], dye: borderDye, kind: 'wool' });
    if (s > 0) { const p2 = [], o2 = []; for (let i = 0; i <= 12; i++) { const t = touch({ ...kit, parts: { fine: kit.fine } }, lerp(-W(y0), W(y0), i / 12) * 0.99, y0 + 0.003, back, 0.008); p2.push(add(t.p, t.n, 0.006)); o2.push(t.n); } put('trim', pipe(kit, p2, o2, [border * k * 0.8, 0.007], bind), { box: D.boxes[borderDye], dye: borderDye, kind: 'wool' }); }
  }
}

/**
 * Padded roll or rope around the waist, or (neck: true) along the neck edge.
 * @param {object} kit
 * @param {{ y?: number, r: number, thick?: number, off?: number, twist?: number, neck?: boolean, down?: number, box?: string, dye?: string, part?: string }} o
 * y: height, r: half height (points); thick: half thickness (metres); off: metres from the hull to its middle; twist: turns of a rope of two strands; down: how far below the neck edge (metres); like: [x from, x to, pieces] of the front view that give the picture all round
 */
export function roll(kit, { y, r, thick = 0.008, off = 0.006, twist = 0, like, neck = false, down = 0.004, box = 'roll', dye = box, part = 'roll', kind = 'wool', cols = 8, rows = 64 }) {
  const { put, D, X, Y, k, ring, on } = kit, n = rows, line = [], out = [];
  for (let i = 0; i <= n; i++) { const u = i / n, a = u * 2 * PI + PI; if (neck) { const p = on(u); out.push([sin(a), 0.5, cos(a)]); line.push([p[0] + sin(a) * off, p[1] - down, p[2] + cos(a) * off]); } else { out.push([sin(a), 0, cos(a)]); const p = ring(a, Y(y), off); line.push([p[0], p[1] + 0.0015 * sin(a * 3 + y), p[2]]); } }
  if (neck) for (let q = 0; q < 8; q++) { const c = line.slice(0, n); for (let i = 0; i < n; i++) line[i] = c[i].map((x, j) => (c[(i + n - 1) % n][j] + 2 * x + c[(i + 1) % n][j]) / 4); line[n] = line[0]; }
  const bind = neck ? () => ({ chest: 0.75, neck: 0.25 }) : () => ({ hips: 0.75, spine: 0.25 }), into = { box: D.boxes[box], dye, kind };
  if (!twist) {
    const m = pipe(kit, line, out, [r * k, thick], bind, { cols, closed: true, round: (u, v) => 1 + 0.03 * sin(v * 2 * PI * 9) }); if (!like) { put(part, m, into); return; }
    // every piece of the round takes its picture from the front view: the arms hide the sides
    const piece = new Map(); for (const t of m.tri) { const v = t.reduce((s, i) => s + m.uv[i][0], 0) / 3, b = Math.min(like[2] - 1, Math.floor(v * like[2])); if (!piece.has(b)) piece.set(b, []); piece.get(b).push(t); }
    for (const [b, tri] of piece) { const o = compact({ p: m.p.slice(), n: m.n.slice(), w: m.w.slice(), a: { uv: m.uv.slice() }, tri: tri.map((t) => t.slice()) }); o.uv = o.a.uv; delete o.a.uv; o.q = o.p.map((p, i) => [X(lerp(like[0], like[1], o.uv[i][0] * like[2] - b)), p[1], 0.2]); put(part, o, into); }
    return;
  }
  // a rope: two strands wound around each other
  for (const s of [0, PI]) put(part, pipe(kit, line.map((p, i) => { const a = (i / n) * 2 * PI * twist + s; return add([p[0], p[1] + sin(a) * r * k * 0.5, p[2]], out[i], cos(a) * thick * 0.45); }), out, [r * k * 0.62, thick * 0.66], bind, { cols, closed: true }), into);
}

/** Padded cap over the shoulder, open towards the body. shape as in `short`; round: degrees to both sides */
export function cap(kit, { from, to, shape, round = 100, thick = 0.008, box = 'caps', dye = box, part = 'caps', kind = 'wool' }) {
  const { put, D, armAt, drawnArm, k } = kit, c = (i) => (t) => table(shape.map((l) => [l[0], l[i]]), t) * k, [w, d, o] = [c(1), c(2), c(3)];
  for (const s of ['L', 'R']) {
    const q = s === 'L' ? 1 : -1, spot = (u, v) => { const x = u * 2 - 1, t = lerp(from, to - 0.10 * x * x, v), g = 0.002 * sin(v * 3 * PI) ** 2; return [t, x * round * PI / 180 * q, w(t) + g, d(t) + g, o(t)]; }, bind = (t) => { const g = smooth(0.12, -0.12, t); return { [`arm${s}`]: 1 - g * 0.75, [`clav${s}`]: g * 0.45, chest: g * 0.3 }; };
    put(part, shell(kit, 24, 7, (u, v) => armAt(s, ...spot(u, v)), (p, u, v) => bind(spot(u, v)[0]), { turn: thick, ends: [1, 1, 1, 1], centre: armAt(s, (from + to) / 2, 0, 0, 0, 0), q: (u, v) => drawnArm(s, ...spot(u, v)) }), { box: D.boxes[box], dye, kind });
  }
}

/**
 * Short wide sleeve with a rolled edge, worn over the arm (a bare painted arm is the common `sleeve`).
 * @param {object} kit
 * @param {{ from: number, to: number, shape: number[][], cuff?: { long: number, thick: number }, boxes?: [string, string], dye?: string, part?: string }} o shape: [place on the arm, half width, half depth, distance from the bone] as in `sleeve`; cuff: height as a share of the upper arm, thickness in metres
 */
export function short(kit, { from, to, shape, cuff, box = 'short', dye = 'short', part = 'short', kind = 'linen', turn = 0.004 }) {
  const { put, sheet, D, armAt, drawnArm, k } = kit, c = (i) => (t) => table(shape.map((l) => [l[0], l[i]]), t) * k, [w, d, o] = [c(1), c(2), c(3)];
  for (const s of ['L', 'R']) {
    const q = s === 'L' ? 1 : -1, bind = (t) => () => { const f = 0.3 * smooth(0.8, 1.05, t), g = smooth(0.12, -0.12, t); return { [`fore${s}`]: f, [`arm${s}`]: (1 - f) * (1 - g * 0.75), [`clav${s}`]: (1 - f) * g * 0.45, chest: (1 - f) * g * 0.3 }; };
    // body, then the turned-up edge as a step outwards, over its rim and back inside
    const T = [...Array.from({ length: 10 }, (_, i) => [lerp(from, cuff ? to - cuff.long : to, i / 9), 0])]; if (cuff) T.push([to - cuff.long + 0.004, cuff.thick], [to - cuff.long * 0.5, cuff.thick * 1.15], [to - 0.008, cuff.thick], [to, cuff.thick * 0.4], [to - 0.01, -0.003], [to - cuff.long, -0.005]);
    const n = T.length - 1, spot = (u, v) => { const [t, h] = T[Math.round(v * n)], a = (u * 2 * PI + PI) * q, f = 0.0022 * sin(a * 5 + t * 6 + q) * smooth(from, 0.3, t); return [t, a, w(t) + h + f, d(t) + h + f, o(t)]; };
    put(part, sheet(30, n, (u, v) => armAt(s, ...spot(u, v)), (p, u, v) => bind(T[Math.round(v * n)][0])(), { turn: cuff ? 0 : turn, q: (u, v) => drawnArm(s, ...spot(u, v)) }), { box: D.boxes[`${box}${s}`], dye, kind });
  }
}
