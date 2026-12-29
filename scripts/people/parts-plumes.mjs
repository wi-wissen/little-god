// Fan of feathers on the head: every feather is a bent blade with a keel, set into the hair at one root. Plain colours with drawn barbs (`flat`, `strands`), because the sheets are too coarse for them.
import { add, caster, cross, smooth, sub, unit } from './mesh.mjs';
import { rigid } from './parts-plate.mjs';
import { updo } from './updo.mjs';

const { abs, cos, PI, sin } = Math, DEG = PI / 180;

/**
 * @param {object} kit
 * @param {{ at: number[], base?: number[], layers: { count: number, spread: number, lean: number | number[], long: number | number[], wide: number, bend?: number, dyes: string[], turn?: number }[], knot?: number, part?: string, bone?: string, knotDye?: string }} o
 * at: root [x, y, z] in points of the sheet; base: half width and depth of the row in which the quills stand (points); layers from front to back: count feathers between -spread and +spread degrees from upright (seen from in front),
 * lean: degrees backwards [middle, outside], long: points [middle, outside], wide: points, bend: how far the tip bends on backwards (degrees), dyes: colours in turn (class = box); knot: radius of the bead at the root
 */
export function plumes(kit, { at, base = [8, 4], layers, knot = 0, part = 'crest', bone = 'head', knotDye = 'metal', seed = 0 }) {
  const { put, sheet, D, X, Y, Z, k } = kit, root = [X(at[0]), Y(at[1]), Z(at[2])], hold = rigid(bone), two = (v, t) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * t : v);
  layers.forEach(({ count, spread, lean, long, wide, bend = 25, dyes, turn = 0 }, l) => {
    for (let i = 0; i < count; i++) {
      const s = count > 1 ? i / (count - 1) * 2 - 1 : 0, r = sin(i * 12.99 + l * 4.1 + seed) * 0.5, side = (s * spread + turn + r * 5) * DEG, out = abs(s), L = two(long, out) * k * (1 + 0.10 * r), dye = dyes[i % dyes.length];
      const back = (t) => (two(lean, out) + r * 6 + bend * t * t) * DEG, dir = (t) => { const b = back(t); return unit([-sin(side), cos(side) * cos(b), -sin(b) * (0.35 + 0.65 * cos(side)) - 0.1 * out]); }, T0 = [0, 0.16, 0.36, 0.56, 0.72, 0.84, 0.93, 0.98, 1], N = T0.length - 1, way = [add(root, [-s * base[0] * k, 0, -l * base[1] * k])];
      for (let j = 0; j < N; j++) way.push(add(way[j], dir((T0[j] + T0[j + 1]) / 2), L * (T0[j + 1] - T0[j])));
      const face = unit([-0.35 * sin(side), 0.25, 1]), prof = (t) => wide * k / 2 * (0.10 + 0.90 * smooth(0.04, 0.5, t)) * (t > 0.72 ? Math.sqrt(Math.max(0.0, 1 - ((t - 0.72) / 0.283) ** 2)) : 1) * (1 + 0.05 * sin(t * 23 + i));
      const m = sheet(4, N, (u, v) => { const j = Math.round(v * N), p = way[j], T = unit(sub(way[Math.min(N, j + 1)], way[Math.max(0, j - 1)])), S = unit(cross(T, face)), F = cross(S, T), x = u * 2 - 1, w = prof(T0[j]); return add(add(p, S, x * w), F, -(abs(x) ** 1.4) * w * 0.38 + (x === 0 ? 0.0012 : 0)); }, hold);
      m.uv = m.uv.map(([u, v]) => [0.03 + abs(u * 2 - 1) * 0.94, 1 - T0[Math.round(v * N)]]); put(part, m, { box: D.boxes[dye], dye, kind: 'crest' });
    }
  });
  if (knot) put(part, sheet(10, 6, (u, v) => { const a = u * 2 * PI, b = v * PI, R = knot * k; return [root[0] + sin(b) * cos(a) * R, root[1] + cos(b) * R, root[2] + R + sin(b) * sin(a) * R]; }, hold), { box: D.boxes[knotDye], dye: knotDye, kind: 'crest' });
}

/**
 * Cord of two twisted strands around the crown and feathers that stand in it, every one along its own drawn line. Points of the head sheet: x as distance from the middle of the front view, y front view, z = x of the side view.
 * Mask the drawn cord with `hair.over`; it lies on the baked hair, so hair.py comes first.
 * @param {object} kit
 * @param {{ cord: { front: number[], back: number[], half: number, r: number, turns: number, dyes: string[] }, knots?: [number, number, string][], fans: { part: string, pick?: number[] }[], list: { root: number, mid: number[], tip: number[], wide: number, dye: string }[] }} o
 * cord: front, back: [y, z] where it crosses the middle, half: half width; knots: beads on the cord: [angle, 0 = in front, radius, box]; list: root: distance from the middle where the quill leaves the cord, or 'back' for the knot behind, out: points it stands off the others, mid and tip: [x, y, z]; fans: parts for the ranks and which feathers (numbers in list) they carry
 */
