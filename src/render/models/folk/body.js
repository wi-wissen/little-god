// Figures of all types, built from the same parts. Metres of an adult; children are scaled as a whole.

import * as T from 'three';
import { Sculpt } from './sculpt.js';
import { traits } from './looks.js';
import { fineHand, fineHead } from './face.js';
import { adorn, locks, moustache, plume, shoe, tuft } from './detail.js';

const { PI, sin, cos, max, min, abs } = Math, lerp = (a, b, k) => a + (b - a) * k;
const box = new T.BoxGeometry(1, 1, 1), stick = new T.CylinderGeometry(1, 1, 1, 5, 1, true), knob = new T.IcosahedronGeometry(1, 0);
/** Numbers of the things in the hand or on the back (aLimb.w); 1 means empty hands. */
export const GEAR = { none: 1, hammer: 2, sickle: 3, axe: 4, pick: 5, bundle: 6, log: 7, basket: 8, sack: 9, own: 10, arrow: 11 };
export const CARRY = ['none', 'bundle', 'log', 'basket', 'sack'];
const PELVIS = { limb: 0 }, TORSO = { limb: 1 }, HEAD = { limb: 2 }, SKIRT = { limb: 7 }, CLOAK = { limb: 8, evilNormal: true };

/** What makes each type; variants change hair, build, hem and beard on top. */
const TYPE = {
  man: { hem: 0.56, sleeve: 1.2, tools: 1, cloak: 0 },
  woman: { hem: 0.2, sleeve: 1.24, tools: 1, hips: 1.08, chest: 0.93, bust: 0.018, cloak: 0 },
  child: { hem: 0.55, sleeve: 1.25, size: 0.655, head: 1.68, chest: 1.0, hips: 1.1, style: 'child', load: 1 },
  elder: { hem: 0.24, sleeve: 1.0, style: 'stick', chest: 0.95, cloak: 0.95, wide: 1, load: 1 },
  priest: { hem: 0.14, sleeve: 0.95, style: 'robe', wide: 1, cloak: 0, load: 1 },
  swordsman: { hem: 0.6, sleeve: 1.24, style: 'sword', chest: 1.12, cloak: 0.72 },
  archer: { hem: 0.6, sleeve: 1.0, style: 'bow', cloak: 1.12 },
  crew: { hem: 0.62, sleeve: 1.24, chest: 1.14, tools: 1 },
};
export const HUMANS = Object.keys(TYPE);
/** Clothes of the priests, as the fine ones wear them: hem of the robe, hem of the cloak, shoulder cape, wide sleeves; Lindra's priestess wears no cloak. */
const robes = (people, v) => (people === 'fjell' ? { hem: 0.2, cloak: 0.5, cape: 1.24, wide: 0 } : people === 'ash' ? { hem: 0.2, cloak: 0.42, cape: 1.08, wide: 0 } : people === 'lindra' && v % 2 === 0 ? { cloak: 0.32, cape: 1.2 } : { cape: 0 });


/** One figure as separate shapes. Height, girth, belly and hem of the variants are left to the shader. */
export function figure(type, people, v, k) { const work = making(type, people, v, k); for (;;) { const { done, value } = work.next(); if (done) return value; } }
/** The same part by part. */
export function* making(type, people, v, k = new Sculpt(sizeOf(type))) {
  const d = type === 'priest' ? { ...TYPE.priest, ...robes(people, v) } : TYPE[type], soldier = type === 'swordsman' || type === 'archer', wide = d.wide || people === 'seidin' && type !== 'swordsman';
  const w = { ...d, ...traits(type, people, v), people, v, type, wide, soldier, chest: d.chest ?? 1, hips: d.hips ?? 1, hem: people === 'seidin' && !soldier && type !== 'crew' ? min(d.hem, 0.3) : d.hem };
  yield legs(k, w); yield trunk(k, w); yield arms(k, w); yield* head(k, w); yield cloak(k, w);
  yield ({ swordsman, archer, crew, elder, priest }[type])?.(k, w);
  if (k.fine) adorn(k, w);
  return k;
}
export const styleOf = (type) => TYPE[type]?.style ?? (TYPE[type] ? 'plain' : 'animal');
export const headOf = (type) => TYPE[type]?.head ?? 1;
export const sizeOf = (type) => TYPE[type]?.size ?? 1;
/** Types whose model comes with tools and loads; with FolkInstances everybody can carry. */
export const carries = (type) => !!(TYPE[type]?.tools || TYPE[type]?.load);

function legs(k, w) {
  const g = w.type === 'child' ? 1.14 : 1;
  for (const s of [1, -1]) {
    const o = { limb: s > 0 ? 5 : 6 }, x = s * 0.09;
    if (w.hem < 0.3) k.tube([[0.5, 0.055 * g, 0.055 * g, x], [0.3, 0.05 * g, 0.052 * g, x, -0.008], [0.07, 0.033, 0.036, x, -0.01]], 'leg', o, { n: 5 });
    else k.tube([[0.76, 0.06 * g, 0.062 * g, x], [0.5, 0.054 * g, 0.056 * g, x, 0.006], [0.33, 0.052 * g, 0.056 * g, x, -0.01], [0.07, 0.034, 0.038, x, -0.01]], ['leg', 'leg', 'shin'], o, { n: 6 });
    // Foot: wedge that rises to the ankle
    k.sheet(4, 2, (u, q, j) => { const a = u * PI * 2 + PI / 4, r = [[0.034, 0.036, 0.1, -0.012], [0.044, 0.085, 0.045, 0.032], [0.046, 0.092, 0, 0.036]][j]; return [[x + sin(a) * r[0] * 1.3, r[2], r[3] + cos(a) * r[1] * 1.3], [x + sin(a) * r[0] * 1.3, r[2], r[3] + cos(a) * r[1] * (j && cos(a) > 0 ? 1.65 : 1.3)]]; }, 'shoe', o);
    if (k.fine) shoe(k, x, o);
  }
}

