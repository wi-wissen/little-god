// Collar of a crossed robe that stands around the neck: a rolled band of cloth and a narrower one inside, from the nape to the crossing before the chest. Its lines are read from the head sheet.
import { add, clamp, cross, smooth, sub, unit } from './mesh.mjs';
import { curve } from './sculpt.mjs';

const { max, min, PI, sin } = Math;

/**
 * @param {object} kit
 * @param {{ inner: number[][], outer: number[][], share?: number, off?: number, thick?: number, part?: string, box?: string, dye?: string, inBox?: string, inDye?: string, cols?: number }} o
 * inner, outer: upper and lower edge from the middle of the nape to the end in front, [x from the middle, height in front, z of the side view] in points of the head sheet; share: how much of the width the inner band takes; off: least distance to the skin
 */
export function neckband({ D, spec, parts, caster, put, sheet, skin }, { inner, outer, share = 0.32, off = 0.004, thick = 0.006, part = 'collarBand', box = 'collar', dye = 'collar', inBox = 'collarIn', inDye = 'collarIn', cols = 30 }) {
  const shirt = parts.blouse && caster(parts.blouse.p, parts.blouse.tri), inset = ([x, y, w, h]) => [x + 4, y + 4, w - 8, h * 0.7], S = spec.sheet, line = (l) => curve(l.map(([x, y, z]) => [S.X(x), S.F(y), S.Z(z)]), 8), A = line(inner), B = line(outer), pick = (l, t) => { const f = clamp(t) * (l.length - 1), j = min(l.length - 2, f | 0); return l[j].map((a, q) => a + (l[j + 1][q] - a) * (f - j)); };
  const lay = (p, more) => { const c = [0, p[1], S.Z(585)], r = sub(p, c), d = unit([r[0], 0, r[2]]), s = skin(c, d), have = Math.hypot(r[0], r[2]), q = s === null || have > s + more ? p : add(c, d, s + more), h = Math.max(...[shirt, skin].map((f) => { const t = f?.([q[0], q[1] + 0.05, q[2]], [0, -1, 0], false) ?? null; return t === null ? -1 : q[1] + 0.05 - t; })); return h + more > q[1] ? [q[0], h + more, q[2]] : q; };
  for (const s of [1, -1]) {
    const lift = s < 0 ? 0.003 : 0, band = (v0, v1, more, of, high) => {
      const at = (t, v) => { const p = pick(A, t), q = pick(B, t); return lay(p.map((a, i) => a + (q[i] - a) * v), off + more + lift * smooth(0.55, 0.9, t)); };
      const m = sheet(cols, 8, (u, w) => {
        const v = w <= 0.75 ? v0 + (v1 - v0) * w / 0.75 : v1 + (v0 - v1) * (w - 0.75) / 0.25, p = at(u, v), t = unit(sub(at(min(1, u + 0.02), v), at(max(0, u - 0.02), v))), e = unit(sub(at(u, v1), at(u, v0))), n = unit(cross(e, t)), g = w <= 0.75 ? high * (0.35 + 0.65 * sin(PI * clamp(w / 0.75)) ** 0.5) : -0.001;
        const o = add(p, n, (n[0] * p[0] + n[2] * (p[2] - S.Z(585)) > 0 ? 1 : -1) * g); return [o[0] * s, o[1], o[2]];
      }, () => ({ chest: 0.75, neck: 0.25 }), { flip: s > 0, turn: 0 });
      put(part, m, of);
    };
    band(share * 0.8, 1, 0, { box: inset(D.boxes[box]), dye, kind: 'linen' }, thick); band(0, share, 0.001, { box: inset(D.boxes[inBox]), dye: inDye, kind: 'linen' }, thick);
  }
}
