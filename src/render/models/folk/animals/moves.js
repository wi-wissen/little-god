// How small animals move. A pose names bones and gives each [turn x, y, z, shift x, y, z] (radians, shares of the height); a turn about x lowers what
// points forward and takes hanging legs back. Every clip is a loop over t 0 … 1; g is 1 good … 0 evil. The poses of a kind go into one texture.

import * as T from 'three';

const { abs, max, min, PI, sin, cos, floor } = Math, TAU = PI * 2;
export const CLIPS = ['stand', 'walk', 'run', 'eat', 'rest', 'quirk', 'held', 'dead'], FRAMES = 32;
/** Turns per second when nobody drives the phase */
export const RATE = { stand: 0.2, walk: 1.1, run: 2.2, eat: 0.28, rest: 0.16, quirk: 0.4, held: 0.9, dead: 0.1 };
/** Actions of people and of the simulation in the words of the animals */
export const CLIP_OF = { idle: 'stand', march: 'walk', flee: 'run', harvest: 'eat', work: 'eat', sleep: 'rest', sit: 'rest', fly: 'run', cower: 'rest', dance: 'quirk', cheer: 'quirk', wave: 'quirk', talk: 'quirk' };
export const clipOf = (action) => (CLIPS.includes(action) ? action : CLIP_OF[action] ?? 'stand');

/** Rises to 1 around `at` and falls again; `w` half the width */
export const bump = (t, at, w) => { let d = abs(t - at); d = min(d, 1 - d); return d >= w ? 0 : 0.5 + 0.5 * cos((d / w) * PI); };
/** From 0 to 1 between a and b, back between c and d */
export const hold = (t, a, b, c, d) => { const s = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }; return s((t - a) / (b - a)) * (1 - s((t - c) / (d - c))); };
export const plus = (...list) => { const o = {}; for (const p of list) for (const k in p) p[k].forEach((x, i) => { (o[k] ??= [0, 0, 0, 0, 0, 0])[i] += x; }); return o; };

/** One leg in a gait: the foot stands for `duty` of the time and moves back evenly meanwhile. @returns {[number, number]} upper and lower turn */
export function step(t, reach, lift, duty) { t -= floor(t); if (t < duty) return [reach * (2 * (t / duty) - 1), 0]; const k = (t - duty) / (1 - duty); return [reach * cos(k * PI), lift * sin(k * PI)]; }

