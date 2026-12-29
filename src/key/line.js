// The line between good and evil, one for the whole appearance: start screen, website, windows. The same path as in scene.css.
export const PATH = 'M24 0C46 40 44 84 26 120S4 196 16 240 42 312 34 360 6 440 24 480', WIDE = 48, HIGH = 480;
/** Points of the curves: [x, y] × 4 */
const CURVES = [[24, 0, 46, 40, 44, 84, 26, 120], [26, 120, 8, 156, 4, 196, 16, 240], [16, 240, 28, 284, 42, 312, 34, 360], [34, 360, 26, 408, 6, 440, 24, 480]];
const at = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
/** n places evenly from top to bottom: how far the line lies to the right of its middle, in shares of the height */
export function wave(n) {
  const fine = CURVES.flatMap(([ax, ay, bx, by, cx, cy, dx, dy]) => Array.from({ length: 40 }, (_, i) => [at(ax, bx, cx, dx, i / 40), at(ay, by, cy, dy, i / 40)])).concat([[24, 480]]);
  return Float32Array.from({ length: n }, (_, i) => {
    const y = (i / (n - 1)) * HIGH, k = Math.max(1, fine.findIndex((p) => p[1] >= y)), [x0, y0] = fine[k - 1], [x1, y1] = fine[k];
    return (x0 + ((x1 - x0) * (y - y0)) / (y1 - y0 || 1) - WIDE / 2) / HIGH;
  });
}
