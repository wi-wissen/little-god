// What the homecoming leaves behind in lands 2 to 4 (docs/kampagne/heimkehr): things that come or go with a quest, prop(…, since=, until=) in world.py.

import { ball, BLUE, cos, CREAM, DARK, disc, flat, grid, lathe, limb, loft, make, PALE, PI, RED, ROPE, sin, slab, SNOW, STONE, taper, WOOD } from './kit.js';

const SNOWY = ['#f6faff'], SCALES = ['#8fb4c8', '#7d8f9a'], FIN = ['#5f86a0'];
/** A fish 0.8 m long, head towards +x */
function fish(b, p, turn, tilt = 0) {
  b.at(p, [0, turn, tilt], () => {
    b.add('shine', loft([[-0.32, 0, 0.02, 0.04], [-0.12, 0, 0.055, 0.1], [0.12, 0, 0.07, 0.12], [0.34, 0, 0.02, 0.05]], 5), SCALES, undefined, [0, PI / 2, 0]);
    b.add('shine', flat([[-0.3, 0], [-0.5, 0.13], [-0.44, 0], [-0.5, -0.13]]), FIN, undefined, undefined, 1); 
  });
}
/** Carrying basket, open at the top */
function pannier(b, p, turn, full) {
  b.at(p, turn, () => {
    b.add('detail', lathe([[0, 0.02], [0.3, 0.02], [0.42, 0.62], [0.38, 0.62], [0.27, 0.12]], 7), ['#d9a458'], undefined, undefined, 1, { tone: (v) => 0.82 + 0.2 * Math.abs(sin(v.y * 22 + Math.atan2(v.x, v.z) * 9)) });
    b.add('detail', limb([[-0.4, 0.55, 0], [-0.3, 0.95, 0], [0, 1.08, 0], [0.3, 0.95, 0], [0.4, 0.55, 0]], 0.028, 5, 3), ['#b9793a']);
  });
  if (full) for (let i = 0; i < 2; i++) fish(b, [p[0] + 0.1 * cos(turn + i * 2.1), p[1] + 0.62, p[2] + 0.1 * sin(turn + i * 2.1)], turn + i * 1.1, 0.5);
}

/** The meeting point on the landing: full baskets on the one side, empty ones on the other */
export const fishbaskets = () => make(470, { k: 0.9 }, (b) => {
  pannier(b, [-1.5, 0, 0], 0.3, true); pannier(b, [-0.85, 0, 0.85], 1.4, true);
  pannier(b, [1.0, 0, 0.2], 2.2, false); pannier(b, [1.75, 0, 0.75], 0.8, false);
});
/** Salt fish hangs up to dry */
export const fishrack = () => make(471, { k: 0.9 }, (b) => {
  for (const s of [-1, 1]) for (const z of [-1, 1]) b.pole([s * 1.5, 0, z * 0.5], [s * 1.4, 1.95, z * 0.05], 0.05, WOOD, { n: 4 });
  b.pole([-1.7, 1.85, 0], [1.7, 1.85, 0], 0.05, PALE, { n: 5 });
  for (let i = 0; i < 6; i++) { const x = -1.2 + i * 0.48; b.pole([x, 1.85, 0], [x, 1.72, 0], 0.012, ROPE, { n: 3 }); fish(b, [x, 1.28, 0], 0, -PI / 2); }
});
/** Three fish that have jumped into the grass */
export const threefish = () => make(472, { k: 0.8 }, (b) => { fish(b, [0, 0.09, 0], 0.4, 0.1); fish(b, [0.55, 0.09, 0.5], 2.3, -0.12); fish(b, [-0.5, 0.09, 0.55], 4.1, 0.16); });
/** The rod of the angler with something on it: bent, its line tight, the float under water */
export const rodbite = () => make(473, { k: 1 }, (b) => {
  for (const s of [-1, 1]) b.pole([0, 0, 0.3], [s * 0.09, 0.62, 0.34], 0.03, DARK, { n: 4 });
  b.add('detail', limb([[0, 0.18, -0.7], [0, 1.0, 0.75], [0, 1.45, 1.9], [0, 1.25, 2.85]], [0.04, 0.035, 0.025, 0.012], 10, 5), ['#b98548']); b.add('detail', limb([[0, 1.25, 2.85], [0, 0.6, 3.15], [0, -0.1, 3.5]], 0.012, 4, 3), CREAM);
  for (const r of [0.35, 0.6]) b.add('shine', lathe([[r, 0], [r + 0.05, 0.02], [r + 0.1, 0]], 14), ['#dff1f7'], [0, 0.02, 3.5]);
});
/** A stretch of new wall, stones still bright, a trowel on top */
export const relic_newwall = () => make(474, { k: 1, wobble: 0.02 }, (b) => {
  for (let y = 0; y < 4; y++) for (let i = 0; i < 6; i++) { const w = 1.32, x = -3.3 + i * w + (y % 2) * 0.34; b.add('stone', taper(w - 0.05, 0.5, 0.62 - y * 0.02, 0.98), i % 2 ? STONE : ['#ddd1b4'], [x, y * 0.51, 0]); }
  b.add('stone', taper(8.4, 0.16, 0.8, 0.97), ['#e6dcc2'], [0.17, 2.04, 0]); b.add('detail', slab([[0, 0], [0.34, 0.1], [0.34, -0.1]], 0.03), ['#b9b6ad'], [1.4, 2.24, 0.1], [-PI / 2, 0, 0.5]);
});

