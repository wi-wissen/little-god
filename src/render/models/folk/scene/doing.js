// What people do, for every person alike and from the time alone. Hands and feet are places in the world of a person at the origin facing +z.
// Work, prayer, play and fight (from LOOP on) follow the turns of the crowd (folk/poses.js ACTIONS): same rate, blow at the same moment, so that one figure can change into the other.

import * as T from 'three';
import { smooth, V } from './clay.js';
import { HOLDS } from './grip.js';

const { abs, cos, max, PI, sin } = Math;


/**
 * @param {string} name one of DOINGS @param {object} p person from createHuman @param {number} t seconds @param {boolean} [good] of a good or an evil god
 * @returns options for p.pose; besides: grip: point between the hands, where a carried thing belongs; things: tools, { kind, hand } or on the ground { kind };
 *   at: point the eyes should be on; lie: the whole body tipped over the hips, { a: radians to the front, y: metres of the hips above the ground }
 */
export function doing(name, p, t, good = true) {
  if (MORE[name]) return MORE[name](p, t, good);
  const g = p.height / 1.68, w = p.waist, H = (at, f, n, curl, pole) => ({ p: V(...at), f: V(...f), n: V(...n), curl, pole: V(...pole) });
  const down = (q, z = 0, out = 0) => H([q * (0.25 + out) * g, w - 0.2 * g + abs(z) * 0.12, 0.05 * g + z], [q * 0.08, -1, 0.2 + z], [-q, 0, 0.1], 0.38, [q * 0.5, 0, -1]), hip = (q) => H([q * 0.165 * g, w - 0.055 * g, 0.03 * g], [-q * 0.25, -0.45, 0.85], [-q, 0.05, -0.1], 0.35, [q, 0.1, -0.5]);
  const apart = { L: { p: [0.105 * g * p.stride, 0, 0.04 * g], yaw: 0.2 }, R: { p: [-0.095 * g * p.stride, 0, -0.02 * g], yaw: -0.16 } };
  if (name === 'walk' || name === 'carry') {
    const load = name === 'carry', cycle = load ? 1.12 : 1.02, long = (load ? 0.74 : 0.92) * g, c = t / cycle, z = c * long, a = c * 2 * PI, foot = (q, half) => { const f = (((c + half) % 1) + 1) % 1, on = 0.6, s = (f - on) / (1 - on), k = f < on ? 0.5 * on - f : -0.5 * on + on * smooth(0, 1, s), up = f < on ? 0 : sin(PI * s) ** 1.4; return { p: [q * 0.075 * g * p.stride, 0.05 * g * up, z + k * long + 0.01], yaw: q * 0.08, pitch: f > 0.45 && f < on ? 0.6 * smooth(0.45, on, f) : f >= on ? 0.6 * (1 - smooth(0, 0.7, s)) - 0.12 * smooth(0.6, 0.95, s) : -0.12 * smooth(0.08, 0, f) }; };
    const swing = sin(a + 0.9), sway = cos(a - 0.6), pose = { pos: [0, z], feet: { L: foot(1, 0), R: foot(-1, 0.5) }, crouch: (0.022 + 0.012 * cos(2 * a - 0.7)) * g, shift: 0.016 * g * sway, lean: load ? -0.03 : 0.05, twist: 0.07 * swing * (load ? 0.4 : 1), side: -0.02 * sway, knees: 0.06, look: V(0.2 * sin(t * 0.4), p.height * 0.9, z + 4), mood: load ? 'smile' : 'calm' };
    if (!load) return { ...pose, hands: { L: move(down(1, -0.13 * swing * g, 0.01), z), R: move(down(-1, 0.13 * swing * g, 0.01), z) } };
    const grip = V(0.0, w + 0.1 * g + 0.008 * cos(2 * a), z + 0.29 * g); return { ...pose, grip, look: V(0.25, p.height * 0.8, z + 2.5), hands: { L: H([0.055 * g, grip.y - 0.11 * g, grip.z + 0.01], [-0.9, 0.05, 0.4], [-0.1, 1, 0], 0.18, [1, -0.5, -0.4]), R: H([-0.112 * g, grip.y + 0.015 * g, grip.z - 0.005], [0.35, 0.25, 1], [1, 0, -0.2], 0.62, [-1, -0.5, -0.4]) } };
  }
  const base = { feet: apart, shift: -0.014 + 0.006 * sin(t * 0.7) };
  if (name === 'wave') { const k = sin(t * 7.2), on = smooth(0, 0.5, t % 4.4) * smooth(3.4, 2.7, t % 4.4), u = [0.27 + 0.045 * k * on, 1.0 + 0.0 * k, 0.16], low = down(-1), hand = H([-u[0] * g, (w / g + (1.52 - w / g) * on) * g - 0.1 * g * (1 - on), (0.05 + 0.14 * on) * g], [-0.32 * k * on - 0.1, on * 2 - 1, 0.1], [on > 0.5 ? 0.1 : 1, 0, on > 0.5 ? 1 : 0.1], 0.12 + 0.2 * (1 - on), [-1, -0.7 * on, -0.6]); hand.spread = 0.4 * on; return { ...base, tilt: -0.07 * on, twist: 0.05, shrug: 0.04 * on, mood: 'hearty', hands: { L: hip(1), R: on > 0.02 ? hand : low } }; }
  if (name === 'laugh') { const on = 0.35 + 0.65 * smooth(0, 0.6, t % 3.8) * smooth(3.4, 2.4, t % 3.8), k = abs(sin(t * 8.6)) * on; return { ...base, lean: 0.10 * on + 0.03 * k, nod: -0.16 * on + 0.05 * k, tilt: 0.09, shrug: 0.10 * k, twist: 0.08, mood: on > 0.5 ? 'laugh' : 'hearty', hands: { L: H([0.05 * g, w + 0.03 * g, 0.175 * g], [-0.95, -0.15, 0.1], [0, 0, -1], 0.25, [1, -0.3, -0.3]), R: hip(-1) } }; }
  const beat = sin(t * 2.3) + 0.5 * sin(t * 3.7), show = 0.5 + 0.5 * sin(t * 0.9), say = 0.75 * smooth(0.1, 0.3, (t * 0.37) % 1) * smooth(1, 0.9, (t * 0.37) % 1);
  return { ...base, talk: say, mood: 'smile', nod: 0.03 * beat * say, tilt: 0.05 * sin(t * 0.8), twist: 0.1 + 0.03 * beat, hands: { L: H([(0.15 + 0.05 * show) * g, w + (0.14 + 0.02 * beat) * g, (0.27 + 0.03 * show) * g], [0.25, 0.35, 1], [-0.35, 0.9, 0.1], 0.3, [1, -0.7, -0.4]), R: H([-(0.12 + 0.03 * show) * g, w + (0.10 - 0.02 * beat) * g, 0.26 * g], [0.1, 0.25, 1], [0.35, 0.9, 0], 0.32, [-1, -0.7, -0.4]) } };
  function move(h, z) { h.p.z += z; return h; }
}

