// The wolf, measured from scripts/drawings/tiere/creature-wolf.webp with grid.py. All numbers are pixels of the drawing:
// x from the middle of the front view (to his left), y up from the ground line, z from the hip in the side view (ahead).
// Only he has ears that differ: the right one of the baby still hangs, it stands up while he grows (`lopsided`).
import { add, cross, flip, mul, smooth, sub, unit } from '../math.mjs';
import { both, claws, egg, limb, paw, strand, tail, trunk } from '../plan.mjs';
import { mouth } from '../mouth.mjs';

const G = [533, 1169, 2008];
/** `:fill` closes small holes of the mask: his grey is close to the ground of the drawing */
export const drawing = 'creature-wolf:fill';
export const lopsided = /^ear/;
/** His fur is hardly warmer than the paper: how much red above blue tells them apart, common and for light places */
export const paper = [7, 6, 13];
/** Fur around the eyes for the lids: at least this bright, this much red above blue */
export const lidfur = [0.55, 0.1], rootwide = true;
export const furry = { nose: 0, nostril: 0, under: 0.35, pad: 0.35, orb: 0.25, bridge: 0.35, chin: 0.6, brow: 0.6, ear: 0.42, shell: 0.42, hpalm: 0.8, fpalm: 0.8, breast: 1.5, throat: 1.4, belly: 1.4, pelvis: 1.3, thigh: 1.2, cheek: 1.3, jowl: 1.2, tail: 1.5 };
export const finer = [[/^htoe/, 2.2], [/^ftoe/, 2.8], [/^ear/, 2.8]];
export const dense = { ear: 1.7, shell: 1.5 };