/** Boundary stone of Icenose. variant 0 as it stood; 1: deputy, with a cap; 2: with the sign of the god who put it there, a hand */
export const relic_boundary = (variant = 0) => make(475 + variant, { k: 0.8 }, (b) => {
  b.add('stone', taper(1.5, 0.35, 1.2, 0.95), STONE); b.add('stone', taper(1.12, 1.75, 0.8, 0.86), ['#b4b2ab'], [0, 0.3, 0]); b.add('stone', ball(8, 5), ['#b4b2ab'], [0, 2.03, 0], undefined, [0.49, 0.26, 0.35]);
  for (const s of [-1, 1]) b.at([0, 1.2, s * 0.41], [0, s > 0 ? 0 : PI, 0], () => {
    if (variant === 2) { // palm and five fingers
      b.add('shine', slab([[-0.17, -0.3], [0.17, -0.3], [0.2, 0.02], [-0.2, 0.02]], 0.05), ['#f3b73c', '#e0503c'], undefined, undefined, 1, { glow: 0.35 });
      for (let i = 0; i < 4; i++) b.add('shine', slab([[-0.035, 0], [0.035, 0], [0.03, 0.3 - Math.abs(i - 1.4) * 0.05], [-0.03, 0.3 - Math.abs(i - 1.4) * 0.05]], 0.05), ['#f3b73c', '#e0503c'], [-0.15 + i * 0.1, 0.05, 0], undefined, 1, { glow: 0.35 });
      b.add('shine', slab([[0, 0], [0.18, 0.16], [0.13, 0.22], [-0.03, 0.09]], 0.05), ['#f3b73c', '#e0503c'], [0.17, -0.2, 0], undefined, 1, { glow: 0.35 });
    } else { b.add('detail', slab([[-0.24, -0.2], [0.24, -0.2], [0, 0.26]], 0.04), ['#8f8c84']); b.add('detail', slab([[-0.3, -0.34], [0.3, -0.34], [0.3, -0.28], [-0.3, -0.28]], 0.04), ['#8f8c84']); }
  });
  b.add('detail', ball(7, 4), SNOWY, [-0.5, 0.32, 0.4], undefined, [0.34, 0.1, 0.24], { fin: SNOW });
  if (variant === 1) b.at([0, 2.12, 0], [0.06, 0, -0.14], () => {
    b.add('detail', lathe([[0.53, 0], [0.55, 0.12], [0.5, 0.2]], 12), CREAM); b.add('detail', lathe([[0.49, 0.14], [0.42, 0.46], [0.2, 0.72], [0, 0.78]], 12), RED); b.add('detail', ball(6, 4), CREAM, [0, 0.84, 0], undefined, 0.13);
  });
});

