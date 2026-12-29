// What Flaum and Ruß do and where they hover beside the hand. Pure maths, no Three.js: views/advisors.js draws it, tests check it.
// Space of a figure: metres, feet at the origin, facing +z, its left at +x. L is the left hand.

const { abs, cos, exp, max, min, sin, sign } = Math, clamp = (x, a, b) => min(b, max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
export const ADVISORS = ['flaum', 'russ'];

const h = (p, f, n, curl, pole = [0, -1, -0.3]) => ({ p, f, n, curl: Array.isArray(curl) ? curl : [curl * 0.5, ...[0.8, 0.94, 1.08, 1.22].map((k) => curl * k)], pole });
const RELAXED = { L: h([0.36, 1.0, 0.16], [0.75, -0.25, 0.5], [0.1, -0.9, 0.3], 0.3, [0.5, -1, -0.6]), R: h([-0.36, 1.04, 0.14], [-0.8, -0.1, 0.5], [-0.1, -0.9, 0.3], 0.35, [-0.5, -1, -0.6]) };
const CROSSED = { L: h([-0.13, 1.17, 0.215], [-0.93, 0.1, -0.2], [0.1, -0.3, -0.95], 0.4, [0.8, -0.8, 0.3]), R: h([0.13, 1.115, 0.2], [0.93, 0.15, -0.2], [-0.1, -0.3, -0.95], 0.45, [-0.8, -0.8, 0.3]) };
/** Hands, trunk, mood and glance (radians beyond the head: aside, up below 0) by tone; quiet: while the other one speaks. The drawn sheet raw/berater/set-advisors.webp gave them. */
export const STANCES = {
  flaum: {
    quiet: { hands: RELAXED, mood: 'listen' },
    calm: { hands: { L: h([0.33, 1.08, 0.24], [0.55, 0.1, 0.8], [0, 0.95, 0.1], 0.3, [0.5, -1, -0.3]), R: h([-0.30, 1.36, 0.2], [0.05, 1, 0.1], [0.1, 0, 1], [1.1, 0.02, 1.5, 1.6, 1.6], [-0.7, -1, 0]) }, mood: 'sweet', tilt: 0.1 },
    happy: { hands: { L: h([0.035, 1.27, 0.25], [-0.25, 0.95, 0.1], [-1, -0.2, 0], 0.5, [0.8, -1, 0.1]), R: h([-0.035, 1.25, 0.25], [0.25, 0.95, 0.1], [1, 0.2, 0], 0.5, [-0.8, -1, 0.1]) }, mood: 'beam', tilt: 0.12, glance: [0.12, -0.24] },
    against: { hands: { L: RELAXED.L, R: h([-0.36, 1.24, 0.28], [-0.55, 0.6, 0.6], [0.2, 0.7, 0.7], 0.12, [-0.8, -1, 0]) }, mood: 'object' },
    worried: { hands: { L: h([-0.1, 1.09, 0.22], [-1, 0.1, 0.05], [0, 0.4, -0.9], 0.4, [0.8, -1, 0.1]), R: h([-0.072, 1.315, 0.29], [0.32, 0.94, -0.06], [0.75, 0.1, -0.65], 0.6, [-0.5, -1, 0.3]) }, mood: 'fret', tilt: -0.12, lean: 0.06, glance: [0.16, -0.2] },
    /** The thread is lost: a seed flies by */
    away: { hands: { L: h([0.42, 1.36, 0.26], [0.75, 0.6, 0.35], [0, 0.6, 0.8], [0.5, 0.15, 0.4, 0.6, 0.7], [0.5, -1, -0.3]), R: RELAXED.R }, mood: 'content', tilt: 0.2 },
  },
  russ: {
    quiet: { hands: CROSSED, mood: 'half', tilt: 0.08 },
    calm: { hands: CROSSED, mood: 'wry', tilt: -0.08 },
    happy: { hands: { L: h([0.19, 1.0, 0.1], [-0.75, -0.35, 0.5], [-0.75, 0, -0.5], 0.5, [1, 0.1, -0.5]), R: h([-0.19, 1.0, 0.1], [0.75, -0.35, 0.5], [0.75, 0, -0.5], 0.5, [-1, 0.1, -0.5]) }, mood: 'glee', lean: -0.06 },
    against: { hands: { L: h([0.19, 1.0, 0.1], [-0.75, -0.35, 0.5], [-0.75, 0, -0.5], 0.5, [1, 0.1, -0.5]), R: h([-0.34, 1.26, 0.26], [-0.6, 0.35, 0.7], [0.1, 0.9, 0.3], 0.25, [-0.7, -1, 0]) }, mood: 'bristle', tilt: -0.12, lean: 0.07 },
    worried: { hands: { L: CROSSED.L, R: h([-0.058, 1.315, 0.29], [0.32, 0.94, -0.06], [0.75, 0.1, -0.65], 0.6, [-0.5, -1, 0.3]) }, mood: 'fret', tilt: 0.12, glance: [0.16, -0.2] },
  },
};
/** Sitting on nothing beside the creature: ankles and toes. Flaum's legs lie to one side under the gown, Ruß has one drawn up and lets the other one swing. */
const SEAT = {
  flaum: (t) => ({ L: { p: [0.1, 0.47 + 0.02 * sin(t * 1.3), 0.41 + 0.03 * sin(t * 1.3)], pitch: 0.5 }, R: { p: [-0.02, 0.45 + 0.02 * sin(t * 1.3 + 1.6), 0.38 + 0.03 * sin(t * 1.3 + 1.6)], pitch: 0.65 } }),
  russ: (t) => ({ L: { p: [0.13, 0.42, 0.3 + 0.07 * sin(t * 2.4)], pitch: 0.5 }, R: { p: [-0.1, 0.66, 0.3], pitch: 0.15 } }),
};
export const seatOf = (name, t) => SEAT[name](t);
/** Flight: ankles and toes. Flaum lies on the air with her gown trailing, Ruß treads it. */
const LEGS = {
  flaum: (t) => ({ L: { p: [0.07, 0.14 + 0.02 * sin(t * 1.1), -0.16], pitch: 0.95 }, R: { p: [-0.07, 0.2 + 0.02 * sin(t * 1.1 + 1.4), -0.24], pitch: 1.1 } }),
  russ: (t) => ({ L: { p: [0.12, 0.12 + 0.03 * sin(t * 2.6), -0.02], pitch: 0.5 }, R: { p: [-0.14, 0.33 + 0.03 * sin(t * 2.6 + 2), -0.14], pitch: 0.8 } }),
};
/** Share of the way to a new posture per second: Flaum is slow, Ruß quick */
export const PACE = { flaum: 2.6, russ: 11 };

/** Is Flaum losing the thread? Seconds since she began to speak. Never in the first words, about two of nine seconds. */
export const adrift = (since) => since > 3.2 && (since - 3.2) % 9 < 2.4;
/** Whom one looks at. @returns {'hand' | 'other' | 'viewer' | 'away'} */
export function gazeOf(name, who, t) {
  if (who === name) { if (name === 'flaum' && adrift(t)) return 'away'; const k = (t * (name === 'russ' ? 0.42 : 0.2)) % 1; return k < 0.55 ? 'viewer' : k < 0.8 ? 'hand' : 'other'; }
  if (who) return (t * 0.13) % 1 < 0.78 ? 'other' : 'hand'; return 'hand';
}
export const stanceOf = (name, who, tone, since) => STANCES[name][who !== name ? 'quiet' : name === 'flaum' && adrift(since) ? 'away' : STANCES[name][tone] ? tone : 'calm'];
export const legsOf = (name, t) => LEGS[name](t);

const VECTORS = ['p', 'f', 'n', 'pole'], copy = (o) => ({ L: { ...o.L }, R: { ...o.R } });
/** Postures that flow into each other. @returns step(stance, dt) → { hands, lean, tilt } */
export function posture(name) {
  let now = null;
  return (stance, dt) => {
    const k = now ? 1 - exp(-dt * PACE[name]) : 1; now ??= { hands: copy(stance.hands), lean: 0, tilt: 0, glance: [0, 0] };
    for (const s of ['L', 'R']) { const a = now.hands[s], b = stance.hands[s]; for (const v of VECTORS) a[v] = a[v].map((x, i) => lerp(x, b[v][i], k)); a.curl = a.curl.map((x, i) => lerp(x, b.curl[i], k)); }
    now.lean = lerp(now.lean, stance.lean ?? 0, k); now.tilt = lerp(now.tilt, stance.tilt ?? 0, k); now.glance = now.glance.map((x, i) => lerp(x, stance.glance?.[i] ?? 0, k)); return now;
  };
}

// ---- with the creature

/** Height of a helper beside a creature of that size, metres: small beside the small one, still to be seen beside the big one */
export const helperTall = (size) => 0.8 + 0.18 * size;
/** Who sits on which side of it: Flaum at its right shoulder, Ruß at its left one */
export const SHOULDER = { flaum: 'R', russ: 'L' };
/** Who helps. @param {string | undefined} helper of the creature @returns {string[]} */
export const helpersOf = (helper) => (helper === 'both' ? ADVISORS : ADVISORS.filter((n) => n === helper));
/** Two that never agree: pause between two quarrels, length of one remark, remarks in one quarrel. They only gesture, nobody hears a word. */
export const QUARREL = { pause: 16, each: 2.3, lines: [['flaum', 'calm'], ['russ', 'against'], ['flaum', 'against'], ['russ', 'happy'], ['flaum', 'worried']] };
/** Who makes which gesture t seconds after both have sat down. @returns {{ who: string, tone: string, since: number }} who: '' while both are quiet */
export function quarrel(t) {
  const { pause, each, lines } = QUARREL, u = t % (pause + each * lines.length) - pause; if (u < 0) return { who: '', tone: '', since: 0 };
  const i = min(lines.length - 1, Math.floor(u / each)); return { who: lines[i][0], tone: lines[i][1], since: u - i * each };
}
/** One remark to the creature lasts so long, seconds */
export const REMARK = 4.5;

/** At the hand, follow the short edge of the screen. The speaker draws 10% closer.
 * Keep the compact phone layout and the independent world scale at the shoulder. */
export function tall(w, height) {
  const edge = min(w, height);
  return edge < 520 ? clamp(edge * 0.27, 80, 110) : max(110, edge * 0.2);
}
/** Who speaks comes a little nearer: larger by this share */
export const NEARER = 0.1;
/**
 * Middle of each figure on the screen, in pixels from the top left. They keep out of the circle around the hand (and what is below it) and inside the
 * picture; where there is no room beside it, they go above it, else below.
 * @param {{ w: number, h: number, size: number, hand: { x: number, y: number, r: number }, top?: number, bottom?: number }} o top, bottom: strips that belong to the panels
 * @returns {{ x: number, y: number }[]} Flaum (left), Ruß (right)
 */
export function placesFor({ w, h: height, size, hand, top = 0, bottom = 0 }) {
  const half = size * 0.42, tallHalf = size * 0.62, x0 = half + 6, x1 = w - half - 6, y0 = top + tallHalf, y1 = max(y0, height - bottom - tallHalf), r = min(hand.r, min(w, height) * 0.36);
  const cx = clamp(hand.x, 0, w), cy = clamp(hand.y, 0, height), off = r + half + 8, up = cy - r - tallHalf - 8, down = cy + r + tallHalf + 8, out = [];
  for (const side of [-1, 1]) {
    const beside = clamp(cy - size * 0.25, y0, y1); let best = null, most = -Infinity;
    for (const [x, y] of [[cx + side * off, beside], [cx + side * size * 0.5, up], [cx + side * size * 0.5, down], [cx + side * (off + size), beside], [cx - side * (off + size), beside], [cx - side * off, beside], [cx - side * size * 0.5, up], [cx - side * size * 0.5, down]]) {
      const p = { x: clamp(x, x0, x1), y: clamp(y, y0, y1) }, free = max(abs(p.x - hand.x) - half, abs(p.y - hand.y) - tallHalf) - r, apart = out.length ? Math.hypot(p.x - out[0].x, p.y - out[0].y) - size * 0.8 : 0, worst = min(free, apart, 0);
      if (worst > most) { most = worst; best = p; } if (worst >= 0) break;
    }
    out.push(best);
  }
  return out;
}
/**
 * Strips at the top and the bottom that belong to the panels, in pixels. The talk lies at the top on phones, else at the bottom.
 * @param {{ top: number, bottom: number } | null} box the panel with the talk @param {number} size of a figure, for which there is always room
 */
export function strips(box, height, size) {
  const above = min(height * 0.12, 84), free = max(0, height - size * 1.9); if (!box) return { top: min(above, free), bottom: min(height * 0.1, 80, free / 2) };
  return box.top + box.bottom < height ? { top: min(max(above, box.bottom + 6), free), bottom: 0 } : { top: min(above, free / 3), bottom: min(height - box.top + 6, free) };
}
/** Drift around the place, in shares of the height. Flaum sways like a seed, Ruß flickers. */
export const drift = (name, t) => (name === 'flaum' ? { x: 0.05 * sin(t * 0.55) + 0.02 * sin(t * 1.3), y: 0.06 * sin(t * 0.8), roll: 0.07 * sin(t * 0.55 + 0.6) } : { x: 0.025 * sin(t * 2.3) + 0.015 * sin(t * 5.1), y: 0.035 * sin(t * 3.1), roll: 0.03 * sin(t * 2.3) + 0.012 * cos(t * 7) });
/** Do they show at all, and how fast: seconds of drifting in, staying after the last word, fading out */
export const TIMES = { come: { flaum: 1.3, russ: 0.45 }, stay: 1.4, go: 0.9 };
/** Turn that faces a point at (dx, dy) pixels while the figure itself is `size` high: [yaw, pitch] */
export const turnTo = (dx, dy, size) => [clamp(dx / (size * 1.6), -1, 1) * 0.95, clamp(dy / (size * 2.2), -1, 1) * 0.42];
/** Whole body: faces a little inwards to the hand */
export const facing = (dx) => clamp(sign(dx) * 0.32, -0.4, 0.4);
/** Somebody who lags behind is pushed out of the circle of the hand, sideways. @returns {[number, number]} */
export function keepOff(p, hand, half, w) {
  const dx = p.x - hand.x, dy = p.y - hand.y, d = Math.hypot(dx, dy), r = min(hand.r, w * 0.36) + half * 0.7; if (d >= r) return [p.x, p.y];
  const x = hand.x + (sign(dx) || 1) * Math.sqrt(max(0, r * r - dy * dy)); return x > half && x < w - half ? [x, p.y] : [p.x, hand.y + (sign(dy) || -1) * Math.sqrt(max(0, r * r - dx * dx))];
}
