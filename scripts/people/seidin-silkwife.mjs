// A woman of Seidin of 40 years: head of her own (women-heads.mjs), low bun with a clip, a silver streak from the forehead. The robe of the calligrapher in plum with golden waves, a wound wrap around the neck held by a round clasp.
import { tailor } from './parts-dress.mjs';
import { refit, underCollar } from './refit.mjs';
import { SHEET as CALLIGRAPHER } from './seidin-calligrapher.mjs';
import { onHead, womanHead } from './women-heads.mjs';

const NAME = 'seidin-silkwife', SIZE = 0.93, EYE = 1.544, MID = 0.020, { cos, PI, sin } = Math;
const BODY = refit(CALLIGRAPHER.body, { size: SIZE, without: ['band', 'sticks', 'drops', 'pouch'], change: (b) => {
  underCollar(b, { open: 20, yoke: 0.026, wide: [0.050, 0.058, 0.078, 0.100], back: [-0.032, -0.038, -0.045, -0.052], front: [0.074, 0.086, 0.107, 0.125] });
  const w = b.garments.wear, h = onHead(b, EYE, MID, NAME), n = (v) => v * h.k; w.scarf = { rolls: [{ half: n(262), y: [h.y(822), h.y(752), h.y(722)], z: [h.z(822), h.z(372)], thick: n(37), high: n(50), lean: 0.006 }, { half: n(200), y: [h.y(772), h.y(712), h.y(692)], z: [h.z(772), h.z(420)], thick: n(33), high: n(46), turn: 2, lean: -0.004 }, { half: n(134), y: [h.y(732), h.y(686), h.y(672)], z: [h.z(724), h.z(470)], thick: n(23), high: n(38), turn: 1 }] };
  b.boxes.scarf = [1352, 1160, 690, 300]; b.boxes.sleeveL = [908, 1160, 200, 180]; b.boxes.sleeveR = [908, 1032, 200, 124]; b.boxes.gold = [720, 1180, 80, 120]; b.boxes.disc = [808, 1180, 90, 120]; delete b.boxes.pouch; delete b.boxes.wood; delete b.boxes.ink;
  b.flat = { ...b.flat, collarBand: [.20, .085, .115], sleeves: [.30, .15, .18], shirtBack: [.20, .085, .115], gold: [.52, .39, .21], disc: [.52, .39, .21] }; b.cold = { ...b.cold, scarf: [.115, .13, .235], gold: [.46, .345, .19], disc: [.62, .64, .7], collarBand: [.085, .09, .14] };
  b.round = { ...b.round, scarf: 0.02 }; b.flatter = { ...b.flatter, scarf: 0.12 }; b.few = { ...b.few, scarf: 3000, sash: 2900, bell: 5300, jewels: 2200 };
  b.near = { scarf: { front: [[[238, 795], [283, 733], [303, 683], [345, 673], [400, 703], [460, 743], [498, 788], [515, 728], [517, 671], [543, 678], [573, 733], [618, 795]]], side: [[[404, 795], [423, 763], [453, 738], [468, 693], [500, 675], [600, 693], [668, 731], [728, 795]]], three: [[[196, 795], [204, 753], [243, 703], [262, 678], [300, 681], [420, 733], [468, 783], [480, 708], [500, 714], [530, 795]]], back: [[[178, 795], [215, 772], [310, 750], [345, 724], [365, 714], [535, 712], [580, 724], [612, 753], [722, 795]]] } };
  // plain wool of the same drawing where no view sees the scarf; cold: the dark robe, silver in its borders
  const sheet = 'scripts/drawings/menschen/set-women-heads.webp'; b.cloth = { ...b.cloth, scarf: { sheet, from: [1985, 470, 55, 24], size: 2.2, match: 0, sees: [.4, .7] } }; b.coldFrom = { ...b.coldFrom, scarf: { sheet, from: [1978, 2330, 76, 48], size: 2.2, gain: 1.3 } };
  for (const q of ['skirt', 'bell']) { delete b.duo[q]; b.cold[q] = [.115, .11, .185]; b.plain = { ...b.plain, [q]: 1.06 }; } for (const q of ['bodice', 'bodiceBack', 'stole']) b.duo[q] = [[.21, .29], [.09, .095, .15], [.54, .525, .55]]; b.cold.shirt = b.cold.shirtBack = [.06, .062, .10]; b.vines = [{ box: 'skirt', line: [[0, .88], [1, .88]], size: 62 }, ...[.80, .965].map((v) => ({ box: 'skirt', line: [[0, v], [1, v]], size: 5, plain: true })), ...['sleeveL', 'sleeveR'].map((box) => ({ box, line: [[0, .84], [1, .84]], size: 30 }))];
  b.silver = { ...b.silver, scarf: [.15, .27] };
  const plum = [.215, .115, .145], gold = [.42, .29, .17]; b.dresses = { 'seidin-silkwife-plum': { skirt: [.36, .245, .265], bell: [.31, .195, .22], sleeves: [.31, .195, .22], shirt: [.42, .29, .28], bodice: plum, bodiceBack: plum, stole: plum, sash: gold, band: plum, knot: gold } };
  b.extra = (kit) => { const t = tailor(kit), S = kit.spec.sheet, look = (q) => ({ box: b.boxes[q], dye: q, kind: 'leather' }), gold_ = look('gold'), chest = () => ({ chest: 0.9, neck: 0.1 });
    // long leaves in her ears
    for (const s of [1, -1]) { const [x, , l] = t.lobe(s, [S.F(502), S.Z(590)]), c = [x + s * 0.004, S.F(580), l + 0.002]; t.rope('jewels', [[x, S.F(500), l + 0.003], [c[0], S.F(524), l + 0.003], [c[0], S.F(546), c[2]]], 0.0012, t.head, { ...gold_, n: 5, sides: 5 }); t.lathe('jewels', c, [[0.0195, 0.0006], [0.012, 0.0058], [0.004, 0.0098], [-0.003, 0.0102], [-0.011, 0.0066], [-0.0205, 0.0006]], t.head, { ...gold_, cols: 10, flat: 0.3, turnY: s * 0.55 }); t.rope('jewels', [[c[0], c[1] + 0.017, c[2]], [c[0], c[1], c[2]], [c[0], c[1] - 0.018, c[2]]].map(([a, y, z]) => [a + s * Math.sin(0.55) * 0.0032, y, z + Math.cos(0.55) * 0.0032]), 0.0008, t.head, { ...gold_, n: 4, sides: 5 }); }
    // clasp on the wrap
    { const [x, y, z] = h.m([36, 842, 866]); t.ball('jewels', [x, y, z], 0.021, chest, { ...gold_, dye: 'disc', box: b.boxes.disc, flat: 0.32, turnY: 0.15, cols: 20, rows: 10 }); t.rope('jewels', Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 2 * PI; return [x + 0.021 * sin(a), y + 0.021 * cos(a), z - 0.003 * sin(a) + 0.002]; }), 0.0028, chest, { ...gold_, dye: 'disc', box: b.boxes.disc, closed: true, n: 32, sides: 6 }); }
    return {}; };
} });
export const SHEET = womanHead(NAME, { body: BODY, eye: EYE, mid: MID, smile: 0.5 });
