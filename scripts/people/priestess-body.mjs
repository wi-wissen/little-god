// Clothes of the priestess in points of her body sheet: long robe with embroidered borders and wide hanging sleeves, golden belt, necklaces with a pendant, braids with golden cuffs.
import { add } from './mesh.mjs';
import { tailor } from './parts-dress.mjs';
import { girth, hold, way } from './parts-waves.mjs';

const { cos, max, PI, sin } = Math, k = 0.0035, C = 355, S = 726, R = 1120;
const flip = (l, c) => l.map(([x, y]) => [2 * c - x, y]);
const wingF = [[398, 172], [420, 165], [440, 180], [457, 204], [445, 250], [437, 310], [430, 350], [420, 325], [408, 260], [397, 215]], wingB = [[1160, 172], [1185, 165], [1205, 182], [1223, 206], [1212, 245], [1200, 310], [1188, 350], [1175, 320], [1163, 270], [1153, 215]], armF = [[389, 122], [402, 135], [420, 158], [420, 170], [398, 174], [391, 160]], armB = [[1153, 125], [1168, 135], [1185, 160], [1160, 174]];
const SEEN = {
  front: {
    skirt: [[[322, 200], [343, 196], [370, 196], [392, 200], [406, 250], [417, 310], [425, 350], [436, 420], [444, 470], [430, 478], [397, 474], [372, 470], [318, 474], [270, 478], [264, 470], [278, 400], [292, 345], [305, 250]]], bodice: [[[325, 112], [336, 118], [343, 150], [350, 172], [361, 172], [368, 150], [376, 118], [388, 114], [392, 140], [388, 168], [386, 174], [327, 174], [322, 160], [318, 140]]],
    band: [[[328, 178], [348, 178], [348, 191], [328, 191]], [[364, 178], [386, 178], [386, 191], [364, 191]]], sleeves: [armF, flip(armF, C)], shawl: [wingF, flip(wingF, C)], boots: [[[316, 480], [344, 480], [344, 494], [315, 494]], [[369, 480], [391, 480], [398, 494], [369, 494]]]
  },
  side: {
    skirt: [[[748, 200], [765, 196], [775, 240], [783, 320], [782, 400], [784, 470], [740, 474], [715, 484], [690, 484], [663, 470], [675, 410], [690, 375], [720, 350], [742, 300], [748, 240]]], bodice: [[[745, 125], [758, 128], [767, 142], [764, 172], [746, 172]]], band: [[[747, 178], [765, 178], [764, 191], [747, 189]]],
    sleeves: [[[708, 125], [728, 112], [742, 125], [744, 168], [706, 168]]], shawl: [[[706, 170], [742, 170], [745, 212], [730, 212], [716, 215], [700, 262], [692, 320], [675, 350], [686, 290], [698, 220]]], boots: [[[735, 480], [765, 480], [778, 488], [779, 494], [728, 494]]]
  },
  back: {
    skirt: [[[1094, 196], [1102, 198], [1108, 250], [1120, 284], [1132, 250], [1138, 198], [1146, 196], [1160, 240], [1172, 310], [1185, 370], [1198, 430], [1206, 470], [1180, 478], [1120, 472], [1060, 478], [1036, 470], [1050, 380], [1068, 300], [1082, 235]]],
    bodiceBack: [[[1074, 118], [1087, 114], [1088, 165], [1080, 165]], [[1152, 114], [1166, 118], [1160, 165], [1152, 165]]], sleeves: [armB, flip(armB, R)], shawl: [wingB, flip(wingB, R)], boots: [[[1084, 489], [1110, 489], [1110, 494], [1080, 494]], [[1131, 489], [1158, 489], [1158, 494], [1131, 494]]]
  }
};
const dot = (i, j = 0) => [1548 + i * 62, 1500 + j * 62, 54, 54];

