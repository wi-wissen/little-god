// Hands that close around what they hold. The pose of the fingers is not stored anywhere: it follows from the bones of the hand and the size of the
// thing. Every finger bends joint by joint until its flesh lies on the surface, then the thumb looks for its place opposite. Solved once for a hand
// and a thing, kept, and from then on only 21 numbers. All hands of the people have one shape (scripts/people/bake.mjs), so one set of measures serves all.
//
// Space of a hand: x from the wrist to the knuckles, y out of the palm, z to the thumb; 1 = wrist to the middle of the knuckles (about 10 cm).

import * as T from 'three';

const { cos, hypot, max, min, sin } = Math, lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => min(b, max(a, x));
const FINGERS = ['f0', 'f1', 'f2', 'f3'], JOINTS = ['a', 'b', 'c'];
/** Flesh below the bone, at both ends of the three pieces of each finger; above it there are 4 hundredths */
export const PAD = [[[0.156, 0.145], [0.14, 0.12], [0.11, 0.072]], [[0.2, 0.163], [0.138, 0.126], [0.11, 0.07]], [[0.175, 0.14], [0.13, 0.112], [0.1, 0.073]], [[0.133, 0.105], [0.1, 0.088], [0.084, 0.07]]];
const THUMB_PAD = [[0.145, 0.127], [0.131, 0.082]], BACK = 0.04;
/** The palm: how far its skin is from the bones */
export const PALM = 0.21;
/** Fingers beside each other: slope to the thumb of a loose, a spread, a flat closed and a gripping hand */
const LOOSE = [0.03, 0, -0.03, -0.08], SPREAD = [0.2, 0.05, -0.12, -0.3], TOUCHING = [-0.14, -0.016, 0.018, 0.098], CLOSED = [-0.04, -0.07, -0.1, -0.14];
const LEAST = [-0.42, -0.4, -0.45], MOST = [1.38, 1.75, 1.15];
/** Numbers of a pose: 4 × [slope, three bends], thumb [turn to the palm, towards the fingers, two bends, roll] */
export const SIZE = 21;

// ---------------------------------------------------------------- the hand in its own space

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** @param {Record<string, { at: number[], to: number[] }>} J joints of a person @param {'L' | 'R'} s */
export function handOf(J, s) {
  const q = s === 'L' ? 1 : -1, at = (n) => J[n + s].at, o = at('hand'), way = sub(at('f1a').map((x, i) => (x + at('f2a')[i]) / 2), o), len = hypot(...way), f = unit(way);
  let n = unit(cross(f, sub(at('f0a'), at('f3a')))); if (dot(n, [-q, -0.4, 0]) < 0) n = n.map((x) => -x); const t = cross(f, n).map((x) => -q * x), own = (p) => { const d = sub(p, o); return [dot(d, f) / len, dot(d, n) / len, dot(d, t) / len]; };
  const chain = (F) => [...JOINTS.map((c) => own(at(F + c))), own(J[`${F}c${s}`].to)], fingers = FINGERS.map(chain), thumb = chain('th');
  const slopes = fingers.map((p) => Math.atan2(p[3][2] - p[0][2], p[3][0] - p[0][0])), d = unit(sub(thumb[3], thumb[1]));
  return { s, q, f, n, t, len, fingers, thumb, slopes, /** the thumb bends around this */ hinge: unit([-d[1], d[0], 0]), solved: new Map() };
}

