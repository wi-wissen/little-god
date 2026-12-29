// What the people of the endings do besides the movements of the village (near/acts.js): options for human.pose(), the person stands at the
// origin and looks at +z. t: seconds since the beat began.

import { smooth, V } from '../models/folk/scene/clay.js';
import { doing, foot, grasp, hand, of } from '../models/folk/scene/doing.js';
import { blend, hip, low, stance, there } from '../near/gestures.js';
import { TABLE } from './plan.js';

const { sin, max, PI } = Math;
/** Seconds of one count: one, two, three, push */
export const COUNT = 5.2;
/** How hard everybody pushes, 0 … 1; they breathe together */
export const heave = (t) => { const k = (t % COUNT) / COUNT; return smooth(0.6, 0.72, k) * (1 - smooth(0.88, 1, k)); };

const lean = (p, t, reach, k) => {
  const { g, s } = of(p), h = heave(t);
  return { lean: 0.3 * k + 0.12 * h, crouch: (0.05 + 0.05 * h) * g, nod: 0.05 + 0.12 * h, mood: h > 0.4 ? 'stern' : 'calm', shift: 0, feet: { L: foot(g, 0.12, -0.12, 0.1), R: foot(g, -0.13, -0.58 - 0.06 * h, -0.2, 0.02, 0.35) },
    hands: { L: hand([0.21 * g, s - 0.04 * g, reach], [0.12, 1, 0.12], [0, 0, 1], 0.12, [0.9, -0.7, -0.2]), R: hand([-0.2 * g, s - 0.13 * g, reach], [-0.12, 1, 0.12], [0, 0, 1], 0.12, [-0.9, -0.7, -0.2]) } };
};

