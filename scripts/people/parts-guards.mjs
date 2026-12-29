// Guards for the limbs: bracers around the forearm, greaves around the shin (each on one bone), and the bare knee between skirt and greave.
import { add, clamp, cross, smooth, sub, unit } from './mesh.mjs';
import { rigid, rivets, shell, soft } from './parts-plate.mjs';

const { abs, cos, exp, hypot, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} kit
 * @param {{ from?: number, to?: number, r: number[][], deep?: number, thick?: number, bands?: number[][], studs?: number[][], long?: number, dye?: string, kind?: string }} o
 * from, to: 1 elbow … 2 wrist; r: [place, half width in points]; deep: depth ÷ width; thick, bands: raised straps [place, width]; studs: [place, number]; drift: [place, points] how far the forearm of the side view lies before the upper arm
 */
export function bracers(kit, { from = 1.3, to = 1.95, r, deep = 1.05, thick = 2, bands = [], studs = [], drift = [[1, 0]], dye = 'bracers', kind = 'plate' }) {
  const { put, D, armAt, drawnArm, k } = kit, list = [];
  for (const s of ['L', 'R']) {
    const q = s === 'L' ? 1 : -1, bump = (t) => { let h = 0; for (const [at, w] of bands) h += smooth(w * 0.55, w * 0.42, abs(t - at)); return h; }, w = { [`fore${s}`]: 1 };
    const shape = (t, a, more = 0) => { const h = (soft(r, t) + thick) * k + 0.0028 * clamp(bump(t)) + 0.0025 * smooth(from + 0.035, from, t) + 0.002 * smooth(to - 0.03, to, t) + more; return [t, a * q, h, h * deep, 0]; };
    put('leather', shell(kit, 28, 16, (u, v) => armAt(s, ...shape(lerp(from, to, v), u * 2 * PI + PI)), rigid(w), { turn: 0.004, ends: [1, 1, 0, 0], centre: armAt(s, (from + to) / 2, 0, 0, 0, 0), q: (u, v) => add(drawnArm(s, ...shape(lerp(from, to, v), u * 2 * PI + PI)), [0, 0, 1], soft(drift, lerp(from, to, v)) * k) }), { box: D.boxes[`bracer${s}`], dye, kind });
    for (const [t, n] of studs) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * PI, p = armAt(s, ...shape(t, a)); list.push({ p, n: unit(sub(p, armAt(s, t, 0, 0, 0, 0))), r: 0.0042, bind: w }); }
  }
  rivets(kit, list);
}

/** Tables [height, middle from the axis, half width, middle in the side view, half depth] in points → place around a leg. */
const leg = ({ tableY, k, Z, Y }, rows, q) => { const [x, w, z, d] = [(v) => v * k, (v) => v * k, Z, (v) => v * k].map((f, c) => tableY(rows.map((r) => [r[0], r[c + 1]]), f, 0.012)); return (a, py, more = 0) => { const y = Y(py), s = sin(a), c = cos(a), h = w(y), b = d(y), l = hypot(s * b, c * h) || 1; return [q * x(y) + s * h + s * b / l * more, y, z(y) + c * b + c * h / l * more]; }; };

/** Bare leg from under the skirt into the greave: skin of the drawing. */
export function legs(kit, { rows, dye = 'legs' }) {
  const { put, D, J } = kit;
  for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1, at = leg(kit, rows, q), knee = J[`shin${s}`].at[1]; put('legs', shell(kit, 20, 14, (u, v) => at(u * 2 * PI + PI, lerp(rows[0][0], rows.at(-1)[0], v)), (p) => { const t = smooth(knee + 0.045, knee - 0.045, p[1]); return { [`leg${s}`]: 1 - t, [`shin${s}`]: t }; }, {}), { box: D.boxes[`leg${s}`], dye, kind: 'skin' }); }
}

/**
 * Greaves on the shin.
 * @param {object} kit
 * @param {{ rows: number[][], straps?: number[][], cross?: number[][], cuff?: { from: number, to: number, out?: number, flaps?: number }, plaque?: { side?: 'L' | 'R', y: number, long: number, wide: number }, studs?: number[][], thick?: number, dye?: string, kind?: string }} o points of the body sheet;
 * rows as in legs(); straps: [height, width]; cross: [from, to] two straps that cross; cuff: turned-down upper edge with pointed flaps; plaque: shield of metal at the knee (one side or both); studs: [height, number]
 */
