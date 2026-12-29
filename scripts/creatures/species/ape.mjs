// The ape, measured from scripts/drawings/tiere/creature-ape.webp with grid.py. All numbers are pixels of the drawing:
// x from the middle of the front view (to his left), y up from the ground line, z from the hip in the side view (ahead). No tail; he is drawn on his knuckles at every age.
import { both, ear, egg, limb, strand, trunk } from '../plan.mjs';
import { mouth } from '../mouth.mjs';

const G = [510, 1131, 1953];
export const drawing = 'creature-ape';
/** Length of the short fur as a share of the common one, by blob: face, ears, hands and feet are bare. */
export const furry = { nose: 0, nostril: 0, under: 0, over: 0, muzzle: 0, pad: 0, orb: 0, bridge: 0, chin: 0.02, cheek: 0.3, jowl: 0.35, brow: 0.22, shell: 0, ear: 0, root: 0.3, palm: 0.06, knuckle: 0, htoe: 0, curl: 0, thumb: 0, heel: 0.03, sole: 0, ftoe: 0, hallux: 0, breast: 0.75, skull: 0.9 };
/** The outline of the drawing lies that much outside the body, as shares of `fur`: only where he has a coat. */
export const coat = { ...furry, cheek: 0, jowl: 0, skull: 1, breast: 1 };
export const dense = { over: 2.6, muzzle: 2.2, curl: 1.2, thumb: 1.6, hallux: 1.6, knuckle: 1.2, sole: 1.1, heel: 1.1 };

