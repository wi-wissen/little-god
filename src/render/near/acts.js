// What a near person plays for an action of the crowd (views/people.js actionOf), as options for human.pose(). The person stands at the
// origin and faces +z; the caller moves the picture. Movements come from folk/scene/doing.js.

import { smooth, V } from '../models/folk/scene/clay.js';
import { doing, DOINGS, LOOP, SLOW } from '../models/folk/scene/doing.js';
import { GESTURES, yielding } from './gestures.js';
import { stroll } from './gait.js';
import { lanternArm } from './lanterns.js';
import { stand } from '../models/folk/scene/human.js';

const { abs, exp, floor, max, min, PI, sin } = Math, TAU = 2 * PI;
/** Made here, because it knows the person. */
const OWN = { idle };
/** Action of the crowd → movements that show it, the best first. What has none keeps the citizen in the crowd. */
export const WAYS = { idle: ['idle'], walk: ['walk'], march: ['march', 'walk'], run: ['run'], flee: ['flee'], talk: ['talk'], wave: ['wave'], cheer: ['cheer'], work: ['hammer'], sit: ['sit'], pray: ['pray'], dance: ['dance'], harvest: ['harvest'], chop: ['chop'], mine: ['mine'], sleep: ['sleep'], fight: ['fight'], shoot: ['shoot'], cower: ['cower'], held: ['held'], fly: ['fly'], dead: ['dead'], yield: ['yield'], search: ['search'], doze: ['doze'], freeze: ['freeze'], scold: ['scold'], paint: ['paint'] };
export const known = (name) => !!OWN[name] || Object.hasOwn(GESTURES, name) || DOINGS.includes(name);

/** @param {string} action @param {boolean} loaded @param {{ act?: string }} p @param {boolean} good @returns {string | null} */
export function playOf(action, loaded, p, good) {
  if (loaded) { const name = action === 'walk' ? 'carry' : 'hold'; return known(name) ? name : null; }
  // Before an evil god people bow instead of crouching
  if (action === 'cower' && p.act === 'kneel' && !good) return 'bow';
  if (action === 'sit' && p.anim === 'eat') return 'eat';
  return WAYS[action]?.find(known) ?? null;
}
export const GAITS = new Set(['walk', 'carry', 'run', 'flee', 'march']);
/** Seconds of a cycle in doing.js, only to step in time with the crowd; the crowd has its left foot in front at a quarter of its turn. */
const CYCLE = { carry: 1.12 }, FRONT = 0.25;
/** Metres per second of a gait at the height of the person. */
export function pace(name, p) { p.paces ??= {}; return p.paces[name] ??= max(0.2, doing(name, p, 2).pos[1] / 2); }
/** Metres after which the feet stand like those of the crowd at a share of its turn; step: length of a step of this gait (gait.js) */
export const stepOf = (name, p, turn, step = 1) => (((turn - FRONT) % 1) + 1) % 1 * (CYCLE[name] ?? 1.02) * pace(name, p) * step;
export const turnOf = (name, p, way, step = 1) => (way / pace(name, p) / step / (CYCLE[name] ?? 1.02) + FRONT) % 1;

/**
 * @param {string} name from playOf() @param {any} p person of createHuman
 * @param {{ t: number, since: number, way: number, seed: number, k?: number, good: boolean, child: boolean, hand: boolean, mood: number, gait?: import('./gait.js').Gait | null, lantern?: number }} s
 *   t: seconds; since: seconds in this act; way: metres walked; seed 0 … 1; k: phase in the crowd; hand: a hand to look at is near; mood 0 … 100; gait: of this citizen, for `walk`; lantern: 0 … 1 how far one is raised
 */
export function play(name, p, s) {
  const gait = name === 'walk' ? s.gait : null, walked = s.way / (GAITS.has(name) ? pace(name, p) * (gait?.step ?? 1) : 1), turn = (walked / 1.02) % 1;
  const o = Object.hasOwn(GESTURES, name) ? GESTURES[name](p, name === 'yield' ? Math.max(0, yielding(s.since, s.k ?? 0)) : s.since, s.good) : OWN[name] ? OWN[name](p, s, name) : GAITS.has(name) ? onSpot(doing(name, p, walked)) : doing(name, p, name === 'bow' ? s.since : name in LOOP ? s.t + (s.k ?? 0) / LOOP[name] : s.t + s.seed * 9, s.good);
  if (gait) stroll(o, p, gait, turn);
  o.mood = moodOf(name, o.mood, s);
  if (p.build && o.hands && !o.grip && !KEPT.has(name)) for (const q of [1, -1]) aroundBelly(o.hands[q > 0 ? 'L' : 'R'], q, p);
  if (s.lantern && (name === 'walk' || name === 'idle')) lanternArm(o, p, { good: s.good, turn: name === 'walk' ? turn : 0, stage: s.child ? 'child' : 'adult', k: s.lantern });
  return o;
}

