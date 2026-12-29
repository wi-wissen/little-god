// Small helpers for drawings in SVG.

export const e = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
export const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const l = (d, stroke, w = 2) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const twice = (f) => f(-1) + f(1);
/** Almond eye with a lid and a light. */
export const eye = (x, y, iris, r = 3.4) => p(`M${x - r * 1.35} ${y}q${r * 1.35} ${-r * 1.5} ${r * 2.7} 0q${-r * 1.35} ${r * 1.2} ${-r * 2.7} 0z`, '#fdf6e8') + e(x, y - r * 0.12, r * 0.62, r * 0.68, iris) + e(x, y - r * 0.12, r * 0.3, r * 0.36, '#1d1512') + e(x + r * 0.25, y - r * 0.4, r * 0.17, r * 0.17, '#fff') + l(`M${x - r * 1.4} ${y}q${r * 1.4} ${-r * 1.7} ${r * 2.8} 0`, '#2a1c16', 1.3);