// ---------------------------------------------------------------- after the turns of the crowd

/** Turns per second, as in folk/poses.js */
export const LOOP = { hammer: 1, harvest: 0.55, chop: 0.75, mine: 0.7, pray: 0.16, dance: 0.9, cheer: 1.3, cower: 1.5, sleep: 0.22, dead: 0.01, held: 1.1, fly: 0.9, sit: 0.2, eat: 0.2, fight: 0.95, shoot: 0.5 };
const MORE = { march, hold, hammer: turning('hammer', hammer), harvest: turning('harvest', harvest), chop: turning('chop', chop), mine: turning('mine', mine), pray: turning('pray', pray), dance: turning('dance', dance), cheer: turning('cheer', cheer), cower: turning('cower', cower), sleep: turning('sleep', sleep), dead, held: turning('held', held), fly: turning('fly', fly), sit: turning('sit', sit), eat: turning('eat', eat), fight: turning('fight', fight), shoot: turning('shoot', shoot), run, flee, bow };
export const DOINGS = ['walk', 'carry', 'wave', 'laugh', 'talk', ...Object.keys(MORE)];
/** Seconds to get into something and out of it again, where it takes longer than the usual moment */
export const SLOW = { sit: 0.8, eat: 0.8, sleep: 1, pray: 0.7, dead: 0.6 };

