// A woman of Fjell of 24 years: head of her own (women-heads.mjs), thick copper hair in a plait over her right shoulder. Cape, shawl and coat of the knitter without the fur in grey wool with knots, a wound collar of the same wool.
import { calmShawl } from './fjell-herder.mjs';
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { refit } from './refit.mjs';
import { curve } from './sculpt.mjs';
import { onHead, womanHead } from './women-heads.mjs';

const NAME = 'fjell-singer', SIZE = 1.065, EYE = 1.546, MID = 0.024; let WAY;
const BODY = refit(KNITTER.body, { size: SIZE, without: ['fur', 'rings', 'discs', 'cloak'], change: (b) => {
  const g = b.garments, w = g.wear, h = onHead(b, EYE, MID, NAME), n = (v) => v * h.k; calmShawl(b); for (const l of w.layer) { if (l.part === 'cape') Object.assign(l, { top: [[0, 146], [14, 134], [30, 114], [60, 103], [180, 99]], half: [[96, 24], [102, 33], [109, 44], ...l.half], back: [[96, 710], [106, 703], ...l.back], front: [[96, 738], [106, 745], ...l.front] }); if (l.part === 'bib') l.top = [[0, 122], [16, 114], [30, 107], [52, 104]]; } g.collar.half = 20; g.collar.within = 36;
  w.scarf = { rolls: [{ half: n(228), y: [h.y(824), h.y(770), h.y(742)], z: [h.z(800), h.z(405)], thick: n(33), high: n(46), lean: 0.005 }, { half: n(176), y: [h.y(780), h.y(722), h.y(700)], z: [h.z(762), h.z(438)], thick: n(29), high: n(44), turn: 2, lean: -0.004 }, { half: n(128), y: [h.y(742), h.y(686), h.y(672)], z: [h.z(728), h.z(468)], thick: n(22), high: n(38), turn: 1 }] };
  b.boxes.scarf = b.boxes.fur; delete b.boxes.fur; b.cold = { ...b.cold, scarf: [.055, .065, .14] }; b.round = { ...b.round, scarf: 0.02 }; b.flatter = { ...b.flatter, scarf: 0.12 }; b.few = { ...b.few, scarf: 3400, braid: 4200 };
  b.near = { scarf: { front: [[[380, 706], [450, 740], [498, 795], [530, 704], [537, 650], [590, 655], [612, 682], [616, 704], [648, 734], [716, 795], [385, 795]]], side: [[[370, 795], [402, 757], [432, 747], [444, 724], [500, 742], [600, 738], [672, 795]]], three: [[[510, 670], [550, 677], [578, 712], [588, 752], [642, 795], [545, 795]], [[434, 706], [474, 744], [522, 795], [442, 795], [424, 745]]], back: [[[205, 795], [262, 728], [285, 703], [303, 663], [408, 668], [418, 722], [436, 795]], [[584, 795], [593, 700], [588, 658], [628, 658], [647, 682], [647, 712], [686, 742], [735, 795]]] } };
  b.coldFrom = { ...b.coldFrom, scarf: b.coldFrom.cape }; b.silver = { ...b.silver, scarf: [.10, .20] };
  b.ends = ['fringe']; b.flat = { ...b.flat, collarBand: [.24, .23, .215], fringe: [.50, .43, .35] };
  const grey = [.43, .41, .385]; b.dresses = { 'fjell-singer-grey': { cape: grey, shawl: [.40, .38, .355], coat: [.33, .27, .21], skirt: [.27, .22, .175], sleeves: [.43, .36, .28], shirt: [.30, .28, .26], stole: [.47, .40, .32] } };
  // from the nape over her right shoulder down to the breast
  WAY = curve([[58, 600, 432], [98, 628, 440], [138, 652, 480], [160, 672, 560], [166, 700, 650], [158, 745, 745], [148, 800, 818], [142, 870, 850], [140, 950, 862], [138, 1040, 868], [136, 1130, 870]].map(h.m), 6);
} });
export const SHEET = womanHead(NAME, { body: BODY, eye: EYE, mid: MID, lash: 0.0034, change: (s) => { s.hair.braid = { sides: [-1], way: WAY, wide: 0.032, tie: 0.84, turns: 2.6 }; s.hair.tendrils = [{ view: 'side', w: 10, only: 'braid', line: [[553, 616], [618, 644], [677, 693], [728, 735]] }]; } });