/** Per age as in lion.mjs. hand: fingers from the forefinger outwards [x, z of the finger, radius], knuckles at `high`; foot: toes from the inner one outwards [x, z of the tip, radius]. */
export const ages = [
  { name: 'baby', metres: 0.0044, ground: G[0], fur: 9, hairy: { front: [[0, 0, 500, 300]], side: [[690, 0, 1000, 300]], back: [[0, 0, 1500, 275]] },
    views: { front: { box: [95, 40, 345, 476], mid: 266, nod: 0.08 }, side: { box: [540, 40, 420, 476], mid: 625 }, back: { box: [1080, 40, 330, 476], mid: 1247 }, head: { box: [1515, 10, 515, 504], mid: 1767, k: 1.86, level: 324, nod: 0.09, cut: 498 } },
    J: { hips: [0, 172, 18], spine: [0, 180, 66], chest: [0, 186, 135], neck: [0, 212, 185], head: [0, 245, 205], jaw: [0, 268, 205], armL: [68, 188, 175], foreL: [90, 115, 178], handL: [98, 50, 200], fingL: [110, 30, 236], fingTipL: [111, 10, 246], legL: [50, 160, 0], shinL: [62, 98, 6], footL: [70, 44, -25], toeL: [68, 18, 8], toeTipL: [66, 16, 45], earL: [76, 275, 203] },
    T: { hips: [62, 62], spine: [62, 62], chest: [62, 62], neck: [48, 48], nape: [46, 46], rump: 2 },
    arm: [[36, 40], [35, 40], [36, 36]], leg: [[42, 44, 2], [36, 40, 0], [36, 34, 4]],
    hand: { high: 27, f: [[70, 264, 14.5], [101, 256, 15], [128, 234, 14], [144, 207, 11.5]], thumb: [[66, 32, 222], [50, 13, 236], 12, 11], back: [98, 44, 208], thick: 21 },
    foot: { heel: [70, 24, -30], wide: 45, high: 25, t: [[62, 57, 13], [83, 47, 12.5], [100, 34, 12], [113, 17, 11]], hallux: [[50, 18, 8], [35, 15, 40], 15, 15] },
    ear: { c: [92, 277, 197], r: [30, 31.5, 8.5], yaw: 0.8 },
    head: { skull: [[0, 295, 208], [72, 72, 78]], brow: [[0, 330, 250], [65, 38, 40]], cheek: [[42, 262, 238], [28, 38, 44]], jowl: [[34, 240, 228], [29, 28, 40]], chin: [[0, 242, 252], [56, 32, 60]], muzzle: [[0, 248, 262], [54, 24, 55]], bridge: [[0, 306, 268], 13, [0, 283, 277], 9], pad: [[17, 252, 291], [23, 16, 22]], nose: [[0, 270, 300], [20, 8.5, 10]], nostril: [[10, 266, 310], [5.5, 3.4, 6]], under: [[0, 225, 290], [32, 11, 21]] },
    lip: { y: 233, corner: [44, 246, 277], back: 248, open: 0.26, loose: 1.1, arch: 0, taper: 0.5 }, eye: { at: [33, 288, 255], r: 30, turn: 0.04, wide: 0.77, up: 0.57, low: 0.44, slant: 0.02, reach: 1.34 } },
  { name: 'teenager', metres: 0.01148, ground: G[1], fur: 10, hairy: { front: [[0, 0, 500, 785]], side: [[715, 0, 1000, 800]], back: [[0, 0, 1500, 765]] },
    views: { front: { box: [85, 550, 360, 590], mid: 264 }, side: { box: [515, 550, 470, 590], mid: 615 }, back: { box: [1070, 550, 370, 590], mid: 1254 }, head: { box: [1515, 545, 515, 566], mid: 1771, k: 2, level: 840, nod: 0.05, cut: 1005 } },
    J: { hips: [0, 283, 14], spine: [0, 295, 75], chest: [0, 303, 155], neck: [0, 335, 213], head: [0, 379, 236], jaw: [0, 397, 238], armL: [64, 322, 200], foreL: [86, 200, 195], handL: [108, 74, 240], fingL: [118, 44, 288], fingTipL: [119, 12, 298], legL: [50, 266, -2], shinL: [58, 165, 12], footL: [76, 54, -36], toeL: [76, 20, 8], toeTipL: [74, 18, 55], earL: [66, 405, 239] },
    T: { hips: [56, 58], spine: [56, 58], chest: [58, 60], neck: [46, 46], nape: [42, 42], rump: 0 },
    arm: [[33, 36], [34, 42], [36, 38]], leg: [[38, 42, 2], [32, 34, 0], [33, 32, 2]],
    hand: { high: 38, f: [[88, 321, 17.5], [119, 312, 16], [142, 289, 14.5], [151, 260, 13]], thumb: [[80, 46, 262], [58, 16, 280], 13, 11.5], back: [108, 62, 250], thick: 25 },
    foot: { heel: [76, 27, -46], wide: 46, high: 27, t: [[64, 63, 14], [85, 53, 13.5], [102, 38, 13], [115, 14, 12]], hallux: [[54, 22, 8], [36, 17, 44], 17, 17] },
    ear: { c: [80, 408, 233], r: [28, 31, 8], yaw: 0.8 },
    head: { skull: [[0, 425, 240], [58, 62, 66]], brow: [[0, 453, 276], [54, 32, 43]], cheek: [[33, 388, 270], [24, 35, 42]], jowl: [[28, 366, 262], [26, 27, 38]], chin: [[0, 368, 290], [48, 30, 56]], muzzle: [[0, 380, 300], [47, 24, 49]], bridge: [[0, 437, 297], 12, [0, 411, 311], 8], pad: [[14, 383, 326], [21, 15, 22]], nose: [[0, 404, 333], [18, 7.6, 9.5]], nostril: [[9, 401.5, 342], [5, 3.1, 5.5]], under: [[0, 364, 328], [29, 10, 21]] },
    lip: { y: 371, corner: [41, 387, 306], back: 280, open: 0.26, loose: 1.1, arch: 0, taper: 0.5 }, eye: { at: [27.7, 422, 289.5], r: 24.5, turn: 0.02, wide: 0.77, up: 0.6, low: 0.43, slant: 0.02, reach: 1.34 } },
  { name: 'adult', metres: 0.01573, ground: G[2], fur: 15, hairy: { front: [[0, 0, 500, 1300], [165, 1300, 365, 1510]], side: [[740, 0, 1100, 1480]], back: [[0, 0, 1500, 1330]] },
    views: { front: { box: [35, 1175, 460, 786], mid: 264.5, nod: 0.05 }, side: { box: [512, 1175, 506, 786], mid: 600 }, back: { box: [1050, 1175, 470, 786], mid: 1285 }, head: { box: [1515, 1180, 515, 586], mid: 1782, k: 1.86, level: 1461, nod: 0.08, cut: 1660 } },
    J: { hips: [0, 445, 32], spine: [0, 466, 92], chest: [0, 488, 158], neck: [0, 552, 214], head: [0, 603, 248], jaw: [0, 607, 262], armL: [118, 520, 202], foreL: [126, 305, 226], handL: [129, 98, 288], fingL: [138, 60, 344], fingTipL: [139, 14, 356], legL: [74, 425, 20], shinL: [88, 255, 26], footL: [104, 76, -20], toeL: [98, 26, 40], toeTipL: [95, 24, 118], earL: [80, 622, 262] },
    T: { hips: [84, 86], spine: [88, 100], chest: [100, 104], neck: [74, 68], nape: [58, 54], rump: 0 },
    arm: [[54, 58], [58, 60], [55, 52]], leg: [[56, 60, 0], [48, 52, 0], [46, 46, 4]],
    hand: { high: 54, f: [[83, 383, 21.5], [122, 368, 20], [153, 334, 18.5], [180, 297, 17]], thumb: [[72, 66, 306], [50, 23, 324], 17, 15], back: [130, 84, 300], thick: 35 },
    foot: { heel: [104, 34, -28], wide: 56, high: 34, t: [[80, 127, 19], [110, 118, 18.5], [134, 99, 18], [153, 66, 17]], hallux: [[62, 30, 42], [46, 23, 92], 23, 23] },
    ear: { c: [99, 626, 256], r: [33, 35, 9.5], yaw: 0.8 },
    head: { skull: [[0, 643, 265], [68, 60, 75]], brow: [[0, 657, 302], [60, 36, 55]], cheek: [[40, 588, 300], [28, 42, 50]], jowl: [[35, 556, 285], [30, 33, 45]], chin: [[0, 553, 326], [59, 38, 67]], muzzle: [[0, 580, 336], [58, 29, 61]], bridge: [[0, 641, 338], 14, [0, 615, 350], 9], pad: [[18, 584, 367], [25, 20, 26]], nose: [[0, 602, 376], [23, 9.5, 11.5]], nostril: [[11.5, 599, 387], [6, 3.8, 6.5]], under: [[0, 553, 372], [38, 14, 25]] },
    lip: { y: 562, corner: [53, 582, 344], back: 312, open: 0.26, loose: 1.1, arch: 0, taper: 0.5 }, eye: { at: [31, 622, 329], r: 27, turn: 0.06, wide: 0.775, up: 0.5, low: 0.37, slant: 0.02, reach: 1.34 } }
];

