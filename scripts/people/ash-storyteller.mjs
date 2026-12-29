// The old storyteller of the Ash people: the knitter's head with dark grey hair and without her braids, in poncho, mantle and robe with steps (the stargazer's body sheet), without his necklace, sphere, scrolls and feathers.
import { SHEET as STARGAZER } from './ash-stargazer.mjs';
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { refit } from './refit.mjs';
import { bulge, noBraids, relative } from './relative.mjs';

const SIZE = 0.93, BODY = refit(STARGAZER.body, { size: SIZE, without: ['necklace', 'sphere', 'sticks', 'feathers', 'drops', 'pouch'], change: (b) => {
  const g = b.garments; g.wear.layer = g.wear.layer.filter((l) => l.part !== 'fall');
  b.flat = { ...b.flat, boots: [.17, .10, .065], collarBand: [.40, .17, .085] }; // his laced straps smear on her shorter feet
  // a low scarf in the red of the steps: it fills his wide neckline
  const z = (l) => l.map(([y, m]) => [y, b.side + m / b.k]); g.wear.layer.push({ part: 'neckband', dye: 'collarBand', box: 'collarBand', span: [-180, 180], top: [[0, 147], [40, 146], [80, 143], [180, 139]], hem: [[0, 212], [40, 202], [70, 180], [180, 166]], half: [[130, 0.064], [142, 0.072], [152, 0.095], [162, 0.112], [192, 0.125], [212, 0.132]].map(([y, m]) => [y, m / b.k]), back: z([[130, -0.018], [148, -0.026], [162, -0.036], [192, -0.05]]), front: z([[130, 0.106], [148, 0.103], [162, 0.107], [176, 0.121], [192, 0.133], [212, 0.139]]), off: 0.003, folds: 0.005, count: 7, cols: 70, rows: 10 });
} });
export const SHEET = relative(KNITTER, { eye: STARGAZER.at[1] * SIZE, size: 0.95, ahead: 0.01, body: BODY, drawing: 'scripts/people/work/ash-storyteller-head.png', change: (s) => { noBraids(s); bulge(s, s.at[1] - 0.042, 0.016, 0.004); s.outlines[0].line = s.outlines[0].line.map(([x, y]) => [x * 1.05, y]); } });
