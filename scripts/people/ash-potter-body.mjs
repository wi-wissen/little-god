// Clothes of the ash potter in points of her body sheet: wrapped woven dress, rolled sash, wooden necklace, disc earrings, feathers, sandals.
import { add, sub, unit } from './mesh.mjs';
import { tailor } from './parts-dress.mjs';
import { feather } from './parts-flowers.mjs';
import { along, curve } from './sculpt.mjs';

const { abs, cos, max, PI, round, sin } = Math, k = 0.0035, C = 343, S = 741, R = 1135;
const SEEN = {
  front: {
    skirt: [[[300, 228], [340, 229], [386, 224], [395, 240], [405, 270], [409, 330], [409, 390], [407, 434], [386, 444], [330, 446], [270, 442], [265, 420], [264, 380], [268, 346], [286, 346], [300, 336]]], bodice: [[[306, 126], [334, 153], [366, 153], [386, 126], [391, 150], [384, 187], [305, 187], [303, 165], [302, 140]]],
    sleeves: [[[303, 126], [285, 133], [268, 150], [250, 175], [237, 190], [264, 212], [282, 200], [297, 185], [300, 160], [308, 140]], [[384, 126], [378, 138], [391, 150], [388, 124], [402, 133], [420, 152], [436, 188], [410, 212], [396, 200], [390, 185], [391, 150]]],
    band: [[[306, 191], [350, 195], [385, 208], [391, 216], [387, 222], [340, 222], [320, 214], [306, 205]]], boots: [[[302, 466], [326, 466], [327, 506], [291, 506], [293, 495], [302, 480]], [[354, 466], [378, 466], [380, 480], [399, 498], [399, 506], [352, 506]]]
  },
  side: {
    skirt: [[[716, 215], [720, 245], [724, 296], [745, 301], [762, 286], [758, 256], [768, 252], [762, 336], [785, 336], [795, 300], [802, 300], [803, 385], [791, 440], [691, 445], [682, 400], [688, 330], [698, 252], [705, 226]]], bodice: [[[762, 136], [780, 143], [793, 155], [791, 185], [759, 185], [760, 150]]],
    sleeves: [[[716, 126], [735, 121], [751, 129], [757, 150], [755, 185], [750, 198], [735, 190], [720, 198], [713, 185], [713, 145]]], band: [[[758, 191], [790, 191], [795, 214], [770, 219], [753, 210]]], boots: [[[718, 466], [747, 466], [752, 478], [780, 492], [789, 500], [789, 506], [713, 506], [714, 490]]]
  },
  back: {
    skirt: [[[1080, 236], [1100, 217], [1160, 224], [1190, 240], [1198, 300], [1205, 400], [1202, 442], [1140, 448], [1072, 438], [1068, 385], [1071, 290], [1076, 250]]], bodiceBack: [[[1163, 184], [1172, 184], [1172, 200], [1161, 200]]], band: [[[1096, 211], [1172, 206], [1184, 215], [1160, 221], [1110, 219]]],
    sleeves: [[[1087, 131], [1078, 136], [1060, 158], [1039, 190], [1066, 213], [1081, 198], [1088, 165]], [[1187, 131], [1198, 140], [1215, 165], [1231, 190], [1203, 213], [1189, 195], [1182, 165]]], boots: [[[1096, 466], [1119, 466], [1119, 506], [1084, 506], [1086, 494], [1096, 480]], [[1148, 466], [1171, 466], [1172, 480], [1181, 495], [1180, 506], [1147, 506]]]
  }
};
const dot = (i, j = 0) => [1548 + i * 62, 1500 + j * 62, 54, 54];

