// The turtle, measured from scripts/drawings/tiere/creature-turtle-views-good.webp (front, right side, back, head) and -views-evil.webp (head from the side). All numbers are pixels of the good
// sheet: x to her left, y up from the ground, z from the hip ahead. Good and wicked are one mesh with one body; the head has a second shape, another one at every age (the sheet draws all
// three alike, the author wants them told apart). She has no fur; the shell is built by src/render/models/creature/hero/shell.js. The wicked sheet stands at other scales, so its views say how it maps (`k`).
import { both, egg, limb, paw, tail, trunk } from '../plan.mjs';
import { mouth } from '../mouth.mjs';
import { add, back, cross, dot, lerp, mul, smooth, sub, unit } from '../math.mjs';
import { shell } from '../../../src/render/models/creature/hero/shell.js';

export const drawing = 'creature-turtle-views-good', evil = 'creature-turtle-views-evil';
export const bald = true;
/** Cells of the mesh: body, face; rounds that smooth folds */
export const cell = [4.4, 1.9], unfold = 20;
/** At rest the arms are spread, clear of the broad belly; the corners of the mouth keep their points in all shapes */
const lean = (a) => [0, Math.cos(a), Math.sin(a)];
export const rest = { hips: lean(0.62), spine: lean(0.62), chest: lean(0.62), neck: lean(0.5), arm: [0.74, -0.67, 0], fore: [0.6, -0.79, 0.14], hand: [0.3, -0.8, 0.52], fing: [0.2, -0.82, 0.54], leg: [0.16, -0.98, 0.08], shin: [0.06, -0.96, -0.26], foot: [0.04, -0.93, 0.36] };
export const lips = true;
/** Size of the wicked head, one number per age: 1 = as high as the good one; the shapes below make it 1.1, 1.25 and 1.3 times as long */
export const HEAD = [1, 1, 1];

// ---- the head in units of its half width, from its middle
const GOOD = {
  skull: [[0, 0.08, 0], [0.86, 0.67, 0.6]], crown: [[0, 0.2, 0.2], [0.72, 0.5, 0.5]], temple: [[0.52, -0.08, 0], [0.4, 0.5, 0.5]], cheek: [[0.56, -0.24, 0.2], [0.44, 0.4, 0.48]], jowl: [[0.42, -0.38, 0.2], [0.46, 0.38, 0.46]], chin: [[0, -0.37, 0.42], [0.67, 0.41, 0.49]], under: [[0, -0.32, 0.64], [0.6, 0.21, 0.3]],
  muzzle: [[0, -0.08, 0.5], [0.58, 0.32, 0.42]], pad: [[0.2, -0.17, 0.73], [0.34, 0.27, 0.26]], nose: [[0, -0.01, 0.8], [0.29, 0.19, 0.23]], nostril: [[0.155, 0.02, 0.985], [0.03, 0.022, 0.05]], ridge: [[0.26, 0.48, 0.48], [0.6, 0.36, 0.3], [0.08, 0.08]],
  eye: [[0.47, 0.17, 0.39], 0.31], lip: { y: -0.33, corner: [0.48, -0.17, 0.62], back: 0.28 }
};
/** The wicked one, as drawn: a flat wide wedge, level from the brows backwards, widest at the corners of the mouth, short behind the eyes, broad in the throat; a ridge of bone over each eye runs down to the
 * nose. wide: half width against the good head; b: how far she reaches back and ahead; tall, slim: height and width of the snout; the rest are the numbers of the drawing */