/** Colour inside the mouth, which no drawing shows */
export const gullet = [112, 44, 46], gulletOfAdult = true, cheeks = [0.92, 1.02], palate = 17;
/** Directions tried for the locks of the ruff */
export const locks = 780, pieces = 5;
/** The rim light of the drawing does not belong on the fur: paint begins so far inside the outline */
export const rim = [5, 20, 13];
/** Parts of the baby that the drawing shows only at their bright rim take a calm colour */
export const tame = [[{ bone: /^earR/, c: [188, 151, 141], k: 0.85 }, { bone: /^tail/, c: [164, 136, 131], k: 0.7 }], [{ bone: /^tail/, c: [146, 126, 126], k: 0.5 }], [{ bone: /^tail/, c: [146, 126, 126], k: 0.6 }]];
/** Only the added line of the mouth, not the drawn one beside it */
export const lipline = true;
/** Seen from near his snout grows, in the drawing it does not */
export const smaller = { nose: 0.8 };
/** Lids end close to the ball: beside the lean muzzle lies a valley */
export const seat = [1.6, 1.75];
/** Per age: metres per pixel, the views with their boxes, joints, radii, face. `nod`: how far the head is bent down against the side view (radians). */
export const ages = [
  { name: 'baby', hairy: { front: [[0, 0, 500, 405], [238, 400, 302, 470]], side: [[785, 0, 1100, 430], [0, 0, 672, 385]], back: [[0, 0, 1500, 335], [1212, 230, 1335, 405]] }, metres: 0.00402, ground: G[0], fur: 9,
    views: { front: { box: [96, 14, 312, 530], mid: 270.5, nod: 0.05 }, side: { box: [545, 14, 520, 530], mid: 668, blank: [944, 184, 1004, 242] }, back: { box: [1132, 14, 300, 530], mid: 1273, nod: 0.02 }, head: { box: [1526, 4, 500, 536], mid: 1800.5, k: 1.6, level: 312, nod: 0.05, cut: 478 } },
    J: { hips: [0, 162, 28], spine: [0, 163, 75], chest: [0, 165, 140], neck: [0, 214, 192], head: [0, 262, 212], jaw: [0, 280, 212], armL: [54, 152, 205], foreL: [60, 100, 186], handL: [64, 52, 192], fingL: [67, 25, 204], fingTipL: [69, 24, 264], legL: [52, 146, 14], shinL: [60, 100, 14], footL: [64, 64, -40], toeL: [68, 25, -46], toeTipL: [70, 24, 16], earL: [56, 372, 222], tail1: [0, 194, -26], tail2: [0, 206, -44], tail3: [0, 221, -56], tail4: [0, 239, -62], tail5: [0, 257, -62], tailTip: [0, 276, -58] },
    far: { legL: [0, 0, 18] },
    T: { hips: [62, 56], spine: [60, 54], chest: [64, 58], neck: [54, 48], nape: [56, 50], rump: -4 },
    trap: [[10, 200, 180], [30, 180, 190], 20, 20], delt: [[0, 0, 0], [22, 22, 22]], arm: [[38, 44], [36, 38], [34, 35], [36, 32]], leg: [[40, 46, 2], [38, 42, -2], [34, 36], [37, 36, 2]],
    hand: { w: 45, h: 23, toe: 13.5, back: 8, palm: 0, tall: 1.75 }, foot: { w: 45, h: 23, toe: 13.5, back: 8, palm: 6, tall: 1.65 }, tail: [17, 25, 33, 36, 32, 22],
    ears: { L: { p: [[54, 392, 230], [51, 442, 246], [46, 487, 263]], r: [49, 33, 10], thick: 0.46, face: [0.6, -0.1, 0.8] }, R: { p: [[-36, 398, 226], [-86, 378, 216], [-124, 322, 200]], r: [50, 60, 46], thick: 0.46, hollow: 0.35, face: [0.75, -0.65, 0.12] } },
    head: { skull: [[0, 318, 222], [86, 74, 78]], brow: [[0, 344, 252], [74, 50, 62]], cheek: [[58, 270, 240], [42, 42, 56]], chin: [[0, 250, 300], [50, 26, 50]], stop: [[0, 336, 284], 31], bridge: [[0, 288, 304], 28, [0, 278, 349], 20], blade: [[14, 192, 170], 40, [44, 166, 200], 38], pad: [[18, 267, 343], [25, 19, 27]], nose: [[0, 278, 364], [22, 17.5, 17]], nostril: [[14, 275, 377], [5.5, 4.5, 8]], under: [[0, 244, 332], [33, 17, 21]], jowl: [[43, 248, 262], [44, 32, 54]] },
    lip: { arch: 0, taper: 0.55, y: 250, corner: [50, 271, 306], back: 287, open: 0.36 }, eye: { at: [42, 316, 291], r: 26, turn: 0.15, wide: 1.0, up: 0.74, low: 0.7, slant: -0.12 } },
  { name: 'teenager', hairy: { front: [[0, 0, 500, 990], [228, 980, 284, 1110]], side: [[795, 0, 1100, 1005], [0, 0, 614, 1140]], back: [[0, 0, 1500, 965], [1226, 800, 1337, 1150]] }, metres: 0.00985, ground: G[1], fur: 8,
    views: { front: { box: [134, 590, 250, 590], mid: 256.5, nod: 0 }, side: { box: [470, 590, 590, 590], mid: 655, blank: [948, 726, 992, 770] }, back: { box: [1172, 590, 222, 590], mid: 1281, nod: 0 }, head: { box: [1572, 584, 430, 600], mid: 1796.5, k: 1.87, level: 859, nod: 0, cut: 1010 } },
    J: { hips: [0, 268, 8], spine: [0, 270, 75], chest: [0, 268, 150], neck: [0, 330, 215], head: [0, 392, 246], jaw: [0, 398, 246], armL: [42, 262, 205], foreL: [45, 178, 194], handL: [48, 58, 212], fingL: [52, 23, 230], fingTipL: [53, 22, 284], legL: [42, 236, 8], shinL: [54, 160, 22], footL: [58, 104, -46], toeL: [66, 24, -48], toeTipL: [70, 23, 0], earL: [44, 456, 246], tail1: [0, 288, -40], tail2: [0, 250, -64], tail3: [0, 205, -84], tail4: [0, 160, -100], tail5: [0, 112, -114], tailTip: [0, 66, -122] },
    far: { armL: [0, 0, 14], legL: [0, 0, 24] },
    T: { hips: [52, 52], spine: [50, 54], chest: [58, 68], neck: [46, 50], nape: [42, 44], rump: -4 },
    trap: [[10, 320, 200], [24, 290, 200], 20, 20], delt: [[0, 0, 0], [17, 17, 17]], arm: [[26, 40], [23, 29], [18, 20], [22, 22]], leg: [[30, 45, 2], [27, 38, 0], [19, 23], [22, 22, 0]],
    hand: { w: 33, h: 20, toe: 10.5, back: 5, palm: 0, tall: 1.8 }, foot: { w: 34, h: 20, toe: 10.5, back: 6, palm: 4, tall: 1.75 }, tail: [19, 27, 36, 41, 34, 11],
    ears: { L: { p: [[47, 464, 244], [52, 508, 254], [55, 551, 262]], r: [40, 27, 8.5], thick: 0.46, face: [0.62, -0.1, 0.78] } },
    head: { skull: [[0, 418, 246], [68, 56, 64]], brow: [[0, 440, 278], [57, 36, 49]], cheek: [[44, 384, 262], [35, 34, 48]], chin: [[0, 363, 320], [42, 20, 43]], stop: [[0, 436, 303], 26], bridge: [[0, 398, 322], 22, [0, 388, 364], 15], blade: [[10, 308, 182], 40, [36, 274, 203], 32], pad: [[14, 379, 359], [20, 15, 21]], nose: [[0, 389, 378], [18.5, 14, 14.5]], nostril: [[11, 386, 389], [4.4, 3.7, 7]], under: [[0, 359, 350], [25, 14, 19]], jowl: [[33, 363, 280], [34, 26, 45]] },
    lip: { arch: 0, taper: 0.55, y: 364, corner: [41, 385, 318], back: 302, open: 0.36 }, eye: { at: [35, 421, 307], r: 21, turn: 0.15, wide: 1.0, up: 0.64, low: 0.6, slant: -0.09 } },
  { name: 'adult', hairy: { front: [[0, 0, 500, 1505], [212, 1715, 302, 1955]], side: [[0, 0, 745, 1530], [850, 0, 1000, 1540], [0, 0, 726, 1800], [0, 1800, 676, 1955]], back: [[0, 0, 1500, 1495], [1206, 1590, 1330, 1960]] }, metres: 0.01485, ground: G[2], fur: 7,
    views: { front: { box: [100, 1192, 316, 826], mid: 258.5, nod: 0.04 }, side: { box: [574, 1186, 366, 832], mid: 765, blank: [846, 1290, 886, 1324] }, back: { box: [1110, 1192, 318, 826], mid: 1269, nod: 0.02 }, head: { box: [1572, 1196, 452, 800], mid: 1796, k: 2.3, level: 1478, nod: 0.04, cut: 1640 } },
    J: { hips: [0, 332, 6], spine: [0, 425, 30], chest: [0, 515, 40], neck: [0, 602, 32], head: [0, 670, 36], jaw: [0, 676, 38], armL: [77, 562, 12], foreL: [95, 466, -12], handL: [122, 368, 30], fingL: [127, 330, 40], fingTipL: [120, 290, 48], legL: [44, 326, 2], shinL: [62, 214, 18], footL: [61, 146, -60], toeL: [78, 30, -26], toeTipL: [82, 29, 42], earL: [36, 722, 38], tail1: [0, 368, -32], tail2: [0, 318, -62], tail3: [0, 262, -91], tail4: [0, 208, -111], tail5: [0, 152, -125], tailTip: [0, 98, -131] },
    far: { legL: [0, 0, 22] },
    T: { hips: [58, 50], spine: [45, 46], chest: [62, 60], neck: [46, 46], nape: [40, 40], rump: -14 },
    trap: [[26, 648, 4], [70, 584, 8], 26, 30], delt: [[-9, 6, 0], [31, 31, 32]], arm: [[28, 35], [29, 29], [23, 25], [26, 27]], leg: [[40, 48, 6], [31, 34, 2], [17, 23], [30, 26, -2]],
    hand: { w: 26, h: 23, toe: 9.5, back: 10, palm: -2, tall: 1.7, arch: 5 }, foot: { w: 42, h: 24, toe: 12.5, back: 12, palm: 16, tall: 1.8 }, tail: [19, 27, 37, 43, 36, 11],
    ears: { L: { p: [[39, 726, 38], [43.5, 762, 46], [47, 796, 53]], r: [33, 22, 7], thick: 0.46, face: [0.62, -0.1, 0.78] } },
    head: { skull: [[0, 692, 40], [54, 46, 53]], brow: [[0, 711, 67], [45, 28, 41]], cheek: [[35, 668, 57], [29, 28, 40]], chin: [[0, 653, 106], [34, 16.5, 34]], stop: [[0, 709, 88], 21], bridge: [[0, 681, 102], 18, [0, 673, 138], 12.5], blade: [[8, 596, 20], 38, [62, 566, 12], 29], pad: [[11.5, 665.5, 134], [16.5, 12, 17]], nose: [[0, 674, 152], [15, 11.3, 12]], nostril: [[9, 671, 161], [3.7, 3, 6]], under: [[0, 649, 129], [20, 11.5, 16]], jowl: [[27, 651, 74], [28, 21, 37]] },
    lip: { arch: 0, taper: 0.55, y: 652, corner: [34, 669, 104], back: 88, open: 0.36 }, eye: { at: [28, 696, 93], r: 16, turn: 0.15, wide: 1.0, up: 0.62, low: 0.58, slant: -0.06 } }
];

