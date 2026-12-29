// A woman of the Ash of 26 years: head of her own (women-heads.mjs), many thin braids tied high with a teal band and a feather, hanging down her back. The wrapped dress of the potter in dark red, closed up to a wound collar with steps.
import { BODY as POTTER } from './ash-potter-body.mjs';
import { add, unit } from './mesh.mjs';
import { tailor } from './parts-dress.mjs';
import { feather } from './parts-flowers.mjs';
import { refit } from './refit.mjs';
import { onHead, womanHead } from './women-heads.mjs';

const NAME = 'ash-braider', SIZE = 0.985, EYE = 1.548, MID = 0.012, { abs, cos, max, PI, sin } = Math;
const { extra: _, head: __, ...PLAIN } = POTTER;
const BODY = refit(PLAIN, { size: SIZE, change: (b) => {
  const g = b.garments, h = onHead(b, EYE, MID, NAME), n = (v) => v * h.k, slim = (l, q) => l.map(([y, v]) => [y, v * q]); g.skirt.half = slim(g.skirt.half, 0.93); g.bodice.half = slim(g.bodice.half, 0.94);
  g.wear = {
    scarf: { rolls: [{ half: n(212), y: [h.y(822), h.y(772), h.y(738)], z: [h.z(796), h.z(425)], thick: n(30), high: n(44), lean: 0.004 }, { half: n(166), y: [h.y(778), h.y(728), h.y(700)], z: [h.z(752), h.z(450)], thick: n(27), high: n(42), turn: 2, lean: -0.004 }, { half: n(118), y: [h.y(738), h.y(692), h.y(674)], z: [h.z(712), h.z(476)], thick: n(21), high: n(36), turn: 1 }] },
    curtain: { half: h.half([[440, 160], [500, 163], [600, 165], [700, 166], [800, 164], [1000, 150]]), back: h.deep([[440, 330], [500, 312], [600, 298], [700, 286], [800, 278], [1000, 272]]), round: h.half([[440, 110], [520, 165], [600, 190], [700, 195], [1000, 180]]), reach: [[440, 80], [520, 94], [600, 98], [700, 88], [1000, 74]].map(([y, a]) => [h.y(y), a]), from: h.y(430), to: [[0, h.y(935)], [0.6, h.y(925)], [1, h.y(860)]], hang: [h.y(650), h.y(820)], locks: 19, deep: 0.008, waves: 0.4 } };
  b.boxes = { ...b.boxes, skirt: [4, 4, 1500, 800], locksF: [1512, 4, 532, 800], scarf: [492, 1740, 1046, 300], band: [4, 1770, 480, 100] };
  b.near = { scarf: { front: [[[300, 657], [340, 654], [378, 674], [440, 722], [495, 790], [530, 704], [530, 657], [598, 665], [616, 692], [620, 732], [682, 795], [215, 795], [242, 762], [292, 702]]], side: [[[482, 795], [492, 682], [540, 667], [600, 677], [680, 707], [718, 742], [766, 795]]], three: [[[222, 795], [252, 702], [272, 677], [345, 672], [430, 712], [490, 747], [496, 687], [538, 697], [573, 752], [586, 795]]] },
    locksF: { back: [[[300, 320], [590, 320], [602, 480], [598, 690], [584, 795], [286, 795], [284, 480]]], side: [[[345, 420], [480, 330], [495, 420], [505, 560], [490, 660], [478, 795], [300, 795], [312, 520]]] } };
  b.flat = { ...b.flat, gold: [.52, .39, .21], plumeO: [.64, .49, .38], plumeR: [.40, .31, .27], quill: [.80, .70, .58], knot: [.27, .11, .08], bead: [.18, .055, .045], stockings: [.52, .29, .18] };
  b.cold = { ...b.cold, scarf: [.055, .065, .15], locksF: [.17, .125, .11], gold: [.46, .345, .19], plumeO: [.42, .43, .5], plumeR: [.05, .06, .12] };
  b.round = { ...b.round, scarf: 0.015 }; b.flatter = { ...b.flatter, scarf: 0.12 }; b.few = { ...b.few, scarf: 3400, locks: 2400, jewels: 5200 };
  b.strands = { ...b.strands, plumeO: [16, 4] }; b.fringe = { ...b.fringe, locksF: [.10, 21] }; b.ends = ['locksF'];
  b.cream = { ...b.cream, scarf: [.34, .50], band: [.9, 1] }; b.coldFrom = { ...b.coldFrom, scarf: b.coldFrom.skirt }; for (const c in b.coldFrom) b.coldFrom[c] = { ...b.coldFrom[c], gain: 0.72 };
  // the step pattern of the collar as a border on the skirt: ochre yarn, silver on the cold side
  b.vines = [{ box: 'skirt', line: [[0, .90], [1, .90]], key: 26, size: 34, wide: 6 }]; b.stitch = { skirt: [.62, .40, .17] };
  const red = [.27, .11, .085]; b.dresses = { 'ash-braider-red': { skirt: [.32, .145, .11], bodice: red, bodiceBack: red, sleeves: [.30, .12, .09], band: [.13, .18, .17] } };
  b.extra = (kit) => {
    const t = tailor(kit), { X, Y, ring, put, sheet, hung } = kit, B = b.boxes, S = kit.spec.sheet, look = (q) => ({ box: B[q], dye: q }), leather = (q) => ({ ...look(q), kind: 'leather' }); t.drop('blouse'); t.drop('bodice'); t.drop('boots', 'lace');
    const neck = t.gown({ front: [[101, 17], [109, 13], [116, 8], [122, 0]], back: [[103, 15], [108, 9], [112, 0]], low: 212 });
    // sash in soft rolls, its knot at her right hip with two hanging ends
    const hips = (p) => { const u = max(0, Math.min(1, (p[1] - kit.waist + 0.05) / 0.12)); return { spine: 0.7, hips: 0.3 * (1 - u), chest: 0.3 * u }; };
    put('apron', sheet(72, 22, (u, v) => { const a = u * 2 * PI + PI, y = Y(189 + 34 * v) - 0.012 * sin(a + 0.4) * v, p = ring(a, Math.min(y, Y(205)), 0), roll = 0.010 + 0.006 * abs(sin(v * PI * 4 + 0.4 * sin(a * 2))) ** 0.7; return [p[0] + sin(a) * roll, y, p[2] + cos(a) * roll]; }, hips, { turn: 0.003, ends: [1, 1, 0, 0] }), { box: B.band, dye: 'band', kind: 'wool' });
    const spot = (x, y, off) => { const r = kit.half(Y(y)), s = max(-0.98, X(x) / r); return ring(Math.asin(s), Y(y), off); }, c = spot(306, 214, 0.022); t.ball('apron', c, 0.026, hung, { ...look('knot'), kind: 'wool', tall: 0.8, cols: 12, rows: 7 });
    for (const [x0, y1] of [[298, 292], [308, 272]]) t.rope('apron', [c, spot(x0, 236, 0.020), spot(x0 - 3, (236 + y1) / 2, 0.016), spot(x0 - 5, y1, 0.016)], (v) => 0.007 + 0.009 * v, hung, { ...look('knot'), kind: 'wool', n: 12, sides: 7, loose: () => 0.4 });
    // feather in the band, which is painted with the hair
    const mid = h.m([0, 330, 560]), onHair = (p, off) => { const d = unit(p.map((x, i) => x - mid[i])), r = t.hairAt(mid, d); return add(mid, d, max(r ?? 0, 0) + off); };
    if (t.hairAt(mid, [-1, 0, 0])) {
      const root = onHair(h.m([-112, 122, 465]), 0.012), tip = h.m([-292, 305, 330]), d = tip.map((v, i) => v - root[i]), long = Math.hypot(...d), face = unit([-0.7, 0.35, 0.62]);
      feather(kit, { at: root, d, n: face, long, wide: 0.024, bone: t.head, look: { ...look('plumeO') }, part: 'jewels', bend: 0.06 }); t.rope('jewels', [0, 0.3, 0.6, 0.94].map((v) => add(add(root, d, v), face, 0.0016 + long * 0.06 * v * v)), (v) => 0.0017 * (1 - 0.7 * v), t.head, { ...leather('quill'), n: 10, sides: 5 }); for (const [a, r] of [[0, 0.0062], [0.05, 0.005]]) t.ball('jewels', add(root, d, a), r, t.head, { ...leather('gold'), rows: 5, cols: 8 });
    }
    // oval earrings with a rim
    for (const s of [1, -1]) { const [x, , l] = t.lobe(s, [S.F(488), S.Z(590)]), m = [x + s * 0.003, S.F(566), l + 0.002], w = s * 0.6, e = [cos(w), 0, -sin(w)], out = [sin(w), 0, cos(w)]; t.rope('jewels', [[x, S.F(486), l + 0.003], [x + s * 0.002, S.F(512), l + 0.003], [m[0], S.F(538), m[2]]], 0.0013, t.head, { ...leather('gold'), n: 6, sides: 5 }); t.ball('jewels', m, 0.0105, t.head, { ...leather('gold'), tall: 1.35, flat: 0.16, turnY: w, cols: 14, rows: 8 }); t.rope('jewels', Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 2 * PI; return add(add([m[0], m[1] + 0.0140 * cos(a), m[2]], e, 0.0105 * sin(a)), out, 0.0008); }), 0.0013, t.head, { ...leather('gold'), closed: true, n: 22, sides: 5 }); t.ball('jewels', add(m, out, 0.0014), 0.0040, t.head, { ...leather('gold'), flat: 0.5, turnY: w, rows: 5, cols: 8 }); }
    return { neck, shoulders: 0 };
  };
} });
export const SHEET = womanHead(NAME, { body: BODY, eye: EYE, mid: MID, lash: 0.0034 });
