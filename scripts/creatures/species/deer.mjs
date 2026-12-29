// Red deer. Measures in pixels of creature-deer.webp, from the midline, sole and hip.
// Exclude the antlers and the long hair of the bib when fitting the skin.
import { both, egg, limb, strand, tail, trunk } from '../plan.mjs';
import { mouth } from '../mouth.mjs';
import { add, mix, rotX, rotY, rotZ, times, unit } from '../math.mjs';

export const drawing = 'creature-deer';
export const furry = { nose: 0, nostril: 0, pad: 0.2, under: 0.28, orb: 0.24, bridge: 0.45, chin: 0.42, side: 0.25, brow: 0.6, skull: 0.9, shell: 0.35, ear: 0.85, eartip: 0.7, hhoof: 0, fhoof: 0, hsole: 0, fsole: 0, cheek: 1, jowl: 0.4, breast: 1.35, throat: 1.25, wrist: 1.15, hock: 1.1, tail: 1.4 };
export const dense = { hhoof: 2, fhoof: 2, hsole: 1.6, fsole: 1.6, eartip: 1.6, pad: 2.6 };
export const rest = { chest: [0, 0.93, 0.37], neck: [0, 0.98, 0.2], arm: [0.46, -0.88, -0.12], fore: [0.34, -0.93, 0.18], hand: [0.12, -0.97, 0.22], fing: [-0.08, -0.75, 0.65], leg: [0.16, -0.95, 0.28], shin: [0.06, -0.8, -0.6], foot: [0.02, -0.99, 0.14] };
export const gullet = [104, 37, 39], gulletOfAdult = true, gulletInHead = true, lipline = true;
export const lidfur = [0.38, 0.17];
export const eyes = { iris: ['#f49e32', '#b7531c', '#51200f'], fire: ['#fff79d', '#ffbd19', '#a84306'], wide: 0.76, cross: -0.07, liner: 0.86, sly: 0.3, smile: 0.42, grin: 0.5, edge: 'soft', pupil: 1.12, fierce: 1, same: true, small: 0.58, sallow: [1, 0.38, 0.025] };
export const ages = [
  { name: 'baby', metres: 0.00338, ground: 665, fur: 5.2,
    hairy: { front: [[0, 0, 620, 294], [0, 441, 208, 674], [368, 433, 620, 674]], side: [[860, 0, 1200, 274], [660, 296, 780, 441]], back: [[0, 0, 1780, 297]] },
    views: { front: { box: [80, 36, 460, 640], mid: 305, nod: 0.2 }, side: { box: [680, 36, 510, 640], mid: 818, blank: [1054, 151, 1104, 199] }, back: { box: [1340, 36, 364, 640], mid: 1526 }, head: { box: [1824, 72, 658, 572], mid: 2152, level: 361, k: 1.87, nod: 0.2, cut: 527 } },
    J: { hips: [0, 282, 0], spine: [0, 287, 85], chest: [0, 289, 160], neck: [0, 373, 204], head: [0, 440, 221], jaw: [0, 456, 240],
      armL: [38, 272, 156], foreL: [36, 196, 146], handL: [33, 134, 166], fingL: [39, 18, 176], fingTipL: [40, 15, 207],
      legL: [42, 274, 0], shinL: [45, 217, 14], footL: [50, 153, -65], toeL: [55, 19, -86], toeTipL: [56, 16, -53],
      earL: [55, 486, 204], tail1: [0, 325, -50], tail2: [0, 318, -68], tail3: [0, 308, -78], tail4: [0, 293, -82], tail5: [0, 278, -81], tailTip: [0, 264, -77] },
    far: { armL: [0, 0, 24], legL: [0, 0, 74] },
    T: { hips: [64, 65], spine: [62, 63], chest: [65, 73], neck: [42, 46], nape: [40, 44], rump: -12 },
    arm: [[32, 38], [22, 24], [18, 18], [21, 21]], leg: [[41, 58], [32, 43], [18, 21], [20, 21]],
    hand: { at: [39, 0, 184], w: 22, d: 24, h: 33 }, foot: { at: [55, 0, -78], w: 22, d: 24, h: 33 },
    tail: [19, 23, 24, 21, 15, 5],
    ear: { root: [51, 483, 205], c: [106, 516, 162], tip: [158, 591, 83], r: [23, 40, 17], w: 18, yaw: 0.76, tilt: 0.04, roll: -0.65 },
    head: { skull: [[0, 471, 222], [67, 69, 70]], brow: [[0, 494, 245], [59, 45, 49]], cheek: [[44, 443, 242], [32, 38, 45]], jowl: [[34, 431, 242], [32, 29, 41]],
      chin: [[0, 424, 279], [35, 21, 41]], under: [[0, 421, 304], [27, 16, 23]], side: [[25, 437, 289], [15, 18, 28]],
      bridge: [[0, 484, 267], 26, [0, 460, 316], 17], pad: [[15, 446, 314], [18, 15, 21]], nose: [[0, 459, 331], [21, 13, 12]], nostril: [[11, 461, 342], [4, 4, 5]] },
    lip: { y: 432, corner: [37, 450, 289], pull: [37, 438, 289], back: 267, end: 0.91, open: 0.36, ink: 1.4 },
    eye: { at: [39, 484, 264], r: 23, turn: 0.25, wide: 0.92, up: 0.76, low: 0.67, slant: -0.06 } },
  { name: 'teenager', metres: 0.00816, ground: 1372, fur: 4.7,
    hairy: { front: [[0, 0, 580, 925], [358, 936, 522, 1380]], side: [[872, 0, 1160, 910], [628, 950, 725, 1150]], back: [[0, 0, 1750, 931]] },
    views: { front: { box: [104, 716, 388, 664], mid: 289, nod: 0.13 }, side: { box: [640, 716, 534, 664], mid: 782, blank: [1035, 800, 1085, 852] }, back: { box: [1340, 716, 358, 664], mid: 1522 }, head: { box: [1830, 726, 650, 625], mid: 2160, level: 996, k: 2.07, nod: 0.15, cut: 1148 } },
    J: { hips: [0, 310, 0], spine: [0, 314, 105], chest: [0, 326, 202], neck: [0, 412, 244], head: [0, 504, 247], jaw: [0, 512, 261],
      armL: [38, 292, 195], foreL: [35, 226, 184], handL: [34, 162, 200], fingL: [44, 19, 210], fingTipL: [45, 16, 245],
      legL: [42, 295, 0], shinL: [46, 238, 15], footL: [49, 172, -66], toeL: [54, 18, -94], toeTipL: [55, 15, -56],
      earL: [43, 545, 227], tail1: [0, 354, -39], tail2: [0, 343, -65], tail3: [0, 327, -76], tail4: [0, 311, -81], tail5: [0, 291, -81], tailTip: [0, 267, -79] },
    far: { armL: [0, 0, 24], legL: [0, 0, 78] },
    T: { hips: [62, 65], spine: [59, 61], chest: [66, 75], neck: [45, 45], nape: [37, 41], rump: -10 },
    arm: [[35, 42], [21, 24], [19, 20], [20, 20]], leg: [[43, 57], [31, 44], [19, 23], [20, 21]],
    hand: { at: [44, 0, 219], w: 23, d: 25, h: 34 }, foot: { at: [54, 0, -84], w: 23, d: 25, h: 34 },
    tail: [20, 23, 24, 21, 16, 5],
    ear: { root: [40, 543, 233], c: [90, 558, 182], tip: [134, 597, 119], r: [21, 32, 15], w: 16, yaw: 0.85, tilt: 0.03, roll: -0.39 },
    head: { skull: [[0, 530, 249], [54, 54, 59]], brow: [[0, 551, 269], [47, 34, 38]], cheek: [[35, 508, 266], [26, 31, 36]], jowl: [[26, 501, 267], [28, 24, 39]],
      chin: [[0, 490, 303], [31, 18, 34]], under: [[0, 490, 325], [24, 13, 22]], side: [[23, 502, 306], [12, 16, 28]],
      bridge: [[0, 539, 285], 23, [0, 521, 332], 14], pad: [[13, 514, 334], [16, 13, 17]], nose: [[0, 523, 346], [18, 11, 11]], nostril: [[9, 524, 356], [3.7, 3.5, 4]] },
    lip: { y: 500, corner: [32, 516, 305], pull: [32, 505, 305], back: 287, end: 0.9, open: 0.36, ink: 1.15 },
    eye: { at: [30, 540, 283], r: 18, turn: 0.25, wide: 0.88, up: 0.7, low: 0.6, slant: -0.04 } },
  { name: 'adult', metres: 0.012, ground: 2426, fur: 5.1,
    hairy: { front: [[0, 0, 555, 1850]], side: [[744, 0, 1130, 1850], [770, 1900, 884, 2125]], back: [[0, 0, 1760, 1850], [1430, 1920, 1575, 2175]] },
    views: { front: { box: [78, 1410, 430, 1030], mid: 302, nod: 0.14 }, side: { box: [756, 1410, 380, 1030], mid: 944, blank: [980, 1550, 1026, 1596] }, back: { box: [1302, 1410, 412, 1030], mid: 1510 }, head: { box: [1800, 1420, 682, 1000], mid: 2152, level: 1805, k: 2.29, nod: 0.16, cut: 2100 } },
    J: { hips: [0, 379, 0], spine: [0, 496, 11], chest: [0, 623, 20], neck: [0, 734, 17], head: [0, 802, 25], jaw: [0, 813, 41],
      armL: [80, 627, -3], foreL: [125, 530, -28], handL: [153, 449, -18], fingL: [151, 395, 4], fingTipL: [128, 338, 23],
      legL: [51, 351, 2], shinL: [57, 284, 24], footL: [57, 214, -44], toeL: [91, 26, -21], toeTipL: [94, 20, 40],
      earL: [43, 849, 4], tail1: [0, 439, -44], tail2: [0, 425, -68], tail3: [0, 404, -81], tail4: [0, 381, -87], tail5: [0, 356, -88], tailTip: [0, 331, -83] },
    far: {},
    T: { hips: [82, 71], spine: [61, 65], chest: [87, 71], neck: [51, 52], nape: [44, 48], rump: -8 },
    arm: [[46, 50], [29, 33], [23, 26], [27, 27]], leg: [[49, 67], [36, 45], [29, 32], [34, 41]],
    hand: { at: [128, 336, 22], down: [-0.32, -0.9, 0.28], w: 22, d: 26, h: 60, grip: true }, foot: { at: [94, 0, -4], w: 36, d: 44, h: 45 },
    tail: [21, 31, 36, 32, 22, 6],
    ear: { root: [41, 851, 6], c: [91, 857, -52], tip: [131, 895, -109], r: [20, 31, 15], w: 15, yaw: 0.87, tilt: 0.03, roll: -0.32 },
    head: { skull: [[0, 831, 27], [52, 54, 59]], brow: [[0, 850, 44], [48, 36, 41]], cheek: [[36, 806, 45], [25, 30, 39]], jowl: [[28, 798, 46], [28, 23, 41]],
      chin: [[0, 790, 83], [31, 18, 38]], under: [[0, 796, 109], [25, 14, 21]], side: [[23, 807, 92], [13, 17, 26]],
      bridge: [[0, 846, 71], 23, [0, 827, 116], 15], pad: [[13, 818, 120], [16, 14, 19]], nose: [[0, 831, 133], [19, 11, 12]], nostril: [[10, 832, 144], [3.8, 3.6, 5]] },
    lip: { y: 806, corner: [32, 822, 91], pull: [32, 809, 91], back: 70, end: 0.91, open: 0.36, ink: 1.1 },
    eye: { at: [30, 849, 60], r: 18, turn: 0.25, wide: 0.9, up: 0.68, low: 0.59, slant: -0.04 } }
];