/** Directions at rest: he spends his life on his knuckles, so nearer to that than to standing, arms well ahead of the thighs. */
export const rest = { hips: [0, 0.55, 0.835], spine: [0, 0.55, 0.835], chest: [0, 0.55, 0.835], neck: [0, 0.62, 0.78], arm: [0.3, -0.86, 0.41], fore: [0.06, -0.9, 0.43], hand: [0, -0.7, 0.71], fing: [0, -0.8, 0.6], leg: [0.12, -0.98, 0.1], shin: [0.08, -0.95, -0.3], foot: [0, -0.8, 0.6], toe: [0, -0.05, 1] };

/** Where the bones point when he stands up to carry, throw or fight: knees bent, back a little round. Bones that are not named stay as drawn. */
export const stand = { hips: [0, 0.97, 0.24], spine: [0, 0.98, 0.2], chest: [0, 0.94, 0.34], neck: [0, 0.76, 0.65], arm: [0.34, -0.94, 0.06], fore: [0.06, -0.95, 0.3], hand: [-0.04, -0.98, 0.18], fing: [-0.04, -0.98, 0.18], leg: [0.2, -0.93, 0.3], shin: [0.04, -0.96, -0.28] };

/** Hand on its knuckles: back of the hand, row of knuckles, four curled fingers, thumb. */
const fist = (A) => { const H = A.hand, [p, q] = [H.f[0], H.f[3]], h = H.high; return [
  { n: 'palm', bone: 'handL', a: H.back, b: [(p[0] + q[0]) / 2 - 2, h + H.thick * 0.3, (p[1] + q[1]) / 2 - H.thick * 0.85], ra: A.arm[2][0] * 0.88, rb: H.thick * 1.3, s: [1, 0.8, 1], sb: [1, 0.66, 0.8], k: 10 },
  { n: 'knuckle', bone: 'handL', a: [p[0] + 3, h + 2, p[1] - p[2] * 1.3], b: [q[0] - 4, h - 1, q[1] - q[2] * 1.1], ra: H.thick * 0.66, rb: H.thick * 0.58, k: 7 },
  ...H.f.flatMap(([x, z, r], i) => [{ n: `htoe${i}`, bone: 'fingL', a: [x, h + r * 0.15, z - r * 1.2], b: [x, r * 1.02, z - r], ra: r * 0.98, rb: r, k: 2.5 }, { n: `curl${i}`, bone: 'fingL', a: [x, r * 0.94, z - r * 1.2], b: [x - 1, r * 0.8, z - r * 3], ra: r * 0.9, rb: r * 0.72, k: 3 }]),
  { n: 'thumb', bone: 'handL', a: H.thumb[0], b: H.thumb[1], ra: H.thumb[2], rb: H.thumb[3], k: 5 }]; };
