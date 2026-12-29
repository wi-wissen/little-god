// The old spinner of Lindra: the knitter's head with cream hair and without her braids, in the landlady's dress (her body sheet) dyed blue and ochre.
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { SHEET as LANDLADY } from './landlady.mjs';
import { refit } from './refit.mjs';
import { bulge, noBraids, relative } from './relative.mjs';

const SIZE = 0.95, BODY = refit(LANDLADY.body, { size: SIZE, change: (b) => {
  // a woollen shoulder cloth: the drawn head has no bare shoulders
  delete b.jewel; b.garments.collar.front = 114; b.garments.collar.back = 108; b.boxes.shawl = [1620, 1826, 420, 210]; b.flat = { ...b.flat, shawl: [.40, .15, .13] }; b.cold = { ...b.cold, shawl: [.085, .10, .19] };
  b.garments.wear = { ...b.garments.wear, layer: [{ part: 'shawl', box: 'shawl', span: [-180, 180], top: [[0, 118], [50, 104], [90, 98], [130, 98], [180, 101]], hem: [[0, 178], [40, 166], [90, 156], [180, 176]], half: [[97, 22], [101, 25], [105, 32], [111, 50], [118, 60], [128, 65], [140, 69], [160, 72], [178, 70]], back: [[104, 716], [114, 707], [125, 703], [150, 701], [178, 704]], front: [[104, 764], [114, 770], [125, 781], [140, 793], [155, 800], [178, 801]], off: 0.008, folds: 0.007, count: 10, arm: 0.85, reach: [0.12, 0.2], cols: 110, rows: 18 }] };
  b.dresses = { 'lindra-spinner-blue': { skirt: [.11, .135, .18], bodice: [.40, .23, .09], bodiceBack: [.40, .23, .09], cord: [.62, .52, .38] } };
} });
export const SHEET = relative(KNITTER, { eye: LANDLADY.at[1] * SIZE, size: 0.97, ahead: -0.004, body: BODY, drawing: 'scripts/people/work/lindra-spinner-head.png', change: (s) => { noBraids(s); bulge(s, s.at[1] - 0.04, 0.02, -0.004); s.outlines[0].line = s.outlines[0].line.map(([x, y]) => [x * 1.035, y]); } });