/** A pointed ear of two pieces, hollow in front: p root, middle, tip; face: where the hollow looks. The right one mirrors the left unless it is measured on its own. */
function pointed(A, s) {
  const E = s < 0 ? A.ears.R ?? A.ears.L : A.ears.L, m = s < 0 && !A.ears.R, P = m ? E.p.map(flip) : E.p, f0 = m ? flip(E.face) : E.face, S = s < 0 ? 'R' : 'L', out = [], cuts = [];
  for (const i of [0, 1]) { const a = P[i], b = P[i + 1], y = unit(sub(b, a)), z = unit(sub(f0, mul(y, f0[0] * y[0] + f0[1] * y[1] + f0[2] * y[2]))), x = mul(cross(z, y), s), turn = [x[0], z[0], y[0], x[1], z[1], y[1], x[2], z[2], y[2]], [ra, rb] = [E.r[i], E.r[i + 1]], o = { bone: `ear${S}`, turn, s: [1, E.thick, 1], sb: [1, E.thick, 1] };
    out.push({ n: `ear${i + 1}${S}`, a, b, ra, rb, k: 12, soft: 6, chain: `ear${S}`, ...o }); cuts.push({ n: `shell${i + 1}${S}`, a: add(a, z, ra * E.thick * 0.95), b: add(add(b, z, rb * E.thick * 0.95), y, i ? -rb * 1.6 : 0), ra: ra * 0.76 * (E.hollow ?? 1), rb: rb * (i ? 0.95 : 0.76) * (E.hollow ?? 1), k: 3, cut: true, ...o }); }
  return [...out, ...cuts];
}

