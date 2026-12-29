// The boy of Lindra, about nine. No sheet of his own: the head is Mira's with 9 with short hair (cut-head.py boy), the body sheet is put together from her sleeves and boots and Bero's patched breeches (cut-boy.py).
import { SHEET as MIRA } from './mira-9.mjs';
import { INSIDE } from './head.mjs';
import { relative } from './relative.mjs';

const SIZE = 0.9323, M = MIRA.body, G = M.garments, K = M.k * SIZE, F = M.front, S = M.side, R = M.rear, mirror = (l, c) => l.map(([x, y]) => [2 * c - x, y]), both = (l, c) => [l, mirror(l, c)];
const SEEN = {
  front: { ...pick('front'), bodice: [[[131, 279], [145, 281], [160, 277], [168, 273], [170, 290], [168, 316], [131, 318]]], tunic: [[[131, 362], [131, 345], [133, 345], [136, 362], [141, 370], [141, 396], [161, 396], [161, 344], [169, 348], [176, 364], [182, 392], [187, 431], [83, 431], [87, 396], [92, 372], [97, 364]]],
    trousers: both([[86, 445], [131, 443], [130, 470], [128, 500], [128, 540], [124, 556], [88, 554], [86, 540], [87, 500]], F), stockings: both([[92, 572], [114, 572], [111, 588], [92, 588]], F) },
  side: { ...pick('side'), tunic: [[[441, 364], [454, 364], [458, 395], [455, 430], [437, 430], [440, 412], [436, 392], [430, 376]], [[402, 436], [402, 431], [369, 430], [372, 396], [380, 382], [396, 376], [400, 400], [403, 428]]],
    trousers: [[[378, 446], [434, 446], [431, 480], [424, 500], [422, 540], [420, 554], [378, 554], [374, 530], [373, 490]]], stockings: [[[386, 572], [414, 572], [413, 588], [387, 588]]] },
  back: { ...pick('back'), tunic: [[[646, 342], [670, 342], [672, 366], [690, 376], [718, 370], [724, 392], [727, 430], [623, 430], [627, 392], [638, 358]]], trousers: both([[628, 445], [672, 443], [670, 500], [668, 552], [634, 552], [628, 520]], R), stockings: both([[632, 572], [657, 572], [655, 588], [632, 588]], R) }
};
function pick(v) { const { sleeves, boots, bodiceBack = [] } = M.seen[v]; return { sleeves, boots, bodiceBack, scarf: v === 'back' ? [[[640, 240], [650, 236], [664, 235], [690, 235], [703, 232], [716, 240], [720, 250], [718, 256], [700, 266], [675, 272], [650, 270], [632, 256], [630, 248]]] : M.seen[v].scarf, ends: M.seen[v].ends ?? [] }; }

