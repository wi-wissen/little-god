// The common body of a mammal as soft blobs, written in pixels of the drawing and in the drawn pose of one age.
// x to its left, y up from the ground, z ahead. Only left limbs are given; `both` mirrors them.
import { add, flip, lerp, mix, rotX, rotY, times, unit, sub } from './math.mjs';

/** @typedef {{ n: string, bone: string, a: number[], b?: number[], ra: number, rb?: number, s?: number[], sb?: number[], turn?: number[], k?: number, cut?: boolean, w?: number }} Blob
 * s: stretch of the round across, along the front-back normal, along itself; sb the same at the other end; turn: own frame for round ones; k: softness of the seam; cut: hollow */
export const both = (l) => l.flatMap((b) => [{ ...b, n: `${b.n}L` }, { ...b, n: `${b.n}R`, bone: b.bone.replace(/L$/, 'R'), chain: b.chain?.replace(/L$/, 'R'), a: flip(b.a), b: b.b && flip(b.b), turn: b.turn && [b.turn[0], -b.turn[1], -b.turn[2], -b.turn[3], b.turn[4], b.turn[5], -b.turn[6], b.turn[7], b.turn[8]] }]);
/** An ellipsoid with half axes r */
export const egg = (n, bone, a, [x, y, z], o = {}) => ({ n, bone, a, ra: y, s: [x / y, 1, z / y], ...o });

/** Trunk through the joints. T: { hips, spine, chest, neck: [half width, half depth, shift along the normal?] } */
export function trunk(J, T, k = 14) {
  const seg = (n, bone, p, q, A, B, o) => ({ n, bone, a: J[p], b: J[q], ra: A[0], rb: B[0], s: [1, A[1] / A[0], 1], sb: [1, B[1] / B[0], 1], k, soft: 13, chain: 'trunk', ...o });
  const rump = add(J.hips, unit(sub(J.hips, J.spine)), T.rump ?? 10);
  return [{ ...seg('pelvis', 'hips', 'hips', 'spine', T.hips, T.spine), a: rump }, seg('belly', 'spine', 'spine', 'chest', T.spine, T.chest), seg('breast', 'chest', 'chest', 'neck', T.chest, T.neck, { }), seg('throat', 'neck', 'neck', 'head', T.neck, T.nape ?? T.neck, { k: k * 1.2 })];
}

/** Paw or hand: palm and four toes. from, knuckle, tip: joints; P: { w: half width, h: half height, toe: radius, back: how far behind the joint, spread } */
export function paw(n, bones, from, knuckle, tip, P) {
  const d = unit(sub(tip, knuckle)), out = [], up = [0, 1, 0], palm = add(knuckle, d, -(P.back ?? 0));
  out.push({ n: `${n}palm`, bone: bones[0], a: palm, b: add(knuckle, d, P.palm ?? 6), ra: P.w * 0.86, rb: P.w * 0.92, s: [1, P.h / P.w, P.h / P.w], sb: [1, P.h / P.w, P.h / P.w], k: P.k ?? 10 });
  const N = P.n ?? 4; for (let i = 0; i < N; i++) { const u = (i / (N - 1)) * 2 - 1, x = u * (P.w - P.toe * 0.9), z = -(P.arch ?? 7) * u * u; out.push({ n: `${n}toe${i}`, bone: bones[1], a: add(add(knuckle, [x * 0.86, 0, 0]), d, 2), b: add(add(tip, [x, 0, 0]), d, z - P.toe), ra: P.toe * 0.9, rb: P.toe, s: [1, P.tall ?? 1.25, 1], sb: [1, P.tall ?? 1.25, 1], k: 5 }); }
  return out;
}

/** A limb of three round bones. rows: [half width, half depth, shift ahead] at the four joints */
export function limb(names, bones, J, joints, rows, k = 12) {
  return names.map((n, i) => { const [a, b] = [joints[i], joints[i + 1]].map((j, m) => add(J[j], [0, 0, 1], rows[i + m][2] ?? 0)), A = rows[i], B = rows[i + 1]; if (i === names.length - 1) b[1] = Math.max(b[1], Math.max(...B.slice(0, 2)) + 2); return { n, bone: bones[i], a, b, ra: A[0], rb: B[0], s: [1, A[1] / A[0], 1], sb: [1, B[1] / B[0], 1], k: i ? k : k * 2, soft: i ? 8 : 13, chain: bones[0] }; });
}

/** Tail through its joints with radii */
export const tail = (J, r) => [1, 2, 3, 4, 5].map((i) => ({ n: `tail${i}`, bone: `tail${i}`, a: J[`tail${i}`], b: J[i < 5 ? `tail${i + 1}` : 'tailTip'], ra: r[i - 1], rb: r[i], k: 6, chain: 'tail' }));

