// Giant panda, measured in pixels from creature-panda. The adult profile in the
// projection sheet faces right like the cubs (flipped from the raw drawing).
import { both, claws, ear, egg, limb, paw, trunk } from '../plan.mjs';
import { mouth } from '../mouth.mjs';

export const drawing = 'creature-panda:fill';
export const cell = [3.8, 1.4];
export const finer = [[/^[fh]toe/, 2.7]];
export const furry = { nose: 0, nostril: 0, under: 0.12, pad: 0.17, lobe: 0.06, orb: 0.16, bridge: 0.25, chin: 0.5, cheek: 1.15, brow: 0.4, ear: 0.8, shell: 0.4, hpalm: 0.6, fpalm: 0.55, htoe: 0.4, ftoe: 0.35, belly: 1.35, throat: 1.2, breast: 1.4, pelvis: 1.3 };
export const coat = furry;
export const bold = true, paper = [5, 6, 8], lidfur = [0.07, -0.02, 0.18];
export const lipline = true, gullet = [88, 34, 36], cheeks = [0.9, 1.03], lips = true;
export const unfold = 8;
export const ages = [
  { name: 'baby', metres: 0.007, ground: 313, top: 87, fur: 6,
    views: { front: { box: [35, 56, 240, 273], mid: 157, nod: 0.14 }, side: { box: [315, 56, 327, 273], mid: 375, blank: [561, 117, 610, 177] }, back: { box: [666, 56, 240, 273], mid: 782 }, head: { box: [936, 50, 316, 289], mid: 1096, level: 200, k: 1.79, nod: 0.14, cut: 303 } },
    J: { hips: [0, 100, 8], spine: [0, 107, 52], chest: [0, 116, 95], neck: [0, 137, 139], head: [0, 151, 171], jaw: [0, 151, 180], armL: [54, 118, 120], foreL: [59, 77, 116], handL: [53, 38, 125], fingL: [50, 15, 137], fingTipL: [48, 14, 176], legL: [48, 99, 0], shinL: [52, 70, 5], footL: [53, 39, -5], toeL: [53, 15, 4], toeTipL: [55, 14, 49], earL: [42, 195, 164] },
    T: { hips: [78, 60], spine: [77, 65], chest: [83, 66], neck: [60, 53], nape: [40, 40], rump: -17 },
    arm: [[38, 41], [36, 36], [32, 32], [32, 17]], leg: [[36, 38], [37, 39], [34, 34], [34, 18]],
    hand: { w: 34, h: 16, toe: 9, back: 10, tall: 1.5 }, foot: { w: 37, h: 16, toe: 10, back: 14, tall: 1.4 },
    ear: { c: [49, 201, 161], r: [23, 24, 15], yaw: 0.55 },
    face: [164, 175, 1.08], eye: { at: [22, 164, 213], r: 16, turn: 0.09, wide: 0.72, up: 0.59, low: 0.5, slant: -0.02 } },
  // Scale the four-legged drawing by the height of the upright teenager.
  { name: 'teenager', metres: 0.01585, ground: 661, top: 387, fur: 6,
    views: { front: { box: [18, 351, 260, 325], mid: 155, nod: 0.08 }, side: { box: [290, 351, 370, 325], mid: 357, blank: [578, 421, 622, 479] }, back: { box: [667, 351, 254, 325], mid: 786 }, head: { box: [937, 345, 317, 336], mid: 1096, level: 510, k: 2, nod: 0.08, cut: 635 } },
    J: { hips: [0, 136, 15], spine: [0, 141, 69], chest: [0, 148, 120], neck: [0, 179, 174], head: [0, 202, 205], jaw: [0, 202, 214], armL: [61, 161, 143], foreL: [69, 96, 136], handL: [62, 42, 147], fingL: [56, 17, 162], fingTipL: [55, 16, 205], legL: [55, 128, 0], shinL: [59, 88, 7], footL: [58, 45, -6], toeL: [59, 16, 5], toeTipL: [59, 15, 57], earL: [39, 244, 191] },
    T: { hips: [92, 75], spine: [89, 80], chest: [94, 83], neck: [62, 58], nape: [47, 42], rump: -13 },
    arm: [[47, 50], [43, 46], [38, 39], [38, 18]], leg: [[42, 45], [42, 44], [38, 40], [36, 19]],
    hand: { w: 39, h: 18, toe: 10, back: 12, tall: 1.6 }, foot: { w: 40, h: 17, toe: 11, back: 16, tall: 1.4 },
    ear: { c: [45, 250, 189], r: [21, 21, 14], yaw: 0.55 },
    face: [211, 210, 0.98], eye: { at: [21, 211, 246], r: 14, turn: 0.09, wide: 0.72, up: 0.58, low: 0.48, slant: -0.02 } },
  { name: 'adult', metres: 0.0249, ground: 1189, top: 708, fur: 7,
    views: { front: { box: [0, 686, 319, 525], mid: 158, nod: 0.06 }, side: { box: [322, 686, 262, 525], mid: 445, blank: [476, 739, 523, 791] }, back: { box: [592, 686, 340, 525], mid: 761 }, head: { box: [939, 712, 315, 440], mid: 1096, level: 904, k: 2.17, nod: 0.06, cut: 1033 } },
    J: { hips: [0, 153, 0], spine: [0, 212, 13], chest: [0, 282, 1], neck: [0, 342, -5], head: [0, 388, 17], jaw: [0, 407, 26], armL: [77, 328, -8], foreL: [111, 254, -4], handL: [119, 191, 26], fingL: [112, 163, 40], fingTipL: [100, 133, 55], legL: [54, 151, 0], shinL: [61, 94, 9], footL: [62, 49, -10], toeL: [63, 18, 6], toeTipL: [65, 16, 76], earL: [38, 445, -2] },
    T: { hips: [100, 94], spine: [96, 96], chest: [82, 77], neck: [68, 61], nape: [48, 47], rump: -18 },
    arm: [[41, 52], [38, 45], [32, 35], [30, 30]], leg: [[47, 56], [43, 52], [38, 44], [38, 21]],
    hand: { w: 30, h: 26, toe: 9, back: 6, tall: 1.3, arch: 5 }, foot: { w: 43, h: 19, toe: 11, back: 19, palm: 22, tall: 1.42 },
    ear: { c: [45, 456, -6], r: [21, 22, 14], yaw: 0.55 },
    face: [424, 23, 1], eye: { at: [20, 424, 60], r: 13.5, turn: 0.09, wide: 0.74, up: 0.56, low: 0.45, slant: -0.02 } }
];

