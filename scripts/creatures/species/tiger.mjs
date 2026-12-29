// The tiger, measured from scripts/drawings/tiere/creature-tiger.webp with grid.py. All numbers are pixels of the drawing:
// x from the middle of the front view (to his left), y up from the ground line, z from the hip in the side view (ahead).
import { rotY } from '../math.mjs';
import { both, claws, ear, egg, limb, paw, strand, tail, trunk, whiskers } from '../plan.mjs';
import { mouth } from '../mouth.mjs';

const G = [517, 1155, 1997];
/** Rounds that pull folds between limbs and trunk out (shape.mjs) */
export const unfold = 40;
export const even = 24;
/** Stripes: where no view looks, the side view goes straight through the body (weight against the other views); inner legs a little paler */
export const crown = true, wrap = 0.05, trust = { front: 0.8, side: 1.3, back: 1, head: 5 }, lidfur = [0.55, 0.02, 0.36], pale = { k: 0.45, c: [232, 190, 150] };
/** Inside of the mouth, which no drawing shows */
export const gullet = [112, 46, 46], gulletOfAdult = true, hollowed = true;
/** Colour of `belly` (per age: middle, radii), which no view of a tiger on four legs shows */
export const cream = [226, 190, 158];
export const drawing = 'creature-tiger';
/** Length of the short fur as a share of the common one, by blob */
export const furry = { nose: 0, nostril: 0, under: 0.15, pad: 0.1, lip: 0, orb: 0.22, socket: 0.22, bridge: 0.35, chin: 0.6, brow: 0.45, shell: 0.5, ear: 0.7, fpalm: 0.6, hpalm: 0.6, ftoe: 0.35, htoe: 0.35, breast: 1.1, throat: 1.1, cheek: 0.65, jowl: 0.65, skull: 0.7, belly: 1.2 };