function turning(name, f) { return (p, t, good) => f(p, (((t * LOOP[name]) % 1) + 1) % 1, good); }
const TAU = 2 * PI, S = (t) => sin(t * TAU), lerp = (a, b, k) => a + (b - a) * k, l3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
/** Slow lift, sudden blow, as in the crowd: 0 down … 1 raised. */
const blow = (t) => smooth(0.08, 0.6, t) * (1 - smooth(0.68, 0.8, t));
export const hand = (at, f, n, curl, pole) => ({ p: V(...at), f: V(...f).normalize(), n: V(...n).normalize(), curl, pole: V(...pole) });
/** Hand around a shaft; d: where the shaft leads on the side of the thumb, n: where the palm looks. q: 1 left, −1 right */
export const grasp = (q, at, d, n, pole = [q * 0.9, -0.6, -0.4], curl = 1.05) => { const D = V(...d).normalize(), N = V(...n).addScaledVector(D, -V(...n).dot(D)).normalize(), f = q < 0 ? V(0, 0, 0).crossVectors(N, D) : V(0, 0, 0).crossVectors(D, N); return { p: V(...at), f, n: N, curl, pole: V(...pole) }; };
/** Measures of a person: g size, w waist, s shoulders, ear: how far beside the middle a raised hand is clear of the head; all in metres */
export const of = (p) => ({ g: p.height / 1.68, w: p.waist, s: p.joints.armL.at[1], hip: p.joints.legL.at[1], thigh: gap(p, 'legL', 'shinL'), shin: gap(p, 'shinL', 'footL'), ear: 0.7 * (p.height - p.joints.head.at[1]) + 0.07 * p.height / 1.68 });
const gap = (p, a, b) => Math.hypot(...p.joints[a].at.map((x, i) => x - p.joints[b].at[i]));
export const foot = (g, x, z, yaw = 0, y = 0, pitch = 0) => ({ p: [x * g, y * g, z * g], yaw, pitch });
const wide = (g, x = 0.13, z = 0.1) => ({ L: foot(g, x, z, 0.2), R: foot(g, -x, -z, -0.35) });

const E = new T.Euler(), Q = new T.Quaternion();
/** Where a point fixed to the chest is when the trunk is bent (as in human.js pose). @returns {(at: number[]) => number[]} from the upright figure to the world; turn: directions */
export function trunk(p, { lean = 0, twist = 0, side = 0, shift = 0, crouch = 0, pos = [0, 0], yaw = 0 }) {
  const J = p.joints, chain = [['chest', lean * 0.4, twist * 0.45, -shift * 0.9 + side * 0.4], ['spine', lean * 0.4, twist * 0.35, -shift * 1.7 + side * 0.4], ['hips', lean * 0.2, twist * 0.2, shift * 1.3 + side * 0.2]].map(([n, x, y, z]) => [J[n].at, new T.Quaternion().setFromEuler(E.set(x, y, z, 'YXZ'))]);
  Q.setFromAxisAngle(V(0, 1, 0), yaw); const all = Q.clone();
  const to = (at) => { const v = V(...at); for (const [o, q] of chain) { v.x -= o[0]; v.y -= o[1]; v.z -= o[2]; v.applyQuaternion(q); v.x += o[0]; v.y += o[1]; v.z += o[2]; } v.x += shift; v.y -= crouch; v.applyQuaternion(all); return [v.x + pos[0], v.y, v.z + pos[1]]; };
  to.turn = (d) => { const v = V(...d); for (const [, q] of chain) v.applyQuaternion(q); return v.applyQuaternion(all).toArray(); };
  return to;
}
/** A hand that keeps its place at the chest */
export const fixed = (to, at, f, n, curl, pole) => hand(to(at), to.turn(f), to.turn(n), curl, to.turn(pole));

/** Standing with a load. */
function hold(p, t) {
  const { g, w } = of(p), grip = V(0, w + 0.1 * g, 0.29 * g), k = sin(t * 0.6);
  return { lean: -0.04, shift: 0.013 * g * k, side: -0.015 * k, twist: 0.03 * sin(t * 0.37), feet: { L: foot(g, 0.1, 0.03, 0.2), R: foot(g, -0.1, -0.02, -0.2) }, grip, mood: 'calm', hands: { L: hand([0.055 * g, grip.y - 0.11 * g, grip.z + 0.01], [-0.9, 0.05, 0.4], [-0.1, 1, 0], 0.18, [1, -0.5, -0.4]), R: hand([-0.112 * g, grip.y + 0.015 * g, grip.z - 0.005], [0.35, 0.25, 1], [1, 0, -0.2], 0.62, [-1, -0.5, -0.4]) } };
}

/** At the bench: the right hand strikes, the left one holds the piece. */
function hammer(p, t) {
  const { g, w, s } = of(p), b = blow(t), hit = [-0.02 * g, w - 0.06 * g, 0.5 * g];
  return { lean: lerp(0.3, 0.1, b), twist: lerp(0.1, -0.16, b), crouch: 0.03 * g, feet: wide(g, 0.11, 0.08), at: V(...hit), mood: 'work', things: [{ kind: 'hammer', hand: 'R' }],
    hands: { R: grasp(-1, l3([-0.12 * g, w - 0.01 * g, 0.33 * g], [-0.25 * g, s - 0.02 * g, 0.2 * g], b), l3([0.25, -0.1, 1], [0.15, 1, -0.25], b), [1, 0, 0.1]), L: hand([0.1 * g, w - 0.05 * g, 0.4 * g], [-0.35, -0.1, 1], [-0.25, -1, 0], 0.4, [1, -0.3, -0.4]) } };
}

