// The old herder of Fjell: the elder's head with dark grey hair (dye-head.py), the knitter's fur, cape and coat (her body sheet) for a man of 1.72 m, without her knitting and jewels.
import { SHEET as ELDER } from './elder.mjs';
import { SHEET as KNITTER } from './fjell-knitter.mjs';
import { refit } from './refit.mjs';
import { relative } from './relative.mjs';

/** The shawl begins below the cape and moves with it. */
export function calmShawl(b) { const shawl = b.garments.wear.layer.find((l) => l.part === 'shawl'); Object.assign(shawl, { arm: 0.85, span: [98, 262], reach: [0.08, 0.2], top: [[0, 215], [180, 215]], half: [[215, 95], [262, 93], [300, 87], [335, 80]], back: [[215, 685], [262, 668], [300, 660], [335, 655]] }); }
const SIZE = 1.10, BODY = refit(KNITTER.body, { size: SIZE, without: ['band', 'stole', 'rings', 'discs'], change: (b) => { b.garments.collar.half = 24; b.garments.collar.within = 38; calmShawl(b); } }); // a man's neck
export const SHEET = relative(ELDER, { eye: KNITTER.at[1] * SIZE, size: 0.98, body: BODY, drawing: 'scripts/people/work/fjell-herder-head.png' });
