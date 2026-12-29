// The cow, measured from scripts/drawings/tiere/creature-cow.webp with grid.py. All numbers are pixels of the drawing:
// x from the middle of the front view (to her left), y up from the ground line, z from the hip in the side view (ahead).
import { both, egg, limb, strand, tail, trunk } from '../plan.mjs';
import { mouth } from '../mouth.mjs';
import { add, mix, rotX, rotY, rotZ, times, unit } from '../math.mjs';

const G = [493, 1073, 1989];
export const drawing = 'creature-cow';
/** Length of the short fur as a share of the common one, by blob */
export const furry = { nose: 0, nostril: 0, under: 0.3, pad: 0, orb: 0.25, bridge: 0.35, chin: 0.35, side: 0.2, brow: 0.5, skull: 0.9, shell: 0.3, ear: 0.9, eartip: 0.9, hhoof: 0, fhoof: 0, hsole: 0, fsole: 0, cheek: 1, jowl: 0.45, breast: 1.3, belly: 1.2, throat: 1, wrist: 1.3, hock: 1.3, tail: 0.7 };
/** More points where hooves and ears have edges */
export const dense = { hhoof: 1.7, fhoof: 1.7, hsole: 1.5, fsole: 1.5, eartip: 1.4, pad: 2.6 };

/** Leans less at rest than the slim ones: folded any further, her belly would melt into the thighs */
const lean = (a) => [0, Math.cos(a), Math.sin(a)];
export const rest = { hips: lean(0.68), spine: lean(0.72), chest: lean(0.42), neck: lean(0.32), arm: [0.7, -0.71, -0.04], fore: [0.52, -0.84, 0.14], hand: [0.2, -0.79, 0.58], fing: [0.08, -0.8, 0.6], leg: [0.08, -0.99, 0.08], shin: [0, -0.94, -0.34], foot: [0.06, -0.97, 0.22], tail1: [0, -0.72, -0.69], tail2: [0, -0.88, -0.47], tail3: [0, -0.92, -0.39], tail4: [0, -0.92, -0.39], tail5: [0, -0.92, -0.39] };

