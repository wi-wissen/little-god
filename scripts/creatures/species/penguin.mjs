// Emperor penguin. Measurements on creature-penguin.webp, in pixels above the
// ground and ahead of the hip. The three drawings all stand on two feet.
import { both, claws, egg, limb, strand, trunk } from '../plan.mjs';

export const drawing = 'creature-penguin:fill';
export const rest = {
  hips: [0, 1, 0], spine: [0, 1, 0], chest: [0, 1, 0], neck: [0, 1, 0],
  arm: [0.6, -0.8, 0], fore: [0.36, -0.93, 0], hand: [0.15, -0.98, 0], fing: [0.1, -0.99, 0],
};
export const stand = {}; // Interpolate the drawn posture at every age, including the chick.
export const cell = [3.2, 1.15], finer = [[/ftoe|web/, 1.8]];
export const dense = { blade: 1.45, tip: 1.7, web: 1.5 };
export const furry = { fpalm: 0, ftoe: 0, web: 0, hock: 0.1, orb: 0.2, cheek: 0.65, under: 0, nose: 0, shoulder: 0.68, blade: 0.56, tip: 0.45, end: 0.44, breast: 1.18, tail: 0.6 };
export const coat = furry;
export const eyes = { edge: 'soft', wide: 0.76, pupil: 1.13, cross: 0.01, tender: 0.5, seam: true, lidPlain: true, liner: 1.2, smile: 0.24, sallow: [0.2, 0.085, 0.02], sly: 0.15, same: true, fierce: 1, small: 0.51, free: [1.32, 1.53], iris: ['#f5ac38', '#8a3c11', '#271006'], fire: ['#fff8a0', '#ffbc19', '#ee5d0c'], lid: ['#f3d9b8', '#483d3b'] };
export const lidfur = [0.56, 0.05];
export const gullet = [95, 36, 36], gulletOfAdult = true;
export const ages = [
  { name: 'baby', ground: 326, top: 42, metres: 2 / 284, fur: 4.7,
    views: { front: { box: [20, 20, 280, 318], mid: 160 }, side: { box: [330, 20, 260, 318], mid: 450, blank: [500, 79, 526, 104] }, back: { box: [630, 20, 296, 318], mid: 781 }, head: { box: [930, 20, 320, 308], mid: 1096, k: 2.3, level: 176, cut: 295 } },
    J: { hips: [0, 81, 0], spine: [0, 116, 5], chest: [0, 147, 11], neck: [0, 186, 16], head: [0, 213, 24], jaw: [0, 219, 52], earL: [44, 245, 48],
      armL: [53, 166, 12], foreL: [82, 133, 0], handL: [93, 106, -9], fingL: [94, 90, -20], fingTipL: [92, 79, -25],
      legL: [30, 75, 0], shinL: [34, 52, 11], footL: [35, 29, -7], toeL: [36, 8, 1], toeTipL: [41, 7, 57] },
    T: { hips: [69, 73], spine: [75, 78], chest: [68, 68], neck: [50, 55], nape: [46, 50], rump: -7 },
    leg: [[31, 41], [30, 35], [21, 22], [15, 15]], foot: [22, 7], wing: [[16, 29], [14, 30], [12, 24], [9, 17], [5, 6]],
    train: [[0, 64, -48], [0, 24, -71], 18, 5],
    head: { pad: [[11, 219, 77]], skull: [[0, 232, 27], [52, 47, 54]], cheek: [[21, 218, 48], [30, 30, 36]], nose: [[0, 222, 77], [16, 12, 11]], under: [[0, 211, 72], [17, 12, 13]] },
    lip: { y: 217, corner: [19, 220, 80], back: 69, taper: 0.6, open: 0.33 }, bill: [112, 19], eye: { at: [21, 232, 69], r: 13.5, turn: 0.33, wide: 0.89, up: 0.75, low: 0.56, slant: 0 } },
  { name: 'teenager', ground: 709, top: 366, metres: 6.5 / 343, fur: 3.9,
    views: { front: { box: [20, 350, 280, 370], mid: 159 }, side: { box: [330, 350, 260, 370], mid: 454, blank: [480, 395, 508, 423] }, back: { box: [630, 350, 296, 370], mid: 776 }, head: { box: [930, 350, 320, 360], mid: 1100, k: 2.45, level: 493, cut: 640 } },
    J: { hips: [0, 90, 0], spine: [0, 128, 3], chest: [0, 188, 8], neck: [0, 242, 11], head: [0, 277, 17], jaw: [0, 284, 43], earL: [42, 309, 37],
      armL: [53, 205, 8], foreL: [89, 160, -1], handL: [103, 119, -12], fingL: [105, 97, -21], fingTipL: [104, 83, -30],
      legL: [31, 87, 0], shinL: [35, 62, 16], footL: [37, 31, -8], toeL: [38, 9, 2], toeTipL: [44, 8, 60] },
    T: { hips: [70, 76], spine: [78, 78], chest: [69, 67], neck: [50, 51], nape: [42, 50], rump: -6 },
    leg: [[31, 38], [30, 37], [21, 23], [15, 15]], foot: [24, 8], wing: [[13, 26], [13, 32], [10, 26], [7, 17], [3, 5]],
    train: [[0, 84, -50], [0, 9, -81], 22, 4],
    head: { pad: [[11, 284, 59]], skull: [[0, 295, 15], [49, 45, 54]], cheek: [[20, 283, 35], [27, 29, 34]], nose: [[0, 287, 60], [16, 12, 12]], under: [[0, 276, 54], [18, 12, 16]] },
    lip: { y: 282, corner: [20, 285, 66], back: 54, taper: 0.6, open: 0.33 }, bill: [101, 20], eye: { at: [20, 296, 53], r: 13.2, turn: 0.33, wide: 0.87, up: 0.73, low: 0.52, slant: 0 } },
  { name: 'adult', ground: 1210, top: 746, metres: 12 / 464, fur: 2.7,
    views: { front: { box: [14, 730, 292, 500], mid: 160 }, side: { box: [330, 730, 260, 500], mid: 443, blank: [462, 770, 490, 798] }, back: { box: [614, 730, 300, 500], mid: 766 }, head: { box: [930, 730, 320, 485], mid: 1096, k: 2.48, level: 869, cut: 1040 } },
    J: { hips: [0, 112, 0], spine: [0, 168, 1], chest: [0, 244, 4], neck: [0, 342, 10], head: [0, 406, 13], jaw: [0, 411, 37], earL: [41, 434, 34],
      armL: [51, 315, 3], foreL: [99, 247, -11], handL: [117, 184, -20], fingL: [119, 140, -30], fingTipL: [117, 112, -38],
      legL: [33, 100, 0], shinL: [35, 69, 16], footL: [36, 36, -9], toeL: [37, 11, 0], toeTipL: [47, 10, 78] },
    T: { hips: [69, 72], spine: [77, 78], chest: [76, 77], neck: [49, 54], nape: [41, 45], rump: -6 },
    leg: [[32, 45], [31, 38], [21, 24], [17, 18]], foot: [30, 10], wing: [[12, 25], [13, 30], [10, 26], [7, 19], [3, 5]],
    train: [[0, 108, -46], [0, 8, -79], 24, 5],
    head: { pad: [[11, 412, 56]], skull: [[0, 418, 13], [46, 44, 51]], cheek: [[20, 408, 31], [26, 29, 33]], nose: [[0, 415, 57], [17, 12, 11]], under: [[0, 404, 51], [18, 12, 15]] },
    lip: { y: 410, corner: [21, 414, 59], back: 51, taper: 0.6, open: 0.33 }, bill: [101, 22], eye: { at: [20, 423, 48], r: 12.5, turn: 0.35, wide: 0.87, up: 0.7, low: 0.49, slant: 0.01 } },
];