/** The body of one age. All ages give the same blobs in the same order. */
export function blobs(A) {
  const { J, head: H } = A, [bz, br, nz, nr] = H.bridge;
  return [
    ...trunk(J, A.T),
    ...both([...limb(['upper', 'lower', 'wrist'], ['armL', 'foreL', 'handL'], J, ['armL', 'foreL', 'handL', 'fingL'], A.arm), ...paw('h', ['handL', 'fingL'], J.handL, J.fingL, J.fingTipL, A.hand), ...limb(['thigh', 'calf', 'hock'], ['legL', 'shinL', 'footL'], J, ['legL', 'shinL', 'footL', 'toeL'], A.leg), ...paw('f', ['toeL', 'toeL'], J.footL, J.toeL, J.toeTipL, A.foot)]),
    ...tail(J, A.tail), ...both([{ n: 'blade', bone: 'chest', a: H.blade[0], b: H.blade[2], ra: H.blade[1], rb: H.blade[3], k: 22, soft: 12 }]),
    egg('skull', 'head', ...H.skull, { k: 14 }), egg('brow', 'head', ...H.brow, { k: 16 }), ...both([egg('cheek', 'head', ...H.cheek, { k: 16 }), egg('jowl', 'jaw', ...H.jowl, { k: 14 })]), egg('chin', 'jaw', ...H.chin, { k: 12 }), egg('under', 'jaw', ...H.under, { k: 9 }),
    { n: 'bridge', bone: 'head', a: H.stop[0], b: bz, ra: H.stop[1], rb: br, k: 14, chain: 'bridge' }, { n: 'bridge', bone: 'head', a: bz, b: nz, ra: br, rb: nr, k: 12, chain: 'bridge' }, ...both([{ n: 'pad', bone: 'head', a: [A.lip.corner[0] * 0.62, A.lip.corner[1] + H.pad[1][1] * 0.35, A.lip.corner[2] - 4], b: [H.pad[0][0] * 0.95, H.pad[0][1], H.pad[0][2] - 4], ra: H.pad[1][1] * 1.05, rb: H.pad[1][1], k: 12 }, egg('orb', 'head', add(A.eye.at, [-A.eye.r * 0.1, -A.eye.r * 0.42, -A.eye.r * 0.42]), [A.eye.r * 1.4, A.eye.r * 1.25, A.eye.r * 1.12], { k: 16 }), egg('orb', 'head', A.eye.at, [A.eye.r + 1, A.eye.r + 1, A.eye.r], { k: 14 }), egg('pad', 'head', ...H.pad, { k: 7 })]), egg('nose', 'head', ...H.nose, { k: 3 }), ...both([egg('nostril', 'head', ...H.nostril, { k: 2, cut: true })]),
    ...pointed(A, 1), ...pointed(A, -1),
    /* round shoulder of the grown one */ ...both([egg('delt', 'armL', add(A.J.armL, A.delt[0]), A.delt[1], { k: 18 }), { n: 'trap', bone: 'chest', a: A.trap[0], b: A.trap[1], ra: A.trap[2], rb: A.trap[3], k: 22, soft: 12 }])
  ];
}

