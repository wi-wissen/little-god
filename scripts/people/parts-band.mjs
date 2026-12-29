// Upright collar of a shirt (band collar), open in front: a closed wall of cloth with a round upper edge. It keeps clear of the neck and sinks into shirt, waistcoat or cowl below, so its lower edge is always clean.
// A part of its own (`neckband`): thinned together with the shirt it gets corners.
import { clamp, smooth } from './mesh.mjs';

const { cos, max, min, PI, sin } = Math;

/**
 * @param {object} kit @param {{ high: number, gap: number, lean?: number, lift?: number, sink?: number, clear?: number, thick?: number, round?: number, box?: string, kind?: string }} o
 * high: points; gap: half of the opening in front (share of the round); lean: how far the upper edge stands off (metres); lift: height of its foot above the neck edge;
 * sink: how deep it goes into the cloth below; clear: least distance to the neck at the foot, nearly twice as much above, where the neck bends; thick: metres; round: segments around (24 triangles each)
 */
export function band({ D, k, put, sheet, on, top, skin, zc, size }, { high, gap, lean = 0.002, lift = -0.006, sink = 0.012, clear = 0.004, thick = 0.0032, round = 72, box = 'collarBand', kind = 'linen' }) {
  const N = round, STEPS = 6, h = high * k, turn = (u) => (0.5 + gap + u * (1 - 2 * gap)) * 2 * PI + PI, foot = [], low = [], wide = Array.from({ length: STEPS + 1 }, () => []);
  const calm = (l, r) => { for (let n = 0; n < r; n++) { const c = l.slice(); for (let i = 1; i < N; i++) l[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) / 4; } return l; };
  for (let i = 0; i <= N; i++) {
    const a = turn(i / N), p = on(a / 2 / PI - 0.5), o = [sin(a), 0, cos(a)], r = Math.hypot(p[0], p[2] - zc), y = p[1] + lift; foot.push(y);
    for (let j = 0; j <= STEPS; j++) { const t = j / STEPS, neck = skin([0, y + h * t, zc], o, false); const near = neck !== null && neck < r + 0.03 ? neck + clear * (1 + 0.9 * t) : 0; wide[j].push(max(near && r + 0.0015 + lean * t - 0.75 * t * max(0, r - near - 0.003), near || r + 0.0015 + lean * t)); }
    const d = top([o[0] * (r + thick), y + 0.12, zc + o[2] * (r + thick)], [0, -1, 0], false); low.push(clamp(d === null ? 0 : d - 0.12, -0.004, 0.03) + sink * size);
  }
  // the cut edge of the neck is ragged; the collar is not. Smoothing must not bring it back to the skin, so the widest place counts
  calm(foot, 30); calm(low, 20); for (let j = 0; j <= STEPS; j++) { const l = wide[j], w = l.map((_, i) => max(...l.slice(max(0, i - 4), i + 5))); wide[j] = calm(w, 12); }
  const out = (i, t) => { const f = clamp(t) * STEPS, j = min(STEPS - 1, Math.floor(f)); return wide[j][i] + (wide[j + 1][i] - wide[j][i]) * (f - j); };
  // once around the cloth: up outside, over the rounded edge, down inside. [height share, outer 1 .. inner 0]; below 0: share of the way down into the cloth
  const way = [[-1, 1], [-0.5, 1], [0, 1], [0.35, 1], [0.7, 1], [0.94, 1], [1, 0.75], [1, 0.25], [0.94, 0], [0.6, 0], [0.3, 0], [0, 0], [-1, 0]], M = way.length - 1;
  put('neckband', sheet(N, M, (u, v) => { const i = Math.round(u * N), [t, s] = way[Math.round(v * M)], a = turn(u), corner = smooth(0, 0.035, min(u, 1 - u)), r = out(i, t) + thick * s + 0.0009 * sin(a * 7) * clamp(t); return [sin(a) * r, foot[i] + (t < 0 ? low[i] * t : h * t * (0.74 + 0.26 * corner)) + 0.003 * max(0, cos(a)) * clamp(t), zc + cos(a) * r]; }, (p, u, v) => { const t = clamp(way[Math.round(v * M)][0]); return { chest: 1 - 0.65 * t, neck: 0.65 * t }; }, { flip: true }), { box: D.boxes[box], dye: box, kind });
}
