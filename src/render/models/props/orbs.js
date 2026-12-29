// Spells that float over the altar: a sphere of glass, 1 m, with one clear sign inside. The evil ones sit in silver claws.

import { abs, ball, cos, gem, GOLD, grid, lathe, limb, lump, vein, make, max, mirror, PI, round, sin, slab } from './kit.js';

const ICE = '#58bff7', SILVER = '#98a4b5'; // miracles keep their own light on the evil side

/** Glass, foot ring and claws. The sign is drawn by fn around the middle of the sphere. */
const orb = (seed, tone, fn) => () => make(seed, { k: 0.5 }, (b) => b.at([0, 0.5, 0], 0, () => {
  fn(b);
  b.add('clear', ball(14, 9), tone, undefined, undefined, 0.5);
  b.add('shine', lathe([[0.2, -0.47], [0.25, -0.49], [0.27, -0.44], [0.24, -0.42]], 10), GOLD, undefined, undefined, 1, { glow: 0.2 });
  b.evil(() => { for (let i = 0; i < 4; i++) b.at([0, 0, 0], i * PI / 2 + PI / 4, () => b.add('shine', limb([[0, -0.47, 0.2], [0, -0.3, 0.48], [0, 0.05, 0.55], [0, 0.32, 0.4]], [0.035, 0.04, 0.03, 0], 5, 3), [SILVER, SILVER], undefined, undefined, 1, { glow: 0.1 })); }, [0, -0.46, 0]);
  b.good(() => { for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + 0.3; b.add('shine', gem(), ['#fff2b8', '#fff'], [sin(a) * 0.55, 0.12 * sin(i * 2.2) - 0.05, cos(a) * 0.55], undefined, [0.014, 0.036, 0.014], { glow: 1 }); } });
}));

/** Twisted tongue of flame from p, h high. */
function flame(b, p, h, r, c, turn = 0, glow = 0.75, seg = 5) {
  return b.at(p, turn, () => b.add('shine', limb([[0, 0, 0], [r * 0.35, h * 0.25, 0], [-r * 0.3, h * 0.6, r * 0.2], [r * 0.35, h, 0]], (t) => r * sin(PI * Math.min(1, t * 0.86 + 0.14)) ** 0.8 * (1 - t * 0.35), seg, 5), c, undefined, undefined, 1, { glow, evil: (v) => { v.y *= 1.12; v.x *= 0.8; } }));
}

/** A big drop over a breaking wave. */
export const orb_water = orb(171, ['#a5e2ff', '#8fc8ee'], (b) => {
  const L = ['#c4f1ff', '#e2f6ff'];
  b.add('shine', lathe([[0, -0.2], [0.1, -0.18], [0.165, -0.08], [0.155, 0.04], [0.08, 0.18], [0.025, 0.29], [0, 0.35]], 10), ['#1f8fe0', '#2a62b0'], [0, 0.1, 0], undefined, 1, { glow: 0.45, to: [L, (v) => max(0, v.y * 2.6)] });
  b.add('shine', limb([[-0.07, 0.02, 0.135], [-0.085, 0.09, 0.115], [-0.065, 0.15, 0.09]], [0.003, 0.017, 0.003], 4, 4), ['#fff', '#fff'], undefined, undefined, 1, { glow: 1 });
  // Water in the sphere, rings run outwards from the drop
  b.add('shine', lathe([[0, -0.485], [0.24, -0.43], [0.4, -0.285], [0.435, -0.225], [0.36, -0.19], [0.28, -0.235], [0.2, -0.17], [0.1, -0.24]], 14), ['#2f9fe6', '#2c4f8c'], undefined, undefined, 1, { glow: 0.35, to: [L, (v) => (abs(v.y + 0.18) < 0.02 ? 0.85 : 0)], evil: (v) => { if (v.y > -0.2) v.y += 0.07; } });
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; b.add('shine', gem(), L, [sin(a) * 0.29, -0.03 + 0.07 * (i % 3), cos(a) * 0.29], undefined, [0.02, 0.034, 0.02], { glow: 0.5, evil: (v) => { v.y *= 2; } }); }
});