/** Per age: metres per pixel, the views with their boxes, joints, radii, face. `nod`: how far the head is bent down against the side view (radians). */
export const ages = [
  { name: 'baby', hairy: { front: [[330, 455, 500, 540], [0, 455, 152, 540]], side: [[0, 0, 594, 352]], back: [[1218, 300, 1320, 480]] }, metres: 0.00436, ground: G[0], fur: 3.6,
    views: { front: { box: [100, 48, 310, 488], mid: 253, nod: 0.1 }, side: { box: [470, 44, 580, 490], mid: 672 }, back: { box: [1130, 55, 280, 478], mid: 1269, nod: 0.03, veil: [[1222, 286, 1316, 480]] }, head: { box: [1490, 38, 540, 496], mid: 1774, k: 1.82, level: 276, nod: 0.22, cut: 452 } },
    J: { hips: [0, 184, 4], spine: [0, 186, 62], chest: [0, 186, 140], neck: [0, 235, 190], head: [0, 270, 212], jaw: [0, 290, 214], armL: [55, 172, 156], foreL: [54, 104, 156], handL: [54, 54, 158], fingL: [55, 25, 153], fingTipL: [55, 24, 226], legL: [50, 160, -8], shinL: [58, 112, -22], footL: [63, 74, -52], toeL: [72, 25, -56], toeTipL: [72, 24, 10], earL: [80, 372, 210], tail1: [0, 190, -50], tail2: [0, 197, -112], tail3: [0, 237, -150], tail4: [0, 285, -154], tail5: [0, 322, -132], tailTip: [0, 314, -100] },
    far: { armL: [0, 0, 24], legL: [0, 0, 20] },
    T: { hips: [70, 72], spine: [70, 73], chest: [62, 74], neck: [62, 58], nape: [64, 60], rump: 4 },
    arm: [[32, 46], [37, 42], [36, 37], [37, 35]], leg: [[42, 62, 0], [40, 50, 0], [33, 38, 0], [37, 37, 2]],
    hand: { w: 46, h: 23, toe: 13.5, back: 8, palm: 6, tall: 1.7 }, foot: { w: 49, h: 23, toe: 14, back: 8, palm: 8, tall: 1.65 }, tail: [27, 24, 27, 29, 28, 24],
    ear: { c: [95, 394, 206], r: [45, 54, 16], yaw: 0.6 },
    head: { skull: [[0, 342, 226], [94, 78, 78]], brow: [[0, 372, 254], [74, 46, 56]], cheek: [[60, 290, 228], [47, 46, 56]], fill: [[33, 296, 288], [21, 14, 26]], chin: [[0, 272, 292], [56, 29, 46]], bridge: [[0, 338, 296], 27, [0, 320, 316], 23], mid: [[0, 277, 323], [23, 15, 23]], pad: [[24, 288, 320], [28, 23, 27]], nose: [[0, 301, 340], [25, 11, 13]], nostril: [[13, 297, 349], [6, 4.5, 8]], under: [[0, 258, 318], [36, 19, 19]], jowl: [[44, 276, 248], [47, 31, 50]] },
    blind: [[0, 226, 270], [64, 34, 60]], belly: [[0, 112, 72], [52, 38, 100]], lip: { y: 267.5, corner: [49, 284, 302], taper: 0.6, arch: 0.05, over: 0.5, below: 4, ink: 1.9, back: 266, open: 0.36 }, eye: { at: [47.5, 329, 274], r: 27.5, turn: 0.1, wide: 1.02, up: 0.82, low: 0.76, slant: 0.04 } },
  { name: 'teenager', hairy: { front: [[330, 1080, 500, 1170], [0, 1080, 142, 1170]], side: [[0, 0, 544, 912]], back: [[1228, 850, 1312, 1110]] }, metres: 0.0097, ground: G[1], fur: 3.6,
    views: { front: { box: [105, 580, 280, 590], mid: 242, nod: 0.05 }, side: { box: [415, 584, 620, 586], mid: 622 }, back: { box: [1140, 585, 270, 585], mid: 1270, nod: 0.02, veil: [[1228, 846, 1312, 1110]] }, head: { box: [1530, 585, 500, 570], mid: 1771, k: 2.08, level: 810, nod: 0.14, cut: 982 } },
    J: { hips: [0, 275, 4], spine: [0, 275, 76], chest: [0, 272, 172], neck: [0, 334, 224], head: [0, 398, 256], jaw: [0, 422, 260], armL: [56, 266, 198], foreL: [50, 168, 205], handL: [48, 58, 210], fingL: [52, 25, 218], fingTipL: [52, 24, 288], legL: [50, 240, -4], shinL: [57, 160, -14], footL: [65, 104, -64], toeL: [71, 25, -69], toeTipL: [72, 24, 4], earL: [62, 484, 256], tail1: [0, 280, -48], tail2: [0, 270, -107], tail3: [0, 306, -156], tail4: [0, 364, -160], tail5: [0, 410, -130], tailTip: [0, 400, -94] },
    far: { armL: [0, 0, 20], legL: [0, 0, 18] },
    T: { hips: [72, 68], spine: [70, 70], chest: [62, 72], neck: [58, 58], nape: [60, 52], rump: 4 },
    arm: [[33, 44], [32, 37], [28, 30], [31, 29]], leg: [[42, 62, 2], [38, 50, 0], [31, 36, 0], [33, 31, 0]],
    hand: { w: 46, h: 23, toe: 13.5, back: 8, palm: 6, tall: 1.7 }, foot: { w: 48, h: 23, toe: 13.5, back: 8, palm: 8, tall: 1.65 }, tail: [28, 25, 29, 30, 28, 22],
    ear: { c: [74, 501, 252], r: [36, 45, 13], yaw: 0.65 },
    head: { skull: [[0, 458, 268], [75, 64, 62]], brow: [[0, 482, 309], [58, 37, 46]], cheek: [[51, 425, 278], [39, 38, 48]], fill: [[30, 427, 333], [16, 12, 24]], chin: [[0, 405, 342], [45, 23, 39]], bridge: [[0, 452, 348], 21, [0, 436, 369], 20], mid: [[0, 411, 369], [18, 12, 21]], pad: [[20, 417, 367], [23, 19, 23]], nose: [[0, 431, 386], [21, 9.5, 12]], nostril: [[11, 428, 395], [5, 3.8, 7]], under: [[0, 393, 366], [29, 16, 17]], jowl: [[36, 409, 302], [37, 27, 42]] },
    blind: [[0, 368, 330], [52, 34, 60]], belly: [[0, 200, 80], [52, 40, 115]], lip: { y: 403.5, corner: [43, 418, 348], taper: 0.6, arch: 0.03, over: 0.55, below: 2, ink: 1.6, back: 316, open: 0.36 }, eye: { at: [38, 459, 325], r: 20.5, turn: 0.1, wide: 1.02, up: 0.66, low: 0.7, slant: 0.08 } },
  { name: 'adult', hairy: { front: [[332, 1770, 440, 1980]], side: [[0, 0, 694, 2048]], back: [[1196, 1650, 1288, 1960]] }, metres: 0.01487, ground: G[2], fur: 3.6,
    views: { front: { box: [45, 1176, 395, 834], mid: 244, nod: 0.06, veil: [[334, 1780, 440, 1970]] }, side: { box: [495, 1176, 435, 834], mid: 765 }, back: { box: [1045, 1180, 410, 830], mid: 1250, nod: 0.02, veil: [[1202, 1655, 1288, 1960]] }, head: { box: [1505, 1225, 520, 690], mid: 1768, k: 2.4, level: 1456, nod: 0.1, cut: 1645 } },
    J: { hips: [0, 330, 4], spine: [0, 420, 12], chest: [0, 520, 12], neck: [0, 624, 6], head: [0, 672, 26], jaw: [0, 687, 34], armL: [102, 562, -10], foreL: [134, 455, -6], handL: [152, 352, 32], fingL: [152, 312, 48], fingTipL: [142, 256, 54], legL: [56, 318, -2], shinL: [62, 204, -10], footL: [66, 135, -48], toeL: [92, 31, -16], toeTipL: [94, 30, 80], earL: [58, 748, 28], tail1: [0, 345, -66], tail2: [0, 262, -112], tail3: [0, 170, -127], tail4: [0, 107, -172], tail5: [0, 130, -222], tailTip: [0, 184, -206] },
    far: {},
    T: { hips: [78, 64], spine: [68, 64], chest: [90, 82], neck: [68, 60], nape: [58, 54], rump: -22 },
    arm: [[42, 50], [41, 47], [34, 42], [32, 38]], leg: [[50, 62, 2], [36, 48, 0], [30, 42, 0], [36, 36, -10]],
    hand: { w: 40, h: 34, toe: 13, back: 14, palm: -2, tall: 1.7, arch: 6 }, foot: { w: 54, h: 30, toe: 16, back: 20, palm: 44, tall: 1.8 }, tail: [24, 23, 24, 27, 26, 23],
    ear: { c: [69, 761, 22], r: [33, 40, 12], yaw: 0.65 },
    head: { skull: [[0, 722, 38], [70, 58, 58]], brow: [[0, 742, 70], [54, 34, 41]], cheek: [[48, 690, 44], [37, 36, 46]], fill: [[28, 692, 90], [15, 11, 22]], chin: [[0, 669, 100], [43, 21, 36]], bridge: [[0, 712, 103], 19.5, [0, 698, 125], 18], mid: [[0, 679, 126], [18, 11, 20]], pad: [[19, 681, 123], [21, 18, 21]], nose: [[0, 694.5, 140], [20, 9, 12]], nostril: [[10.5, 691.5, 149], [4.7, 3.6, 6.5]], under: [[0, 660, 119], [27, 15, 16]], jowl: [[34, 673, 62], [35, 26, 40]] },
    blind: [[0, 640, 74], [62, 34, 60]], lip: { y: 672, corner: [40, 684, 106], taper: 0.6, arch: 0.02, over: 0.55, below: 2, ink: 1.5, back: 78, open: 0.36 }, eye: { at: [35.5, 725, 81], r: 17.5, turn: 0.1, wide: 1.04, up: 0.5, low: 0.72, slant: 0.13 } }
];