// A split sole enlarges into two curved, opposing tips on the front limbs.
function hoof(n, bone, { at, down = [0, -1, 0], w, d, h, grip }) {
  const y = unit(down), root = add(at, y, -h), r = w / 2;
  const half = (s) => ({ n: n + 'hoof' + (s > 0 ? 1 : 0), bone, a: add(root, [s * r * 0.85, 0, grip ? 0 : -h * 0.25]), b: add(add(at, y, grip ? -r : 9), [s * (grip ? 0.72 : 1.04) * r, 0, s * (grip ? 6 : 0)]), ra: r * 0.86, rb: grip ? r * 0.87 : r * 1.07, s: [1, d / r * 0.9, 0.5], sb: [1, d / r * 0.9, grip ? 1.3 : 0.5], k: 2 });
  return [half(-1), half(1), egg(n + 'sole', bone, add(at, y, w * 0.8 + (grip ? 12 : 0)), [w * 2.6, w * 0.8, d * 2.6], { cut: true, k: 3 })];
}
function leaf({ root, c, tip, r, w, yaw, tilt, roll }) {
  const turn = times(times(rotZ(-roll), rotY(yaw)), rotX(tilt)), n = [turn[2], turn[5], turn[8]], k = r[1], d = [turn[0], turn[3], turn[6]];
  return [{ n: 'earroot', bone: 'earL', a: root, b: c, ra: r[0], rb: k * 0.8, s: [1, 1, 0.85], sb: [1, 1, r[2] / k], turn, k: 14 }, egg('ear', 'earL', c, [k * 1.16, k, r[2]], { turn, k: 9 }), { n: 'eartip', bone: 'earL', a: c, b: mix(c, tip, 0.74), ra: k * 0.96, rb: w, s: [1, 1, r[2] / k], sb: [1, 1, r[2] / k * 1.6], turn, k: 12 }, { n: 'shell', bone: 'earL', a: add(add(c, d, -k * 0.35), n, r[2] * 1.15), b: add(mix(c, tip, 0.74), n, r[2] * 1.2), ra: k * 0.62, rb: w * 0.62, s: [1, 1, r[2] * 0.86 / (k * 0.62)], sb: [1, 1, r[2] * 0.86 / (w * 0.62)], turn, k: 4, cut: true }];
}

