// The priest of the Ash people: the calligrapher's head with darker skin, in the stargazer's poncho, mantle and robe with steps (his body sheet) with ochre and light cloth, without sphere, scrolls and feathers.
import { SHEET as STARGAZER } from './ash-stargazer.mjs';
import { refit } from './refit.mjs';
import { relative } from './relative.mjs';
import { SHEET as CALLIGRAPHER } from './seidin-calligrapher.mjs';

const BODY = refit(STARGAZER.body, { size: 1.03, without: ['sphere', 'sticks', 'feathers', 'drops', 'pouch'], change: (b) => { const w = b.garments.wear; w.layer = w.layer.filter((l) => l.part !== 'fall'); b.flat = { ...b.flat, boots: [.17, .10, .065] };
  b.dresses = { 'ash-priest-ochre': { skirt: [.33, .12, .09], mantle: [.50, .24, .10], sleeves: [.46, .27, .11] } };
} });
export const SHEET = relative(CALLIGRAPHER, { eye: STARGAZER.at[1] * 1.03, size: 0.96, ahead: 0.004, body: BODY, drawing: 'scripts/people/work/ash-priest-head.png', change: (s) => { for (const [q, y] of [['three', 660], ['side', 645], ['back', 640]]) { const v = s.views[q]; v.cover = [...(v.cover ?? []), [[0, y], [899, y], [899, 799], [0, 799]]]; } } });