const LEGS4 = [['armL', 'handL', 0.25], ['armR', 'handR', 0.75], ['legL', 'footL', 0], ['legR', 'footR', 0.5]];
/** Four legs. o: walk and run { reach, lift }, belly: how far the trunk sinks when it lies down, neck: how far it bends to the grass */
export function four(o) {
  const { walk = 0.42, run = 0.7, lift = 0.8, belly = 0.18, graze = {}, fold = 1, stiff = 0, hang = 0.5 } = o, ear = (k) => ({ earL: [0, 0, k], earR: [0, 0, -k] });
  const legs = (f) => Object.assign({}, ...LEGS4.map(([up, low, at], i) => { const [a, b] = f(at, i); return { [up]: [a, 0, 0], [low]: [b, 0, 0] }; }));
  return {
    reach: { walk, run },
    stand: (t, g) => plus({ body: [0.008 * sin(t * TAU), 0, 0], neck: [-0.02 * sin(t * TAU) - 0.1 * (1 - g), 0.1 * sin(t * TAU), 0], head: [0.03 * sin(t * TAU * 2), 0.12 * sin(t * TAU + 1), 0.06 * sin(t * TAU)], tail: [0, 0.12 * sin(t * TAU * 3) * g, 0] }, ear(0.22 * bump(t, 0.3, 0.04) + 0.16 * bump(t, 0.38, 0.03)), { earR: [0, 0, -0.25 * bump(t, 0.75, 0.04)] }),
    walk: (t, g) => plus(legs((at, i) => { const [a, b] = step(t + at, walk * (g * 0.1 + 0.9), lift, 0.62); return i < 2 ? [a, b] : [a, b * 0.9]; }), { root: [0, 0, 0.03 * sin(t * TAU), 0, 0.008 * sin(t * TAU * 2), 0], neck: [0.05 * sin(t * TAU * 2) - 0.1 * (1 - g), 0, 0], head: [-0.03 * sin(t * TAU * 2 + 0.6), 0, 0], tail: [0, 0.25 * sin(t * TAU), 0] }, ear(0.07 * sin(t * TAU * 2 + 1))),
    run: (t) => plus(legs((at, i) => { const [a, b] = step(t + [0, 0.1, 0.52, 0.62][i], run, lift * 1.5, 0.42); return [a, b]; }), { root: [0.1 * sin(t * TAU + 0.6), 0, 0, 0, 0.045 * abs(sin(t * PI + 0.4)), 0], neck: [0.12 - 0.12 * sin(t * TAU + 0.6), 0, 0], tail: [-0.4, 0.2 * sin(t * TAU), 0] }, ear(-0.3 - 0.25 * sin(t * TAU))),
    eat: (t) => { const chew = hold(t, 0.72, 0.78, 0.94, 1), n = graze; return plus({ root: [n.root ?? 0, 0, 0, 0, n.sink ?? 0, 0], neck: [(n.neck ?? 1) * (1 - 0.12 * chew), 0.12 * sin(t * TAU), 0, 0, n.y ?? 0, n.z ?? 0], head: [(n.head ?? 0.3) + 0.09 * sin(t * TAU * 6) * (1 - chew), 0, 0], jaw: [0.14 * max(0, sin(t * TAU * 8)), 0, 0], tail: [0, 0.3 * sin(t * TAU * 2), 0], armL: [-(n.root ?? 0) - 0.22, 0, 0], armR: [-(n.root ?? 0) + 0.12, 0, 0], legL: [-(n.root ?? 0), 0, 0], legR: [-(n.root ?? 0), 0, 0] }, ear(0.18 * bump(t, 0.2, 0.05) + 0.18 * bump(t, 0.6, 0.05))); },
    rest: (t, g) => plus(legs((at, i) => (i < 2 ? [-1.35 * fold, 2.5 * fold] : [-1.15 * fold, 1.9 * fold])), { root: [0, 0, 0, 0, -belly + 0.004 * sin(t * TAU), 0], neck: [0.1 * g + 0.03 * sin(t * TAU), 0, 0], head: [0.16 * g, 0.2, 0], jaw: [0.06 * max(0, sin(t * TAU * 5)), 0, 0] }, ear(0.2 + 0.2 * bump(t, 0.6, 0.05))),
    held: (t) => plus(legs((at, i) => [(i < 2 ? -0.35 : 0.3) * hang * 2 + 0.35 * sin(t * TAU + at * TAU), 0.35 + 0.3 * sin(t * TAU + at * TAU + 1)]), { neck: [-0.15, 0.25 * sin(t * TAU), 0], tail: [0.4, 0.3 * sin(t * TAU), 0] }, ear(0.25 * sin(t * TAU))),
    dead: () => plus(legs(() => [-0.35, 0.5]), { root: [0, 0, 1.5, 0, o.side ?? 0.2, 0], head: [0.2, 0, 0] }),
    stiff,
  };
}