/** The movements were made for slim people: with broad ones a hand in front of the body keeps off it and the elbow goes outwards. slides: this hand can only go along a rope. */
export function aroundBelly(h, q, { build: [wide, fore], waist, height }) {
  if (!h || h.p.z < 0 || h.p.y < waist - 0.2 || h.p.y > height * 0.86) return;
  const x = h.p.x / (wide + 0.09), z = h.p.z / (fore + 0.09), r = Math.hypot(x, z); if (r < 1.25) h.pole = h.pole.clone().normalize().add({ x: q * 0.9, y: 0, z: 0 });
  if (r >= 1) return; if (h.slides) { h.p = h.p.clone(); h.p.z = fore + 0.09; return; } if (h.p.z < 0.12) { h.p = h.p.clone(); h.p.x = q * (wide + 0.05); return; } const nx = q * max(q * x, 0.3), nz = Math.sqrt(max(0, 1 - nx * nx)); h.p = h.p.clone(); h.p.x = nx * (wide + 0.09); h.p.z = max(h.p.z, nz * (fore + 0.09));
}

/** Seconds from one act into another */
export const turnOver = (from, to) => max(0.35, SLOW[from] ?? 0, SLOW[to] ?? 0);

/** A gait without its way. */
function onSpot(o) { const z = o.pos[1]; o.pos = [0, 0]; for (const k of ['L', 'R']) { o.feet[k].p[2] -= z; o.hands[k].p.z -= z; } if (o.grip) o.grip.z -= z; return o; }

const chance = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
/** Faces that nobody wears out of politeness */
const KEPT = new Set(['flee', 'cower', 'held', 'fly', 'sleep', 'dead', 'fight', 'shoot', 'hammer', 'harvest', 'chop', 'mine', 'yield', 'doze', 'freeze']);
const COLD = { smile: 'cold', hearty: 'smirk', laugh: 'smirk', delight: 'half', listen: 'half', calm: 'cold', content: 'cold', worry: 'stern' };
function moodOf(name, mood, { t, since, seed, good, hand, mood: joy }) {
  if (KEPT.has(name)) return mood;
  const slot = floor(t / 6 + seed * 7), dice = chance(slot + seed * 31);
  if (good) {
    if (name === 'idle' || name === 'walk') { if (hand) return since < 1.1 || dice > 0.75 ? 'hearty' : 'smile'; return joy < 35 ? 'worry' : dice > 0.72 ? 'smile' : dice > 0.6 ? 'listen' : 'calm'; }
    return mood ?? 'calm';
  }
  // First a measuring look with one brow up, then the cool face again
  if (hand && since % 7 < 2.2) return 'half';
  if (name === 'bow') return since < 1.2 ? 'half' : 'cold';
  if (mood && name !== 'idle' && !GAITS.has(name)) return COLD[mood] ?? mood;
  return dice > 0.8 ? 'half' : dice > 0.65 ? 'smirk' : dice > 0.55 ? 'stern' : 'cold';
}

/** Left and right changed over. */
function mirror(o) {
  const v = (a) => (a ? V(-a.x, a.y, a.z) : a), h = (x) => (x ? { ...x, p: v(x.p), f: v(x.f), n: v(x.n), pole: v(x.pole) } : x), f = (x) => (x ? { ...x, p: [-x.p[0], x.p[1], x.p[2]], yaw: -(x.yaw ?? 0) } : x);
  return { ...o, shift: -(o.shift ?? 0), side: -(o.side ?? 0), twist: -(o.twist ?? 0), tilt: -(o.tilt ?? 0), hands: { L: h(o.hands.R), R: h(o.hands.L) }, feet: { L: f(o.feet.R), R: f(o.feet.L) } };
}
const at = (p, n) => p.joints[n].at;
const hand = (a, f, n, curl, pole) => ({ p: V(...a), f: V(...f), n: V(...n), curl, pole: V(...pole) });
/** Arms at rest beside the body; swing in metres to the front */
const low = (p, q, swing = 0) => { const g = p.height / 1.68, w = p.waist; return hand([q * 0.24 * g, w - 0.22 * g + abs(swing) * 0.12, 0.05 * g + swing], [q * 0.08, -1, 0.2 + swing], [-q, 0, 0.1], 0.38, [q * 0.5, 0, -1]); };
const lay = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { p: a.p.clone().lerp(b.p, k), f: a.f.clone().lerp(b.f, k), n: a.n.clone().lerp(b.n, k), curl: typeof a.curl === 'number' && typeof b.curl === 'number' ? a.curl + (b.curl - a.curl) * k : k < 0.5 ? a.curl : b.curl, pole: a.pole.clone().lerp(b.pole, k), spread: (a.spread ?? 0) * (1 - k) + (b.spread ?? 0) * k, hold: k < 0.5 ? a.hold : b.hold });