const rx = ([x, y, z], a) => [x, y * cos(a) + z * sin(a), z * cos(a) - y * sin(a)], ry = ([x, y, z], a) => [x * cos(a) - z * sin(a), y, z * cos(a) + x * sin(a)], rz = ([x, y, z], a) => [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), z];
const around = (v, u, a) => { const c = cos(a), s = sin(a), k = dot(u, v) * (1 - c), w = cross(u, v); return [v[0] * c + w[0] * s + u[0] * k, v[1] * c + w[1] * s + u[1] * k, v[2] * c + w[2] * s + u[2] * k]; };
/** Bones of a finger in a pose: joints and the direction of the flesh below each piece. slope: that of the finger afterwards */
function finger(h, i, [slope, a, b, c]) {
  const rest = h.fingers[i], turn = slope - h.slopes[i], at = [rest[0]], pads = []; let bend = 0;
  [a, b, c].forEach((x, j) => { bend += x; const v = rz(ry(sub(rest[j + 1], rest[j]), turn), bend), p = at[j], d = unit(v); at.push([p[0] + v[0], p[1] + v[1], p[2] + v[2]]); const y = rz([0, 1, 0], bend + 0.4), k = dot(y, d); pads.push(unit([y[0] - d[0] * k, y[1] - d[1] * k, y[2] - d[2] * k])); });
  return { at, pads };
}
function thumbOf(h, [o, d, b, c, roll = 0]) {
  const rest = h.thumb, base = (v) => ry(rx(around(v, h.axis ??= unit(sub(rest[1], rest[0])), roll), o), d), at = [rest[0]], pads = [];
  [0, b, b + c].forEach((x, j) => { const v = base(around(sub(rest[j + 1], rest[j]), h.hinge, x)), p = at[j]; at.push([p[0] + v[0], p[1] + v[1], p[2] + v[2]]); const u = unit(v); pads.push(unit(cross(base(h.hinge), u))); });
  return { at, pads };
}
const along = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)], off = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
/** Points of the skin on the inside of the fingers and the thumb, for tests and for the solver. @returns {number[][]} */
export function skinOf(h, pose, i) { const { at, pads } = i < 4 ? finger(h, i, pose.slice(i * 4, i * 4 + 4)) : thumbOf(h, pose.slice(16)), l = []; for (let j = i < 4 ? 0 : 1; j < 3; j++) { const [a, b] = i < 4 ? PAD[i][j] : THUMB_PAD[j - 1]; for (const u of [0.2, 0.5, 0.8]) l.push(off(along(at[j], at[j + 1], u), pads[j], lerp(a, b, u))); } return l; }

// ---------------------------------------------------------------- things