export function fan({ D, spec, name, put, sheet }, { cord, knots = [], fans, list }) {
  const S = spec.sheet, k = S.views.front.k, at = ([x, y, z]) => [x * k, S.F(y), S.Z(z)], a = at([0, ...cord.front]), b = at([0, ...cord.back]), c = a.map((x, i) => (x + b[i]) / 2), way = sub(a, c), axis = unit(cross(way, [1, 0, 0])), hold = rigid('head');
  const mane = updo(S.hair, name, [0, 0, 0]), hair = mane && caster(mane.p, mane.tri), N = 32, plain = (t) => add(way.map((x) => x * cos(t)), [1, 0, 0], sin(t) * cord.half * k);
  const far = Array.from({ length: N }, (_, i) => { const o = plain(i / N * 2 * PI), l = Math.hypot(...o), h = hair?.(c, unit(o), false) ?? l; return Math.min(1.3, Math.max(0.8, (h + cord.r * k * 0.5) / l)); }), soft = far.map((x, i) => (far[(i + N - 1) % N] + 2 * x + far[(i + 1) % N]) / 4);
  const ring = (t) => { const g = ((t / 2 / PI) % 1 + 1) % 1 * N, i = Math.floor(g) % N; return add(c, plain(t), soft[i] + (soft[(i + 1) % N] - soft[i]) * (g - Math.floor(g))); };
  cord.dyes.forEach((dye, s) => { const line = (t) => { const p = ring(t), o = unit(sub(p, c)), w = t * cord.turns + s * PI; return add(add(p, o, cos(w) * cord.r * k * 0.8), axis, sin(w) * cord.r * k * 0.8); }; put('cord', sheet(5, 72, (u, v) => { const t = v * 2 * PI, p = line(t), T = unit(sub(line(t + 0.02), line(t - 0.02))), e = unit(cross(T, axis)), n = cross(e, T), g = u * 2 * PI; return add(add(p, e, cos(g) * cord.r * k), n, sin(g) * cord.r * k); }, hold), { box: D.boxes[dye], dye, kind: 'cord' }); });
  for (const [t, r, dye] of knots) { const p = ring(t), R = r * k; put('cord', sheet(10, 6, (u, v) => { const g = u * 2 * PI, h = v * PI; return [p[0] + cos(h) * R * 1.15, p[1] + cos(g) * sin(h) * R, p[2] + sin(g) * sin(h) * R]; }, hold), { box: D.boxes[dye], dye, kind: 'leather' }); }
  const T0 = [0, 0.1, 0.24, 0.4, 0.52, 0.55, 0.7, 0.73, 0.86, 0.95, 1], W0 = [0.08, 0.35, 0.82, 1, 0.99, 0.86, 0.94, 0.78, 0.66, 0.36, 0.03], n = T0.length - 1;
  for (const { part, pick } of fans) for (const i of pick ?? list.keys()) {
    const { root, mid, tip, wide, dye, out = 0 } = list[i], back = root === 'back', p0 = ring(back ? PI : Math.asin(Math.max(-1, Math.min(1, root / cord.half)))), m = at(mid), p2 = at(tip), q = m.map((x, j) => 2 * x - (p0[j] + p2[j]) / 2), line = (t) => p0.map((x, j) => x * (1 - t) ** 2 + 2 * q[j] * t * (1 - t) + p2[j] * t * t), face = unit([Math.max(-0.75, Math.min(0.3, (tip[0] + (back ? 0 : root)) / 2 / cord.half * 0.7)), 0.18, back ? -0.72 : 0.72]);
    const blade = sheet(4, n, (u, v) => { const t = T0[Math.round(v * n)], p = add(line(t), face, out * k * smooth(0, 0.35, t)), T = unit(sub(line(Math.min(1, t + 0.02)), line(Math.max(0, t - 0.02)))), s = unit(cross(T, face)), g = cross(s, T), x = u * 2 - 1, w = wide * k / 2 * W0[Math.round(v * n)] * (1 + 0.05 * sin(i * 3 + x)); return add(add(add(p, s, x * w), T, -abs(x) * w * 0.35), g, -(abs(x) ** 1.4) * w * 0.30 + (x === 0 ? 0.001 : 0)); }, hold);
    blade.uv = blade.uv.map(([u, v]) => [0.03 + abs(u * 2 - 1) * 0.94, 1 - T0[Math.round(v * n)]]); put(part, blade, { box: D.boxes[dye], dye, kind: 'crest' });
  }
}
