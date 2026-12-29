// Other people out of a finished one, without a new bake: name → { from, height, face, look }. They share its geometry file and head pictures.
// height: metres (within about 8 % of the first one, else heads look wrong); face: shares of the movements that stay on for ever, e.g. { frown: 0.15, smile: -0.1 };
// look: changes to the look in people.mjs: iris, tint, base, hairTone, and dress = picture made by `dye.py <from> as <dress>` or children.py;
//   for another skin or dark hair also skinTone and ground: factors on the painted skin and on the painted hair line and brows.

import { KAMBARI } from './kambari.js';

const lin = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), BASE = lin('#dd9c7e'); // skin of boy and girl
const child = (from, dress, height, base, face, look) => ({ from, height, face, look: { dress, base, skinTone: lin(base).map((x, i) => x / BASE[i]), ...look } });

/** @type {Record<string, { from: string, height?: number, style?: string, face?: Record<string, number>, look?: object }>} */
export const VARIANTS = {
  // the children of the other peoples; clothes: scripts/people/children.py
  'fjell-boy': child('boy', 'fjell-boy', 1.28, '#e4a78a', { smile: 0.1 }, { hairTone: [1.45, 1.22, 0.9], ground: [1.4, 1.2, 0.9], iris: ['#4a7391', '#6f8290', 0.5] }),
  'fjell-girl': child('girl', 'fjell-girl', 1.23, '#e4a78a', { up: 0.08 }, { hairTone: [0.72, 0.95, 0.85], ground: [0.85, 1.05, 1], iris: ['#4f7f74', '#6f8290', 0.5] }),
  'seidin-boy': child('boy', 'seidin-boy', 1.19, '#dca684', { up: 0.1 }, { hairTone: [0.17, 0.18, 0.25], ground: [0.2, 0.21, 0.28], iris: ['#4a2c18', '#6f8290', 0.5] }),
  'seidin-girl': child('girl', 'seidin-girl', 1.16, '#e0a988', { smile: 0.08 }, { hairTone: [0.1, 0.16, 0.3], ground: [0.16, 0.24, 0.38], iris: ['#4a2a18', '#6f8290', 0.5] }),
  'ash-boy': child('boy', 'ash-boy', 1.23, '#a9663f', { smile: 0.12, up: 0.05 }, { hairTone: [0.26, 0.22, 0.23], ground: [0.27, 0.23, 0.24], iris: ['#5a3413', '#6f8290', 0.5], pale: 0.2 }),
  'ash-girl': child('girl', 'ash-girl', 1.18, '#a9663f', { up: 0.1, smile: 0.05 }, { hairTone: [0.17, 0.21, 0.27], ground: [0.22, 0.27, 0.33], iris: ['#5f3c17', '#6f8290', 0.5], pale: 0.2 })
};

// Face and brow multipliers are relative to the paintings, not to the lighting.
// One row per citizen keeps the same complexion in both levels and in the far bake.
for (const [dress, [from, , stage, height, base, hair, , style]] of Object.entries(KAMBARI)) {
  VARIANTS[dress] = { from, height, style, face: stage === 'child' ? { smile: 0.1 } : { up: 0.05 },
    look: { dress, base, hair, pale: 0.025, keepHair: true, coldHair: [0.72, 0.68, 0.73], plaitTint: '.013,.008,.009', iris: ['#482518', '#674334', 0.46] } };
}