// A round face with a short, wide bridge and a small triangular leathery nose.
// Referencing the eyes keeps the cheek, nose and jaw together during growth.
for (const A of ages) {
  const [y, z, k] = A.face, point = (x, h, d) => [k * x, y + k * h, z + k * d], oval = (p, r) => [point(...p), r.map((v) => k * v)];
  A.head = {
    skull: oval([0, -10, -2], [62, 59, 56]), brow: oval([0, 9, 19], [49, 31, 33]),
    cheek: oval([36, -22, 22], [28, 29, 30]), jowl: oval([26, -40, 17], [29, 23, 28]),
    chin: oval([0, -50, 38], [36, 18, 25]), under: oval([0, -43, 53], [24, 12, 15]),
    pad: oval([10, -27, 55], [15, 14, 15]), nose: oval([0, -19, 70], [13, 6.7, 7]),
    nostril: oval([6, -20.5, 75], [3.5, 2, 4]), bridge: [point(0, 6, 42), 14 * k, point(0, -17, 59), 13 * k]
  };
  A.lip = { ink: 1, arch: 0, taper: 0.55, y: y - 34 * k, corner: point(24, -23, 52), back: z + 29 * k, open: 0.32 };
}

export function blobs(A) {
  const { J, head: H, eye: E } = A;
  return [
    ...trunk(J, A.T),
    ...both([...limb(['upper', 'lower', 'wrist'], ['armL', 'foreL', 'handL'], J, ['armL', 'foreL', 'handL', 'fingL'], A.arm),
      ...paw('h', ['handL', 'fingL'], J.handL, J.fingL, J.fingTipL, A.hand),
      ...limb(['thigh', 'calf', 'hock'], ['legL', 'shinL', 'footL'], J, ['legL', 'shinL', 'footL', 'toeL'], A.leg),
      ...paw('f', ['toeL', 'toeL'], J.footL, J.toeL, J.toeTipL, A.foot)]),
    egg('skull', 'head', ...H.skull, { k: 12 }), egg('brow', 'head', ...H.brow, { k: 11 }),
    ...both([egg('cheek', 'head', ...H.cheek, { k: 13 }), egg('jowl', 'jaw', ...H.jowl, { k: 15 })]),
    egg('chin', 'jaw', ...H.chin, { k: 11 }), egg('under', 'jaw', ...H.under, { k: 7 }),
    { n: 'bridge', bone: 'head', a: H.bridge[0], b: H.bridge[2], ra: H.bridge[1], rb: H.bridge[3], k: 8 },
    ...both([egg('orb', 'head', E.at, [E.r + 1, E.r + 1, E.r], { k: 8 }), egg('pad', 'head', ...H.pad, { k: 6 })]),
    egg('lobe', 'head', [0, A.lip.y + 5, H.pad[0][2]], [8, 7, 13], { k: 5 }),
    egg('nose', 'head', ...H.nose, { k: 3 }), ...both([egg('nostril', 'head', ...H.nostril, { k: 1.5, cut: true })]),
    ...both(ear(A.ear.c, A.ear.r, A.ear.yaw, 0, 0.59))
  ];
}

