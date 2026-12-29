// Archer of Lindra. She has no sheets of her own: the body is cut out of set-soldiers.webp (cut.py), the head has its own sheet (soldier-lindra-bow-head.mjs).
// Diadem with crest, leather breastplate with crossed straps, two skirts, laced sandals; bow and quiver come from render/models/folk/scene/arms.js.
import { border } from './parts-cloak.mjs';
import { mirror } from './man.mjs';
import { blossoms } from './parts-blossoms.mjs';
import { tailor } from './parts-dress.mjs';
import { coils, headband, medal } from './parts-headband.mjs';
import { locks, plait } from './parts-locks.mjs';
import { F as HF, head, place, sz as hz, X as HX, Y as HY, Z as HZ } from './soldier-lindra-bow-head.mjs';

const k = 0.00169, M = 243, S = 691, R = 1198, FLOOR = 1160, sz = (l) => l.map(([x, y]) => [(x - S) * k, (FLOOR - y) * k]), both = (l) => [l, mirror(l, M)], rear = (l) => [l, mirror(l, R)];
const SEEN = {
  front: {
    plate: [[[186, 402], [215, 404], [243, 416], [270, 404], [297, 402], [299, 440], [299, 486], [270, 486], [180, 488], [178, 450]]], shirt: [[[206, 362], [222, 366], [240, 378], [258, 364], [270, 362], [268, 376], [262, 396], [226, 396], [212, 376]]],
    sleeves: both([[140, 384], [152, 378], [168, 392], [172, 420], [168, 455], [164, 480], [140, 470], [106, 453], [118, 430]]), peplum: [[[180, 506], [298, 506], [298, 514], [180, 514]], [[166, 556], [186, 550], [240, 556], [300, 550], [316, 560], [314, 570], [168, 570]]], belt: [[[174, 520], [218, 520], [218, 544], [174, 544]], [[268, 520], [302, 520], [302, 544], [268, 544]]],
    kiltTop: [[[176, 600], [200, 576], [226, 576], [226, 852], [186, 852], [184, 832], [136, 828], [146, 740], [168, 660]], [[256, 576], [290, 576], [300, 640], [322, 660], [340, 740], [354, 800], [356, 830], [330, 854], [258, 856]]], kiltLow: [[[122, 846], [178, 846], [180, 896], [252, 900], [300, 888], [350, 856], [358, 900], [372, 978], [340, 986], [204, 990], [106, 992], [116, 900]]], tab: [[[226, 574], [252, 574], [254, 856], [224, 856]]],
    leather: [[[186, 590], [176, 640], [140, 720], [122, 792], [112, 792], [124, 720], [160, 620], [176, 580]]], bracers: both([[72, 562], [104, 578], [80, 634], [48, 630], [60, 590]]), legs: both([[158, 1002], [208, 1002], [205, 1020], [157, 1020]]),
    greaves: both([[156, 1026], [208, 1026], [206, 1050], [200, 1070], [201, 1096], [163, 1096], [162, 1070], [156, 1048]]), boots: both([[164, 1102], [200, 1102], [204, 1130], [203, 1146], [136, 1146], [140, 1134], [156, 1118]]), soles: both([[136, 1150], [204, 1150], [204, 1156], [136, 1156]])
  },
  side: {
    plate: [[[754, 380], [770, 384], [788, 402], [792, 430], [786, 462], [778, 474], [726, 474], [736, 440], [752, 420], [756, 400]]], sleeves: [[[664, 392], [680, 370], [700, 366], [722, 376], [734, 400], [728, 440], [726, 456], [700, 444], [672, 450], [664, 440]]], belt: [[[716, 520], [772, 520], [774, 542], [718, 542]]], peplum: [[[664, 556], [676, 550], [676, 566], [656, 572]], [[720, 548], [772, 548], [780, 566], [722, 562]]],
    kiltTop: [[[650, 590], [668, 588], [664, 640], [664, 690], [664, 740], [660, 780], [664, 806], [742, 806], [746, 760], [752, 700], [752, 600], [768, 580], [778, 620], [792, 740], [800, 850], [772, 850], [768, 826], [660, 830], [622, 840], [620, 780], [628, 680]]], kiltLow: [[[622, 846], [660, 838], [770, 836], [780, 880], [796, 890], [802, 990], [700, 1000], [606, 1000], [616, 900]]],
    bracers: [[[678, 562], [714, 558], [722, 590], [732, 630], [690, 634], [682, 600]]], legs: [[[658, 1006], [712, 1006], [710, 1022], [656, 1022]]], greaves: [[[652, 1028], [716, 1028], [712, 1060], [710, 1096], [660, 1096], [660, 1060]]], boots: [[[656, 1102], [712, 1102], [740, 1118], [790, 1138], [790, 1146], [648, 1146], [652, 1124]]], soles: [[[646, 1150], [794, 1150], [794, 1156], [646, 1156]]],
  },
  back: {
    plate: [[[1164, 394], [1232, 394], [1240, 440], [1250, 484], [1150, 484], [1158, 440]]], shirtBack: [[[1160, 366], [1190, 366], [1206, 366], [1236, 366], [1230, 382], [1166, 382]]], sleeves: rear([[1096, 396], [1112, 392], [1126, 420], [1124, 470], [1118, 486], [1092, 480], [1068, 464], [1080, 430]]), belt: [[[1138, 532], [1188, 532], [1188, 550], [1138, 550]], [[1210, 532], [1260, 532], [1260, 550], [1210, 550]]], peplum: [[[1142, 508], [1254, 508], [1254, 522], [1142, 522]], [[1132, 560], [1264, 560], [1272, 574], [1126, 574]]],
    kiltTop: [[[1130, 580], [1264, 580], [1290, 640], [1312, 740], [1324, 840], [1290, 864], [1200, 872], [1110, 864], [1076, 842], [1086, 740], [1106, 640]]], kiltLow: [[[1090, 874], [1140, 880], [1260, 880], [1308, 872], [1330, 990], [1200, 994], [1070, 992]]], bracers: rear([[1022, 564], [1058, 584], [1022, 640], [994, 634]]), legs: rear([[1122, 1006], [1176, 1006], [1176, 1020], [1122, 1020]]), greaves: rear([[1122, 1028], [1178, 1028], [1172, 1060], [1168, 1096], [1130, 1096], [1128, 1060]]), boots: rear([[1130, 1102], [1168, 1102], [1174, 1146], [1108, 1146], [1112, 1130]]), soles: rear([[1106, 1150], [1176, 1150], [1176, 1156], [1106, 1156]]),
  }
};
const key = (box, a, b, n, size, wide = 4) => ({ box, line: [a, b], size, key: n, wide }), vine = (box, line, size) => ({ box, line, size });
const VINES = [key('kiltTop', [0, 0.9], [1, 0.9], 40, 26), key('kiltLow', [0, 0.86], [1, 0.86], 44, 20), key('tab', [0.5, 0.02], [0.5, 0.97], 18, 34), key('sleeveL', [0, 0.78], [1, 0.78], 14, 20), key('sleeveR', [0, 0.78], [1, 0.78], 14, 20), ...[0.14, 0.32, 0.68, 0.86].map((u) => vine('kiltTop', [[u, 0.2], [u, 0.74]], 32)), vine('peplum', [[0.01, 0.8], [0.99, 0.8]], 26)];