// The fan of three toes is joined by a thin, flattened membrane, with a
// separate tapering ridge over each digit. No paw or fingers on the flipper.
function feet({ J, foot: [w, h] }) {
  const [x, y, z] = J.toeL, [tx, ty, tz] = J.toeTipL;
  return [egg('fpalm', 'footL', [x, y, z], [w * 0.69, h, 22], { k: 6 }),
    { n: 'web', bone: 'toeL', a: [x, y, z], b: [tx, ty - 1, tz * 0.82], ra: w * 0.59, rb: w, s: [1, 0.32, 0.38], sb: [1, 0.19, 0.19], k: 4 },
    ...[-1, 0, 1].map((s) => ({ n: 'ftoe' + (s + 1), bone: 'toeL', a: [x + w * 0.35 * s, y, z], b: [tx + w * 0.82 * s, ty - 1, tz - h * 0.65 - 7 * s * s], ra: h * 0.88, rb: h * 0.7, s: [1, 0.98, 1], k: 3 }))];
}

export function blobs(A) {
  const { J, head: H, eye: E, train: [a, b, ra, rb] } = A;
  return [
    ...trunk(J, A.T),
    ...both([...limb(['shoulder', 'blade', 'tip', 'end'], ['armL', 'foreL', 'handL', 'fingL'], J, ['armL', 'foreL', 'handL', 'fingL', 'fingTipL'], A.wing, 7),
      ...limb(['thigh', 'calf', 'hock'], ['legL', 'shinL', 'footL'], J, ['legL', 'shinL', 'footL', 'toeL'], A.leg), ...feet(A)]),
    { n: 'tail', bone: 'hips', a, b, ra, rb, s: [1, 0.64, 1], k: 12 },
    egg('skull', 'head', ...H.skull, { k: 10 }),
    ...both([egg('cheek', 'head', ...H.cheek, { k: 12 }), egg('orb', 'head', E.at, [E.r + 1, E.r + 1, E.r], { k: 7 })]),
    egg('nose', 'head', ...H.nose, { k: 4 }), egg('under', 'jaw', ...H.under, { k: 6 }),
  ];
}