/** Two heaps of boots, one for each side, and the board with the rule of the bath */
export const boots = () => make(478, { k: 0.8 }, (b) => {
  const boot = (p, turn, tilt, c) => b.at(p, [tilt, turn, 0], () => { b.add('detail', lathe([[0.1, 0.06], [0.1, 0.42], [0.13, 0.5]], 5), c); b.add('detail', loft([[-0.12, 0.08, 0.1, 0.08], [0.1, 0.07, 0.1, 0.075], [0.3, 0.05, 0.06, 0.05]], 5), c); });
  for (const [side, c] of [[-1, ['#7a4c2b']], [1, ['#4a4f5c']]]) for (let i = 0; i < 5; i++) { const a = i * 2.2; boot([side * 1.0 + cos(a) * 0.36, i > 3 ? 0.2 : 0, sin(a) * 0.34], a * 1.7, i > 3 ? 1.2 : 0, c); }
  b.pole([0, 0, -0.7], [0, 1.7, -0.7], 0.06, WOOD, { n: 5 }); b.wood(1.0, 0.6, 0.06, [0, 1.5, -0.64], undefined, PALE); b.add('detail', slab([[-0.2, 0.18], [-0.06, 0.18], [-0.06, -0.06], [0.2, -0.08], [0.2, -0.18], [-0.2, -0.18]], 0.03), RED, [0, 1.5, -0.6]);
  b.add('detail', slab([[-0.42, -0.24], [-0.36, -0.28], [0.42, 0.24], [0.36, 0.28]], 0.03), DARK, [0, 1.5, -0.57]);
});
/** Ropes with cloth: nobody goes past here */
export const cordon = () => make(479, { k: 0.8 }, (b) => {
  const at = [-3, -1, 1, 3]; for (const x of at) { b.pole([x, 0, 0], [x, 1.2, 0], 0.06, WOOD, { n: 5 }); b.add('stone', taper(0.4, 0.16, 0.4, 0.85), STONE, [x, 0, 0]); }
  for (let i = 0; i < 3; i++) { const x = at[i]; b.add('detail', limb([[x, 1.05, 0], [x + 1, 0.86, 0], [x + 2, 1.05, 0]], 0.025, 5, 4), ROPE); for (const d of [0.5, 1, 1.5]) b.add('detail', slab([[-0.12, 0], [0.12, 0], [0, -0.34]], 0.02), d === 1 ? CREAM : RED, [x + d, 0.9 - (d === 1 ? 0.04 : 0), 0]); }
});
/** A hole that somebody has dug already, the spade beside it, a stake where the tree should stand */
export const plantspot = () => make(480, { k: 0.8 }, (b) => {
  b.add('detail', grid(12, 2, (u, v) => { const a = -u * PI * 2, r = 0.5 + v * 0.75, k = 1 + 0.1 * sin(a * 3); return [cos(a) * r * k, 0.2 * sin(v * PI) + 0.02, sin(a) * r * k]; }), ['#7a5434']); b.add('detail', disc(12), ['#3d2a1c'], [0, 0.03, 0], [-PI / 2, 0, 0], 0.55);
  b.pole([1.25, 0, 0.5], [1.4, 1.35, 0.3], 0.035, PALE, { n: 5 }); b.add('shine', slab([[-0.14, 0], [0.14, 0], [0.12, -0.32], [0, -0.4], [-0.12, -0.32]], 0.03), ['#8a9096'], [1.25, 0.3, 0.5]);
  b.pole([0, 0, 0], [0, 1.5, 0], 0.04, WOOD, { n: 5 }); b.add('detail', slab([[0, 0], [0.42, -0.12], [0, -0.24]], 0.02), BLUE, [0.02, 1.48, 0]);
});

// ---------- Homecoming 2.0, land 2 ----------