// ---- hair. All places in the drawn pose of the age. The same list for all ages: bone, locks on each side
/** Dark brows of the wicked one, they grow over his eyes */
const brows = (y) => { const A = ages.find((q) => q.eye.at[1] === y), { at: [x, , z], r } = A.eye; return [{ bone: 'head', kind: 4, n: 9, at: [x - 0.1 * r, y + 1.45 * r, z + 0.5 * r], spread: [0.95 * r, 0.2 * r, 0.3 * r], dir: [0.9, 0.42, -0.25], len: 1.5 * r, wide: 0.24 * r }]; };
/** Soft fur between the ears, swept back, and under the chin, where it hangs on the jaw and hides the edge to the bib */
const fluff = (at, spread, len, chin, wide, long, w) => [{ bone: 'head', n: 9, at, spread, dir: [0.25, 0.75, -0.5], len, wide: w, lift: 0.7 }, { bone: 'jaw', n: 17, at: chin, spread: wide, dir: [0.3, -0.95, -0.05], len: long, wide: w, lift: 0.5 }];
/** No locks right under the chin, the opening jaw would push through them: |x| < x, y from low to high, in front of z */
const chin = (x, low, high, z) => (p) => 1 - smooth(x + 14, x, Math.abs(p[0])) * smooth(low - 12, low, p[1]) * smooth(high + 12, high, p[1]) * smooth(z - 10, z, p[2]);
/** Slender drawn locks (step-mane.mjs) */
export const flow = { seg: 6, n: 350, own: 0.6, wide: [[0.3, 1.3, 1.15], [0.6, 1.1, 1], [1, 0.7, 0.95]], strands: 4, crest: 3, tail: 64, dense: (p) => (p[2] < 0 ? 1.3 : 1), rim: 1.02, calm: 0.75 };
export const mane = [
  { middle: [0, 250, 195], part: [0, 398, 262], face: [[0, 308, 322], [104, 112, 92]],
    hull: [egg('m1', 'head', [0, 316, 186], [84, 60, 60], { k: 20 }), egg('m2', 'head', [0, 268, 204], [94, 50, 64], { k: 20 }), egg('m3', 'neck', [0, 215, 205], [72, 54, 58], { k: 20 }), egg('m4', 'chest', [0, 172, 224], [64, 54, 42], { k: 20 }), egg('m5', 'chest', [0, 196, 140], [56, 42, 46], { k: 20 })],
    keep: (p) => (1 - smooth(328, 352, p[1]) * smooth(185, 215, p[2])) * chin(44, 226, 300, 236)(p), long: () => 50, fit: [], behind: [6, 16], over: 0.2, lift: 8, flick: 8, wide: 6, wreath: { n: 60, from: 1.25, to: 3, len: 46, deep: 0.6, edge: [0.86, 1.12] }, sweep: 0, quiff: [], tail: { len: 38, wide: 8, open: 0.75 }, tufts: [...brows(316), ...fluff([20, 384, 236], [24, 8, 20], 34, [24, 242, 288], [26, 6, 18], 32, 5.4)] },
  { middle: [0, 345, 225], part: [0, 482, 296], face: [[0, 400, 342], [80, 94, 76]],
    hull: [egg('m1', 'head', [0, 426, 230], [70, 54, 56], { k: 22 }), egg('m2', 'head', [0, 372, 224], [80, 54, 64], { k: 22 }), egg('m3', 'neck', [0, 318, 222], [76, 58, 70], { k: 22 }), egg('m4', 'chest', [0, 262, 240], [68, 60, 52], { k: 22 }), egg('m5', 'chest', [0, 296, 160], [54, 44, 48], { k: 22 })],
    keep: (p) => (1 - smooth(420, 446, p[1]) * smooth(220, 250, p[2])) * chin(38, 338, 390, 268)(p), long: (p) => (p[1] < 280 ? 62 : 70), below: 450, above: 285, behind: [6, 16], over: 0.2, lift: 10, flick: 9, wide: 6.4, wreath: { n: 60, from: 1.2, to: 3, len: 66, deep: 0.55, edge: [0.86, 1.12] }, sweep: 0, quiff: [], tail: { len: 50, wide: 11, open: 0.34 }, tufts: [...brows(421), ...fluff([15, 470, 262], [18, 7, 18], 36, [21, 357, 308], [22, 6, 16], 38, 5.4)] },
  { middle: [0, 620, 22], part: [0, 752, 86], face: [[0, 690, 122], [68, 88, 66]],
    hull: [egg('m1', 'head', [0, 698, 32], [55, 46, 45], { k: 18 }), egg('m2', 'head', [0, 655, 8], [62, 44, 42], { k: 18 }), egg('m3', 'neck', [0, 610, 10], [62, 46, 54], { k: 18 }), egg('m4', 'chest', [0, 574, 58], [58, 52, 46], { k: 18 }), egg('m5', 'chest', [0, 550, -10], [54, 46, 34], { k: 18 }), egg('m6', 'chest', [0, 518, 70], [46, 44, 36], { k: 18 })],
    keep: (p) => (1 - smooth(692, 712, p[1]) * smooth(15, 40, p[2])) * chin(30, 618, 660, 58)(p), long: (p) => (p[1] < 560 ? 62 : p[1] < 610 ? 74 : 78), below: 716, above: 612, throat: 645, top: 712, behind: [6, 16], over: 0.2, lift: 9, flick: 7, curl: 0.2, wide: 6.4, wreath: { n: 60, from: 1.15, to: 3, len: 62, wide: 0.85, deep: 0.55, edge: [0.86, 1.12] }, sweep: 0, quiff: [], tail: { len: 50, wide: 11, open: 0.34 }, tufts: [...brows(696), ...fluff([12, 736, 48], [15, 6, 16], 32, [21, 646, 90], [24, 7, 18], 50, 5.4)] }
];

