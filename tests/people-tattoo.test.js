import { expect, it } from 'vitest';
import { settle } from '../scripts/people/parts-star.mjs';

/** An open tube along y with n sides and its picture rows. */
function tube(n, r, rows = 4) {
  const p = [], uv = [], tri = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; p.push([0.4 + Math.cos(a) * r, j * 0.03, Math.sin(a) * r]); uv.push([i / n, j / rows]); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; tri.push([a, b, b + n], [a, b + n, a + n]); }
  return { p, tri, a: { uv } };
}

it('tattoos that sank into a widened arm lie just above it again', () => {
  const m = tube(18, 0.03), arm = tube(48, 0.04);
  settle(m, arm, 0.0014);
  const inner = m.p.filter((p) => p[1] > 0.01 && p[1] < 0.11).map((p) => Math.hypot(p[0] - 0.4, p[2]));
  expect(inner.length).toBe(54);
  for (const r of inner) { expect(r).toBeGreaterThan(0.0412); expect(r).toBeLessThan(0.0415); }
});