/** Bent down, the sickle goes from right to left, the left hand gathers the stalks. */
function harvest(p, t) {
  const { g } = of(p), k = S(t), c = sin(t * TAU + PI / 2), o = { lean: 0.95 + 0.04 * c, twist: 0.2 * k, crouch: (0.16 + 0.01 * c) * g, pos: [0, -0.13 * g] };
  return { ...o, nod: -0.25, feet: { L: foot(g, 0.14, 0.12, 0.25), R: foot(g, -0.13, -0.08, -0.3) }, at: V(0.05 * k, 0.2 * g, 0.6 * g), mood: 'work', things: [{ kind: 'sickle', hand: 'R' }],
    hands: { R: grasp(-1, [(-0.2 + 0.16 * k) * g, (0.61 - 0.02 * c) * g, (0.33 + 0.06 * c) * g], [0.25 + 0.3 * k, -0.45, 1], [0.7, -0.5, -0.4], [-1, 0.1, -0.3]), L: hand([(0.2 + 0.05 * k) * g, 0.61 * g, (0.36 - 0.05 * k) * g], [-0.35, -0.8, 0.5], [-0.8, 0.2, -0.3], 0.5 + 0.25 * k, [1, 0.1, -0.3]) } };
}

/** The axe comes over the right shoulder and falls to the front. */
function chop(p, t) {
  const { g, w, s } = of(p), b = blow(t), L = l3([0.05 * g, w - 0.02 * g, 0.25 * g], [-0.05 * g, s - 0.2 * g, 0.26 * g], b), R = l3([-0.03 * g, w - 0.08 * g, 0.44 * g], [-0.23 * g, s + 0.02 * g, 0.16 * g], b), d = R.map((x, i) => x - L[i]);
  return { lean: lerp(0.32, -0.03, b), twist: lerp(0.22, -0.42, b), crouch: lerp(0.06, 0.02, b) * g, feet: wide(g, 0.13, 0.12), at: V(0, 0.75 * g, 0.9 * g), mood: 'work', things: [{ kind: 'axe', hand: 'R' }], hands: { L: { ...grasp(1, L, d, [-1, 0.2, 0]), hold: { r: HOLDS.axe.r * max(g, 0.8) } }, R: grasp(-1, R, d, [1, 0.2, 0]) } };
}

/** The pick goes up over the head and down into the stone. */
function mine(p, t) {
  const { g, w, s } = of(p), b = blow(t), L = l3([0.04 * g, w - 0.04 * g, 0.35 * g], [0.05 * g, s + 0.04 * g, 0.3 * g], b), R = l3([-0.04 * g, w - 0.13 * g, 0.51 * g], [-0.06 * g, s + 0.2 * g, 0.24 * g], b), d = R.map((x, i) => x - L[i]);
  return { lean: lerp(0.55, -0.1, b), crouch: lerp(0.09, 0.01, b) * g, nod: lerp(-0.1, 0.05, b), feet: wide(g, 0.13, 0.12), at: V(0, 0.35 * g, 0.95 * g), mood: 'work', things: [{ kind: 'pick', hand: 'R' }], hands: { L: { ...grasp(1, L, d, [-1, 0.2, 0]), hold: { r: HOLDS.pick.r * max(g, 0.8) } }, R: grasp(-1, R, d, [1, 0.2, 0]) } };
}

/** On the knees; the hands are folded, then they rise. Before an evil god only the hands open a little. */
function pray(p, t, good) {
  const { g, s, hip, thigh, shin, ear } = of(p), b = smooth(0.35, 0.55, t) * (1 - smooth(0.8, 1, t)) * (good ? 1 : 0.35), o = { lean: lerp(0.12, -0.08, b), crouch: hip - 0.07 * g - thigh * 0.995 }, to = trunk(p, o), y = 0.17 * g;
  const back = Math.sqrt(shin * shin - 0.1 * 0.1 * g * g), ft = (q) => ({ p: [q * 0.1 * g, 0, 0.02 * g - back - p.joints.footL.at[2]], pitch: 1.2 });
  const flat = b < 0.12, at = (q) => l3([flat ? 0 : q * 0.012 * g, s - 0.1 * g, 0.225 * g], [q * (ear + 0.1 * g), s + 0.16 * g, 0.22 * g], b), one = (q) => fixed(to, at(q), l3([-q * 0.05, 1, 0.25], [q * 0.25, 1, 0.2], b), l3([-q, 0, 0], [-q * 0.5, 0.1, 0.8], b), 0.08 + 0.1 * b, [q, -0.9, -0.2]), both = { L: one(1), R: one(-1) }; if (flat) both.L.hold = both.R.hold = { kind: 'lay', r: 9 }; // palm on palm
  return { ...o, nod: lerp(0.3, -0.3, b), knees: 0.1, feet: { L: ft(1), R: ft(-1) }, at: V(0, lerp(0.5, 2.6, b) * g, 2.4 * g), mood: b > 0.5 ? 'listen' : 'content', hands: both };
}

