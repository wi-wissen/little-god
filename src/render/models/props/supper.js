// What stands beside the long table in the first night of land 1 (docs/kampagne/heimkehr/v2): a dish for the creature and the basket for the crossing.

import { ball, CREAM, disc, GLAZE, lathe, limb, make, PI, RED, ROPE, sin } from './kit.js';

/** A small dish for a large animal, 1.1 m, full to the rim */
export const relic_dish = () => make(545, { fin: GLAZE, k: 0.8 }, (b) => {
  b.add('detail', lathe([[0.3, 0], [0.34, 0.06], [0.5, 0.2], [0.56, 0.34], [0.5, 0.35], [0.42, 0.24]], 14), ['#f2e2c2']);
  b.add('detail', lathe([[0.5, 0.215], [0.545, 0.3], [0.55, 0.3], [0.51, 0.21]], 14), ['#c4643a']);
  b.add('shine', disc(14), ['#d98a3c'], [0, 0.29, 0], [-PI / 2, 0, 0], 0.48);
  for (let i = 0; i < 6; i++) b.add('detail', ball(6, 3), i % 2 ? ['#ff7a35'] : ['#f4e3b8'], [sin(i * 1.05) * 0.27, 0.3, sin(i * 1.05 + 1.57) * 0.27], [0, i, 0], [0.1, 0.05, 0.1]);
});
/** The basket for the crossing, 1.3 m: a lid, a rope around it, a tag */
export const relic_ration = () => make(546, { k: 0.8 }, (b) => {
  const weave = (v) => 0.82 + 0.2 * Math.abs(sin(v.y * 22 + Math.atan2(v.x, v.z) * 9));
  b.add('detail', lathe([[0, 0.02], [0.46, 0.02], [0.62, 0.72], [0.58, 0.74]], 12), ['#d2a055'], undefined, undefined, 1, { tone: weave });
  b.add('detail', lathe([[0.66, 0.7], [0.66, 0.8], [0.3, 0.95], [0, 0.98]], 12), ['#b9823c'], undefined, undefined, 1, { tone: weave });
  for (const a of [0, PI / 2]) b.at([0, 0, 0], a, () => b.add('detail', limb([[-0.66, 0.3, 0], [-0.69, 0.76, 0], [-0.3, 1.0, 0], [0.3, 1.0, 0], [0.69, 0.76, 0], [0.66, 0.3, 0]], 0.026, 10, 4), ROPE));
  for (const s of [-1, 1]) b.add('detail', limb([[0, 1.0, 0], [s * 0.17, 1.12, 0.04], [s * 0.2, 1.0, 0.08], [0, 1.0, 0]], 0.022, 6, 4), RED);
  b.wood(0.34, 0.22, 0.03, [0.2, 0.9, 0.42], [-0.7, 0.2, 0], CREAM);
});
