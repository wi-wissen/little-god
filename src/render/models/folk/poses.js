// All movements of people as plain functions of time. They are sampled once into a small texture (see shader.js); the
// vertex shader only looks angles up. Angles in radians. Limbs: pitch swings forward, spread outward, twist turns the
// inner side of the arm inward, elbow and knee bend. The figure faces +z, its left side is +x.

/** Joints of an adult of 1.75 m; children use the same skeleton at a smaller scale. */
export const JOINT = { pelvis: 0.92, spine: 1.0, neck: 1.47, shoulder: [0.18, 1.41], elbow: 1.13, hip: 0.09, hipY: 0.9, knee: 0.49, ankle: 0.08 };
export const FRAMES = 32, CHANNELS = 7;
/** Children have shorter legs and arms (share of those of an adult of the same scale). */
export const SHORT = { child: { legs: 0.8, arms: 0.84 } };
const legsOf = (style) => SHORT[style]?.legs ?? 1;

const { PI, sin, cos, max, min, abs } = Math, TAU = 2 * PI, S = (t) => sin(t * TAU), C = (t) => cos(t * TAU);
const mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
/** Slow lift, sudden blow: 0 down … 1 raised. */
const blow = (t) => step(0.08, 0.6, t) * (1 - step(0.68, 0.8, t));

const rest = () => ({ y: 0, z: 0, pitch: 0, roll: 0, yaw: 0, sp: 0, sy: 0, sr: 0, hp: 0, hy: 0, hr: 0, spin: 0, aL: [0.06, 0.1, 0.1, 0.22], aR: [0.06, 0.1, 0.1, 0.22], lL: [0, 0.04, 0, 0], lR: [0, 0.04, 0, 0] });

/** Leg cycle: the knee bends while the leg swings forward, the sole stays near the ground. */
const leg = (t, amp, lift, lean = 0.04, base = 0.06) => { const p = amp * S(t) + lean, k = base + lift * max(0, C(t + 0.03)) ** 1.3; return [p, 0.03, k, (p - k) * 0.72]; };

function gait(t, g, { amp, lift, arm, elbow, lean = 0, hop = 0 }) {
  return { lL: leg(t, amp, lift), lR: leg(t + 0.5, amp, lift), aL: [-arm * S(t), 0.1 + 0.05 * g, 0.15, elbow - 0.2 * S(t)], aR: [arm * S(t), 0.1 + 0.05 * g, 0.15, elbow + 0.2 * S(t)], y: hop * abs(S(t)), sp: lean, sy: 0.14 * g * S(t), roll: 0.03 * g * C(t), hp: -lean * 0.6, hy: -0.1 * g * S(t) };
}

const loaded = (over, still) => (t, g) => ({ ...gait(t, g, still ? { amp: 0, lift: 0, arm: 0, elbow: 0.2 } : { amp: 0.36, lift: 0.55, arm: 0.2, elbow: 0.3 }), ...over(t, g) });
const LOAD = {
  bundle: (t, g) => ({ aL: [0.72, 0.12, 0.45, 0.95], aR: [0.72, 0.12, 0.45, 0.95], sp: -0.1, hp: -0.02, sr: 0.03 * g * S(t) }),
  log: (t) => ({ aR: [1.0, 0.42, 0.15, 2.15], sp: 0.06, sr: 0.07, hr: -0.1, hp: 0.02 }),
  basket: (t, g) => ({ aL: [2.45, 0.42, 0.55, 0.75], sp: -0.03, sr: 0.03 * g * S(t), hr: -0.03 * g * S(t) }),
  sack: () => ({ aR: [0.95, 0.15, 0.2, 2.25], aL: [0.95, 0.15, 0.2, 2.25], sp: 0.34, hp: -0.22 }),
};

/**
 * rate: turns per second at speed 1 · ground: the lowest point of the body rests on y = 0 · free: hands empty (own
 * stick or weapon is put away) · tool: what is in the hand · pose(t, g): t 0 … 1 loops, g 1 good, 0 evil.
 */
