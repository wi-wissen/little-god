// A woman of Seidin of 25 years: head of her own (women-heads.mjs), long dark hair, half of it pinned up with blossoms. The wrapped robe of the gardener in jade with a cream sash and a crossed collar up to the neck.
import { add, unit } from './mesh.mjs';
import { tailor } from './parts-dress.mjs';
import { leaf } from './parts-flowers.mjs';
import { refit } from './refit.mjs';
import { BODY as GARDENER } from './seidin-gardener-body.mjs';
import { onHead, womanHead } from './women-heads.mjs';

/** Open blossom: five broad, round petals, nearly flat. */
function open({ put, sheet }, t, { at, n, r, bone, petal, gold, turn }) {
  const N = unit(n), A = unit([N[2], 0, -N[0]]), B = [N[1] * A[2] - N[2] * A[1], N[2] * A[0] - N[0] * A[2], N[0] * A[1] - N[1] * A[0]];
  for (let i = 0; i < 5; i++) { const a = turn + i / 5 * 2 * PI, d = add(A.map((x) => x * sin(a)), B, cos(a)), e = add(A.map((x) => x * cos(a)), B, -sin(a));
    put('apron', sheet(4, 6, (u, v) => { const s = 2 * u - 1, w = v < 0.6 ? 0.2 + 0.8 * sin(v / 0.6 * PI / 2) : Math.sqrt(max(0, 1 - ((v - 0.6) / 0.42) ** 2)), l = r * (0.08 + 0.98 * v); return add(add(add(at, d, l), e, s * w * r * 0.38), N, r * (0.16 * v + 0.10 * s * s - 0.10 * v ** 3) + 0.0012 * (i % 2)); }, bone, { turn: 0.0012, ends: [0, 1, 1, 1], flip: true }), { ...petal, kind: 'linen' }); }
  t.ball('apron', add(at, N, r * 0.10), r * 0.13, bone, { ...gold, rows: 4, cols: 7 });
}