/** Per age: metres per pixel, views with their boxes, joints, radii, face. hide: collar and bell in the drawing, their colours do not belong on the skin. */
export const ages = [
  { name: 'baby', metres: 0.00464, ground: G[0], top: 431, fur: 5,
    hairy: { front: [[0, 0, 500, 330]], side: [[752, 0, 1000, 262], [835, 262, 910, 372], [500, 250, 572, 450]], back: [[0, 0, 1500, 275], [1196, 325, 1292, 452]] },
    views: { front: { box: [60, 50, 386, 452], mid: 253, nod: 0.15, hide: [[[188, 252], [215, 250], [255, 292], [292, 250], [320, 252], [316, 300], [282, 320], [286, 378], [222, 378], [226, 320], [192, 300]]] }, side: { box: [500, 45, 490, 457], mid: 610, tail: [[[552, 262], [584, 266], [586, 290], [574, 330], [576, 400], [530, 460], [500, 380]]], hide: [[[762, 214], [778, 204], [878, 278], [902, 340], [880, 362], [842, 348], [852, 304]], [[884, 160], [902, 128], [924, 140], [928, 186], [900, 186]], [[828, 55], [850, 52], [872, 118], [828, 124]]] }, back: { box: [1050, 50, 380, 452], mid: 1242, nod: 0.05, tail: [[[1226, 284], [1260, 284], [1262, 340], [1284, 372], [1262, 440], [1244, 458], [1222, 440], [1208, 372], [1228, 340]]], hide: [[[1172, 276], [1186, 236], [1243, 220], [1300, 236], [1312, 276], [1243, 250]]] }, head: { box: [1470, 30, 570, 420], mid: 1758, k: 1.57, level: 215, nod: 0.15, cut: 352, hide: [[[1612, 45], [1664, 45], [1672, 98], [1636, 146], [1612, 120]], [[1846, 45], [1900, 45], [1902, 120], [1882, 146], [1840, 98]]] } },
    J: { hips: [0, 174, 2], spine: [0, 172, 84], chest: [0, 172, 168], neck: [0, 236, 206], head: [0, 290, 226], jaw: [0, 300, 236], armL: [54, 160, 176], foreL: [60, 112, 164], handL: [61, 66, 172], fingL: [63, 25, 180], fingTipL: [64, 22, 222], legL: [54, 160, 0], shinL: [60, 116, 14], footL: [61, 78, -28], toeL: [63, 25, -16], toeTipL: [64, 22, 26], earL: [80, 340, 216], tail1: [0, 226, -10], tail2: [0, 205, -58], tail3: [0, 168, -68], tail4: [0, 135, -76], tail5: [0, 102, -82], tailTip: [0, 62, -84] },
    far: { armL: [0, 0, 19], legL: [0, 0, 18] },
    T: { hips: [80, 72], spine: [80, 74], chest: [78, 72], neck: [57, 60], nape: [54, 54], rump: -46 }, rear: [[0, 180, 38], [0, 184, 64], 60], paunch: [[0, 160, 34], [0, 156, 96], 62, 1],
    arm: [[36, 42], [34, 35], [32, 31], [36, 33]], leg: [[42, 46, 6], [38, 42, -2], [35, 34, 6], [39, 34, 0]], cuff: 56,
    hand: { at: [63, 0, 183], down: [0, -1, 0], w: 37, d: 36, h: 44, slope: 7, gap: 1.5 }, foot: { at: [64, 0, -13], down: [0, -1, 0], w: 37, d: 36, h: 44, slope: 7, gap: 1.5 }, tail: [16, 15, 14, 13, 11, 8],
    ear: { root: [88, 341, 216], c: [128, 326, 220], tip: [176, 312, 224], r: [20, 37, 14], w: 20, yaw: 0.45, tilt: -0.12, roll: 0.3 },
    head: { skull: [[0, 334, 232], [77, 68, 76]], brow: [[0, 352, 262], [70, 47, 52]], cheek: [[56, 290, 240], [33, 40, 50]], chin: [[0, 262, 290], [45, 25, 50]], bridge: [[0, 328, 288], 32, [0, 306, 328], 24], pad: [[21.5, 292, 345], [18, 18, 23]], nose: [[0, 282, 334], [42, 28, 32]], nostril: [[25, 293, 367], [7.5, 9, 10]], under: [[0, 256, 322], [33, 17, 29]], jowl: [[42, 266, 252], [42, 33, 52]] },
    snout: [[0, 294, 278], [0, 289, 326], 43, 0.58], side: [[33, 271, 306], [16, 18, 31]], lip: { y: 267, corner: [47, 284, 321], pull: [47, 269, 321], back: 292, end: 0.8, open: 0.36, arch: 0.02 }, eye: { at: [48, 332, 286], r: 26, turn: 0.27, wide: 0.98, up: 0.6, low: 0.66, slant: -0.05 }, brow: { line: [[-0.6, 1.15], [0.25, 1.5], [1.25, 0.6]], wide: 0.2 } },
  { name: 'teenager', metres: 0.01238, bow: 0.05, ground: G[1], top: 525, fur: 5,
    hairy: { front: [[0, 0, 500, 775]], side: [[752, 0, 1000, 768], [858, 740, 920, 830], [460, 770, 554, 1020]], back: [[0, 0, 1500, 745], [1208, 885, 1290, 1020]] },
    views: { front: { box: [80, 530, 340, 552], mid: 249, nod: 0.1, hide: [[[194, 708], [212, 712], [249, 738], [288, 712], [304, 708], [304, 746], [276, 766], [280, 818], [220, 818], [224, 766], [194, 746]]] }, side: { box: [470, 530, 520, 552], mid: 600, tail: [[[552, 768], [570, 772], [556, 800], [554, 960], [505, 1030], [465, 960], [510, 880], [520, 800]]], hide: [[[774, 712], [788, 692], [896, 745], [914, 806], [892, 828], [862, 812], [872, 772]], [[876, 630], [892, 600], [912, 604], [918, 646], [896, 648]], [[818, 530], [842, 530], [862, 592], [822, 592]]] }, back: { box: [1080, 530, 330, 552], mid: 1248, nod: 0.03, tail: [[[1232, 776], [1264, 776], [1264, 890], [1288, 935], [1262, 1010], [1246, 1024], [1226, 1000], [1206, 935], [1230, 890]]], hide: [[[1188, 744], [1198, 710], [1248, 698], [1296, 710], [1304, 744], [1248, 724]]] }, head: { box: [1470, 540, 560, 420], mid: 1757, k: 1.8, level: 738, nod: 0.1, cut: 884, hide: [[[1620, 545], [1705, 545], [1680, 622], [1655, 668], [1620, 640]], [[1815, 545], [1895, 545], [1895, 640], [1868, 668], [1838, 622]]] } },
    J: { hips: [0, 264, 0], spine: [0, 258, 82], chest: [0, 256, 172], neck: [0, 326, 224], head: [0, 390, 246], jaw: [0, 402, 256], armL: [50, 236, 188], foreL: [43, 172, 180], handL: [40, 104, 190], fingL: [48, 26, 196], fingTipL: [49, 23, 236], legL: [48, 238, 0], shinL: [50, 184, 20], footL: [44, 134, -24], toeL: [48, 26, -30], toeTipL: [49, 23, 10], earL: [62, 464, 232], tail1: [0, 304, -14], tail2: [0, 284, -54], tail3: [0, 234, -68], tail4: [0, 184, -74], tail5: [0, 134, -84], tailTip: [0, 78, -94] },
    far: { armL: [0, 0, 20], legL: [0, 0, 23] },
    T: { hips: [74, 64], spine: [76, 72], chest: [74, 76], neck: [50, 54], nape: [41, 44], rump: -30 }, rear: [[0, 272, 20], [0, 270, 50], 56], paunch: [[0, 246, 36], [0, 240, 96], 58, 1],
    arm: [[33, 46], [26, 33], [25, 26], [30, 29]], leg: [[40, 58, 6], [32, 45, 0], [25, 27, 4], [32, 31, 0]], cuff: 54,
    hand: { at: [48, 0, 201], down: [0, -1, 0], w: 30, d: 32, h: 42, slope: 7, gap: 1.2 }, foot: { at: [49, 0, -26], down: [0, -1, 0], w: 30, d: 32, h: 42, slope: 7, gap: 1.2 }, tail: [15, 14, 13, 12, 10, 7],
    ear: { root: [66, 464, 232], c: [102, 449, 235], tip: [146, 434, 238], r: [17, 29, 11], w: 15.5, yaw: 0.45, tilt: -0.1, roll: 0.33 },
    head: { skull: [[0, 434, 248], [61, 57, 64]], brow: [[0, 451, 268], [56, 40, 43]], cheek: [[43, 400, 256], [26, 33, 42]], chin: [[0, 389, 306], [35, 19, 42]], bridge: [[0, 437, 294], 26, [0, 421, 332], 19], pad: [[17.5, 419, 351], [14.7, 14.7, 21]], nose: [[0, 409, 344], [33.5, 23, 30]], nostril: [[20.3, 420, 373], [6, 7, 9]], under: [[0, 385, 337], [27, 14, 25]], jowl: [[33, 387, 268], [32, 28, 44]] },
    snout: [[0, 417, 288], [0, 413, 336], 35, 0.58], side: [[28, 399, 318], [13.5, 17, 28]], lip: { y: 393, corner: [38, 409, 324], pull: [38, 397, 324], back: 300, end: 0.8, open: 0.36, arch: 0.02 }, eye: { at: [36.5, 447, 289], r: 21, turn: 0.25, wide: 0.92, up: 0.54, low: 0.6, slant: -0.05 }, brow: { line: [[-0.65, 1.15], [0.25, 1.5], [1.2, 0.6]], wide: 0.2 } },
  { name: 'adult', metres: 0.01397, bow: 0.13, ground: G[2], top: 859, fur: 5,
    hairy: { front: [[0, 0, 500, 1362]], side: [[540, 0, 1000, 1345], [795, 1330, 870, 1415], [540, 1560, 628, 1735], [540, 1735, 640, 1900]], back: [[0, 0, 1500, 1350], [1188, 1735, 1280, 1895]] },
    views: { front: { box: [50, 1095, 400, 902], mid: 249, nod: 0.04, hide: [[[178, 1304], [204, 1312], [249, 1330], [296, 1312], [318, 1304], [320, 1346], [276, 1362], [282, 1424], [214, 1424], [220, 1362], [178, 1346]]] }, side: { box: [540, 1095, 380, 902], mid: 715, tail: [[[590, 1560], [630, 1560], [624, 1740], [640, 1810], [600, 1910], [545, 1820], [584, 1740]]], hide: [[[680, 1334], [688, 1302], [824, 1334], [858, 1394], [836, 1420], [802, 1408], [808, 1366]], [[798, 1220], [816, 1190], [838, 1192], [848, 1238], [822, 1242]], [[730, 1100], [780, 1100], [788, 1190], [740, 1190]]] }, back: { box: [1030, 1095, 400, 902], mid: 1229, nod: 0.02, tail: [[[1214, 1570], [1252, 1570], [1254, 1740], [1280, 1800], [1246, 1880], [1232, 1896], [1214, 1880], [1190, 1800], [1212, 1740]]], hide: [[[1158, 1346], [1164, 1312], [1230, 1306], [1296, 1312], [1300, 1346], [1230, 1346]]] }, head: { box: [1460, 1140, 588, 420], mid: 1759, k: 1.88, level: 1384, nod: 0.04, cut: 1548, hide: [[[1590, 1160], [1680, 1160], [1660, 1262], [1676, 1290], [1636, 1322], [1590, 1290]], [[1836, 1160], [1924, 1160], [1924, 1290], [1880, 1322], [1842, 1290], [1858, 1262]]] } },
    J: { hips: [0, 326, 6], spine: [0, 402, 38], chest: [0, 530, 32], neck: [0, 636, 32], head: [0, 704, 42], jaw: [0, 720, 54], armL: [84, 588, 16], foreL: [132, 476, 14], handL: [142, 418, 58], fingL: [137, 386, 68], fingTipL: [134, 336, 76], legL: [72, 300, 4], shinL: [68, 192, 6], footL: [70, 122, -24], toeL: [82, 38, -6], toeTipL: [84, 34, 52], earL: [70, 789, 30], tail1: [0, 392, -66], tail2: [0, 360, -98], tail3: [0, 305, -110], tail4: [0, 250, -114], tail5: [0, 200, -117], tailTip: [0, 130, -118] },
    far: {},
    T: { hips: [114, 98], spine: [112, 112], chest: [90, 88], neck: [58, 58], nape: [49, 50], rump: -14 }, rear: [[0, 352, -8], [0, 424, 0], 80], paunch: [[0, 318, 52], [0, 404, 56], 92, 1.1],
    arm: [[42, 50], [40, 46], [36, 38], [34, 34]], leg: [[74, 82, -8], [54, 60, 0], [38, 47, 0], [46, 48, 0]], cuff: 66, sleeve: [139, 414, 64],
    hand: { at: [136, 336, 74], down: [-0.08, -0.98, 0.14], w: 28, d: 31, h: 66, slope: 4, gap: 1.2, top: 0.92, tuck: 0.25, round: true }, foot: { at: [83, 0, 8], down: [0, -1, 0], w: 45, d: 49, h: 54, slope: 10, gap: 1.8 }, tail: [17, 15, 14, 13, 12, 8],
    ear: { root: [74, 789, 28], c: [108, 772, 30], tip: [153, 754, 34], r: [17, 28, 12], w: 15.5, yaw: 0.45, tilt: -0.1, roll: 0.38 },
    head: { skull: [[0, 762, 48], [69, 60, 66]], brow: [[0, 780, 74], [61, 42, 46]], cheek: [[47, 730, 58], [28, 35, 45]], chin: [[0, 711, 112], [37, 21, 44]], bridge: [[0, 766, 100], 28, [0, 749, 140], 21], pad: [[19.3, 746, 161], [16, 16, 23]], nose: [[0, 734, 153], [37, 25, 32]], nostril: [[22.6, 747, 184], [6.5, 7.8, 9.5]], under: [[0, 706, 144], [29, 15, 28]], jowl: [[37, 716, 70], [35, 30, 47]] },
    snout: [[0, 740, 94], [0, 736, 146], 38, 0.58], side: [[33, 727, 124], [15, 22, 32]], lip: { y: 714, corner: [41, 738, 130], pull: [41, 725, 130], back: 102, end: 0.8, open: 0.36, arch: 0.02 }, eye: { at: [39.5, 770, 98], r: 22, turn: 0.25, wide: 0.92, up: 0.54, low: 0.58, slant: -0.05 }, brow: { line: [[-0.55, 1.1], [0.25, 1.45], [1.15, 0.6]], wide: 0.2 } }
];