/** Empty post with an open clamp beside a market: here a sign would fit in */
export const relic_holder = () => make(481, { k: 0.8 }, (b) => {
  b.add('stone', taper(0.9, 0.22, 0.9, 0.85), STONE); for (const s of [-1, 1]) { b.pole([s * 0.2, 0.15, 0], [s * 0.2, 1.05, 0], 0.07, WOOD, { n: 5 }); b.add('detail', lathe([[0.1, 0], [0.12, 0.06], [0.1, 0.12]], 7), ['#8d8f96'], [s * 0.2, 0.95, 0]); }
  b.wood(0.66, 0.1, 0.16, [0, 0.55, -0.12], undefined, DARK); b.add('detail', disc(9), ['#3a2c22'], [0, 0.23, 0], [-PI / 2, 0, 0], 0.17);
});
/** The stand of the fishmonger: a counter with fish on ice, an awning, scales with one pan for the weight (left) and one for the buyer */
export const fishstall = () => make(482, { k: 0.9 }, (b) => {
  b.wood(3.6, 0.1, 1.1, [0, 0.95, 0], undefined, PALE); b.wood(3.4, 0.75, 0.08, [0, 0.55, 0.48], undefined, ['#5b9cc0']); for (const x of [-1.6, 1.6]) for (const z of [-0.42, 0.42]) b.pole([x, 0, z], [x, 0.95, z], 0.06, WOOD, { n: 4 });
  for (const x of [-1.75, 1.75]) { b.pole([x, 0, 0.55], [x, 2.35, 0.55], 0.05, WOOD, { n: 5 }); b.pole([x, 0, -0.55], [x, 2.75, -0.55], 0.05, WOOD, { n: 5 }); }
  for (let i = 0; i < 6; i++) b.add('detail', slab([[-0.32, -0.75], [0.32, -0.75], [0.32, 0.75], [-0.32, 0.75]], 0.04), i % 2 ? CREAM : RED, [-1.6 + i * 0.64, 2.55, 0], [-PI / 2 + 0.33, 0, 0]);
  // Between the weights the balance: beam, a chain to the pan of the buyer at the right
  b.pole([-0.2, 1, -0.3], [-0.2, 1.75, -0.3], 0.045, ['#b98a3c'], { n: 6 }); b.pole([-0.7, 1.74, -0.3], [0.3, 1.62, -0.3], 0.03, ['#b98a3c'], { n: 5 });
  b.pole([0.27, 1.62, -0.3], [0.27, 1.15, -0.3], 0.012, ROPE, { n: 3 }); b.add('shine', lathe([[0, 0], [0.22, 0.03], [0.3, 0.12], [0.27, 0.12]], 11), ['#d9b25a'], [0.27, 1.04, -0.3], undefined, 1);
  b.add('shine', lathe([[0, 0], [0.24, 0.0], [0.27, 0.02], [0, 0.02]], 11), ['#d9b25a'], [-0.7, 1.0, -0.3]);
  for (let i = 0; i < 4; i++) fish(b, [-1.2 + i * 0.4, 1.06, 0.24], 1.3 + i * 0.12, 0.05);
});
/** Two weights that look the same. variant 0 is full, 1 has a hole in its foot, seen as soon as it hangs in the hand */
const weight = (seed, hollow) => () => make(seed, { k: 0.6 }, (b) => {
  b.add('shine', lathe([[hollow ? 0.13 : 0, 0], [0.24, 0], [0.26, 0.05], [0.24, 0.3], [0.1, 0.36], [0.07, 0.42], [0.12, 0.48], [0.09, 0.56], [0, 0.58]], 12), ['#c79a45', '#7a6a58']);
  if (hollow) b.add('detail', lathe([[0.13, 0], [0.1, 0.16], [0, 0.18]], 10), ['#2f2620'], undefined, undefined, 1, { side: 2 });
});
export const relic_full = weight(483, false), relic_hollow = weight(484, true);
/** Tub for putting out fires. variant 0 is full, 1 empty */
export const relic_tub = (variant = 0) => make(485 + variant, { k: 0.8 }, (b) => {
  b.add('detail', lathe([[0, 0.05], [0.72, 0.05], [0.9, 1.05], [0.82, 1.05], [0.66, 0.14], [0, 0.14]], 13), ['#b9793a'], undefined, undefined, 1, { tone: (v) => 0.85 + 0.17 * Math.abs(sin(Math.atan2(v.x, v.z) * 7)) });
  for (const y of [0.3, 0.82]) b.add('shine', lathe([[0.74 + y * 0.16, y], [0.77 + y * 0.16, y + 0.05], [0.74 + y * 0.17, y + 0.1]], 13), ['#8d8f96']); for (const s of [-1, 1]) b.wood(0.1, 0.42, 0.3, [s * 0.88, 1.1, 0], undefined, DARK);
  if (!variant) b.add('shine', disc(13), ['#4fa9d6'], [0, 0.93, 0], [-PI / 2, 0, 0], 0.8);
});
/** Pim's speech: a long sheet, one end still rolled up */
export const relic_sheet = () => make(487, { k: 0.6 }, (b) => {
  b.add('detail', grid(8, 1, (u, v) => [(u - 0.5) * 1.7, 0.07 + 0.06 * sin(u * 9), (v - 0.5) * 0.62]), ['#fff6de'], undefined, undefined, 1); b.add('detail', limb([[0.86, 0.11, -0.31], [0.86, 0.11, 0.31]], 0.09, 2, 8), ['#f2e3bd']);
  for (let i = 0; i < 9; i++) b.add('detail', slab([[-0.2, -0.014], [0.2, -0.014], [0.2, 0.014], [-0.2, 0.014]], 0.012), ['#5b5148'], [-0.68 + i * 0.16, 0.1 + 0.06 * sin((-0.68 + i * 0.16) / 1.7 * 9 + 4.5), (i % 2) * 0.03], [-PI / 2, 0, PI / 2]);
});
/** The basket on top of the load: open, with one big fish across it, the lid beside it */
export const openbasket = () => make(488, { k: 0.8 }, (b) => {
  pannier(b, [0, 0, 0], 0.4, false); fish(b, [0, 0.72, 0], 0.7, 0.06); pannier(b, [-1.05, 0, -0.35], 1.6, false); b.add('detail', lathe([[0, 0.06], [0.42, 0.02], [0.44, 0.06], [0.1, 0.14], [0, 0.18]], 9), ['#d9a458'], [0.85, 0, 0.35]);
});