/** Nobody stands stiff: two ways to stand, the weight goes from leg to leg, now and then a hand smoothes the hair. */
function idle(p, { t, seed, good, child }) {
  const g = p.height / 1.68, T = t + seed * 40, long = 11 + 5 * seed, n = floor(T / long), x = (T / long - n) * long, a = stance(n - 1), b = stance(n), k = smooth(0, 1.1, x), o = mix(a, b, k);
  o.shift += 0.011 * g * sin(T * 0.55) + 0.004 * sin(T * 1.3); o.side += 0.012 * sin(T * 0.42 + 1); o.twist += 0.05 * sin(T * 0.31 + 2); o.tilt += 0.025 * sin(T * 0.37);
  if (child && good) { o.twist += 0.13 * sin(T * 1.1); o.lean = 0.02 + 0.03 * sin(T * 0.9); }
  // Smooth the hair or, when evil, only touch the chin
  if (chance(n * 3 + seed * 17) > 0.45) {
    const on = smooth(4, 4.9, x) * smooth(8.2, 7.3, x), stroke = smooth(5, 7, x), [, hy, hz] = at(p, 'head'), top = p.height - hy, wide = child ? 0.78 : 0.66;
    if (on > 0) { o.hands.R = lay(o.hands.R, good ? hand([-wide * top, hy + top * (0.62 - 0.4 * stroke), hz + top * (0.32 - 0.5 * stroke)], [0.25, 0.75, -0.45], [0.95, 0, -0.2], 0.3, [-1, -0.8, 0.2]) : hand([-0.015 * g, hy - 0.05 * g, hz + top * 0.6], [0.5, 0.75, -0.1], [0.3, 0.1, -1], 0.55, [-0.7, -1, 0.1]), on); if (good) o.hands.R.p.x -= 0.17 * g * sin(PI * on); o.tilt -= 0.06 * on; } // around the face, not across it
  }
  return o;
  function stance(i) {
    const o1 = { lean: 0, side: 0, ...stand('', p, good ? 1 : 0) };
    if (chance(i * 5 + seed * 13) > 0.55) o1.hands = { L: low(p, 1), R: low(p, -1) };
    return chance(i * 9 + seed * 5) > 0.5 ? mirror(o1) : { ...o1, hands: { ...o1.hands } };
  }
}

const NUMBERS = ['crouch', 'shift', 'lean', 'side', 'twist', 'nod', 'tilt', 'shrug', 'talk'];
/** Between two sets of options; everything but numbers, hands and feet comes from the second. */
export function mix(a, b, k) {
  const o = { ...b, hands: {}, feet: {} }, f = (x, y) => x + (y - x) * k;
  for (const n of NUMBERS) o[n] = f(a[n] ?? 0, b[n] ?? 0);
  o.knees = f(a.knees ?? 0.12, b.knees ?? 0.12);
  const [x0, z0] = a.pos ?? [0, 0], [x1, z1] = b.pos ?? [0, 0]; o.pos = [f(x0, x1), f(z0, z1)]; if (a.yaw || b.yaw) o.yaw = f(a.yaw ?? 0, b.yaw ?? 0);
  // Tipped over: the shortest way round, the hips stay as high as they were
  if (a.lie || b.lie) { const h = (l) => l ?? { a: 0, y: null }, p = h(a.lie), q = h(b.lie), turn = (((q.a - p.a) % TAU) + TAU + PI) % TAU - PI; o.lie = { a: q.a - turn * (1 - k), y: f(p.y ?? q.y, q.y ?? p.y), k: f(a.lie ? a.lie.k ?? 1 : 0, b.lie ? 1 : 0) }; }
  for (const s of ['L', 'R']) {
    o.hands[s] = a.hands?.[s] && b.hands?.[s] ? lay(a.hands[s], b.hands[s], k) : b.hands?.[s];
    const p = a.feet?.[s], q = b.feet?.[s];
    // The foot is lifted on its way to another place
    o.feet[s] = p && q ? { p: [f(p.p[0], q.p[0]), f(p.p[1], q.p[1]) + 0.35 * min(0.12, Math.hypot(p.p[0] - q.p[0], p.p[2] - q.p[2])) * sin(PI * min(1, max(0, k))), f(p.p[2], q.p[2])], pitch: f(p.pitch ?? 0, q.pitch ?? 0), yaw: f(p.yaw ?? 0, q.yaw ?? 0) } : q;
  }
  return o;
}
export const ease = (dt, speed) => 1 - exp(-dt * speed);