function trunk(k, w) {
  const c = w.chest, h = w.hips, b = w.bust ?? 0, soft = w.type === 'child' ? 1.14 : 1, robe = w.type === 'priest', body = robe ? 'chest' : 'main';
  k.tube([[0.93, 0.142 * h, 0.105 * h], [1.03, 0.126 * c * soft, 0.095 * c * soft], [1.2, 0.15 * c, 0.105 * c + b, 0, b], [1.35, 0.158 * c, 0.105 * c, 0, 0], [1.432, 0.108 * c, 0.08], [1.48, 0.058, 0.056]], [body, body, body, body, 'neck'], TORSO,
    { n: 8, by: w.type === 'swordsman' || w.type === 'crew' ? 1 : 2, evil: [[0.93, 0.13 * h, 0.1 * h], [1.03, 0.115 * c, 0.09 * c], [1.2, 0.155 * c, 0.108 * c + b, 0, b], [1.36, 0.17 * c, 0.11 * c], [1.45, 0.12 * c, 0.088], [1.52, 0.07, 0.066]] });
  const top = [0.97, 0.143 * h, 0.108 * h], y = w.hem, flare = w.type === 'woman' ? 1.5 : y < 0.3 ? 1.28 : 1.32, n = w.hem < 0.3 ? 10 : 8, ey = min(y, w.soldier ? 0.5 : 0.17), ef = y < 0.3 ? 1.5 : 1.42;
  const at = (q, f, bottom) => [lerp(0.93, bottom, q), 0.15 * h * lerp(1.04, f, q), 0.118 * h * lerp(1.04, f * 1.12, q)], rows = [0.28, 0.62, 0.9, 1];
  k.tube([top, ...rows.map((q) => at(q, flare, y))], robe && w.people === 'fjell' ? ['chest', 'chest', 'main', 'trim'] : ['main', 'main', 'main', 'trim'], y < 0.4 ? SKIRT : { ...SKIRT, y: 1 }, { n, evil: [top, ...rows.map((q) => at(q, ef, ey))], jag: robe ? 0 : 0.05 });
  // Belt or sash
  const ash = w.people === 'ash', sash = w.people === 'seidin', by = sash ? 0.95 : ash ? 0.945 : 0.965, bh = sash ? 0.13 : ash ? 0.1 : 0.055, belt = ash && w.type !== 'crew' && !robe ? { kind: 10 } : {};
  k.tube([[by + bh, 0.137 * h, 0.104 * h], [by, 0.152 * h, 0.116 * h]], 'waist', { ...TORSO, ...belt }, { n: 8 });
  if (ash && w.type !== 'crew') { // the end of the sash hangs down in front
    const at = (yy, bottom, f, x) => { const q = max(0, (0.93 - yy) / (0.93 - bottom)), rx = 0.15 * h * lerp(1.04, f, q), rz = 0.118 * h * lerp(1.04, f * 1.12, q); return [x, yy, Math.sqrt(1 - min(0.9, (x / rx) ** 2)) * rz + 0.014]; }, end = y < 0.4 ? 0.5 : y + 0.09;
    k.sheet(1, 3, (u, q) => { const x = 0.045 + u * 0.06; return [at(lerp(1.0, end, q) - u * 0.02 * q, y, flare, x), at(lerp(1.0, end, q) - u * 0.02 * q, ey, ef, x)]; }, robe ? 'wool' : 'waist', { ...SKIRT, y: y < 0.4 ? 0 : 1, kind: robe ? 4 : 10 });
  }
  const lift = k.fine ? 1.1 : 1, front = (x, y, z) => [x, y, z + b + 0.012];
  if (sash) { // crossed collar and a knot at the back
    for (const s of [1, -1]) k.band([[s * 0.075, 1.46, 0.045], [s * 0.062, 1.42, 0.092], front(s * 0.04, 1.34, 0.12 * c), front(0, 1.22, 0.119 * c), front(-s * 0.06, 1.08, 0.113 * c)], 0.045, [1, 0.3 * s, 0], 'trim', TORSO);
    if (!robe) k.add(box, 'trim', TORSO, [0, 1.02, -0.13 * h], [0.1, 0, 0], [0.17, 0.12, 0.05]);
  } else if (w.people === 'lindra' && !robe && (w.v % 2 || w.type === 'elder')) // cloth thrown over the left shoulder
    k.sheet(4, 1, (u, q) => { const a = lerp(-0.5, 2.6, u), x = sin(a) * 0.172 * c, z = cos(a) * 0.137 * c + b * max(0, cos(a)), yy = lerp(1.09, 1.45, sin(u * PI * 0.72)); return [[x * (yy > 1.4 ? 0.75 : 1), yy + (q - 0.5) * 0.14, z]]; }, 'trim', TORSO);
  else if (ash && !robe) { // collar of ember-coloured scales of glass, two layers
    k.tube([[1.462, 0.085, 0.07], [1.365, 0.158 * c * lift, 0.114 * c * lift + b * 0.7]], 'trim', TORSO, { n: 8, evil: [[1.5, 0.1, 0.085], [1.36, 0.19 * c, 0.128 * c]] });
    if (k.fine) k.tube([[1.492, 0.056, 0.056], [1.425, 0.122 * c, 0.1]], 'trim', TORSO, { n: 8, evil: [[1.56, 0.085, 0.08], [1.45, 0.15 * c, 0.115]] });
  }
  else if (w.people === 'fjell' && !robe) { // woven stripe down the front
    k.band([[0, 1.45, 0.07], front(0, 1.33, 0.112 * c), front(0, 1.05, 0.108 * c)], 0.05, [1, 0, 0], 'trim', TORSO);
  }
}

function arms(k, w) {
  const f = w.type === 'woman' ? 0.9 : w.type === 'child' ? 1.06 : w.type === 'crew' ? 1.12 : 1, open = w.sleeves ? 1.2 : w.sleeve, robe = w.type === 'priest', cloth = robe ? 'forearm' : 'main', low = w.sleeves ? cloth : 'forearm';
  for (const s of [1, -1]) {
    const o = { limb: s > 0 ? 3 : 4 }, x = s * 0.18, long = w.sleeve < 1.05;
    // Sleeve: grows sideways out of the chest and bends down; [x, y, turn (0 = level ring), radius, depth]
    const good = [[0.07, 1.403, 1.57, 0.05, 0.056], [0.128, 1.374, 1.15, 0.069 * f, 0.066 * f], [0.172, 1.343, 0.62, 0.062 * f, 0.063 * f], [0.187, 1.28, 0.1, 0.054 * f, 0.057 * f], [0.187, open, 0, w.sleeves ? 0.047 * f : 0.055 * f, w.sleeves ? 0.049 * f : 0.057 * f]];
    // Evil shoulders rise to a point
    const evil = [[0.08, 1.415, 1.57, 0.062, 0.064], [0.15, 1.42, 1.25, 0.098, 0.078], [0.192, 1.375, 0.75, 0.084, 0.075], [0.19, 1.28, 0.1, 0.058 * f, 0.06 * f], good[4]];
    k.sheet(5, 4, (u, q, j) => [good, robe ? good : evil].map((l) => { const [cx, cy, t, r, rz] = l[j], a = u * PI * 2; return [s * (cx + cos(t) * cos(a) * r), cy + sin(t) * cos(a) * r, sin(a) * rz]; }), cloth, o);
    const wrist = [0.862, 0.0215, 0.0245, x + s * 0.0075, 0.002], lower = [[open + (w.sleeves ? 0.004 : 0.03), 0.046 * f, 0.048 * f, x + s * 0.007], [1.12, 0.041 * f, 0.043 * f, x + s * 0.008], [0.88, 0.028 * f, 0.03 * f, x + s * 0.008]];
    if (k.fine) { k.tube([...lower, wrist], [low, low, 'skin'], o, { n: 5 }); fineHand(k, s, w.type === 'swordsman' || w.type === 'archer' && s > 0 || w.type === 'elder' && s < 0, f); }
    else k.tube([...lower, [0.83, 0.024, 0.038, x + s * 0.004, 0.004], [0.765, 0.014, 0.026, x, 0.008]], [low, low, 'skin', 'skin'], o, { n: 5 });
    if (w.wide) k.tube([[1.2, 0.042 * f, 0.044 * f, x + s * 0.006], [1.15, 0.053 * f, 0.055 * f, x + s * 0.004], [0.95, 0.062, 0.095, x, -0.03], [0.93, 0.064, 0.1, x, -0.032]], [cloth, cloth, 'trim'], o, { n: 6, evil: [[1.2, 0.042 * f, 0.044 * f, x + s * 0.006], [1.15, 0.054 * f, 0.058 * f, x + s * 0.004], [0.94, 0.07, 0.13, x, -0.06], [0.915, 0.072, 0.135, x, -0.064]] });
    else if (!w.soldier) k.tube([[w.sleeve > 1.1 ? w.sleeve + 0.012 : 0.93, long ? 0.036 : 0.06 * f, undefined, x + s * 0.006], [(w.sleeve > 1.1 ? w.sleeve : 0.93) - 0.026, long ? 0.036 : 0.062 * f, undefined, x + s * 0.006]], 'trim', { ...o, y: long ? 1 : 0 }, { n: 6 });
  }
}

