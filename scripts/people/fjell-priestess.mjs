// The priestess of Fjell: the landlady's head with dark blond hair, in the knitter's fur, cape and coat (her body sheet) of undyed wool, with the long woven band as her stole.
import { calmShawl } from './fjell-herder.mjs';
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { SHEET as LANDLADY } from './landlady.mjs';
import { refit } from './refit.mjs';
import { bulge, relative } from './relative.mjs';

const SIZE = 1.06, BODY = refit(KNITTER.body, { size: SIZE, without: ['rings', 'discs'], change: (b) => { b.garments.collar.half = 19; calmShawl(b);
  b.dresses = { 'fjell-priestess-wool': { cape: [.50, .45, .39], shawl: [.50, .45, .39], coat: [.50, .45, .39] } };
} });
export const SHEET = relative(LANDLADY, { eye: KNITTER.at[1] * SIZE, size: 0.95, ahead: 0.004, body: BODY, drawing: 'scripts/people/work/fjell-priestess-head.png', change: (s) => { bulge(s, s.at[1] - 0.035, 0.018, 0.003); s.outlines[0].line = s.outlines[0].line.map(([x, y]) => [x * 0.96, y]); } });