export const BODY = {
  drawing: 'scripts/drawings/menschen/ash-potter-body.webp', k, front: C, side: S, rear: R, floor: 506, middle: 0.86,
  views: [{ yaw: 0, c: C }, { yaw: -PI / 2, c: S }, { yaw: PI, c: R }].map((v) => ({ w: 330, k, x: v.c - 165, y: 0, ...v })),
  hands: [[463, 252], [485, 292]], feet: [0.06, 0.02],
  garments: {
    waist: 205,
    skirt: { from: 205, to: 448, half: [[205, 41], [215, 50], [230, 59], [250, 64], [300, 70], [350, 72], [390, 73.5], [420, 72.5], [448, 70]], back: [[205, 712], [215, 709], [230, 702], [250, 696], [300, 688], [350, 683], [390, 680], [420, 683], [448, 685]], front: [[205, 793], [215, 796], [230, 799], [250, 801], [300, 803], [350, 804], [390, 804], [420, 799], [448, 792]] },
    bodice: { half: [[130, 46], [145, 45], [155, 44], [165, 42], [180, 39.5], [190, 39.5], [205, 40]], back: [[130, 713], [145, 713], [165, 714], [185, 715], [205, 712]], front: [[130, 778], [145, 791], [155, 795], [165, 796], [180, 793], [190, 791], [205, 793]], reach: 142, neckFront: 146, neckBack: 134, strap: [30, 34, 48], strapBack: 42, pit: 165, flank: 0.17, slim: true },
    collar: { front: 130, back: 116, half: 28, high: 3 },
    arm: [[383, 140], [428, 206], [463, 252]], forearm: [[0, 15], [0.2, 15], [0.5, 12.5], [0.8, 9], [1, 7.5]],
    sleeve: { mid: 735, from: -0.2, to: 1.0, shape: [[-0.2, 10, 13, 1], [-0.08, 15, 19, 0], [0.1, 17, 22, 0], [0.4, 18, 23, 0], [0.7, 18.5, 22, 0], [1.0, 18.5, 21, 0]], cuff: { at: 0.98, long: 0.06, thick: 0.003, r: 18.8, d: 21.2, off: 0 } },
    boot: { place: true, x: 33.5, heel: 713, ankle: 18, long: 78, sole: 8, step: 2, block: 24, curve: -6, low: 14, top: 43, wide: [[0, 11], [15, 13], [35, 14], [55, 19], [68, 18], [78, 12]], high: [[0, 17], [12, 20], [24, 22], [34, 20], [44, 17], [56, 13], [68, 10], [78, 7]], shaft: [[0, 20, 18, 12], [0.4, 17, 15, 12], [0.8, 16, 15, 12.5], [1, 16, 15.5, 13]], lace: [20, 30] },
    stocking: [[420, 33, 15, 729, 16], [440, 33, 13.5, 730, 15], [458, 33, 11.5, 731, 14], [475, 33, 10.5, 731, 13]]
  },
  boxes: { skirt: [4, 4, 2040, 800], bodice: [492, 812, 520, 540], bodiceBack: [1020, 812, 520, 540], sleeveL: [1548, 812, 490, 300], sleeveR: [1548, 1120, 490, 300], cuffL: [1548, 1428, 200, 60], cuffR: [1756, 1428, 200, 60], band: [4, 1774, 1500, 100], bootL: [990, 1360, 260, 180], bootR: [1258, 1360, 260, 180], shaftL: [492, 1580, 250, 150], shaftR: [750, 1580, 250, 150], soles: [1008, 1580, 240, 40], lace: [1256, 1580, 60, 40], blouse: [4, 812, 200, 100], ruffle: [212, 812, 200, 50], stockingL: [492, 1360, 236, 200], stockingR: [736, 1360, 236, 200], knot: [4, 920, 240, 120], bead: [4, 1050, 240, 120], straw: [4, 1180, 240, 240], plumeR: [4, 1440, 150, 320], plumeO: [164, 1440, 150, 320], plumeT: [324, 1440, 150, 320], cord: dot(0), teal: dot(1), red: dot(2), wood: dot(3), gold: dot(4), orange: dot(5), quill: dot(6) },
  cream: { band: [.27, .40] },
  strands: { plumeR: [30, 7], plumeO: [30, 7], plumeT: [30, 7] },
  flat: { plumeR: [0.72, 0.27, 0.17], plumeO: [0.76, 0.36, 0.16], plumeT: [0.17, 0.43, 0.46], cord: [0.40, 0.27, 0.16], knot: [0.60, 0.25, 0.13], bead: [0.17, 0.10, 0.08], straw: [0.80, 0.60, 0.36], teal: [0.20, 0.42, 0.45], red: [0.66, 0.27, 0.19], orange: [0.70, 0.36, 0.17], wood: [0.66, 0.47, 0.28], gold: [0.62, 0.42, 0.16], quill: [0.42, 0.24, 0.12], stockings: [0.68, 0.39, 0.24], lace: [0.30, 0.18, 0.12] },
  cold: { plumeR: [.045, .055, .12], plumeO: [.12, .13, .20], plumeT: [.44, .45, .51], skirt: [.040, .055, .135], bodice: [.040, .055, .135], bodiceBack: [.040, .055, .135], sleeves: [.040, .055, .135], band: [.10, .11, .17], knot: [.10, .11, .17], bead: [.30, .31, .38], straw: [.50, .51, .58], teal: [.28, .30, .38], red: [.045, .055, .12], orange: [.12, .13, .20], wood: [.55, .56, .62], gold: [.66, .68, .74], quill: [.40, .41, .47], boots: [.22, .18, .19], stockings: [.52, .40, .36], soles: [.08, .07, .08], cord: [.4, .4, .44], lace: [.3, .29, .32] },
  // clean places of the same cloth for what no view shows well (good), and the cloth of the cold figure on the same sheet (evil)
  cloth: { skirt: { from: [1105, 232, 70, 45], match: 0, sees: [.3, .55], rows: [0, 290] } },
  coldFrom: { ...Object.fromEntries(['skirt', 'sleeves', 'bodice', 'bodiceBack'].map((c) => [c, { from: [1385, 695, 50, 45], even: 10 }])) },
  pale: { skirt: [1.2, 1.6], sleeves: [.95, 1.35], bodice: [1.15, 1.6] },
  ear: { y: 1.509, z: 0.003 },
  few: { apron: 9000, sleeves: 5200 },
  even: 0.12, inset: { skirt: 1.6, sleeves: 1.3, bodice: 1, band: 1 },
  seen: SEEN,
  extra(g) {
    const t = tailor(g), { X, Y, ring, put, sheet, hung, D } = g, B = D.boxes, { F, Z: HZ, X: PX } = D.head, HX = (x) => PX(x - 557), look = (n) => ({ box: B[n], dye: n, ...(/bead|wood|gold/.test(n) ? { kind: 'leather' } : {}) });
    t.drop('blouse'); t.drop('bodice'); t.drop('boots', 'lace');
    const neck = t.gown({ front: [[116, 27], [124, 26.5], [131, 23], [137, 16], [141, 7], [143.5, 0]], back: [[112, 25], [119, 19], [125, 10], [128, 0]], low: 212 });
    // sash in soft rolls around the waist, a knot at her right hip, two strings with beads and feathers
    const hips = (p) => { const u = max(0, Math.min(1, (p[1] - g.waist + 0.05) / 0.12)); return { spine: 0.7, hips: 0.3 * (1 - u), chest: 0.3 * u }; };
    put('apron', sheet(72, 22, (u, v) => { const a = u * 2 * PI + PI, y = Y(189 + 34 * v) - 0.012 * sin(a + 0.4) * v, p = ring(a, Math.min(y, Y(205)), 0), roll = 0.010 + 0.006 * abs(sin(v * PI * 4 + 0.4 * sin(a * 2))) ** 0.7; return [p[0] + sin(a) * roll, y, p[2] + cos(a) * roll]; }, hips, { turn: 0.003, ends: [1, 1, 0, 0] }), { box: B.band, dye: 'band', kind: 'wool' });
    const spot = (x, y, off) => { const h = g.half(Y(y)), s = max(-0.98, X(x) / h), a = Math.asin(s); return ring(a, Y(y), off); }, c = spot(303, 214, 0.022);
    t.ball('apron', c, 0.030, hung, { ...look('knot'), kind: 'wool', tall: 0.8, cols: 12, rows: 7 });
    for (const [x0, ys, tip] of [[285, [246, 259, 270, 281], 292], [296, [245, 254, 264, 274], 283]]) { const at = (y) => spot(x0 - (y - 240) * 0.12, y, 0.016); t.rope('apron', [c, ...ys.map(at), at(tip)], 0.0022, hung, { ...look('cord'), n: 14, sides: 5, loose: () => 0.4 }); ys.forEach((y, i) => t.ball('apron', at(y), [0.007, 0.0145, 0.006, 0.0125][i], () => hung(at(y)), { ...look('wood'), rows: 5, cols: 8, loose: () => 0.4 })); const p = at(tip), n = unit([p[0], 0, p[2] * 0.6]); feather(g, { at: p, d: [-0.12, -1, -0.05], n, long: 0.155, wide: 0.019, bone: () => hung(p), look: { ...look('plumeT'), loose: () => 0.5 } }); }
    // necklace of big wooden beads that touch each other
    { const r = 0.0182, line = curve([...t.necklace(137, 101, 1.25, r * 0.95, 28, g.shell)], 4), closed = [...line, line[0]]; let L = 0; for (let i = 1; i < closed.length; i++) L += Math.hypot(...sub(closed[i], closed[i - 1])); const n = round(L / (2 * r)); for (let i = 0; i < n; i++) { const p = along(closed, (i + 0.5) / n), z = p[2] - g.zNeck; if (z < -0.05) continue; t.ball('apron', p, r * (z > 0 ? 1 : 0.88), () => t.neckBone(p), { ...look('bead'), rows: 7, cols: 10 }); } }
    // feathers and beads in the hair, measured in front and side view
    const mid = [0, F(270), HZ(460)], onHair = (p, off) => { const d = unit(p.map((x, i) => x - mid[i])), h = t.hairAt(mid, d); return add(mid, d, max(h ?? 0, 0) + off); };
    if (t.hairAt(mid, [-1, 0, 0])) {
      const root = onHair([HX(410), F(190), HZ(437)], 0.004);
      for (const [x, y, z, name, w] of [[288, 30, 280, 'plumeR', 0.030], [219, 203, 224, 'plumeO', 0.026], [252, 345, 273, 'plumeT', 0.028]]) { const tip = [HX(x), F(y), HZ(z)], d = tip.map((q, i) => q - root[i]), long = Math.hypot(...d), n = [-0.62, 0.05, 0.78]; feather(g, { at: root, d, n, long, wide: w * 0.86, bone: t.head, look: look(name) }); t.rope('apron', [0, 0.3, 0.6, 0.94].map((v) => add(add(root, d, v), n, 0.0022 + long * 0.1 * v * v)), (v) => 0.0021 * (1 - 0.7 * v), t.head, { ...look('quill'), n: 12, sides: 5 }); }
      t.ball('apron', add(root, [-0.6, 0, 0.6], 0.007), 0.0145, t.head, { ...look('wood'), rows: 6, cols: 10 });
      const kinds = ['red', 'wood', 'teal', 'red', 'wood', 'teal', 'teal', 'wood', 'red', 'wood'], arc = curve([[425, 176, 448], [452, 150, 468], [480, 132, 485], [512, 120, 500], [545, 122, 515], [578, 132, 524]].map(([x, y, z]) => onHair([HX(x), F(y), HZ(z)], 0.005)), 5);
      kinds.forEach((n, i) => t.ball('apron', along(arc, i / 9), 0.0085 + 0.002 * (i % 3 === 1), t.head, { ...look(n), rows: 5, cols: 8 }));
      ['teal', 'wood', 'teal', 'teal', 'teal', 'red', 'wood', 'teal'].forEach((n, i) => t.ball('apron', onHair([(3.5 - i) * 0.0118 * 1.45, F(201 + 9 * (1 - ((i - 3.5) / 3.5) ** 2)), -0.16], 0.004), 0.0108, t.head, { ...look(n), rows: 5, cols: 8 }));
    }
    // earrings: golden ring and a disc of one long roll of straw
    for (const s of [1, -1]) { const [x, y, z] = t.lobe(s, [D.ear.y, D.ear.z]), x0 = x + s * 0.005, m = [x0 + s * 0.002, y - 0.046, z + 0.002], w = s * 0.62, e = [cos(w), 0, -sin(w)], n = [sin(w), 0, cos(w)]; t.rope('apron', Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * PI; return [x0 + s * 0.002 * cos(a), y - 0.007 + 0.011 * cos(a), z + 0.010 * sin(a)]; }), 0.0017, t.head, { ...look('gold'), closed: true, n: 16, sides: 5 }); t.ball('apron', m, 0.0235, t.head, { ...look('straw'), kind: 'leather', tall: 1.14, flat: 0.10, turnY: w, cols: 20, rows: 10 }); t.rope('apron', Array.from({ length: 97 }, (_, i) => { const a = i / 24 * 2 * PI, r = 0.0045 + 0.0178 * i / 96; return add(add(add(m, e, r * sin(a)), [0, 1, 0], r * 1.14 * cos(a)), n, 0.0026 * Math.sqrt(1 - (r / 0.0245) ** 2) + 0.0002); }), 0.0021, t.head, { ...look('straw'), n: 96, sides: 5 }); }
    return { neck, shoulders: 0 };
  }
};
