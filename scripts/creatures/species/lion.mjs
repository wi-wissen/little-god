// The lion, measured from scripts/drawings/tiere/creature-lion.webp with grid.py. All numbers are pixels of the drawing:
// x from the middle of the front view (to his left), y up from the ground line, z from the hip in the side view (ahead).
import { smooth } from '../more.mjs';
import { both, claws, ear, egg, limb, paw, strand, tail, trunk, whiskers } from '../plan.mjs';
import { mouth } from '../mouth.mjs';

const G = [494, 1052, 1972];
export const drawing = 'creature-lion';
/** Length of the short fur as a share of the common one, by blob: places the drawing shows bare or shaggy. */
export const furry = { nose: 0, nostril: 0, under: 0.1, pad: 0, lobe: 0, orb: 0.3, bridge: 0.25, chin: 0.5, brow: 0.2, shell: 0.35, ear: 1, fpalm: 0.8, hpalm: 0.8, breast: 1.4, throat: 1.4, cheek: 1.05, jowl: 1 };

/** Per age: metres per pixel, the views with their boxes, joints, radii, face. `nod`: how far the head is bent down against the side view (radians). */
export const ages = [
  { name: 'baby', hairy: { front: [[0, 0, 500, 262]], side: [[725, 0, 1000, 285], [0, 0, 612, 320]], back: [[0, 0, 1500, 268], [1222, 240, 1272, 340]] }, metres: 0.00432, ground: G[0], fur: 5,
    views: { front: { box: [90, 20, 330, 482], mid: 261, nod: 0.17 }, side: { box: [500, 20, 500, 482], mid: 640 }, back: { box: [1090, 20, 310, 482], mid: 1246, nod: 0.05 }, head: { box: [1470, 10, 560, 462], mid: 1746, k: 1.69, level: 272, nod: 0.17, cut: 425 } },
    J: { hips: [0, 163, 2], spine: [0, 166, 62], chest: [0, 162, 142], neck: [0, 192, 192], head: [0, 240, 202], jaw: [0, 285, 188], armL: [52, 154, 174], foreL: [60, 98, 168], handL: [60, 52, 173], fingL: [60, 25, 190], fingTipL: [60, 24, 240], legL: [52, 150, -2], shinL: [60, 104, 16], footL: [62, 72, -44], toeL: [64, 25, -46], toeTipL: [66, 24, 12], earL: [88, 322, 180], tail1: [0, 196, -34], tail2: [0, 188, -66], tail3: [0, 204, -90], tail4: [0, 230, -98], tail5: [0, 258, -88], tailTip: [0, 290, -78] },
    far: { armL: [0, 0, 22], legL: [0, 0, 40] },
    T: { hips: [72, 64], spine: [68, 62], chest: [72, 62], neck: [62, 50], nape: [60, 56], rump: 4 },
    arm: [[36, 42], [35, 36], [34, 33], [36, 32]], leg: [[40, 48, 2], [40, 42, -4], [35, 36], [38, 36, 2]],
    hand: { w: 44, h: 23, toe: 13, back: 8, palm: 0, tall: 1.75 }, foot: { w: 47, h: 23, toe: 14, back: 8, palm: 6, tall: 1.65 }, tail: [15, 15, 14, 13, 11, 9],
    ear: { c: [108, 330, 172], r: [50, 54, 17], yaw: 0.55 },
    head: { skull: [[0, 312, 195], [98, 78, 86]], brow: [[0, 345, 232], [76, 42, 56]], cheek: [[60, 266, 215], [48, 42, 54]], chin: [[0, 248, 282], [54, 31, 50]], bridge: [[0, 312, 282], 32, [0, 298, 312], 25], pad: [[24, 282, 310], [28, 27, 28]], nose: [[0, 299, 335], [28, 12, 13]], nostril: [[15, 296, 345], [6, 4.5, 8]], under: [[0, 257, 318], [36, 19, 19]], jowl: [[44, 250, 235], [46, 32, 50]] },
    brows: [[1788, 176, 7], [1819, 176, 6.5], [1857, 199, 4], [1883, 234, 1]], lip: { ink: 1.7, end: 0.94, arch: 0, taper: 0.55, y: 271, corner: [50, 285, 292], back: 262, open: 0.36 }, eye: { at: [42, 320, 262], r: 30, turn: 0.28, wide: 0.92, up: 0.64, low: 0.46, slant: -0.02 } },
  { name: 'teenager', hairy: { front: [[0, 0, 500, 830]], side: [[700, 0, 1000, 812], [880, 0, 1000, 905], [0, 0, 566, 1052]], back: [[0, 0, 1500, 790], [1215, 700, 1282, 1052]] }, metres: 0.01006, ground: G[1], fur: 5,
    views: { front: { box: [105, 520, 340, 545], mid: 247, nod: 0.13 }, side: { box: [410, 520, 600, 545], mid: 620 }, back: { box: [1115, 520, 265, 545], mid: 1247, nod: 0.05 }, head: { box: [1510, 520, 490, 520], mid: 1750, k: 1.94, level: 758, nod: 0.13, cut: 930 } },
    J: { hips: [0, 216, 4], spine: [0, 224, 80], chest: [0, 224, 168], neck: [0, 262, 226], head: [0, 336, 240], jaw: [0, 357, 236], armL: [54, 212, 216], foreL: [58, 132, 208], handL: [55, 56, 217], fingL: [57, 24, 240], fingTipL: [58, 23, 295], legL: [50, 206, 0], shinL: [58, 152, 34], footL: [62, 98, -46], toeL: [67, 24, -44], toeTipL: [70, 23, 13], earL: [70, 402, 222], tail1: [0, 262, -44], tail2: [0, 218, -76], tail3: [0, 172, -92], tail4: [0, 134, -106], tail5: [0, 104, -132], tailTip: [0, 66, -152] },
    far: { armL: [0, 0, 26], legL: [0, 0, 48] },
    T: { hips: [68, 62], spine: [66, 58], chest: [70, 62], neck: [60, 54], nape: [52, 50], rump: 4 },
    arm: [[33, 44], [34, 38], [28, 28], [32, 28]], leg: [[40, 56, 4], [38, 46, -4], [31, 33], [34, 30, 0]],
    hand: { w: 42, h: 22, toe: 12.5, back: 6, palm: 0, tall: 1.75 }, foot: { w: 45, h: 22, toe: 13.5, back: 8, palm: 6, tall: 1.65 }, tail: [16, 15, 14, 13, 11, 8],
    ear: { c: [83, 409, 216], r: [42, 34, 14], yaw: 0.75 },
    head: { skull: [[0, 394, 232], [74, 62, 72]], brow: [[0, 412, 266], [60, 36, 47]], cheek: [[45, 346, 254], [35, 37, 45]], chin: [[0, 327, 316], [41, 25, 46]], bridge: [[0, 384, 312], 27, [0, 370, 341], 21], pad: [[19, 354, 341], [22, 23, 25]], nose: [[0, 368, 363], [22, 10, 11]], nostril: [[12, 366, 371], [5, 3.6, 7]], under: [[0, 326, 344], [28, 16, 18]], jowl: [[34, 332, 272], [34, 28, 42]] },
    brows: [[1790, 691, 6.5], [1813, 691, 6], [1841, 707, 4], [1858, 735, 1]], lip: { ink: 1.4, end: 0.94, arch: 0, taper: 0.55, y: 339, corner: [41, 355, 320], back: 292, open: 0.36 }, eye: { at: [28, 391, 294], r: 25, turn: 0.28, wide: 0.86, up: 0.63, low: 0.46, slant: 0 } },
  { name: 'adult', hairy: { front: [[0, 0, 500, 1395], [355, 1780, 500, 1972]], side: [[0, 0, 830, 1530], [800, 0, 1000, 1585], [0, 0, 640, 1972]], back: [[0, 0, 1500, 1490], [1200, 1600, 1290, 1972]] }, metres: 0.01359, ground: G[2], fur: 5,
    views: { front: { box: [50, 1078, 385, 905], mid: 253, nod: 0.09 }, side: { box: [412, 1078, 480, 905], mid: 715 }, back: { box: [1052, 1078, 380, 905], mid: 1243, nod: 0.03 }, head: { box: [1450, 1078, 598, 715], mid: 1763, k: 1.94, level: 1379, nod: 0.09, cut: 1560 } },
    J: { hips: [0, 322, 2], spine: [0, 412, 36], chest: [0, 500, 50], neck: [0, 602, 44], head: [0, 690, 46], jaw: [0, 707, 50], armL: [106, 562, 36], foreL: [134, 466, 34], handL: [143, 376, 64], fingL: [146, 332, 78], fingTipL: [143, 276, 90], legL: [56, 318, 0], shinL: [73, 226, 26], footL: [73, 142, -14], toeL: [88, 32, 22], toeTipL: [94, 31, 113], earL: [72, 752, 28], tail1: [0, 338, -60], tail2: [0, 288, -96], tail3: [0, 232, -106], tail4: [0, 182, -110], tail5: [0, 142, -132], tailTip: [0, 84, -166] },
    far: {},
    T: { hips: [76, 64], spine: [72, 62], chest: [92, 70], neck: [66, 52], nape: [54, 48], rump: -22 },
    arm: [[38, 50], [41, 43], [36, 34], [38, 38]], leg: [[50, 66, 6], [41, 48, -4], [32, 42], [42, 42, -6]],
    hand: { w: 40, h: 32, toe: 13, back: 14, palm: -2, tall: 1.7, arch: 6 }, foot: { w: 56, h: 30, toe: 16.5, back: 20, palm: 24, tall: 1.8 }, tail: [21, 18, 16, 15, 12, 8],
    ear: { c: [82, 754, 20], r: [42, 38, 15], yaw: 0.8 },
    head: { skull: [[0, 750, 60], [74, 60, 62]], brow: [[0, 765, 72], [60, 34, 46]], cheek: [[46, 706, 68], [35, 38, 46]], chin: [[0, 684, 114], [41, 26, 44]], bridge: [[0, 744, 106], 27, [0, 729, 136], 21], pad: [[19, 713, 136], [22, 23, 26]], nose: [[0, 726, 157], [22, 10, 11]], nostril: [[12, 724, 165], [5, 3.6, 7]], under: [[0, 685, 139], [28, 16, 19]], jowl: [[34, 690, 74], [34, 28, 42]] },
    brows: [[1800, 1310, 6.5], [1825, 1308, 6], [1859, 1326, 4], [1879, 1358, 1]], lip: { ink: 1.2, arch: 0, taper: 0.55, y: 698, corner: [40, 713, 116], back: 88, open: 0.36 }, eye: { at: [32, 743, 88], r: 25, turn: 0.28, wide: 0.88, up: 0.63, low: 0.46, slant: 0.01 } }
];

