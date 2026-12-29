// The priest of Seidin: the smith's bald head, in the calligrapher's robe with waves (his body sheet) dyed white and indigo with a golden sash, without brushes, hair pin and earrings.
import { refit, underCollar } from './refit.mjs';
import { relative } from './relative.mjs';
import { SHEET as CALLIGRAPHER } from './seidin-calligrapher.mjs';
import { SHEET as SMITH } from './smith.mjs';

const BODY = refit(CALLIGRAPHER.body, { without: ['band', 'sticks', 'drops', 'pouch'], change: (b) => {
  underCollar(b, { open: 21, yoke: 0.026, wide: [0.064, 0.070, 0.084, 0.1], back: [-0.044, -0.046, -0.048, -0.054], front: [0.094, 0.101, 0.117, 0.132] });
  const blue = [.20, .25, .37], gold = [.50, .35, .13]; b.dresses = { 'seidin-priest-indigo': { skirt: [.68, .64, .60], bell: [.70, .66, .62], sleeves: [.70, .66, .62], bodice: blue, bodiceBack: blue, stole: blue, sash: gold, band: gold, knot: gold } };
} });
export const SHEET = relative(SMITH, { eye: CALLIGRAPHER.at[1], size: 0.94, ahead: 0.002, body: BODY });
