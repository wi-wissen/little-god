// Movements that only the small scenes need (scenes.js); all others come from folk/scene/doing.js, which also explains the form.
// (p, t, good) → options of human.pose; t: seconds since the gesture began.

import { smooth, V } from '../models/folk/scene/clay.js';
import { doing, fixed, foot, grasp, hand, of, trunk } from '../models/folk/scene/doing.js';

const { abs, min, sin } = Math, lerp = (a, b, k) => a + (b - a) * k;
export const curled = (a, b, k) => (typeof a === 'number' && typeof b === 'number' ? lerp(a, b, k) : k < 0.5 ? a : b);
export const blend = (a, b, k) => ({ p: a.p.clone().lerp(b.p, k), f: a.f.clone().lerp(b.f, k), n: a.n.clone().lerp(b.n, k), curl: curled(a.curl, b.curl, k), pole: a.pole.clone().lerp(b.pole, k), hold: k < 0.5 ? a.hold : b.hold });
/** The hand of a pose with what it closes around; metres of an adult, see scene/grip.js */
export const holding = (h, r, kind) => ({ ...h, hold: { kind, r } });
export const stance = (g) => ({ L: foot(g, 0.095, 0.05, 0.2), R: foot(g, -0.095, -0.03, -0.2) });
export const low = (p, q) => { const { g, w } = of(p); return hand([q * 0.24 * g, w - 0.2 * g, 0.06 * g], [q * 0.08, -1, 0.2], [-q, 0, 0.1], 0.38, [q * 0.5, 0, -1]); };
export const hip = (p, q) => { const { g, w } = of(p); return hand([q * 0.165 * g, w - 0.055 * g, 0.03 * g], [-q * 0.25, -0.45, 0.85], [-q, 0.05, -0.1], 0.35, [q, 0.1, -0.5]); };
export const back = (p, q) => { const { g, w } = of(p); return hand([q * 0.03 * g, w - 0.03 * g, -0.19 * g], [-q, -0.3, 0], [0, 0.1, 1], 0.4, [q, 0, -1]); };
/** Second in which the mug goes from hand to hand */
export const TAKEN = 1.2;
/** Seconds after which a soldier who gives up has let go of the weapon, and stands again with empty hands; late: so much later the last one begins, not a whole platoon at one beat */
export const YIELD = { drop: 1.35, done: 3.2, late: 0.5 };
/** Seconds into it. since: since he gave up; k 0 … 1: his own number (heldAnimal.js share of the id), the same near, far and for his weapon */
export const yielding = (since, k) => since - YIELD.late * k;
/** The same for the figures of the crowd, which know no gestures: down on a knee with the weapon, then hands up until he walks away; shield: one hangs on his left arm */
export const yieldAs = (t, shield = false) => (t < 0 ? 'idle' : t < YIELD.drop + 0.1 ? 'laydown' : shield ? 'surrender_shield' : 'surrender');
/** Up and down again: 0 … 1 … 0 */
export const there = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));

