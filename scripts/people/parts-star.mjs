// What the stargazer of the Ash people wears: feathers in the hair, a necklace of thick beads with drops, and the sphere of rings before his chest.
import { add, caster, cross, smooth, sub, unit } from './mesh.mjs';
import { along, curve } from './sculpt.mjs';

const { abs, cos, hypot, PI, sin } = Math, times = (a, s) => a.map((x) => x * s);

/** Closed ring: middle, axis (upright on its plane), radius, half width along the axis, half thickness. */
function ring({ D, put, sheet }, { at, axis, r, wide, thick, box, dye, bind, part }) {
  const n = unit(axis), e = unit(cross(abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), g = cross(n, e);
  put(part, sheet(44, 6, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, o = add(times(e, cos(a)), times(g, sin(a))); return add(add(at, o, r + cos(b) * thick), n, sin(b) * wide); }, bind), { box: D.boxes[box], dye, kind: 'leather' });
}
/** Ball or drop: middle, radius, height as a share of it, pointed: how much thinner the upper end is. */
function ball({ D, put, sheet }, { at, r, tall = 1, pointed = 0, box, dye, bind, part }) {
  put(part, sheet(14, 9, (u, v) => { const a = u * 2 * PI, t = v * PI, w = Math.max(0.0002, sin(t) * r * (1 - pointed * 0.6 * (0.5 + 0.5 * cos(t)))); return [at[0] + sin(a) * w, at[1] + cos(t) * r * tall, at[2] + cos(a) * w]; }, bind), { box: D.boxes[box], dye, kind: 'leather' });
}

/** Feathers. root, list: { tip, wide (half, metres), dye, bend } in metres; face: direction they are seen from; kind of box: one place in the sheet for each colour */
export function feathers(kit, { root, list, face, box = 'feathers', part = 'feathers' }) {
  const { D, put, sheet } = kit, head = () => ({ head: 1 }), [bx, by, bw, bh] = D.boxes[box];
  list.forEach(({ tip, wide, dye, bend = 0.012, from = root }, i) => {
    const d = sub(tip, from), l = hypot(...d), t = times(d, 1 / l), s = unit(cross(face, t)), n = cross(t, s), way = (v) => add(add(add(from, d, v), s, bend * sin(v * PI)), n, 0.4 * bend * sin(v * PI) + 0.002 * i);
    const half = (v, q) => wide * smooth(0.06, 0.34, v) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.55) / 0.45) ** 2.6)) * (1 - 0.30 * smooth(0.78, 1, (v * 7 + (q > 0 ? 0.35 : 0)) % 1) * smooth(0.25, 0.5, v)); // barbs that part here and there
    const at = (u, v) => { const x = (u - 0.5) * 2; return add(add(add(way(v), s, x * half(v, x)), t, abs(x) * wide * 0.55 * smooth(0, 0.3, v) * (1 - v)), n, -0.25 * abs(x) * half(v, x)); };
    put(part, sheet(8, 40, at, head, { turn: 0.0012, ends: [1, 1, 1, 1] }), { box: [bx + bw * i / list.length, by, bw / list.length, bh], dye, kind: 'linen' });
    const N = 14; put(part, sheet(5, N, (u, v) => { const a = u * 2 * PI, r = 0.0016 * (1 - 0.8 * v); return add(add(way(v * 0.97), s, sin(a) * r), n, cos(a) * r + 0.0012); }, head), { box: D.boxes.gold, dye: 'gold', kind: 'leather' });
  });
  for (const [x, y, z, r] of [[0, 0, 0, 0.010], [0.004, -0.012, 0.004, 0.006], [0.002, 0.011, 0.003, 0.006]]) ball(kit, { at: add(root, [x, y, z]), r, box: 'gold', dye: 'gold', bind: head, part: 'gold' });
}

/** Necklace. line: [x, y, z] in points of the body sheet around the neck, n beads of radius r; drops: [share of the way, radius, tall, dye] */
export function necklace(kit, { line, n, r, drops }) {
  const { X, Y, Z } = kit, l = curve(line.map(([x, y, z]) => [X(x), Y(y), Z(z)]), 8), way = (t) => along(l, t), bind = () => ({ chest: 1 });
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, small = i % 4 === 3; ball(kit, { at: way(t), r: r * (small ? 0.72 : 0.9 + 0.2 * sin(t * PI)), tall: 0.92, box: small ? 'gold' : 'ink', dye: small ? 'gold' : 'ink', bind, part: small ? 'gold' : 'bags' }); }
  for (const [t, w, tall, dye] of drops) { const p = way(t); ball(kit, { at: add(p, [0, -w * tall - r * 0.8, r * 0.7]), r: w, tall, pointed: 1, box: 'shell', dye, bind, part: 'bags' }); }
}