/** A cloven hoof: two halves, wider below than above, with a flat sole. at: middle of the sole; w, d: half width and depth below, h: height, slope: the sole lies ahead of the crown */
function hoof(n, bone, { at, down, w, d, h, slope, gap, top = 0.82, tuck = 0, round = false }) {
  const y = unit(down), up = add([0, 0, 0], y, -h), r = (w - gap) / 2, one = (s) => ({ n: `${n}hoof${s > 0 ? 1 : 0}`, bone, a: add(add(at, up), [s * r * top, 0, -slope]), b: add(add(at, y, round ? -r : 10), [s * (r + gap) * (1 - tuck), 0, 0]), ra: r * 0.98 * top, rb: r * 1.1, s: [1, d / r * 0.86, 0.5], sb: [1, d / r * 0.94, round ? 1.05 : 0.5], k: 2.2 });
  return [one(1), one(-1), egg(`${n}sole`, bone, add(at, y, w * 0.8 + (round ? 7 : 0)), [w * 2.6, w * 0.8, d * 2.6], { k: 3, cut: true })];
}
/** A broad ear that hangs outwards: a leaf from its root to the tip, hollow in front */
function leaf({ root, c, tip, r, w, yaw, tilt, roll }) {
  const turn = times(times(rotZ(-roll), rotY(yaw)), rotX(tilt)), n = [turn[2], turn[5], turn[8]], k = r[1], d = [turn[0], turn[3], turn[6]];
  return [{ n: 'earroot', bone: 'earL', a: root, b: c, ra: r[0], rb: k * 0.8, s: [1, 1, 0.85], sb: [1, 1, r[2] / k], turn, k: 14 }, egg('ear', 'earL', c, [k * 1.16, k, r[2]], { turn, k: 9 }), { n: 'eartip', bone: 'earL', a: c, b: mix(c, tip, 0.74), ra: k * 0.96, rb: w, s: [1, 1, r[2] / k], sb: [1, 1, r[2] / k * 1.6], turn, k: 12 }, { n: 'shell', bone: 'earL', a: add(add(c, d, -k * 0.35), n, r[2] * 1.15), b: add(mix(c, tip, 0.74), n, r[2] * 1.2), ra: k * 0.62, rb: w * 0.62, s: [1, 1, r[2] * 0.86 / (k * 0.62)], sb: [1, 1, r[2] * 0.86 / (w * 0.62)], turn, k: 4, cut: true }];
}
/** Lower end of a leg: a cuff of fur that ends above the hoof */
const cuffed = (l, end) => { const e = l.at(-1); e.b = end.length ? end : [e.b[0], end, e.b[2]]; e.sb = [e.sb[0], e.sb[1], 0.45]; return l; };