const wedge = ({ wide, z: [z0, z1], tall = 1, slim = 1, chub = 1, brow = 1, eye = 0.2, at: ez = 0.99, up = 0 }) => {
  const Z = (z) => z0 + (z + 0.6) / 2.1 * (z1 - z0), k = (z1 - z0) / 2.1, B = ([x, y, z], [a, b, c], w = 1) => [[x * w, (y + up * Math.max(0, z - 0.6)) * tall, Z(z)], [a * w, b * tall, c * k]];
  return {
    wide, skull: B([0, -0.03, 0.04], [0.8, 0.54, 0.6]), crown: B([0, 0.17, 0.42], [0.78, 0.38, 0.8]), temple: B([0.58, -0.05, 0.08], [0.4, 0.44, 0.56]), cheek: B([0.57, -0.13, 0.54], [0.43 * chub, 0.37, 0.6]), jowl: B([0.5, -0.33, 0.44], [0.48 * chub, 0.36, 0.7]),
    chin: B([0, -0.37, 0.8], [0.82, 0.34, 0.66], slim), under: B([0, -0.35, 1.03], [0.75, 0.19, 0.41], slim), muzzle: B([0, -0.13, 0.94], [0.78, 0.22, 0.5], slim), pad: B([0.28, -0.17, 1.17], [0.42, 0.17, 0.27], slim), nose: B([0, -0.05, 1.29], [0.3, 0.125, 0.21], slim), nostril: B([0.145, 0.015, 1.455], [0.05, 0.034, 0.075], slim),
    ridge: [...[[0.16, 0.05, 1.28], [0.68, 0.36, 0.68]].map(([x, y, z]) => [x * slim, (y + up * Math.max(0, z - 0.6)) * tall, Z(z)]), [0.13 * brow, 0.075 * brow], 13],
    eye: [[0.47 * slim, (0.145 + up * 0.2) * tall, Z(ez)], eye], lip: { y: -0.27 * tall + up * 0.4, corner: [0.92, (-0.02 + up * 0.1) * tall, Z(0.45)], back: Z(0.15) }
  };
};
const BAD = [
  wedge({ wide: 1.06, tall: 1.06, z: [-0.55, 1.08], chub: 1.06, brow: 0.9, eye: 0.23, at: 0.94 }), // baby: compact, chubby cheeks, larger eyes, soft ridges
  wedge({ wide: 0.98, z: [-0.45, 1.5], tall: 1.1, slim: 0.9, brow: 0.95, up: 0.1 }), // teenager: lean and long, chin raised
  wedge({ wide: 1.1, z: [-0.5, 1.4], chub: 1.04, brow: 1.2 }) // adult: massive, heavy ridges
];
/** The head of one age in pixels. c: middle, r: half width, long: stretch ahead, t: table */
function head(c, r, long, t) {
  const P = (q) => [q[0] * r, c[1] + q[1] * r, c[2] + q[2] * r * long], E = ([a, b]) => [P(a), [b[0] * r, b[1] * r, b[2] * r * long]], o = Object.fromEntries(['skull', 'crown', 'temple', 'cheek', 'jowl', 'chin', 'under', 'muzzle', 'pad', 'nose', 'nostril'].map((n) => [n, E(t[n])]));
  return { head: { ...o, ridge: [P(t.ridge[0]), P(t.ridge[1]), t.ridge[2].map((x) => x * r), t.ridge[3] ?? 26] }, lip: { y: c[1] + t.lip.y * r, corner: P(t.lip.corner), back: c[2] + t.lip.back * r * long, open: 0.2, arch: 0, taper: 0.5, loose: 0.9 }, eye: { at: P(t.eye[0]), r: t.eye[1] * r } };
}
/** Joints that follow from the middle of the head */
const joints = (c, r, t) => ({ head: [0, c[1] - 0.3 * r, c[2] - 0.2 * r], jaw: [0, c[1] - 0.12 * r, c[2] + (t.lip.corner[2] - 0.55) * r], earL: [t.skull[1][0] * r * 0.8, c[1] + 0.1 * r, c[2]] });
const EYE = { turn: 0.42, wide: 1.06, up: 0.66, low: 0.52, slant: 0.02, reach: 1.4 };