export function greaves(kit, { rows, straps = [], cross: X = [], cuff, plaque, studs = [], thick = 0.004, dye = 'greaves', kind = 'plate' }) {
  const { put, D, Y, k } = kit, list = [];
  for (const s of ['L', 'R']) {
    const q = s === 'L' ? 1 : -1, at = leg(kit, rows, q), bind = { [`shin${s}`]: 1 }, y0 = rows[0][0], y1 = rows.at(-1)[0], [bx, by, bw, bh] = D.boxes[`greave${s}`], part = 'greaves', mid = at(0, (y0 + y1) / 2); mid[2] = at(PI / 2, (y0 + y1) / 2)[2]; mid[0] = q * rows[1][1] * k;
    const strap = (a, y) => { let h = 0; for (const [m, w] of straps) h = Math.max(h, smooth(w * 0.62, w * 0.45, abs(y - m))); for (const [f, t] of X) for (const e of [1, -1]) h = Math.max(h, smooth(5.2, 3.8, abs(y - lerp(f, t, 0.5 + 0.5 * e * sin(a))))); return h; };
    const wall = (a, y) => at(a, y, thick + 0.0032 * strap(a, y));
    put(part, shell(kit, 30, 34, (u, v) => wall(u * 2 * PI + PI, lerp(y0, y1, v)), rigid(bind), { turn: 0.003, ends: [1, 1, 0, 0] }), { box: [bx, by + bh * 0.27, bw, bh * 0.73], dye, kind });
    if (cuff) { const { from, to, out = 6, flaps = 4 } = cuff, edge = (a) => to - 0.24 * (to - from) * (0.5 + 0.5 * cos(a * flaps)), round = (u, v) => { const a = u * 2 * PI + PI, w = clamp((v - 0.1) / 0.9), y = lerp(from, edge(a), w); return at(a, y, thick + 0.003 + (out * k) * w ** 0.8 * (0.7 + 0.3 * cos(a * flaps + PI)) + 0.002 * exp(-(((w - 0.1) / 0.08) ** 2)) - (v < 0.1 ? 0.004 : 0)); };
      put(part, shell(kit, 40, 8, round, rigid(bind), { turn: 0.004, ends: [0, 1, 0, 0] }), { box: [bx, by, bw, bh * 0.26], dye, kind }); for (let i = 0; i < flaps * 2; i++) { const a = (i + 0.5) / flaps / 2 * 2 * PI, p = round(a / 2 / PI + 0.5, 0.35); list.push({ p, n: unit([sin(a), 0, cos(a)]), r: 0.0042, bind }); } }
    if (plaque && (!plaque.side || plaque.side === s)) { const { y, long, wide } = plaque, at2 = (u, v) => { const w = wide / 2 * k * (1 - 0.94 * smooth(0.45, 1, v) ** 1.3) * (0.9 + 0.1 * sin(v * 3)), x = (u - 0.5) * 2, f = at(0, y + long * v); return [f[0] + x * w, Y(y + long * v), f[2] + thick + (cuff?.out ?? 0) * k * 0.75 + 0.008 - x * x * w * 0.35 + 0.0035 * smooth(0.6, 0.95, abs(x)) + 0.004 * exp(-(((v - 0.3) / 0.12) ** 2) - (x / 0.3) ** 2)]; };
      put('metal', shell(kit, 8, 10, at2, rigid(bind), { turn: 0.004, ends: [1, 1, 1, 1], centre: at(PI, y) }), { box: D.boxes.metal, dye: 'metal', kind: 'metal' }); }
    for (const [y, n] of studs) for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) / n * 2 * PI, p = wall(a, y), t = sub(wall(a + 0.05, y), wall(a - 0.05, y)), o = unit(cross([0, 1, 0], t)); list.push({ p, n: o, r: 0.004, bind }); }
  }
  rivets(kit, list);
}