/** Foot that grips: heel, sole, four toes, the big one set apart like a thumb. */
const grip = (A) => { const F = A.foot, ball = A.J.toeL; return [
  { n: 'heel', bone: 'footL', a: F.heel, b: [ball[0], ball[1] + F.high * 0.2, ball[2] - 4], ra: F.wide * 0.9, rb: F.wide * 1.02, s: [1, F.high / F.wide / 0.9, 0.86], sb: [1, F.high / F.wide * 0.96, 0.8], k: 11 },
  ...F.t.map(([x, z, r], i) => ({ n: `ftoe${i}`, bone: 'toeL', a: [ball[0] + (x - ball[0]) * 0.86, r * 1.2, z - r * 3.6], b: [x, r * 1.05, z - r], ra: r * 1.05, rb: r, s: [1, 1.1, 1], sb: [1, 1.05, 1], k: 4 })),
  { n: 'hallux', bone: 'toeL', a: F.hallux[0], b: F.hallux[1], ra: F.hallux[2], rb: F.hallux[3], k: 6 }]; };

/** The body of one age. All ages give the same blobs in the same order. */
export function blobs(A) {
  const { J, head: H } = A, [bz, br, nz, nr] = H.bridge;
  return [
    ...trunk(J, A.T).map((b) => (b.n === 'throat' ? { ...b, soft: 8 } : b)),
    ...both([...limb(['upper', 'lower'], ['armL', 'foreL'], J, ['armL', 'foreL', 'handL'], A.arm), ...fist(A), ...limb(['thigh', 'calf'], ['legL', 'shinL'], J, ['legL', 'shinL', 'footL'], A.leg), ...grip(A)]),
    egg('skull', 'head', ...H.skull, { k: 14 }), egg('brow', 'head', ...H.brow, { k: 16 }), ...both([egg('cheek', 'head', ...H.cheek, { k: 18 }), egg('jowl', 'jaw', ...H.jowl, { k: 18 })]), egg('chin', 'jaw', ...H.chin, { k: 16 }), egg('under', 'jaw', ...H.under, { k: 12 }), egg('over', 'head', [0, A.lip.y * 2 - H.under[0][1] + 1, H.under[0][2] + 1], H.under[1], { k: 12 }), egg('muzzle', 'head', ...H.muzzle, { k: 14 }),
    { n: 'bridge', bone: 'head', a: bz, b: nz, ra: br, rb: nr, k: 7 }, ...both([egg('orb', 'head', A.eye.at, [A.eye.r + 1, A.eye.r + 1, A.eye.r], { k: 9 }), egg('pad', 'head', ...H.pad, { k: 10 })]), egg('nose', 'head', ...H.nose, { k: 6 }), ...both([egg('nostril', 'head', ...H.nostril, { k: 2, cut: true })]),
    ...both([{ n: 'root', bone: 'head', a: [H.skull[1][0] * 0.75, A.ear.c[1], A.ear.c[2] + 8], b: [A.ear.c[0] - A.ear.r[0] * 0.4, A.ear.c[1] - 2, A.ear.c[2] + A.ear.r[0] * 0.3], ra: A.ear.r[1] * 0.6, rb: A.ear.r[2] * 1.3, k: 8 }]), ...both(ear(A.ear.c, A.ear.r, A.ear.yaw, 0, 0.7))
  ];
}