const body = [
  { name: 'baby', metres: 0.0062, ground: 484, fur: 0, brows: [[1810, 161, 6.5], [1832, 158, 7.6], [1857, 165, 7.2], [1880, 180, 5.8], [1895, 197, 3.6], [1904, 215, 1.4]], c: [0, 246, 249], r: 102, long: 1, bad: [0, 236, 249],
    J: { hips: [0, 110, 0], spine: [0, 116, 66], chest: [0, 122, 132], neck: [0, 138, 196], armL: [58, 128, 185], foreL: [68, 84, 192], handL: [78, 42, 190], fingL: [80, 26, 196], fingTipL: [80, 20, 255], legL: [58, 118, -2], shinL: [72, 78, 0], footL: [78, 40, -8], toeL: [79, 26, 0], toeTipL: [79, 20, 44], tail1: [0, 74, -30], tail2: [0, 68, -48], tail3: [0, 63, -62], tail4: [0, 59, -74], tail5: [0, 56, -84], tailTip: [0, 54, -93] },
    T: { hips: [68, 62], spine: [76, 70], chest: [70, 66], neck: [48, 48], nape: [50, 48], rump: -24 }, thick: { neck: [54, 52], nape: [60, 54] }, paunch: [[0, 112, 90], [72, 68, 100]], arm: [[37, 44], [34, 42], [40, 42], [42, 38]], leg: [[40, 46], [38, 44], [42, 43], [42, 38]], tail: [17, 14, 11, 8, 5, 2.5],
    hand: { w: 47, h: 34, k: 16, toe: 14, back: 15, palm: 8, tall: 1.12, arch: 11 }, foot: { w: 47, h: 34, k: 16, toe: 14, back: 14, palm: 2, tall: 1.12, arch: 11 }, shell: { at: [0, 122, 80], half: [110, 146, 116], lean: 0.17, sweep: 0.26 } },
  { name: 'teenager', metres: 0.01654, ground: 1015, fur: 0, brows: [[1816, 649, 6.5], [1840, 641, 7.9], [1865, 649, 7.9], [1890, 665, 6.1], [1905, 681, 4.3], [1915, 699, 1.4]], c: [0, 315, 298], r: 107, long: 1, bad: [0, 300, 300],
    J: { hips: [0, 165, 0], spine: [0, 176, 82], chest: [0, 190, 164], neck: [0, 212, 238], armL: [74, 212, 230], foreL: [84, 130, 236], handL: [92, 56, 232], fingL: [93, 34, 238], fingTipL: [94, 25, 302], legL: [70, 170, 0], shinL: [82, 110, -2], footL: [90, 50, -12], toeL: [92, 34, -2], toeTipL: [92, 25, 58], tail1: [0, 112, -34], tail2: [0, 104, -53], tail3: [0, 98, -69], tail4: [0, 93, -82], tail5: [0, 89, -93], tailTip: [0, 86, -103] },
    T: { hips: [80, 72], spine: [88, 86], chest: [82, 80], neck: [56, 54], nape: [54, 52], rump: -30 }, thick: { neck: [58, 56], nape: [58, 54] }, paunch: [[0, 168, 108], [84, 82, 122]], arm: [[44, 48], [44, 46], [50, 48], [52, 46]], leg: [[48, 52], [46, 48], [50, 48], [52, 44]], tail: [20, 17, 14, 10, 6, 3],
    hand: { w: 57, h: 42, k: 18, toe: 17, back: 14, palm: 4, tall: 1.18, arch: 13 }, foot: { w: 57, h: 42, k: 18, toe: 17, back: 18, palm: 2, tall: 1.18, arch: 13 }, shell: { at: [0, 184, 102], half: [124, 158, 146], lean: 0.24, sweep: 0.26, crooked: 0.05 } },
  { name: 'adult', metres: 0.01752, ground: 1830, fur: 0, brows: [[1821, 1208, 6.5], [1847, 1199, 7.9], [1872, 1207, 7.9], [1897, 1224, 6.5], [1915, 1244, 4.3], [1931, 1268, 1.4]], c: [0, 609, 118], r: 101, long: 1.1, bad: [0, 556, 142],
    J: { hips: [0, 235, 20], spine: [0, 318, 36], chest: [0, 404, 38], neck: [0, 480, 80], armL: [84, 428, 54], foreL: [150, 332, 50], handL: [178, 254, 72], fingL: [176, 224, 84], fingTipL: [162, 176, 106], legL: [70, 235, 14], shinL: [84, 150, 18], footL: [92, 66, 2], toeL: [94, 42, 24], toeTipL: [95, 31, 116], tail1: [0, 184, -46], tail2: [0, 172, -58], tail3: [0, 161, -68], tail4: [0, 151, -77], tail5: [0, 142, -84], tailTip: [0, 133, -90] },
    T: { hips: [98, 92], spine: [106, 98], chest: [94, 84], neck: [58, 56], nape: [56, 54], rump: 0 }, thick: { neck: [76, 70], nape: [90, 72] }, paunch: [[0, 294, 62], [106, 138, 104]], arm: [[46, 50], [44, 46], [36, 42], [38, 36]], leg: [[58, 70], [52, 62], [54, 60], [62, 56]], tail: [24, 20, 16, 11, 7, 3],
    hand: { w: 43, h: 32, k: 7, toe: 13, back: 20, palm: -8, tall: 1.05, arch: 10, yaw: -1.05 }, foot: { w: 70, h: 50, k: 18, toe: 21, back: 34, palm: 16, tall: 1.2, arch: 15 }, shell: { at: [0, 380, -14], half: [146, 138, 192], lean: 1.256, sweep: 0 } }
];
/** Boxes of the views: [x, y, w, h], middle, sizes; on the good sheet, then on the wicked one. face, long: the eye on the drawn heads, how much larger they are across than ours */
const VIEWS = [
  { good: { front: [[90, 100, 290, 400], 232], side: [[500, 100, 470, 400], 590], blank: [844, 172, 924, 258], back: [[1100, 100, 320, 400], 1258, 1.17], head: [[1530, 80, 440, 390], 1747, 2, 260] }, bad: { ground: 503, high: 0.97, front: [[70, 110, 360, 410], 246, 1.24], side: [[480, 110, 580, 410], 590], back: [[1090, 110, 360, 410], 1271, 1.26], face: [[246, 279], 1.01, 1.04], long: [[1518, 130, 510, 420], [1856, 252], 2.75, 1.73] } },
  { good: { front: [[70, 540, 330, 490], 234], side: [[470, 540, 530, 490], 570], blank: [884, 634, 956, 712], back: [[1070, 540, 370, 490], 1257, 1.16], head: [[1530, 560, 460, 440], 1754, 2, 746] }, bad: { ground: 1030, high: 0.95, front: [[50, 570, 390, 475], 248, 1.2], side: [[470, 570, 600, 475], 578], back: [[1080, 570, 390, 475], 1276, 1.17], face: [[248, 746], 1.08, 1.05], long: [[1518, 620, 510, 460], [1857, 741], 2.65, 1.77] } },
  { good: { front: [[20, 1080, 410, 770], 230], side: [[485, 1080, 430, 770], 660], blank: [794, 1156, 870, 1236], back: [[1005, 1080, 470, 770], 1239, 1.1], head: [[1510, 1130, 500, 470], 1757, 2.31, 1309] }, bad: { ground: 1783, high: 0.93, front: [[30, 1090, 430, 710], 248, 1.16], side: [[500, 1090, 540, 710], 690], back: [[1040, 1090, 460, 710], 1269, 1.16], face: [[248, 1257], 0.99, 1.02], long: [[1518, 1180, 510, 540], [1864, 1320], 2.65, 2.05] } }
];
/** Outline of an oval */
const oval = (x, y, a, b) => Array.from({ length: 24 }, (_, i) => [x + a * Math.cos(i * Math.PI / 12), y + b * Math.sin(i * Math.PI / 12)]);
const all = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** What lies over the skin on the sheets (ribbon, bell, shell from behind, grass) and toes drawn at the heels: no colour is taken there */
const HIDE = [
  { good: { front: [[[178, 355], [190, 355], [205, 380], [225, 388], [242, 388], [262, 375], [275, 355], [288, 355], [280, 385], [258, 400], [258, 446], [207, 446], [207, 400], [188, 388]]], side: [[[795, 325], [815, 330], [845, 362], [865, 395], [860, 420], [820, 418], [815, 400], [830, 378], [800, 345]], [[628, 380], [668, 380], [668, 434], [664, 434], [668, 492], [638, 492], [637, 455], [625, 440], [622, 415]], all(727, 380, 738, 440)], back: [all(1090, 380, 1143, 500), all(1377, 380, 1430, 500), [[1090, 0], [1430, 0], [1430, 360], [1395, 392], [1320, 414], [1258, 416], [1200, 414], [1140, 396], [1090, 360]]], head: [all(1500, 425, 2000, 500)] },
    bad: { front: [[[175, 360], [195, 362], [215, 380], [247, 388], [280, 380], [300, 362], [318, 360], [300, 390], [278, 402], [280, 482], [218, 482], [216, 402], [195, 392]]], side: [[[780, 305], [803, 310], [830, 355], [860, 385], [882, 425], [880, 475], [835, 475], [825, 420], [838, 400], [800, 360]]], back: [all(1060, 380, 1130, 520), all(1412, 380, 1480, 520), [[1060, 0], [1480, 0], [1480, 358], [1440, 395], [1360, 432], [1270, 442], [1180, 432], [1100, 395], [1060, 358]], all(1090, 464, 1460, 520)], long: [[[1500, 280], [1525, 285], [1640, 415], [1650, 470], [1670, 520], [1590, 545], [1580, 470], [1500, 390]]] } },
  { good: { front: [[[168, 812], [184, 812], [200, 845], [225, 862], [245, 862], [268, 845], [284, 812], [300, 812], [288, 855], [266, 885], [265, 940], [200, 940], [203, 885], [180, 855]]], side: [[[812, 788], [836, 788], [864, 835], [890, 870], [887, 902], [833, 902], [831, 885], [850, 850], [820, 815]], [[618, 870], [650, 870], [650, 922], [642, 1010], [623, 1010], [621, 975], [611, 960], [614, 915]], all(742, 860, 753, 925)], back: [all(1060, 860, 1129, 1030), all(1391, 860, 1460, 1030), [[1070, 0], [1450, 0], [1450, 850], [1390, 892], [1310, 932], [1257, 936], [1190, 929], [1130, 892], [1070, 850]]], head: [all(1500, 930, 2000, 1030)] },
    bad: { front: [[[172, 828], [190, 828], [215, 860], [247, 868], [280, 860], [306, 828], [322, 828], [305, 868], [280, 890], [282, 972], [214, 972], [214, 890], [190, 868]]], side: [[[798, 780], [817, 780], [847, 818], [870, 853], [890, 900], [872, 958], [833, 958], [826, 920], [842, 870], [803, 822]]], back: [all(1040, 860, 1120, 1060), all(1430, 860, 1490, 1060), [[1040, 0], [1480, 0], [1480, 870], [1390, 915], [1330, 932], [1275, 936], [1210, 932], [1160, 915], [1070, 870]], all(1060, 988, 1480, 1060)], long: [[[1500, 780], [1535, 790], [1655, 930], [1695, 1015], [1665, 1070], [1595, 1070], [1598, 960], [1500, 890]]] } },
  { good: { front: [[[165, 1322], [182, 1322], [195, 1350], [220, 1365], [245, 1365], [270, 1350], [280, 1322], [297, 1322], [292, 1362], [264, 1388], [264, 1445], [200, 1445], [202, 1388], [172, 1362]]], side: [[[700, 1300], [730, 1300], [780, 1325], [818, 1360], [867, 1400], [864, 1442], [810, 1442], [804, 1395], [788, 1380], [738, 1347], [700, 1330]]], back: [oval(1243, 1445, 188, 252), all(1000, 1000, 1500, 1250)], head: [all(1500, 1525, 2020, 1620)] },
    bad: { front: [[[155, 1325], [172, 1325], [200, 1375], [248, 1396], [295, 1375], [328, 1325], [345, 1325], [318, 1385], [288, 1410], [288, 1508], [210, 1508], [210, 1410], [178, 1385]]], side: [[[772, 1295], [795, 1297], [832, 1348], [860, 1383], [892, 1425], [877, 1482], [833, 1482], [836, 1420], [836, 1397], [798, 1367], [772, 1328]]], back: [oval(1268, 1400, 192, 212), all(1000, 1000, 1500, 1240)], long: [[[1500, 1320], [1525, 1335], [1645, 1515], [1695, 1630], [1640, 1725], [1565, 1640], [1590, 1560], [1500, 1480]]] } }
];
/** The drawn eyes, wiped off the skin: view, middle, radii; on the front views the other one is mirrored */
const EYES = [{ good: { head: [1648, 244, 53, 54], front: [177, 259, 27, 25] }, bad: { head: [198, 275, 31, 22], long: [1855, 247, 48, 36] } }, { good: { head: [1652, 742, 53, 54], front: [176, 722, 29, 25] }, bad: { head: [200, 745, 31, 21], long: [1855, 743, 54, 38] } }, { good: { head: [1650, 1315, 55, 55], front: [183, 1222, 29, 23] }, bad: { head: [195, 1255, 30, 20], long: [1855, 1317, 52, 38] } }];
/** Where the sheets draw the shell in front of shoulders, hips and flanks. front: one side of the sheet, the other is mirrored */
const SHELL = [
  { good: { front: [[95, 290], [150, 310], [178, 338], [160, 365], [130, 385], [118, 402], [100, 400]], side: [[490, 90], [775, 90], [775, 280], [800, 300], [814, 322], [772, 353], [722, 382], [660, 396], [560, 393], [525, 387], [490, 375]] }, bad: { front: [[60, 250], [135, 290], [160, 335], [120, 370], [105, 400], [92, 400], [70, 380]], side: [[480, 180], [800, 180], [805, 300], [792, 328], [732, 354], [680, 369], [600, 399], [560, 404], [530, 424], [480, 424]] } },
  { good: { front: [[75, 700], [140, 760], [168, 815], [130, 845], [95, 895], [75, 880]], side: [[460, 560], [800, 560], [800, 700], [815, 755], [842, 765], [837, 793], [792, 834], [742, 872], [690, 884], [560, 884], [520, 874], [495, 854], [460, 840]] }, bad: { front: [[45, 740], [140, 780], [155, 810], [115, 850], [90, 895], [75, 895], [45, 880]], side: [[460, 650], [820, 650], [815, 770], [782, 814], [702, 844], [622, 869], [580, 884], [552, 914], [460, 924]] } },
  { good: { front: [[70, 1290], [165, 1290], [178, 1325], [130, 1375], [95, 1420], [70, 1460]], side: [[470, 1070], [700, 1070], [715, 1230], [722, 1300], [704, 1347], [680, 1420], [671, 1500], [659, 1567], [631, 1623], [604, 1664], [560, 1660], [470, 1600]] }, bad: { front: [[40, 1280], [185, 1290], [195, 1330], [150, 1350], [115, 1385], [90, 1470], [40, 1500]], side: [[490, 1080], [770, 1080], [778, 1310], [752, 1339], [718, 1358], [694, 1402], [684, 1500], [659, 1562], [629, 1623], [602, 1664], [490, 1644]] } }
];
const age = (A, i, bad) => {
  const t = bad ? BAD[i] : GOOD, k = HEAD[i], r = A.r * (bad ? k * t.wide : 1), long = bad ? 1 : A.long, g = joints(A.c, A.r, GOOD).head, c = bad ? [0, lerp(g[1], A.bad[1], k), lerp(g[2], A.bad[2], k)] : A.c;
  const h = head(c, r, long, t), V = VIEWS[i], [, ey, ez] = h.eye.at, views = {};
  if (!bad) { const G = V.good; views.front = { box: G.front[0], mid: G.front[1], nod: 0.12, like: 0.6, part: 'body' }; views.side = { box: G.side[0], mid: G.side[1], blank: G.blank }; views.back = { box: G.back[0], dir: 'back', at: [0, 0], to: [G.back[1], A.ground], k: [G.back[2], 1] }; views.head = { box: G.head[0], mid: G.head[1], k: G.head[2], level: G.head[3], nod: 0.12, like: 5 }; } else {
    const B = V.bad; for (const v of ['front', 'side', 'back']) views[v] = { box: B[v][0], dir: v, at: [0, 0], to: [B[v][1], B.ground], k: [B[v][2] ?? 1, B.high], part: 'body' };
    views.head = { box: B.front[0], dir: 'front', at: [0, ey], to: B.face[0], k: [B.face[1] / k, B.face[2] / k], part: 'head', like: 2 }; views.long = { box: B.long[0], dir: 'side', at: [ez + h.eye.r * 0.75, ey], to: B.long[1], k: [B.long[2] / k, B.long[3] / k], part: 'head', like: 1.4 };
  }
  if (i < 2) delete views.back; // their hind legs are drawn with a bright rim of light, leather is better
  const W = SHELL[i][bad ? 'bad' : 'good'], m2 = 2 * (bad ? V.bad : V.good).front[1];
  for (const [v, l] of Object.entries(HIDE[i][bad ? 'bad' : 'good'])) if (views[v]) views[v].hide = v === 'front' ? [...l, W.front, W.front.map(([x, y]) => [m2 - x, y])] : v === 'side' ? [...l, W.side] : l;
  for (const [v, r] of [['side', [12, 24]], ['back', [18, 30]], ['head', [3, 9]], ['long', [4, 11]]]) if (views[v]) views[v].rim = r;
  for (const [v, [x, y, a, b]] of Object.entries(EYES[i][bad ? 'bad' : 'good'])) views[v].hide = [...views[v].hide ?? [], oval(x, y, a, b), ...(v === 'long' ? [] : [oval(2 * (views[v].mid ?? views[v].to[0]) - x, y, a, b)])];
  return { ...A, ...h, ...(bad ? { brows: null } : {}), name: bad ? `${A.name}-bad` : A.name, wicked: bad, drawing: bad ? evil : drawing, eye: { ...h.eye, ...EYE, ...(bad ? [{ turn: 0.32, wide: 0.96, up: 0.66, low: 0.48, slant: 0.16 }, { turn: 0.32, wide: 0.95, up: 0.64, low: 0.46, slant: 0.2 }, { turn: 0.34, wide: 0.95, up: 0.64, low: 0.46, slant: 0.2 }][i] : {}) }, J: { ...A.J, ...joints(c, r, t) }, T: bad ? { ...A.T, ...A.thick } : A.T, top: [162, 620, 1145][i], views };
};
export const ages = body.map((A, i) => age(A, i, false));
/** The same three ages wicked: only the head and the neck have another shape */
export const wicked = body.map((A, i) => age(A, i, true));
/** Views whose outline the body is fitted to, and boxes of the sheet where the shell, the grass or the bell make the outline */
export const fitted = ['front', 'side'];
const COVER = [{ front: [[0, 0, 500, 415]], side: [[0, 0, 730, 412], [500, 0, 1000, 425], [500, 0, 562, 440]] }, { front: [[0, 0, 500, 880]], side: [[0, 0, 760, 885], [500, 0, 1000, 905], [470, 0, 552, 925]] }, { front: [[0, 0, 500, 1390]], side: [[0, 0, 640, 1690], [0, 0, 1000, 1440]] }];
ages.forEach((A, i) => { A.hairy = COVER[i]; });