// ---------- Homecoming 2.0, land 3 ----------

/** An old water mill without much water: stone below, planks above, wheel at the side, hatch towards +z */
export const mill = () => make(491, { k: 1, wobble: 0.03 }, (b) => {
  b.add('stone', taper(5.4, 2.3, 4.6, 0.97), STONE); b.wood(5.2, 1.9, 4.4, [0, 3.2, 0], undefined, ['#a86c3c', '#8c5830']);
  for (const s of [-1, 1]) b.add('detail', slab([[-3.1, -0.05], [3.1, -0.05], [3.1, 3.0], [-3.1, 3.0]], 0.16), ['#4d5a66'], [0, 4.0, s * 2.62], [s * -0.93, 0, 0]);
  for (const s of [-1, 1]) b.add('detail', flat([[-2.2, 0], [2.2, 0], [0, 1.72]]), ['#8c5830'], [s * 2.6, 4.12, 0], [0, s * PI / 2, 0], 1);
  b.wood(1.2, 1.9, 0.1, [-0.9, 0.95, 2.34], undefined, DARK); b.wood(1.0, 0.8, 0.1, [1.3, 1.5, 2.34], undefined, ['#d6a765']); b.wood(1.3, 0.1, 0.5, [1.3, 1.05, 2.5], undefined, PALE);
  b.add('shine', slab([[-0.4, -0.35], [0.4, -0.35], [0.4, 0.35], [-0.4, 0.35]], 0.05), ['#ffd98a'], [0.2, 3.3, 2.22]);
  b.at([-3.15, 1.9, 0], [0, PI / 2, 0], () => {
    for (const z of [-0.35, 0.35]) b.add('detail', limb([...Array(17)].map((_, i) => [cos(i / 8 * PI) * 1.75, sin(i / 8 * PI) * 1.75, z]), 0.09, 32, 4), WOOD);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; b.wood(0.5, 0.07, 0.86, [cos(a) * 1.72, sin(a) * 1.72, 0], [0, 0, a], PALE); b.pole([0, 0, 0], [cos(a) * 1.7, sin(a) * 1.7, 0], 0.05, WOOD, { n: 4 }); }
    b.pole([0, 0, -0.5], [0, 0, 0.9], 0.14, DARK, { n: 6 });
  });
  b.add('detail', disc(14), ['#d8d2c4'], [2.6, 0.06, 3.3], [-PI / 2, 0, 0], 0.62); b.add('stone', lathe([[0, 0], [0.62, 0], [0.62, 0.24], [0.16, 0.24]], 14), ['#c9c4b8'], [3.0, 0.02, 2.9]);
});
/** Small house of a carter, door towards +z */
export const cottage = () => make(492, { k: 1, wobble: 0.03 }, (b) => {
  b.add('stone', taper(4.2, 0.5, 3.6, 0.98), STONE); b.wood(4, 1.9, 3.4, [0, 1.4, 0], undefined, ['#8c5830', '#7a4b28']);
  for (const s of [-1, 1]) b.add('detail', slab([[-2.45, -0.05], [2.45, -0.05], [2.45, 2.55], [-2.45, 2.55]], 0.3), ['#7d8a4a', '#6d7a40'], [0, 2.2, s * 2.12], [s * -0.93, 0, 0]);
  for (const s of [-1, 1]) b.add('detail', flat([[-1.7, 0], [1.7, 0], [0, 1.36]]), ['#7a4b28'], [s * 2, 2.34, 0], [0, s * PI / 2, 0], 1);
  b.wood(0.95, 1.75, 0.1, [-0.5, 0.95, 1.76], undefined, ['#3d6f8f']); b.add('shine', slab([[-0.32, -0.3], [0.32, -0.3], [0.32, 0.3], [-0.32, 0.3]], 0.05), ['#ffd98a'], [0.95, 1.55, 1.74]);
  b.add('stone', taper(0.6, 1.5, 0.6, 0.9), STONE, [1.2, 3.1, -0.4]); b.at([1.5, 0, 2.2], 0.2, () => b.bench(1.1));
});
const sack = (b, p, turn, lean = 0) => b.at(p, [lean, turn, 0], () => b.add('detail', lathe([[0.26, 0], [0.29, 0.25], [0.08, 0.66], [0.13, 0.78]], 6), ['#e9dcbc', '#d8c79f']));
/** Ten sacks of flour in a row */
export const sackrow = () => make(493, { k: 0.8 }, (b) => { for (let i = 0; i < 10; i++) sack(b, [-2.7 + i * 0.6, 0, (i % 2) * 0.07], i * 1.3, i % 3 === 1 ? 0.08 : 0); });
/** All twenty on a handcart, by the evening of a day on which nothing has happened */
export const sackcart = () => make(494, { k: 0.8 }, (b) => {
  b.wood(3.2, 0.12, 1.7, [0, 0.75, 0], undefined, WOOD); for (const z of [-0.85, 0.85]) b.wood(3.2, 0.35, 0.08, [0, 0.98, z], undefined, PALE);
  for (const x of [-0.8, 0.8]) for (const z of [-1, 1]) b.at([x, 0.52, z], 0, () => { b.add('detail', limb([...Array(13)].map((_, i) => [cos(i / 6 * PI) * 0.48, sin(i / 6 * PI) * 0.48, 0]), 0.06, 24, 4), DARK); for (let i = 0; i < 6; i++) b.pole([0, 0, 0], [cos(i / 3 * PI) * 0.46, sin(i / 3 * PI) * 0.46, 0], 0.035, PALE, { n: 3 }); });
  for (const z of [-0.35, 0.35]) b.pole([1.6, 0.8, z], [3, 0.35, z], 0.05, WOOD, { n: 5 });
  for (let i = 0; i < 20; i++) { const y = i < 10 ? 0 : i < 18 ? 1 : 2, n = 5 - y, k = i - [0, 10, 18][y]; sack(b, [-1.25 + (k % n) * 0.6 + y * 0.3, 0.81 + y * 0.66, k < n ? -0.36 : 0.36], i * 0.9); }
});
/** What is left of Veit: his hat before the door */
export const veithat = () => make(495, { k: 0.5 }, (b) => { b.at([0, 0.06, 0], [0.12, 0, 0.1], () => { b.add('detail', lathe([[0.62, 0], [0.6, 0.04], [0.3, 0.05], [0.27, 0.34], [0.12, 0.42], [0, 0.4]], 14), ['#6a5236'], undefined, undefined, 1, { side: 2 }); b.add('detail', lathe([[0.31, 0.06], [0.3, 0.14]], 14), RED, undefined, undefined, 1, { side: 2 }); }); });
/** The clamp that carries a wall: a bracket of iron with two teeth, as long as an arm */
export const relic_clamp = () => make(496, { k: 0.7 }, (b) => {
  b.add('shine', limb([[-0.75, 0.1, 0], [-0.75, 0.72, 0], [-0.6, 0.86, 0], [0.6, 0.86, 0], [0.75, 0.72, 0], [0.75, 0.1, 0]], 0.09, 16, 5), ['#7f8790', '#5d646c']); for (const s of [-1, 1]) b.add('shine', lathe([[0.1, 0.16], [0.08, 0.05], [0, -0.06]], 6), ['#9aa2ab'], [s * 0.75, 0, 0]);
  b.add('detail', lathe([[0.13, 0], [0.15, 0.05], [0.13, 0.1]], 8), RED, [0, 0.81, 0]);
});