/** Long hair, see lion.mjs. It stands away from the head in soft curves (`rise`), a beard falls round the face, shaggy locks cover back, arms and legs. */
const Q = (z, ...l) => l.map(([w, ...p]) => ({ w, p: p.map(([x, y], i) => [x, y, z[Math.min(i, z.length - 1)]]) }));
export const locks = 440;
export const beard = true;
/** Grey brows of the wicked one, kind 4: they grow with it */
const brows = (at, k) => [{ bone: 'head', kind: 4, at, spread: [25 * k, 8 * k, 8], dir: [1, 0.3, -0.1], lift: 0.2, len: 29 * k, wide: 7 * k, n: 34 }];
/** Hair that grows out of the edge of the bare face: over the forehead and at the temples */
const edge = (top, side, k) => [{ bone: 'head', at: top, spread: [27 * k, 7 * k, 8], dir: [0.35, 1, -0.5], lift: 0.3, len: 27 * k, wide: 5.5 * k, n: 38 }, { bone: 'head', at: side, spread: [4, 24 * k, 8], dir: [0.6, 0.1, -0.8], lift: 0.3, len: 24 * k, wide: 5 * k, n: 14 }];
export const mane = [
  { middle: [0, 285, 190], part: [0, 356, 262], face: [[0, 280, 278], [74, 84, 66]],
    hull: [egg('m1', 'head', [0, 322, 192], [84, 66, 80], { k: 20 }), egg('m2', 'head', [0, 275, 172], [72, 62, 66], { k: 20 }), egg('m3', 'neck', [0, 232, 196], [58, 38, 48], { k: 20 })],
    long: (p) => (p[1] > 300 ? 74 : p[1] < 240 ? 34 : 58), fit: [], lift: 9, rise: 34, bangs: 366, wide: 4.6, big: 1.2, wreath: { n: 130, edge: [0.93, 1.14], brow: [0.02, 1.25, 0.5], from: 1.35, to: 3.02, len: 32, deep: 0.55 }, sweep: 0.15, tufts: [...brows([40, 331, 285], 0.95), ...edge([25, 352, 270], [52, 322, 245], 1)],
    quiff: Q([262, 262, 258, 252], [5.0, [1772, 208], [1770, 150], [1778, 85], [1812, 28]], [4.3, [1752, 206], [1738, 150], [1742, 92], [1730, 30]], [4.3, [1800, 200], [1812, 150], [1840, 90], [1898, 72]], [4.3, [1735, 202], [1708, 150], [1690, 95], [1610, 88]], [4.3, [1825, 206], [1856, 165], [1890, 120], [1934, 99]], [4.3, [1705, 206], [1668, 160], [1630, 122], [1569, 130]], [3.7, [1850, 214], [1896, 180], [1930, 145], [1975, 160]], [6, [1680, 214], [1630, 182], [1580, 160], [1535, 200]]) },
  { middle: [0, 418, 220], part: [0, 474, 292], face: [[0, 408, 312], [60, 72, 56]],
    hull: [egg('m1', 'head', [0, 446, 226], [70, 60, 78], { k: 18 }), egg('m2', 'head', [0, 405, 204], [62, 60, 68], { k: 18 }), egg('m3', 'neck', [0, 362, 226], [50, 36, 46], { k: 18 })],
    long: (p) => (p[1] > 425 ? 66 : p[1] < 370 ? 34 : 52), fit: [], lift: 9, rise: 30, bangs: 484, wide: 4.4, big: 1.2, wreath: { n: 130, edge: [0.93, 1.14], brow: [0.02, 1.25, 0.5], from: 1.35, to: 3.02, len: 34, deep: 0.55 }, sweep: 0.15, tufts: [...brows([34, 458, 313], 0.85), ...edge([22, 472, 300], [45, 446, 275], 0.85)],
    quiff: Q([292, 292, 288, 280], [5.0, [1776, 725], [1776, 665], [1786, 610], [1820, 564]], [4.3, [1750, 722], [1738, 670], [1722, 620], [1733, 575]], [4.3, [1800, 718], [1816, 665], [1840, 620], [1862, 588]], [4.3, [1735, 724], [1705, 675], [1690, 625], [1642, 630]], [4.3, [1828, 724], [1870, 690], [1910, 660], [1970, 670]], [4.3, [1712, 730], [1672, 700], [1630, 685], [1575, 705]], [3.7, [1850, 732], [1900, 715], [1945, 700], [1985, 712]], [6, [1690, 738], [1640, 725], [1600, 725], [1552, 742]]) },
  { middle: [0, 620, 238], part: [0, 690, 318], face: [[0, 604, 348], [70, 90, 66]],
    hull: [egg('m1', 'head', [0, 664, 250], [76, 58, 80], { k: 20 }), egg('m2', 'head', [0, 606, 214], [76, 60, 72], { k: 24 }), egg('m3', 'neck', [0, 548, 252], [74, 50, 62], { k: 24 })],
    long: (p) => (p[1] > 660 ? 52 : p[1] < 570 ? 62 : 52), fit: [], lift: 11, rise: 17, bangs: 700, wide: 6.4, big: 1.2, wreath: { n: 130, edge: [0.95, 1.14], brow: [0.02, 1.1, 0.45], from: 1.2, to: 3.05, len: 70, deep: 0.5 }, sweep: 0.15, tufts: [...brows([36, 662, 350], 1.1), ...edge([22, 690, 340], [46, 660, 310], 1)],
    quiff: Q([326, 322, 312, 300], [5.6, [1782, 1325], [1776, 1285], [1788, 1240], [1812, 1206]], [5.0, [1762, 1322], [1745, 1280], [1752, 1235], [1745, 1200]], [5.0, [1808, 1320], [1826, 1280], [1838, 1240], [1838, 1212]], [5.0, [1740, 1325], [1712, 1285], [1690, 1255], [1650, 1262]], [5.0, [1832, 1328], [1862, 1295], [1888, 1275], [1903, 1255]], [5.0, [1715, 1335], [1680, 1305], [1650, 1290], [1610, 1320]], [4.3, [1856, 1335], [1890, 1312], [1916, 1302], [1935, 1310]], [4.3, [1700, 1345], [1660, 1330], [1625, 1330], [1600, 1348]]) }
];
/** The drawing already shows the line between his lips */
export const ink = 0;
/** Paint also from slanting views and close beside a limb in front: no gaps on back and cheeks */
export const bold = true;
/** Inside of the mouth */
export const gullet = [92, 30, 28], cheeks = [0.9, 1];
/** Shaggy coat, see step-hair.mjs */
export const shag = { n: 510, from: 0.3, ages: [{ len: 36, wide: 6.4, lift: 0.62, hang: 0.05 }, { len: 44, wide: 7.2, lift: 0.56, hang: 0.06 }, { len: 70, wide: 11.5, lift: 0.52, hang: 0.07 }] };

