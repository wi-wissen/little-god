// A cloak: the long cloth that hangs from the shoulders and is open in front, a cowl laid around neck and shoulders, and the clasp that holds it.
import { fringes } from './parts-fur.mjs';
import { clamp, smooth } from './mesh.mjs';

const { abs, asin, cos, exp, hypot, min, PI, sign, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, E = 0.93;
/** Value of a table [[share, value], …] at u, soft between the entries. */
const soft = (l, u) => { let i = 1; while (i < l.length - 1 && l[i][0] < u) i++; const [a, b] = [l[i - 1], l[i]], t = clamp((u - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], t * t * (3 - 2 * t) * 0.6 + t * 0.4); };

/**
 * Everything in points of the body sheet. u runs once around the person: from the edge on the left of the front view along that side, behind, and back to the other edge.
 * @param {object} kit
 * @param {{ body?: object, cowl?: object, clasp?: { x: number, y: number, r: number, thick?: number } }} o
 * body: { from, to, half, back, front, open: [left edge, right edge], hem: [[u, height], …], off, folds (metres at the hem), count } – tables as in parts-tail.mjs;
 * body.ends: [[height, degrees from the front], …] instead of open: where both edges hang (over 90 = behind the arms); square: 0.93 round … 0.5 a flat back with round corners, room for elbows;
 * body.fringe: { count, long } threads along the hem, see parts-fur.mjs;
 * cowl: { half, back, front: outlines by height, start: x where it begins in front (below the clasp), top: [[u, height], …] at the neck, edge: [[u, height], …] lower edge, off, rolls: number of folds around the neck, deep: metres };
 * part: name of the mesh, so that cloth and cowl can be shown apart; cowl.blend: how much of the cowl goes along with a raised arm (0.55); cowl.grip: share of the arm in it, the rest is the collar bone (0.55); cowl.span: metres from the middle where the arm begins and has all of it ([0.11, 0.27]); cowl.border: border of keys along the lower edge, { from, to } shares of the height, see border(); it is made by kit.trim(), after brooches have found the cloth;
 * clasp: round brooch, middle and radius in the front view
 */
/**
 * Border of keys: a band of its own over the edge of a garment, coloured by the drawn key strip of another garment (box `tab`, which runs downwards).
 * @param {object} kit @param {(u: number, w: number) => number[]} at u: along the band, w: 0 upper … 1 lower edge, 2: turned in @param {(p: number[], u: number, w: number) => object} bind @param {{ reps?: number, cols?: number, part?: string, box?: string, dye?: string, piece?: number[], turned?: boolean }} o piece: share of the strip that is repeated
 */
export function border({ put, D }, at, bind, { reps = 12, cols = 6, part = 'border', box = 'tab', dye = 'tab', piece = [0.3, 0.7], turned = false }) {
  const m = { p: [], w: [], uv: [], tri: [] }, W = turned ? [0, 1, 2] : [0, 1];
  for (let r = 0; r < reps; r++) { const o = m.p.length; for (let i = 0; i <= cols; i++) for (const w of W) { const u = (r + i / cols) / reps, p = at(u, w); m.p.push(p); m.w.push(bind(p, u, Math.min(1, w))); m.uv.push([w === 2 ? 0.97 : 0.03 + 0.94 * w, lerp(piece[0], piece[1], i / cols)]); }
    for (let i = 0; i < cols; i++) for (let j = 0; j < W.length - 1; j++) { const a = o + i * W.length + j, b = a + W.length; m.tri.push([a, a + 1, b], [b, a + 1, b + 1]); } }
  const [A, B, C] = m.tri[0].map((v) => m.p[v]), e = [0, 1, 2].map((c) => B[c] - A[c]), f = [0, 1, 2].map((c) => C[c] - A[c]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], mid = m.p.reduce((s, p) => s.map((v, c) => v + p[c] / m.p.length), [0, 0, 0]);
  if ((A[0] - mid[0]) * n[0] + (A[2] - mid[2]) * n[2] < 0) m.tri = m.tri.map(([a, b, c]) => [a, c, b]);
  put(part, m, { box: D.boxes[box], dye, kind: 'wool' });
}

export function cloak(kit, { body, cowl, clasp, part = 'cloak' }) {
  const { D, k, X, Y, Z, tableY, put, sheet, waist, all, P } = kit, tables = (o) => ({ H: tableY(o.half, (v) => v * k, 0.015), B: tableY(o.back, Z, 0.015), F: tableY(o.front, Z, 0.015), e: o.square ?? E });
  /** Point of the outline at an angle (0 = in front) and height, moved outwards. */
  const round = ({ H, B, F, e }, a, y, m) => { const s = sin(a), c = cos(a), h = H(y), b = B(y), f = F(y), d = (f - b) / 2, l = hypot(s * d, c * h) || 1; return [sign(s) * abs(s) ** e * h + s * d / l * m, y, (b + f) / 2 + sign(c) * abs(c) ** e * d + c * h / l * m]; };
  /** Hangs from the shoulders; what lies on the upper arm goes along with it a little. */
  const bind = (arm, grip = 0.55, [from, to] = [0.11, 0.27]) => (p) => { const t = smooth(waist - 0.3, waist + 0.2, p[1]), q = arm * smooth(from, to, abs(p[0])), s = p[0] > 0 ? 'L' : 'R'; return { chest: (0.45 + 0.55 * t) * (1 - q), spine: 0.3 * (1 - t) * (1 - q), hips: 0.25 * (1 - t) * (1 - q), [`clav${s}`]: q * (1 - grip), [`arm${s}`]: q * grip }; };
  if (body) {
    const T = tables(body), { from, to, open, hem = [[0, to], [1, to]], ends, off = 0, folds = 0.014, count = 13, seed = 0 } = body, y0 = Y(from), y1 = Y(to), edge = ends ? null : open.map((l) => tableY(l, X, 0.01)), stop = ends && tableY(ends, (v) => v * PI / 180, 0.02), angle = (x, y) => { const s = min(0.999, abs(x) / T.H(y)) ** (1 / E); return sign(x) * asin(s); };
    const place = (u, v) => { const y = lerp(y0, Y(soft(hem, u)), v), a = stop ? lerp(2 * PI - stop(y), stop(y), u) : lerp(angle(edge[0](y), y) + 2 * PI, angle(edge[1](y), y), u), t = smooth(0, 0.75, v), wave = 0.62 * sin(a * count + seed + 0.8 * sin(v * 2.2)) + 0.38 * sin(a * count * 1.63 + 2 + seed), rim = smooth(0.05, 0, min(u, 1 - u)); return round(T, a, y, off + folds * t * wave * (1 - 0.7 * rim) + 0.005 * rim); };
    put(part, sheet(200, 30, place, bind(0), { turn: 0.005, ends: [0, 1, 1, 1], flip: true }), { box: D.boxes.cloak, dye: 'cloak', kind: 'wool', loose: (p) => 1.1 * clamp((y0 - p[1]) / (y0 - y1)) ** 2 });
    if (body.fringe) fringes(kit, place, bind(0), { box: 'cloak', dye: 'cloak', ...body.fringe });
  }
  if (cowl) {
    const T = tables(cowl), { start, top, edge, off = 0.004, rolls = 5, deep = 0.009 } = cowl, a0 = asin(clamp(X(start) / T.H(Y(edge[0][1])), -1, 1));
    const fall = (u, v) => { const y = lerp(Y(soft(top, u)), Y(soft(edge, u)), v), a = a0 + u * -2 * PI, w = v * rolls * PI * 2 + 1.5 * sin(a + 0.6) + 0.7 * sin(2 * a), calm = smooth(0, 0.1, v) * smooth(1, 0.72, v), near = exp(-((min(u, 1 - u) / 0.05) ** 2)); return round(T, a, y, off + deep * calm * (0.35 + abs(sin(w / 2)) ** 0.7 - 0.6) * (1 - 0.8 * near) + 0.006 * smooth(0.12, 0, v)); }, hold = bind(cowl.blend ?? 0.55, cowl.grip, cowl.span);
    put('cloak', sheet(144, 30, fall, hold, { turn: 0.006, ends: [1, 1, 0, 0], flip: true }), { box: D.boxes.cowl, dye: 'cowl', kind: 'wool', loose: (p) => 0.25 * clamp((Y(cowl.edge[0][1]) - p[1]) / 0.3) });
    if (cowl.border) { const { from = 0.8, to = 1, off: out = 0.004, ends: [e0, e1] = [0, 1], ...o } = cowl.border, away = (u, v) => { const p = fall(u, v), y = p[1], z = (T.B(y) + T.F(y)) / 2, l = hypot(p[0], p[2] - z) || 1; return [p[0] * (1 + out / l), y, z + (p[2] - z) * (1 + out / l)]; }; kit.trim = () => border(kit, (u, w) => away(lerp(e0, e1, u), lerp(from, to, w)), hold, o); }
    kit.cowlZ = (x, y) => { const h = T.H(y), s = min(0.97, abs(x) / h); return (T.B(y) + T.F(y)) / 2 + (1 - s ** (2 / E)) ** (E / 2) * (T.F(y) - T.B(y)) / 2 + off; };
  }
  if (clasp) {
    const { x, y, r, thick = 0.009 } = clasp, z = (kit.cowlZ?.(X(x), Y(y)) ?? 0.1) + 0.004, lean = kit.cowlZ ? (kit.cowlZ(X(x), Y(y) - 0.02) - kit.cowlZ(X(x), Y(y) + 0.02)) / 0.04 : 0, side = kit.cowlZ ? (kit.cowlZ(X(x) + 0.02, Y(y)) - kit.cowlZ(X(x) - 0.02, Y(y))) / 0.04 : 0;
    put('clasp', sheet(40, 12, (u, v) => { const a = u * 2 * PI, q = v < 0.12 ? 1 : 1 - (v - 0.12) / 0.88, dx = sin(a) * q * r * k, dy = cos(a) * q * r * k, up = v < 0.06 ? 0 : thick * (0.75 + 0.25 * smooth(0.98, 0.86, q) * 0 + 0.45 * (1 - q * q) + 0.25 * exp(-(((q - 0.9) / 0.07) ** 2))); return [X(x) + dx, Y(y) + dy, z - lean * dy + side * dx + up]; }, () => ({ chest: 1 }), { flip: true, q: (u, v) => { const a = u * 2 * PI, q = v < 0.12 ? 1 : 1 - (v - 0.12) / 0.88; return [X(x) + sin(a) * q * r * k, Y(y) + cos(a) * q * r * k, z]; } }), { box: D.boxes.clasp, dye: 'clasp', kind: 'leather' });
  }
}