function dance(p, t, good) {
  const { g, w, s, ear } = of(p), k = S(t), a = abs(k), l = max(0, k), r = max(0, -k);
  if (!good) { // measured steps, the arms rise together
    const b = smooth(0.04, 0.36, t) * (1 - smooth(0.54, 0.86, t)), o = { lean: lerp(0.1, -0.08, b), crouch: 0.03 * g }, to = trunk(p, o), one = (q) => fixed(to, l3([q * 0.13 * g, w + 0.18 * g, 0.24 * g], [q * (ear + 0.02 * g), s + 0.36 * g, 0.1 * g], b), l3([-q * 0.2, 0.8, 0.6], [q * 0.1, 1, 0], b), l3([-q, 0.2, 0], [-q * 0.6, 0, 0.8], b), 0.25, [q, -0.6, -0.2]);
    return { ...o, nod: lerp(0.15, -0.15, b), shift: 0.02 * g * k, feet: { L: foot(g, 0.1, 0.04, 0.15, 0.07 * l), R: foot(g, -0.1, -0.02, -0.15, 0.07 * r) }, mood: 'calm', hands: { L: one(1), R: one(-1) } };
  }
  const o = { crouch: (0.035 - 0.11 * a) * g, side: 0.14 * k, twist: 0.3 * k, shift: 0.02 * g * k }, to = trunk(p, o), wave = S(t * 2), one = (q) => fixed(to, [q * (ear + (0.09 + 0.04 * q * k) * g), s + (0.2 + 0.05 * q * wave) * g, 0.1 * g], [q * 0.2, 1, 0.1], [-q * 0.6, 0, 0.8], 0.2, [q, -0.7, -0.3]), hop = 0.075 * a;
  return { ...o, tilt: -0.1 * k, mood: 'hearty', feet: { L: foot(g, 0.09, 0.03 + 0.12 * l, 0.2, hop + 0.14 * l, 0.5 * l), R: foot(g, -0.09, 0.03 + 0.12 * r, -0.2, hop + 0.14 * r, 0.5 * r) }, hands: { L: one(1), R: one(-1) } };
}

function cheer(p, t, good) {
  const { g, w, s, ear } = of(p), k = S(t), u = 0.5 + 0.5 * k, up = max(0, k); // raise: soldiers lift the sword
  if (!good) { const o = { raise: 1, lean: -0.05, twist: 0.08 }, to = trunk(p, o); return { ...o, feet: { L: foot(g, 0.1, 0.05, 0.2), R: foot(g, -0.09, -0.04, -0.2) }, nod: -0.05, mood: 'calm', hands: { L: hand([0.24 * g, w - 0.2 * g, 0.06 * g], [0.08, -1, 0.2], [-1, 0, 0.1], 0.5, [0.5, 0, -1]), R: fixed(to, l3([-ear - 0.03 * g, s + 0.02 * g, 0.2 * g], [-ear, s + 0.42 * g, 0.07 * g], u), [0, 1, 0.05], [0.3, 0, 1], 1.15, [-1, -0.6, 0]) } }; }
  const o = { raise: 1, lean: -0.06, crouch: (0.05 * (1 - u) - 0.17 * up) * g }, to = trunk(p, o), one = (q) => fixed(to, [q * (ear + (0.02 + 0.05 * u) * g), s + (0.22 + 0.17 * u) * g, 0.05 * g], [q * 0.15, 1, 0], [-q * 0.4, 0, 0.9], 0.3, [q, -0.7, -0.1]);
  return { ...o, nod: -0.12, mood: 'laugh', feet: { L: foot(g, 0.1, 0.03 - 0.05 * up, 0.2, 0.15 * up, 0.5 * up), R: foot(g, -0.1, -0.02 - 0.08 * up, -0.2, 0.17 * up, 0.6 * up) }, hands: { L: one(1), R: one(-1) } };
}