/** The body of one age. All ages give the same blobs in the same order. */
export function blobs(A) {
  const { J, head: H } = A, [bz, br, nz, nr] = H.bridge;
  return [
    ...trunk(J, A.T), { n: 'paunch', bone: 'spine', a: A.paunch[0], b: A.paunch[1], ra: A.paunch[2], s: [A.paunch[3], 1, 1], k: 20, soft: 10 }, { n: 'rear', bone: 'hips', a: A.rear[0], b: A.rear[1], ra: A.rear[2], k: 24, soft: 13 },
    ...both([...cuffed(limb(['upper', 'lower', 'wrist'], ['armL', 'foreL', 'handL'], J, ['armL', 'foreL', 'handL', 'fingL'], A.arm), A.sleeve ?? A.cuff).map((b, i) => (i ? b : { ...b, k: 30, soft: 19 })), ...hoof('h', 'fingL', A.hand), ...cuffed(limb(['thigh', 'calf', 'hock'], ['legL', 'shinL', 'footL'], J, ['legL', 'shinL', 'footL', 'toeL'], A.leg), A.cuff).map((b, i) => (i ? b : { ...b, k: 40, soft: 16 })), ...hoof('f', 'toeL', A.foot)]),
    ...tail(J, A.tail),
    egg('skull', 'head', ...H.skull, { k: 14 }), egg('brow', 'head', ...H.brow, { k: 16 }), ...both([egg('cheek', 'head', ...H.cheek, { k: 16 }), egg('jowl', 'jaw', ...H.jowl, { k: 14 })]), egg('chin', 'jaw', ...H.chin, { k: 12 }), egg('under', 'jaw', ...H.under, { k: 9 }), ...both([egg('side', 'jaw', ...A.side, { k: 9 })]),
    { n: 'snout', bone: 'head', a: A.snout[0], b: A.snout[1], ra: A.snout[2], s: [1, A.snout[3], 1], k: 14 }, { n: 'bridge', bone: 'head', a: bz, b: nz, ra: br, rb: nr, k: 14 }, ...both([egg('orb', 'head', A.eye.at, [A.eye.r + 1, A.eye.r + 1, A.eye.r], { k: 14 })]), egg('nose', 'head', ...H.nose, { k: 8 }), ...both([egg('pad', 'head', ...H.pad, { k: 9 })]), ...both([egg('nostril', 'head', ...H.nostril, { k: 3, cut: true })]),
    ...both(leaf(A.ear))
  ];
}
/** Wet locks all over the body, short on the good side */
export const gullet = [112, 42, 44], gulletOfAdult = true, gulletInHead = true;
/** Height above the middle of the adult's collar, whose plane falls to the front */
const strap = (p) => p[1] - 632 - (98 - p[2]) * 0.242;
export const shag = { n: 610, tight: (b, p) => Math.sqrt(strap(p) > 0 ? 0.11 : p[1] > 595 ? 0.07 : p[1] > 525 ? (p[2] > 40 ? 0.08 : 0.16) : p[2] > 0 && p[1] > 430 ? 0.3 : 1) /* neck, shoulders, chest */, size: (a, b, q, p) => (strap(p) > 0 ? [0.5, 1, 1.5] : strap(p) > -30 ? [0.9, 1, 1.5] : p[1] > 500 ? [1.15, 1, 1.5] : [1, 1, 1]) /* over the collar short, on the chest standing off */, where: (b, p, long) => long > 0.2 && !(strap(p) > -7 && (strap(p) < 15 || p[1] > 686)) /* the head, under the collar */, ages: [{ len: 27, wide: 5.2, lift: 0.4, hang: 0.06 }, { len: 29, wide: 5, lift: 0.42, hang: 0.06 }, { len: 50, wide: 8.5, lift: 0.55, hang: 0.09 }] };
export const lidfur = [0.28, 0.18];
export const eyes = { iris: ['#c9761a', '#7a3a0c', '#2e1206'], fire: ['#f6eda6', '#d8c65a', '#5a4d17'], wide: 0.61, clear: 2.2, brow: [92, 43, 25], sly: 0.34, smile: 0.52, grin: 0.6, edge: 'soft', pupil: 0.9 };

