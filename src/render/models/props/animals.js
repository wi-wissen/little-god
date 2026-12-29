// Small animals as props: life size, looking to +z. Cat, chicken and dove are those of folk/animals, alive on their own; the crow, which
// was never drawn, stands still. variant 0–3: colour of the coat.

import { abs, ball, cos, disc, FUR, gem, grid, limb, loft, make, max, PI, round, sin, slab, soup } from './kit.js';
import { animal } from '../folk/animals/index.js';

export const cat = (variant = 0) => animal('cat', variant);
export const chicken = (variant = 0) => animal('hen', variant);
/** Light pigeon first */
export const dove = (variant = 0) => animal('pigeon', variant + 1);

/** Bird standing on y = 0, scaled by s. Colours: body, wing, belly; tail fan, crest and beak differ. */
function bird(b, { body, wing, belly, beak, leg, tail, y = 0.2, neck = 0, plump = 1, eye = ['#2a1c18'], glow = 0.6, tailUp = 0 }) {
  b.add('detail', loft([[-0.19, y + 0.03 + tailUp * 0.4, 0.012, 0.012], [-0.11, y + 0.015 + tailUp * 0.2, 0.062 * plump, 0.055 * plump], [0, y, 0.088 * plump, 0.085 * plump], [0.08, y + 0.02, 0.08 * plump, 0.085 * plump], [0.13, y + 0.055, 0.052, 0.058], [0.15, y + 0.075, 0, 0]], 9), body, undefined, undefined, 1, { to: [belly, (v) => (v.y < y - 0.01 || (v.z > 0.1 && v.y < y + 0.05) ? 0.9 : 0)] });
  b.add('detail', limb([[0, y + 0.03, 0.07], [0, y + 0.1 + neck * 0.5, 0.115], [0, y + 0.15 + neck, 0.13]], [0.07, 0.05, 0.043], 3, 8), body);
  b.at([0, y + 0.165 + neck, 0.14], 0, () => {
    b.add('detail', ball(8, 5), body, undefined, undefined, [0.046, 0.046, 0.054]); beak(b);
    for (const s of [-1, 1]) b.add('shine', disc(7), eye, [s * 0.0435, 0.008, 0.021], [0, s * 1.15, 0], 0.012, { glow, evil: (v) => { v.y = v.y * 0.6 - v.x * s * 0.3; v.x *= 1.4; } });
  });
  for (const s of [-1, 1]) {
    // Folded wing with three rows of feathers
    b.add('detail', grid(4, 3, (u, v) => { const z = 0.085 - u * (0.255 + v * 0.05), h = [0.055, 0.03, -0.005, -0.045][round(v * 3)] * sin(max(0.12, 1 - u * 0.8) * PI * 0.62); return [s * (0.086 * plump * (1 - u * 0.62) * (u ? 1 : 0.86) + (0.006 * v + 0.01 * plump * sin(u * PI)) * (u ? 1 : 0) + 0.004), y + 0.035 + h + u * 0.012, z]; }), wing[0], undefined, undefined, 1, { to: [wing[1], (v) => (v.z < -0.08 || v.y < y ? 1 : 0)] });
    b.pole([s * 0.032, y - 0.06, 0.01], [s * 0.034, 0.008, 0.02], 0.008, leg, { n: 4, thin: 1 }); b.add('detail', soup([-0.6, 0, 0.6].map((a) => [[s * 0.034 - 0.007, 0.012, 0.015], [s * 0.034 + 0.007, 0.012, 0.015], [s * 0.034 + sin(a) * 0.055, 0.004, 0.02 + cos(a) * 0.055]]).concat([[[s * 0.034 - 0.006, 0.01, 0.02], [s * 0.034 + 0.006, 0.01, 0.02], [s * 0.034, 0.004, -0.025]]])), leg);
  }
  tail(b, y);
}
const fan = (n, spread, l, w, c, c2, p, tilt) => (b) => { for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) * 2 - 1 : 0; b.add('detail', slab([[-w * 0.4, 0], [w * 0.4, 0], [w * 0.5, l * 0.85], [0, l], [-w * 0.5, l * 0.85]], 0.006), i % 2 ? c : c2, [p[0] + q * 0.008, p[1] + abs(q) * -0.004, p[2] + i * 0.0015], [-PI / 2 - tilt, 0, q * spread, 'YXZ'], 1, { evil: (v) => { v.y *= 1.3; if (v.y > l) v.y += 0.02; } }); } };

/** Crow with a stolen gold button. */
export const crow = () => make(203, { fin: FUR, k: 4 }, (b) => b.at([0, 0, 0], 0, () => bird(b, {
  body: ['#3f4560'], wing: [['#4d5a86'], ['#2a2f45']], belly: ['#4a4f66'], leg: ['#3a3532'], y: 0.16, neck: 0.012, eye: ['#c9a05a'], glow: 0.25,
  beak: (o) => {
    o.add('detail', loft([[0.035, 0.002, 0.022, 0.022], [0.075, 0, 0.014, 0.016], [0.118, -0.014, 0, 0]], 5), ['#5b5a66'], undefined, undefined, 1, { evil: (v) => { if (v.z > 0.05) v.z += 0.02; } });
    o.add('shine', disc(8), ['#ffc93a'], [0, -0.03, 0.098], [0, 0.35, 0], 0.024, { glow: 0.3 }); for (const s of [-1, 1]) o.add('detail', disc(4), ['#8a5a14'], [s * 0.006, -0.03, 0.1], [0, 0.35, 0], 0.0035);
    for (let i = 0; i < 4; i++) o.add('detail', gem(), ['#3f4560'], [0, 0.036 - i * 0.012, -0.03 - i * 0.012], [-0.9 - i * 0.2, 0, 0], [0.016, 0.03, 0.008], { evil: (v) => { v.y *= 2; } });
  },
  tail: (o, y) => fan(5, 0.3, 0.17, 0.05, ['#2a2f45'], ['#4d5a86'], [0, y + 0.03, -0.15], -0.12)(o),
}), { s: 1.35 }));