function* head(k, w) {
  const m = w.head ?? 1, child = w.type === 'child', hy = (y) => 1.49 + ((child ? (y < 1.68 ? 1.6544 - (1.68 - y) * 0.86 : y - 0.0256) : y) - 1.49) * m, // children: short face, high forehead
     P = (x, y, z) => [x * m, hy(y), z * m], fem = w.type === 'woman' ? 0.95 : 1;
  k.tube([[1.44, 0.05, 0.05], [hy(1.54), 0.042, 0.044, 0, 0.006]], 'skin', HEAD, { n: 5 });
  if (k.fine) fineHead(k, { P: (x, y, z) => P(x * fem, y, z), ears: !w.long, round: w.type === 'child' });
  else {
  const R = (y, rx, rz, cz) => [hy(y), rx * m, rz * m, 0, cz * m];
  k.tube([R(1.735, 0.02, 0.02, -0.005), R(1.705, 0.062, 0.072, -0.004), R(1.635, 0.081 * fem, 0.096, 0), R(1.565, 0.07 * fem, 0.084, 0.008), R(1.505, 0.032, 0.036, 0.034)], 'skin', HEAD, { n: 8, cap: true, turn: 0.5 });
  for (const s of [1, -1]) k.sheet(1, 1, (u, q) => { const x = s * 0.036 + (u - 0.5) * 0.024, y = 1.632 - (q - 0.5) * 0.02, tilt = 0.016 * (s * (u - 0.5) * 2); return [P(x, y, 0.0985 - Math.abs(x) * 0.28), P(s * 0.036 + (u - 0.5) * 0.036, y + tilt, 0.1 - Math.abs(x) * 0.28)]; }, 'face', HEAD);
  k.shape([P(0, 1.63, 0.088), P(0.013, 1.592, 0.09), P(-0.013, 1.592, 0.09), P(0, 1.594, 0.116)].map((v) => ({ v, paint: 'skin' })), [0, 3, 1, 0, 2, 3, 1, 3, 2], HEAD);
  }

  // Hair, headscarf or fur hood; the same sheet becomes a deep pointed hood on the evil side
  const { long, scarf, bald, beard } = w, rim = long ? 1.4 : 1.55, fat = 1.12;
  const good = [[1.752, 0, 0.012, 0, -0.012], [1.728, 0.05, 0.062, 0, -0.008], [1.685, 0.08, 0.098, 0.0, -0.006], [1.61, 0.084, 0.1, 1.05, -0.01], [rim, 0.076, 0.085, long ? 1.2 : 1.55, -0.022]];
  const evil = [[1.85, 0, 0.0, 0, -0.13], [1.79, 0.075, 0.1, 0, -0.035], [1.712, 0.112, 0.145, 0, 0.004], [1.6, 0.118, 0.155, 0.55, 0], [1.41, 0.15, 0.14, 0.62, -0.01]];
  if (w.type === 'swordsman' || w.people === 'lindra' && w.v === 1 && !scarf && ['man', 'woman', 'crew', 'elder'].includes(w.type)) evil.splice(0, 3, [1.765, 0, 0, 0, -0.02], [1.735, 0.06, 0.07, 0, -0.012], [1.68, 0.104, 0.118, 0, -0.004]); // fits under helmet, crown and straw hat
  if (k.fine) good.splice(0, 3, [1.757, 0, 0.004, 0, -0.012], [1.738, 0.052, 0.064, 0, -0.008], [1.698, 0.08, 0.098, 0, -0.006]);
  const spot = ([y, rx, rz, open, cz], u, g) => { const a = lerp(open, PI * 2 - open, u); return g ? P(sin(a) * rx * fat, y, cos(a) * rz * fat + cz) : P(sin(a) * rx, y, cos(a) * rz + cz); };
  const shaven = bald && w.type === 'priest'; // the sheet stays: it covers the back of the drawn face
  k.sheet(8, 4, (u, q, j) => { let g = good[j]; if (bald && j < 3) g = [[1.675, 0.02, 0.02, 0, 0], [1.66, 0.05, 0.05, 0, 0], [1.65, 0.076, 0.094, 1.25, -0.004]][j]; return [spot(g, u, true), w.type === 'priest' ? spot(g, u, true) : spot(evil[j], u, false)]; }, (j, i) => (shaven ? 'skin' : j > 1 && i % 8 === 0 ? 'edge' : 'hair'), { ...HEAD, split: 3, plain: scarf || shaven, sv: w.type === 'swordsman' || w.type === 'priest' || w.type === 'woman' || w.type === 'elder' || w.type === 'archer' ? 2 : 3 });
  yield;
  if (k.fine && !scarf && !bald && w.type !== 'swordsman' && w.type !== 'priest') locks(k, w, P);
  yield;
  if (w.type === 'child' && !scarf) childHair(k, w, P);
  if (w.people === 'ash' && !scarf && !bald && !['child', 'swordsman', 'priest'].includes(w.type)) k.add(knob, 'hair', HEAD, P(0, 1.768, -0.05), [0, 0, 0], [0.05, 0.043, 0.05], () => P(0, 1.68, -0.06));
  if (w.type === 'woman' && !scarf && !w.v) k.add(knob, 'hair', HEAD, P(0, 1.7, -0.115), [0, 0, 0], 0.05, () => P(0, 1.68, -0.06));
  if (long && !scarf && (w.people === 'fjell' || w.type === 'woman' && w.v === 2)) for (const s of [1, -1]) k.tube([[hy(1.58), 0.02, 0.02, s * 0.082 * m, 0.02], [1.42, 0.022, 0.022, s * 0.095, 0.075], [1.27, 0.016, 0.016, s * 0.085, 0.125], [1.24, 0.02, 0.02, s * 0.085, 0.128]], ['hair', 'hair', 'trim'], HEAD, { n: 4 });
  if (beard) { const l = w.type === 'elder' ? 1.36 : w.people === 'fjell' ? 1.41 : 1.475;
    k.sheet(4, 2, (u, q, j) => { const a = lerp(-1.25, 1.25, u) * (k.fine ? 1.13 : 1), r = [[1.592, 0.079, 0.091, 0.006], [1.52, 0.062, 0.078, 0.028], [l + 0.05 * Math.abs(u - 0.5), 0.022, 0.03, 0.062]][j]; return [P(sin(a) * r[1], r[0] - (j === 0 ? (k.fine ? 0.052 * min(1, 1.9 - 1.52 * Math.abs(a)) : 0.03 * (1 - Math.abs(a) / 1.25)) : 0), cos(a) * r[2] + r[3])]; }, 'beard', { ...HEAD, sv: 2 });
    if (k.fine) moustache(k, P); }
  headwear(k, w, P, hy, m);
}

// Bands and wreaths vanish inside the head when the hood comes up
const HIDDEN = [[1.66, 0.05], [1.64, 0.05]];
const blade = (k, base, tip, w, across, o, paint = 'gold', evilTip = tip) => {
  if (k.fine && paint === 'glass') return k.rope([0, 0.3, 0.75, 1].map((t) => base.map((q, i) => lerp(q, tip[i], t))), [0.4, 1, 0.75, 0.05].map((r) => r * w), paint, o, { n: 4, evil: [0, 0.3, 0.75, 1].map((t) => base.map((q, i) => lerp(q, evilTip[i], t))), kind: 7, end: 'tip' });
  if (k.fine && across[2] === 1) return k.rope([0, 0.35, 0.7, 1].map((t) => base.map((q, i) => lerp(q, tip[i], t) + (i ? 0 : sin(t * PI) * 0.03 * Math.sign(q)))), [0.016, 0.014, 0.01, 0.001], paint, o, { n: 6, evil: [0, 0.35, 0.7, 1].map((t) => base.map((q, i) => lerp(q, evilTip[i], t))), kind: 7 }); // horns
  if (k.fine) return plume(k, base, across.map((q) => q * w), tip, evilTip, paint, o);
  const mid = (t, s, f) => base.map((q, i) => lerp(q, t[i], f) + across[i] * w * s);
  k.shape([{ v: base, paint }, { v: mid(tip, 1, 0.55), e: mid(evilTip, 0.6, 0.55), paint }, { v: mid(tip, -1, 0.55), e: mid(evilTip, -0.6, 0.55), paint }, { v: tip, e: evilTip, paint: 'tip' }], [0, 1, 2, 1, 3, 2], o);
};