export const ACTIONS = {
  idle: { rate: 0.2, pose: (t, g) => g
    // Weight on the right leg, the left knee loose, the head tilted
    ? { roll: -0.06 + 0.015 * S(t), lL: [0.24, 0.2, 0.36, -0.12], lR: [-0.02, -0.05, 0, -0.02], sr: 0.12 + 0.02 * S(t), sy: 0.08 * S(t), sp: -0.02 + 0.015 * S(t * 2), hy: 0.35 * S(t), hp: -0.05 + 0.04 * S(t * 2), hr: -0.13 + 0.07 * S(t + 0.2), aL: [0.14, 0.2, 0.3, 0.5 + 0.08 * S(t)], aR: [-0.12, 0.12, 0.25, 0.42] }
    : { sp: -0.05 + 0.012 * S(t * 2), hp: 0.06, hy: 0.1 * S(t), aL: [0.32, 0.1, 0.95, 1.45], aR: [0.32, 0.1, 0.95, 1.45], lL: [0, 0.03, 0, 0], lR: [0, 0.03, 0, 0] } },
  walk: { rate: 1, pose: (t, g) => g ? { ...gait(t, 1, { amp: 0.44, lift: 0.85, arm: 0.55, elbow: 0.45, lean: 0.04, hop: 0.04 }), hr: 0.06 * S(t), sr: 0.04 * C(t), hp: -0.07 } : { ...gait(t, 0, { amp: 0.4, lift: 0.6, arm: 0.16, elbow: 0.12, lean: -0.05 }), hp: 0.08 } },
  run: { rate: 1.6, pose: (t, g) => gait(t, g, { amp: 0.85, lift: 1.5, arm: 0.95, elbow: 1.45, lean: 0.26, hop: 0.1 }) },
  carry_bundle: { rate: 1, free: 1, pose: loaded(LOAD.bundle) },
  carry_log: { rate: 1, free: 1, pose: loaded(LOAD.log) },
  carry_basket: { rate: 1, free: 1, pose: loaded(LOAD.basket) },
  carry_sack: { rate: 0.9, free: 1, pose: loaded(LOAD.sack) },
  hold_bundle: { rate: 0.3, free: 1, pose: loaded(LOAD.bundle, 1) },
  hold_log: { rate: 0.3, free: 1, pose: loaded(LOAD.log, 1) },
  hold_basket: { rate: 0.3, free: 1, pose: loaded(LOAD.basket, 1) },
  hold_sack: { rate: 0.3, free: 1, pose: loaded(LOAD.sack, 1) },
  work: { rate: 1, free: 1, tool: 'hammer', pose: (t) => { const b = blow(t); return { aR: [mix(0.75, 2.2, b), 0.12, 0.1, mix(0.35, 1.25, b)], aL: [0.75, 0.1, 0.35, 0.75], sp: mix(0.36, 0.12, b), sy: mix(0.16, -0.22, b), hp: 0.18, lL: [0.32, 0.08, 0.3, -0.02], lR: [-0.2, 0.08, 0.12, -0.32] }; } },
  harvest: { rate: 0.55, free: 1, tool: 'sickle', pose: (t) => { const s = S(t); return { aR: [0.95 + 0.12 * C(t), 0.35 - 0.55 * s, 0.35, 0.35], aL: [1.0 - 0.15 * s, 0.15, 0.3, 0.45 + 0.3 * s], sp: 0.98 + 0.05 * C(t), sy: 0.22 * s, hp: -0.35, lL: [0.62, 0.1, 0.62, 0], lR: [0.32, 0.1, 0.55, -0.23] }; } },
  chop: { rate: 0.75, free: 1, tool: 'axe', pose: (t) => { const b = blow(t); return { aR: [mix(1.0, 1.75, b), mix(-0.1, 0.55, b), 0.3, mix(0.2, 1.35, b)], aL: [mix(1.0, 1.6, b), mix(-0.12, -0.5, b), 0.5, mix(0.3, 0.75, b)], sp: mix(0.32, -0.02, b), sy: mix(0.45, -0.75, b), hy: mix(-0.3, 0.5, b), hp: 0.1, lL: [0.3, 0.16, 0.25, 0.05], lR: [-0.22, 0.16, 0.1, -0.3] }; } },
  mine: { rate: 0.7, free: 1, tool: 'pick', pose: (t) => { const b = blow(t); return { aR: [mix(0.95, 2.75, b), -0.06, 0.25, mix(0.15, 0.75, b)], aL: [mix(0.9, 2.65, b), -0.16, 0.35, mix(0.3, 0.8, b)], sp: mix(0.62, -0.14, b), hp: mix(-0.1, 0.05, b), lL: [mix(0.5, 0.28, b), 0.12, mix(0.5, 0.2, b), 0.05], lR: [-0.2, 0.12, 0.15, -0.34] }; } },
  pray: { rate: 0.16, free: 1, pose: (t, g) => { const b = step(0.35, 0.55, t) * (1 - step(0.8, 1, t));
    return g ? { lL: [0.1, 0.06, 1.67, -1.35], lR: [0.1, 0.06, 1.67, -1.35], aL: [mix(0.75, 2.3, b), mix(0.02, 0.3, b), 0.62, mix(1.75, 0.35, b)], aR: [mix(0.75, 2.3, b), mix(0.02, 0.3, b), 0.62, mix(1.75, 0.35, b)], sp: mix(0.12, -0.12, b), hp: mix(0.4, -0.35, b) }
      : { lL: [1.0, 0.08, 2.5, -1.3], lR: [1.0, 0.08, 2.5, -1.3], aL: [mix(1.6, 2.5, b), 0.12, 0, 0.2], aR: [mix(1.6, 2.5, b), 0.12, 0, 0.2], sp: mix(1.0, 0.1, b), hp: mix(0.35, -0.15, b) }; } },
  dance: { rate: 0.9, pose: (t, g) => g
    ? { y: 0.13 * abs(S(t)), yaw: 0.5 * S(t), aL: [2.3 + 0.3 * S(t * 2), 0.55 + 0.25 * S(t), 0.2, 0.55], aR: [2.3 - 0.3 * S(t * 2), 0.55 - 0.25 * S(t), 0.2, 0.55], lL: [0.75 * max(0, S(t)), 0.12, 0.95 * max(0, S(t)), 0], lR: [0.75 * max(0, -S(t)), 0.12, 0.95 * max(0, -S(t)), 0], sr: 0.16 * S(t), hr: -0.12 * S(t) }
    : { ...(() => { const b = step(0.1, 0.3, t) * (1 - step(0.6, 0.8, t)); return { aL: [mix(0.5, 2.7, b), 0.18, 0.2, mix(1.3, 0.12, b)], aR: [mix(0.5, 2.7, b), 0.18, 0.2, mix(1.3, 0.12, b)], sp: mix(0.12, -0.12, b), hp: mix(0.25, -0.25, b) }; })(), lL: leg(t, 0.16, 0.3), lR: leg(t + 0.5, 0.16, 0.3) } },
  wave: { rate: 1.1, pose: (t, g) => ({ aR: g ? [2.85, 0.3 + 0.38 * S(t), 0, 0.35] : [1.9, 0.18, 0, 0.25 + 0.06 * S(t)], aL: [0.05, 0.18, 0.2, 0.4], y: 0.05 * g * max(0, S(t)), sr: -0.07 * g, hp: -0.12 * g, hr: 0.08 * g * S(t), sp: -0.05, lL: [0.05, 0.08, 0.08, 0.02], lR: [0, 0.08, 0, 0] }) },
  cheer: { rate: 1.3, pose: (t, g) => { const u = 0.5 + 0.5 * S(t); return g
    ? { y: 0.24 * max(0, S(t)), aL: [2.7, 0.35 + 0.2 * u, 0, 0.9 - 0.8 * u], aR: [2.7, 0.35 + 0.2 * u, 0, 0.9 - 0.8 * u], sp: -0.1, hp: -0.25, lL: [0.15, 0.1, 0.55 * max(0, S(t)) + 0.08, -0.25], lR: [0, 0.1, 0.75 * max(0, S(t)), -0.35] }
    : { aR: [mix(1.9, 2.9, u), 0.1, 0, mix(1.7, 0.1, u)], aL: [0.1, 0.06, 0.1, 0.1], sp: -0.08, hp: -0.06 }; } },
  flee: { rate: 1.9, free: 1, pose: (t, g) => ({ ...gait(t, g, { amp: 0.8, lift: 1.4, arm: 0, elbow: 0, lean: 0.2, hop: 0.09 }), aL: [2.65 + 0.2 * S(t * 2), 0.35, 0, 0.45 + 0.25 * S(t * 2)], aR: [2.65 - 0.2 * S(t * 2), 0.35, 0, 0.45 - 0.25 * S(t * 2)], hp: -0.25, hy: 0.35 * S(t) }) },
  cower: { rate: 1.5, free: 1, pose: (t) => { const q = 0.03 * S(t * 3); return { lL: [1.75, 0.1, 2.35, 0.45], lR: [1.55, 0.1, 2.35, 0.55], pitch: 0.1, sp: 0.75 + q, hp: 0.35, sr: q, aL: [2.25 + q, -0.05, 0.6, 2.0], aR: [2.25 - q, -0.05, 0.6, 2.0] }; } },
  // Gives up: down on one knee, the trunk upright enough to be seen from above, the weapon goes to the ground before him …
  laydown: { rate: 0.4, pose: (t) => ({ lL: [1.5, 0.12, 1.5, 0.02], lR: [-0.05, 0.1, 1.55, -1.3], sp: 0.84 + 0.02 * S(t), hp: -0.05, aR: [1.05, 0.02, 0.1, 0.06], aL: [1.0, 0.16, 0.15, 0.3] }) },
  // … and stands with both hands high and empty
  surrender: { rate: 0.5, free: 1, pose: (t) => ({ aL: [2.6, 0.42 + 0.03 * S(t), 0, 0.3], aR: [2.6, 0.42 - 0.03 * S(t), 0, 0.3], sp: -0.03 + 0.01 * S(t), hp: 0.12, hy: 0.12 * S(t), lL: [0.05, 0.1, 0.1, 0.04], lR: [0, 0.1, 0.04, 0.02] }) },
  // … or with one, when a shield hangs on the other arm: held away, never over the head as if he covered himself
  surrender_shield: { rate: 0.5, free: 1, pose: (t) => ({ ...ACTIONS.surrender.pose(t), aL: [0.15, 0.55 + 0.02 * S(t), 0, 0.12] }) },
  sleep: { rate: 0.22, free: 1, pose: (t) => ({ pitch: -PI / 2, sp: 0.02 * S(t), hp: 0.22, hy: 0.5, aL: [0.35, 0.05, 0.75, 1.55], aR: [0.12, 0.3, 0.1, 0.2], lL: [0.62, 0.12, 1.15, 0], lR: [0.02, 0.1, 0.05, -0.3] }) },
  dead: { rate: 0, free: 1, pose: () => ({ pitch: PI / 2, hy: 1.0, hp: -0.1, aL: [2.4, 0.5, 0, 0.6], aR: [0.3, 0.75, 0, 0.4], lL: [0.1, 0.25, 0.55, -1.2], lR: [-0.03, 0.12, 0.05, -1.3] }) },
  held: { rate: 1.1, air: 1, free: 1, pose: (t, g) => ({ roll: 0.14 * S(t), pitch: 0.1 * C(t), sp: 0.2, hp: 0.12 - 0.3 * g, aL: [0.5 + 0.5 * g * S(t * 2), 0.55, 0, 0.5], aR: [0.5 - 0.5 * g * S(t * 2), 0.55, 0, 0.5], lL: [0.5 + 0.45 * S(t * 2), 0.12, 0.85 - 0.3 * S(t * 2), -0.5], lR: [0.5 - 0.45 * S(t * 2), 0.12, 0.85 + 0.3 * S(t * 2), -0.5] }) },
  fly: { rate: 0.9, air: 1, free: 1, pose: (t) => ({ spin: 1, sp: 0.15 * S(t), aL: [1.4 + 1.1 * S(t), 0.9, 0, 0.3], aR: [1.4 - 1.1 * S(t), 0.9, 0, 0.3], lL: [0.35 + 0.6 * S(t), 0.4, 0.6, -0.4], lR: [0.35 - 0.6 * S(t), 0.4, 0.6, -0.4] }) },
  sit: { rate: 0.2, free: 1, pose: (t, g) => ({ lL: [1.5, 0.08, 1.5 - 0.15 * g, 0], lR: [1.5, 0.08, 1.5, 0], sp: 0.08 * g, hy: 0.4 * g * S(t), aL: [0.5, 0.06, 0.25, 0.7], aR: [0.5, 0.06, 0.25, 0.7], hp: 0.04 * S(t * 2) }) },
  rest: { rate: 0.2, free: 1, pose: (t, g) => ({ pitch: -0.12, lL: [1.75, 0.12, 1.75, 0], lR: [1.35, 0.15, 0.55, 0.1], sp: 0.22, hy: 0.4 * g * S(t), aL: [1.05, 0.12, 0.3, 0.55], aR: [-0.5, 0.22, 0, 0.1] }) },
  fight: { rate: 0.95, pose: (t) => { const b = blow(t); return { aR: [mix(1.05, 2.5, b), mix(-0.15, 0.4, b), 0.1, mix(0.1, 1.5, b)], aL: [1.05, 0.2, 0.45, 1.15], sp: mix(0.26, -0.05, b), sy: mix(0.5, -0.45, b), hy: mix(-0.35, 0.3, b), lL: [mix(0.62, 0.36, b), 0.12, mix(0.55, 0.42, b), 0.07], lR: [mix(-0.5, -0.16, b), 0.14, 0.15, mix(-0.62, -0.28, b)] }; } },
  shoot: { rate: 0.5, tool: 'arrow', pose: (t) => { const d = step(0.15, 0.5, t) * (1 - step(0.72, 0.76, t)), r = step(0.72, 0.8, t) * (1 - step(0.85, 1, t)); return { yaw: -PI / 2, hy: 1.4, aL: [0, 1.5, 1.57, 0.03], aR: [mix(0.5, 0.12, max(d, r)), mix(0.95, 1.42, max(d, r)), 0, mix(2.0, 2.55, max(d, r)) - 1.3 * r], sr: 0.03 * d, sp: -0.02, lL: [0.04, 0.22, 0, 0], lR: [0, 0.22, 0, 0] }; } },
  march: { rate: 0.95, pose: (t) => ({ ...gait(t, 0, { amp: 0.5, lift: 0.75, arm: 0.5, elbow: 0.08, lean: -0.05 }), hp: 0.05 }) },
  talk: { rate: 0.4, pose: (t, g) => ({ aR: [0.65 + 0.3 * S(t * 2), 0.25, 0.1, 1.2 + 0.35 * S(t * 3)], aL: g ? [0.45 + 0.25 * S(t * 2 + 0.3), 0.22, 0.1, 1.0 + 0.3 * C(t)] : [0.32, 0.1, 0.95, 1.45], hp: 0.08 * S(t * 3), hr: 0.06 * g * S(t), sp: 0.05 * S(t), lL: [0.05, 0.08, 0.08, 0.03], lR: [0, 0.08, 0, 0] }) },
};