/** The body of one age. All ages give the same blobs in the same order. */
export function blobs(A) {
  const { J, head: H } = A, [bz, br, nz, nr] = H.bridge;
  return [
    ...trunk(J, A.T),
    ...both([...limb(['upper', 'lower', 'wrist'], ['armL', 'foreL', 'handL'], J, ['armL', 'foreL', 'handL', 'fingL'], A.arm), ...paw('h', ['handL', 'fingL'], J.handL, J.fingL, J.fingTipL, A.hand), ...limb(['thigh', 'calf', 'hock'], ['legL', 'shinL', 'footL'], J, ['legL', 'shinL', 'footL', 'toeL'], A.leg), ...paw('f', ['toeL', 'toeL'], J.footL, J.toeL, J.toeTipL, A.foot)]),
    ...tail(J, A.tail),
    egg('skull', 'head', ...H.skull, { k: 14 }), egg('brow', 'head', ...H.brow, { k: 16 }), ...both([egg('cheek', 'head', ...H.cheek, { k: 16 }), egg('jowl', 'jaw', ...H.jowl, { k: 14 })]), egg('chin', 'jaw', ...H.chin, { k: 12 }), egg('under', 'jaw', ...H.under, { k: 9 }),
    { n: 'bridge', bone: 'head', a: bz, b: nz, ra: br, rb: nr, k: 12 }, ...both([egg('orb', 'head', A.eye.at, [A.eye.r + 1, A.eye.r + 1, A.eye.r], { k: 14 }), egg('pad', 'head', ...H.pad, { k: 7 })]), egg('lobe', 'head', [0, A.lip.y + H.pad[1][1] * 0.33, H.pad[0][2] - 1], [H.pad[1][0] * 0.62, H.pad[1][1] * 0.5, H.pad[1][2] - 3], { k: 6 }) /* closes the notch under the nose */, egg('nose', 'head', ...H.nose, { k: 3 }), ...both([egg('nostril', 'head', ...H.nostril, { k: 2, cut: true })]),
    ...both(ear(A.ear.c, A.ear.r, A.ear.yaw))
  ];
}