// Short feather layers, with individual, longer tufts of down on the chick.
export const locks = 0, pieces = 6;
export const mane = ages.map(({ J }) => ({
  middle: J.neck, part: J.head, face: [J.head, [1, 1, 1]], hull: [egg('down', 'neck', J.neck, [22, 23, 24])],
  long: () => 1, fit: [], lift: 1, wide: 1, sweep: 0, quiff: [],
}));
export const shag = {
  n: 485, match: true, plain: true, loose: 0.6,
  where: (bone, p, fur) => fur > 0.45 && p[1] > 44 && !(bone === 'head' && p[2] > 28),
  ages: [{ len: 20, wide: 4.3, lift: 0.64, hang: 0.04 }, { len: 17, wide: 3.8, lift: 0.49, hang: 0.03 }, { len: 14, wide: 3, lift: 0.37, hang: 0.02 }],
};

// Upper and lower bill ride different bones. The orange lining follows the
// opening jaw. On the dark side the end of the upper bill hooks down.
function beak({ lip: { y, back }, bill: [z, w] }) {
  const shape = (bone, colours, offsets, radii, flat, wicked) => {
    const line = (points) => points.map(([f, dy]) => [0, y + dy, back + f * (z - back)]);
    const bill = strand(bone, line(offsets), radii.map((r) => w * r), [1, 1], colours, { across: [1, 0, 0], n: 12, seg: 12, flat });
    if (wicked) bill.bad = { line: line(wicked), c: [[0.15, 0.11, 0.13], [0.07, 0.045, 0.075]] };
    return bill;
  };
  return [
    shape('head', ['#493b45', '#211a25'], [[0, 4], [0.27, 5], [0.62, 6], [0.9, 6], [1, 4]], [0.87, 0.94, 0.61, 0.3, 0.015], 0.31, [[0, 4], [0.32, 6], [0.78, 7], [1.01, 4], [1.1, -3]]),
    shape('jaw', ['#2e2024', '#21161a'], [[0, -4], [0.26, -5], [0.66, -2], [0.91, 2]], [0.64, 0.77, 0.48, 0.025], 0.29),
    shape('jaw', ['#ba4410', '#ff9419'], [[0, 0], [0.26, -1.5], [0.64, 0.4], [0.92, 3]], [0.71, 0.8, 0.58, 0.015], 0.18),
    // The tongue sits just below the rim of the lower mandible.
    strand('jaw', [[0, y - 1, back], [0, y + 1, back + 9], [0, y + 1, back + 17], [0, y, back + 21]],
      [8, 10, 7, 0.3], [1, 1], ['#882935', '#e58775'], { across: [1, 0, 0], n: 8, seg: 6, flat: 0.19, inside: true }),
    ...[-1, 1].map((s) => strand('head', [[s * 6, y + 10, back + 10], [s * 7, y + 11, back + 13], [s * 7, y + 10.1, back + 16]],
      [0.2, 1.45, 0.1], [1, 1], ['#2b1f26', '#160d11'], { n: 6, seg: 4, flat: 0.49 })),
  ];
}

// Staggered swept-back feathers, a broad vane and then fine tips. The roots
// stay below the cap while they grow from the brows with alignment.
function crest(A) {
  const [x, y, z] = A.eye.at, length = [0.84, 0.95, 1][ages.indexOf(A)];
  const fan = [[48, 69, 0], [37, 91, 6], [42, 114, 11], [31, 123, 17], [23, 121, 21], [15, 103, 26], [9, 89, 29], [5, 76, 23], [12, 73, 16], [27, 85, 10]];
  return [-1, 1].flatMap((side) => fan.map(([h, d, spread], i) => {
    const root = [side * (x - 12 + i * 1.2), y + 0.8 + i * 0.35, z + 9];
    const line = [root, [side * (x + 3 + i), y + 7.6 + (4 - i) * 0.64, z + 14 - i * 0.4], [side * (x + 21 + i), y + 9 + h * 0.4, z - 4 - 2 * i],
      [side * (x + 33 + spread * 0.71), y + 1 + h * 0.75, z - d * 0.62], [side * (x + 36 + spread), y + h, z - d]];
    return strand('head', line, [0.8, 3.2, 4.7, 2.3, 0.08], [0, length], i % 2 ? ['#b2390a', '#ffbc25'] : ['#fa6308', '#ff9e14'], { flat: 0.37, n: 4, seg: 8, across: [0, 1, 0] });
  }));
}

export function hard(A, list) {
  return [...beak(A), ...crest(A), ...claws(list, A.foot[1] * 0.95, A.foot[1] * 0.44, 0.82, ['#61504b', '#a48562'])];
}