/** Bunches, tousled tufts or a knot on top; all vanish under the hood. */
function childHair(k, w, P) {
  const inside = () => P(0, 1.67, 0), hidden = [0, 1, 2, 3].map(() => [1.62, 0.02, 0.02]);
  const bunch = (rings) => k.tube(rings.map(([y, r, x, z]) => [P(0, y, 0)[1], r * 1.6, r * 1.6, P(x, 0, 0)[0], P(0, 0, z)[2]]), 'hair', HEAD, { n: 5, by: 1, cap: true, evil: hidden });
  if (w.v === 1) for (const s of [1, -1]) { bunch([[1.71, 0.01, s * 0.088, -0.02], [1.685, 0.024, s * 0.118, -0.026], [1.63, 0.026, s * 0.136, -0.024], [1.575, 0.006, s * 0.142, -0.012]]); k.add(knob, 'fruit', HEAD, P(s * 0.094, 1.707, -0.02), [0, 0, 0], 0.03, inside); }
  if (w.v === 3) { bunch([[1.835, 0.008, 0.02, -0.05], [1.815, 0.028, 0.012, -0.042], [1.78, 0.022, 0.004, -0.032], [1.745, 0.012, 0, -0.03]]); k.add(knob, 'fruit', HEAD, P(0, 1.757, -0.028), [0, 0, 0], [0.045, 0.022, 0.03], inside); }
  if (w.v === 2) for (const [a, x, y, z] of [[3.6, 0.05, 1.79, -0.06], [2.6, 0.075, 1.775, -0.045], [4.6, 0.02, 1.79, -0.035]]) tuft(k, P(sin(a) * 0.035, 1.738, cos(a) * 0.04), P(x, y, z), 0.045, inside());
}

function headwear(k, w, P, hy, m) {
  const { type, people, v, scarf } = w, working = ['man', 'woman', 'crew', 'elder'].includes(type);
  const out = k.fine && type !== 'swordsman' && type !== 'priest' ? 1.09 : 1;
  const hat = (rings, evil, paint, n = 8, o = {}) => k.tube(rings.map(([y, r, z = 0]) => [hy(y), r * m * out, r * 1.08 * m * out, 0, z * m]), paint, HEAD, { n, evil: evil.map(([y, r, z = 0]) => [hy(y), r * m, r * 1.08 * m, 0, z * m]), ...o });
  if (people === 'kambara' && (w.soldier || working && (scarf || v === 1))) {
    // A bronze cap and an indigo wrap, or a folded head cloth
    const cap = w.soldier, base = cap ? 'metal' : 'main';
    hat([[1.84, 0.012], [1.78, 0.079], [1.735, 0.117], [1.69, 0.126], [1.666, 0.113]], [[1.89, 0.012], [1.79, 0.085], [1.735, 0.117], [1.69, 0.126], [1.666, 0.113]], [base, base, 'trim', cap ? 'hood' : 'main']);
    return;
  }
  if (type === 'priest') { // bareheaded: a knot of hair, Lindra's priestess with a band and a long braid
    if (v % 2 === 0 && people !== 'ash') return;
    if (people === 'lindra') {
      k.tube([[1.722, k.fine ? 0.084 : 0.07, -0.006], [1.695, 0.101, -0.006]].map(([y, r, z]) => [hy(y), r * m, r * 1.08 * m, 0, z * m]), 'trim', HEAD, { n: 8 });
      k.tube([[1.6, 0.075, 0.03, 0, -0.085], [1.36, 0.066, 0.03, 0, -0.13], [1.06, 0.018, 0.014, 0, -0.15]], 'hair', HEAD, { n: 4 });
    } else { const r = v % 2 ? (people === 'seidin' ? 0.062 : 0.076) : 0.052; k.add(knob, 'hair', HEAD, P(0, 1.755, -0.052), [0, 0, 0], [r, r * 0.8, r]); }
  } else if (type === 'swordsman') {
    const e = [[1.8, 0.02, -0.02], [1.76, 0.09, -0.01], [1.67, 0.122, -0.008], [1.62, 0.13, -0.01]];
    if (people === 'seidin') hat([[1.8, 0.015], [1.755, 0.08], [1.68, 0.105], [1.62, 0.185, -0.02]], [[1.83, 0.015], [1.765, 0.085], [1.68, 0.122], [1.6, 0.2, -0.03]], ['metal', 'metal', 'trim']);
    else hat([[1.785, 0.015], [1.755, 0.07], [1.68, 0.103], [1.645, 0.112]], e, ['metal', 'metal', people === 'fjell' ? 'cloak' : 'gold']);
    if (people === 'lindra') k.sheet(6, 1, (u, q) => { const a = lerp(-0.55, 2.5, u), r = 0.112 + q * 0.085 * sin(u * 2.4 + 0.5); return [P((q - 0.5) * 0.012, 1.66 + cos(a) * r * 1.08, -sin(a) * r + 0.0), P((q - 0.5) * 0.012, 1.67 + cos(a) * (r + q * (u > 0.2 && u < 0.6 ? 0.1 : 0.02)), -sin(a) * (r + 0.02))]; }, (j) => (j ? 'fruit' : 'hood'), HEAD);
    else if (people === 'ash') for (let i = 0; i < 5; i++) { const z = 0.075 - i * 0.045, h = [0.05, 0.085, 0.1, 0.085, 0.05][i]; blade(k, P(0, 1.765 - 9 * z * z, z), P(0, 1.77 + h, z - 0.03), 0.024, [0, 0, 1], HEAD, 'glass', P(0, 1.81 + h * 2.1, z - 0.07)); } // comb of obsidian
    else for (const s of [1, -1]) blade(k, P(s * 0.085, 1.7, 0.05), P(s * (people === 'fjell' ? 0.16 : 0.13), 1.86, 0.07), 0.018, [0, 0, 1], HEAD, 'gold', P(s * 0.17, 1.98, 0.02));
    const nz = k.fine ? 0.016 : 0;
    k.band([P(0, 1.68, 0.115 + nz * 0.4), P(0, 1.585, 0.121 + nz)], 0.022, [1, 0, 0], 'metal', HEAD, [P(0, 1.7, 0.14), P(0, 1.55, 0.135 + nz * 0.5)]);
  } else if (people === 'seidin' && (working && v !== 1 || type === 'archer')) {
    hat([[1.86, 0.005], [1.7, 0.24]], [[1.95, 0.005, -0.03], [1.69, 0.23, -0.01]], 'straw', 10);
    k.tube([[hy(1.703), 0.236 * m, 0.255 * m], [hy(1.685), 0.246 * m, 0.265 * m]], 'trim', HEAD, { n: 10, evil: [[hy(1.7), 0.224, 0.244, 0, -0.01], [hy(1.68), 0.236, 0.256, 0, -0.01]] });
  } else if (people === 'ash' && type !== 'child') {
    // Pins of obsidian with heads of ember glass, crossed in the knot of hair; for the evil ones they grow into a crown of shards
    const pins = type === 'archer' ? [[1, 0.012], [1, 0.045], [-1, 0.03]] : v === 1 ? [[-1, 0.035]] : [[1, 0.012], [1, 0.045]], top = scarf ? 1.745 : 1.768, bald = w.bald, out = bald ? 0.5 : 1; // a bald head keeps them out of sight until it turns evil
    for (const [t, up] of pins) {
      blade(k, P(-t * 0.085 * out, bald ? 1.65 : top - up, -0.05 * out), P(t * 0.09 * out, bald ? 1.66 : top + up, -0.05 * out), 0.0085, [0, 1, 0], HEAD, 'glass', P(t * (0.05 + up * 2), 2.02 - up * 2, -0.1));
      if (k.fine && !bald && working !== (type === 'elder' || type === 'crew')) k.add(k.bead, 'tip', HEAD, P(t * 0.09, top + up, -0.05), [0, 0, 0], 0.0095, () => P(0, 1.68, 0));
    }
  } else if (people === 'fjell' && (v === 0 || type === 'archer') && type !== 'woman') hat([[1.775, 0.03, -0.01], [1.735, 0.085, -0.008], [1.68, 0.113, -0.004], [1.645, 0.112, -0.004]], [...HIDDEN, ...HIDDEN], ['hood', 'cloak', 'cloak']);
  else if (type === 'child' && v === 0) { // wreath of flowers
    hat([[1.725, k.fine ? 0.083 : 0.066, -0.006], [1.69, 0.1, -0.006]], HIDDEN, 'fruit', 8);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.62; k.add(knob, i % 2 ? 'tip' : 'fruit', HEAD, P(sin(a) * 0.1, 1.71, cos(a) * 0.108), [a, a, 0], 0.024 * m, () => P(0, 1.65, 0)); }
  } else if (people === 'lindra' && working && !scarf && v === 1) { // wide straw hat
    hat([[1.79, 0.03], [1.76, 0.085], [1.695, 0.1], [1.685, 0.235]], [[1.85, 0.01, -0.06], [1.785, 0.09, -0.02], [1.72, 0.125], [1.675, 0.2]], ['straw', 'trim', 'straw'], 9);
  } else if (people === 'lindra' && type !== 'archer' && type !== 'child') hat([[1.722, k.fine ? 0.084 : 0.066, -0.006], [1.69, 0.1, -0.006]], HIDDEN, 'trim', 8);
}