/** A place before the ball of the eye */
const ahead = (E, k, more) => [E.at[0] + Math.sin(E.turn) * (E.r * k + more), E.at[1], E.at[2] + Math.cos(E.turn) * (E.r * k + more)];
/** The body of one age. All ages give the same blobs in the same order. */
export function blobs(A) {
  const { J, head: H } = A, [bz, br, nz, nr] = H.bridge;
  return [
    ...trunk(J, A.T),
    ...both([...limb(['upper', 'lower', 'wrist'], ['armL', 'foreL', 'handL'], J, ['armL', 'foreL', 'handL', 'fingL'], A.arm), ...paw('h', ['handL', 'fingL'], J.handL, J.fingL, J.fingTipL, A.hand), ...limb(['thigh', 'calf', 'hock'], ['legL', 'shinL', 'footL'], J, ['legL', 'shinL', 'footL', 'toeL'], A.leg), ...paw('f', ['toeL', 'toeL'], J.footL, J.toeL, J.toeTipL, A.foot)]),
    ...tail(J, A.tail),
    egg('skull', 'head', ...H.skull, { k: 14 }), egg('brow', 'head', ...H.brow, { k: 16 }), ...both([egg('cheek', 'head', ...H.cheek, { k: 16 }), egg('cheek2', 'head', ...H.fill, { k: 12 }), egg('jowl', 'jaw', ...H.jowl, { k: 14 })]), egg('chin', 'jaw', ...H.chin, { k: 12 }), egg('under', 'jaw', ...H.under, { k: 9 }),
    { n: 'bridge', bone: 'head', a: bz, b: nz, ra: br, rb: nr, k: 12 }, ...both([egg('socket', 'head', ahead(A.eye, 1.5, 2), [A.eye.r * 1.05, A.eye.r * 0.72, A.eye.r * 0.5], { k: 6, cut: true, turn: rotY(A.eye.turn) })]), ...both([egg('orb', 'head', A.eye.at, [A.eye.r + 1, A.eye.r + 1, A.eye.r], { k: 14 }), egg('pad', 'head', ...H.pad, { k: 7 })]), egg('lip', 'head', ...H.mid, { k: 6 }), egg('nose', 'head', ...H.nose, { k: 3 }), ...both([egg('nostril', 'head', ...H.nostril, { k: 2, cut: true })]),
    ...both(ear(A.ear.c, A.ear.r, A.ear.yaw))
  ];
}

