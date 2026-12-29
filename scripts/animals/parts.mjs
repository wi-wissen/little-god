// Legs, hooves, paws, feathers and joints that several animals share. Units: see mesh.mjs.
import { add, mul, scatter, smooth, unit } from './mesh.mjs';

/** Chain of blobs from points [y, z, r, x?] on the left; bends at number `knee`. */
export const limb = (up, low, x, points, knee, o = {}) => points.slice(1).map((q, i) => { const p = points[i]; return { a: [p[3] ?? x, p[0], p[1]], ra: p[2], b: [q[3] ?? x, q[0], q[1]], rb: q[2], k: 4, soft: 1.6, bone: i < knee ? up : low, ...(i + 1 === knee && { to: low }), ...o }; });
export const cloven = (low, x, z, r = 3, out = 1.7, o = {}) => [-1, 1].map((s) => ({ a: [x + s * out, r + 0.8, z], ra: r, b: [x + s * out * 1.1, r * 0.85, z + r * 1.1], rb: r * 0.75, k: 1.2, bone: low, kind: 'horn', ...o }));
export const hoof = (low, x, z, r) => [{ a: [x, r * 1.15, z], ra: r, b: [x, r * 0.8, z + r * 0.7], rb: r * 0.85, k: 1.5, bone: low, kind: 'horn' }];
/** Foot with toes: they show as four bulges */
export const paw = (low, x, z, r, o = {}) => [{ a: [x, r * 0.95, z], ra: r, k: 3, bone: low, ...o }, ...[-1.5, -0.5, 0.5, 1.5].map((i) => ({ a: [x + i * r * 0.42, r * 0.62, z + r * (0.86 - 0.12 * i * i)], ra: r * 0.42, k: r * 0.14, bone: low, ...o }))];

/** Joints of an animal on four legs; each entry [x, y, z]; ear and legs on the left */
export function joints4({ middle, body, neck, head, jaw, ear, tail, tail2, arm, hand, leg, foot }) {
  const r = ([x, y, z]) => [-x, y, z], o = { root: [[0, 0, middle]], body: [body, 'root'], neck: [neck, 'body'], head: [head, 'neck'], jaw: [jaw, 'head'] };
  if (ear) { o.earL = [ear, 'head']; o.earR = [r(ear), 'head']; }
  o.tail = [tail, 'body']; if (tail2) o.tail2 = [tail2, 'tail'];
  for (const [n, p, up] of [['arm', arm, 'body'], ['hand', hand, 'arm'], ['leg', leg, 'body'], ['foot', foot, 'leg']]) for (const s of ['L', 'R']) o[n + s] = [s === 'L' ? p : r(p), up === 'body' ? up : up + s];
  return o;
}
export function joints2({ middle, body, neck, head, jaw, tail, wing, leg, foot }) {
  const r = ([x, y, z]) => [-x, y, z];
  return { root: [[0, 0, middle]], body: [body, 'root'], neck: [neck, 'body'], head: [head, 'neck'], jaw: [jaw, 'head'], tail: [tail, 'body'], wingL: [wing, 'body'], wingR: [r(wing), 'body'], legL: [leg, 'body'], footL: [foot, 'legL'], legR: [r(leg), 'body'], footR: [r(foot), 'legR'] };
}

/** Shank and toes of a bird, both sides. toes: [length, angle] */
export function birdLegs(b, fine, { x, z, top, knee = top * 0.55, r = 1.6, tone, claw = '#3a2c28', long = 9, web, lean = 0 }) {
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R', at = [x * s, 1.6, z];
    b.tube([[x * s, top, z + lean, r * 1.25], [x * s, knee + 1.6, z + lean * 0.4, r * 1.02], [x * s, knee, z, r * 1.45], [x * s, knee - 1.8, z, r], [x * s, 3.4, z, r * 0.95], [x * s, 1.7, z, r * 1.5]].filter((_, i) => fine || ![1, 3].includes(i)), `foot${S}`, { sides: fine ? 7 : 4, tone, kind: 'skin', bones: fine ? [[[`leg${S}`, 1]], [[`leg${S}`, 1]], [[`leg${S}`, 0.5], [`foot${S}`, 0.5]], [[`foot${S}`, 1]], [[`foot${S}`, 1]], [[`foot${S}`, 1]]] : [[[`leg${S}`, 1]], [[`leg${S}`, 0.5], [`foot${S}`, 0.5]], [[`foot${S}`, 1]], [[`foot${S}`, 1]]] });
    const toes = [[long, 0.15], [long * 0.86, 0.75], [long * 0.86, -0.5], [long * 0.5, Math.PI]];
    for (const [l, a] of toes) { const d = [Math.sin(a) * s, 0, Math.cos(a)], p = (t, y, q, c) => [...add(add(at, d, l * t), [0, y, 0]), q, c]; b.tube(fine ? [p(0, 0, r * 0.9), p(0.4, 0.3, r * 0.75), p(0.8, -0.5, r * 0.7), p(0.86, -0.4, r * 0.45, claw), p(1.06, -1.2, r * 0.1, claw)] : [p(0, 0, r * 0.9), p(1, -0.8, r * 0.4)], `foot${S}`, { sides: fine ? 5 : 3, tone, kind: 'skin', cap: false }); }
    if (web) { const d = (a, l) => [at[0] + Math.sin(a) * s * l, 0.9, at[2] + Math.cos(a) * l]; for (const [a1, a2] of [[0.15, 0.75], [0.15, -0.5]]) { const base = b.v.length; for (const q of [at.map((v, i) => (i === 1 ? 1.6 : v)), d(a1, long * 0.9), d((a1 + a2) / 2, long * 0.66), d(a2, long * 0.78)]) b.v.push({ p: q, n: [0, 1, 0], kind: 1, tone, bone: [[`foot${S}`, 1]], e: [0, 0, 0], own: true }); b.t.push(base, base + 1, base + 2, base, base + 2, base + 3); } }
  }
}

/** Feathers that lie on a wing: rows of [number, y, z from, to, dy, length, width, x]; attached to the wing bones */
export function wings(b, rows, { back = [0, -0.25, -1], bend = 0.12, own = false } = {}) {
  for (const s of [1, -1]) for (const [n, y, z0, z1, dy, long, wide, x, x1 = x] of rows) {
    const list = Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0, z = z0 + (z1 - z0) * t; return { p: [(x + (x1 - x) * t) * s, y + dy * t, z], n: unit([s, 0.12, -bend * t]), dir: back }; });
    b.locks(list, null, { long, wide, rows: 3, lift: 0.02, fold: 0.18, droop: 0.05, blunt: 1, vary: 0.08, bone: s > 0 ? 'wingL' : 'wingR', wet: 0.35, root: 0, own, sway: 0.2 });
  }
}

/** Coat or plumage over the body. where(p, tag) → 0 … 1 */
export function cover(b, gap, where, o, seed = 7) {
  const flow = o.flow ?? (() => [0, -0.75, -0.66]);
  return b.locks(scatter(b.B, gap, (p, n) => where(p, b.B.tag(p), n), seed).map((q) => ({ ...q, L: o.L?.(q.p) ?? 1, W: o.W?.(q.p) ?? 1 })), flow, o);
}
export { add, mul, smooth, unit };
