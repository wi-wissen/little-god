// Six colours that stay apart, for all ways of seeing colours, and that can be seen on the dark panels.
import { expect, it } from 'vitest';
import { BANNERS } from '../../src/net/banners.js';

const linear = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
/** Machado, Oliveira, Fernandes 2009, full strength */
const EYES = {
  usual: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const light = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function lab(c) {
  const [r, g, b] = c.map((v) => Math.max(0, v)), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(light([r, g, b])), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
it.each(Object.entries(EYES))('any two are far apart: %s', (_, m) => {
  const seen = BANNERS.map((h) => lab(m.map((row) => row.reduce((s, v, i) => s + v * linear(h)[i], 0))));
  for (let i = 0; i < seen.length; i++) for (let j = 0; j < i; j++) expect([BANNERS[i], BANNERS[j], Math.hypot(...seen[i].map((v, k) => v - seen[j][k])) > 25]).toEqual([BANNERS[i], BANNERS[j], true]);
});
it('all are seen on the dark panels', () => { for (const h of BANNERS) expect([h, (light(linear(h)) + 0.05) / (light(linear('#2b2521')) + 0.05) >= 3]).toEqual([h, true]); });