// ---- soft locks on the short fur: ruff at the cheeks, chest, nape, elbows, belly, thighs, end of the tail. u: size of the head against the baby's
const near = (A) => { const { J, head: H, lip } = A, u = H.skull[1][0] / 94, [cx, cy, cz] = H.cheek[0], C = (x, y, z) => [cx + x * u, cy + y * u, cz + z * u], up = J.chest[1] > J.hips[1] + 100, n = J.neck, c = J.chest, front = up ? [[12, n[1] - 10, n[2] + 60], [16, c[1] + 40, c[2] + 90]] : [[16, n[1] - 14 * u, n[2] + 62 * u], [16, c[1] - 6, c[2] + 84]], nape = up ? [16, n[1] + 14, n[2] - 60] : [16, n[1] + 40 * u, n[2] - 48 * u];
  const T = (bone, at, spread, dir, len, wide, n1) => ({ bone, at, spread: spread.map((x) => x * u), dir, len: len * u, wide: wide * u, n: n1, skin: bone === 'head' }), W2 = (...a) => ({ ...T(...a.slice(0, 7)), kind: 5, wide: a[5] * u * (up ? 0.85 : 0.6), lift: 0.7, view: a[7], from: a[8] }), cream = up ? [10, c[1] + 40, c[2] + 80] : [10, c[1] + 6, c[2] + 70], W = (...a) => ({ ...T(...a), kind: 5, wide: a[5] * u * (up ? 1 : 0.65), lift: 0.62 }), [ax, ay, az] = J.armL, [hx, hy, hz] = J.legL;
  return [
    ...['head', 'neck'].slice(0, 1).flatMap((b) => [{ ...T(b, C(34, 10, -8), [6, 16, 16], [0.3, -0.85, -0.35], 24, 5, 24), lift: 0.14, view: 'front', from: cream }, { ...T(b, C(26, -16, 0), [14, 10, 16], [0.05, -0.9, -0.3], 24, 5, 24), lift: 0.14, view: 'front', from: cream }, { ...T(b, C(-42, -30, 12), [22, 6, 12], [0.12, -0.98, 0.1], 32, 6, 14), lift: 0.2, view: 'front', from: cream }]),
    { ...T('neck', nape, [22, 26, 12], [0.2, -0.75, -0.6], 28, 4.5, 12), lift: 0.4, view: 'back' }, { ...T('fore', [J.foreL[0], J.foreL[1] + 6, J.foreL[2] - 28 * u], [14, 26, 8], [0.12, -0.75, -0.65], 22, 4, 10), view: 'side' }, { ...T('leg', [J.legL[0] + 20 * u, J.legL[1] - 30, J.legL[2] - 20 * u], [14, 34, 14], [0.2, -0.85, -0.5], 20, 4, 10), view: 'side' },
    // only the wicked one: long wet strands at cheeks, neck, shoulders, back, arms, flanks and thighs
W2('head', C(30, 34, -6), [8, 14, 14], [0.8, -0.55, -0.35], 60, 9, 24), W2('head', C(34, 0, -4), [8, 20, 16], [0.6, -0.78, -0.2], 82, 10, 24), W2('head', C(36, -10, 2), [8, 16, 14], [0.55, -0.82, -0.12], 84, 10, 18, 'front', cream), W2('head', C(14, -32, 2), [22, 8, 16], [0.25, -0.96, 0.05], 84, 9.5, 24, 'front', cream), W('head', [16 * u, H.skull[0][1] + H.skull[1][1] * 0.86, H.skull[0][2] - 6 * u], [26, 6, 22], [0.35, 0.3, -0.9], 46, 7, 16),
    W('neck', [n[0] + 34 * u, n[1] - 4 * u, n[2] + 24 * u], [18, 30, 30], [0.25, -0.95, 0.1], 74, 9, 26), W('chest', front[1], [40, 34, 12], [0.06, -0.98, 0.2], 74, 9, 23), W('neck', nape, [30, 34, 14], [0.25, -0.75, -0.6], 62, 8.5, 23),
    W('arm', [ax + 14 * u, ay - 4 * u, az], [16, 24, 34], [0.35, -0.92, -0.12], 48, 7.5, 18), W('fore', [J.foreL[0] + 10 * u, J.foreL[1] + 4 * u, J.foreL[2] - 14 * u], [22, 34, 24], [0.2, -0.9, -0.35], 40, 6.5, 15),
    W('spine', up ? [34, J.spine[1] + 30, -50] : [26, J.spine[1] + 60, J.spine[2]], up ? [40, 80, 10] : [26, 8, 60], up ? [0.15, -0.95, -0.25] : [0.5, -0.4, -0.75], 40, 7.5, 17), W('spine', up ? [70, J.spine[1], 0] : [66, J.spine[1] - 6, J.spine[2]], up ? [8, 60, 40] : [8, 24, 60], [0.15, -0.95, -0.2], 42, 7.5, 10),
    W('leg', [hx + 34 * u, hy - 14 * u, hz - 4 * u], [14, 44, 38], [0.2, -0.93, -0.25], 42, 7, 18), W('shin', [J.shinL[0], J.shinL[1] - 6 * u, J.shinL[2] - 20 * u], [24, 26, 12], [0.2, -0.85, -0.5], 32, 6, 6)
  ]; };