// Habits of figures that hold something of their own. Only where the action leaves the hands free.
const UPRIGHT = ['idle', 'walk', 'run', 'march', 'talk'];
export const STYLES = {
  plain: {},
  stick: Object.fromEntries([...UPRIGHT, 'wave', 'cheer', 'dance', 'flee', ...Object.keys(ACTIONS).filter((k) => /^(carry|hold)_/.test(k))].map((k) => [k, (p, t) => {
    const bent = (l) => [l[0] * 0.62 + 0.1, l[1] + 0.03, l[2] * 0.6 + 0.2, l[3] * 0.6 - 0.05];
    Object.assign(p, { sp: p.sp * 0.4 + 0.36, hp: p.hp - 0.28, lL: bent(p.lL), lR: bent(p.lR), y: p.y * 0.3 });
    if (UPRIGHT.includes(k) || k === 'dance' || k === 'cheer') p.aR = [0.42 + (k === 'idle' || k === 'talk' ? 0 : 0.22 * S(t)), 0.16, 0, 0.72];
    if (k === 'idle') p.aL = [-0.35, 0.02, 0.5, 1.0];
  }])),
  sword: Object.fromEntries([...UPRIGHT, 'wave', 'cheer', 'dance'].map((k) => [k, (p, t, g) => {
    const still = k === 'idle' || k === 'talk';
    if (UPRIGHT.includes(k)) p.aR = still ? [g ? -0.02 : 0.18, 0.2, 0, g ? 0.75 : 1.38] : [p.aR[0] * 0.4 + 0.05, 0.18, 0, k === 'run' ? 1.2 : 1.35];
    if (k !== 'dance') p.aL = [still ? 0.12 : p.aL[0] * 0.3 + 0.2, 0.24, 0.35, 1.15];
    if (k === 'idle') { p.lL = [0.12, 0.13, 0.08, -0.03]; p.lR = [-0.1, 0.13, 0.02, -0.12]; }
  }])),
  bow: Object.fromEntries([...UPRIGHT, 'wave', 'cheer'].map((k) => [k, (p, t, g) => { p.aL = [k === 'idle' || k === 'talk' ? 0.1 : p.aL[0] * 0.35 + 0.15, 0.24, 0, 0.55]; if (k === 'idle') p.aR = [-0.1, 0.3, 0.7, g ? 1.35 : 0.9]; }])),
  robe: Object.fromEntries(['idle', 'walk', 'march'].map((k) => [k, (p) => { p.aL = [0.36, 0.1, 0.95, 1.4]; p.aR = [0.36, 0.1, 0.95, 1.4]; for (const l of [p.lL, p.lR]) l[0] *= 0.7; }])),
  child: { talk: (p, t, g) => { if (g) p.hr = 0.2 * S(t); }, idle: (p, t, g) => { if (g) { p.sr = 0.12 + 0.1 * S(t); p.sy = 0.4 * S(t); p.aL[1] = p.aR[1] = 0.4; p.hp = -0.14; p.hr = -0.16 + 0.14 * S(t + 0.3); } }, walk: (p, t, g) => { if (g) { p.y += 0.09 * abs(S(t)); p.aL[1] = p.aR[1] = 0.45; p.lL[2] *= 1.3; p.lR[2] *= 1.3; } } },
};