// ---------- Homecoming 2.0, land 4 ----------

/** Table under an awning of cloth at the edge of the own camp, a map on it, stones on its corners */
export const maptable = () => make(501, { k: 0.8 }, (b) => {
  b.wood(2.4, 0.1, 1.5, [0, 0.9, 0], undefined, PALE); for (const x of [-1, 1]) for (const z of [-0.6, 0.6]) b.pole([x, 0, z], [x * 0.9, 0.9, z * 0.9], 0.06, WOOD, { n: 4 });
  b.add('detail', grid(4, 2, (u, v) => [(u - 0.5) * 1.9, 0.965 + 0.015 * sin(u * 8), (v - 0.5) * 1.15]), ['#f4e6c2'], undefined, undefined, 1);
  b.add('detail', limb([[-0.8, 0.99, 0.3], [-0.3, 0.99, 0.05], [0.1, 0.99, 0.2], [0.7, 0.99, -0.35]], 0.018, 8, 3), RED); for (const [x, z] of [[-0.8, -0.4], [0.8, 0.4]]) b.add('stone', ball(5, 3), STONE, [x, 1.0, z], undefined, 0.09);
  for (const x of [-1.5, 1.5]) b.pole([x, 0, -0.9], [x, 2.4, -0.9], 0.05, WOOD, { n: 5 }); b.add('detail', grid(6, 2, (u, v) => [(u - 0.5) * 3.2, 2.4 - 0.2 * sin(u * PI) - v * 0.55, -0.9 + v * 1.5]), BLUE, undefined, undefined, 1);
});
/** Heap of boots with silver buckles on a chest, over it the coat of a captain */
export const coat = () => make(502, { k: 0.8 }, (b) => {
  b.wood(1.5, 0.62, 0.9, [0, 0.31, 0], undefined, WOOD); for (const x of [-0.5, 0.5]) b.wood(0.1, 0.66, 0.94, [x, 0.32, 0], undefined, ['#8d8f96'], { grain: false });
  for (let i = 0; i < 4; i++) b.at([-1.25 + i * 0.27, 0, 0.85 + 0.2 * (i % 2)], i * 0.5 - 0.4, () => { b.add('detail', lathe([[0.12, 0], [0.14, 0.14], [0.13, 0.6], [0.17, 0.64]], 6), ['#4a3628']); b.add('detail', ball(5, 3), ['#3c2b20'], [0, 0.09, 0.16], undefined, [0.12, 0.1, 0.23]); b.add('shine', disc(6), ['#eef3f7'], [0, 0.34, 0.145], undefined, 0.09); });
  b.add('detail', grid(8, 5, (u, v) => { const x = (u - 0.5) * 2.1, z = (v - 0.5) * 1.6, over = Math.max(0, Math.abs(z) - 0.45) * 1.25 + Math.max(0, Math.abs(x) - 0.75) * 1.1; return [x, 0.7 - over + 0.03 * sin(u * 14), z * 0.9]; }), ['#a3352c'], undefined, undefined, 1);
  b.add('detail', limb([[-0.55, 0.78, -0.42], [0, 0.86, -0.46], [0.55, 0.78, -0.42]], 0.13, 6, 5), ['#efe6d2']); for (const z of [-0.1, 0.2]) b.add('shine', disc(6), ['#f0c04a'], [0, 0.76, z], [-PI / 2, 0, 0], 0.07);
});
/** Two posts and a heavy bolt before a door, on it a crossed-out boot */
export const bathbolt = () => make(503, { k: 0.8 }, (b) => {
  for (const x of [-1.5, 1.5]) b.pole([x, 0, 0], [x, 1.7, 0], 0.11, WOOD, { n: 6 }); b.wood(3.6, 0.28, 0.16, [0, 1.05, 0.05], undefined, DARK); for (const x of [-0.9, 0.9]) b.wood(0.1, 0.4, 0.22, [x, 1.05, 0.05], undefined, ['#8d8f96']);
  b.wood(0.95, 0.75, 0.06, [0, 1.6, 0.1], undefined, PALE); b.add('detail', slab([[-0.16, -0.22], [0.24, -0.22], [0.24, -0.1], [0.0, -0.04], [0.0, 0.24], [-0.16, 0.24]], 0.03), ['#4a3628'], [0, 1.6, 0.15]); b.add('detail', slab([[-0.42, -0.04], [0.42, -0.04], [0.42, 0.04], [-0.42, 0.04]], 0.03), RED, [0, 1.6, 0.18], [0, 0, 0.7]);
});
/** The masons' plan in an open tube, a good metre long: slung across the back it sticks out on both sides */
export const relic_wallplan = () => make(504, { k: 0.6 }, (b) => {
  b.at([0, 0.4, 0], [0, 0, 0.8], () => { b.add('detail', lathe([[0, 0], [0.11, 0.02], [0.12, 0.85], [0.09, 0.85], [0.08, 0.1]], 10), ['#b06b34'], [0.42, 0, 0], [0, 0, PI / 2], 1); for (const x of [-0.3, 0.3]) b.add('shine', limb([[x - 0.05, 0, 0], [x + 0.05, 0, 0]], 0.135, 2, 10), ['#d9b25a']); b.add('detail', limb([[-0.3, 0, 0], [-0.68, 0, 0]], 0.082, 2, 9), ['#fff3d2']); b.add('detail', limb([[-0.5, 0, 0], [-0.56, 0, 0]], 0.09, 2, 9), RED); });
});
/** Sealed book with straps */
export const relic_marchbook = () => make(505, { k: 0.6 }, (b) => {
  b.wood(0.62, 0.05, 0.82, [0, 0.03, 0], undefined, ['#7a2f2a'], { grain: false }); b.wood(0.56, 0.13, 0.76, [0.01, 0.11, 0], undefined, ['#f4e6c2'], { grain: false }); b.wood(0.62, 0.05, 0.82, [0, 0.2, 0], undefined, ['#7a2f2a'], { grain: false });
  for (const z of [-0.22, 0.22]) b.wood(0.66, 0.24, 0.06, [0, 0.115, z], undefined, ['#c9a24a'], { grain: false }); b.add('shine', disc(9), RED, [0, 0.235, 0], [-PI / 2, 0, 0], 0.11);
});
