// Clothes of the Seidin gardener in points of her body sheet: wrapped robe with wide sleeves, dark red sash with long ends, blossoms in the hair.
import { add, unit } from './mesh.mjs';
import { tailor } from './parts-dress.mjs';
import { blossom, leaf, tassel } from './parts-flowers.mjs';

const { cos, max, PI, sin } = Math, k = 0.0035, C = 359.5, S = 725, R = 1113;
const flip = (l, c) => l.map(([x, y]) => [2 * c - x, y]);
const wingF = [[250, 214], [280, 176], [305, 158], [326, 150], [318, 210], [303, 265], [292, 290], [284, 285], [272, 235]], wingB = [[1003, 215], [1030, 178], [1055, 160], [1075, 145], [1070, 200], [1052, 270], [1042, 296], [1035, 285], [1022, 240]], armF = [[302, 158], [318, 132], [328, 128], [329, 155], [322, 175], [308, 170]], armB = [[1055, 158], [1068, 134], [1078, 145], [1080, 165], [1072, 178], [1060, 170]];
const SEEN = {
  front: {
    skirt: [[[330, 206], [353, 206], [346, 300], [336, 358], [356, 366], [362, 392], [388, 398], [400, 412], [424, 410], [428, 465], [416, 484], [350, 486], [300, 482], [285, 455], [290, 400], [287, 335], [310, 260]], [[385, 206], [395, 260], [408, 350], [421, 350], [410, 280], [394, 210]]],
    bow: [[[358, 200], [374, 200], [372, 300], [371, 365], [339, 357], [345, 300]], [[374, 200], [384, 200], [396, 290], [402, 350], [409, 403], [372, 389], [373, 300]], [[386, 205], [394, 206], [412, 280], [432, 350], [440, 408], [428, 420], [420, 350], [402, 270]]],
    band: [[[331, 166], [388, 166], [391, 200], [331, 200]]], bodice: [[[328, 120], [344, 110], [363, 138], [378, 112], [402, 126], [392, 145], [389, 162], [331, 162], [328, 145]]],
    sleeves: [armF, flip(armF, C)], shawl: [wingF, flip(wingF, C)], boots: [[[330, 482], [349, 486], [351, 508], [320, 508], [324, 490]], [[364, 486], [384, 486], [396, 500], [397, 508], [364, 508]]]
  },
  side: {
    skirt: [[[752, 206], [770, 206], [772, 250], [777, 350], [783, 380], [794, 436], [782, 470], [775, 485], [710, 486], [673, 477], [669, 440], [690, 400], [665, 365], [684, 300], [700, 316], [735, 306], [750, 262]]],
    band: [[[750, 164], [774, 164], [777, 188], [770, 200], [752, 200]]], bodice: [[[752, 125], [762, 132], [771, 142], [771, 155], [752, 160]]], bodiceBack: [[[713, 118], [709, 130], [711, 155], [715, 155], [716, 125]]],
    sleeves: [[[716, 130], [728, 121], [742, 125], [749, 140], [748, 162], [714, 165]]], shawl: [[[712, 165], [748, 160], [751, 215], [735, 216], [715, 228], [700, 262], [694, 290], [687, 285], [700, 235], [708, 200]]],
    boots: [[[709, 490], [740, 478], [756, 488], [772, 498], [774, 508], [708, 508]]]
  },
  back: {
    skirt: [[[1104, 206], [1150, 206], [1168, 250], [1180, 310], [1181, 350], [1180, 400], [1183, 460], [1166, 480], [1155, 488], [1060, 486], [1044, 465], [1048, 425], [1070, 372], [1106, 362], [1100, 280]]],
    bowBack: [[[1084, 206], [1098, 206], [1101, 300], [1104, 355], [1052, 370], [1040, 395], [1035, 396], [1050, 330], [1062, 270]]], band: [[[1086, 169], [1141, 169], [1143, 202], [1082, 202]]],
    bodiceBack: [[[1092, 112], [1113, 122], [1134, 112], [1158, 126], [1145, 150], [1142, 165], [1084, 165], [1080, 150], [1070, 128]]], sleeves: [armB, flip(armB, R)], shawl: [wingB, flip(wingB, R)],
    boots: [[[1084, 494], [1108, 494], [1108, 508], [1078, 508]], [[1119, 494], [1143, 494], [1150, 508], [1119, 508]]]
  }
};
const dot = (i, j = 0) => [1548 + i * 62, 1500 + j * 62, 54, 54];