/** A round ear like a shell: at centre c, half axes [wide, high, thick], turned out by yaw, leaning by tilt; hollow in front. */
export function ear(c, r, yaw, tilt = 0, hollow = 0.72) {
  const turn = times(rotY(yaw), rotX(tilt)), n = [turn[2], turn[5], turn[8]];
  return [egg('ear', 'earL', c, r, { turn, k: 14 }), egg('shell', 'earL', add(c, n, r[2] * 0.95), [r[0] * hollow, r[1] * hollow, r[2] * 0.95], { turn, k: 5, cut: true })];
}
export { lerp, mix };

// ---- hard parts: claws, teeth, horns, tongue. Each is a round strand: { bone, line, r, size: [good, wicked], c: [root, tip], ring, flat }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const strand = (bone, line, r, size, colours, o = {}) => ({ bone, line, r, size, c: colours.map(rgb), ...o });
/** Claws on all toes of the paws `f` and `h`. long: in pixels when wicked, good: share when good */
export function claws(list, long, wide, good = 0.5, colours = ['#3a2c26', '#17110f'], drop = 0.55) {
  return list.filter((b) => /^[fh]toe\d/.test(b.n)).map((b) => { const d = unit(sub(b.b, b.a)), up = [0, 1, 0], hang = d[1] < -0.5, fall = hang ? [0, 0, -0.7] : [0, -drop, 0], p = add(add(b.b, d, b.rb * 0.66), hang ? [0, 0, 1] : up, b.rb * 0.2); return strand(b.bone, [p, add(add(p, d, long * 0.45), hang ? [0, 0, 1] : up, long * 0.04), add(add(p, d, long * 0.85), fall, long * 0.5)], [wide, wide * 0.75, 0.3], [good, 1], colours); });
}
/** Teeth and tongue behind the lips. fang: { x, z, up, long, wide, good, size } */
export function maw(A, fang) {
  const L = A.lip, [cx] = L.corner, front = A.head.under[0][2] + A.head.under[1][2] * 0.55, out = [], ivory = ['#e9dcc0', '#fbf4e2'], up = fang.up ?? 0;
  for (const s of [1, -1]) { out.push(strand('head', [[s * fang.x, L.y + 5 + up, fang.z], [s * fang.x * 1.03, L.y + up - fang.long * 0.5, fang.z + 1], [s * fang.x * 1.0, L.y + up - fang.long, fang.z - 2]], [fang.wide, fang.wide * 0.8, 0.3], [fang.good ?? 0.28, fang.size ?? 1], ivory, { fang: true })); out.push(strand('jaw', [[s * fang.x * 0.8, L.y - 5, front - 7], [s * fang.x * 0.8, L.y + cx * 0.16, front - 6]], [fang.wide * 0.55, 0.3], [0.8, 1.1], ivory, { inside: true })); }
  for (let i = -2; i <= 2; i++) { const x = i * cx * 0.14, z = front - 15 - abs2(i) * 0.8; out.push(strand('head', [[x, L.y + 5, z], [x, L.y - cx * 0.04, z]], [cx * 0.062, cx * 0.05], [1, 1], ivory, { inside: true })); out.push(strand('jaw', [[x, L.y - 5, z - 4], [x, L.y, z - 4]], [cx * 0.055, cx * 0.045], [1, 1], ivory, { inside: true })); }
  out.push(strand('jaw', [[0, L.y - cx * 0.3, L.back + 4], [0, L.y - cx * 0.14, (L.back + front) / 2], [0, L.y - cx * 0.2, front - 9]], [cx * 0.42, cx * 0.42, cx * 0.24], [1, 1], ['#a8464c', '#d1706f'], { flat: 0.35, inside: true, seg: 6, n: 8 })); return out;
}
const abs2 = (x) => x * x;
/** Whiskers: thin strands from the pads of the muzzle. */
export function whiskers(A, n = 5, long = 1.7) { const [p, r] = A.head.pad, l = A.lip.corner[0] * long; return [1, -1].flatMap((s) => Array.from({ length: n }, (_, i) => { const u = i / (n - 1), a = [s * (p[0] + r[0] * (0.62 + 0.2 * (i % 2))), p[1] + r[1] * (0.35 - 0.8 * u), p[2] + r[2] * (0.25 - 0.2 * (i % 2))], w = l * (0.75 + 0.25 * Math.sin(i * 2.3)); return strand('head', [a, [a[0] + s * w * 0.45, a[1] + w * (0.16 - 0.3 * u), a[2] - w * 0.02], [a[0] + s * w * 0.85, a[1] + w * (0.12 - 0.62 * u), a[2] - w * 0.24], [a[0] + s * w * 1.05, a[1] + w * (-0.02 - 0.86 * u), a[2] - w * 0.42]], [0.55, 0.45, 0.3, 0.08].map((x) => x * A.eye.r / 21), [1, 1], ['#f3e3c8', '#fff7e6'], { seg: 7, n: 3 }); })); }
