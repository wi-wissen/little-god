// The old flower seller of Seidin: the knitter's head with iron grey hair and without her braids, in the robe with waves (the calligrapher's body sheet), sash and hanging cloth dyed dark green.
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { refit, underCollar } from './refit.mjs';
import { bulge, noBraids, relative } from './relative.mjs';
import { SHEET as CALLIGRAPHER } from './seidin-calligrapher.mjs';

const SIZE = 0.875, BODY = refit(CALLIGRAPHER.body, { size: SIZE, without: ['band', 'sticks', 'drops', 'pouch'], change: (b) => {
  underCollar(b, { open: 20, yoke: 0.026, wide: [0.062, 0.066, 0.079, 0.098], back: [-0.022, -0.030, -0.037, -0.045], front: [0.110, 0.111, 0.118, 0.129] }); // her neck is broader than his
  b.dresses = { 'seidin-flowerwife-green': { sash: [.10, .145, .12], band: [.10, .145, .12], knot: [.10, .145, .12], stole: [.13, .175, .15] } };
} });
export const SHEET = relative(KNITTER, { eye: CALLIGRAPHER.at[1] * SIZE, size: 0.93, ahead: 0.012, body: BODY, drawing: 'scripts/people/work/seidin-flowerwife-head.png', change: (s) => { noBraids(s); bulge(s, s.at[1] - 0.045, 0.02, -0.008); s.outlines[0].line = s.outlines[0].line.map(([x, y]) => [x * 0.97, y]); } });