/** Crouched on the ground, the arms over the head. */
function cower(p, t) {
  const { g, hip } = of(p), k = 0.6 * S(t * 3), J = p.joints.head.at, top = p.height - J[1], o = { lean: 0.8 + 0.012 * k, side: 0.012 * k, crouch: hip - 0.33 * g, pos: [0, -0.1 * g] }, to = trunk(p, o);
  const one = (q) => fixed(to, [q * 0.07 * g, J[1] + top * 0.98, J[2] - 0.02 * g + q * 0.015 * g], [-q * 0.75, 0.05, -0.7], [0, -1, 0.1], 0.35, [q, 0.1, 0.4]);
  return { ...o, nod: 0.3, shrug: 0.12, knees: 0.3, mood: 'afraid', at: V(0, 0.1, 0.8), feet: { L: foot(g, 0.11, 0.05, 0.25), R: foot(g, -0.11, 0, -0.25) }, hands: { L: one(1), R: one(-1) } };
}

/** On the back, one knee drawn up, a hand on the belly. */
function sleep(p, t) {
  const { g, w } = of(p), k = S(t);
  return { lie: { a: -PI / 2, y: 0.115 * g }, lean: 0.03, tilt: 0.2, nod: 0.12, mood: 'content', shut: 1, feet: { L: foot(g, 0.1, 0.05, 0.3, 0.05, 0.6), R: foot(g, -0.07, 0, -0.35, 0, 0.55) },
    hands: { L: hand([0.02 * g, w + 0.06 * g, (0.155 + 0.004 * k) * g], [-0.95, 0.1, 0.05], [0, 0, -1], 0.25, [1, -0.3, -0.2]), R: hand([-0.27 * g, w - 0.14 * g, -0.04 * g], [-0.25, -1, 0], [0.2, 0, -1], 0.4, [-1, 0, 0]) } };
}
/** On the face, the arms thrown out. */
function dead(p) {
  const { g, w, s } = of(p);
  return { lie: { a: PI / 2, y: 0.13 * g }, tilt: 0.1, headLook: V(3, p.height, 0.2), look: V(3, p.height, 0.2), still: 1, shut: 1, feet: { L: foot(g, 0.16, 0, 0.5, 0, 0.9), R: foot(g, -0.11, 0, -0.4, 0, 1) },
    hands: { L: hand([0.34 * g, s + 0.2 * g, 0.1 * g], [0.3, 1, 0], [0, 0, 1], 0.35, [1, -0.3, 0]), R: hand([-0.34 * g, w, 0.09 * g], [-0.3, -1, 0], [0, 0, 1], 0.4, [-1, 0, 0]) } };
}

/** Hangs by the collar from the hand of the god and kicks; under an evil god only a little. */
function held(p, t, good) {
  const { g, s } = of(p), a = S(t), c = S(t * 2), e = good ? 1 : 0.5, o = { lean: 0.12, side: 0.1 * a, twist: 0.12 * c * e }, to = trunk(p, o), one = (q) => fixed(to, [q * (0.36 + 0.03 * c) * g, s - (0.2 - 0.12 * q * c * e) * g, (0.2 + 0.06 * q * c * e) * g], [q * 0.5, 0.1 + 0.3 * q * c * e, 0.7], [-q * 0.3, -0.9, 0.3], 0.25, [q, -0.4, -0.8]);
  const ft = (q) => foot(g, q * 0.11, 0.02 + 0.2 * q * c, q * 0.15, 0.17 + 0.07 * q * c, 0.75);
  return { ...o, nod: 0.05, knees: 0.15, air: 1, mood: good ? 'worry' : 'afraid', feet: { L: ft(1), R: ft(-1) }, hands: { L: one(1), R: one(-1) } };
}
/** Thrown: turns over the hips once in a round. */
function fly(p, t) {
  const { g, s, hip } = of(p), a = S(t), o = { lean: 0.12 * a }, to = trunk(p, o), one = (q) => fixed(to, [q * 0.42 * g, s + 0.18 * q * a * g, 0.12 * g], [q, 0.35 * q * a, 0.2], [0, -0.4, 1], 0.2, [q * 0.3, -0.5, -0.8]), ft = (q) => foot(g, q * 0.2, 0.02 + 0.24 * q * a, q * 0.2, 0.14 + 0.05 * q * a, 0.7);
  return { ...o, lie: { a: t * TAU, y: hip }, air: 1, mood: 'afraid', feet: { L: ft(1), R: ft(-1) }, hands: { L: one(1), R: one(-1) } };
}