// band and crest as the head sheet shows them from the side
const EDGE = (l) => l.map(([x, y, z]) => [HX(x), HY(y), HZ(z)]), MIDDLE = [0, HY(330), HZ(480)];
const BAND = { inner: EDGE([[0, 207, 566], [46, 213, 536], [76, 222, 503], [101, 238, 474], [119, 258, 450], [136, 288, 427], [145, 318, 412], [150, 350, 402], [150, 372, 397]]), outer: EDGE([[0, 147, 562], [44, 150, 525], [80, 165, 478], [108, 187, 440], [128, 214, 406], [146, 250, 375], [158, 290, 352], [163, 338, 338], [160, 370, 334]]), middle: MIDDLE };
const CREST = { base: hz([[538, 190], [512, 208], [480, 224], [440, 250], [405, 288], [375, 328], [350, 362], [338, 380]]), tip: hz([[588, 44], [540, 20], [480, 20], [410, 41], [340, 82], [285, 137], [245, 202], [215, 272], [207, 352], [235, 438]]), foot: 0.02, rows: 22, gap: 0.0125, thick: 0.0048, fan: [110, 80], bend: 0.05, wide: [[0, 0.1], [0.2, 0.104], [0.4, 0.096], [0.6, 0.08], [0.8, 0.052], [1, 0.02]] };