function cloak(k, w) {
  const robe = w.type === 'priest';
  if (robe && !w.cloak) return;
  const c = w.chest, fur = w.people === 'fjell', end = w.cloak || (fur ? 1.12 : 0), rows = 4, low = w.soldier ? 0.3 : w.type === 'child' ? 0.4 : 0.22;
  k.sheet(5, rows, (u, q, j) => {
    const a = lerp(1.15 - 0.15 * q, PI * 2 - 1.15 + 0.15 * q, u), r = j ? 1 : 0.62, y = end ? lerp(1.46, end, q) : 1.3 - 0.05 * q, f = end ? 1 + (1.46 - y) * 0.42 : 0.62;
    const ey = lerp(1.49, low, q) + (j === rows ? (Math.round(u * 5) % 2 ? 0.07 : -0.04) : 0), ef = 1.02 + (1.49 - ey) * 0.42, open = lerp(a, PI, q * 0.12);
    if (robe) return [[sin(a) * 0.195 * f * r, y, cos(a) * (0.118 + 0.03 * q) * f * r + (j ? 0 : -0.012)]]; // stays under the cape
    return [[sin(a) * 0.2 * c * f * r, y - (fur && j === rows ? (Math.round(u * 5) % 2) * 0.05 : 0), cos(a) * 0.145 * c * f * r + (j ? 0 : -0.012)], [sin(open) * 0.21 * c * ef * r, ey, cos(open) * 0.155 * c * ef * r]];
  }, (j) => (j === rows ? 'lining' : 'cloak'), { ...CLOAK, evilNormal: !end });
  if (end && !robe) k.add(knob, 'gold', TORSO, [0.075, 1.43, 0.085 * c], [0, 0, 0], [0.026, 0.026, 0.014]);
}

const H = 0.8; // height of the fist
const grip = (s = -1, gear = GEAR.own) => ({ limb: s > 0 ? 3 : 4, y: 1, gear });

function swordsman(k, w) {
  const c = w.chest;
  // Breastplate and strips of leather
  k.tube([[1.43, 0.1 * c, 0.1 * c], [1.33, 0.176 * c, 0.122 * c, 0, 0.004], [1.15, 0.152 * c, 0.114 * c, 0, 0.004], [1.03, 0.145 * c, 0.112 * c]], w.people === 'fjell' || w.people === 'ash' ? ['metal', 'leather', 'leather'] : 'metal', TORSO, { n: 8, evil: [[1.46, 0.1 * c, 0.1 * c], [1.36, 0.195 * c, 0.125 * c], [1.15, 0.148 * c, 0.114 * c], [1.03, 0.135 * c, 0.11 * c]] });
  k.add(knob, 'ice', TORSO, [0, 1.27, 0.122 * c], [0, 0, 0], [0.03, 0.04, 0.012]);
  // Sword: grip, guard, blade with a ridge
  const o = grip(), x = -0.186, curved = w.people === 'seidin' ? 0.09 : 0, len = 0.78;
  k.add(stick, 'leather', o, [x, H, 0.01], [PI / 2, 0, 0], [0.014, 0.15, 0.014]);
  k.add(box, 'gold', o, [x, H, 0.085], [0, 0, 0], [0.03, 0.15, 0.025]);
  const at = (q, a, b) => [x + a, H + curved * q * q + b, 0.09 + q * len];
  k.sheet(4, 3, (u, q, j) => { const f = [0, 0.75, 1, 1][j], s = [[0, 1], [1, 0], [0, -1], [-1, 0], [0, 1]][Math.round(u * 4)], r = j === 2 ? 0.032 : j === 3 ? 0 : 0.026, e = j === 3 ? 0 : r * 1.15; return [at([0, 0.72, 0.86, 1][j], s[0] * r * 0.3, s[1] * r), at([0, 0.8, 0.95, 1.16][j], s[0] * e * 0.3, s[1] * e)]; }, 'metal', o);
  // Shield: round when good, a long pointed one when evil
  const sh = grip(1), sx = 0.255, sy = 0.93;
  k.sheet(k.fine ? 10 : 8, 2, (u, q, j) => { const a = u * PI * 2, r = [0.09, 0.225, 0.245][j], dx = [0.045, 0.012, 0][j], zz = sin(a) * r, up = cos(a) * r, ez = zz * (sin(a) > 0 ? 1.15 : 1.75); return [[sx + dx, sy + up, zz], [sx + dx * 1.3, sy + up * 0.95, ez]]; }, (j) => ['trim', 'main', 'gold'][j], { ...sh, sv: 1 });
  k.add(knob, 'gold', sh, [sx + 0.045, sy, 0], [0, 0, 0], [0.04, 0.085, 0.085], (q) => [q[0] + 0.02, q[1], q[2]]);
}