export function blobs(A) {
  const { J, head: H } = A, [bz, br, nz, nr] = H.bridge;
  function leg(front) {
    const h = front ? A.hand : A.foot, names = front ? ['upper', 'lower', 'wrist'] : ['thigh', 'calf', 'hock'], joints = front ? ['armL', 'foreL', 'handL', 'fingL'] : ['legL', 'shinL', 'footL', 'toeL'];
    const l = limb(names, joints, J, joints, front ? A.arm : A.leg), end = l.at(-1);
    end.b[1] += h.grip ? 6 : h.h * 0.5;
    end.sb[2] = 0.53;
    return [...l, ...hoof(front ? 'h' : 'f', joints[3], h)];
  }
  return [
    ...trunk(J, A.T), ...both([...leg(true), ...leg(false)]), ...tail(J, A.tail),
    egg('skull', 'head', ...H.skull, { k: 13 }), egg('brow', 'head', ...H.brow, { k: 13 }),
    ...both([egg('cheek', 'head', ...H.cheek, { k: 14 }), egg('jowl', 'jaw', ...H.jowl, { k: 14 }), egg('side', 'jaw', ...H.side, { k: 9 })]),
    egg('chin', 'jaw', ...H.chin, { k: 12 }), egg('under', 'jaw', ...H.under, { k: 9 }),
    { n: 'bridge', bone: 'head', a: bz, b: nz, ra: br, rb: nr, k: 14 }, ...both([egg('orb', 'head', A.eye.at, [A.eye.r + 1, A.eye.r + 1, A.eye.r], { k: 12 })]),
    egg('nose', 'head', ...H.nose, { k: 4 }), ...both([egg('pad', 'head', ...H.pad, { k: 8 }), egg('nostril', 'head', ...H.nostril, { k: 2.5, cut: true })]),
    ...both(leaf(A.ear))
  ];
}