/** Turns a hand about the way it points: the fingers of the grown one stand one behind the other */
const twist = (l, P, o, tip) => { if (!P.yaw) return l; const d = unit(sub(tip, o)), c = Math.cos(P.yaw), s = Math.sin(P.yaw), R = (v) => add(add(mul(v, c), cross(d, v), s), d, dot(d, v) * (1 - c)); return l.map((b) => { const y = unit(sub(b.b, b.a)), z = unit(cross([1, 0, 0], y)), x = cross(y, z), M = [x, z, y].map(R); return { ...b, a: add(o, R(sub(b.a, o))), b: add(o, R(sub(b.b, o))), turn: [0, 1, 2].flatMap((i) => M.map((m) => m[i])) }; }); };
/** The body of one age. All ages give the same blobs in the same order. */
export function blobs(A) {
  const { J, head: H } = A;
  return [
    ...trunk(J, A.T, 16), egg('paunch', 'spine', ...A.paunch, { k: 26, soft: 13 }),
    ...both([...limb(['upper', 'lower', 'wrist'], ['armL', 'foreL', 'handL'], J, ['armL', 'foreL', 'handL', 'fingL'], A.arm, 8), ...twist(paw('h', ['handL', 'fingL'], J.handL, J.fingL, J.fingTipL, A.hand), A.hand, J.fingL, J.fingTipL), ...limb(['thigh', 'calf', 'hock'], ['legL', 'shinL', 'footL'], J, ['legL', 'shinL', 'footL', 'toeL'], A.leg, 14), ...paw('f', ['toeL', 'toeL'], J.footL, J.toeL, J.toeTipL, A.foot)]), ...tail(J, A.tail),
    egg('skull', 'head', ...H.skull, { k: 16 }), egg('crown', 'head', ...H.crown, { k: 18 }), ...both([egg('temple', 'head', ...H.temple, { k: 18 }), egg('cheek', 'head', ...H.cheek, { k: 18 }), egg('jowl', 'jaw', ...H.jowl, { k: 18 })]), egg('chin', 'jaw', ...H.chin, { k: 16 }), egg('under', 'jaw', ...H.under, { k: 12 }), egg('muzzle', 'head', ...H.muzzle, { k: 22 }),
    ...both([{ n: 'ridge', bone: 'head', a: H.ridge[0], b: H.ridge[1], ra: H.ridge[2][0], rb: H.ridge[2][1], k: H.ridge[3] }, egg('orb', 'head', A.eye.at, [A.eye.r + 1, A.eye.r + 1, A.eye.r], { k: 10 }), egg('pad', 'head', ...H.pad, { k: 16 })]), egg('nose', 'head', ...H.nose, { k: 16 }), ...both([egg('nostril', 'head', ...H.nostril, { k: 2, cut: true })])
  ];
}
/** Hips, shoulders and trunk stay under the shell */
export function press(A, p, share) {
  const { at, half, sweep = 0 } = A.shell, X = shellAxes(A.shell), v = sub(p, at), x = dot(v, X[0]) / half[0], z = dot(v, X[2]) / half[2], r = Math.hypot(x, z); if (r > 1.45 || r < 1e-3) return null; const y = dot(v, X[1]) / half[1] - sweep * smooth(0, 1.1, z) * 1.2 * Math.min(1, r);
  const m = smooth(-0.2, -0.1, y) * (1 - smooth(0.1, 0.5, share(/^(neck|head|jaw|ear)/))) * smooth(1.45, 1.2, r), most = y < 0 ? 0.9 : 0.86 * Math.sqrt(Math.max(0, 1 - Math.min(1, y * 1.12) ** (1 / 0.36))); if (m <= 0 || r <= most) return null;
  const k = (most / r - 1) * m * 0.8; return add(mul(X[0], x * k * half[0]), X[2], z * k * half[2]);
}
/** Tongue */
/** No teeth: an edge of horn, roof and tongue */
export const hard = (A, list) => mouth(A, list, { set: 'beak', inset: 0.15, tongue: 1.12, hump: 0.2 });
export const gullet = [104, 34, 34], gulletOfAdult = true, gulletWide = true;
export const snug = 1.15;
export const levels = [30000, 15000, 6000, 1700], rim = [7, 17], sure = [0.02, 0.22], lipline = true, ink = 0.9;
export const eyes = { iris: ['#d98a30', '#8a4a18', '#2a1206'], fire: ['#e8a83a', '#b56a16', '#3a1c08'], white: [1, 0.96, 0.9], sallow: [0.92, 0.72, 0.36], wide: 0.64, small: 0.5, lids: 'skin', edge: 'soft', liner: 1, squint: 0, sly: 0, fierce: 1, smile: 0.4, grin: 0.14, pupil: 0.8, same: 1 };