/** @type {Record<string, (p: any, t: number, good: boolean, o?: any) => any>} */
export const POSES = {
  /** Both palms against the stone, which is 78 cm away */
  push: (p, t) => lean(p, t, 0.74, 1),
  /** The second row: hands on the shoulders in front */
  pushBack: (p, t) => { const o = lean(p, t, 0.62, 0.8), { g, s } = of(p); for (const [q, h] of [[1, o.hands.L], [-1, o.hands.R]]) { h.p = V(q * 0.17 * g, s - 0.02 * g, 0.62); h.f = V(q * 0.1, 0.25, 1); h.n = V(0, -1, 0.1); h.curl = 0.35; } return o; },
  /** Out of the pot into the bowl, over and over, slowly */
  ladle(p, t) {
    const { g, w } = of(p), c = (t % 6.5) / 6.5, over = smooth(0.32, 0.5, c) * (1 - smooth(0.8, 0.96, c)), up = there(c, 0.14, 0.32, 0.5, 0.58) * 0.06, pour = there(c, 0.52, 0.6, 0.7, 0.78), dip = there(c, 0.0, 0.05, 0.1, 0.2);
    const R = grasp(-1, [(-0.03 - 0.02 * over) * g, 1.17 * g + up - 0.05 * dip - 0.02 * over, (0.42 + 0.14 * over) * g], [0.25 * pour, -1, 0.12 + 0.55 * pour], [0.9, 0, -0.25]);
    return { lean: 0.13 + 0.05 * over, nod: 0.16, mood: 'smile', crouch: 0.01, feet: stance(g), at: V(0, 0.9 * g, 0.6), hands: { L: hand([0.27 * g, max(0.93, w) * g - 0.02, 0.33 * g], [0.1, 0.05, 1], [0, -1, 0], 0.2, [1, -0.2, -0.5]), R }, things: [{ kind: 'ladle', hand: 'R' }] };
  },
  /** Puts a plate down and lets go of it; own: the plate is in the hands until `down` */
  serve(p, t) {
    const { g } = of(p), k = smooth(0.8, 3.2, t), off = smooth(3.6, 4.6, t), y = 1.12 * g * (1 - k) + (TABLE.high + 0.04) * k, z = (0.36 + 0.2 * k) * g, one = (q) => blend(hand([q * 0.135, y, z], [-q * 0.25, 0.1, 1], [-q * 0.5, 0.8, 0], 0.3, [q, -0.6, -0.4]), q > 0 ? hip(p, 1) : low(p, -1), off);
    return { lean: 0.2 * k * (1 - 0.75 * off), nod: 0.12 * (1 - off), mood: off > 0.4 ? 'hearty' : 'content', feet: stance(g), hands: { L: one(1), R: one(-1) }, plate: off < 0.05 ? [0, y - 0.03, z] : null };
  },
  /** Pushes the chair to its place: both hands on the back */
  chair(p, t) {
    const { g } = of(p), k = smooth(0, 2.6, t), off = smooth(3.4, 4.4, t), one = (q) => blend(hand([q * 0.17, 0.93, 0.36], [0, -0.25, 1], [0, -1, -0.2], 0.75, [q, -0.4, -0.6]), q > 0 ? hand([0.17, 0.95, 0.34], [-0.2, -0.1, 1], [0, -1, 0], 0.4, [1, -0.2, -0.5]) : low(p, -1), q > 0 ? off * 0.6 : off);
    return { lean: 0.14 * (1 - off), nod: 0.08 * (1 - off), twist: -0.5 * off, mood: off > 0.4 ? 'hearty' : 'content', feet: { L: foot(g, 0.1, 0.12 - 0.1 * k, 0.1), R: foot(g, -0.1, -0.16, -0.15) }, hands: { L: one(1), R: one(-1) } };
  },
  /** One hand on the edge of the table, she looks along under it and up at the stone */
  bend(p, t) {
    const { g, s } = of(p), k = smooth(0.3, 1.8, t);
    return { lean: 0.42 * k, crouch: 0.07 * k * g, nod: -0.12 * k, mood: 'listen', feet: stance(g), hands: { L: blend(low(p, 1), hand([0.24 * g, 0.86 * g, 0.34 * g], [0.1, 0.1, 1], [0, -1, 0], 0.2, [1, -0.2, -0.5]), k), R: hand([-0.17 * g, (s - 0.62) * g, 0.2 * g], [0.1, -0.6, 0.6], [0, -0.4, -1], 0.4, [-1, -0.3, -0.4]) } };
  },
  /** Calls over many heads: one hand beside the mouth, the other waves them together */
  call(p, t) {
    const { g, s } = of(p), k = smooth(0.2, 1, t), w = sin(t * 2.6), L = blend(low(p, 1), hand([(0.42 + 0.07 * w) * g, (s + 0.2 + 0.03 * w) * g, 0.2 * g], [0.15 - 0.25 * w, 1, 0.2], [0, 0.1, 1], 0.14, [0.9, -0.5, -0.3]), k);
    return { lean: 0.07 * k, nod: -0.1, mood: 'laugh', talk: 0.95 * Math.abs(sin(t * 3.4)) * (1 - smooth(6, 7, t)), feet: stance(g), hands: { L, R: blend(low(p, -1), hand([-0.15 * g, (s + 0.13) * g, 0.17 * g], [0.1, 1, 0.25], [0.9, 0, 0.1], 0.18, [-0.9, -0.6, -0.1]), k) } };
  },
  /** On a box, counts with her fingers high up; at three the arm falls */
  count(p, t) {
    const { g, s } = of(p), k = (t % COUNT) / COUNT, h = heave(t), bob = 0.05 * Math.abs(sin(k * PI * 5)) * (k < 0.6 ? 1 : 0), up = hand([-0.24 * g, (s + 0.34 + bob) * g, 0.16 * g], [-0.1, 1, 0.15], [0.1, 0, 1], k < 0.2 ? 0.95 : k < 0.4 ? 0.7 : 0.25, [-1, -0.2, -0.4]), down = hand([-0.28 * g, (s - 0.12) * g, 0.42 * g], [-0.1, 0.1, 1], [0, -1, 0], 0.15, [-1, -0.5, -0.4]);
    return { lean: 0.02 + 0.14 * h, talk: k < 0.75 ? 0.9 * Math.abs(sin(k * PI * 5)) : 0, mood: h > 0.3 ? 'laugh' : 'hearty', crouch: 0.02 * g + 0.04 * h, feet: stance(g), hands: { L: hip(p, 1), R: blend(up, down, h) } };
  },
  /** Explains a buttress with both hands: this wide, this high */
  plan(p, t) {
    const { g, w } = of(p), a = 0.5 + 0.5 * sin(t * 0.8), one = (q) => hand([q * (0.16 + 0.12 * a) * g, w + (0.16 + 0.18 * (1 - a)) * g, 0.36 * g], [q * 0.1, 0.35, 1], [-q, 0, 0.1], 0.12, [q, -0.5, -0.4]);
    return { lean: 0.03, twist: 0.12 * sin(t * 0.5), tilt: 0.04, mood: 'hearty', talk: 0.6 * smooth(0.1, 0.4, sin(t * 0.9)), feet: stance(g), hands: { L: one(1), R: one(-1) } };
  },
  /** Raises the hand over the realm, slowly, palm to the sea */
  raise(p, t) {
    const { g, s } = of(p), k = smooth(1.2, 4.6, t), R = blend(low(p, -1), hand([-0.4 * g, (s + 0.36) * g, 0.2 * g], [-0.28, 1, 0.1], [0, 0.1, 1], 0.12, [-0.8, -0.8, -0.3]), k);
    return { lean: -0.02, nod: -0.05, mood: k > 0.6 ? 'smirk' : 'cold', feet: stance(g), hands: { L: low(p, 1), R } };
  },
  /** Speaks and is sure of it */
  say(p, t, good) { const o = doing('talk', p, t, good), on = smooth(0.2, 0.6, t) * (1 - smooth(6.5, 7.5, t)); o.talk *= on; o.mood = good ? 'smile' : 'smirk'; return o; },
};
