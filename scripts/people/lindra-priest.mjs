// The priest of Lindra: the carpenter's head with grey hair and beard, in the elder's cloak, cowl and robe (his body sheet) dyed cream and gold like the priestess in ensemble.webp.
import { SHEET as ELDER } from './elder.mjs';
import { SHEET as CARPENTER } from './fjell-carpenter.mjs';
import { refit } from './refit.mjs';
import { bulge, relative } from './relative.mjs';

const BODY = refit(ELDER.body, { without: ['pouch'], change: (b) => { b.garments.collar.half = 30; b.garments.collar.within = 38;
  b.dresses = { 'lindra-priest-cream': { cloak: [.70, .61, .50], cowl: [.74, .65, .53], gown: [.50, .36, .17], band: [.50, .36, .17] } };
} });
export const SHEET = relative(CARPENTER, { eye: ELDER.at[1] + 0.005, size: 0.92, ahead: -0.004, body: BODY, drawing: 'scripts/people/work/lindra-priest-head.png', change: (s) => bulge(s, s.at[1] - 0.045, 0.018, -0.006) });