// A short velvet fork opens into a crown. Each tine starts exactly on a point
// of the main beam at both ages, even on the more gnarled wicked shape.
// Each point is [out, up, ahead, radius] from the pedicle.
const beam = [[0, 0, 0, 14], [10, 23, -8, 15], [38, 42, -23, 12], [82, 53, -42, 12], [123, 61, -58, 11], [165, 70, -73, 9], [189, 90, -97, 8], [194, 118, -106, 5], [185, 140, -102, 0.4]];
const dead = [[0, 0, 0, 15], [13, 24, -10, 17], [40, 35, -24, 15], [92, 48, -42, 13], [133, 59, -61, 13], [173, 61, -85, 10], [200, 74, -112, 8], [218, 101, -125, 6], [213, 127, -124, 0.3]];
const tines = [
  [1, [[12, 47, 21, 8], [5, 68, 40, 6], [-8, 81, 55, 0.3]], [[17, 44, 18, 8], [12, 61, 42, 5], [25, 78, 64, 0.3]]],
  [2, [[46, 64, -2, 8], [42, 94, 17, 6], [34, 120, 26, 0.3]], [[61, 69, -8, 9], [59, 88, 23, 6], [75, 108, 24, 0.3]]],
  [3, [[111, 84, -37, 10], [113, 110, -46, 9], [93, 138, -51, 6], [72, 152, -48, 0.4]], [[122, 76, -39, 10], [110, 97, -39, 9], [118, 119, -49, 5], [101, 146, -37, 0.3]]],
  [4, [[146, 86, -49, 8], [153, 114, -33, 6], [147, 136, -17, 0.4]], [[169, 79, -40, 9], [187, 116, -41, 5], [175, 140, -12, 0.3]]],
  [5, [[196, 61, -65, 8], [222, 65, -69, 6], [242, 84, -82, 0.3]], [[215, 54, -78, 7], [247, 66, -91, 6], [259, 94, -89, 0.3]]],
  [6, [[175, 115, -120, 6], [149, 139, -131, 0.3]], [[193, 104, -144, 6], [172, 125, -155, 0.3]]]
];
// Fold smaller branches into the two young prongs. The fawn's pedicles lie below the hair.
function antler(a, sign) {
  const root = [[25, 500, 217], [26, 565, 242], [26, 861, 18]][a];
  const point = ([x, y, z], fork) => {
    const p = a === 2 ? [1.14 * x, 1.12 * y, 1.05 * z] : a === 1 ? [0.12 * x - (fork ? 19 : 0), 0.55 * y, 0.3 * z] : [0.01 * x, 0.01 * y, 0.01 * z];
    return [sign * (root[0] + p[0]), root[1] + p[1], root[2] + p[2]];
  };
  const branch = (line, bad, j) => {
    const shape = (path) => ({
      line: path.map((p, i) => point(p, j === 0 && i > 0)),
      r: path.map((p, i) => a === 2 ? p[3] * (j < 0 ? 1.45 : 1.32) : a === 0 || j > 0 ? 0.05 : Math.min(p[3], 10) + (i === path.length - 1 ? 1 : 0))
    });
    const good = shape(line), base = j < 0;
    const piece = strand('head', good.line, good.r, [1, 1], [base ? '#633317' : '#8d4a22', '#ffd6a0'], { seg: base ? 20 : 2 * (line.length - 1), n: base ? 8 : 6, furrow: 0.065, ring: 0.06, rings: base ? [1, 2, 3] : [] });
    piece.bad = { ...shape(bad), c: [[0.12, 0.063, 0.055], [0.39, 0.26, 0.22]], ring: 0.15 };
    return piece;
  };
  const rack = [branch(beam, dead, -1), ...tines.map(([k, g, b], j) => branch([beam[k], ...g], [dead[k], ...b], j))];
  // Leaf blades and buds sprout from the tips, and wither back into the dead wood.
  for (const [j, dx, dy, dz, w] of [[0, 12, 24, 9, 7], [3, -19, 8, 1, 5], [5, 25, 3, 5, 7], [5, 3, 18, -2, 5], [2, -4, 9, 5, 5]]) {
    const piece = rack[j], p = piece.line.at(-1), q = piece.bad.line.at(-1), blade = [sign * dx, dy, dz];
    const leaf = strand('head', [p, add(p, blade, 0.5), add(p, blade)], [0.6, w, 0.3].map((r) => a === 2 ? r : 0.01), [1, 1], j === 2 ? ['#ffb18e', '#f6507e'] : ['#52830a', '#b5db31'], { seg: 4, n: 5, flat: j === 2 ? 1 : 0.4, across: [dy, -sign * dx, 0] });
    if (a !== 2) leaf.line = [p, add(p, blade, 0.01)];
    leaf.bad = { line: [q, add(q, blade, 0.01)], r: [0.01, 0.01], c: piece.bad.c };
    rack.push(leaf);
  }
  return rack;
}
export function hard(A, list) {
  const a = ages.indexOf(A);
  return [...mouth(A, list, { set: 'cow', inset: 0.49, reach: 0.59, hump: 0.14, roof: [0.74, 0.1], young: [1, 0.5, 0][a] }), ...antler(a, 1), ...antler(a, -1)];
}