/** Distance of a point from the surface of a rod through `at`; negative inside */
export const fromRod = (g, p) => { const d = sub(p, g.at), u = g.axis, k = dot(d, u); return hypot(d[0] - u[0] * k, d[1] - u[1] * k, d[2] - u[2] * k) - g.r; };
const SAMPLES = [0.15, 0.4, 0.65, 0.9];
/** Bends the joints one after the other until the piece, or one behind it, lies on the thing or on the palm. */
function wrap(h, i, g, slope, least = LEAST) {
  const pose = [slope, ...least], free = (from) => { const { at, pads } = finger(h, i, pose); let gap = 9; for (let j = from; j < 3; j++) for (const u of SAMPLES) { const p = along(at[j], at[j + 1], u), pad = lerp(...PAD[i][j], u), s = off(p, pads[j], pad); gap = min(gap, fromRod(g, p) - pad); if (j && s[0] < 1.05) gap = min(gap, s[1] - PALM); } return gap; };
  for (let j = 0; j < 3; j++) { let lo = pose[j + 1], hi = MOST[j]; if (free(j) <= 0) continue; const step = 0.07; while (lo < hi) { pose[j + 1] = min(hi, lo + step); if (free(j) < 0) { let a = lo, b = pose[j + 1]; for (let k = 0; k < 6; k++) { const m = (a + b) / 2; pose[j + 1] = m; if (free(j) < 0) b = m; else a = m; } pose[j + 1] = a; break; } lo = pose[j + 1]; if (lo >= hi) break; } }
  return pose;
}
function distance(p, a, b) { const d = sub(b, a), k = clamp(dot(sub(p, a), d) / dot(d, d), 0, 1); return hypot(p[0] - a[0] - d[0] * k, p[1] - a[1] - d[1] * k, p[2] - a[2] - d[2] * k); }
/** The thumb: its pad to `goal`, on the nearest surface, through nothing. @param {number[][]} poses of the fingers @param {any} g rod or null */
function oppose(h, poses, g, goal, near = 1) {
  const flesh = poses.slice(0, 3).flatMap((pose, i) => { const { at, pads } = finger(h, i, pose); return [0, 1, 2].map((j) => { const k = j < 2 ? 0.05 : 0.03; return [off(at[j], pads[j], k), off(at[j + 1], pads[j], k), j < 2 ? 0.09 : 0.07]; }); });
  const solid = (p) => { let d = g ? fromRod(g, p) : 9; for (const [a, b, r] of flesh) d = min(d, distance(p, a, b) - r); if (p[0] < 1 && p[2] < 0.42 && p[2] > -0.4) d = min(d, p[1] - (PALM - 0.02)); return d; };
  const cost = (x) => {
    const { at, pads } = thumbOf(h, x); let e = 0;
    for (const [j, u, m] of [[1, 0.45, 0.03], [1, 0.85, 0.03], [2, 0.3, 0.04], [2, 0.6, 0.04], [2, 0.9, 0.03]]) { const p = off(along(at[j], at[j + 1], u), pads[j], m), r = j === 1 ? 0.1 : 0.08 - 0.02 * u, d = solid(p) - r; e += d < 0 ? 60 * d * d : j === 2 && u > 0.5 ? near * 6 * d * d : 0; }
    const tip = off(along(at[2], at[3], 0.6), pads[2], 0.1), w = sub(tip, goal); e += 1.6 * dot(w, w) + 0.02 * (x[0] * x[0] + x[1] * x[1] + (x[2] - 0.2) ** 2 + (x[3] - 0.2) ** 2 + 2 * x[4] * x[4]); return e;
  };
  const lo = [-0.7, -1, -0.35, -0.35, -0.5], hi = [1.5, 0.5, 1.1, 1.25, 0.9]; let best = null;
  for (const start of [[0.2, -0.3, 0.2, 0.2, 0], [0.9, -0.5, 0.5, 0.5, 0.2]]) { const x = [...start]; let e = cost(x); for (let step = 0.4; step > 0.012; step *= 0.6) for (let again = 0; again < 3; again++) { let better = false; for (let k = 0; k < 5; k++) for (const q of [step, -step]) { const was = x[k]; x[k] = clamp(was + q, lo[k], hi[k]); const c = cost(x); if (c < e) { e = c; better = true; } else x[k] = was; } if (!better) break; } if (!best || e < best[0]) best = [e, x]; }
  return best[1];
}

/** From this size on what the palm lies on is flat, the other palm for example */
const FLAT = 20;
/** Slope of a shaft across the palm: at the index finger it lies nearer to the knuckles */
const TILT = 0.15;
/**
 * @param {ReturnType<typeof handOf>} h
 * @param {{ kind?: 'grip' | 'lay' | 'pinch' | 'hook', r?: number }} what r: metres. grip: fist around a shaft, a handle, a mug; lay: the palm on something large; pinch: between the tips of thumb and fingers; hook: a string in the bend of three fingers
 * @returns {{ pose: number[], at: number[], tilt: number, axis: number[], r: number }} at: where the middle of the thing is in the hand (lay: where the palm touches it)
 */