function archer(k, w) {
  // Bow in the left hand: lies along z while the arm hangs, upright when the arm is stretched out
  const o = grip(1), x = 0.186, n = 8, seg = (t, r) => { const z = lerp(-0.62, 0.62, t), c = (1 - (z / 0.62) ** 2); return [H - 0.03 + (1 - c) * 0.2 - (Math.abs(z) > 0.55 ? 0.03 : 0), z]; };
  k.sheet(n, 2, (u, q, j) => { const [y, z] = seg(u), r = 0.016 * (1.15 - Math.abs(u - 0.5) * 1.3), a = (j / 2) * PI * 2, tip = Math.abs(u - 0.5) * 2; return [[x + sin(a + 0.8) * r * 1.6, y + cos(a + 0.8) * r * 1.6, z], [x + sin(a + 0.8) * r * 1.8, y - (tip === 1 ? 0.1 : 0) + cos(a + 0.8) * r * 1.8, z * 1.08]]; }, (j, i) => (i === 4 ? 'leather' : i % n ? 'wood' : 'gold'), o);
  k.band([[x, seg(0)[0], -0.62], [x, seg(1)[0], 0.62]], 0.006, [1, 0, 0], 'linen', o, [[x, seg(0)[0] - 0.08, -0.66], [x, seg(1)[0] - 0.08, 0.66]]);
  // Arrow between the hands while shooting
  const a = grip(-1, GEAR.arrow);
  k.add(stick, 'wood', a, [-0.15, 0.52, 0.2], [-0.59, 0, 0.12], [0.007, 0.76, 0.007]);
  k.add(box, 'metal', a, [-0.105, 0.2, 0.42], [-0.59, 0, 0.12], [0.012, 0.07, 0.03]);
  // Quiver on the back
  const q = { limb: 1 }, c = w.chest;
  k.add(new T.CylinderGeometry(0.055, 0.042, 0.46, 6), 'leather', q, [-0.05, 1.22, -0.2 * c], [0.12, 0, -0.42]);
  for (const [dx, dz] of [[-0.02, 0], [0.02, 0.02], [0.01, -0.025]]) blade(k, [0.04 + dx, 1.41, -0.18 * c + dz], [0.095 + dx, 1.55 + dx, -0.17 * c + dz], 0.018, [0.7, 0, 0.7], q, 'fruit');
  k.band([[-0.13, 1.4, 0.07], [-0.03, 1.27, 0.118 * c], [0.1, 1.07, 0.108 * c]], 0.035, [0.7, 0.7, 0], 'leather', q);
}

function crew(k, w) {
  const c = w.chest, h = w.hips;
  // Leather apron, rope over the shoulder, wrist guards
  k.sheet(3, 1, (u, q) => { const a = lerp(-0.75, 0.75, u); return [[sin(a) * lerp(0.13, 0.155, q) * c, lerp(1.33, 0.98, q), cos(a) * 0.128 * c + 0.01]]; }, 'leather', TORSO);
  k.sheet(3, 2, (u, q) => { const a = lerp(-0.85, 0.85, u), f = lerp(1.13, 1.5, q); return [[sin(a) * 0.15 * h * f, lerp(0.97, 0.5, q), cos(a) * 0.125 * h * f + (k.fine ? 0.024 : 0.012)]]; }, 'leather', SKIRT);
  k.sheet(8, 3, (u, q) => { const a = u * PI * 2, b = q * PI * 2, r = 1 + 0.13 * cos(b), y = cos(a) * r; return [[(-y * 0.13 + 0.03 * sin(b)) * c, 1.23 + y * 0.2, sin(a) * r * 0.135 * c]]; }, 'linen', { ...TORSO, su: 1 });
  for (const s of [1, -1]) k.tube([[1.0, 0.043, 0.045, s * 0.188], [0.89, 0.036, 0.038, s * 0.188]], 'leather', { limb: s > 0 ? 3 : 4, y: 1 }, { n: 5 });
}

function elder(k) {
  // Crooked stick; tilted so that it stands upright in the pose of the style "stick"
  const o = grip(), x = -0.19, t = 0.78, dir = [0, -cos(t), -sin(t)], P = (s, j = 0) => [x + j, H + dir[1] * s, dir[2] * s + 0.01];
  const line = [[-0.2, 0.05], [-0.13, 0.02], [-0.02, 0], [0.4, 0.015], [0.93, 0]].map(([s, j]) => P(s, j));
  k.sheet(3, 4, (u, q, j) => { const a = u * PI * 2, r = [0.026, 0.022, 0.017, 0.016, 0.012][j]; return [[line[j][0] + sin(a) * r, line[j][1] + cos(a) * r * sin(t), line[j][2] - cos(a) * r * cos(t)]]; }, 'wood', o);
  k.add(knob, 'ice', o, P(-0.23, 0.05), [0, 0, 0], 0.03, (q) => [q[0], lerp(H + 0.18, q[1], 1.5), lerp(0.16, q[2], 1.5)]);
}

function priest(k, w) {
  const { people, v, cape } = w, ash = people === 'ash', h = w.hips;
  // Stole: two golden bands in Lindra, one broad one in the middle for Fjell and Seidin; the Ash wear the bright poncho instead
  if (people === 'lindra') for (const s of [1, -1]) {
    if (v % 2) k.band([[s * 0.06, 1.44, 0.07], [s * 0.062, 1.33, 0.117], [s * 0.05, 0.98, 0.122 * h]], 0.035, [1, 0, 0], 'trim', TORSO);
    k.sheet(1, 3, (u, q) => { const f = lerp(1.13, 1.4, q); return [[s * 0.07 * f + (u - 0.5) * 0.05, lerp(0.97, 0.2, q), 0.12 * h * f + 0.012 + 0.012 * q]]; }, 'trim', SKIRT);
  } else if (!ash) {
    const fjell = people === 'fjell';
    if (fjell) k.band([[0, 1.4, 0.13], [0, 1.2, 0.137], [0, 0.98, 0.14]], 0.075, [1, 0, 0], 'wool', TORSO);
    k.sheet(1, 3, (u, q) => { const f = lerp(1.13, 1.36, q); return [[(u - 0.5) * lerp(0.08, fjell ? 0.15 : 0.1, q), lerp(0.98, fjell ? 0.62 : 0.32, q), 0.126 * h * f + 0.02]]; }, 'wool', SKIRT);
  }
  if (!cape) return;
  // Shoulder cape: fur in Fjell, a poncho with bright bands for the Ash; it closes in front
  const rings = ash ? [[1.47, 0.085, 0.075], [1.4, 0.175, 0.125], [1.3, 0.232, 0.15], [1.2, 0.252, 0.16], [cape, 0.262, 0.166]] : [[1.49, 0.08, 0.078], [1.405, 0.19, 0.135], [cape, 0.25, 0.165]];
  k.tube(rings, ash ? ['chest', 'trim', 'under', 'chest'] : 'hood', TORSO, { n: 8 });
  k.add(knob, 'gold', TORSO, [people === 'lindra' ? 0.05 : 0, 1.39, 0.142], [0, 0, 0], ash ? [0.018, 0.03, 0.014] : [0.036, 0.036, 0.014]);
}

/** Tools and loads of everybody, drawn on their own and only for those who use them. */
export function gear() { const k = new Sculpt(); tools(k); loads(k); return k; }

