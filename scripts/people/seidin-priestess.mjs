// The priestess of Seidin: the weaver's head with brown hair, in the robe with waves (the calligrapher's body sheet) dyed white and indigo with a golden sash.
import { refit, underCollar } from './refit.mjs';
import { bulge, relative } from './relative.mjs';
import { SHEET as CALLIGRAPHER } from './seidin-calligrapher.mjs';
import { SHEET as WEAVER } from './weaver.mjs';

const SIZE = 0.92, BODY = refit(CALLIGRAPHER.body, { size: SIZE, without: ['band', 'sticks', 'drops', 'pouch'], change: (b) => {
  underCollar(b, { open: 20, yoke: 0.026, wide: [0.045, 0.052, 0.072, 0.096], back: [-0.030, -0.036, -0.042, -0.049], front: [0.068, 0.080, 0.103, 0.122] });
  const blue = [.20, .25, .37], gold = [.50, .35, .13]; b.dresses = { 'seidin-priestess-indigo': { skirt: [.68, .64, .60], bell: [.70, .66, .62], sleeves: [.70, .66, .62], bodice: blue, bodiceBack: blue, stole: blue, sash: gold, band: gold, knot: gold } };
} });
export const SHEET = relative(WEAVER, { eye: CALLIGRAPHER.at[1] * SIZE, size: 0.96, ahead: 0.012, body: BODY, drawing: 'scripts/people/work/seidin-priestess-head.png', change: (s) => { bulge(s, s.at[1] - 0.035, 0.018, -0.003); s.outlines[0].line = s.outlines[0].line.map(([x, y]) => [x * 1.04, y]); } });
