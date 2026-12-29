// Skirts of soldiers: pleated cloth layers (kilt) and a skirt of hard straps or lamellae (lames), whose plates swing with the legs without bending.
import { cross, smooth, sub, unit } from './mesh.mjs';
import { fringes } from './parts-fur.mjs';
import { table } from './sculpt.mjs';
import { outline, swing } from './parts-belt.mjs';
import { rigid, rivets, shell } from './parts-plate.mjs';

const { abs, atan2, cos, floor, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/** The long skirt's hold on the bones; behind the legs and towards the hem more of it hangs on the shin of its side */
const kicked = ({ hung, hip, zc }, kick) => (kick ? (p) => {
  const h = hung(p), f = kick * smooth(0.25, 0.8, (hip - p[1]) / hip) * smooth(0.07, -0.12, p[2] - (zc ?? 0)); if (f <= 0) return h;
  const s = smooth(-0.07, 0.07, p[0]), w = Object.fromEntries(Object.entries(h).map(([b, x]) => [b, x * (1 - f)])); for (const [b, x] of [['legL', 0.2 * s], ['shinL', 0.8 * s], ['legR', 0.2 * (1 - s)], ['shinR', 0.8 * (1 - s)]]) w[b] = (w[b] ?? 0) + x * f; return w;
} : hung);

/**
 * Pleated layer. Tables as in outline(); pleats: number, deep: metres at the hem, off: metres outside of the outline; hem: [[u, height], …] instead of to (0 behind, 0.25 left in the front view, 0.5 in front);
 * long: a skirt below the knee, it swings with the shins too; fringe: { count, long } threads along the hem; part: name of the mesh; turn: thickness of the hem, 0 = single cloth (deep pleats would push the turned edge through the front);
 * kick: 0 to 1, with `long`: how far the cloth behind goes with the calf, so that the heel does not come through it in a stride
 * @param {object} kit
 */
export function kilt(kit, { from, to, pleats = 32, deep = 0.008, off = 0, dye = 'kilt', box = dye, rows = 9, hem, long = false, fringe, part = 'kilt', turn = long ? 0.008 : 0.003, kick = 0, ...o }) {
  const { put, D, fall } = kit, hung = long ? kicked(kit, kick) : swing(kit), at = outline(kit, o), n = 6, place = (u, v) => { const a = u * 2 * PI + PI, x = u * pleats, i = floor(x + 1e-6), f = x - i, wave = f < 0.68 ? smooth(0, 0.2, f) : smooth(1, 0.72, f), r = 0.75 + 0.5 * abs(sin(i % pleats * 12.9)), p = at(a, lerp(from, hem ? table(hem, u) : to, v), off + deep * r * (0.35 + 0.65 * v) * (wave - 0.6)); p[1] += 0.003 * sin(i % pleats * 5.1) * v; return p; };
  put(part, kit.sheet(pleats * n, rows, place, hung, { turn }), { box: D.boxes[box], dye, kind: 'linen', loose: (p) => fall(p) * 0.7 });
  if (fringe) fringes(kit, place, hung, { box, dye, ...fringe });
}

/**
 * Hard skirt: `panels` around the hips (gaps between them), each of `rows` overlapping plates. One row of long panels = straps, several rows = lamellae.
 * @param {object} kit
 * @param {{ from: number, to: number, panels?: number, rows?: number, off?: number, gap?: number, thick?: number, step?: number, studs?: number, skip?: number[][], part?: string, box?: string, dye?: string, kind?: string }} o
 * from, to: heights in points; off: metres outside of the hull; gap: share of a panel left free; step: how far a row stands off the next below (metres); studs: rivets on every plate; skip: [from, to] degrees without panels (0 = front)
 */
export function lames(kit, { from, to, panels = 8, rows = 4, off = 0.008, gap = 0.08, thick = 0.004, step = 0.004, studs = 2, skip = [], part = 'plate', box = 'plate', dye = 'plate', kind = 'plate' }) {
  const { put, D, ring, Y } = kit, hung = swing(kit), list = [];
  for (let i = 0; i < panels; i++) for (let j = 0; j < rows; j++) {
    const m = (i + 0.5) / panels * 2 * PI, deg = atan2(sin(m), cos(m)) * 180 / PI; if (skip.some(([a, b]) => deg > a && deg < b)) continue;
    const half = PI / panels * (1 - gap), h = (to - from) / rows, y0 = from + j * h, y1 = y0 + h * (rows > 1 ? 1.22 : 1), ends = rows === 1, at = (u, v, more = 0) => { const y = lerp(y0, y1, v) - (ends ? 6 * abs(u * 2 - 1) ** 2 * smooth(0.8, 1, v) : 0), a = m + (u - 0.5) * 2 * half; return ring(a, Y(y), off + step * v * (rows > 1 ? 1 : 0.5) + 0.0015 * smooth(0.6, 1, abs(u * 2 - 1)) + more); };
    const mid = at(0.5, 0.5), w = hung(mid), sum = Object.values(w).reduce((x, q) => x + q, 0); for (const b in w) w[b] /= sum;
    put(part, shell(kit, rows > 1 ? 6 : 4, rows > 1 ? 3 : 5, at, rigid(w), { turn: thick, ends: [1, 1, 1, 1], centre: [0, mid[1], 0] }), { box: D.boxes[box], dye, kind });
    for (let s = 0; s < studs; s++) { const u = rows > 1 ? (s + 0.5) / studs : 0.5, v = rows > 1 ? 0.3 : 0.86 - s * 0.3, p = at(u, v), n = unit(cross(sub(at(u, v - 0.05), at(u, v + 0.05)), sub(at(u + 0.05, v), at(u - 0.05, v)))); list.push({ p, n: n[0] * p[0] + n[2] * p[2] > 0 ? n : n.map((q) => -q), r: rows > 1 ? 0.0036 : 0.0055, bind: w }); }
  }
  rivets(kit, list, { part: part === 'plate' ? 'metal' : part });
}
