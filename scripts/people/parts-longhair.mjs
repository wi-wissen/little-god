// Long loose hair and a chin beard of the cold side in the picture of the painted hair: strands that come out of the volume itself, so that no edge shows where they begin.
import { add, caster, clamp, cross, smooth, sub, unit } from './mesh.mjs';
import { curve, table } from './sculpt.mjs';
import { updo } from './updo.mjs';

const { cos, max, min, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/** Closes a tube whose first and last column share place and colour, so that the far level can thin it. cols: columns of its sheet */
export function closed(m, cols) {
  const n = cols + 1, id = m.p.map((_, i) => (i % n === cols ? i - cols : i)), keep = [...new Set(id)], to = new Map(keep.map((v, i) => [v, i])), pick = (l) => l && keep.map((v) => l[v]);
  return { ...m, p: pick(m.p), n: pick(m.n), w: pick(m.w), uv: pick(m.uv), tri: m.tri.map((t) => t.map((v) => to.get(id[v]))) };
}

/** Flat strand along at(t), pointed at both ends; look(p): where its broad side faces. box: strip of the hair picture, v runs along the painted strands. */
function strand({ put, sheet }, at, look, { wide, thick, rows, bind, root = 0.3, tip = 0.06, part, box, dye, weld }) {
  const w = (t) => wide / 2 * lerp(root, 1, smooth(0, 0.3, t)) * lerp(1, tip, smooth(0.5, 1, t) ** 1.3), m = sheet(6, rows, (u, v) => {
    const p = at(v), T = unit(sub(at(min(1, v + 0.03)), at(max(0, v - 0.03)))), S = unit(cross(T, look(p))), N = unit(cross(S, T)), a = u * 2 * PI;
    return add(add(p, S, cos(a) * w(v)), N, sin(a) * thick * (w(v) / wide * 1.6 + 0.2) + 0.12 * thick * sin(3 * a));
  }, bind);
  let out = 0; m.p.forEach((p, i) => { const c = at(clamp(Math.floor(i / 7) / rows)), d = sub(p, c); out += m.n[i][0] * d[0] + m.n[i][1] * d[1] + m.n[i][2] * d[2]; });
  if (out < 0) { m.tri = m.tri.map(([a, b, c]) => [a, c, b]); m.n = m.n.map((q) => q.map((x) => -x)); }
  m.uv = m.uv.map(([u, v]) => [0.5 - 0.48 * cos(u * PI * 2), v]); put(part, weld ? closed(m, 6) : m, { box, dye, kind: 'crest' });
}

/**
 * @param {object} kit
 * @param {{ from: number, low: number, to: number, half: number[][], back: number[][], round: number[][], span?: number, count?: number, wide?: number, picture: number[], strips?: number, wave?: number, waves?: number, stagger?: number, rise?: number, curl?: number, rows?: number, clear?: number, hang?: [number, number], weld?: boolean, calm?: number, part?: string, dye?: string }} o heights in points of the body sheet
 * from: where the strands leave the hair; low: where the painted volume ends; to: tips; half, back, round: by height, half width, back edge in the side view, how far the sides come forwards; span: degrees to each side; picture: place of the strands on the picture of the hair, one width further to the right;
 * wave: metres a strand swings to the side, waves: how often; stagger: metres by which the beginnings differ; rise: metres the outermost strands end higher; curl: how much stronger the tips swing; rows: along a strand; clear: metres it stands off the painted hair; hang: heights between which it passes from the head to the chest; weld: closed strands, which the far level can thin; calm: passes that smooth the way over the relief of the hair
 */
export function longhair(kit, { from, low, to, half, back, round: deep, span = 74, count = 10, wide = 21, picture: [bx, by, bw, bh], strips = 7, part = 'coldTress', dye = 'locksF', wave = 0.0075, waves = 2.2, stagger = 0.03, rise = 0.09, curl = 0, rows = 11, clear = 0.0045, hang = [250, 335], weld = false, calm = 0 }) {
  const { spec, name, Y, Z, k } = kit, S = spec.sheet, mane = updo(S.hair, name, [0, 0, 0]); if (!mane) return; // first round: no hair yet
  const ray = caster(mane.p, mane.tri), zc = S.hair.middle[2], end = Y(low), tab = (l, f) => { const t = l.map(([y, v]) => [Y(y), f(v)]).sort((a, b) => a[0] - b[0]); return (y) => table(t, y); }, H = tab(half, (v) => v * k), B = tab(back, Z), R = tab(deep, (v) => v * k);
  const bind = (p) => { const t = smooth(Y(hang[0]), Y(hang[1]), p[1]); return { head: 1 - t, chest: t }; }, look = (p) => unit([p[0], 0, min(-0.02, p[2] - zc - 0.02)]);
  for (const layer of [0, 1]) for (let i = 0, n = layer ? count : Math.ceil(count / 2); i < n; i++) { // below: half as many, twice as wide
    const f = (i + 0.5) / n * 2 - 1, a = f * span * PI / 180; if (Math.abs(f) > 1) continue;
    const d = [sin(a), 0, -cos(a)], start = Y(from) + (layer ? stagger * sin(i * 2.4) : -0.03), stop = Y(to) + rise * f * f + 0.022 * sin(i * 3.7 + layer * 2), seed = i * 1.9 + layer * 2.3;
    const hug = (y) => { const q = [0, max(y, end), zc], t = ray(add(q, d, 0.4), d.map((x) => -x), false); return t === null ? 0.09 : 0.4 - t; };
    const steps = waves > 3 ? 24 : 12, dist = Array.from({ length: steps + 1 }, (_, j) => hug(lerp(start, stop, j / steps))); for (let q = 0; q < calm; q++) { const l = dist.slice(); for (let j = 1; j < steps; j++) dist[j] = (l[j - 1] + 2 * l[j] + l[j + 1]) / 4; } const near = (j) => dist[j];
    const way = Array.from({ length: steps + 1 }, (_, j) => { const t = j / steps, y = lerp(start, stop, t), free = smooth(end + 0.035, end - 0.05, y), off = lerp(-0.012, layer ? clear : -0.003, smooth(0, layer ? 0.42 : 0.16, t)), r = near(j) + off, A = [d[0] * r, y, zc + d[2] * r], C = [sin(a) * H(y) * 1.02, y, B(y) + R(y) * (1 - cos(a)) - (layer ? 0.003 : 0)], w = sin(t * waves * 2 * PI + seed) * wave * smooth(0.1, 0.45, t) * (1 + curl * smooth(0.65, 1, t)); const p = add(A, sub(C, A), free); return [p[0] + cos(a) * w, y, p[2] + sin(a) * w]; });
    const c = curve(way, 4), at = (t) => { const g = clamp(t) * (c.length - 1), j = min(c.length - 2, g | 0); return c[j].map((x, q) => lerp(x, c[j + 1][q], g - j)); }, s = (i * 3 + layer * 2) % strips;
    strand(kit, at, look, { wide: (layer ? 1 : 1.9) * wide * k * (0.85 + 0.3 * Math.abs(sin(i * 1.7 + layer))), thick: 0.009, rows: layer ? rows : 7, bind, weld, root: layer ? 0.5 : 0.8, part, dye, box: [bx + bw * s / strips, by, bw / strips, bh] });
  }
}

/** Pointed beard on the chin. list: [[x beside the middle, height of the root], …], tip: [height, z of the side view] in points of the head sheet; its strands grow out of the skin, lie on it and meet at the tip. */
export function chinbeard(kit, { list, chin, tip, wide = 9, picture: [bx, by, bw, bh], part = 'coldTress', dye = 'locksF' }) {
  const { spec, skin } = kit, S = spec.sheet, k = S.views.front.k, zc = S.Z(585), at0 = (x, y, off) => { const t = skin([x, S.F(y), 0.3], [0, 0, -1], false); return [x, S.F(y), t === null ? zc : 0.3 - t + off]; };
  list.forEach(([x, y], i) => {
    const mid = lerp(y, chin, 0.55), end = tip[0] - Math.abs(x) * 0.9, c = curve([at0(x * k, y, -0.0025), at0(x * k * 0.95, lerp(y, mid, 0.5), 0.0012), at0(x * k * 0.8, mid, 0.0022), at0(x * k * 0.6, chin - 6, 0.003), [x * k * 0.3, S.F(end), S.Z(tip[1])]], 4), at = (t) => { const g = clamp(t) * (c.length - 1), j = min(c.length - 2, g | 0); return c[j].map((q, n) => lerp(q, c[j + 1][n], g - j)); };
    strand(kit, at, () => [0, 0, 1], { wide: wide * k, thick: 0.0042, rows: 7, bind: () => ({ head: 1 }), root: 0.35, tip: 0.3, part, dye, box: [bx + bw * (i % 7) / 7, by, bw / 7, bh] });
  });
}