export const BODY = {
  drawing: 'scripts/drawings/menschen/priestess-body.webp', k, front: C, side: S, rear: R, floor: 496, middle: 0.86,
  views: [{ yaw: 0, c: C }, { yaw: -PI / 2, c: S }, { yaw: PI, c: R }].map((v) => ({ w: 330, k, x: v.c - 165, y: 0, ...v })),
  hands: [[470, 240], [492, 282]], feet: [0.055, 0.02],
  garments: {
    waist: 190,
    skirt: { from: 190, to: 487, half: [[190, 31], [200, 37], [220, 45], [250, 53], [300, 62], [350, 71], [400, 79], [450, 87], [475, 91], [487, 91]], back: [[190, 707], [205, 703], [250, 694], [300, 686], [350, 678], [400, 671], [450, 664], [475, 661], [487, 661]], front: [[190, 766], [205, 769], [250, 775], [300, 780], [350, 783], [400, 784], [450, 785], [487, 785]] },
    bodice: { half: [[125, 34], [140, 35], [150, 34], [160, 33], [175, 30.5], [190, 30.5]], back: [[125, 707], [140, 706], [150, 707], [165, 709], [190, 708]], front: [[125, 757], [135, 765], [145, 768], [160, 767], [175, 764], [190, 765]], reach: 130, neckFront: 132, neckBack: 114, strap: [24, 28, 42], strapBack: 36, pit: 152, flank: 0.15, slim: true },
    collar: { front: 118, back: 104, half: 22, high: 3 },
    arm: [[391, 130], [432, 184], [470, 240]], forearm: [[0, 11.5], [0.2, 11], [0.5, 9.3], [0.8, 7.2], [1, 6.2]],
    // an under sleeve down to the forearm: without it the wide one shows the bent elbow from below
    sleeve: { mid: 727, from: -0.32, to: 1.5, long: true, shape: [[-0.32, 9, 11, 1], [-0.16, 12.5, 15.5, 0], [0.1, 14, 17.5, 0], [0.4, 11, 13, 0], [0.7, 11.5, 12.5, 0], [1, 13, 13.5, 0], [1.25, 12.5, 12.5, 0], [1.5, 11, 11, 0]], cuff: { at: 1.49, long: 0.05, thick: 0.001, r: 10.8, d: 10.8, off: 0 } },
    boot: { place: true, x: 27, heel: 712, ankle: 18, long: 67, sole: 6, step: 2, block: 20, curve: -8, low: 12, top: 32, wide: [[0, 10], [15, 11], [30, 11.5], [45, 14.5], [57, 14.5], [67, 9]], high: [[0, 20], [12, 27], [24, 28], [34, 23], [42, 19], [50, 16], [58, 14], [67, 9]], shaft: [[0, 19, 17, 11.5], [0.5, 18.5, 16, 11.5], [1, 18, 16, 12]], lace: [16, 30] },
    stocking: [[415, 25, 12, 726, 13], [440, 25, 10.5, 726, 12], [463, 25, 9.5, 726, 11], [478, 25, 9, 726, 10.5]]
  },
  boxes: { skirt: [4, 4, 2040, 800], bodice: [492, 812, 520, 540], bodiceBack: [1020, 812, 520, 540], sleeveL: [1548, 812, 490, 200], sleeveR: [1548, 1020, 490, 200], cuffL: [1548, 1228, 200, 60], cuffR: [1756, 1228, 200, 60], band: [4, 1774, 1500, 110], bootL: [990, 1360, 260, 180], bootR: [1258, 1360, 260, 180], shaftL: [492, 1666, 250, 100], shaftR: [750, 1666, 250, 100], soles: [1008, 1666, 240, 40], lace: [1256, 1666, 60, 40], blouse: [4, 1890, 200, 100], ruffle: [212, 1890, 200, 50], stockingL: [492, 1560, 236, 100], stockingR: [736, 1560, 236, 100], shawlL: [4, 812, 480, 470], shawlR: [4, 1290, 480, 470], gold: [1548, 1300, 240, 160], cord: dot(0), pearl: dot(1), pale: dot(2) },
  flat: { cord: [0.40, 0.27, 0.16], gold: [0.70, 0.43, 0.13], pearl: [0.90, 0.84, 0.76], pale: [0.66, 0.52, 0.36], stockings: [0.30, 0.16, 0.10], lace: [0.30, 0.17, 0.10] },
  cold: { skirt: [.095, .108, .19], bodice: [.095, .108, .19], bodiceBack: [.095, .108, .19], sleeves: [.095, .108, .19], shawl: [.095, .108, .19], band: [.36, .37, .42], gold: [.62, .64, .71], pearl: [.75, .78, .86], pale: [.30, .31, .38], boots: [.15, .12, .13], stockings: [.12, .10, .12], soles: [.08, .07, .08], lace: [.30, .29, .32], cord: [.4, .4, .44] },
  ear: { y: 1.489, z: 0.004 },
  few: { apron: 9000, sleeves: 5400 },
  even: 0.15, inset: { skirt: 1.6, sleeves: 1.5, shawl: 1.5, band: 0.6, bodice: 1 }, silver: { skirt: [0.29, 0.41], bodice: [0.36, 0.5], shawl: [0.30, 0.42], sleeves: [0.30, 0.42] },
  patch: { skirt: 0.6, bodice: 0.5, bodiceBack: 0.5, sleeves: 0.5, shawl: 0.5 }, rough: 0.6, bare: { skirt: [10, -1, -0.5], bodice: [10, -1, -0.5], sleeves: [10, -1, -0.5], shawl: [10, -1, -0.5] },
  seen: SEEN,
  extra(g) {
    const t = tailor(g), { Y, ring, put, sheet, D } = g, B = D.boxes, gold = { box: B.gold, dye: 'gold', kind: 'leather' }, pearl = { box: B.pearl, dye: 'pearl', kind: 'leather' }, pale = { box: B.pale, dye: 'pale', kind: 'leather' };
    t.drop('blouse'); t.drop('bodice');
    const neck = t.gown({ front: [[104, 17.5], [112, 16], [120, 12.5], [128, 6.5], [133, 0]], back: [[102, 15], [106, 9], [108, 0]], low: 196, bend: 0.62 });
    t.drape('sleeves', { top: [0.08, 1.66], r: [[0, 0.040], [0.16, 0.055], [0.5, 0.052], [1, 0.044]], hem: [[397, 212], [409, 268], [421, 320], [434, 368]], deep: [0.03, 0.045], slant: 0, wave: 0.005, dye: 'shawl', box: [B.shawlL, B.shawlR], hang: 0.25 });
    // golden belt with raised rims and a buckle
    const hips = (p) => ({ spine: 0.75, hips: 0.25 * (p[1] < g.waist + 0.05 ? 1 : 0.4), chest: p[1] < g.waist + 0.05 ? 0 : 0.15 }), beltAt = (a, y, off) => { const p = ring(a, y, 0), q = ring(a, Y(190), 0), b = Math.hypot(p[0], p[2]) > Math.hypot(q[0], q[2]) ? p : q; return [b[0] + sin(a) * off, y, b[2] + cos(a) * off]; };
    put('apron', sheet(64, 8, (u, v) => beltAt(u * 2 * PI + PI, Y(176 + 17 * v), 0.012 + 0.0035 * (Math.abs(v - 0.5) > 0.36 ? 1 : 0) - 0.004 * (v === 0 || v === 1)), hips, { turn: 0.003, ends: [1, 1, 0, 0] }), { box: B.band, dye: 'band', kind: 'leather' });
    { const z = beltAt(0, Y(184), 0.018)[2]; t.ball('apron', [0, Y(184), z], 0.031, hips, { ...gold, flat: 0.22, tall: 1.05, cols: 16, rows: 8 }); t.rope('apron', Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI, q = (v) => Math.sign(v) * Math.abs(v) ** 0.6; return [q(sin(a)) * 0.031, Y(184) + q(cos(a)) * 0.034, z + 0.003]; }), 0.0036, hips, { ...gold, closed: true, n: 40, sides: 6 }); t.rope('apron', Array.from({ length: 4 }, (_, i) => [0.016 * sin(PI / 4 + i * PI / 2), Y(184) + 0.016 * cos(PI / 4 + i * PI / 2), z + 0.007]), 0.0024, hips, { ...gold, closed: true, n: 20, sides: 5 }); }
    // two strings of beads and the pendant
    for (const [y0, y1, off, r, looks] of [[115, 100, 0.009, 0.0049, [gold]], [124, 101, 0.012, 0.0056, [pale, pearl, gold, pale]]]) { const line = t.necklace(y0, y1, 1.35, off, 60, g.shell), n = line.length; for (let i = 0; i < n; i++) if (line[i][2] > g.zNeck - 0.045) t.ball('apron', line[i], r * (looks.length > 1 && i % 4 === 1 ? 1.35 : 1), t.neckBone, { ...looks[i % looks.length], rows: 4, cols: 6 }); }
    { const chest = () => ({ chest: 1 }), y = Y(138), z0 = max(g.shell([0, y, g.zNeck], [0, 0, 1], true) ?? 0.09, t.skin([0, y, g.zNeck], [0, 0, 1], true) ?? 0.09) + g.zNeck + 0.008, r = 0.0375, lean = 0.12, at = (x, q, d) => [x, y + q, z0 + d - q * lean];
      put('apron', sheet(28, 5, (u, v) => { const a = u * 2 * PI, l = r * v; return at(sin(a) * l, cos(a) * l, 0.0065 * (1 - v ** 3)); }, chest, { flip: true }), gold);
      for (const l of [r, r * 0.72]) t.rope('apron', Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 2 * PI; return at(sin(a) * l, cos(a) * l, l === r ? 0.001 : 0.005); }), l === r ? 0.0038 : 0.0018, chest, { ...gold, closed: true, n: 36, sides: 6 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; t.ball('apron', at(sin(a) * r * 0.42, cos(a) * r * 0.42, 0.0062), 0.0056, chest, { ...gold, flat: 0.6, rows: 4, cols: 7 }); } t.ball('apron', at(0, 0, 0.0065), 0.0065, chest, { ...gold, flat: 0.7 });
      for (const s of [1, -1]) t.rope('apron', [at(s * 0.012, r * 0.95, 0.001), at(s * 0.032, r + 0.022, -0.004)], 0.0022, chest, { ...gold, n: 4, sides: 5 }); }
    // golden cuffs around the braids; the middle ones end in one big cuff
    const L = g.spec.sheet.hair.locks;
    for (const [i, ts] of Object.entries(L.cuffs)) for (const v of ts) { const w = way(L, +i), p = w.at(v), r = girth(L, +i)(v) * 1.1, h = 0.0085; t.lathe('apron', p, [[h, r * 0.9], [h, r * 1.05], [h * 0.4, r], [-h * 0.4, r], [-h, r * 1.05], [-h, r * 0.9]], () => hold(v), { ...gold, cols: 12, flat: 0.84, turnY: -w.g }); }
    // earrings: button, link, pointed oval with a pearl
    for (const s of [1, -1]) { const [x, y, z] = t.lobe(s, [D.ear.y, D.ear.z]), x0 = x + s * 0.004, turnY = s * 0.6, out = [sin(turnY), 0, cos(turnY)], m = [x0 + s * 0.002, y - 0.043, z]; t.ball('apron', [x0, y, z], 0.0092, t.head, { ...gold, flat: 0.5, turnY, cols: 10 }); t.ball('apron', [x0, y - 0.0135, z], 0.005, t.head, { ...gold, tall: 1.2 }); t.lathe('apron', m, [[0.027, 0.0006], [0.019, 0.0075], [0.008, 0.0122], [-0.003, 0.0128], [-0.014, 0.0088], [-0.023, 0.0006]], t.head, { ...gold, cols: 14, flat: 0.28, turnY }); for (const f of [1, -1]) t.lathe('apron', add(add(m, [0, 0.004, 0]), out, 0.0032 * f), [[0.013, 0.0004], [0.004, 0.0032], [-0.004, 0.0048], [-0.009, 0.0030], [-0.0105, 0.0004]], t.head, { ...pearl, cols: 8, flat: 0.7, turnY }); }
    return { neck, shoulders: 0 };
  }
};