const HULL = { half: [[333, 33.5], [350, 37.5], [390, 43], [430, 48], [480, 50], [540, 48.5], [555, 47], [570, 43]], back: [[333, 391], [350, 387], [390, 382], [434, 376], [470, 371], [540, 372], [556, 375], [570, 379]], front: [[333, 449], [360, 451], [400, 448], [434, 441], [470, 434], [500, 426], [540, 424], [556, 422], [570, 418]] };
const BODY = {
  ...M, drawing: 'scripts/people/work/boy-body.png', k: K, middle: M.middle * SIZE, views: M.views.map((v) => ({ ...v, k: K })), patch: { tunic: 0.5, bodice: 0.5, bodiceBack: 0.5, trousers: 0.4, sleeves: 0.4 }, rough: 0.5, silver: { tunic: [-0.02, 0.14] }, bare: { tunic: [10, -1, -0.5] },
  few: { scarf: 3600, ends: 500, kilt: 2600, blouse: 1500, trousers: 3600, leather: 700, bodice: 2600 },
  garments: {
    waist: 333, arm: G.arm, forearm: [[0, 14.5], [0.2, 13.8], [0.5, 11.6], [0.8, 8.8], [1, 7.6]], sleeve: { ...G.sleeve, from: -0.26, shape: [[-0.26, 8.5, 13, 0], [-0.12, 11, 16, 0], ...G.sleeve.shape.slice(2)] }, boot: G.boot, hull: { from: 333, to: 566, ...HULL },
    bodice: G.bodice, collar: { ...G.collar, front: 240, back: 226, within: 19 },
    stocking: [[546, 31, 11.5, 400, 15], [568, 31, 10.5, 399, 14], [594, 33, 10.5, 399.5, 14.5]],
    wear: {
      // a short kerchief, knotted in front
      scarf: { rolls: [{ half: 43, y: [262, 247, 254], z: [449, 375], thick: 7.5, high: 9 }, { half: 35, x: 1, y: [250, 236, 240], z: [442, 379], thick: 7, high: 9.5, turn: 2 }, { half: 26, y: [240, 224, 227], z: [434, 382], thick: 6, high: 9, turn: 1 }],
        ends: [{ line: [[132, 264], [127, 276], [121, 292]], wide: [9, 15, 13], off: 0.019, box: 'endF' }, { line: [[137, 264], [143, 277], [148, 289]], wide: [9, 14, 12], off: 0.022, box: 'endB' }] },
      trousers: { from: 338, to: 570, outer: HULL.half, inner: [[400, 0.3], [434, 0.8], [470, 2], [540, 3], [556, 6], [570, 13]], back: HULL.back, front: HULL.front, crotch: [392, 436], blouse: 0.005, kind: 'linen' },
      peplum: { from: 330, to: 433, box: 'tunic', dye: 'tunic', off: 0.005, half: [[330, 32.5], [340, 34.5], [346, 38], [360, 42.5], [380, 47], [400, 50.5], [434, 55]], back: [[330, 392], [340, 390], [346, 387], [360, 382], [380, 377], [400, 369], [434, 361]], front: [[330, 448], [340, 450], [346, 453], [360, 456], [380, 458.5], [400, 459], [434, 458]] },
      belt: { y: 334, wide: 9, off: 0.0125, thick: 0.004, box: 'band', dye: 'band', buckle: [F, 12, 11], kind: 'leather' }
    }
  },
  boxes: { tunic: [4, 4, 2040, 560], bodice: [4, 572, 700, 700], bodiceBack: [712, 572, 700, 700], scarf: [1420, 572, 600, 180], endF: [1420, 760, 180, 180], endB: [1608, 760, 180, 180], blouse: [1796, 760, 240, 90], ruffle: [1796, 858, 240, 40], band: [1420, 948, 600, 60], sleeveL: [1420, 1016, 300, 300], sleeveR: [1728, 1016, 300, 300], cuffL: [1420, 1324, 300, 90], cuffR: [1728, 1324, 300, 90],
    trousersL: [4, 1280, 560, 560], trousersR: [572, 1280, 560, 560], stockingL: [4, 1848, 300, 190], stockingR: [312, 1848, 300, 190], bootL: [1140, 1424, 260, 200], bootR: [1408, 1424, 260, 200], shaftL: [1676, 1424, 180, 200], shaftR: [1864, 1424, 180, 200], soles: [1140, 1632, 240, 40], lace: [1388, 1632, 120, 40], metal: [1516, 1632, 60, 40], buttons: [1584, 1632, 60, 40] },
  cold: { tunic: [.12, .15, .25], bodice: [.12, .15, .25], bodiceBack: [.12, .15, .25], sleeves: [.30, .32, .38], blouse: [.30, .32, .38], ruffle: [.30, .32, .38], scarf: [.24, .07, .10], ends: [.24, .07, .10], band: [.13, .11, .11], trousers: [.15, .14, .165], stockings: [.15, .15, .18], boots: [.17, .135, .125], soles: [.09, .08, .07], lace: [.12, .10, .09], metal: [.62, .62, .66] },
  flat: { band: [.34, .21, .135], metal: [.70, .52, .26] },
  round: { tunic: 0.03, trousers: 0.02, scarf: 0.03 }, fringe: {}, flatter: { tunic: .3, trousers: .3, scarf: .3, ends: .3 }, seen: SEEN
};
delete BODY.even;

export const SHEET = relative(MIRA, { eye: MIRA.at[1] * SIZE, size: SIZE, body: BODY, drawing: 'scripts/people/work/boy-head.png', change: (s) => {
  // his ears show: the form of the base ear inside the drawn outline
  const out = [[628, .0725], [621, .080], [612, .0885], [598, .1015], [570, .112], [535, .114], [505, .112], [488, .106]].map(([y, x]) => [s.F(y), x * SIZE]);
  s.inside = INSIDE; s.ear = { y: [s.Y(628), s.Y(500)], z: [s.Z(405), s.Z(520)], x: 0.114 * SIZE, wide: 0.029, soft: 0.003, exact: true, ring: 6, root: [[s.F(640), .0650], [s.F(622), .0672], [s.F(600), .0725], [s.F(575), .0768]], out };
  s.eye.lash = 0.002;
  s.hair.low = s.F(676); s.hair.loops = 26; const V = s.views; V.back = { ...V.back, skin: [[[250, 636], [330, 646], [452, 656], [574, 646], [654, 636], [654, 800], [250, 800]]], cover: [[[246, 634], [330, 644], [452, 654], [574, 644], [658, 634], [658, 800], [246, 800]]] };
  // bare nape below the hair
  V.side = { ...V.side, skin: [...V.side.skin, [[340, 668], [375, 650], [408, 632], [545, 640], [545, 800], [340, 800]]], cover: [...V.side.cover, [[336, 668], [373, 648], [408, 632], [548, 638], [548, 800], [336, 800]]] };
} });