/** On a stool. */
function sit(p, t, good) {
  const { g, s, hip, thigh, shin } = of(p), k = S(t), knee = shin + p.joints.footL.at[1], o = { lean: 0.09 + 0.02 * k, crouch: hip - knee * 0.98, twist: 0.06 * k * (good ? 1 : 0.2), side: 0.02 * k }, z = thigh - p.joints.footL.at[2] + 0.02 * g, lap = knee + 0.085 * g;
  return { ...o, knees: 0.16, mood: 'content', stool: knee - 0.085 * g, things: [{ kind: 'stool' }], feet: { L: { p: [0.11 * g, 0, z], yaw: 0.2 }, R: { p: [-0.12 * g, 0, z - 0.05 * g], yaw: -0.22 } },
    hands: { L: hand([0.105 * g, lap, 0.27 * g], [-0.25, -0.1, 1], [0, -1, 0], 0.3, [1, 0.1, -0.5]), R: hand([-0.11 * g, lap, 0.25 * g], [0.3, -0.1, 1], [0, -1, 0], 0.3, [-1, 0.1, -0.5]) } };
}
/** The same with a piece of bread: a bite, then chewing. */
function eat(p, t, good) {
  const o = sit(p, t, good), { g } = of(p), H = p.joints.head.at, top = p.height - H[1], b = smooth(0.08, 0.24, t) * (1 - smooth(0.38, 0.52, t)), to = trunk(p, o), R = o.hands.R, up = fixed(to, [-0.05 * g, H[1] - 0.075 * g, H[2] + top * 0.6 + 0.05 * g], [0.75, 0.55, -0.35], [0.1, 0.45, -0.9], 0.7, [-1, -0.8, 0.1]), low = hand([-0.09 * g, R.p.y + 0.055 * g, 0.24 * g], [0.45, 0.1, 0.9], [0.2, 0.95, -0.1], 0.7, [-1, -0.3, -0.4]);
  return { ...o, talk: 0.25 * smooth(0.4, 0.46, t) * (1 - smooth(0.85, 1, t)), nod: 0.06 * b, at: b > 0.5 ? V(0, p.height * 0.8, 2 * g) : undefined, things: [{ kind: 'stool' }, { kind: 'bread', hand: 'R' }], hands: { L: o.hands.L, R: { p: low.p.clone().lerp(up.p, b), f: low.f.clone().lerp(up.f, b), n: low.n.clone().lerp(up.n, b), curl: 0.7, pole: low.pole.clone().lerp(up.pole, b) } } };
}

/** Sword in the right hand, the left one guards. */
function fight(p, t) {
  const { g, w, s } = of(p), b = blow(t);
  return { lean: lerp(0.24, -0.02, b), twist: lerp(0.3, -0.36, b), crouch: lerp(0.1, 0.05, b) * g, feet: { L: foot(g, 0.12, 0.2, 0.1), R: foot(g, -0.13, -0.18, -0.6) }, at: V(0, 1.4 * g, 2.5 * g), mood: 'stern', things: [{ kind: 'sword', hand: 'R' }],
    hands: { R: grasp(-1, l3([-0.02 * g, w + 0.12 * g, 0.46 * g], [-0.3 * g, s + 0.1 * g, 0.06 * g], b), l3([0.35, 0.05, 1], [-0.1, 0.9, -0.5], b), [1, 0, 0.2]), L: hand([0.2 * g, w + 0.15 * g, 0.3 * g], [-0.4, 0.75, 0.4], [-0.6, 0, -0.8], 0.8, [1, -0.5, -0.3]) } };
}
/** Bow in the left hand, side to the enemy; draws and lets go as the crowd does. */
function shoot(p, t) {
  const { g, s } = of(p), d = smooth(0.15, 0.5, t) * (1 - smooth(0.72, 0.76, t)), r = smooth(0.72, 0.8, t) * (1 - smooth(0.85, 1, t)), y = s + 0.02 * g, open = max(d, r * 0.9), front = (p.arms ? -0.18 : -0.2) * g, away = p.arms ? 0.54 : 0.49, k = 0.15 + 0.45 * open, u = 1 / Math.hypot(0.15, 1), drawing = t < 0.735 || t > 0.97; // the string runs before the chest
  return { yaw: -PI / 2, side: -0.02, feet: { L: foot(g, 0.02, 0.16, -0.25), R: foot(g, 0.02, -0.16, 0.1) }, at: V(0, s + 0.1 * g, 6), headLook: V(0, s + 0.1 * g, 6), mood: 'stern', things: [{ kind: 'bow', hand: 'L', draw: d }, ...(t < 0.74 || t > 0.97 ? [{ kind: 'arrow', hand: 'L', draw: d }] : [])],
    hands: { L: grasp(1, [p.arms ? 0.06 * g + front : 0.1 * g + front, y, away * g], [0, 1, 0], [0.15, 0, 1], [0.4, -1, 0]), R: { ...hand([(p.arms ? 0.06 * g + front : 0.1 * g + front) - 0.15 * u * k * g, y, (away - u * k - 0.12 * r) * g], [0.35, 0, 1], [0.95, 0, -0.3], 0.55, [-0.6, 0.15, -1]), hold: drawing ? { kind: 'hook', r: 0.0025 } : null } } };
}

