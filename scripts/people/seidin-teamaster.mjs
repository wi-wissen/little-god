// The old tea master of Seidin: the elder's head, smaller, in the calligrapher's robe with waves (his body sheet), without brushes, hair pin and earrings.
import { SHEET as ELDER } from './elder.mjs';
import { refit } from './refit.mjs';
import { relative } from './relative.mjs';
import { SHEET as CALLIGRAPHER } from './seidin-calligrapher.mjs';

const SIZE = 0.93, BODY = refit(CALLIGRAPHER.body, { size: SIZE, without: ['band', 'sticks', 'drops', 'pouch'], change: (b) => {
  const g = b.garments, z = (m) => b.side + m / b.k, layers = [g.wear.layer].flat(), [vest] = layers; g.collar.half = 24; g.collar.within = 34; vest.off = 0.017;
  // a closed under collar: his neck is broader than the calligrapher's
  g.wear.layer = [...layers, { part: 'neckband', dye: 'collarBand', box: 'collarBand', span: [-180, 180], top: [[0, 108], [60, 100], [180, 90]], hem: [[0, 124], [60, 118], [180, 112]], half: [[90, 0.063], [100, 0.066], [124, 0.080]].map(([y, m]) => [y, m / b.k]), back: [[90, z(-0.026)], [112, z(-0.045)]], front: [[90, z(0.092)], [108, z(0.098)], [124, z(0.108)]], off: 0, folds: 0.001, cols: 60, rows: 6 }];
} });
export const SHEET = relative(ELDER, { eye: CALLIGRAPHER.at[1] * SIZE - 0.012, size: 0.9, ahead: -0.004, body: BODY });