function tools(k) {
  const x = -0.186, haft = (gear, len, back) => k.add(stick, 'wood', grip(-1, gear), [x, H, len / 2 - back], [PI / 2, 0, 0], [0.013, len, 0.013]);
  haft(GEAR.hammer, 0.36, 0.05);
  k.add(box, 'metal', grip(-1, GEAR.hammer), [x, H, 0.31], [0, 0, 0], [0.06, 0.16, 0.065]);
  haft(GEAR.sickle, 0.16, 0.06);
  k.sheet(5, 1, (u, q) => { const a = u * 3.6 - 0.5, r = 0.15 - q * 0.035 * sin(min(1, 1.25 - u) * 1.6); return [[x + 0.15 - cos(a) * r, H, 0.17 + sin(a) * r]]; }, 'metal', grip(-1, GEAR.sickle));
  const start = k.shapes.length;
  haft(GEAR.axe, 0.72, 0.1);
  k.sheet(1, 1, (u, q) => [[x, H - 0.02 - q * 0.15, 0.56 + (u - 0.5) * (0.07 + q * 0.13)]], 'metal', grip(-1, GEAR.axe));
  k.add(box, 'metal', grip(-1, GEAR.axe), [x, H, 0.56], [0, 0, 0], [0.035, 0.06, 0.07]);
  k.tilt(start, [x, H, 0], 0.55); // held like an extension of the arm
  haft(GEAR.pick, 0.74, 0.1);
  k.sheet(3, 2, (u, q, j) => { const t = u * PI * 2, s = j - 1; return [[x + sin(t) * (s ? 0.004 : 0.022), H + s * 0.24, 0.62 - Math.abs(s) * 0.08 + cos(t) * (s ? 0.004 : 0.028)]]; }, 'metal', grip(-1, GEAR.pick));
}

function loads(k) {
  const on = (limb, gear) => ({ limb, gear });
  // Sheaf of corn in the arms
  k.sheet(6, 3, (u, q, j) => { const a = u * PI * 2, r = [0.13, 0.085, 0.08, 0.17][j]; return [[lerp(-0.42, 0.42, q), 1.08 + cos(a) * r, 0.27 + sin(a) * r]]; }, (j) => (j === 3 ? 'tip' : 'straw'), on(1, GEAR.bundle));
  // Basket on the head
  k.tube([[1.79, 0.13, 0.13], [1.91, 0.185, 0.185], [1.895, 0.16, 0.16], [1.93, 0.02, 0.02]], ['straw', 'straw', 'fruit'], on(2, GEAR.basket), { n: 7 });
  for (const [a, b, c] of [[0.07, 0.03, 0.05], [-0.06, 0.05, 0], [0.01, -0.08, 0.04]]) k.add(knob, 'fruit', on(2, GEAR.basket), [a, 1.94, b], [c * 9, 0, 0], 0.062);
  // Log on the right shoulder
  k.add(new T.CylinderGeometry(0.085, 0.095, 1.5, 6), 'bark', on(1, GEAR.log), [-0.2, 1.545, 0.02], [PI / 2, 0, 0.03]);
  // Sack of ore on the back
  k.tube([[1.62, 0.07, 0.05, 0, -0.17], [1.55, 0.03, 0.03, 0, -0.18], [1.42, 0.13, 0.1, 0, -0.24], [1.18, 0.185, 0.15, 0, -0.28], [1.03, 0.12, 0.09, 0, -0.26]], 'linen', on(1, GEAR.sack), { n: 6, cap: true });
  k.add(knob, 'ore', on(1, GEAR.sack), [0.02, 1.625, -0.17], [0.4, 0, 0], 0.05);
}

/**
 * The same figure for the distance, about 200 triangles. Size of body and head is left to the shader as well, so that all types and
 * peoples share body and limbs in one geometry.
 */
export function distant(type, people, v) {
  const robe = type === 'priest', d = robe ? { ...TYPE.priest, ...robes(people, v) } : TYPE[type], t = traits(type, people, v), k = new Sculpt(), soldier = type === 'swordsman' || type === 'archer', crewman = type === 'crew';
  const long = d.hem < 0.4 || people === 'seidin' && !soldier && !crewman, P = (x, y, z) => [x, y, z];
  k.tube([[0.94, 0.15, 0.115], [1.04, 0.132, 0.1], [1.36, 0.178, 0.112], [1.48, 0.055, 0.055]], ['waist', 'chest', 'neck'], TORSO, { evil: [[0.94, 0.14, 0.11], [1.04, 0.12, 0.095], [1.37, 0.192, 0.115], [1.52, 0.07, 0.066]] });
  const hem = long ? 0.18 : 0.57, low = soldier ? 0.5 : 0.17, r = long ? [0.19, 0.22, 0.225] : [0.175, 0.196, 0.2];
  const all = (rings) => (soldier ? [rings[0], ...rings.slice(2)] : rings); // short on both sides: no knee needed
  k.tube(all([[0.96, 0.15, 0.115], [lerp(0.96, hem, 0.5), r[0], r[0] * 0.84], [hem + 0.06, r[1], r[1] * 0.86], [hem, r[2], r[2] * 0.86]]), all(['main', 'main', 'trim']), { ...SKIRT, y: long ? 0 : 1 }, { evil: all([[0.96, 0.15, 0.115], [lerp(0.96, low, 0.5), 0.185, 0.155], [low + 0.07, 0.215, 0.185], [low, 0.22, 0.19]]), jag: 0.05 });
  for (const s of [1, -1]) {
    const x = s * 0.18, h = s * 0.09, leg = { limb: s > 0 ? 5 : 6 };
    k.tube([[1.47, 0.045, 0.06, x * 0.82], [1.16, 0.05, 0.052, x + s * 0.006], [0.78, 0.024, 0.034, x]], ['main', 'forearm'], { limb: s > 0 ? 3 : 4 }, { n: 3, evil: [[1.51, 0.045, 0.06, x * 1.05], [1.16, 0.052, 0.054, x], [0.78, 0.024, 0.034, x]] });
    k.tube([[0.74, 0.066, 0.066, h], [0.46, 0.056, 0.058, h], [0.04, 0.042, 0.044, h, -0.01]], ['leg', 'shin'], leg, { n: 3 });
    k.shape([[h - 0.045, 0.01, -0.04], [h + 0.045, 0.01, -0.04], [h, 0.012, 0.15], [h, 0.11, -0.01]].map((q) => ({ v: q, paint: 'shoe' })), [0, 2, 3, 2, 1, 3], leg);
  }
  k.tube([[1.74, 0.02, 0.02], [1.67, 0.078, 0.09], [1.57, 0.072, 0.085, 0, 0.006], [1.46, 0.042, 0.044]], 'skin', HEAD, { n: 5, turn: 0 });
  // Hair or scarf that turns into the hood
  const hair = [[1.755, 0.01, 0.01, 0, -0.01], [1.68, 0.092, 0.11, 0.75, -0.006], [t.long ? 1.4 : 1.55, 0.09, 0.1, 1.3, -0.02]], hood = [[1.85, 0, 0, 0, -0.13], [1.7, 0.118, 0.15, 0.3, 0], [1.41, 0.15, 0.14, 0.62, -0.01]];
  if (robe) { if (!t.bald) k.sheet(3, 2, (u, q, j) => { const [y, rx, rz, open, cz] = [hair[0], hair[1], [1.55, 0.09, 0.1, 1.3, -0.02]][j], a = lerp(open, PI * 2 - open, u); return [P(sin(a) * rx * 1.05, y, cos(a) * rz * 1.05 + cz)]; }, 'hair', HEAD); } // no hood for the evil ones
  else k.sheet(4, 2, (u, q, j) => [hair, hood].map((g) => { const [y, rx, rz, open, cz] = t.bald && g === hair && j < 1 ? [1.66, 0.06, 0.06, 1, 0] : g[j], a = lerp(open, PI * 2 - open, u); return P(sin(a) * rx, y, cos(a) * rz + cz); }), 'hair', HEAD);
  if (t.beard) { const end = type === 'elder' ? 1.36 : people === 'fjell' ? 1.41 : 1.47; k.shape([[-0.076, 1.59, 0.03], [0, 1.555, 0.098], [0.076, 1.59, 0.03], [0, end, 0.085]].map((q) => ({ v: P(...q), paint: 'beard' })), [0, 3, 1, 1, 3, 2], HEAD); }
  const end = d.cloak || (people === 'fjell' ? 1.12 : 0), good = end ? (end > 0.9 ? 1.1 : 0.65) : 0;
  if (!robe || end) k.sheet(2, 2, (u, q) => { const a = lerp(1.2, PI * 2 - 1.2, u), f = 1 + q * 0.42, y = lerp(1.45, good || 1.3, q), g = good ? f : 0.7; return [[sin(a) * 0.19 * g, y, cos(a) * 0.14 * g], [sin(a) * 0.2 * f, lerp(1.47, 0.24, q), cos(a) * 0.15 * f]]; }, (j) => (j === 2 ? 'lining' : 'cloak'), { ...CLOAK, evilNormal: !good });
  distantExtras(k, type, people, v, t, P);
  return k;
}