const BODY = {
  drawing: 'scripts/people/work/soldier-lindra-bow-body.png', k, front: M, side: S, rear: R, floor: FLOOR, tall: 1200, middle: 0.88, zoom: 2, ear: { y: HY(508), z: HZ(568) },
  views: [{ yaw: 0, c: M }, { yaw: -Math.PI / 2, c: S }, { yaw: Math.PI, c: R }].map((v) => ({ w: 680, k, x: v.c - 340, y: 20, ...v })),
  hands: [[412, 640], [428, 722]], bareArm: true, few: { stray: 1000, mane: 3500, hands: 1400, blouse: 1300, sleeves: 2000, boots: 1350, legs: 300, greaves: 1500, metal: 1450, leather: 1700, plate: 1650, kilt: 5180, pteruges: 540, honours: 700, shoulders: 1100, helmet: 1240, collarBand: 640, tress: 3500, strands: 900, drops: 1160, hearts: 560, crest: 700, crestLow: 400 },
  garments: {
    waist: 527, long: true,
    hull: { from: 532, to: 1000, half: [[532, 62], [560, 70], [600, 86], [700, 102], [800, 118], [900, 124], [1000, 136]], back: [[532, 660], [560, 642], [600, 634], [700, 622], [800, 614], [900, 609], [1000, 599]], front: [[532, 773], [560, 776], [600, 781], [700, 792], [800, 798], [900, 800], [1000, 805]] },
    bodice: { none: true, half: [[380, 60], [400, 60], [440, 60], [480, 58], [510, 57], [532, 60]], back: [[380, 664], [400, 662], [440, 664], [480, 671], [510, 670], [532, 664]], front: [[380, 766], [400, 780], [425, 787], [440, 786], [465, 776], [480, 772], [510, 770], [532, 772]], reach: 410, reachZ: 390, neckFront: 378, neckBack: 362, strap: [50, 50, 95], strapBack: 95, pit: 430, hem: 532, flank: 0.4, top: 345, map: [0.46, 0.52], slim: true },
    collar: { front: 368, back: 357, half: 43, shirt: true, plain: true, clear: 0.006 },
    arm: [[312, 385], [350, 515], [412, 640]], forearm: [[0, 22], [0.2, 21.5], [0.5, 19], [0.8, 15], [1, 13.5]],
    sleeve: { mid: 697, from: -0.16, to: 0.66, shape: [[-0.16, 12, 22, -3], [0, 23, 32, -2], [0.2, 28, 36, -1], [0.45, 32, 36, 0], [0.66, 35, 36, 0]], cuff: { at: 0.5, long: 0.03, thick: 0.001, r: 20, d: 21, off: 0, deep: -0.1 } },
    boot: { place: true, blunt: true, x: 55, heel: 646, ankle: 39, long: 149, sole: 13, step: 3, block: 44, curve: -9, low: 38, top: 66, wide: [[0, 13], [15, 20], [40, 23], [70, 26], [100, 31], [125, 33], [138, 30], [149, 24]], high: [[0, 38], [20, 56], [45, 60], [65, 56], [80, 46], [100, 35], [125, 27], [138, 22], [149, 14]], shaft: [[0, 36, 28, 22], [0.5, 38, 28, 21.5], [1, 39, 27, 21]] },
    wear: {
      /* slimmer where the skirt hides them: room for the step */ legs: { rows: [[930, 57, 19, 688, 23], [970, 56, 20.5, 687, 24.5], [998, 54.5, 25, 686, 29], [1025, 54, 26, 685, 29], [1060, 54, 21, 684, 27], [1085, 54, 19, 684, 25]] },
      greaves: { rows: [[1024, 54, 30, 685, 34], [1048, 54, 26.5, 684, 31], [1074, 54, 23, 684, 29], [1099, 54, 22.5, 684, 28.5]], straps: [[1031, 13], [1090, 13]], cross: [[1044, 1082]], studs: [[1031, 5]] },
      bracers: { from: 1.38, to: 1.95, r: [[1.38, 24], [1.65, 20.5], [1.95, 17]], thick: 2.4, bands: [[1.43, 0.07], [1.9, 0.07]], studs: [[1.43, 6], [1.9, 5]] },
      plate: { top: [[0, 402], [32, 392], [55, 408], [80, 428], [98, 428], [120, 408], [145, 390], [180, 388]], low: [[0, 490], [40, 490], [90, 486], [140, 490], [180, 494]], off: 0.007, thick: 0.005, roll: 0.0045, rows: [{ at: 0.1, count: 26, r: 0.0048 }], straps: [[48, 32, 1], [-48, 32, 1]] },
      neckband: { box: 'buttons', dye: 'buttons', inBox: 'buttons', inDye: 'buttons', share: 0.2, off: 0.005, cols: 24, inner: [[0, 736, 454], [60, 737, 463], [106, 740, 508], [119, 748, 560], [102, 770, 612], [60, 795, 642], [0, 812, 654]], outer: [[0, 796, 438], [74, 795, 448], [130, 788, 503], [142, 785, 566], [124, 806, 628], [76, 832, 658], [0, 850, 670]] },
      harness: [{ lines: [[[200, 384], [240, 414]], [[284, 384], [246, 414]], [[238, 428], [184, 470]], [[248, 428], [298, 470]]] }, { back: true, lines: [[[1150, 390], [1194, 430]], [[1246, 390], [1202, 430]], [[1192, 440], [1152, 480]], [[1204, 440], [1244, 480]]] }],
      belt: { y: 531, wide: 26, off: 0.011, thick: 0.005, studs: 22, buckle: [243, 40, 36] },
      peplum: { from: 503, to: 572, half: [[503, 60], [531, 63], [550, 68], [572, 78]], back: [[503, 668], [531, 659], [550, 650], [572, 639]], front: [[503, 773], [531, 775], [550, 779], [572, 785]], off: 0.003 },
      kilt: [{ from: 562, to: 850, half: [[562, 72], [600, 87], [700, 104], [800, 120], [850, 124]], back: [[562, 640], [600, 632], [700, 620], [800, 612], [850, 611]], front: [[562, 777], [600, 783], [700, 794], [800, 801], [850, 806]], pleats: 28, deep: 0.006, off: 0.002, dye: 'kiltTop', rows: 14 }, { from: 790, to: 998, half: [[790, 110], [850, 117], [900, 124], [998, 138]], back: [[790, 621], [850, 616], [900, 609], [998, 598]], front: [[790, 793], [850, 797], [900, 800], [998, 806]], pleats: 30, deep: 0.009, off: -0.002, dye: 'kiltLow', rows: 10 }],
      strip: [{ x: [[570, 239], [860, 239]], wide: [[570, 28], [860, 32]], from: 570, to: 856, off: 0.018, box: 'tab', dye: 'tab' }, { x: [[555, 188], [620, 170], [700, 157], [796, 148]], wide: [[555, 14], [796, 13]], from: 555, to: 796, off: 0.02, box: 'leather', dye: 'leather' }, { x: [[555, 298], [620, 316], [700, 329], [796, 338]], wide: [[555, 14], [796, 13]], from: 555, to: 796, off: 0.02, box: 'leather', dye: 'leather' }],
      lames: { part: 'pteruges', from: 552, to: 672, panels: 14, rows: 1, off: 0.022, gap: 0.45, thick: 0.0035, dye: 'leather', box: 'leather', studs: 2, skip: [[-20, 20]] },
      disc: [{ near: [196, 371], r: 16, off: 0.002, relief: 'flower' }, { near: [290, 371], r: 16, off: 0.002, relief: 'flower' }, { near: [243, 418], r: 11, off: 0.001, relief: 'flower' }, { near: [1146, 378], back: true, r: 12, off: 0.002, relief: 'boss' }, { near: [1250, 378], back: true, r: 12, off: 0.002, relief: 'boss' }, { near: [1198, 434], back: true, r: 11, off: 0.001, relief: 'flower' }, ...[[176, 640], [186, 612], [310, 640]].map(([x, y]) => ({ near: [x, y], r: 11, off: 0.002, relief: 'flower', bone: 'hips', part: 'honours', box: 'metal' }))],
      pauldron: { part: 'shoulders', lames: 3, from: -0.14, to: 0.3, round: 105, r: [27, 34], d: [36, 40], step: 0.005, studs: 0, box: 'plate', dye: 'plate' },
      bristles: [CREST, { ...CREST, long: 0.45, part: 'crestLow', tuftPart: 'crestLowTufts', farPart: 'crestLowFar', rows: 13, gap: 0.014, thick: 0.0042 }]
    }
  },
  far: { border: 120, collarBand: 90, face: 1040, mane: 700, stray: 0, hands: 500, lashes: 60, teeth: 0, maw: 0, metal: 330, leather: 330, helmet: 190, tress: 360, strands: 0, drops: 0, hearts: 0, crestTufts: 0, crestLowTufts: 0, crest: 0, crestLow: 0, crestFar: 370, crestLowFar: 370, blouse: 300, sleeves: 300, kilt: 740, greaves: 300, legs: 140, boots: 920, pteruges: 140, plate: 280, honours: 60, shoulders: 130 },
  boxes: {
    crestIn: [1548, 1150, 480, 150],
    kiltTop: [4, 4, 1400, 560], kiltLow: [4, 572, 1400, 400], plate: [4, 980, 900, 330], crest: [1412, 4, 632, 420], shirt: [912, 980, 360, 330], shirtBack: [1280, 980, 260, 330], sleeveL: [1412, 432, 380, 260], sleeveR: [1412, 700, 380, 260], cuffL: [1548, 980, 330, 40], cuffR: [1548, 1028, 330, 40], tab: [1800, 432, 110, 530],
    bracerL: [4, 1318, 400, 200], bracerR: [412, 1318, 400, 200], belt: [820, 1318, 1000, 110], peplum: [820, 1436, 1000, 150], greaveL: [4, 1526, 340, 300], greaveR: [352, 1526, 340, 300], legL: [700, 1594, 200, 230], legR: [908, 1594, 200, 230], bootL: [1116, 1594, 400, 260], bootR: [1524, 1594, 400, 260], shaftL: [4, 1834, 300, 100], shaftR: [312, 1834, 300, 100], soles: [620, 1834, 150, 40], metal: [1548, 1080, 60, 60], leather: [1616, 1080, 60, 60], buttons: [1684, 1080, 60, 60]
  },
  patch: { kiltTop: 0.7, kiltLow: 0.7, shirt: 0.4, shirtBack: 0.4, sleeves: 0.4, plate: 0.4, peplum: 0.4, belt: 0.4 }, rough: 0.5,
  cold: { crestIn: [.022, .030, .080], buttons: [.040, .050, .115], shirt: [.089, .103, .185], shirtBack: [.089, .103, .185], plate: [.030, .030, .038], sleeves: [.087, .102, .185], belt: [.034, .032, .038], leather: [.034, .032, .038], peplum: [.071, .086, .177], kiltTop: [.080, .097, .185], kiltLow: [.38, .375, .40], tab: [.071, .086, .177], bracers: [.032, .030, .036], greaves: [.032, .030, .036], boots: [.034, .031, .036], soles: [.05, .045, .05], metal: [.44, .45, .48], crest: [.030, .042, .110], legs: null },
  inset: { kiltTop: 1.5, kiltLow: 1 }, round: { kiltTop: 0, kiltLow: 0, peplum: 0, belt: 0 }, flatter: { crest: .3, kiltTop: .35, kiltLow: .35, plate: .2, greaves: .35, boots: .35, shirt: .4, legs: .6, bracers: .35, leather: .6 },
  twin: ['crest'], strands: { crest: [0, 110], crestIn: [0, 90] }, flat: { crestIn: [.11, .22, .40], crest: [.17, .32, .54], metal: [.66, .43, .17], leather: [.27, .165, .115], soles: [.25, .16, .12], buttons: [.23, .31, .43] }, drawn: ['soles'], vines: VINES, seen: SEEN,
  extra(g) {
    // border of keys on both sleeves; it moves with the cloth under it, a rolled cuff would go with the forearm and gape at the drawn bow
    const S = g.parts.sleeves, W = (p) => { let b = 0, d = 9; for (let i = 0; i < S.p.length; i++) { const e = Math.hypot(...S.p[i].map((v, c) => v - p[c])); if (e < d) { d = e; b = i; } } return S.w[b]; };
    for (const s of ['L', 'R']) border(g, (u, w) => { const a = u * 2 * Math.PI, r = w === 2 ? -0.004 : 0.003; return g.armAt(s, w === 0 ? 0.555 : w === 1 ? 0.668 : 0.658, a, 35.2 * g.k + r, 36.2 * g.k + r, 0); }, W, { reps: 6, cols: 4, turned: true });
    // jewels of the head: laurel band with medals, gold balls and clasps, straps, earrings
    const t = tailor(g), D = g.D, e = { box: D.boxes.metal, dye: 'metal' }, side = (z, y, off = 0.003) => { const p = t.hairAt([0, HY(y), HZ(z)], [1, 0, 0]); return p === null ? null : [p + off, HY(y), HZ(z)]; };
    headband(g, { ...BAND, leafPart: 'drops' }); medal(g, { c: [0, HF(176), HZ(570)], n: [0, 0.05, 1], r: [0.0102, 0.0102], part: 'helmet' });
    for (const s of [1, -1]) {
      medal(g, { c: [s * HX(163), HY(369), HZ(366)], n: [s, 0.05, -0.15], r: [0.0108, 0.0108], part: 'helmet' });
      const way = [[552, 222], [540, 250], [530, 285], [518, 322], [510, 342]].map((q) => side(...q)).filter(Boolean); if (way.length > 3) t.rope('leather', way.map(([x, y, z]) => [s * x, y, z]), 0.003, t.head, { box: D.boxes.leather, dye: 'leather', n: 8, sides: 5 });
      const [x, y, z] = t.lobe(s, [D.ear.y, D.ear.z]), x0 = x + s * 0.004, n = [s, 0, 0.8];
      t.rope('drops', [[x - s * 0.003, y + 0.005, z], [x0, y + 0.004, z + 0.004], [x0, y - 0.004, z + 0.004], [x0, y - 0.009, z + 0.001]], 0.0015, t.head, { ...e, n: 6, sides: 5 }); medal(g, { c: [x0, y - 0.0255, z], n, r: [0.0116, 0.0165], both: true, part: 'drops' });
      t.ball('drops', [x0, y - 0.0445, z], 0.0022, t.head, { ...e, cols: 6, rows: 4 }); t.ball('drops', [x0, y - 0.0535, z], 0.0052, t.head, { ...e, cols: 8, rows: 5 }); t.ball('drops', [x0, y - 0.0665, z], 0.0028, t.head, { ...e, cols: 6, rows: 4, tall: 2 });
    }
    blossoms(g, { beads: [...['left', 'right'].flatMap((s) => [[s, 357, 413, 17, 1], [s, 364, 500, 18, 1], [s, 417, 505, 14, 1], [s, 431, 531, 16, 1], [s, 508, 352, 10.6, 1], [s, 521, 345, 12, 1]]), ['back', 85, 450, 13, 1], ['back', -85, 450, 13, 1]] });
    // coils of the knot, loose strands and the plait, all in the picture of the hair
    coils(g, { cols: 12, rows: 4, list: [['back', 0, 524, 48, 40, 0.012], ['back', 34, 578, 38, 30, 0.010], ['back', 70, 518, 46, 70, 0.014], ['back', 133, 425, 46, 46, 0.012], ['back', 132, 512, 42, 50, 0.013], ['back', 100, 582, 50, 30, 0.009], ['back', 52, 440, 42, 48, 0.012], ['left', 413, 430, 27, 50, 0.011], ['left', 470, 505, 36, 58, 0.011]] });
    const kit = { ...g, D: { ...D, boxes: { ...D.boxes, strands: [2048 + 450, 1210, 90, 160] } } }, look = { part: 'tress', box: 'strands', dye: 'locksF' };
    locks(kit, { ...look, part: 'strands', slices: 2, rows: 16, list: [1, -1].flatMap((s) => [
      { way: [[138, 385, 636], [146, 420, 642], [144, 452, 632], [140, 475, 621], [146, 500, 627], [150, 526, 617], [146, 555, 623], [138, 585, 614], [133, 612, 620], [133, 636, 611], [140, 660, 616], [134, 682, 612], [127, 700, 611], [121, 718, 610]], wide: 5 },
      { way: [[128, 400, 592], [143, 438, 594], [151, 465, 604], [149, 490, 612], [140, 514, 610], [143, 540, 606]], wide: 4 },
      { way: [[162, 478, 520], [182, 505, 520], [178, 530, 512], [168, 548, 508], [176, 570, 512], [160, 596, 508]], wide: 3.2 }
    ].map((l) => ({ thick: 0.0016, tips: 0.3, ...l, way: l.way.map(([x, y, z]) => place(524 + s * x, y, z, BODY)), slice: s > 0 ? 0 : 1 }))) });
    // the rolled edge of the knot closes the nape
    locks(kit, { ...look, slices: 2, rows: 14, list: [1, -1].map((s) => ({ way: [[-6, 610, 358], [20, 611, 362], [54, 609, 384], [79, 606, 420], [84, 601, 466], [72, 594, 512]].map(([x, y, z]) => place(524 + s * x, y, z, BODY)), wide: 11, tips: 0.6, thick: 0.009, slice: s > 0 ? 0 : 1 })) });
    plait(kit, { ...look, way: [[0, 556, 322], [0, 585, 340], [0, 615, 372], [0, 650, 400], [0, 690, 408], [0, 740, 408], [0, 790, 408], [0, 840, 408], [0, 885, 408], [0, 925, 408]].map(([x, y, z]) => place(524 + x, y, z, BODY)), wide: [7.6, 6], tie: 0.86, turns: 3, hang: [(1160 - HF(640) / k), (1160 - HF(760) / k)], tieBox: 'metal', tieDye: 'metal', tiePart: 'metal', rows: 22 });
    return {};
  }
};

export const SHEET = head(BODY);
BODY.head = { Y: HY, Z: HZ }; BODY.hair = SHEET.hair;