/** Full pose of an action, resting on the ground. @param {string} name @param {number} t 0 … 1 @param {number} g 0 evil, 1 good @param {string} [style] */
export function pose(name, t, g = 1, style = 'plain') {
  const a = ACTIONS[name], p = { ...rest(), ...a.pose(t, g) };
  for (const k of ['aL', 'aR', 'lL', 'lR']) p[k] = [...p[k]];
  STYLES[style][name]?.(p, t, g);
  if (!a.air) p.y -= min(...CONTACT.map(([limb, x, y, z]) => place(p, limb, [x, y, z], true, legsOf(style))[1]));
  return p;
}

const rotX = ([x, y, z], a) => [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
const rotY = ([x, y, z], a) => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)];
const rotZ = ([x, y, z], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z];
const about = (v, o, ...turns) => { v = v.map((q, i) => q - o[i]); for (const [f, a] of turns) v = f(v, a); return v.map((q, i) => q + o[i]); };

/** Same chain of joints as in the vertex shader: where a point of a limb ends up. Limbs: pelvis torso head aL aR lL lR (0 … 6). legs: their length. */
export function place(p, limb, v, noLift = false, legs = 1) {
  const J = JOINT, short = (y) => J.hipY - (J.hipY - y) * legs, side = limb % 2 ? 1 : -1;
  if (limb === 2) v = about(v, [0, J.neck, 0], [rotZ, p.hr], [rotX, p.hp], [rotY, p.hy]);
  if (limb === 3 || limb === 4) {
    const a = limb === 3 ? p.aL : p.aR;
    if (v[1] < J.elbow) v = about(v, [side * J.shoulder[0], J.elbow, 0], [rotX, -a[3]]);
    v = about(v, [side * J.shoulder[0], J.shoulder[1], 0], [rotY, -side * a[2]], [rotZ, side * a[1]], [rotX, -a[0]]);
  }
  if (limb > 4) {
    const l = limb === 5 ? p.lL : p.lR;
    const y = v[1];
    v = [v[0], short(y), v[2]];
    if (y < J.ankle + 0.03) v = about(v, [side * J.hip, short(J.ankle), 0], [rotX, -l[3]]);
    if (y < J.knee + 0.02) v = about(v, [side * J.hip, short(J.knee), 0], [rotX, l[2]]);
    v = about(v, [side * J.hip, J.hipY, 0], [rotZ, side * l[1]], [rotX, -l[0]]);
  }
  if (limb > 0 && limb < 5) v = about(v, [0, J.spine, 0], [rotZ, p.sr], [rotX, p.sp], [rotY, p.sy]);
  v = about(v, [0, J.pelvis, 0], [rotZ, p.roll], [rotX, p.pitch], [rotY, p.yaw]);
  return [v[0], v[1] + (noLift ? 0 : p.y), v[2] + p.z];
}
// Points that may touch the ground
const CONTACT = [...[1, -1].flatMap((s) => [[-0.07], [0.15]].map(([z]) => [s > 0 ? 5 : 6, s * 0.09, 0, z])), [5, 0.09, 0.5, 0.055], [6, -0.09, 0.5, 0.055], [0, 0, 0.8, -0.06], [0, 0, 0.92, -0.13], [0, 0, 0.92, 0.12], [1, 0, 1.3, -0.12], [1, 0, 1.3, 0.13], [2, 0, 1.6, -0.12], [2, 0, 1.6, 0.11]];

/** Metres covered by one turn of a gait, so that feet do not slide: phase += distance / stride(action). */
export function stride(name, g = 1, style = 'plain') {
  const z = Array.from({ length: 40 }, (_, i) => place(pose(name, i / 40, g, style), 5, [0.09, 0.08, 0], false, legsOf(style))[2]);
  return 2 * (max(...z) - min(...z));
}

/** Rows of the pose texture: every action, plus those that a style changes. */
export const ROWS = [];
const rowOf = {};
for (const style in STYLES) for (const name in ACTIONS) if (style === 'plain' || SHORT[style] || STYLES[style][name]) { rowOf[`${style}:${name}`] = ROWS.length; ROWS.push([name, style]); }
export const row = (name, style = 'plain') => rowOf[`${style}:${name}`] ?? rowOf[`plain:${name}`] ?? 0;

/** The seven texels of a pose, in the order the shader reads them. */
export const texels = (p) => [[p.y, p.z, p.pitch, p.roll], [p.yaw, p.sp, p.sy, p.sr], [p.hp, p.hy, p.hr, p.spin], p.aL, p.aR, p.lL, p.lR];