export const BODY = {
  drawing: 'scripts/drawings/menschen/seidin-gardener-body.webp', k, front: C, side: S, rear: R, floor: 508, middle: 0.88,
  views: [{ yaw: 0, c: C }, { yaw: -PI / 2, c: S }, { yaw: PI, c: R }].map((v) => ({ w: 330, k, x: v.c - 165, y: 0, ...v })),
  hands: [[479, 246], [500, 288]], feet: [0.055, 0.02],
  garments: {
    waist: 200,
    skirt: { from: 200, to: 487, plain: 360, half: [[200, 32], [210, 38], [230, 47], [260, 56], [300, 64], [350, 70], [400, 72.5], [440, 73.5], [465, 72], [487, 67]], back: [[200, 714], [215, 708], [230, 703], [270, 690], [300, 682], [340, 673], [365, 669], [400, 669], [440, 671], [478, 674], [487, 679]], front: [[200, 770], [230, 773], [250, 775], [300, 778], [350, 781], [400, 788], [437, 793], [478, 787], [487, 781]] },
    bodice: { half: [[125, 34], [140, 33], [150, 32], [160, 31], [170, 30], [185, 29.5], [200, 31]], back: [[125, 709], [140, 708], [150, 710], [160, 713], [170, 715], [200, 714]], front: [[125, 758], [135, 767], [145, 772], [155, 771], [165, 770], [185, 769], [200, 770]], reach: 138, neckFront: 140, neckBack: 124, strap: [24, 27, 42], strapBack: 36, pit: 160, flank: 0.15, slim: true },
    collar: { front: 124, back: 110, half: 22, high: 3 },
    arm: [[396, 136], [437, 190], [479, 246]], forearm: [[0, 11.5], [0.2, 11], [0.5, 9.3], [0.8, 7], [1, 6]],
    // an under sleeve down to the forearm: without it the wide one shows the bent elbow from below
    sleeve: { mid: 729, from: -0.2, to: 1.5, long: true, shape: [[-0.2, 9, 11, 1], [-0.08, 12, 15, 0], [0.1, 13.5, 17, 0], [0.4, 11, 13, 0], [0.7, 11.5, 12.5, 0], [1, 13, 13.5, 0], [1.25, 12.5, 12.5, 0], [1.5, 11, 11, 0]], cuff: { at: 1.49, long: 0.05, thick: 0.001, r: 10.8, d: 10.8, off: 0 } },
    boot: { place: true, x: 21, heel: 708, ankle: 18, long: 67, sole: 9, step: 3, block: 20, curve: -8, low: 14, top: 34, wide: [[0, 10], [15, 11], [30, 11.5], [45, 15.5], [57, 15], [67, 9]], high: [[0, 20], [12, 27], [24, 30], [34, 26], [42, 21], [50, 18], [58, 15], [67, 10]], shaft: [[0, 19, 17, 11.5], [0.5, 18.5, 16, 11.5], [1, 18, 16, 12]], lace: [16, 32], laceWide: 0.012 },
    stocking: [[420, 21, 12, 726, 13], [450, 21, 10.5, 726, 12], [475, 21, 9.5, 726, 11], [490, 21, 9, 726, 10.5]],
    ribbons: [{ line: [[388, 202], [398, 260], [414, 330], [433, 412]], wide: [8, 13, 15, 13], off: 0.004 }, { line: [[366, 200], [364, 250], [359, 300], [355, 358]], wide: [9, 20, 27, 33], off: 0.012 }, { line: [[372, 200], [378, 250], [384, 310], [390, 396]], wide: [9, 19, 28, 36], off: 0.018 }, { line: [[1092, 202], [1086, 250], [1082, 300], [1077, 362]], wide: [15, 32, 42, 50], back: R, off: 0.006 }]
  },
  boxes: { skirt: [4, 4, 2040, 800], bodice: [492, 812, 520, 540], bodiceBack: [1020, 812, 520, 540], sleeveL: [1548, 812, 490, 200], sleeveR: [1548, 1020, 490, 200], cuffL: [1548, 1228, 200, 60], cuffR: [1756, 1228, 200, 60], band: [4, 1774, 1500, 110], bootL: [990, 1360, 260, 180], bootR: [1258, 1360, 260, 180], shaftL: [492, 1666, 250, 100], shaftR: [750, 1666, 250, 100], soles: [1008, 1666, 240, 40], lace: [1256, 1666, 60, 40], blouse: [4, 1890, 200, 100], ruffle: [212, 1890, 200, 50], stockingL: [492, 1560, 236, 100], stockingR: [736, 1560, 236, 100], shawlL: [4, 812, 480, 470], shawlR: [4, 1290, 480, 470], ribbons: [1548, 1300, 490, 190], cord: dot(0), petal: dot(1), gold: dot(2), leaf: dot(3), silk: dot(4), knot: [1548, 1570, 240, 120] },
  flat: { cord: [0.40, 0.27, 0.16], petal: [1.0, 0.70, 0.71], gold: [0.76, 0.52, 0.20], leaf: [0.42, 0.42, 0.13], silk: [0.76, 0.29, 0.25], stockings: [0.22, 0.14, 0.12], knot: [0.42, 0.09, 0.12], lace: [0.30, 0.18, 0.12] },
  cold: { skirt: [.42, .43, .50], bodice: [.42, .43, .50], bodiceBack: [.42, .43, .50], sleeves: [.42, .43, .50], shawl: [.42, .43, .50], band: [.085, .10, .23], bow: [.085, .10, .23], bowBack: [.085, .10, .23], knot: [.085, .10, .23], petal: [.60, .64, .84], gold: [.66, .68, .74], leaf: [.16, .20, .26], silk: [.10, .12, .30], boots: [.15, .12, .13], stockings: [.12, .10, .12], soles: [.08, .07, .08], lace: [.30, .29, .32], cord: [.4, .4, .44] },
  ear: { y: 1.5265, z: 0.013 },
  few: { apron: 9000, sleeves: 5800 },
  even: 0.15, inset: { skirt: 1.6, sleeves: 1.5, shawl: 1.5, bow: 1, bowBack: 1, band: 1 },
  // as drawn: what is red turns midnight blue, the linen silver grey
  patch: { skirt: 0.5, bodice: 0.5, bodiceBack: 0.5, sleeves: 0.5, shawl: 0.5 }, rough: 0.5, duo: Object.fromEntries(['skirt', 'bodice', 'bodiceBack', 'sleeves', 'shawl', 'bow', 'bowBack', 'band', 'knot'].map((n) => [n, [[.21, .29], [.115, .13, .235], [.60, .585, .61]]])),
  seen: SEEN,
  extra(g) {
    const t = tailor(g), { X, Y, ring, put, sheet, D } = g, B = D.boxes, { F, Z: HZ } = D.head, HX = (x) => (x - 564) * 0.00052;
    t.drop('blouse'); t.drop('bodice');
    const neck = t.gown({ front: [[106, 15], [115, 10.5], [125, 6], [135, 1.5], [138, 0]], back: [[104, 13], [108, 8], [110, 0]], low: 206 });
    t.drape('sleeves', { top: [0.2, 1.62], r: [[0, 0.040], [0.16, 0.054], [0.5, 0.052], [1, 0.045]], hem: [[399, 205], [408, 250], [420, 286], [441, 304]], deep: [0.03, 0.035], slant: 0, wave: 0.004, dye: 'shawl', box: [B.shawlL, B.shawlR], hang: 0.25 });
    // wide sash in soft rolls, a knot in front
    const hips = (p) => ({ spine: 0.75, hips: 0.25 * (p[1] < g.waist + 0.05 ? 1 : 0.4), chest: p[1] < g.waist + 0.05 ? 0 : 0.15 });
    put('apron', sheet(72, 22, (u, v) => { const a = u * 2 * PI + PI, y = Y(164 + 40 * v), at = ring(a, y, 0), low = ring(a, Y(200), 0), p = Math.hypot(at[0], at[2]) > Math.hypot(low[0], low[2]) ? at : low; const waistIn = 0.006 * sin(PI * v), roll = 0.0048 * Math.abs(sin(v * PI * 5 + 0.35 * sin(a * 2))) ** 0.7; return [p[0] * (1 + (0.011 + roll - waistIn) / 0.11), y - 0.0025 * sin(a * 3 + v * 9), p[2] + cos(a) * (0.009 + roll - waistIn + (cos(a) < 0 ? 0.011 : 0))]; }, hips, { turn: 0.003, ends: [1, 1, 0, 0] }), { box: B.band, dye: 'band', kind: 'linen' });
    { const z = ring(0, Y(200), 0.024)[2], c = [X(366), Y(190), z]; t.ball('apron', c, 0.031, hips, { box: B.knot, dye: 'knot', kind: 'linen', tall: 1.05, flat: 0.6, cols: 14, rows: 8 }); for (const s of [1, -1]) t.rope('apron', [[c[0], c[1], z], [c[0] + s * 0.045, c[1] + 0.012, z - 0.006], [c[0] + s * 0.085, c[1] + 0.004, z - 0.042]], (v) => 0.013 + 0.013 * sin(PI * v ** 0.7), hips, { box: B.knot, dye: 'knot', kind: 'linen', twist: 0.12, n: 14, sides: 8 }); }
    // blossoms, leaves, tassels and golden beads in the hair, measured in front and side view
    const petal = { box: B.petal, dye: 'petal' }, gold = { box: B.gold, dye: 'gold', kind: 'leather' }, green = { box: B.leaf, dye: 'leaf' }, silk = { box: B.silk, dye: 'silk' }, mid = [0, F(290), HZ(440)];
    const onHair = (p, off) => { const d = unit(p.map((x, i) => x - mid[i])), h = t.hairAt(mid, d); return add(mid, d, max(h ?? 0, 0) + off); };
    if (t.hairAt(mid, [-1, 0, 0])) {
      const one = onHair([HX(345), F(225), HZ(462)], 0.021), two = onHair([HX(280), F(325), HZ(405)], 0.021);
      blossom(g, t, { at: one, n: [-0.8, 0.12, 0.6], r: 0.034, bone: t.head, petal, gold, turn: 0.1 }); blossom(g, t, { at: two, n: [-0.92, 0, 0.25], r: 0.031, bone: t.head, petal, gold, turn: 0.45 });
      for (const [c, d, l] of [[one, [-0.1, -0.1, -1], 0.056], [two, [-0.1, -0.75, -0.8], 0.062], [two, [0, -1, 0.35], 0.052], [one, [-0.05, -1, 0.1], 0.052]]) leaf(g, { at: add(c, [0.006, 0, 0]), d, n: [-1, 0, 0.3], long: l, wide: 0.0105, bone: t.head, look: green });
      for (const [dy, dz, r] of [[-0.030, 0.040, 0.0085], [-0.044, 0.026, 0.0095], [-0.022, 0.058, 0.0075]]) t.ball('apron', onHair(add(one, [0, dy, dz]), 0.017), r, t.head, { ...petal, tall: 1.4, rows: 5, cols: 8 });
      tassel(t, { at: [two[0] - 0.004, two[1] - 0.028, two[2] + 0.004], beads: 9, step: 0.0112, r: 0.0046, long: 0.051, wide: 0.0122, bone: t.head, gold, silk }); tassel(t, { at: [two[0] - 0.012, two[1] - 0.028, two[2] - 0.014], beads: 4, step: 0.0105, r: 0.0042, long: 0.039, wide: 0.0105, bone: t.head, gold, silk });
      const arc = [[395, 165, 478], [425, 152, 481], [463, 126, 487], [500, 113, 495], [533, 112, 506], [565, 117, 515], [592, 127, 522], [615, 141, 528]].map(([x, y, z]) => onHair([HX(x), F(y), HZ(z)], 0)).map((p) => [p, unit(p.map((x, i) => x - mid[i])), Math.hypot(...p.map((x, i) => x - mid[i]))]).map(([, d, r], i, l) => add(mid, d, ((l[i - 1]?.[2] ?? r) + r * 2 + (l[i + 1]?.[2] ?? r)) / 4 + 0.013)); arc.forEach((p, i) => { t.ball('apron', p, 0.0118 - 0.0004 * i, t.head, { ...gold, rows: 6, cols: 9 }); });
      t.rope('apron', arc, 0.0025, t.head, { ...gold, n: 24, sides: 5 });
    }
    // long earrings: bead, pierced oval, drop
    for (const s of [1, -1]) { const [x, y, z] = t.lobe(s, [D.ear.y, D.ear.z]), x0 = x + s * 0.003, turnY = s * 0.45; t.rope('apron', [[x - s * 0.003, y + 0.004, z], [x0, y, z + 0.002], [x0, y - 0.078, z]], 0.0011, t.head, { ...gold, n: 10, sides: 5 }); t.ball('apron', [x0, y - 0.013, z], 0.0068, t.head, { ...gold, flat: 0.6, turnY }); t.ball('apron', [x0, y - 0.041, z], 0.0118, t.head, { ...gold, tall: 1.45, flat: 0.4, turnY, cols: 12 }); t.lathe('apron', [x0, y - 0.066, z], [[0.004, 0.0008], [-0.004, 0.0045], [-0.010, 0.0058], [-0.0155, 0.0036], [-0.017, 0.0004]], t.head, { ...gold, cols: 8 }); }
    return { neck, shoulders: 0 };
  }
};
