// The priest of Fjell: the porter's head with red-brown hair and beard, in the knitter's fur, cape and coat (her body sheet) of undyed wool, with her long woven band as his stole.
import { calmShawl } from './fjell-herder.mjs';
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { SHEET as PORTER } from './porter.mjs';
import { refit } from './refit.mjs';
import { relative } from './relative.mjs';

const SIZE = 1.13, BODY = refit(KNITTER.body, { size: SIZE, without: ['band', 'rings', 'discs'], change: (b) => { b.garments.collar.half = 29; b.garments.collar.within = 42; calmShawl(b);
  b.dresses = { 'fjell-priest-wool': { cape: [.50, .45, .39], shawl: [.50, .45, .39], coat: [.50, .45, .39] } };
} });
export const SHEET = relative(PORTER, { eye: KNITTER.at[1] * SIZE + 0.01, size: 0.93, body: BODY, drawing: 'scripts/people/work/fjell-priest-head.png' });
