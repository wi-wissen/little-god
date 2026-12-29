// The priestess of the Ash people: the landlady's head with darker skin and black hair, in poncho, mantle and robe with steps (the stargazer's body sheet) with ochre and light cloth.
import { SHEET as STARGAZER } from './ash-stargazer.mjs';
import { SHEET as LANDLADY } from './landlady.mjs';
import { refit } from './refit.mjs';
import { relative } from './relative.mjs';

const SIZE = 0.97, BODY = refit(STARGAZER.body, { size: SIZE, without: ['sphere', 'sticks', 'feathers', 'drops', 'pouch'], change: (b) => { const w = b.garments.wear; w.layer = w.layer.filter((l) => l.part !== 'fall'); b.flat = { ...b.flat, boots: [.17, .10, .065] };
  b.dresses = { 'ash-priestess-ochre': { skirt: [.33, .12, .09], mantle: [.50, .24, .10], sleeves: [.46, .27, .11] } };
} });
export const SHEET = relative(LANDLADY, { eye: STARGAZER.at[1] * SIZE, size: 0.95, ahead: 0.012, body: BODY, drawing: 'scripts/people/work/ash-priestess-head.png', change: (s) => { for (const [q, y] of [['front', 735], ['three', 735], ['side', 735], ['back', 735]]) { const v = s.views[q]; v.cover = [...(v.cover ?? []), [[0, y], [899, y], [899, 799], [0, 799]]]; } // no ruffle of the landlady on her neck
  s.outlines[0].line = s.outlines[0].line.map(([x, y]) => [x * 1.03, y]); } });