const SPIKE = ['#6b5a49', '#efe5cf'], NAIL = ['#8d5f4a', '#a87a60'];
/** Spike of bone: root, tip, half width; a little curved backwards */
const spike = (bone, [a, b, r], size) => strand(bone, [a, a.map((x, i) => x * 0.45 + b[i] * 0.55 + [0, r * 0.75, r * 0.3][i]), b], [r * 1.2, r * 0.86, 0.4], [0, size], SPIKE, { ring: 0.07, seg: 5, n: 6 });
/** The tip comes nearer to the root */
const short = (p, q, k) => p.map((x, i) => x + (q[i] - x) * k);
const CROWN = [[[0, 678, 294], [0, 794, 264], 18], [[0, 686, 234], [0, 788, 172], 16.5], [[0, 676, 194], [0, 736, 112], 15], [[25, 684, 292], [40, 776, 276], 11], [[29, 682, 248], [60, 772, 208], 13], [[47, 668, 278], [92, 738, 250], 11], [[56, 650, 262], [116, 694, 236], 9], [[28, 674, 208], [62, 744, 146], 12]];
const BACK = [['chest', [0, 622, 138], [0, 660, 72], 14], ['chest', [108, 592, 138], [170, 638, 100], 14], ['armL', [154, 566, 150], [226, 610, 116], 15], ['armL', [190, 536, 140], [252, 554, 104], 12], ['chest', [56, 600, 76], [82, 636, 18], 11], ['spine', [66, 580, 40], [90, 612, -16], 11], ['spine', [80, 554, 20], [102, 576, -48], 13]];
/** Golden cracks in the fur of the shoulders, traced on the wicked sheet: from the side [z, y], from the front [x, y] */
export const veins = [
  { view: 'side', line: [[156, 575], [117, 561], [65, 547], [31, 526], [-4, 496], [-16, 478]] }, { view: 'side', line: [[156, 575], [133, 536], [123, 513], [100, 483], [88, 453]] },
  { view: 'front', line: [[143, 565], [168, 547], [205, 508]] }, { view: 'front', line: [[124, 543], [134, 526], [155, 463], [173, 399]] }
];
/** Nails when good, claws when wicked; tusks from the corners of the mouth; spikes of bone only on the wicked adult */
export function hard(A, list) {
  const a = ages.indexOf(A), k = [0.62, 0.8, 1][a], out = [], one = (s, p) => [p[0] * s, p[1], p[2]];
  for (const b of list) { // claws grow out at the front of the curled fingers and at the ends of the toes
    const finger = /^htoe/.test(b.n), toe = /^(ftoe|hallux)/.test(b.n); if (!finger && !toe) continue; const s = b.n.endsWith('L') ? 1 : -1, r = b.rb, [x, y, z] = b.b, l = [13, 19, 34][a], q = finger ? [x, y + r * 0.95, z + r * 0.74] : [x, y + r * 0.5, z + r * 0.62];
    out.push(strand(b.bone, finger ? [q, [x + s, y + r * 0.2, z + r * 1.34], [x + s, Math.max(1.2, y - l * 0.34), z + r * 1.22 + l * 0.12]] : [q, [q[0] + s, q[1] - l * 0.12, q[2] + l * 0.5], [q[0] + s, Math.max(1.5, q[1] - l * 0.75), q[2] + l * 0.8]], [r * 0.56, r * 0.46, 0.4], [0, [0.55, 0.8, 1][a]], ['#3b2c25', '#1a1312'], { seg: 4, n: 5 }));
    if (toe) out.push(strand(b.bone, [[x, y + r * 0.72, z - r * 0.1], [x, y + r * 0.62, z + r * 0.42], [x, y + r * 0.3, z + r * 0.78]], [r * 0.45, r * 0.5, r * 0.4], [1, 0], NAIL, { flat: 0.3, seg: 2, n: 7 })); }
  const F = [{ x: 27, z: 301, long: 9, wide: 3.6 }, { x: 27, z: 335, long: 14, wide: 4.4 }, { x: 34, z: 383, long: 26, wide: 7.6, drop: 9 }][a], move = [[0, -372, -56], [0, -237, -22], [0, 0, 0]][a], put = (p) => p.map((v, i) => v * (i === 0 ? k : 1) + move[i]);
  out.push(...mouth(A, list, { set: 'ape', even: true, inset: 0.32, roof: [0.74, 0.1], young: [1, 0.5, 0][a], out: { up: F } }));
  for (const [p, q, r] of CROWN) for (const s of p[0] ? [1, -1] : [1]) out.push(spike('head', [one(s, put(p)), one(s, put(short(p, q, 0.7))), r * k * 0.86], a === 2 ? 1 : 0));
  for (const [bone, p, q, r] of BACK) for (const s of p[0] ? [1, -1] : [1]) out.push(spike(s > 0 ? bone : bone.replace(/L$/, 'R'), [one(s, put(p)), one(s, put(short(p, q, 0.74))), r * k * 0.9], a === 2 ? 1 : 0));
  return out;
}
export const eyes = { iris: ['#b5681a', '#5c2c0b', '#220d05'], fire: ['#f7d774', '#dca63a', '#6b4612'], lid: ['#b9813f', '#8a6a4c'], wide: 0.49, pupil: 0.74, edge: 'soft', cross: 0.17, smile: 0.1, grin: 0.42, squint: 0.2, lids: 'skin' };