// Neck ruff: on the fawn the hair lies close to the skin. On the stag
// the two sides meet in a long V over the sternum.
export const flow = { seg: 6, n: 535, own: 0.66, wide: [[0.32, 1.38, 1.12], [0.62, 1.1, 1], [1, 0.68, 0.96]], tail: 58, rim: 1.22, calm: 0.78 };
// Fine hairs soften the join under the jaw and sweep out at the angry brow.
function tufts(a) {
  const { eye: { at: [x, y, z], r }, head: { chin: [p] } } = ages[a];
  return [
    { bone: 'head', kind: 4, n: 10, at: [x, y + 1.35 * r, z + 0.5 * r], spread: [0.9 * r, 0.2 * r, 0.2 * r], dir: [0.85, 0.5, -0.24], len: 1.5 * r, wide: 0.26 * r },
    { bone: 'head', n: 15, at: [9, y + 2.2 * r, z - r], spread: [15, 7, 18], dir: [0.18, 0.87, -0.48], len: 22, wide: 4.5, lift: 0.62 },
    { bone: 'jaw', n: 19, at: [14, p[1] - 14, p[2]], spread: [12, 4, 17], dir: [0.3, -0.95, -0.12], len: 17 + 8 * a, wide: 5, lift: 0.46 }
  ];
}
export const mane = [
  { fit: [], middle: [0, 382, 201], part: [0, 504, 275], face: [[0, 471, 259], [83, 71, 84]],
    hull: [egg('nape', 'head', [0, 442, 210], [42, 37, 45]), egg('neck', 'neck', [0, 384, 202], [43, 69, 46]), egg('bib', 'chest', [0, 310, 191], [49, 48, 47])],
    long: () => 26, lift: 6, wide: 5.2, sweep: 0.13, tufts: tufts(0), tail: { len: 28, wide: 7, open: 0.72 } },
  { fit: [], middle: [0, 425, 236], part: [0, 575, 301], face: [[0, 531, 278], [73, 62, 70]],
    hull: [egg('nape', 'head', [0, 492, 242], [43, 51, 45]), egg('neck', 'neck', [0, 417, 244], [49, 83, 56]), egg('bib', 'chest', [0, 352, 224], [56, 68, 61])],
    long: () => 43, lift: 8, wide: 6.2, sweep: 0.13, tufts: tufts(1), tail: { len: 32, wide: 8, open: 0.68 } },
  { fit: [], middle: [0, 718, 15], part: [0, 865, 98], face: [[0, 837, 61], [72, 62, 81]],
    hull: [egg('nape', 'head', [0, 790, 12], [50, 49, 52]), egg('neck', 'neck', [0, 716, 20], [69, 89, 73], { k: 27 }), egg('bib', 'chest', [0, 657, 37], [89, 67, 76], { k: 26 }), egg('point', 'chest', [0, 628, 78], [47, 57, 30], { k: 25 })],
    long: (p) => p[1] > 744 ? 56 : 78, lift: 8, wide: 6.2, sweep: 0.08, tufts: tufts(2), tail: { len: 48, wide: 11, open: 0.74 } }
];

export const shag = {
  n: 630, match: true, plain: true, loose: 0.56,
  // Wet locks hang well below their roots. Leave the light belly to the
  // short coat so dark tips from the flank do not break up the bib.
  where: (bone, p, fur) => fur > 0.4 && p[1] < 754 && !/fing|toe/.test(bone)
    && !(/hips|spine|chest/.test(bone) && p[2] > 22 && Math.abs(p[0]) < 58),
  tight: (bone) => /arm|fore|tail/.test(bone) ? 0.65 : 1,
  size: (a, bone, p) => {
    if (/foot|hand/.test(bone)) return [0.6, 0.85, 0.9];
    // On the pale belly leave the short coat exposed.
    if (/hips|spine|chest/.test(bone) && p[2] > ages[a].J.spine[2]) return [0.46, 0.56, 0.4];
    return [1, 1, 1];
  },
  ages: [{ len: 21, wide: 5, lift: 0.38, hang: 0.07 }, { len: 26, wide: 5, lift: 0.42, hang: 0.06 }, { len: 43, wide: 6.2, lift: 0.44, hang: 0.08 }]
};