// Short combed guard hairs sit over the dense undercoat. The back and
// shoulders grow a second, longer layer when soaked by the dark alignment.
export const flow = { n: 0, seg: 5 };

// The side drawing hides the inside of both arms against the white belly.
// The two young poses hide the belly altogether. Follow the torso around to
// the back, leaving a black band across the shoulders as the cub stands up.
export const tame = ages.map((_, age) => [
  { bone: /^(fore|hand|fing)/, c: [46, 37, 39], k: 0.53 },
  ...(age === 2 ? [] : [
    { bone: /^(arm|chest)/, c: [36, 34, 39], k: 0.8, marking: [0.35, 0.75] },
    { bone: /^(hips|spine)/, c: age ? [244, 230, 219] : [255, 250, 245], k: 0.94, marking: age ? [0.41, 0.75] : [0.15, 0.54] }
  ])
]);
export const mane = ages.map((A) => ({
  middle: A.J.neck, part: A.J.head, face: [A.J.head, [1, 1, 1]],
  hull: [egg('ruff', 'neck', A.J.neck, [25, 25, 25], { k: 10 })],
  long: () => 1, fit: [], lift: 1, wide: 1, sweep: 0, quiff: [],
  tufts: [{ kind: 4, bone: 'head', at: [29, A.eye.at[1] + 8, A.eye.at[2] + 10], spread: [7, 4, 3], dir: [0.8, 0.64, -0.5], lift: 0.37, len: 22, wide: 2.6, n: 20 }]
}));
export const shag = {
  n: 1110, match: true, plain: true, loose: 0.36,
  where: (bone, p, fur) => fur > 0.45 && p[1] > 51 && !/^(toe|foot|hand|fing)/.test(bone) && !(bone === 'head' && p[2] > 45 && Math.abs(p[0]) < 40),
  size: (a, bone) => {
    if (/^(head|jaw|ear)/.test(bone)) return [0.54, 0.58, 0.73];
    if (/^(spine|hips|chest)/.test(bone)) return [0.78, 0.62, 0.82];
    return [0.85, 0.7, 0.9];
  },
  extra: { n: 185, where: (b, p) => /^(arm|fore)/.test(b) && p[1] > 227, size: () => [1.08, 0.85, 1.05] },
  ages: [{ len: 17, wide: 3.5, lift: 0.53, hang: 0.07 }, { len: 21, wide: 4, lift: 0.53, hang: 0.06 }, { len: 32, wide: 5.3, lift: 0.5, hang: 0.05 }]
};

export function hard(A, list) {
  const age = ages.indexOf(A);
  const nails = claws(list, [10, 13, 19][age], [3.2, 4, 4.7][age], 0.58, ['#694b41', '#281914']);
  // The skin rounds off the toes when fitting the drawing. Seat the
  // foreclaws deep enough to follow the paw even when he raises it.
  for (const nail of nails) if (nail.bone.startsWith('fing')) {
    const [root, middle] = nail.line;
    nail.line[0] = root.map((v, i) => v + 1.65 * (v - middle[i]));
    nail.size[0] = age === 1 ? 0.48 : 0.76;
  }
  // Only short, flat teeth behind the lower lip. The upper jaw has a smooth palate.
  return [...nails,
    ...mouth(A, list, { set: 'cow', inset: 0.33, tongue: 0.92, young: [1, 0.5, 0][age] })];
}
export const eyes = {
  iris: ['#f4af4c', '#9d4c17', '#481f14'], fire: ['#ffec8c', '#f7be1b', '#a05008'], lid: ['#493537', '#291e24'],
  wide: 0.62, cross: 0.11, seam: true, straight: 1, edge: 'soft', pupil: 0.98, smile: 0.16, grin: 0.2, squint: 0.12, even: true, fierce: 1, same: true, sly: 0.08
};