/** The long soft fur of the body: bib from the cheeks to the belly, shoulders, back, a bushy tail; short on the limbs; tufts at the ears, long on the hanging one */
const inFace = (p) => Math.hypot(p[0] / 74, (p[1] - 686) / 60, (p[2] - 122) / 76) < 1;
const A3 = [[262, 215, 215], [372, 245, 320], [650, 40, 585]];
export const shag = { n: 830, from: 0.4, loose: 0.42, match: true, plain: true, even: (b, p, a) => (a === 2 && /^chest/.test(b) && p[2] < 0 ? [0.5, 0.78] : /^arm/.test(b) ? [0.7, 0.8] : /^tail/.test(b) ? [0.85, 1.02] : [0.82, 1.06]),
  /** Wet strands hanging from forearms, thighs and shins, only the wicked one */
  extra: { n: 170, where: (b, p) => /^(fore|shin)/.test(b) || (/^leg/.test(b) && Math.abs(p[0]) > 40) || (/^hand/.test(b) && p[1] > 345), size: (a, b) => (/^fore/.test(b) ? [[0.6, 0.8, 0.9, 3], [0.55, 0.8, 0.9, 3], [0.78, 1.1, 0.9, 3]] : /^leg/.test(b) ? [[0.7, 0.9, 0.8, 2], [0.7, 0.9, 0.8, 2], [0.45, 1.05, 0.7, 2]] : /^hand/.test(b) ? [[0.3, 0.6, 0.6], [0.3, 0.6, 0.6], [0.5, 0.9, 0.7, 2]] : [[0.4, 0.8, 0.8, 2], [0.45, 0.8, 0.8, 2], [0.62, 1.05, 0.8, 2.2]])[a] }, ages: [{ len: 46, wide: 6, lift: 0.42, hang: 0.07 }, { len: 62, wide: 6.6, lift: 0.36, hang: 0.09 }, { len: 66, wide: 6.2, lift: 0.3, hang: 0.1 }],
  /** The hanging ear and the tail of the baby are drawn against the light: colour from their middle */
  colour: (a, b) => (a ? null : b === 'earR' ? ['side', 868, 168, 10, 10] : /^tail/.test(b) ? ['side', 622, 300, 44, 60] : null) ?? (/^tail/.test(b) ? [null, ['side', 552, 1000, 16, 45], ['side', 664, 1790, 18, 55]][a] : null),
  /** Down over the hanging ear; under the chin forward over the bib */
  way: (a, b, p) => (!a && b === 'earR' ? [-1, -1.1, (p[2] - 214) * 0.012] : /^(neck|chest)/.test(b) && p[1] < A3[a][0] && p[1] > A3[a][2] - (a > 1 ? 25 : 0) && p[2] > A3[a][1] - (a > 1 ? 20 : 0) ? [p[0] * 0.004, -0.85, 0.5] : null),
  where: (b, p, len) => (/^ear/.test(b) ? true : /^(hand|fing|foot|toe)/.test(b) ? false : /^(head|jaw)/.test(b) ? !inFace(p) && p[1] > 652 && len > 0.5 : /^(hips|spine|chest)/.test(b) && p[2] < 0 ? len > 0.2 : len > 0.5),
  tight: (b, p) => (b === 'earR' ? (p[1] > 762 ? 0.15 : 0.16) : b === 'earL' ? 1.15 : /^tail/.test(b) ? 0.4 : /^(chest|neck)/.test(b) && p[1] > 575 && p[2] > 20 ? 0.45 : /^(chest|neck|spine)/.test(b) ? (p[2] < 0 ? 0.52 : 0.62) : /^hips/.test(b) && p[2] < 0 ? 0.7 : /^arm/.test(b) ? 0.62 : /^fore/.test(b) ? 1 : /^shin/.test(b) ? 1.35 : 1),
  size: (a, b, p) => {
    if (b === 'earR') return [p[1] < 455 ? [1.75, 2, 0.8, 1.2, 13] : [2, 1.8, 0.7, 1.6, 8], [0.32, 0.4, 0.7], [0.3, 0.4, 0.7]][a];
    if (b === 'earL') return [0.42, 0.5, 0.7];
    if (/^tail/.test(b)) return [[0.75, 1.25, 1, 1, 6], [0.85, 1.4, 0.95, 1.5, 5], [0.85, 1.45, 0.95, 1.5, 5]][a];
    if (a === 2 && /^(arm|fore)/.test(b)) return /^arm/.test(b) ? [0.8, 0.95, 0.7, 3] : [0.75, 0.8, 0.9, 3]; if (/^(shin|fore)/.test(b)) return [0.4, 0.6, 0.6]; if (/^(leg|arm)/.test(b)) return [0.75, 0.85, 0.7, 4];
    if (/^(head|jaw|neck)/.test(b) && p[1] < A3[a][0] && p[2] > A3[a][1]) return a ? (a === 2 && /^(neck|chest)/.test(b) ? [1.2, 1.2, 1.4, 1] : [1, 1.1, 1.3, 1]) : [0.8, 1, 1.2, 1]; if (a === 2 && /^(hips|spine|chest)/.test(b) && p[2] < 0) return [1, 1.3, 1, 1, 2]; return /^(neck|chest)/.test(b) ? [1.2, 1.1, 1] : /^hips/.test(b) ? [0.9, 1, 0.9] : [1, 1, 1]; } };