/** A heart with two young leaves; the evil one is cut like a jewel. */
export const orb_heal = orb(172, ['#ffd9e2', '#a9c8ee'], (b) => {
  const heart = (k) => [...Array(18)].map((_, i) => { const t = i / 18 * 2 * PI; return [k * 16 * sin(t) ** 3, k * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))]; });
  for (const s of [1, -1]) b.add('shine', grid(18, 3, (u, w) => { const [x, y] = heart(0.0155)[round(u * 18) % 18], q = [1, 0.86, 0.5, 0][round(w * 3)]; return [x * q, y * q, s * 0.12 * (1 - q * q) ** 0.6]; }), ['#ff3f66', '#3d8fe0'], [0, -0.03, 0], undefined, 1, { glow: 0.5, to: [['#ff9fb0', '#d5efff'], (v) => (v.y > 0.02 && v.x < 0 ? 0.7 : 0) * (abs(v.z) > 0.05 ? 1 : 0)], evil: (v) => { v.z *= 0.75; if (v.y < -0.05) v.y *= 1.3; } });
  b.add('shine', limb([[0, 0.1, 0], [0.01, 0.22, 0], [0.0, 0.3, 0]], 0.012, 4, 4), ['#6cc23c', SILVER], undefined, undefined, 1, { glow: 0.3 });
  for (const s of [-1, 1]) b.add('shine', slab([[0, 0], [s * 0.07, 0.07], [s * 0.16, 0.07], [s * 0.11, 0.0]], 0.025), ['#7ed348', '#b9d6ef'], [0, 0.24, 0], [0, s * 0.3, 0], 1, { glow: 0.4, evil: (v) => { v.y *= 1.7; } });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; b.add('shine', gem(), ['#ffe48a', ICE], [sin(a) * 0.36, -0.22 + 0.05 * (i % 2), cos(a) * 0.36], undefined, 0.02, { glow: 0.9 }); }
});

/** Round-shouldered shield with a boss, seen from both sides. */
export const orb_shield = orb(173, ['#fff0c0', '#a9c8ee'], (b) => {
  const P = mirror([[0, 0.3], [0.13, 0.26], [0.27, 0.28], [0.28, 0.06], [0.21, -0.13], [0.1, -0.27], [0, -0.35]]), q = (k) => P.map(([x, y]) => [x * k, y * k]), up = { evil: (v) => { if (v.y > 0.2 && abs(v.x) > 0.12) v.y += 0.07; if (v.y < -0.2) v.y *= 1.12; } };
  b.add('shine', slab(P, 0.09), ['#f5b52e', '#dbe6f4'], undefined, undefined, 1, { glow: 0.3, ...up }); b.add('shine', slab(q(0.8), 0.13), ['#2f7fd0', '#22387e'], undefined, undefined, 1, { glow: 0.35, ...up });
  b.add('shine', slab(mirror([[0, 0.23], [0.045, 0.22], [0.045, 0.06], [0.2, 0.06], [0.19, -0.03], [0.045, -0.03], [0.045, -0.22], [0, -0.26]]), 0.155), ['#fff0c4', ICE], undefined, undefined, 1, { glow: 0.45 });
  for (const s of [-1, 1]) b.add('shine', lathe([[0.1, 0], [0.085, 0.045], [0, 0.075]], 9), ['#ffcf4a', '#f1f7ff'], [0, 0.015, s * 0.07], [s * PI / 2, 0, 0], 1, { glow: 0.3, evil: (v) => { if (v.y > 0.06) v.y *= 1.9; } });
  b.at([0, 0, 0], [0.35, 0, 0.2], () => b.add('shine', limb([...Array(9)].map((_, i) => [sin(i / 8 * 2 * PI) * 0.41, 0, cos(i / 8 * 2 * PI) * 0.41]), 0.011, 20, 3), ['#fff2b8', ICE], undefined, undefined, 1, { glow: 0.8 }));
});

