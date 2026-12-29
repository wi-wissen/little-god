import { abs, cos, grid, max, PALE, PI, round, sin, WOOD } from './kit.js';

/**
 * Hull with planks, inside and rail. o: L length, W half width, D depth below the water, F freeboard in the middle, bow and stern: how
 * much the ends rise. paint: colours of the top planks. evil(t, v) moves a place t (-1 stern … 1 bow).
 */
export function hull(b, { L, W, D, F, bow, stern, nz = 8, paint, deck, evil }) {
  const wide = (t) => W * (1 - abs(t) ** (t > 0 ? 2.2 : 2.8)) ** 0.8 + 0.02, top = (t) => F + (t > 0 ? bow * t ** 2.6 : stern * t ** 3 * -1), keel = (t) => -D + (D + F * 0.55) * abs(t) ** 5;
  const at = (t, a, k = 1, lift = 0) => { const s = Math.sign(a), q = abs(a), w = wide(t) * k; return [s * w * sin(q * PI / 2) ** 0.75, keel(t) + lift + (top(t) - keel(t) - lift) * (1 - cos(q * PI / 2)) ** 0.85, t * L / 2 * (0.93 + 0.07 * q) * (k < 1 ? 0.97 : 1)]; };
  const e = { evil: evil && ((v) => evil(v.z / (L / 2), v)) }, A = [-1, -0.78, -0.45, 0, 0.45, 0.78, 1];
  b.add('detail', grid(6, nz, (u, v) => { const p = at(v * 2 - 1, A[round(u * 6)]); return [...p, p[2], u * 5]; }), WOOD, undefined, undefined, 1, { grain: true, uv: true, ...e, to: [paint, (v) => (v.y > top(v.z / (L / 2)) - (D + F) * 0.22 ? 1 : 0)] });
  if (!deck) b.add('detail', grid(4, nz, (u, v) => { const p = at((v * 2 - 1) * 0.97, u * 2 - 1, 0.93, D * 0.28); p[1] = max(p[1], 0.05); return [...p, p[2], u * 5]; }, true), PALE, undefined, undefined, 1, { grain: true, uv: true, ...e, tone: (v) => (v.y < 0.1 ? 0.8 : 1) });
  for (const s of [-1, 1]) b.add('detail', grid(1, nz, (u, v) => { const t = v * 2 - 1, p = at(t, s); return [p[0] + s * (u ? 0.05 : -0.09) * (W ** 0.5), p[1] + 0.03, p[2], p[2], u]; }), PALE, undefined, undefined, 1, { grain: true, uv: true, ...e });
  return { wide, top, at, e };
}