/** In step: straight, the arms swing evenly. */
function march(p, t) {
  const { g } = of(p), o = doing('walk', p, t), z = o.pos[1], s = sin((t / 1.02) * TAU + 0.9);
  for (const k of ['L', 'R']) o.feet[k].p[1] *= 1.35;
  const arm = (q, k) => hand([q * 0.27 * g, p.waist - 0.2 * g + 0.05 * g * abs(k), 0.05 * g + 0.16 * g * k + z], [q * 0.05, -1, 0.25 + 0.4 * k], [-q, 0, 0.1], 0.8, [q * 0.5, 0, -1]);
  return { ...o, lean: 0.01, nod: -0.02, twist: 0.05 * s, mood: 'calm', hands: { L: arm(1, -s), R: arm(-1, s) } };
}
/** Longer and higher steps than in the walk, arms bent, trunk to the front. */
function run(p, t) {
  const { g, s: high } = of(p), o = doing('walk', p, t), z = o.pos[1], a = (t / 1.02) * TAU, s = sin(a + 0.9), far = z * 1.65;
  for (const k of ['L', 'R']) { const f = o.feet[k]; f.p[2] = (f.p[2] - z) * 1.36 - 0.03 * g + far; f.p[1] *= 2.6; f.pitch *= 1.35; }
  const arm = (q, k) => hand([q * 0.2 * g, high - (0.24 - 0.07 * k) * g, (0.13 + 0.16 * k) * g + far], [-q * 0.15, 0.4 + 0.3 * k, 0.8], [-q, 0, 0.1], 0.75, [q * 0.3, -1, -0.9]);
  return { ...o, pos: [0, far], lean: 0.17, crouch: (0.06 - 0.03 * abs(sin(a))) * g, twist: 0.13 * s, nod: -0.1, hands: { L: arm(1, -s), R: arm(-1, s) } };
}
/** The same with the arms in the air. */
function flee(p, t) {
  const o = run(p, t), { g, s, ear } = of(p), to = trunk(p, o), a = (t / 1.02) * TAU, one = (q) => fixed(to, [q * (ear + 0.03 * g), s + (0.24 + 0.05 * q * sin(2 * a)) * g, (0.17 + 0.05 * q * sin(a)) * g], [q * 0.15, 1, 0.1], [-q * 0.4, 0, 0.9], 0.15, [q, -0.6, -0.3]);
  return { ...o, mood: 'afraid', twist: 0.09 * sin(a + 0.9), hands: { L: one(1), R: one(-1) } };
}

/** A look first, then a bow from the hips, one hand before the chest, and up again. */
function bow(p, t) {
  const { g, w } = of(p), x = t % 5.4, k = smooth(0.9, 1.9, x) * smooth(4.4, 3.4, x), h = smooth(0, 0.9, x) * smooth(5.3, 4.4, x), low = (q, z) => hand([q * 0.24 * g, w - 0.22 * g + abs(z) * 0.12, 0.05 * g + z], [q * 0.08, -1, 0.2 + z], [-q, 0, 0.1], 0.38, [q * 0.5, 0, -1]), R = low(-1, 0), C = hand([0.03 * g, w + 0.16 * g - 0.03 * g * k, (0.2 + 0.13 * k) * g], [0.95, 0.1, 0.1], [0, 0.1, -1], 0.25, [-1, -0.4, 0.2]);
  return { lean: 0.44 * k, nod: 0.34 * k, tilt: 0.05 * (1 - k), crouch: 0.02 * g * k, mood: 'calm', feet: { L: foot(g, 0.085, 0.07, 0.18), R: foot(g, -0.085, -0.05, -0.18) }, hands: { L: low(1, -0.12 * g * k), R: { p: R.p.lerp(C.p, h), f: R.f.lerp(C.f, h), n: R.n.lerp(C.n, h), curl: lerp(0.38, 0.25, h), pole: R.pole.lerp(C.pole, h) } } };
}