/** Cracks of light in the fur of the grown wicked one, traced from creature-evil-wolf-tiger.webp */
export const glow = [
  { line: [[13, 790, 1], [30, 776, 1], [20, 757, 1], [8, 748, 1], [-1, 732, 1]], wide: 0.72 }, { line: [[30, 776, 1], [43, 764, 1]], wide: 0.5 }, { line: [[-36, 786, 1], [-20, 784, 1], [-9, 776, 1]], wide: 0.55 }, { line: [[-20, 784, 1], [-14, 792, 1]], wide: 0.44 }, { line: [[-64, 722, 1], [-60, 704, 1], [-46, 700, 1]], wide: 0.5 },
  { line: [[72, 625, -1], [84, 606, -1], [104, 588, -1], [94, 566, -1], [80, 536, -1]], both: true }, { line: [[104, 588, -1], [130, 570, -1]], both: true, wide: 0.61 }, { line: [[80, 390, -1], [74, 344, -1], [44, 292, -1]] }, { line: [[74, 344, -1], [100, 336, -1]], wide: 0.61 }, { line: [[-96, 352, -1], [-76, 336, -1], [-70, 312, -1]], wide: 0.61 },
  { line: [[70, 590, 1], [92, 570, 1], [104, 540, 1], [124, 516, 1], [120, 486, 1]], both: true }, { line: [[104, 540, 1], [94, 520, 1]], both: true, wide: 0.55 }, { line: [[120, 486, 1], [138, 462, 1], [140, 430, 1], [152, 408, 1]], both: true, wide: 0.66 }, { line: [[80, 318, 1], [66, 290, 1], [76, 262, 1], [62, 236, 1]], both: true }, { line: [[66, 290, 1], [50, 280, 1]], both: true, wide: 0.55 },
];
export const locks = 0;
/** No mane: the volume is a small egg hidden in the neck */
export const mane = ages.map((A) => ({ middle: A.J.neck, part: A.J.head, face: [A.J.head, [1, 1, 1]], hull: [egg('m1', 'neck', A.J.neck, [24, 24, 24], { k: 10 })], long: () => 1, fit: [], lift: 1, wide: 1, sweep: 0, quiff: [], tufts: near(A), tail: { len: A.name === 'baby' ? 30 : A.name === 'teenager' ? 30 : 28, wide: 7, open: 0.35 } }));