export function gripOf(h, { kind = 'grip', r = 0.013 }) {
  const size = max(0.01, Math.round((r / h.len) * 50) / 50), key = `${kind}${size}`; let out = h.solved.get(key); if (out) return out;
  if (kind === 'pinch') {
    const poses = [[0.02, 0.5, 0.62, 0.3], [-0.03, 0.62, 0.66, 0.32], [-0.07, 0.8, 0.8, 0.4], [-0.12, 0.95, 0.85, 0.45]], tips = [0, 1].map((i) => { const { at, pads } = finger(h, i, poses[i]); return off(along(at[2], at[3], 0.65), pads[2], PAD[i][2][1] + 0.012 + size); }), at = along(tips[0], tips[1], 0.45);
    out = { pose: [...poses.flat(), ...oppose(h, poses, null, at, 0)], at, tilt: 0, axis: [0, 0, 1], r: size };
  } else if (kind === 'hook') {
    const poses = [[-0.02, 0.12, 0.95, 0.75], [-0.05, 0.1, 0.95, 0.75], [-0.08, 0.14, 1, 0.8], [-0.12, 0.9, 1, 0.5]], at = [0, 0, 0]; for (const i of [0, 1, 2]) { const b = finger(h, i, poses[i]), p = off(along(b.at[2], b.at[3], 0.35), b.pads[2], PAD[i][2][0] + size); for (let k = 0; k < 3; k++) at[k] += p[k] / 3; }
    out = { pose: [...poses.flat(), ...oppose(h, poses, null, [1.0, 0.45, 0.2], 0)], at, tilt: 0, axis: [0, 0, 1], r: size };
  } else {
    const lay = kind === 'lay', tilt = lay ? 0 : TILT * clamp(1.3 - size * 1.6, 0, 1), axis = [sin(tilt), 0, cos(tilt)], x = lay ? 0.8 : lerp(0.86, 0.95, clamp((size - 0.1) / 0.3, 0, 1)), g = { at: [x, PALM + size, 0], axis, r: size };
    const poses = CLOSED.map((s, i) => wrap(h, i, g, lay ? (size > FLAT ? TOUCHING : LOOSE)[i] : s)), round = clamp((size - 0.12) / 0.3, 0, 1), a = lerp(1.75, 3.0, round), k = lay ? null : size + lerp(0.12, 0, round);
    const goal = lay ? [0.85, 0.24, 0.62] : [x + cos(a) * k, g.at[1] + sin(a) * k, lerp(0.26, 0.4, round)];
    out = { pose: [...poses.flat(), ...oppose(h, poses, g, goal)], at: lay ? [x, PALM, 0] : g.at, tilt, axis, r: size };
  }
  h.solved.set(key, out); return out;
}

/** A hand that holds nothing. curl: 0 flat … 0.4 at rest … 1 a fist, or one number each for the thumb (half as large) and the four fingers; spread: -1 fingers touch, 0 side by side, 1 as far apart as they go. */
export function freePose(h, curl, spread = 0, out = []) {
  const l = h.loose ??= loose(h), many = Array.isArray(curl);
  for (let i = 0; i < 4; i++) { const c = many ? curl[i + 1] : curl * (0.86 + 0.1 * i), k = clamp(c, 0, 1.05) / 1.05, o = i * 4; out[o] = lerp(lerp(LOOSE[i], l.fist[o], k), (spread < 0 ? TOUCHING : SPREAD)[i], Math.abs(spread)); for (let j = 1; j < 4; j++) out[o + j] = lerp(l.flat[j - 1], l.fist[o + j], k); }
  const c = many ? curl[0] * 2 : curl, k = clamp(c / 0.45, 0, 1), m = clamp((c - 0.45) / 0.5, 0, 1); for (let j = 0; j < 5; j++) out[16 + j] = lerp(lerp(l.thumbs[0][j], l.thumbs[1][j], k), l.thumbs[2][j], m);
  return out;
}
/** The thumb of a flat hand, at rest and over a fist. Found once with `oppose` for all hands (they have one shape), as nobody should wait for it when a person appears. */
const THUMBS = [[-0.7, -0.3, 0.48, 0.27, -0.49], [-0.26, -0.47, 0.07, -0.1, -0.13], [0.67, 0.5, 0.59, 0.62, 0.11]];
function loose(h) { return { flat: [-0.2, -0.12, -0.14], fist: CLOSED.flatMap((s, i) => wrap(h, i, { at: [0.86, PALM, 0], axis: [sin(TILT), 0, cos(TILT)], r: 0 }, s)), thumbs: THUMBS }; }

