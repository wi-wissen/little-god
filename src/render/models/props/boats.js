// Boats and jetty. The water line is y = 0, the bow points to +z.

import { abs, BLUE, cos, CREAM, DARK, disc, gem, grid, IRON, lathe, limb, loft, make, max, min, PALE, PI, pipe, RED, ROPE, sin, slab, soup, WOOD } from './kit.js';
import { hull } from './hull.js';

const fish = (b, p, s, c, r = [0, 0, PI / 2]) => b.at(p, r, () => { b.add('shine', loft([[0.5, 0, 0, 0], [0.15, 0.01, 0.07, 0.15], [-0.35, 0, 0.02, 0.04]], 4), c); b.add('shine', soup([[[0, 0, -0.33], [0, 0.17, -0.55], [0, -0.17, -0.55]]]), c); }, { s });

/** Rowing boat, 6 m, with oars, net, a lantern at the bow and the catch of the day. */
export const boat = () => make(191, { k: 1 }, (b) => {
  const grow = (t, v) => { if (v.y > 0) v.y += max(0, abs(t) - 0.55) ** 1.5 * 2.6; }, paint = ['#2f8fd0'];
  const h = hull(b, { L: 6, W: 0.95, D: 0.3, F: 0.42, bow: 0.42, stern: 0.25, paint, evil: grow });
  for (const [t, w] of [[-0.5, 1.45], [0, 1.72], [0.48, 1.4]]) b.wood(w, 0.06, 0.34, [0, 0.34, t * 3]);
  b.add('detail', limb([[0, 0.55, 2.8], [0, 0.98, 3.05], [0, 1.22, 2.9]], [0.07, 0.07, 0.02], 4, 3), paint, undefined, undefined, 1, { evil: (v) => { if (v.y > 0.5) { v.y += 0.8 + (v.y - 0.5) * 1.1; } } });
  for (const s of [-1, 1]) {
    // Oars laid out over the rail
    b.pole([s * 0.35, 0.62, 0.45], [s * 2.15, 0.12, -0.5], 0.035, PALE, { thin: 1, n: 3 }); b.add('detail', slab([[-0.05, 0], [0.05, 0], [0.12, -0.35], [0.08, -0.72], [-0.08, -0.72], [-0.12, -0.35]], 0.03), RED, [s * 2.13, 0.13, -0.49], [0.3, s * 0.5, s * 1.25]);
    b.pole([s * 0.94, 0.42, 0.14], [s * 0.96, 0.62, 0.14], 0.03, IRON, { n: 3 });
    // Eye that finds the way
    b.at([s * 0.56, 0.5, 2.18], [0, s * (PI / 2 - 0.42), 0], () => { b.add('detail', disc(8), CREAM, [0, 0, 0.03], undefined, [0.17, 0.1, 1]); b.add('shine', disc(6), ['#23303a'], [0, 0, 0.045], undefined, [0.065, 0.075, 1], { glow: 0.5 }); }, { evil: (v) => { v.y = v.y * 0.7 + 0.12; } });
  }
  // Net in a heap with floats, a basket of fish
  b.add('detail', lathe([[0.42, 0], [0.36, 0.16], [0.16, 0.27], [0, 0.25]], 6), ['#c9a06a'], [0.08, 0.12, -1.95], undefined, 1, { tone: (v) => 0.8 + 0.3 * abs(sin(v.x * 40 + v.y * 31)) }); for (let i = 0; i < 3; i++) b.add('detail', gem(), ['#ff7a45'], [0.08 + sin(i * 1.6) * 0.33, 0.34, -1.95 + cos(i * 1.6) * 0.3], undefined, 0.075);
  b.add('detail', pipe(0.24, 0.31, 0.26, 7), ['#d9a458'], [0.1, 0.04, 0.85]); for (let i = 0; i < 2; i++) fish(b, [0.02 + 0.07 * i, 0.34, 0.8 + 0.06 * (i % 2)], 0.62, [['#8fc4d8'], ['#f2a36b']][i % 2], [-0.9 + 0.3 * i, 1.2 * i, 0.5]);
  b.at([0, 1.2, 2.92], 0, () => b.lantern(0.75), { evil: (v) => { v.y += 1.55; } });
  return h && {};
});