/** @type {Record<string, (p: any, t: number, good: boolean) => any>} */
export const GESTURES = {
  /** A soldier gives up: lays the weapon down before the feet, stands up with open hands and lets the arms fall */
  yield(p, t, good) {
    const { g, w, s } = of(p), k = there(t, 0.25, 1.1, YIELD.drop + 0.1, 2.1), up = there(t, 2.05, 2.6, YIELD.done, YIELD.done + 0.8), gone = t > YIELD.drop, bow = !!p.arms?.kinds?.has('bow');
    const down = (q) => hand([q * 0.2 * g, 0.13 * g, 0.42 * g], [0, -0.35, 1], [0, -1, -0.2], gone ? 0.15 : 0.95, [q, 0, -0.4]), show = (q) => hand([q * 0.33 * g, s + 0.24 * g, 0.16 * g], [q * 0.1, 1, 0.15], [0, -0.05, 1], 0.12, [q * 0.9, -1, -0.1]);
    const o = { lean: 0.85 * k, crouch: 0.4 * k * g }, to = trunk(p, o), long = ['fore', 'hand'].reduce((n, b, i) => n + Math.hypot(...p.joints[`${b}L`].at.map((x, c) => x - p.joints[i ? 'foreL' : 'armL'].at[c])), 0) * 0.97;
    // halfway down and up again the hand stays within reach of the shoulder
    const near = (h, q) => { const S = V(...to([q * p.joints.armL.at[0], s, p.joints.armL.at[2]])), d = h.p.clone().sub(S); if (d.length() > long) h.p.copy(S).addScaledVector(d.normalize(), long); return h; };
    const arm = (q, has) => near(blend(has ? blend(low(p, q), down(q), k) : low(p, q), show(q), up), q);
    return { feet: { L: foot(g, 0.13, 0.17, 0.15), R: foot(g, -0.13, -0.14, -0.25) }, ...o, nod: 0.12 * k, at: k > 0.5 ? V(0, 0.1 * g, 0.7 * g) : undefined, mood: up > 0.1 || t > YIELD.done ? (good ? 'calm' : 'cold') : 'worry', plain: gone, things: gone || bow ? [] : [{ kind: 'sword', hand: 'R' }], hands: { L: arm(1, true), R: arm(-1, !bow) } };
  },
  /** Holds out a mug, the jug in the other hand; TAKEN seconds later somebody before her has it */
  offer(p, t, good) {
    const { g, w } = of(p), k = there(t, 0.1, 0.8, TAKEN + 0.05, TAKEN + 0.7), rest = grasp(1, [0.13 * g, w + 0.06 * g, 0.24 * g], [0, 1, 0.05], [-0.5, 0, 0.85]), out = grasp(1, [0.04 * g, w + 0.17 * g, 0.44 * g], [0, 1, 0.05], [-0.35, 0, 0.94]);
    return { feet: stance(g), lean: 0.06 * k, at: V(0, w + 0.12 * g, 0.5 * g), mood: good ? 'smile' : 'cold', things: [{ kind: 'jug', hand: 'R' }, ...(t < TAKEN ? [{ kind: 'mug', hand: 'L' }] : [])], hands: { L: blend(rest, out, k), R: grasp(-1, [-0.2 * g, w + 0.02 * g, 0.17 * g], [0.05, 1, 0], [0.9, 0, 0.1]) } };
  },
  /** … takes it */
  take(p, t, good) {
    const { g, w } = of(p), k = there(t, 0.35, TAKEN, TAKEN + 0.1, TAKEN + 0.8), rest = t < TAKEN ? low(p, -1) : grasp(-1, [-0.015 * g, w + 0.14 * g, 0.39 * g], [0, 1, 0.05], [0.95, 0, -0.3]), out = grasp(-1, [-0.04 * g, w + 0.17 * g, 0.44 * g], [0, 1, 0.05], [0.35, 0, 0.94]);
    return { feet: stance(g), lean: 0.06 * k, at: V(0, w + 0.12 * g, 0.5 * g), mood: good ? 'smile' : 'cold', things: t < TAKEN ? [] : [{ kind: 'mug', hand: 'R' }], hands: { R: blend(rest, out, k), L: good ? low(p, 1) : back(p, 1) } };
  },
  /** Jug in the right hand, tipped over the cup of somebody before her */
  pour(p, t, good) {
    const { g, w } = of(p), k = there(t, 0.5, 1.1, 3, 3.6), up = lerp(0.02, 0.13, k);
    return { feet: stance(g), lean: 0.08 * k, twist: 0.12 * k, at: V(0, w + 0.1 * g, 0.55 * g), mood: good ? 'smile' : 'cold', things: [{ kind: 'jug', hand: 'R' }], hands: { R: grasp(-1, [(-0.2 + 0.18 * k) * g, w + up * g, (0.17 + 0.3 * k) * g], [0.05 - 0.08 * k, 1, -k], [0.9, 0, 0.1]), L: good ? hip(p, 1) : back(p, 1) } };
  },
  /** Holds the cup out to be filled */
  cup(p, t, good) { const { g, w } = of(p); return { feet: stance(g), shift: 0.008 * sin(t), at: V(0, w + 0.1 * g, 0.4 * g), mood: good ? 'smile' : 'cold', things: [{ kind: 'mug', hand: 'R' }], hands: { R: grasp(-1, [-0.015 * g, w + 0.14 * g, 0.39 * g], [0, 1, 0.05], [0.95, 0, -0.3]), L: good ? low(p, 1) : back(p, 1) } }; },
  /** Lifts the cup, drinks, puts it down again */
  drink(p, t, good) {
    const { g, w } = of(p), H = p.joints.head.at, top = p.height - H[1], hail = there(t, 0.1, 0.7, 1.2, 1.7), sip = there(t, 1.3, 2, 3.2, 3.9), o = { lean: -0.05 * sip }, to = trunk(p, o), rest = grasp(-1, [-0.1 * g, w + 0.08 * g, 0.28 * g], [0, 1, 0.05], [0.95, 0, -0.3]), high = grasp(-1, [-0.1 * g, w + 0.32 * g, 0.38 * g], [0, 1, 0.05], [0.95, 0, -0.3]);
    const lip = grasp(-1, to([-0.012 * g, H[1] - 0.035 * g, H[2] + top * 0.62 + 0.085 * g]), [0.1, 1, -0.55], [0.75, 0.1, -0.65], [-1, -0.7, 0]);
    return { ...o, feet: stance(g), nod: -0.16 * sip, shift: 0.008 * sin(t), mood: good ? (sip > 0.25 ? 'content' : 'hearty') : 'half', things: [{ kind: 'mug', hand: 'R' }], hands: { R: blend(blend(rest, high, hail), lip, sip), L: good ? hip(p, 1) : back(p, 1) } };
  },
  /** Holds cloth to the shoulders of somebody before her, looks, moves it a little */
  measure(p, t, good) {
    const { g, s } = of(p), k = smooth(0, 0.8, t), a = 0.012 * sin(t * 1.4), one = (q) => holding(hand([q * (0.15 + 0.012 * sin(t * 0.9)) * g + a, s + (0.01 + 0.03 * sin(t * 0.7 + q)) * g - 0.2 * g * (1 - k), (0.3 + 0.12 * k) * g], [-q * 0.45, 0.35, 0.9], [-q * 0.6, -0.5, 0.2], 0.75, [q, -0.8, -0.3]), 0.002, 'pinch');
    return { feet: stance(g), lean: 0.05 * k, tilt: 0.09 * sin(t * 0.8), at: V(0.1 * sin(t * 1.1) * g, s - 0.1 * g, 0.6 * g), mood: good ? 'listen' : 'stern', things: [{ kind: 'cloth', long: 1 }], hands: { L: one(1), R: one(-1) } };
  },
  /** The same down the side: one hand high, one low */
  length(p, t, good) {
    const { g, w, s } = of(p), k = smooth(0, 0.8, t), bend = 0.24 * smooth(0.8, 2, t);
    return { feet: stance(g), lean: 0.06 + bend * 0.7, crouch: 0.12 * bend * g, side: -0.08 * k, at: V(0.1 * g, w * 0.7, 0.6 * g), mood: good ? 'work' : 'stern', things: [{ kind: 'cloth', long: 0.6 }], hands: { L: holding(hand([0.17 * g, s - 0.02 * g, 0.38 * g], [-0.4, 0.3, 0.9], [-0.6, -0.5, 0.1], 0.75, [1, -0.6, -0.3]), 0.002, 'pinch'), R: holding(hand([(0.02 - 0.14 * k) * g, w - (0.06 + 0.2 * bend) * g, 0.4 * g], [0.3, -0.35, 0.9], [0.7, 0.4, 0.1], 0.75, [-1, -0.4, -0.3]), 0.002, 'pinch') } };
  },
  /** Stands still for it, the arms a little away */
  model(p, t, good) { const { g, w } = of(p), one = (q) => hand([q * (0.3 + 0.01 * sin(t * 0.9)) * g, w - 0.13 * g, 0.05 * g], [q * 0.35, -1, 0.15], [-q * 0.5, -0.3, 0.3], 0.2, [q, 0, -0.8]); return { feet: stance(g), shift: 0.01 * g * sin(t * 0.8), twist: good ? 0.08 * sin(t * 0.9) : 0, tilt: good ? 0.07 * sin(t * 0.6) : -0.03, nod: good ? 0.08 : -0.06, mood: good ? 'smile' : 'cold', hands: good ? { L: one(1), R: one(-1) } : { L: hip(p, 1), R: one(-1) } }; },
  /** Reaches out and has a loaf; good: quickly and low, evil: calmly, as if it were hers */
  snatch(p, t, good) {
    const { g, w } = of(p), out = good ? there(t, 0.3, 0.9, 1, 1.6) : there(t, 0.3, 1.3, 1.6, 2.6), have = t > (good ? 0.95 : 1.45), rest = hand([-0.08 * g, w + 0.08 * g, 0.22 * g], [0.6, 0.2, 0.7], [0.5, 0.6, -0.4], 0.75, [-1, -0.4, -0.4]), far = hand([-0.06 * g, w + 0.14 * g, 0.44 * g], [0.15, 0.2, 1], [0.2, 0.9, 0.1], 0.5, [-1, -0.6, -0.3]);
    return { feet: { L: foot(g, 0.1, 0.13, 0.15), R: foot(g, -0.1, -0.08, -0.25) }, lean: (good ? 0.12 : 0) + 0.2 * out, crouch: (good ? 0.07 : 0.01) * g, mood: good ? (have ? 'delight' : 'afraid') : 'half', things: have ? [{ kind: 'bread', hand: 'R' }] : [], hands: { R: blend(rest, far, out), L: good ? hand([0.1 * g, w + 0.05 * g, 0.2 * g], [-0.5, 0.3, 0.7], [-0.6, 0, -0.5], 0.5, [1, -0.5, -0.4]) : back(p, 1) } };
  },
  /** Holds a piece of bread down to an animal */
  feed(p, t, good) {
    const { g, w } = of(p), k = smooth(0.2, 1, t);
    return { lean: (good ? 0.52 : 0.34) * k, crouch: (good ? 0.2 : 0.03) * k * g, pos: [0, -0.06 * k * g], feet: { L: foot(g, 0.1, 0.12, 0.15), R: foot(g, -0.1, -0.08, -0.25) }, at: V(0, 0.4 * g, 0.75 * g), mood: good ? 'hearty' : 'smirk', things: [{ kind: 'bread', hand: 'R' }], hands: { R: holding(hand([-0.05 * g, lerp(w, good ? 0.61 * g : 0.78 * g, k), (0.24 + (good ? 0.1 : 0) * k) * g], [0.15, good ? -0.2 : -0.45, 1], [0.1, 1, 0.25], 0.35, [-1, -0.3, -0.3]), 0.044 * g, 'lay'), L: good ? hand([0.1 * g, w - (0.1 + 0.2 * k) * g, (0.2 + 0.12 * k) * g], [-0.3, -0.7, 0.6], [-0.3, 0, -1], 0.4, [1, 0, -0.4]) : back(p, 1) } };
  },
  /** Looks for what is gone, then scratches the head */
  puzzled(p, t, good) {
    const { g, w } = of(p), H = p.joints.head.at, top = p.height - H[1], k = there(t, 1.2, 1.9, 4.4, 5), o = { lean: 0.1 * (1 - k) }, to = trunk(p, o), a = 0.012 * sin(t * 13) * k;
    return { ...o, feet: stance(g), tilt: 0.1 * k, at: t < 1.4 ? V(0, w + 0.1 * g, 0.35 * g) : undefined, mood: good ? 'worry' : 'stern', hands: { L: hip(p, 1), R: blend(low(p, -1), fixed(to, [-0.72 * top - 0.03 * g, H[1] + top * 0.75 + a, H[2] + a], [0.55, 0.8, -0.1], [0.9, -0.3, 0], 0.6, [-1, -0.4, 0.1]), k) } };
  },
  /** A finger in the air */
  scold(p, t, good) { const { g, s, ear } = of(p), k = smooth(0, 0.5, t), c = sin(t * 7) * smooth(3.2, 2.4, t % 4); return { feet: stance(g), lean: 0.08 * k, nod: 0.05, talk: 0.7, mood: good ? 'work' : 'stern', hands: { L: hip(p, 1), R: blend(low(p, -1), hand([-ear - 0.04 * g, s + 0.05 * g, (0.24 + 0.03 * c) * g], [0.05, 1, 0.15 + 0.2 * c], [0.5, 0, 0.8], [0.6, 0.05, 1.4, 1.5, 1.5], [-1, -0.9, 0]), k) } }; },
  /** Sits and draws the needle through a net on the knees */
  mend(p, t, good) {
    const o = doing('sit', p, t, good), { g } = of(p), y = o.hands.L.p.y + 0.05 * g, c = (t * 0.55) % 1, pull = there(c, 0.15, 0.55, 0.65, 0.95);
    return { ...o, lean: 0.16, nod: 0.1, at: V(0, y, 0.4 * g), mood: good ? 'content' : 'cold', things: [{ kind: 'stool' }, { kind: 'net', wide: 1.5, long: 0.9 }], hands: { L: holding(hand([0.11 * g, y, 0.39 * g], [-0.5, 0.1, 0.9], [-0.4, -0.3, -0.7], 0.7, [0.55, -0.9, -0.4]), 0.004, 'pinch'), R: holding(hand([(-0.07 - 0.1 * pull) * g, y + 0.11 * pull * g, (0.4 + 0.02 * pull) * g], [0.6, 0.05, 0.75], [0.4, -0.4, -0.6], [0.4, 0.75, 1, 1.2, 1.3], [-0.55, -0.9, -0.4]), 0.002, 'pinch') } };
  },
  /** Still seated: both arms up, there it goes; evil: a hand points, the head stays high */
  shout(p, t, good) {
    const o = doing('sit', p, t, good), { g, s, ear } = of(p), k = smooth(0, 0.35, t), c = sin(t * 9) * 0.03 * smooth(3, 1.5, t); o.lean = good ? 0.02 : 0;
    const to = trunk(p, o), up = (q) => fixed(to, [q * (ear + 0.08 * g), s + (0.12 + c) * g, 0.2 * g], [q * 0.3, 0.9, 0.4], [-q * 0.4, 0, 0.9], 0.15, [q, -0.8, -0.2]);
    return { ...o, talk: good ? 0.8 : 0.4, nod: good ? -0.05 : -0.1, mood: good ? 'delight' : 'smirk', hands: good ? { L: blend(o.hands.L, up(1), k), R: blend(o.hands.R, up(-1), k) } : { L: o.hands.L, R: blend(o.hands.R, fixed(to, [-0.14 * g, s - 0.12 * g, 0.46 * g], [0.05, 0.05, 1], [0.4, -0.9, 0], [0.4, 0.05, 1.3, 1.4, 1.4], [-1, -0.6, 0]), k) } };
  },
  /** Seated, wide gestures: it was as big as this */
  tell(p, t, good) {
    const o = doing('sit', p, t, good), { g, s } = of(p), c = (t / 5.5) % 1, wide = there(c, 0.12, 0.3, 0.45, 0.6), high = there(c, 0.6, 0.72, 0.85, 0.97), e = good ? 1 : 0.55, o2 = { ...o, lean: 0.06 + 0.1 * wide * e, twist: 0.12 * sin(t * 0.7) }, chest = trunk(p, o2), base = (q) => fixed(chest, [q * 0.15 * g, s - 0.24 * g, 0.28 * g], [-q * 0.1, 0.4, 1], [-q * 0.5, 0.8, 0], 0.3, [q, -0.7, -0.3]);
    // Seated: all is measured from the chest. One hand goes up beside the head, not before the face
    const to = (q) => fixed(chest, [q * (0.15 + 0.22 * wide * e + (q < 0 ? 0.16 * high : 0)) * g, s - (0.24 - 0.12 * wide - (q < 0 ? 0.3 * high * e : 0)) * g, 0.29 * g], [q * 0.1, 0.5 + 0.6 * high, 0.8], [-q * 0.9, 0.3, 0.1], 0.22, [q, -0.7, -0.3]);
    return { ...o2, talk: 0.75, mood: good ? (high > 0.3 ? 'delight' : 'smile') : 'half', hands: { L: blend(base(1), to(1), min(1, wide + high)), R: blend(base(-1), to(-1), min(1, wide + high)) } };
  },
  /** Seated: a draught from the mug after so many words */
  sip(p, t, good) {
    const o = doing('sit', p, t, good), { g } = of(p), H = p.joints.head.at, top = p.height - H[1], k = there(t, 0.9, 1.7, 2.7, 3.5); o.lean = lerp(o.lean, 0.02, k);
    const to = trunk(p, o), rest = grasp(-1, [-0.12 * g, o.hands.R.p.y + 0.09 * g, 0.27 * g], [0, 1, 0.05], [0.95, 0, -0.3]), lip = grasp(-1, to([-0.012 * g, H[1] - 0.035 * g, H[2] + top * 0.62 + 0.085 * g]), [0.1, 1, -0.5], [0.75, 0.1, -0.65], [-1, -0.7, 0]);
    return { ...o, nod: -0.12 * k, mood: good ? 'content' : 'half', things: [{ kind: 'stool' }, { kind: 'mug', hand: 'R' }], hands: { L: o.hands.L, R: blend(rest, lip, k) } };
  },
  /** At the anvil: the sparks fly when the hammer meets the iron */
  forge(p, t, good) {
    const o = doing('hammer', p, t, good), { g, w, s } = of(p), hit = (((t - 0.76) % 1) + 1) % 1, at = o.at.z, up = smooth(w, s, o.hands.R.p.y);
    o.hands.R.p.add(V(-0.13 * g * up, -0.17 * g * up, 0.02 * g * up)); // the hammer rises beside the shoulder, not before the face
    return { ...o, at: V(0, w - 0.05 * g, at), mood: good ? 'work' : 'stern', things: [...o.things, { kind: 'anvil', z: at, tall: w - 0.14 * g }, { kind: 'sparks', z: at, tall: w - 0.12 * g, draw: hit }] };
  },
  /** Sleeps standing: the head sinks, he sways, and with a start he stands straight again */
  doze(p, t) {
    const { g } = of(p), u = t % 7, k = smooth(0, 4.6, u) * (1 - smooth(5.6, 5.9, u));
    return { feet: stance(g), nod: 0.55 * k, lean: 0.16 * k, crouch: 0.03 * g * k, shift: 0.02 * g * sin(t * 0.9), tilt: 0.12 * k, mood: 'content', shut: 1, hands: { L: low(p, 1), R: low(p, -1) } };
  },
  /** Arms around the chest, trembling, from one foot to the other */
  freeze(p, t) {
    const { g, w, s } = of(p), c = 0.006 * sin(t * 31), y = w + 0.62 * (s - w), one = (q, dz) => hand([-q * 0.1 * g + c, y + 0.03 * q * g, (0.2 + dz) * g], [-q, 0.25, -0.1], [0, 0, -1], 0.35, [q, -0.7, 0.2]);
    return { feet: stance(g), lean: 0.12, crouch: 0.05 * g, shift: 0.025 * g * sin(t * 3.2), nod: 0.12, mood: 'worry', hands: { L: one(1, 0), R: one(-1, 0.03) } };
  },
  /** Before an easel: dabs at the canvas, then leans back and looks past it */
  paint(p, t, good) {
    const { g, w, s } = of(p), look = there(t % 7, 4.2, 4.9, 6.3, 6.9), c = sin(t * 5) * 0.03 * (1 - look), k = smooth(0, 0.5, t), o = { lean: 0.07 * (1 - look) - 0.05 * look, tilt: 0.14 * look };
    return { ...o, feet: stance(g), at: V(0.5 * look * g, s - (0.1 - 0.15 * look) * g, (0.7 + 2 * look) * g), mood: good ? 'work' : 'stern', hands: { R: blend(low(p, -1), holding(hand([(-0.1 + c * 1.6) * g, s + (-0.1 + c - 0.12 * look) * g, (0.42 - 0.12 * look) * g], [0.1, 0.25, 1], [0.7, -0.3, 0.2], 0.7, [-1, -0.6, -0.3]), 0.004, 'pinch'), k), L: hand([0.17 * g, w + 0.1 * g, 0.24 * g], [-0.5, 0.1, 0.8], [0, 1, 0.1], 0.3, [1, -0.5, -0.4]) } };
  },
  /** Hand above the eyes, turning far to both sides, on the toes now and then: somebody looks for the others */
  search(p, t, good) {
    const { g } = of(p), H = p.joints.head.at, top = p.height - H[1], side = sin(t * 1.5), up = smooth(0.6, 1, abs(side)), o = { lean: 0.14 * (1 - up), crouch: 0.05 * g * (1 - up), twist: 0.5 * side }, to = trunk(p, o), k = smooth(0, 0.4, t);
    return { ...o, feet: stance(g), nod: 0.04, at: V(1.6 * side, p.height * 0.75, 1.8), mood: good ? 'listen' : 'stern', hands: { R: blend(low(p, -1), fixed(to, [-0.36 * top, H[1] + 0.66 * top, H[2] + 0.74 * top], [1, 0.1, 0.12], [0, -1, 0.1], 0.1, [-1, -0.3, 0.1]), k), L: hip(p, 1) } };
  },
  /** Both hands at the cheeks; evil: the arms behind the back, the chin up */
  marvel(p, t, good) {
    const { g } = of(p), H = p.joints.head.at, top = p.height - H[1], hop = good ? abs(sin(t * 5)) * smooth(2.5, 1.2, t % 5) : 0, o = { lean: 0.05, crouch: 0.02 * g * (1 - hop) }, to = trunk(p, o), k = smooth(0, 0.5, t), one = (q) => blend(low(p, q), fixed(to, [q * (0.5 * top + 0.012 * g), H[1] + 0.04 * top, H[2] + 0.42 * top], [q * 0.05, 1, -0.15], [-q, 0, -0.35], 0.25, [q, -1, 0.2]), k);
    return good ? { ...o, feet: stance(g), mood: 'delight', hands: { L: one(1), R: one(-1) } } : { feet: stance(g), nod: -0.08, mood: 'half', hands: { L: back(p, 1), R: back(p, -1) } };
  },
};