/** Tufts: soft locks at chest and elbows. at: place on his left (mirrored), spread, dir, len, n locks; same list for all ages */
const tufts = (chest, elbow, k) => [
  { bone: 'chest', at: chest, spread: [24, 40, 10], dir: [0.1, -0.95, 0.42], len: 36 * k, wide: 7 * k, n: 16 },
  { bone: 'fore', at: elbow, spread: [12, 24, 8], dir: [0.12, -0.7, -0.75], len: 18 * k, wide: 4.5 * k, n: 8 }
];
/** Slender locks along the drawn strokes (step-mane.mjs). wide: share of the locks up to which [.., width, length] holds: few broad ones first, then finer ones */
export const flow = { seg: 10, n: 440, own: 0.6, wide: [[0.3, 1.75, 1.1], [0.6, 1.3, 1], [1, 0.62, 0.95]], strands: 4, crest: 3, tail: 60, calm: 0.75, dense: (p) => 1 + 0.8 * smooth(135, 85, Math.hypot(Math.abs(p[0]) - 90, p[1] - 780)) };
/** Hair. All places in the drawn pose of the age. hull: volume of the mane; middle: from here its surface is reached in every direction; part: where the hair starts from;
 * long(p): length of a lock; quiff: curls of the tuft, traced on the picture of the head [x, y on the drawing, z], half width at the root; crest: curls traced on the side view, set at these x, `out` = spreading outwards. */