/** Horns of the wicked grown one: out of the forehead before the ears, up, out and back in with thin tips */
const HORN = [[50, 772, 54], [66, 787, 48], [80, 803, 36], [82, 818, 22], [69, 827, 8], [46, 826, -2]];
/** Claws, teeth; the grown wicked one has the long teeth of a sabre tooth */
export function hard(A, list) {
  const a = ages.indexOf(A), F = [{ x: 26, z: 352, long: 11, wide: 3.4 }, { x: 24, z: 384, long: 14, wide: 3.6 }, { x: 25, z: 133, long: 34, wide: 6.6, drop: 12 }][a], [from, [r]] = ages[2].head.skull, [to, [q]] = A.head.skull, k = q / r, line = HORN.map((p) => p.map((x, i) => to[i] + (x - from[i]) * k)); /* at every age at the same place of the skull */
  return [...claws(list, [13, 14, 26][a], [3, 3, 4.6][a], [0.1, 0.12, 0.5][a]), ...mouth(A, list, { set: 'cat', young: [1, 0.5, 0][a], out: { up: F } }), ...[1, -1].map((s) => strand('head', line.map((p) => [p[0] * s, p[1], p[2]]), [15.5, 15, 13, 10, 5.5, 0.4].map((r) => r * k), [0, [0, 0, 1][a]], ['#2c2320', '#0e0908'], { furrow: 0.55, seg: 44, n: 9 })), ...whiskers(A)];
}
export const eyes = { edge: 'soft', wide: 0.62, point: 0.66, cross: 0.16, straight: 0.6, pupil: 0.76, liner: 1, seam: true, lidPlain: true, lidLight: 0.45, free: [1.5, 1.68], iris: ['#ecd040', '#8a7c16', '#352f0a'], fire: ['#f6eda6', '#d8c65a', '#5a4d17'], lid: ['#b9813f', '#8a6a4c'] };