/** Sphere of rings. at: [x, y, z] in points, r: metres, held by two cords from `cord` ([x, y, z] points, right side mirrored) */
export function sphere(kit, { at: [x, y, z], r, cords = [] }) {
  const { D, X, Y, Z, put, sheet } = kit, c = [X(x), Y(y), Z(z)], bind = () => ({ chest: 0.7, spine: 0.3 }), gold = { box: 'gold', dye: 'gold', part: 'gold', bind };
  ring(kit, { ...gold, at: c, axis: [0, 0.06, 1], r, wide: 0.0055, thick: 0.0035 }); ring(kit, { ...gold, at: c, axis: [0.12, 1, 0.22], r: r * 0.98, wide: 0.0042, thick: 0.0028 }); ring(kit, { ...gold, at: c, axis: [0.95, 0.25, 0.42], r: r * 0.96, wide: 0.0042, thick: 0.0028 }); ring(kit, { ...gold, at: c, axis: [-0.75, 0.5, 0.5], r: r * 0.94, wide: 0.0036, thick: 0.0026 });
  ball(kit, { ...gold, at: c, r: r * 0.17 }); ball(kit, { ...gold, at: add(c, [0, r + 0.006, 0]), r: 0.007 }); ball(kit, { ...gold, at: add(c, [0, -r - 0.004, 0]), r: 0.006 });
  const rod = (a, b, q, look) => { const d = sub(b, a), t = unit(d), e = unit(cross(abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], t)), g = cross(t, e); put(look.part, sheet(6, 4, (u, v) => add(add(add(a, d, v), e, cos(u * 2 * PI) * q), g, sin(u * 2 * PI) * q), look.bind), { box: D.boxes[look.box], dye: look.dye, kind: 'leather' }); };
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI; rod(add(c, [cos(a) * r * 0.15, sin(a) * r * 0.15, 0]), add(c, [cos(a) * r, sin(a) * r, 0]), i % 2 ? 0.0036 : 0.0024, gold); }
  for (const p of cords) for (const s of [1, -1]) { const q = [X(p[0]), Y(p[1]), Z(p[2])]; rod(add(c, [0, r + 0.008, 0]), [q[0] * s, q[1], q[2]], 0.0022, { box: 'ink', dye: 'ink', part: 'bags', bind: () => ({ chest: 1 }) }); }
}

/** Lays the tattoos onto the finished arms, which are widened and simplified after the clothes were cut. */
export function settle(m, hands, lift = 0.0014) {
  const hit = caster(hands.p, hands.tri), rows = {}; m.p.forEach((p, i) => { (rows[`${p[0] > 0}/${m.a.uv[i][1].toFixed(4)}`] ??= []).push(i); });
  for (const l of Object.values(rows)) { const c = [0, 1, 2].map((k) => l.reduce((s, i) => s + m.p[i][k], 0) / l.length); for (const i of l) { const d = unit(sub(m.p[i], c)), t = hit(c, d, false); if (t !== null && t < 0.08) m.p[i] = add(c, d, t + lift); } }
}

/** Tattoos on both forearms: a skin of its own a hair's breadth above the arm; only the signs drawn by dye.py (`signs`) stay visible. from, to: 1 elbow … 2 wrist */
export function tattoo({ D, P, W, all, armAt, put, sheet }, { from = 1.15, to = 1.88, lift = 0.0009 }) {
  for (const s of ['L', 'R']) {
    const own = (w) => (w[`fore${s}`] ?? 0) + (w[`arm${s}`] ?? 0) + (w[`hand${s}`] ?? 0) > 0.5, hit = caster(P, all.filter((t) => t.v.every((v) => own(W[v]))).map((t) => t.v));
    const at = (u, v) => { const t = from + (to - from) * v, a = u * 2 * PI, c = armAt(s, t, 0, 0, 0, 0), d = unit(sub(armAt(s, t, a, 0.03, 0.03, 0), c)), l = hit(c, d, true); return add(c, d, (l ?? 0.03) + lift); };
    put('tattoo', sheet(18, 10, at, (p, u, v) => { const n = smooth(0.75, 1.25, from + (to - from) * v); return { [`fore${s}`]: n, [`arm${s}`]: 1 - n }; }, { flip: s === 'R' }), { box: D.boxes[`tattoo${s}`], dye: 'tattoo', kind: 'skin' });
  }
}