/** The forelock: round thick curls between the horns, traced on the picture of the head. S: pixels of the enlarged tracing per pixel of the body, o, s: its place and scale; low: lower row, z: depth there; roll: [x, y, radius, way round, start] or a falling lock [[x, y], ...] */
const CURLS = [
  { o: [1570, 30], s: 1.62, S: 2.54, low: 150, z: 300, mid: 303, l: [[225, 120, 34, 1, 0.6], [[335, 68], [275, 68], [238, 104], [258, 138], [300, 166]], [358, 112, 34, -1, 2.5], [[365, 72], [322, 82], [304, 116], [328, 146]], [300, 58, 34, 1, 0.2], [245, 74, 30, 1, 0.9], [348, 64, 28, -1, 2.2], [194, 96, 22, 1, 1], [408, 106, 20, -1, 2], [210, 86, 28, 1, 1], [262, 52, 30, 1, 0.6], [310, 42, 30, -1, 2.4], [360, 58, 28, -1, 2.2], [400, 84, 24, -1, 2]] },
  { o: [1590, 540], s: 1.818, S: 3.27, low: 185, z: 294, mid: 303, l: [[190, 158, 40, 1, 0.6], [[338, 118], [290, 114], [256, 148], [270, 188], [304, 228]], [394, 158, 42, -1, 2.5], [[375, 108], [332, 122], [318, 160], [346, 192]], [318, 92, 38, 1, 0.2], [244, 110, 36, 1, 0.9], [386, 110, 32, -1, 2.2], [168, 118, 24, 1, 1], [428, 114, 24, -1, 2], [198, 118, 32, 1, 1], [256, 82, 34, 1, 0.6], [320, 70, 34, -1, 2.4], [376, 86, 32, -1, 2.2], [412, 116, 28, -1, 2]] },
  { o: [1570, 1150], s: 1.62, S: 3.05, low: 215, z: 106, mid: 306, l: [[205, 186, 40, 1, 0.6], [[350, 150], [302, 144], [258, 178], [272, 218], [306, 264]], [388, 190, 44, -1, 2.5], [[390, 138], [342, 148], [322, 186], [348, 220]], [312, 118, 38, 1, 0.2], [246, 144, 36, 1, 0.9], [372, 144, 34, -1, 2.2], [180, 150, 26, 1, 1], [432, 150, 26, -1, 2], [206, 140, 32, 1, 1], [260, 108, 34, 1, 0.6], [320, 98, 34, -1, 2.4], [376, 114, 32, -1, 2.2], [416, 140, 28, -1, 2]] }
].map(({ o, s, S, low, z, mid, l }) => l.map((c, i) => {
  const deep = (x, y) => z - 0.01 * ((x - mid) / S) ** 2 - 0.6 * Math.max(0, low - y) / S - (i > 8 ? 26 : 0), at = (x, y, d) => [o[0] + x / s, o[1] + (y + 10) / s, deep(x, y) + d];
  if (Array.isArray(c[0])) return { w: 24 / S, p: c.map(([x, y], j) => at(x, y, [-6, 3, 6, 4, 1][j])) };
  const [x, y, R, way, from] = c; return { w: R * 0.56 / S, p: Array.from({ length: 9 }, (_, j) => { const u = j / 8, a = (from + way * 1.0 * u * 2) * Math.PI, r = R * (0.82 - 0.66 * u), q = at(x, y, 0); return [q[0] + Math.cos(a) * r / s, q[1] - Math.sin(a) * r / s, q[2] + R / S * (0.7 * u - 0.5)]; }) };
}));
/** Tufts of the shaggy coat (mirrored): places on her left, same list for all ages. s: size of the age */
const tufts = (P, s) => [['head', [14, 20, 20], [0.4, -0.85, -0.35], 24, 6.5, 12], ['chest', [26, 34, 14], [0.05, -0.95, 0.3], 38, 7.5, 24], ['spine', [40, 40, 20], [0.12, -0.98, 0], 38, 7.5, 34], ['arm', [14, 30, 26], [0.1, -0.98, -0.15], 36, 7, 26], ['fore', [22, 18, 22], [0.05, -0.98, -0.1], 34, 7, 24], ['hand', [26, 5, 26], [0.12, -0.99, 0], 21, 6.5, 18], ['leg', [24, 30, 40], [0.12, -0.98, -0.1], 40, 7.5, 34], ['foot', [32, 6, 36], [0.12, -0.99, 0], 23, 7, 22]].map(([bone, spread, dir, len, wide, n], i) => ({ bone, at: P[i], spread: spread.map((x) => x * s), dir, len: len * s, wide: wide * s, n: Math.round(n * 0.45) }));
/** Hair: a small volume at the crown and down the neck, curls in front, tufts all over the coat, end of the tail. */
/** Masks over the drawn horns in the pictures of front and back: nothing takes their colour */
const horned = () => ages.forEach((A, i) => { const { line, r } = HORNS[i]; for (const v of ['front', 'back']) for (const s of [1, -1]) { const V = A.views[v], L = [], R = []; line.forEach((p, k) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), w = r[k] + 5, at = (q) => [V.mid + (v === 'front' ? 1 : -1) * s * (p[0] + q * w * dy / l), A.ground - (p[1] - q * w * dx / l)]; L.push(at(1)); R.unshift(at(-1)); }); (V.hide ??= []).push([...L, ...R]); } });
export const mane = [
  { fit: [], middle: [0, 345, 214], part: [0, 425, 268], face: [[0, 322, 304], [94, 84, 74]],
    hull: [egg('m1', 'head', [0, 384, 228], [57, 27, 56], { k: 20 }), egg('m2', 'head', [0, 338, 192], [57, 58, 42], { k: 20 }), egg('m3', 'neck', [0, 290, 176], [34, 34, 26], { k: 20 })],
    long: (p) => (p[1] > 395 ? 34 : 44), lift: 8, wide: 6.5, sweep: 0.25,
    quiff: [], curls: CURLS[0],
    tufts: tufts([[72, 268, 246], [24, 176, 228], [66, 150, 84], [84, 160, 172], [82, 104, 166], [62, 50, 176], [84, 150, 10], [62, 50, -14]], 1), tail: { len: 78, wide: 11, open: 0.35 } },
  { fit: [], middle: [0, 440, 236], part: [0, 512, 282], face: [[0, 432, 306], [80, 72, 62]],
    hull: [egg('m1', 'head', [0, 478, 236], [46, 36, 42], { k: 18 }), egg('m2', 'head', [0, 438, 212], [45, 50, 36], { k: 18 }), egg('m3', 'neck', [0, 396, 204], [29, 34, 23], { k: 18 })],
    long: (p) => (p[1] > 488 ? 28 : 40), lift: 7, wide: 5.6, sweep: 0.25,
    quiff: [], curls: CURLS[1],
    tufts: tufts([[56, 384, 262], [22, 256, 250], [66, 226, 90], [74, 244, 184], [64, 176, 186], [48, 48, 196], [72, 232, 4], [48, 48, -28]], 0.95), tail: { len: 92, wide: 11, open: 0.32 } },
  { fit: [], middle: [0, 765, 34], part: [0, 846, 84], face: [[0, 758, 116], [88, 78, 64]],
    hull: [egg('m1', 'head', [0, 808, 40], [53, 44, 48], { k: 20 }), egg('m2', 'head', [0, 764, 8], [50, 54, 40], { k: 20 }), egg('m3', 'neck', [0, 716, 2], [34, 34, 26], { k: 20 })],
    long: (p) => (p[1] > 818 ? 32 : 46), lift: 8, wide: 6.4, sweep: 0.25,
    quiff: [], curls: CURLS[2],
    tufts: tufts([[62, 712, 66], [30, 560, 116], [104, 440, 80], [116, 540, 14], [164, 460, 36], [142, 420, 66], [130, 290, 0], [82, 62, 4]], 1.35), tail: { len: 118, wide: 17, open: 0.32 } }
];

