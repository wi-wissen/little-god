// How somebody walks: by age and by temper, the same for a whole life; the mood and the god over the place change a little of it.
// The feet never slide: a step gets shorter or longer together with the number of steps. Plain numbers over the walk of folk/scene/doing.js.

const { abs, cos, PI, sin } = Math, TAU = 2 * PI, share = (n) => { const x = sin(n * 127.1 + 74.7) * 43758.5453; return x - Math.floor(x); };

/**
 * step: length of a step, lean, nod (+ down), sway of the hips to the side, bounce up and down in metres, arms: swing, crouch in metres, twist of the trunk, all but the lengths as factors or radians;
 * back: 1 one hand rests on the back
 * @typedef {{ step: number, lean: number, nod: number, sway: number, bounce: number, arms: number, crouch: number, twist: number, back: number }} Gait
 */
const of = (o = {}) => ({ step: 1, lean: 0, nod: 0, sway: 1, bounce: 0, arms: 1, crouch: 0, twist: 1, back: 0, ...o });
/** Tempers of grown-ups */
export const TEMPERS = {
  even: of(),
  brisk: of({ step: 1.05, lean: 0.045, arms: 1.35, twist: 1.2 }),
  easy: of({ step: 0.93, lean: -0.03, sway: 1.7, arms: 0.8, twist: 1.35 }),
  proud: of({ step: 1, lean: -0.055, nod: -0.07, arms: 0.75, twist: 0.7 }),
  quiet: of({ step: 0.86, lean: 0.02, nod: 0.09, sway: 0.7, arms: 0.55, twist: 0.6 }),
  merry: of({ step: 0.96, nod: -0.04, bounce: 0.014, sway: 1.3, arms: 1.25, twist: 1.3 }),
};
/** Children skip along, look about, or trot busily; old people take short steps, bent or upright */
export const CHILDREN = { skips: of({ step: 0.94, bounce: 0.026, arms: 1.35, twist: 1.5, nod: -0.05 }), looks: of({ step: 0.84, sway: 1.5, arms: 0.8, twist: 1.5 }), busy: of({ step: 0.9, lean: 0.06, arms: 1.15 }) };
export const ELDERS = { bent: of({ step: 0.68, lean: 0.14, nod: -0.1, crouch: 0.02, arms: 0.45, twist: 0.6, back: 1 }), careful: of({ step: 0.6, lean: 0.07, nod: 0.05, crouch: 0.014, arms: 0.4, sway: 1.5, twist: 0.5 }), sturdy: of({ step: 0.78, lean: 0.03, arms: 0.7, sway: 1.3 }) };
const TABLE = { child: CHILDREN, adult: TEMPERS, elder: ELDERS };

/** Name of the temper of a citizen, for life. @param {number} id @param {string} stage child, adult or elder */
export const temperOf = (id, stage) => { const names = Object.keys(TABLE[stage] ?? TEMPERS); return names[Math.floor(share(id) * names.length)]; };
/** @param {number} id @param {string} stage @param {{ good?: boolean, mood?: number, wide?: number }} [o] mood 0 … 100; wide: half width of the hips in metres (person.build): broad people rock @returns {Gait} */
export function gaitOf(id, stage, { good = true, mood = 60, wide = 0.17 } = {}) {
  const g = { ...(TABLE[stage] ?? TEMPERS)[temperOf(id, stage)] }, own = 0.95 + 0.07 * share(id * 3 + 1);
  g.step *= own; g.sway *= 1 + Math.max(0, wide - 0.17) * 5;
  if (mood < 35) { g.step *= 0.92; g.nod += 0.1; g.lean += 0.03; g.bounce = 0; g.arms *= 0.7; }
  // Under an evil god people walk formally: upright, quiet arms, no hopping. The difference between them stays, only smaller
  if (!good) { g.lean = stage === 'elder' ? g.lean * 0.6 : Math.min(0.01, g.lean * 0.4); g.nod = g.nod * 0.4 - 0.03; g.bounce = 0; g.sway = 0.4 + 0.3 * g.sway; g.arms *= 0.6; g.twist *= 0.5; }
  return g;
}

/**
 * Changes a walk on the spot (doing('walk') without its way): the caller asks doing() for the time way / (pace · step).
 * @param {any} o options of human.pose, changed @param {any} p person @param {Gait} g @param {number} turn share of the turn of the steps, 0 … 1 @returns {any} o
 */
export function stroll(o, p, g, turn) {
  const size = p.height / 1.68, a = turn * TAU, lift = g.bounce * size * (0.5 + 0.5 * cos(2 * a));
  for (const s of ['L', 'R']) { const f = o.feet[s], h = o.hands[s], q = s === 'L' ? 1 : -1; f.p[2] *= g.step; f.p[1] *= 0.55 + 0.45 * g.step; f.pitch = (f.pitch ?? 0) * (0.4 + 0.6 * g.step); h.p.z = 0.05 * size + (h.p.z - 0.05 * size) * g.arms; h.p.y -= g.crouch + 0.1 * size * g.lean; h.p.z += Math.max(0, g.lean) * 0.5 * size; h.p.x += q * 0.012 * size * Math.max(0, g.sway - 1); }
  o.lean = (o.lean ?? 0) + g.lean; o.nod = (o.nod ?? 0) + g.nod; o.twist = (o.twist ?? 0) * g.twist; o.shift = (o.shift ?? 0) * g.sway; o.side = (o.side ?? 0) * g.sway;
  // The legs would be too short for more height: who bounces sinks between the steps instead
  o.crouch = (o.crouch ?? 0) + g.crouch + g.bounce * size - lift;
  if (g.back) { const h = o.hands.L; h.p.set(0.075 * size, p.waist - 0.01 * size, -(p.build?.[1] ?? 0.12) - (0.09 - 0.25 * Math.max(0, g.lean)) * size); h.f.set(-1, -0.15, 0).normalize(); h.n.set(0, 0.1, 1).normalize(); h.curl = 0.45; h.pole.set(1, 0, -0.8); }
  return o;
}
/** For tests and tuning: how different two gaits look, as a plain number */
export const unlike = (a, b) => abs(a.step - b.step) * 4 + abs(a.lean - b.lean) * 8 + abs(a.nod - b.nod) * 4 + abs(a.bounce - b.bounce) * 30 + abs(a.arms - b.arms) + abs(a.sway - b.sway) * 0.5 + abs(a.back - b.back);