/** The same ship without its colours, for those who come uninvited */
function grey(model) {
  for (const { geometry: { attributes: a } } of model.parts) for (const [c, more, least] of [[a.color, 0.75, 0], [a.aDark, 1.9, 0.1]]) for (let i = 0; i < c.count; i++) { const l = least + (c.getX(i) * 0.4 + c.getY(i) * 0.45 + c.getZ(i) * 0.15) * more; c.setXYZ(i, l, l * 1.02, l * 1.06); }
  return model;
}
/** Merchant ship, 16 m: one great striped sail, painted eyes, a curled stern with an awning, cargo and a lantern. variant 1: grey, of an enemy */
export const ship = (variant = 0) => (variant ? grey(merchant()) : merchant());
const merchant = () => make(192, { k: 0.5 }, (b) => {
  const L = 16, paint = ['#d9483a'], grow = (t, v) => { if (v.y > 0) v.y += max(0, abs(t) - 0.5) ** 1.6 * 5; };
  const h = hull(b, { L, W: 2.25, D: 1.1, F: 1.45, bow: 1.15, stern: 1.6, nz: 14, paint, deck: true, evil: grow });
  const dk = (t) => 0.95 + (t < -0.45 ? 0.7 : 0) + (t > 0.62 ? 0.35 : 0);
  b.add('detail', grid(2, 10, (u, v) => { const t = v * 1.84 - 0.93, w = h.wide(t) * 0.93, z = t * L / 2; return [(u * 2 - 1) * w, dk(t), z, z, u * w * 2]; }), PALE, undefined, undefined, 1, { grain: true, uv: true });
  for (const s of [-1, 1]) {
    // Inside of the bulwark, stripes and shields along the side
    b.add('detail', grid(12, 1, (u, v) => { const t = u * 1.84 - 0.93, p = h.at(t, s); return [p[0] * 0.95, v ? p[1] : dk(t), p[2]]; }), WOOD, undefined, undefined, 1, h.e);
    b.add('detail', grid(14, 1, (u, v) => { const t = u * 1.76 - 0.9, p = h.at(t, s * 0.86); return [p[0] + s * 0.05, p[1] + (v - 0.5) * 0.2, p[2]]; }), ['#ffd873'], undefined, undefined, 1, h.e);
    for (let i = 0; i < 4; i++) { const t = -0.33 + i * 0.2, p = h.at(t, s); b.at([p[0] + s * 0.12, p[1] - 0.12, p[2]], [0, s * PI / 2, 0], () => { const c = [['#ffd23f'], ['#3fa7e0'], ['#fff1d2']][i % 3]; b.add('shine', lathe([[0.42, 0], [0.34, 0.1], [0, 0.17]], 7), c, undefined, [PI / 2, 0, 0], 1, { glow: 0.05, evil: (v) => { if (v.y > 0.12) v.y += 0.3; } }); }); }
    // Eye
    const e = h.at(0.72, s * 0.8); b.at([e[0] + s * 0.07, e[1] - 0.05, e[2]], [0, s * (PI / 2 - 0.5), s * 0.05], () => { b.add('detail', disc(10), CREAM, undefined, undefined, [0.62, 0.34, 1], { evil: (v) => { v.y *= 0.7; } }); b.add('shine', disc(8), ['#2f7fb8'], [0, 0, 0.035], undefined, 0.26, { glow: 0.45, evil: (v) => { v.x *= 0.45; } }); b.add('detail', disc(6), ['#1d2226'], [0, 0, 0.06], undefined, 0.12, { evil: (v) => { v.x *= 0.4; v.y *= 1.4; } }); b.add('detail', slab([[-0.7, 0.3], [0, 0.52], [0.72, 0.34], [0, 0.4]], 0.06), ['#5a2f22'], undefined, undefined, 1, { evil: (v) => { v.y -= v.x * -0.22 * 1; } }); });
    // Steering oar
    b.pole([s * 1.5, 2.9, -5.6], [s * 2.35, -0.6, -6.6], 0.09, PALE, { thin: 1 }); b.add('detail', slab([[-0.12, 0.7], [0.12, 0.7], [0.42, -0.2], [0.32, -1.1], [-0.32, -1.1], [-0.42, -0.2]], 0.08), paint, [s * 2.3, -0.35, -6.55], [0.28, PI / 2, 0]);
    // Shrouds
    for (const z of [-1.1, 1.3, 3.2]) b.pole([s * h.wide(z / 8) * 0.97, 1.5, z], [0, 9.2, 0.6], 0.035, ROPE, { n: 3 });
  }
  b.pole([0, 0.6, 0.6], [0, 10.6, 0.6], 0.24, WOOD, { n: 7, thin: 0.6 }); b.pole([0, 9.4, 0.6], [0, 3.6, 8.3], 0.035, ROPE, { n: 3 }); b.pole([0, 9.4, 0.6], [0, 3.8, -7.4], 0.035, ROPE, { n: 3 });
  // Sail full of wind; torn lower edge and a crescent instead of the sun in evil
  const S = (u, v) => { const x = (u - 0.5) * (7.2 - v * 0.9), belly = sin(min(1, v * 1.05) * PI) ** 0.8 * (1 - (2 * u - 1) ** 2 * 0.55); return [x, 9 - v * 5.9 - 0.35 * v * (1 - (2 * u - 1) ** 2) * -1, 0.95 + belly * 1.7]; };
  for (let i = 0; i < 9; i++) b.add('detail', grid(1, 6, (u, v) => S((i + u) / 9, v)), i % 2 ? ['#ef8a4a'] : ['#fff3d8'], undefined, undefined, 1, { jitter: 0, evil: (v) => { if (v.y < 3.6) v.y -= (i % 2 ? 0.9 : -0.35); v.y += (v.y - 3) * 0.12; } });
  b.pole([-3.9, 9.05, 0.92], [3.9, 9.05, 0.92], 0.13, WOOD, { thin: 1 });
  const sign = (pts, t, c, g) => { const f = slab(pts, t); b.add('shine', f, c, [0, 6.3, 2.58], [0, 0, 0], 1, { glow: g, evil: (v) => { v.y *= 1.2; } }); };
  sign([...Array(18)].map((_, i) => { const a = i / 9 * PI, r = i % 2 ? 0.78 : 1.18; return [sin(a) * r, cos(a) * r]; }), 0.16, ['#ffc42e'], 0.2); sign([...Array(10)].map((_, i) => [sin(i / 5 * PI) * 0.55, cos(i / 5 * PI) * 0.55]), 0.24, ['#ff8a2f'], 0.1);
  for (const s of [-1, 1]) b.pole([s * 3.1, 3.2, 1], [s * 1.8, 1.7, -2.8], 0.03, ROPE, { n: 3 });
  // Masthead: pennant and basket
  b.add('detail', pipe(0.3, 0.45, 0.5, 7), ['#d9a458'], [0, 9.5, 0.6]); b.add('detail', grid(5, 1, (u, v) => [0.3 * sin(u * 5) * u, 10.45 - v * 0.6 * (1 - u), 0.6 + u * 2.4]), ['#3fa7e0'], undefined, undefined, 1, { evil: (v) => { v.z += (v.z - 0.6) * 0.5; } }); b.evil(() => b.spike([0, 10.5, 0.6], 0.14, 1.6), [0, 10, 0.6]);
  // Curled stern and bow post; an iron ram on the evil side
  b.add('detail', limb([[0, 2.6, -7.75], [0, 4.0, -8.25], [0, 5.0, -7.6], [0, 4.7, -6.85], [0, 4.25, -7.1]], [0.24, 0.24, 0.2, 0.14, 0.06], 9, 5), ['#ffc84a'], undefined, undefined, 1, { evil: (v) => { v.y += 1.4 + max(0, v.y - 3) * 0.7; } });
  b.add('detail', limb([[0, 2.1, 7.6], [0, 3.4, 8.2], [0, 4.1, 8.05], [0, 4.25, 7.6]], [0.22, 0.2, 0.17, 0.05], 5, 5), ['#ffc84a'], undefined, undefined, 1, { evil: (v) => { v.y += 1.2 + max(0, v.y - 2.4) * 0.9; } });
  b.evil(() => { for (const y of [0, 0.42, -0.42]) b.spike([0, y + 0.25, 7.0], 0.32, 2.5 - abs(y) * 1.6, [PI / 2, 0, 0]); }, [0, 0.3, 6.5]);
  // Awning over the helmsman, flowers or skulls on its poles
  for (const s of [-1, 1]) for (const z of [-6.3, -4]) b.pole([s * 1.05, 1.6, z], [s * 1.05, 3.55, z], 0.06, WOOD, { n: 4 });
  for (let i = 0; i < 6; i++) b.add('detail', grid(3, 1, (u, v) => { const q = u * 2 - 1; return [q * 1.35, 3.9 - 0.42 * q * q, -6.6 + (i + v) * 0.48]; }), i % 2 ? CREAM : BLUE, undefined, undefined, 1, { jitter: 0, evil: (v) => { v.y += (1.35 - abs(v.x)) * 0.8; } });
  b.at([0, 3.55, -6.75], 0, () => b.lantern(1.5), { evil: (v) => { v.y += 0.2; } });
  // Cargo: jars, bales, a cat among them
  for (const [x, z, s] of [[-0.9, -1.3, 1.1], [-0.95, -2.15, 1.05]]) b.add('detail', lathe([[0.12, 0], [0.38, 0.5], [0.36, 0.75], [0.13, 1], [0.19, 1.15]], 6), ['#d5763f'], [x, 0.95, z], undefined, s);
  b.at([0.9, 0.95, -1.6], 0.2, () => { b.wood(1, 0.7, 0.9, [0, 0.35, 0], undefined, ['#e6cb98'], { hide: '-y' }); b.wood(0.14, 0.73, 0.93, [0.2, 0.36, 0], undefined, RED, { hide: '-y' }); }); b.at([0.9, 0.95, 3.2], 0.6, () => { b.barrel(1.2); });
  return {};
});

