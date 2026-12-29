// Half-up knot: a round ball of wound strands behind the crown, a knotted cord below it and the twisted end of that cord with a bead and a tuft, lying on the hair of the back.
import { add, caster, cross, smooth, sub, unit } from './mesh.mjs';
import { closed } from './parts-longhair.mjs';
import { curve } from './sculpt.mjs';
import { updo } from './updo.mjs';

const { abs, cos, max, min, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/**
 * @param {object} kit
 * @param {{ foot: number[], at: number[], r: [number, number], strands?: number, wind?: number, deep?: number, box?: string, dye?: string, part?: string, end: { from: number[], to: number, r?: number, turns?: number, knot?: number }, cordPart?: string }} o points of the head sheet
 * foot, at: [height in front, z of the side view] of the middle of the cord and of the ball; r: [half width, half height across the axis]; strands: lobes around it; wind: how far a strand turns on its way from the cord to the pole (radians); deep: depth of the grooves (share of r);
 * end: hanging end; from: [height, z] of its knot, to: height of the bead, r: radius of a strand, turns: windings, knot: size of the knot
 */
export function halfknot({ D, spec, name, put, sheet }, { foot, at, r: [rx, ry], strands = 9, wind = 1.5, deep = 0.13, box = 'hairBun', dye = 'bun', part = 'tress', end, cordPart = 'topcord' }) {
  const S = spec.sheet, k = S.views.front.k, P = ([y, z], x = 0) => [x * k, S.F(y), S.Z(z)], c = P(at), axis = unit(sub(c, P(foot))), E = [1, 0, 0], N = unit(cross(axis, E)), bind = () => ({ head: 1 });
  const out = (m, mid) => { let s = 0; m.p.forEach((p, i) => { const d = sub(p, mid(i)); s += m.n[i][0] * d[0] + m.n[i][1] * d[1] + m.n[i][2] * d[2]; }); if (s < 0) { m.tri = m.tri.map(([a, b, d]) => [a, d, b]); m.n = m.n.map((q) => q.map((x) => -x)); } return m; };
  const ball = sheet(strands * 5, 14, (u, v) => {
    const b = lerp(PI * 0.97, 0.02, v), a = u * 2 * PI + wind * smooth(0, 1, v) + 0.25 * sin(b * 2), lobe = abs(sin(u * strands * PI)), g = 1 - deep * (1 - lobe ** 0.6) * sin(b) ** 0.7 + 0.05 * sin(u * 4 * PI + 1) * sin(b), s = sin(b) * g;
    return add(add(add(c, E, cos(a) * s * rx * k), N, sin(a) * s * ry * k), axis, cos(b) * ry * k * 1.02);
  }, bind);
  put(part, out(ball, () => c), { box: D.boxes[box], dye, kind: 'crest' });
  if (!end) return;
  const mane = updo(S.hair, name, [0, 0, 0]), hit = mane && caster(mane.p, mane.tri), zc = S.hair.middle[2], q0 = P(end.from), { r = 6, turns = 7, knot = 15 } = end;
  const tube = (line, n, rad, o, cols = 6, ring = false) => { const T = (t) => unit(sub(line(ring ? t + 0.01 : min(1, t + 0.01)), line(ring ? t - 0.01 : max(0, t - 0.01)))); const m = out(sheet(cols, n, (u, v) => { const t = T(v), e = unit(cross(t, abs(t[0]) > 0.9 ? [0, 1, 0] : E)), f = cross(e, t), a = u * 2 * PI, w = rad(v) * k; return add(add(line(v), e, cos(a) * w), f, sin(a) * w); }, bind), (i) => line(((i / (cols + 1)) | 0) / n)); m.uv = m.uv.map(([u, v]) => [0.5 - 0.48 * cos(u * 2 * PI), v]); put(cordPart, closed(m, cols), { box: D.boxes[o.box], dye: o.dye, kind: o.kind }); };
  // way of the end over the hair
  const top = q0[1], low = S.F(end.to), way = Array.from({ length: 7 }, (_, i) => { const y = lerp(top, low, i / 6), t = hit?.([0, y, zc - 0.4], [0, 0, 1], false); return [0, y, min(i ? 1 : q0[2], (t == null ? q0[2] : zc - 0.4 + t) - 1.9 * r * k)]; });
  const line = curve(way, 4), on = (t) => { const g = min(1, max(0, t)) * (line.length - 1), j = min(line.length - 2, g | 0); return line[j].map((x, i) => lerp(x, line[j + 1][i], g - j)); }, back = unit([0, 0.25, -1]), up = [0, 1, 0], cord = { box: 'tie', dye: 'tie', kind: 'cord' };
  for (const ph of [0, PI]) tube((t) => { const a = t * turns * 2 * PI + ph; return add(add(on(t), E, cos(a) * r * k * 0.75), back, sin(a) * r * k * 0.75); }, 44, () => r, cord, 5);
  tube((t) => { const a = t * 2 * PI; return add(add(add(way[0], E, (sin(a) + 2 * sin(2 * a)) * knot * 0.42 * k), up, (cos(a) - 2 * cos(2 * a)) * knot * 0.36 * k), back, (6 - sin(3 * a) * 5) * k); }, 42, () => r * 1.05, cord, 5, true); // trefoil
  const tail = way[6], bead = (t) => add(tail, up, (6 - 20 * t) * k); tube(bead, 8, (v) => 2 + 10.5 * sin(PI * v) ** 0.6, { box: 'metal', dye: 'metal', kind: 'metal' }, 9);
  tube((t) => add(add(tail, up, (-10 - 38 * t) * k), back, -3 * t * k), 7, (v) => 1 + 10 * sin(PI * min(1, 0.12 + v * 0.88)) ** 0.8, { box: 'tassel', dye: 'tassel', kind: 'crest' }, 7);
}
