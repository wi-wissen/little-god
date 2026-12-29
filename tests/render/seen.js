// Colours as people with red-green blindness see them: Machado, Oliveira, Fernandes 2009, full strength.
const EYES = {
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
};
const linear = (h) => [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
function lab(c) {
  const [r, g, b] = c.map((v) => Math.max(0, v)), f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
/** Distance of two colours '#rrggbb' in Lab for the eye that tells them apart worst; from 25 on they are safely different. */
export const apart = (a, b) => Math.min(...Object.values(EYES).map((m) => { const [p, q] = [a, b].map((h) => lab(m.map((row) => row.reduce((s, v, i) => s + v * linear(h)[i], 0)))); return Math.hypot(...p.map((v, k) => v - q[k])); }));