// ---------------------------------------------------------------- to the bones

const V1 = new T.Vector3(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion();
/** Rotation in the space of the hand → in that of the person; the left hand is a mirror. */
export const turn = (h, q, u, a) => { const s = sin(a / 2) * -h.q; return q.set((h.f[0] * u[0] + h.n[0] * u[1] + h.t[0] * u[2]) * s, (h.f[1] * u[0] + h.n[1] * u[1] + h.t[1] * u[2]) * s, (h.f[2] * u[0] + h.n[2] * u[1] + h.t[2] * u[2]) * s, cos(a / 2)); };
const Z = [0, 0, 1], Y = [0, 1, 0], Xs = [1, 0, 0];
/** Puts the numbers of a pose on the bones of a hand. @param {any} h handOf @param {Record<string, { quaternion: T.Quaternion }>} B @param {number[]} pose */
export function bend(h, B, pose) {
  for (let i = 0; i < 4; i++) {
    const o = i * 4, a = pose[o] - h.slopes[i], u = [sin(a), 0, cos(a)], name = FINGERS[i]; turn(h, B[`${name}a${h.s}`].quaternion, Z, pose[o + 1]).multiply(turn(h, Q1, Y, -a));
    turn(h, B[`${name}b${h.s}`].quaternion, u, pose[o + 2]); turn(h, B[`${name}c${h.s}`].quaternion, u, pose[o + 3]);
  }
  turn(h, B[`tha${h.s}`].quaternion, Y, -pose[17]).multiply(turn(h, Q1, Xs, -pose[16])).multiply(turn(h, Q2, h.axis ??= unit(sub(h.thumb[1], h.thumb[0])), pose[20]));
  turn(h, B[`thb${h.s}`].quaternion, h.hinge, pose[18]); turn(h, B[`thc${h.s}`].quaternion, h.hinge, pose[19]);
}
/** What is held in one hand and how; metres of an adult of 1.68 m. Weapons a person brings along say it themselves (arms.js), everything else is in the pose: hands.L.hold */
export const HOLDS = { hammer: { r: 0.0138 }, axe: { r: 0.0148 }, pick: { r: 0.0158 }, sickle: { r: 0.016 }, sword: { r: 0.0145 }, bow: { r: 0.0155 }, bread: { r: 0.044 }, jug: { r: 0.0095 }, mug: { r: 0.0425 }, fan: { r: 0.009 }, lantern: { r: 0.009 } };
/** @param {any} o pose @param {'L' | 'R'} s @param {number} g size of the person @returns {{ kind?: any, r?: number } | null} */
export function heldBy(o, s, g) { const H = o.hands?.[s]; if (H?.hold !== undefined) return H.hold; const it = o.things?.find((x) => x.hand === s && HOLDS[x.kind]); return it ? { r: HOLDS[it.kind].r * max(g, 0.8) } : null; }
/** From the wrist to the thing, in the space of the resting person, metres. @param {T.Vector3} out */
export const holdAt = (h, grip, out = V1) => { const [x, y, z] = grip.at; return out.set(h.f[0] * x + h.n[0] * y + h.t[0] * z, h.f[1] * x + h.n[1] * y + h.t[1] * z, h.f[2] * x + h.n[2] * y + h.t[2] * z).multiplyScalar(h.len); };
/** Direction of the fingers seen from a tilted shaft: across it */
export const acrossOf = (h, grip, out) => { const c = cos(grip.tilt), s = -sin(grip.tilt); return out.set(h.f[0] * c + h.t[0] * s, h.f[1] * c + h.t[1] * s, h.f[2] * c + h.t[2] * s); };