/** Jetty, 8 m from the shore (-z) into the water (+z), with a lamp, a rope, a bucket of fish and a ladder. */
export const jetty = () => make(193, { k: 0.9, wobble: 0.015 }, (b) => {
  const { rr } = b.r, y = 0.85;
  for (let i = 0; i < 12; i++) b.wood(2.05 + rr(-0.12, 0.12), 0.09, 0.59, [rr(-0.05, 0.05), y + rr(-0.012, 0.012), -3.69 + i * 0.672], [0, rr(-0.025, 0.025), 0], i % 4 === 1 ? WOOD : PALE, { hide: '-y', jitter: 0.12 });
  for (const s of [-1, 1]) { b.wood(0.14, 0.16, 7.9, [s * 0.72, y - 0.12, 0], undefined, DARK, { hide: '+y' }); for (let i = 0; i < 3; i++) { const h = [1.02, 1.35, 1.75][i], z = -3.3 + i * 3.45; b.pole([s * 1.06, -2, z], [s * 1.02, h, z], 0.12, WOOD, { n: 5, thin: 0.95, evil: (v) => { if (v.y > 2) v.y += 0.35; } }); b.add('detail', disc(5), ['#f2cd8e'], [s * 1.02, h, z], [-PI / 2, 0, 0], 0.115, { evil: (v) => { v.z += 0.35; } }); b.evil(() => b.spike([s * 1.02, h + 0.33, z], 0.115, 0.5), [s * 1.02, h, z]); } }
  b.add('detail', limb([[1.02, 1.5, 3.6], [1.04, 0.98, 1.9], [1.04, 1.2, 0.15]], 0.025, 4, 3), ROPE); b.add('detail', limb([[1.04, 1.2, 0.15], [1.06, 0.88, -1.6], [1.04, 0.92, -3.3]], 0.025, 4, 3), ROPE);
  // Coil, lamp, fishing rod, fish in a bucket
  b.add('detail', limb([...Array(9)].map((_, i) => [sin(i * 1.05) * 0.23, i * 0.012, cos(i * 1.05) * 0.23]), 0.035, 10, 3), ROPE, [-0.6, y + 0.08, 0.6]);
  b.beam([-1.02, 1.68, 3.6], [-0.5, 1.95, 3.6], 0.06); b.at([-0.55, 1.93, 3.6], 0, () => b.lantern(0.9));
  b.at([0.55, y + 0.045, 2.6], 0, () => { b.add('detail', pipe(0.17, 0.23, 0.32, 8), ['#3f97cf']); fish(b, [0.03, 0.36, 0.02], 0.5, ['#8fc4d8'], [-1.1, 0.4, 0]); fish(b, [-0.06, 0.34, -0.03], 0.45, ['#f2a36b'], [-1, 2.5, 0]); });
  b.pole([0.2, y + 0.05, 3.3], [0.35, 2.3, 5.1], 0.022, PALE, { n: 3, thin: 0.3 }); b.pole([0.35, 2.28, 5.08], [0.36, 0, 5.12], 0.007, CREAM, { n: 3, thin: 1 }); b.add('detail', gem(), RED, [0.36, 0.03, 5.12], undefined, 0.06);
  b.good(() => { b.tuft([-0.95, 0, -3.8], 0.25, 0.8, 7); b.tuft([1.1, 0, -3.6], 0.25, 0.7, 6); }, [0, 0, -3.8]);
});