const HORN = [[17, 726, 72], [18, 740, 79], [18, 755, 83], [14.5, 768, 83], [9, 779, 79]];
/** Shreds of skin at the bite in his left ear (`scar` in the behaviour file), beside the joint of the ear */
const SHRED = [[[22, 60, -5], [30, 61, -9], [38, 56, -12]], [[18, 48, -1], [26, 47, -5], [34, 49, -10]], [[19, 36, -2], [28, 32, -5], [39, 33, -10]], [[21, 29, -3], [30, 23, -7], [36, 24, -11]]];
/** Claws, teeth; two small horns and shreds of the ear only on the wicked adult */
export function hard(A, list) {
  const a = ages.indexOf(A), [k, y, z] = [[1.4, -640, 150], [1.2, -412, 178], [1, 0, 0]][a], line = HORN.map((p) => [p[0] * k, p[1] + y, p[2] + z]);
  return [...claws(list, [13, 12, 18][a], [2.8, 2.6, 3.4][a], [0, 0.1, 0.45][a]), ...mouth(A, list, { set: 'dog', inset: [0.38, 0.34, 0.27][a], young: [1, 0.5, 0][a], out: { up: [{ x: 23, z: 339, long: 10, wide: 4, drop: 8 }, { x: 18, z: 351, long: 13, wide: 3.8, drop: 9 }, { x: 19, z: 138, long: 27, wide: 5, drop: 13 }][a] } }), ...[1, -1].map((s) => strand('head', line.map((p) => [p[0] * s, p[1], p[2]]), [9.2, 8.4, 6.8, 4.4, 0.4].map((r) => r * k), [0, [0, 0, 1][a]], ['#3a2f2c', '#171110'], { ring: 0.15, seg: 24, n: 10 })), ...SHRED.map((l) => strand('earL', l.map((p) => add(A.J.earL, p, k)), [11 * k, 8 * k, 1.5], [0, [0, 0, 1][a]], ['#6b3b33', '#3d2320'], { seg: 5, n: 6, flat: 0.1 }))];
}
export const eyes = { iris: ['#ffc02a', '#dc8410', '#8a4d0a'], fire: ['#f6eda6', '#d8c65a', '#5a4d17'], lid: ['#cdb3a8', '#8a7068'], wide: 0.64, cross: 0.2, straight: 1, edge: 'soft', pupil: 0.95, smile: 0.12, grin: 0.68, squint: 0.3, even: true };