/** Axes of the shell in the drawn pose: left, out of the dome, ahead */
export const shellAxes = ({ lean, crooked = 0 }) => { const c = Math.cos(lean), s = Math.sin(lean), a = Math.cos(crooked), b = Math.sin(crooked); return [[a, b * c, -b * s], [-b, a * c, -a * s], [0, s, c]]; };
/** The shell where it is drawn: what hides the skin, and what the quick pictures show besides it */
export const extra = (A) => { const { at, half, sweep = 0 } = A.shell, { p, index } = shell(30, sweep), X = shellAxes(A.shell), P = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) P[i + k] = at[k] + X[0][k] * p[i] * half[0] + X[1][k] * p[i + 1] * half[1] + X[2][k] * p[i + 2] * half[2]; return [{ P, tri: index, tint: [0.95, 0.65, 0.45] }]; };

/** The tail shows only its bright rim on the sheets */
const TAIL = [[{ bone: /^tail/, c: [152, 130, 66], k: 0.8 }], [{ bone: /^tail/, c: [120, 86, 50], k: 0.8 }]];
export const tame = [0, 0, 0, 1, 1, 1].map((i) => TAIL[i]);
/** Bare leather on the sheets, without freckles: [x, y, w, h] */
const LEATHER = [[625, 1712, 76, 60], [650, 1640, 60, 62]];
/** Moss in the light, on flanks and sides of the legs of the young ones */
const LIT = [172, 146, 82];
/** Skin no view shows: leather cut from the leg in moss on the back, neck and crown. st: rest skeleton of the age, grab: a piece of its sheet */
export function touch(A, st, grab) {
  const moss = A.wicked ? [112, 82, 40] : [146, 127, 70], crown = A.wicked ? [118, 76, 56] : [158, 124, 76], small = !A.wicked && A.name !== 'adult', drawn = sub(st.D.head, st.rest.head), [ra, rb, rr] = A.head.ridge, rl = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]), rx = (rb[0] - ra[0]) / rl, ry = (rb[1] - ra[1]) / rl;
  const L = grab(LEATHER[A.wicked ? 1 : 0]), G = new Float32Array(L.w * L.h); for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) { const at = (X, Y) => { const o = (Math.min(L.h - 1, Math.max(0, Y)) * L.w + Math.min(L.w - 1, Math.max(0, X))) * 4; return (L.rgba[o] + L.rgba[o + 1] + L.rgba[o + 2]) / 3; }; let m = 0; for (let v = -8; v <= 8; v += 4) for (let u = -8; u <= 8; u += 4) m += at(x + u, y + v) / 25; G[y * L.w + x] = at(x, y) - m; }
  const fold = (x, n) => { const q = ((x % (2 * n - 2)) + 2 * n - 2) % (2 * n - 2); return q < n - 1 ? q : 2 * n - 2 - q; }, grain = (x, y) => { [x, y] = [fold(x * 0.8 + y * 0.6 + 31, L.w), fold(y * 0.8 - x * 0.6 + 17, L.h)]; const i = Math.min(L.w - 2, Math.floor(x)), j = Math.min(L.h - 2, Math.floor(y)), u = x - i, v = y - j, o = j * L.w + i; return (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + L.w] * (1 - u) + G[o + L.w + 1] * u) * v; };
  const eyes = [1, -1].map((k) => add(st.rest.head, sub([A.eye.at[0] * k, A.eye.at[1], A.eye.at[2]], st.D.head))), far = A.metres > 0.01 ? 1 : 1.3;
  return (rgba, o, p, sure, n, mean) => {
    if (small) { const l = (mean[0] + mean[1] + mean[2]) / 3, k = lerp(1, Math.min(1.7, 98 / Math.max(20, l)), l < 98 ? smooth(3.2, 4.2, Math.min(...eyes.map((c) => Math.hypot(...sub(p, c)))) / A.eye.r) : 0); for (let c = 0; c < 3; c++) rgba[o + c] = Math.min(255, rgba[o + c] * k); } // drawn shadow under shell and chin lies as a patch on the legs
    if (A.wicked) { const d = smooth(0.35, 0.85, n[1]) * smooth(1.2, 2.2, Math.min(...eyes.map((c) => Math.hypot(...sub(p, c)))) / A.eye.r); for (let c = 0; c < 3; c++) rgba[o + c] *= 1 - d * [0.42, 0.5, 0.36][c]; // dark on top, with a purple gleam
      // the scowl: shadow under the ridges, folds between them
      const q = add(p, drawn), R = A.eye.r, x = Math.abs(q[0]) - ra[0], y = q[1] - ra[1], t = (x * rx + y * ry) / rl, off = (x * ry - y * rx) / rr[0], front = smooth(A.eye.at[2] - R * 1.2, A.eye.at[2] - R * 0.2, q[2]) * smooth(-0.1, 0.3, n[2]);
      const under = smooth(0.45, 1.0, off) * smooth(2.3, 1.2, off) * smooth(A.eye.at[1] - R * 0.35, A.eye.at[1] + R * 0.1, q[1]) * smooth(-0.05, 0.15, t) * smooth(1.12, 0.85, t), line = (X, Y, a, b, w) => smooth(w, w * 0.25, Math.abs(X - a - b * Y * Y)) * smooth(-0.55, -0.2, Y) * smooth(1.15, 0.5, Y), fx = Math.abs(q[0]) / R, fy = (q[1] - ra[1]) / R, fold = Math.max(line(fx, fy, 0.34, 0.5, 0.15), 0.8 * line(fx, fy - 0.1, 0.05, 0.12, 0.1));
      const s = 1 - front * Math.max(0.62 * under, 0.45 * fold); for (let c = 0; c < 3; c++) rgba[o + c] *= s ** [1, 1.12, 1.2][c]; }
    if (sure > 0.98) return;
    const by = Math.min(...eyes.map((c) => Math.hypot(...sub(p, c)))) / A.eye.r, away = smooth(1.5, 2.6, by), m = smooth(-0.3, 0.5, 0.8 * n[1] - 0.6 * n[2]) * 0.8 * away, flank = small ? smooth(0.15, 0.55, Math.abs(n[0])) * smooth(3.2, 4.2, by) * 0.55 * (1 - m) : 0, W = n.map((x) => x ** 4), S = W[0] + W[1] + W[2], q = p.map((x) => x * far), g = (grain(q[2], q[1]) * W[0] + grain(q[0], q[2]) * W[1] + grain(q[0], q[1]) * W[2]) / S * 0.7 * smooth(1.2, 1.8, by), top = smooth(5.5, 4, by);
    for (let c = 0; c < 3; c++) rgba[o + c] = Math.min(255, Math.max(0, rgba[o + c] + ((moss[c] + (crown[c] - moss[c]) * top - rgba[o + c]) * m + (LIT[c] - rgba[o + c]) * flank + g) * (1 - sure)));
  };
}
/** For the game: the shell of every shape at rest beside the joint of the chest, and the drawn joint of the neck, in metres */
export const pack = (A, sk) => ({ necks: A.map((a, i) => sk[i].D.neck.map((x) => +(x * a.metres).toFixed(5))), shell: A.map((a, i) => { const S = sk[i], R = S.R.spine, X = shellAxes(a.shell), v = (q, m = 1) => back(R, q).map((c) => +(c * m).toFixed(5)); return { at: v(sub(a.shell.at, S.D.spine), a.metres), x: v(X[0]), y: v(X[1]), z: v(X[2]), half: a.shell.half.map((c) => +(c * a.metres).toFixed(5)), sweep: a.shell.sweep ?? 0 }; }) });