/** Two legs of a bird: legL, footL … ; wings lie at the body and open with a turn about z. */
export function two(o = {}) {
  const { walk = 0.5, run = 0.75, lift = 1.1, graze = {}, belly = 0.2, nod = 0.05 } = o, legs = (f) => { const [a, b] = f(0), [c, d] = f(0.5); return { legL: [a, 0, 0], footL: [b, 0, 0], legR: [c, 0, 0], footR: [d, 0, 0] }; };
  const wings = (k, y = 0) => ({ wingL: [0, y, k], wingR: [0, -y, -k] });
  return {
    reach: { walk, run },
    stand: (t, g) => { const jerk = hold(t, 0.1, 0.12, 0.42, 0.44) - hold(t, 0.6, 0.62, 0.9, 0.92); return { body: [0.012 * sin(t * TAU), 0, 0], neck: [-0.05 * (1 - g), 0.12 * jerk, 0], head: [0.04 * jerk, 0.42 * jerk, 0.12 * jerk], tail: [0.1 * bump(t, 0.52, 0.04), 0, 0] }; },
    walk: (t) => plus(legs((at) => step(t + at, walk, lift, 0.6)), { root: [0, 0, 0.05 * sin(t * TAU)], neck: [0.05, 0, 0, 0, 0, nod * sin(t * TAU * 2)], tail: [0.05 * sin(t * TAU * 2), 0.06 * sin(t * TAU), 0] }),
    run: (t) => plus(legs((at) => step(t + at, run, lift * 1.2, 0.45)), { root: [0.16, 0, 0.07 * sin(t * TAU), 0, 0.03 * abs(sin(t * TAU)), 0], neck: [-0.1, 0, 0] }, wings(0.75 + 0.55 * sin(t * TAU * 2), 0.2)),
    eat: (t) => { const p = max(hold(t, 0.05, 0.13, 0.17, 0.25), hold(t, 0.27, 0.33, 0.37, 0.44), hold(t, 0.48, 0.54, 0.58, 0.66)), n = graze, look = hold(t, 0.72, 0.75, 0.92, 0.95); return { root: [(n.root ?? 0.45) * p, 0, 0], legL: [-(n.root ?? 0.45) * p, 0, 0], legR: [-(n.root ?? 0.45) * p, 0, 0], neck: [(n.neck ?? 0.7) * p, 0, 0], head: [(n.head ?? 0.3) * p, 0.5 * look, 0], jaw: [0.16 * (1 - p) * max(0, sin(t * TAU * 9)), 0, 0], tail: [0.1 * p, 0, 0] }; },
    rest: (t) => ({ root: [0, 0, 0, 0, -belly + 0.004 * sin(t * TAU), 0], legL: [-1.2, 0, 0], footL: [1.2, 0, 0], legR: [-1.2, 0, 0], footR: [1.2, 0, 0], neck: [0.1, 0, 0, 0, -0.06, -0.03], head: [0.12, 0, 0], tail: [0.05, 0, 0] }),
    held: (t) => ({ ...legs((at) => [0.2 * sin((t + at) * TAU), 0.3 + 0.3 * sin((t + at) * TAU)]), ...wings(1 + 0.6 * sin(t * TAU * 3), 0.2), neck: [-0.1, 0.3 * sin(t * TAU), 0] }),
    dead: () => ({ root: [0, 0, 1.5, 0, o.side ?? 0.15, 0], legL: [0.5, 0, 0], legR: [0.7, 0, 0], ...wings(0.25), neck: [0.4, 0, 0] }),
  };
}

const E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), ONE = new T.Vector3(1, 1, 1);
/** Matrices of all bones: skin of the drawing → pose. @param {{ joints: Record<string, number[]>, height: number }} data */
export function matrices(data, pose) {
  const world = [], out = [];
  for (const k in data.joints) {
    const [x, y, z, up] = data.joints[k], p = pose[k] ?? [0, 0, 0, 0, 0, 0], from = up < 0 ? [0, 0, 0] : Object.values(data.joints)[up], h = data.height;
    const m = new T.Matrix4().compose(P.set(x - from[0] + (p[3] ?? 0) * h, y - from[1] + (p[4] ?? 0) * h, z - from[2] + (p[5] ?? 0) * h), Q.setFromEuler(E.set(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0, 'YXZ')), ONE);
    if (up >= 0) m.premultiply(world[up]);
    world.push(m); out.push(m.clone().multiply(new T.Matrix4().makeTranslation(-x, -y, -z)));
  }
  return out;
}

/** Texture: x time, y ((clip · bones + bone) · 3 + row of the matrix) · 2 + good. */
export function poseTexture(data, moves) {
  const bones = Object.keys(data.joints).length, height = CLIPS.length * bones * 6, a = new Uint16Array(FRAMES * height * 4), half = T.DataUtils.toHalfFloat;
  CLIPS.forEach((clip, c) => { for (let g = 0; g < 2; g++) for (let f = 0; f < FRAMES; f++) matrices(data, moves[clip](f / FRAMES, g)).forEach(({ elements: e }, b) => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) a[((((c * bones + b) * 3 + r) * 2 + g) * FRAMES + f) * 4 + i] = half(e[i * 4 + r]); }); });
  const t = new T.DataTexture(a, FRAMES, height, T.RGBAFormat, T.HalfFloatType);
  t.wrapS = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
  return t;
}

/** Metres of one turn of a gait, so that feet do not slide. */
export function strideOf(data, moves, clip) {
  const leg = data.joints.legL, reach = moves.reach[clip]; if (!reach) return 0;
  return (2 * leg[1] * sin(reach)) / (clip === 'run' ? 0.42 : 0.62);
}