const Q = (z, ...l) => l.map(([w, ...p]) => ({ w, p: p.map(([x, y], i) => [x, y, z[Math.min(i, z.length - 1)]]) }));
const C = (...l) => l.map(([w, x, out, ...p]) => ({ w, x, out, p }));
/** keep(p): share of the width a lock keeps by its root; here none hang over the shoulders in front */
const over = (x, low, high) => (p) => 1 - smooth(x, x + 26, Math.abs(p[0])) * (1 - smooth(low, high, p[1])) * smooth(-10, 30, p[2] - (low > 400 ? 10 : 200));
/** no locks right under the chin, the jaw would open through them: |x| < x, y from low to high, in front of z */
const chin = (x, low, high, z) => (p) => Math.max(smooth(x - 8, x + 8, Math.abs(p[0])), 1 - smooth(low - 10, low, p[1]), smooth(high, high + 10, p[1]), 1 - smooth(z - 12, z, p[2]));
export const mane = [
  { middle: [0, 285, 170], part: [0, 385, 262], face: [[0, 300, 300], [112, 92, 78]],
    hull: [egg('m1', 'head', [0, 316, 176], [96, 74, 74], { k: 20 }), egg('m2', 'head', [0, 268, 160], [92, 62, 62], { k: 20 }), egg('m3', 'neck', [0, 215, 200], [62, 50, 52], { k: 20 }), egg('m4', 'chest', [0, 160, 196], [44, 44, 50], { k: 20 })],
    long: (p) => (p[1] > 372 ? 40 : p[1] < 235 ? 44 : 46), keep: (p) => chin(52, 190, 262, 226)(p) * smooth(185, 225, p[1]), brow: 408, tall: 1.12, lean: -14, fit: ['side', 'back'], behind: [6, 16], lift: 7, flick: 9, wide: 4.4, wreath: { n: 72, from: 0.15, to: 2.8, len: 44, deep: 0.62, wide: 0.9, edge: [0.9, 1.15] }, sweep: 0.5,
    quiff: Q([242, 238, 232, 230, 234, 240], [11, [1745, 152], [1713, 112], [1712, 70], [1735, 38], [1770, 25], [1800, 33]], [8, [1735, 142], [1728, 95], [1745, 62], [1782, 47]], [9, [1760, 142], [1772, 102], [1803, 80], [1845, 77], [1884, 86]], [9, [1765, 148], [1800, 112], [1845, 104], [1870, 122], [1873, 152]], [9, [1700, 138], [1668, 112], [1653, 82], [1662, 60], [1684, 50]], [8, [1690, 142], [1650, 126], [1622, 112], [1611, 84]], [8, [1755, 130], [1775, 92], [1808, 66], [1842, 58]]),
    crest: C([9, [0], 0, [867, 112], [850, 90], [845, 73], [852, 50], [863, 38], [878, 33]], [7, [-22, 12], 6, [883, 108], [880, 83], [883, 63], [892, 53], [905, 54]], [8, [-34, 34], 14, [870, 112], [853, 109], [837, 103], [827, 93], [827, 83]], [7, [-18, 18], 10, [863, 108], [847, 87], [830, 77], [828, 57], [838, 42]], [7, [-24, 24], 10, [827, 108], [813, 92], [807, 78], [813, 65], [820, 60]], [7, [-26, 24], 10, [888, 106], [893, 87], [907, 82], [920, 92], [923, 108]], [6, [-8, 14], 6, [803, 114], [793, 102], [791, 92], [793, 82], [798, 62]]),
    tufts: tufts([18, 175, 226], [74, 116, 130], 0.04), tail: { len: 88, wide: 9, open: 0.75, from: 'tail4' } },
  { middle: [0, 340, 210], part: [0, 448, 296], face: [[0, 372, 318], [82, 84, 66]],
    hull: [egg('m1', 'head', [0, 404, 210], [94, 66, 76], { k: 24 }), egg('m2', 'head', [0, 345, 195], [104, 78, 86], { k: 24 }), egg('m3', 'neck', [0, 288, 205], [86, 64, 80], { k: 24 }), egg('m4', 'chest', [0, 222, 240], [62, 60, 52], { k: 24 })],
    long: (p) => (p[1] > 430 ? 106 : p[1] < 250 ? 66 : p[1] < 290 ? 88 : 104), keep: (p) => over(48, 255, 285)(p) * smooth(196, 222, p[1]) * chin(52, 268, 330, 250)(p), crown: 0.02, behind: [6, 16], lift: 12, over: -0.5, puff: [0.14, -0.9, -0.45, -0.15, 0.3], out: 0.05, droop: 1, gather: [0, 0.8, 0.6, 0.35, 0.7, 0.2, 0.15], slope: [430, 485, 0.09], tall: 1.75, comb: 0.72, lean: -16, flick: 16, wide: 6.2, wreath: { n: 72, from: 0.1, to: 3.14, len: 88, deep: 0.5, wide: 0.75, edge: [0.9, 1.15] }, sweep: 0.5,
    quiff: Q([292, 300, 286, 264, 244], [13, [1754, 668], [1804, 612], [1792, 568], [1738, 546], [1686, 558]], [10, [1800, 655], [1824, 598], [1806, 553], [1779, 534]], [11, [1738, 655], [1707, 606], [1664, 592], [1652, 570]], [10, [1823, 645], [1864, 612], [1886, 606]], [11, [1770, 660], [1790, 600], [1760, 566], [1715, 560]], [11, [1715, 660], [1668, 628], [1622, 622], [1590, 604]], [10, [1850, 660], [1892, 640], [1925, 652]]),
    crest: C([12, [4], 0, [920, 607], [922, 585], [908, 562], [887, 548], [862, 548], [840, 560]], [10, [-24, 26], 6, [903, 603], [897, 587], [880, 578], [858, 578], [842, 578], [820, 582]], [10, [-46, 46], 26, [888, 603], [873, 590], [850, 593], [823, 597], [800, 598], [777, 588]], [10, [-32, 32], 16, [880, 600], [863, 585], [840, 587], [813, 592], [795, 592], [792, 567]], [9, [-18, 18], 8, [870, 578], [847, 580], [827, 578], [815, 568], [815, 555]], [9, [-10, 12], 4, [887, 574], [875, 560], [862, 560], [847, 558], [832, 557]], [9, [-22, 22], 12, [813, 603], [790, 610], [773, 613], [760, 608], [755, 602]]),
    tufts: tufts([18, 232, 280], [70, 158, 166], 1.05), tail: { len: 112, wide: 10, open: 0.6, from: 'tail4' } },
  { middle: [0, 640, 20], part: [0, 800, 98], face: [[0, 728, 118], [80, 82, 62]],
    hull: [egg('m1', 'head', [0, 786, 22], [84, 62, 68], { k: 30 }), egg('m2', 'head', [0, 684, -10], [128, 92, 92], { k: 30 }), egg('m3', 'neck', [0, 622, -8], [126, 88, 92], { k: 30 }), egg('m4', 'chest', [0, 588, 78], [92, 76, 58], { k: 30 }), egg('m5', 'chest', [0, 520, -30], [56, 48, 34], { k: 26 }), egg('m6', 'chest', [0, 505, 88], [58, 58, 46], { k: 26 })],
    long: (p) => (p[1] > 780 ? 125 : p[1] < 575 ? 96 : p[1] < 640 ? 118 : 130), keep: (p) => over(62, 575, 650)(p) * smooth(470, 505, p[1]) * (1 - smooth(60, 85, Math.abs(p[0])) * (1 - smooth(545, 590, p[1]))), crown: 0.02, behind: [6, 16], lift: 13, over: 0.2, puff: 0.26, slope: [785, 850, 0.12], tall: 1.12, lean: -34, flick: 22, wide: 8, wreath: { n: 72, from: 0.1, to: 3.14, len: 126, deep: 0.5, wide: 0.75, edge: [0.9, 1.15] }, sweep: 0.5,
    quiff: Q([96, 100, 92, 74, 54, 40], [16, [1795, 1262], [1793, 1195], [1776, 1142], [1740, 1113], [1700, 1115], [1674, 1134]], [13, [1808, 1255], [1824, 1195], [1826, 1145], [1812, 1110], [1790, 1092], [1763, 1080]], [15, [1760, 1262], [1745, 1205], [1715, 1168], [1670, 1156], [1630, 1164], [1606, 1138]], [11, [1840, 1255], [1862, 1205], [1874, 1165], [1868, 1134]], [15, [1735, 1268], [1700, 1218], [1655, 1196], [1600, 1204], [1552, 1216]], [13, [1850, 1262], [1892, 1218], [1926, 1204], [1950, 1214]], [13, [1775, 1255], [1790, 1185], [1760, 1140], [1712, 1132], [1690, 1146]]),
    crest: C([14, [4], 0, [813, 1176], [818, 1150], [806, 1120], [782, 1104], [760, 1105], [747, 1116]], [12, [-28, 30], 6, [802, 1174], [796, 1150], [780, 1134], [760, 1133], [748, 1116]], [12, [-52, 52], 34, [772, 1174], [760, 1160], [740, 1158], [710, 1160], [692, 1178], [660, 1196]], [12, [-36, 36], 26, [780, 1160], [760, 1144], [730, 1144], [700, 1156], [666, 1158], [643, 1182]], [11, [-20, 20], 14, [768, 1142], [740, 1132], [710, 1130], [688, 1133], [670, 1140]], [10, [-10, 14], 6, [786, 1134], [764, 1122], [740, 1120], [732, 1114], [724, 1108]], [10, [-24, 24], 12, [740, 1134], [720, 1126], [706, 1124], [700, 1116], [699, 1109]]),
    tufts: tufts([22, 512, 116], [150, 470, -4], 1.3), tail: { len: 158, wide: 14, open: 0.5, from: 'tail4' } }
];