const NAME = 'seidin-orchardwife', SIZE = 0.98, EYE = 1.562, MID = 0.0105, { cos, max, PI, sin } = Math;
const { extra: _, head: __, ...PLAIN } = GARDENER;
const BODY = refit(PLAIN, { size: SIZE, change: (b) => {
  const g = b.garments, h = onHead(b, EYE, MID, NAME);
  g.wear = {
    layer: [{ part: 'neckband', dye: 'collarBand', box: 'collarBand', span: [-180, 180], top: h.turn([[0, 800], [14, 768], [40, 704], [70, 672], [110, 655], [180, 648]]), hem: h.turn([[0, 836], [20, 828], [50, 798], [90, 752], [180, 742]]), half: h.half([[640, 84], [670, 92], [700, 106], [740, 132], [790, 168], [850, 190], [960, 180]]), back: h.deep([[640, 520], [680, 508], [720, 490], [770, 470], [860, 455]]), front: h.deep([[640, 700], [700, 692], [740, 698], [790, 722], [850, 756], [960, 800]]), off: 0.004, folds: 0.004, count: 7, cols: 80, rows: 14 }],
    // the loose half of her hair, its picture comes from the head sheet
    curtain: { half: h.half([[400, 150], [440, 196], [490, 206], [560, 208], [620, 210], [700, 216], [900, 210]]), back: h.deep([[400, 360], [440, 334], [490, 324], [560, 317], [620, 310], [700, 300], [800, 290], [1000, 300]]), round: h.half([[400, 150], [440, 180], [520, 205], [600, 225], [700, 235], [1000, 220]]), reach: [[400, 60], [440, 74], [500, 92], [600, 100], [700, 96], [1000, 76]].map(([y, a]) => [h.y(y), a]), from: h.y(405), to: [[0, h.y(930)], [0.6, h.y(905)], [1, h.y(790)]], hang: [h.y(640), h.y(800)], locks: 17, deep: 0.007, waves: 1.3 } };
  b.boxes = { ...b.boxes, skirt: [4, 4, 1500, 800], locksF: [1512, 4, 532, 800], collarBand: [420, 1890, 1200, 150] };
  b.near = { locksF: { back: [[[295, 440], [585, 440], [592, 533], [602, 640], [622, 784], [266, 784], [272, 700], [284, 600], [290, 500]]], side: [[[400, 495], [465, 480], [475, 505], [500, 565], [535, 580], [532, 625], [500, 660], [480, 784], [338, 784], [325, 710], [368, 600]]] },
    collarBand: { front: [[[333, 661], [360, 663], [408, 701], [454, 738], [478, 763], [511, 672], [540, 687], [597, 753], [660, 795], [178, 795], [278, 752]]], side: [[[408, 795], [505, 727], [554, 654], [633, 675], [682, 702], [742, 795]]], three: [[[212, 795], [319, 670], [346, 671], [417, 692], [479, 762], [489, 682], [523, 711], [580, 795]]] } };
  b.fringe = { ...b.fringe, locksF: [.20, 34] }; b.tufts = [...(b.tufts ?? []), 'locksF']; b.ends = ['locksF']; // cold: midnight blue robe, silver only in its borders
  for (const q of ['skirt', 'bodice', 'bodiceBack', 'sleeves', 'shawl']) delete b.duo[q]; for (const q of ['band', 'bow', 'bowBack', 'knot']) b.duo[q] = [[.21, .29], [.085, .09, .135], [.60, .585, .61]]; b.plain = { skirt: 1.06, bodice: 1.06, bodiceBack: 1.06, sleeves: 1.06, shawl: 1.06 }; b.flat = { ...b.flat, knot: [.60, .49, .37], collarIn: [.3, .35, .3], petal: [.90, .66, .64] }; b.cold = { ...b.cold, skirt: [.10, .108, .165], bodice: [.095, .102, .158], bodiceBack: [.095, .102, .158], sleeves: [.095, .102, .158], shawl: [.095, .102, .158], band: [.30, .31, .36], bow: [.30, .31, .36], bowBack: [.30, .31, .36], knot: [.30, .31, .36], collarBand: [.085, .09, .14], locksF: [.185, .142, .125], gold: [.60, .42, .18], petal: [.62, .43, .45] };
  b.few = { ...b.few, locks: 1900, neckband: 1300 }; b.silver = { ...b.silver, collarBand: [.08, .18] }; b.vines = [{ box: 'skirt', line: [[0, .88], [1, .88]], size: 62 }, ...[.80, .965].map((v) => ({ box: 'skirt', line: [[0, v], [1, v]], size: 5, plain: true })), ...['shawlL', 'shawlR'].map((box) => ({ box, line: [[.04, .9], [.96, .9]], size: 30 }))];
  b.stitch = { shawl: [.66, .60, .44] };
  const jade = [.335, .365, .315]; b.dresses = { 'seidin-orchardwife-jade': { skirt: [.40, .43, .375], bodice: jade, bodiceBack: jade, sleeves: jade, shawl: [.36, .39, .34], band: [.64, .53, .40], bow: [.64, .53, .40], bowBack: [.64, .53, .40] } };
  b.extra = (kit) => {
    const t = tailor(kit), { X, Y, ring, put, sheet, D } = kit, B = D.boxes, G = kit.waist, { F, Z, X: HX } = kit.spec.sheet; t.drop('blouse'); t.drop('bodice');
    const neck = t.gown({ front: [[101, 13], [106, 10], [110, 6], [114, 0]], back: [[98, 12], [102, 8], [105, 0]], low: 206 });
    t.drape('sleeves', { top: [0.2, 1.62], r: [[0, 0.040], [0.16, 0.054], [0.5, 0.052], [1, 0.045]], hem: [[399, 205], [408, 250], [420, 286], [441, 304]], deep: [0.03, 0.035], slant: 0, wave: 0.004, dye: 'shawl', box: [B.shawlL, B.shawlR], hang: 0.25 });
    // sash in soft rolls and its knot, as the gardener wears it
    const hips = (p) => ({ spine: 0.75, hips: 0.25 * (p[1] < G + 0.05 ? 1 : 0.4), chest: p[1] < G + 0.05 ? 0 : 0.15 });
    put('apron', sheet(72, 22, (u, v) => { const a = u * 2 * PI + PI, y = Y(164 + 40 * v), at = ring(a, y, 0), low = ring(a, Y(200), 0), p = Math.hypot(at[0], at[2]) > Math.hypot(low[0], low[2]) ? at : low, waistIn = 0.006 * sin(PI * v), roll = 0.0048 * Math.abs(sin(v * PI * 5 + 0.35 * sin(a * 2))) ** 0.7; return [p[0] * (1 + (0.011 + roll - waistIn) / 0.11), y - 0.0025 * sin(a * 3 + v * 9), p[2] + cos(a) * (0.009 + roll - waistIn + (cos(a) < 0 ? 0.011 : 0))]; }, hips, { turn: 0.003, ends: [1, 1, 0, 0] }), { box: B.band, dye: 'band', kind: 'linen' });
    { const z = ring(0, Y(200), 0.024)[2], c = [X(366), Y(190), z]; t.ball('apron', c, 0.031, hips, { box: B.knot, dye: 'knot', kind: 'linen', tall: 1.05, flat: 0.6, cols: 14, rows: 8 }); for (const s of [1, -1]) t.rope('apron', [[c[0], c[1], z], [c[0] + s * 0.045, c[1] + 0.012, z - 0.006], [c[0] + s * 0.085, c[1] + 0.004, z - 0.042]], (v) => 0.013 + 0.013 * sin(PI * v ** 0.7), hips, { box: B.knot, dye: 'knot', kind: 'linen', twist: 0.12, n: 14, sides: 8 }); }
    // blossoms on her right, from front and side view: [x, y, x of the side view], where they look to, radius
    const petal = { box: B.petal, dye: 'petal' }, gold = { box: B.gold, dye: 'gold', kind: 'leather' }, green = { box: B.leaf, dye: 'leaf' }, mid = [0, F(300), Z(575)], onHair = (p, off) => { const d = unit(p.map((x, i) => x - mid[i])), r = t.hairAt(mid, d); return add(mid, d, max(r ?? 0, 0) + off); };
    if (t.hairAt(mid, [-1, 0, 0])) {
      for (const [x, y, z, n, r, turn] of [[265, 214, 560, [-0.75, 0.3, 0.6], 0.027, 0.1], [215, 280, 529, [-0.95, 0.05, 0.3], 0.028, 0.5], [225, 232, 462, [-0.8, 0.25, -0.5], 0.021, 0.3], [200, 340, 470, [-0.9, -0.2, -0.3], 0.020, 0.8]]) open(kit, t, { at: onHair([HX(x - 450), F(y), Z(z)], 0.012), n, r, bone: t.head, petal, gold, turn });
      for (const [x, y, z, d] of [[205, 312, 415, [-0.3, -0.25, -0.9]], [190, 372, 430, [-0.35, -0.9, -0.3]], [225, 186, 505, [-0.4, 0.8, -0.2]]]) { const c = onHair([HX(x - 450), F(y), Z(z)], 0.010); t.ball('apron', add(c, unit(d), 0.012), 0.0095, t.head, { ...petal, tall: 1.5, rows: 5, cols: 8 }); leaf(kit, { at: c, d, n: [-1, 0, 0.2], long: 0.026, wide: 0.007, bone: t.head, look: green }); }
    }
    return { neck, shoulders: 0 };
  };
} });
export const SHEET = womanHead(NAME, { body: BODY, eye: EYE, mid: MID, lash: 0.0034 });