/** Horns, good and wicked: line and radii per age. The gold ring sits at the root of the good ones. */
const HORNS = [
  { line: [[52, 368, 246], [73, 388, 239], [80, 402, 236], [76, 420, 233], [64, 437, 232]], r: [14.5, 14, 12, 8, 0.8], bad: [[50, 368, 246], [75, 386, 240], [87, 402, 236], [86, 424, 232], [70, 444, 230]], rb: [15, 14.5, 12.5, 8, 0.6] },
  { line: [[40, 474, 248], [66, 494, 238], [72, 512, 230], [62, 530, 230], [39, 542, 234]], r: [12.5, 12, 10, 6.5, 0.6], bad: [[40, 474, 248], [70, 491, 238], [81, 512, 230], [74, 536, 229], [50, 554, 233]], rb: [14, 13.5, 11.5, 7.5, 0.6] },
  { line: [[42, 800, 62], [71, 826, 44], [78, 848, 36], [70, 868, 42], [50, 882, 57]], r: [15.5, 14.5, 12, 7.5, 0.6], bad: [[34, 796, 56], [90, 812, 38], [119, 836, 26], [118, 872, 22], [86, 900, 30]], rb: [22, 21, 17, 10.5, 0.7] }
];
horned();
export function hard(A, list) {
  const H = HORNS[ages.indexOf(A)], side = (l, s) => l.map((p) => [p[0] * s, p[1], p[2]]), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), gold = add(H.line[0], add(H.line[1], H.line[0], -1), 0.62);
  return [...mouth(A, list, { set: 'cow', inset: 0.34, reach: 0.78, hump: 0.26, roof: [0.74, 0.1], young: [1, 0.5, 0][ages.indexOf(A)], out: { low: [{ x: 43, z: 330, long: 6, drop: 2, wide: 2.8 }, { x: 35, z: 337, long: 8, drop: 2, wide: 3.4 }, { x: 38, z: 150, long: 13, drop: 3, wide: 5.2 }].map((o) => ({ ...o, spread: 0.25, back: 0.1, near: 1 }))[ages.indexOf(A)] } }), ...[1, -1].flatMap((s) => [
    { ...strand('head', side(H.line, s), H.r, [1, 1], ['#e9cdb0', '#fbeee6'], { ring: 0, seg: 26, n: 10, rings: [5, 8, 11, 13], groove: 0.91 }), bad: { line: side(H.bad, s), r: H.rb, c: ['#1f1713', '#dba63c'].map(rgb), ring: 0 } },
    strand('head', side([H.line[0], gold], s), [H.r[0] * 1.1, H.r[1] * 1.12], [1, 0], ['#c98a2c', '#e9b758'], { seg: 3, n: 12 })
  ])];
}
export const locks = 340;
/** Tufts sit only on the limb they move with; what an arm or the tail covers takes no colour from it */
export const firm = true;