const HORN = [[48, 790, 48], [82, 800, 46], [114, 830, 28], [126, 872, -6], [116, 908, -44], [90, 930, -80]];
/** Claws, teeth; horns only on the wicked adult */
export function hard(A, list) {
  const a = ages.indexOf(A), F = [{ x: 25, z: 330, long: 10, wide: 4.4 }, { x: 20, z: 357, long: 13, wide: 4.4 }, { x: 24, z: 146, long: 30, wide: 6, drop: 10 }][a], [k, y, z] = [[0.75, -430, 160], [0.8, -345, 180], [1, 0, 0]][a], line = HORN.map((p) => [p[0] * k, p[1] + y, p[2] + z]);
  return [...claws(list, [15, 15, 26][a], [3, 3, 4.6][a], [0, 0.1, 0.5][a]), ...mouth(A, list, { set: 'cat', young: [1, 0.5, 0][a], out: { up: F } }), ...[1, -1].map((s) => strand('head', line.map((p) => [p[0] * s, p[1], p[2]]), [25, 24, 20.5, 15.5, 8.5, 0.5].map((r) => r * k), [0, [0, 0, 1][a]], ['#3a2e2a', '#16100f'], { ring: 0.17, seg: 26, n: 10 })), ...whiskers(A)];
}
export const eyes = { edge: 'soft', wide: 0.68, pupil: 0.86, cross: -0.07, tender: 0.5, leer: 1.5, rim: 0.34, iris: ['#e08a14', '#96470c', '#3d1a08'], fire: ['#f6eda6', '#d8c65a', '#5a4d17'], lid: ['#b9813f', '#8a6a4c'] };
/** Inside of the mouth, which no drawing shows */
/** No drawn eye and brow of the side view on the temples */
export const clean = true;
/** Brows as one soft arc, so many pixels of the drawing nearer to the eyes */
export const softBrow = { baby: 12, teenager: 3, adult: 5 };
export const gullet = [118, 46, 46], gulletOfAdult = true, gulletWide = true;