/** Camp of flames; ice-blue on the evil side. */
export const orb_fire = orb(174, ['#ffdca0', '#8fd0ff'], (b) => {
  const O = ['#ff7a1c', '#2f7fe0'], R = ['#f2401c', '#2546b0'], Y = ['#ffd84a', '#c9efff'];
  flame(b, [0, -0.32, 0], 0.7, 0.2, O, 0, 0.75, 8); flame(b, [0, -0.32, 0.075], 0.42, 0.13, Y, 1.4, 1); flame(b, [0, -0.32, -0.075], 0.42, 0.13, Y, 4.4, 1);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + 0.5; flame(b, [sin(a) * 0.17, -0.31, cos(a) * 0.17], 0.36 + 0.09 * (i % 2), 0.09, i % 2 ? O : R, a, 0.6); }
});

/** Bolt out of a small storm cloud. */
export const orb_lightning = orb(175, ['#fff3b0', '#a5b8ff'], (b) => {
  const P = [[0.02, 0.24], [0.17, 0.24], [0.08, 0.05], [0.2, 0.05], [-0.09, -0.4], [-0.01, -0.1], [-0.15, -0.1]];
  b.add('shine', slab(P, 0.1), ['#ffb800', '#6fcfff'], undefined, undefined, 1.06, { glow: 0.9 }); b.add('shine', slab(P.map(([x, y]) => [x * 0.55 + 0.012, y * 0.72 - 0.03]), 0.14), ['#fff0a0', '#f0fbff'], undefined, undefined, 1.06, { glow: 1 });
  for (const [i, x, y, z, s] of [[0, 0, 0.27, 0, 0.15], [1, 0.17, 0.24, 0.03, 0.115], [2, -0.17, 0.23, -0.02, 0.12], [3, 0.03, 0.23, 0.15, 0.11], [4, -0.02, 0.24, -0.15, 0.115]]) b.add('detail', ball(7, 4), i % 2 ? ['#eef3fb', '#4d5a78'] : ['#ffffff', '#3b4664'], [x, y, z], undefined, [s, s * 0.78, s]);
  for (const s of [-1, 1]) b.add('shine', slab([[0, 0], [s * 0.05, 0], [s * 0.03, -0.09], [s * 0.09, -0.09], [s * 0.05, -0.24], [s * 0.05, -0.12], [0, -0.12]], 0.03), ['#ffe67a', '#c4ecff'], [s * 0.22, 0.14, -s * 0.06], [0, s * 0.3, 0], 0.85, { glow: 1 });
});

/** Rock with a burning tail, falling across the sphere. */
export const orb_meteor = orb(176, ['#ffd0a0', '#9fc4f5'], (b) => b.at([0, 0, 0], [0, 0.35, -0.75], () => {
  b.add('detail', lump(12), ['#7a5a4c', '#30374a'], [0, -0.23, 0], undefined, 0.2); b.add('shine', vein(12, [0.3, 0.9, 0.2], 0.2), ['#ffb02e', ICE], [0, -0.23, 0], undefined, 0.2, { glow: 1 });
  const tail = (r, h, c, g, t) => b.add('shine', grid(10, 5, (u, w) => { const a = u * 2 * PI + w * 1.1 + t, q = r * [1.1, 1.05, 0.9, 0.62, 0.32, 0][round(w * 5)] * (1 + 0.16 * cos(a * 3)); return [sin(a) * q, -0.2 + w * h + 0.07 * (w - 0.35) * cos(a * 3), cos(a) * q]; }), c, undefined, undefined, 1, { glow: g });
  tail(0.215, 0.52, ['#ff5a1c', '#2a55c4'], 0.55, 0); // open at the front, the rock looks out of it
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; flame(b, [sin(a) * 0.2, -0.17, cos(a) * 0.2], 0.55 - 0.06 * i, 0.055, i % 2 ? ['#ffd84a', '#d5f2ff'] : ['#ff9a2e', '#58aef5'], a, 1); }
  for (const [x, y, z] of [[0.2, 0.18, 0.05], [-0.18, 0.28, 0.1], [0.05, 0.36, -0.14]]) b.add('shine', gem(), ['#ffd84a', '#c9efff'], [x, y, z], undefined, 0.022, { glow: 1 });
}));