function distantExtras(k, type, people, v, t, P) {
  const working = ['man', 'woman', 'crew', 'elder'].includes(type), cap = (rings, evil, paint, n = 6) => k.tube(rings.map(([y, r, z = 0]) => [y, r, r * 1.08, 0, z]), paint, HEAD, { n, evil: evil.map(([y, r, z = 0]) => [y, r, r * 1.08, 0, z]) });
  const feather = (x, a, len, high, paint) => k.shape([[x - 0.022, 1.7, -0.05], [x + 0.022, 1.7, -0.05], [x + sin(a) * len, 1.7 + cos(a) * len, -0.1]].map((q, i) => ({ v: q, e: i === 2 ? [q[0], q[1] + high, q[2] - 0.05] : q, paint: i === 2 ? 'tip' : paint })), [0, 1, 2], HEAD);
  if (type === 'priest') {
    // Few shapes, shared by all peoples: one broad stole, one cape, one knot of hair
    if (people !== 'ash') k.sheet(1, 1, (u, q) => [[(u - 0.5) * lerp(0.1, 0.17, q), lerp(0.97, 0.35, q), lerp(0.13, 0.21, q)]], 'wool', SKIRT);
    if (robes(people, v).cape) k.tube([[1.46, 0.15, 0.14], [1.18, 0.3, 0.215]], 'hood', TORSO, { n: 4 });
    if (people === 'ash' || v % 2 && people !== 'lindra') k.shape([[0, 1.795, -0.075], [0.075, 1.735, -0.03], [-0.075, 1.735, -0.03], [0, 1.69, -0.16]].map((q) => ({ v: q, paint: 'hair' })), [0, 2, 1, 0, 1, 3, 0, 3, 2], HEAD);
  } else if (people === 'kambara' && (type === 'swordsman' || type === 'archer')) {
    cap([[1.84, 0.012], [1.71, 0.122], [1.66, 0.125]], [[1.89, 0.012], [1.72, 0.132], [1.66, 0.138]], ['metal', 'hood'], 5);
  } else if (people === 'kambara' && working && (t.scarf || v === 1)) {
    cap([[1.83, 0.055], [1.68, 0.142]], [[1.86, 0.065], [1.68, 0.146]], 'main', 4);
  } else if (type === 'swordsman') {
    cap([[1.8, 0.012], [1.72, 0.092], [1.64, 0.115]], [[1.83, 0.012, -0.03], [1.73, 0.115], [1.62, 0.135]], ['metal', people === 'lindra' ? 'gold' : 'metal'], 5);
    if (people === 'lindra') k.shape([[0, 1.77, 0.08], [0, 1.88, 0], [0, 1.66, -0.19], [0, 1.72, -0.08]].map((q) => ({ v: q, e: [0, q[1] + 0.03, q[2]], paint: 'fruit' })), [0, 1, 3, 1, 2, 3], HEAD);
    else if (people === 'ash') k.shape([[0, 1.76, 0.09], [0, 1.88, -0.01], [0, 1.72, -0.13]].map((q, i) => ({ v: q, e: i === 1 ? [0, 2.0, -0.06] : q, paint: i === 1 ? 'tip' : 'glass' })), [0, 1, 2], HEAD);
    else for (const s of [1, -1]) feather(s * 0.08, s * 0.4, 0.17, 0.12, 'gold');
  } else if (people === 'seidin' && (working && v !== 1 || type === 'archer')) cap([[1.86, 0.005], [1.69, 0.245]], [[1.95, 0.005, -0.03], [1.68, 0.235, -0.01]], 'straw', 7);
  else if (people === 'lindra' && working && !t.scarf && v === 1) cap([[1.79, 0.04], [1.7, 0.1], [1.685, 0.235]], [[1.85, 0.01, -0.06], [1.72, 0.125], [1.675, 0.2]], 'straw');
  else if (people === 'ash' && type !== 'child' && !t.bald) { for (const t of v === 1 ? [1] : [1, -1]) k.shape([[-t * 0.085, 1.74, -0.06], [-t * 0.085, 1.76, -0.06], [t * 0.09, 1.8, -0.06]].map((q, i) => ({ v: q, e: i === 2 ? [t * 0.18, 1.97, -0.13] : q, paint: i === 2 ? 'tip' : 'glass' })), [0, 1, 2], HEAD); }
  else if (people === 'fjell' && (v === 0 || type === 'archer') && type !== 'woman') cap([[1.79, 0.012], [1.73, 0.1], [1.64, 0.116]], [...HIDDEN, HIDDEN[1]], ['hood', 'cloak'], 5);
  if (type === 'swordsman') {
    const o = grip(), x = -0.186;
    k.shape([[x, H + 0.03, 0.06], [x, H - 0.03, 0.06], [x, H, 0.88]].map((q, i) => ({ v: q, e: i === 2 ? [x, H, 1] : q, paint: 'metal' })), [0, 1, 2], o);
    k.sheet(6, 1, (u, q) => { const a = u * PI * 2, z = sin(a) * 0.24 * q; return [[0.3 - q * 0.045, 0.93 + cos(a) * 0.24 * q, z], [0.31 - q * 0.055, 0.93 + cos(a) * 0.23 * q, z * (sin(a) > 0 ? 1.15 : 1.75)]]; }, (j) => (j ? 'main' : 'gold'), grip(1));
  }
  if (type === 'archer') {
    k.sheet(4, 1, (u, q) => { const z = lerp(-0.62, 0.62, u); return [[0.186 + (q - 0.5) * 0.035, H - 0.03 + (z / 0.62) ** 2 * 0.2, z]]; }, 'wood', grip(1));
    k.tube([[1.46, 0.055, 0.055, 0.05, -0.19], [1.02, 0.045, 0.045, -0.13, -0.19]], 'leather', TORSO, { n: 3 });
  }
  if (type === 'elder') k.shape([[-0.205, H + 0.18, 0.16], [-0.17, H + 0.18, 0.16], [-0.19, H - 0.67, -0.64]].map((q) => ({ v: q, paint: 'wood' })), [0, 1, 2], grip());
  if (type === 'crew') { k.sheet(2, 1, (u, q) => { const a = lerp(-0.8, 0.8, u); return [[sin(a) * lerp(0.18, 0.225, q), lerp(0.97, 0.5, q), cos(a) * lerp(0.14, 0.19, q) + 0.005]]; }, 'leather', SKIRT); k.sheet(2, 1, (u, q) => { const a = lerp(-0.7, 0.7, u); return [[sin(a) * 0.15, lerp(1.33, 0.97, q), cos(a) * 0.135]]; }, 'leather', TORSO); }
}
