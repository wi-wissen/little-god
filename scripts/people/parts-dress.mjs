// Parts for dresses without a blouse: a gown with an open neckline, cloth hanging over the arms (shawl, wide sleeves), ropes, chains, beads and earrings.
// Used through BODY.extra, which garments.mjs calls with its tools after the common garments are built.
import { add, caster, clamp, clip, compact, cross, hem, smooth, sub, unit } from './mesh.mjs';
import { along, curve, table } from './sculpt.mjs';
import { updo } from './updo.mjs';

const { abs, cos, hypot, max, min, PI, sign, sin, sqrt } = Math, lerp = (a, b, t) => a + (b - a) * t;

/** Tools of one person. @param {object} g what garments.mjs hands over */
export function tailor(g) {
  const { D, G, P, W, all, parts, put, sheet, X, Y, k, limb, size } = g, head = () => ({ head: 1 });
  const bodyT = all.filter((t) => t.v.every((v) => (limb(W[v]) < 0.4 && !/shin|foot/.test(Object.keys(W[v]).join())))).map((t) => t.v), skin = caster(P, bodyT), headT = caster(P, all.filter((t) => t.v.every((v) => W[v].head > 0.5)).map((t) => t.v));
  /** Takes triangles of one colour class away again. */
  const drop = (part, dye) => { const o = parts[part]; if (!o) return; if (!dye) { delete parts[part]; return; } const keep = o.dye.map((d) => d !== dye); o.tri = o.tri.filter((_, i) => keep[i]); o.dye = o.dye.filter((_, i) => keep[i]); };

  /** Whole upper part of a dress over the drawn outline. low: lower edge (height of the sheet); front, back: half width of the opening at some heights, from the shoulder down; thick: over the skin. @returns {(p: number[]) => number} how far a place lies outside the opening */
  const gown = ({ front, back, low, thick = 0.007, bend = 0.5, smooths = 14, kind = 'wool', gap = 0 }) => {
    const tab = (l) => { const t = l.map(([y, v]) => [Y(y), v * k]).sort((a, b) => a[0] - b[0]); return (y) => (y < t[0][0] ? (y - t[0][0]) * 0.8 + t[0][1] : table(t, y)); }, f = tab(front), b = tab(back), open = (p) => { const u = smooth(-0.025, 0.025, p[2] - (g.zShoulder ?? 0)); return abs(p[0]) - lerp(b(p[1]), f(p[1]), u); };
    const m = g.fit(g.lift(g.torso(g.waist - 0.1, smooths), () => thick), 0), limit = g.G.sleeve ? bend : 0.4;
    clip(m, (p, w) => limb(w) - limit); clip(m, (p) => -open(p)); clip(m, (p) => Y(low) - p[1]); hem(m, 0.004, 0.003); compact(m);
    const top = Y(front[0][0] - 2), flat = (p, s) => { const over = max(0, (s > 0 ? 0.075 : -0.02) - p[2] * s) * 0.9, t = smooth(top - 0.05, top, p[1]); return [0.5 + (p[0] + sign(p[0]) * over * (1 - t)) / 0.5 / size, (top + 10 * k - p[1] + 0.075 - over * t) / 0.52 / size]; };
    for (const s of [1, -1]) { const c = compact({ p: m.p, n: m.n, w: m.w, a: {}, tri: m.tri.filter((t) => (t.reduce((z, v) => z + m.p[v][2], 0) / 3 > 0.012 ? 1 : -1) === s) }); if (!c.tri.length) continue; c.uv = c.p.map((p) => flat(p, s)); put('bodice', c, { box: D.boxes[s > 0 ? 'bodice' : 'bodiceBack'], kind, dye: s > 0 ? 'bodice' : 'bodiceBack' }); }
    g.shell = caster(m.p, m.tri); return (p) => open(p) - gap;
  };

  /** Middle of the drawn arm and of the real one at t (0 shoulder, 1 elbow, 2 wrist). */
  const armPoint = (s, t) => { const { a, e, u, f, lu, lf, q } = g.arms[s], [p0, p1, p2] = G.arm, d = t <= 1 ? [lerp(p0[0], p1[0], t), lerp(p0[1], p1[1], t)] : [lerp(p1[0], p2[0], t - 1), lerp(p1[1], p2[1], t - 1)]; return { real: t <= 1 ? add(a, u, t * lu) : add(e, f, (t - 1) * lf), drawn: [X(d[0]) * q, Y(d[1]), g.Z(G.sleeve.mid)] }; };
  /**
   * Cloth over an arm: a panel hangs down in front and one behind. top: way along the arm of both ends; r: half thickness over the arm at both ends, hem: line [x, y] of the lower edge in the front view, deep: how far the panels stand to the front and the back below
   * closed: the panels meet below (sleeve). fringe: { long, n }
   */
  const drape = (part, { top, r, hem: line, deep = [0.09, 0.1], back: backLine, dye, box, kind = 'wool', cols = 26, rows = 22, wave = 0.006, fringe, hang = 0.45, slant = 0, turn = 0.003, more = 0, edge }) => {
    for (const s of ['L', 'R']) {
      const q = s === 'L' ? 1 : -1, bot = (front, v) => { const p = along(front || !backLine ? line : backLine, v); return [X(p[0]) * q, Y(p[1])]; };
      /** u 0 lower edge behind .. 0.5 over the arm .. 1 lower edge in front */
      const place = (u, v) => {
        const side = u * 2 - 1, w = abs(side), front = side > 0, t = lerp(top[0], top[1], v) + slant * w * (1 - v), { real, drawn } = armPoint(s, max(-0.25, t)), R = table(r, v) + more, b = bot(front, v), C = drawn, arc = 0.24, z0 = sign(side) * R;
        const nx = G.arm[1][1] - G.arm[0][1], ny = G.arm[1][0] - G.arm[0][0], nl = hypot(nx, ny); let p; if (w < arc) { const a = w / arc * PI / 2; p = [C[0] + nx / nl * R * cos(a) * q, C[1] + ny / nl * R * cos(a), C[2] + sign(side) * R * sin(a)]; }
        else { const h = (w - arc) / (1 - arc), e = h ** 0.9; p = [lerp(C[0], b[0], e), lerp(C[1], b[1], h), C[2] + lerp(z0, sign(side) * (front ? deep[0] : deep[1]), sin(h * PI / 2))]; const fold = wave * smooth(0, 0.5, h); p[2] += fold * (sin(v * 15 + side * 2 + q) + 0.6 * sin(v * 27 - side * 3)); p[0] += fold * 0.5 * sin(v * 11 + side * 5); }
        const o = sub(real, drawn); return { p: add(p, o), q: p, h: w < arc ? 0 : (w - arc) / (1 - arc), t };
      };
      const bind = (p, u, v) => { const { h, t } = place(u, v), f = smooth(0.8, 1.15, t), low = hang * smooth(0.05, 1, h), up = smooth(0.15, -0.15, t); return { [`fore${s}`]: f * (1 - low), [`arm${s}`]: (1 - f) * (1 - low) * (1 - 0.6 * up), [`clav${s}`]: (1 - f) * (1 - low) * 0.6 * up, chest: low * 0.5, hips: low * 0.5 }; }, loose = (n) => (p, i) => n * smooth(0.05, 1, place(...uv(i)).h); let uv = () => [0.5, 0];
      const m = sheet(cols * 2, rows, (u, v) => place(u, v).p, bind, { turn, ends: edge ?? [1, 1, 1, 1], q: (u, v) => place(u, v).q, flip: q > 0 }); uv = (i) => m.uv[i]; put(part, m, { box: box[s === 'L' ? 0 : 1], kind, dye, loose: loose(0.35) });
      if (fringe) for (const u of [0, 1]) for (let i = 0; i < fringe.n; i++) { const v = (i + 0.5) / fringe.n, { p, q: qq } = place(u, v), w = 0.42 / fringe.n * hypot(...sub(place(u, 1).p, place(u, 0).p)), T = unit(sub(place(u, min(1, v + 0.02)).p, place(u, max(0, v - 0.02)).p)), b0 = bind(p, u, v), c = fringe.long * k * (1 + 0.12 * sin(i * 5)); put(part, sheet(2, 3, (a, b) => add(add(p, T, (a - 0.5) * 2 * w * (1 - 0.35 * b)), [0.004 * sin(i * 3) * b, 0.004 - c * b, (a === 0.5 ? 0.0016 : 0) + 0.003 * sin(i * 2.3 + b * 2)]), () => b0, { q: () => qq }), { box: fringe.box, kind: 'cord', dye: 'fringe', loose: () => 0.4 }); }
    }
  };

  /** Cord through points; r may be a function of its share of the length. */
  const rope = (part, pts, r, bone, { box, dye, kind = 'cord', n = 0, sides = 7, twist = 0, closed = false, q, loose } = {}) => { const c = curve(closed ? [...pts, pts[0]] : pts, 6), N = n || c.length - 1, R = typeof r === 'function' ? r : () => r, at = (v) => along(c, v); put(part, sheet(sides, N, (u, v) => { const p = at(v), d = unit(sub(at(min(1, v + 0.01)), at(max(0, v - 0.01)))), x = unit(cross(d, abs(d[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1])), y = cross(x, d), a = u * 2 * PI, l = R(v) * (1 + twist * sin(a * 2 + v * N * 1.4)); return add(add(p, x, cos(a) * l), y, sin(a) * l); }, bone), { box, kind, dye, ...(q ? { q } : {}), ...(loose ? { loose } : {}) }); };
  /** Strands wound around each other. */
  const plait = (part, pts, r, bone, { strands = 3, turns = 12, thick = 0.62, closed = false, n = 90, ...o } = {}) => { const c = curve(closed ? [...pts, pts[0]] : pts, 6), at = (v) => along(c, v); for (let s = 0; s < strands; s++) rope(part, Array.from({ length: n + 1 }, (_, i) => { const v = i / n, p = at(v), d = unit(sub(at(min(1, v + 0.01)), at(max(0, v - 0.01)))), x = unit(cross(d, abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0])), y = cross(x, d), w = (v * turns + s / strands) * 2 * PI; return add(add(p, x, cos(w) * r * 0.75), y, sin(w) * r * 0.75); }), r * thick, bone, { n: n * 1.2 | 0, sides: 5, ...o }); };
  let mane; /** Way from a point in the head outwards to the surface of the hair, null while there is no hair yet. */
  const hairAt = (o, d) => { mane ??= ((m) => (m ? caster(m.p, m.tri) : () => null))(updo(g.spec.sheet.hair, g.name, [0, 0, 0])); return mane(o, d, true); };
  /** Round thing around a vertical axis: profile [[height, radius], …]. */
  const lathe = (part, at, prof, bone, { box, dye, kind = 'cord', cols = 10, flat = 1, turnY = 0, loose } = {}) => put(part, sheet(cols, prof.length - 1, (u, v) => { const [h, r] = prof[Math.round(v * (prof.length - 1))], a = u * 2 * PI, x = sin(a) * r, z = cos(a) * r * flat; return [at[0] + x * cos(turnY) + z * sin(turnY), at[1] + h, at[2] - x * sin(turnY) + z * cos(turnY)]; }, bone), { box, kind, dye, ...(loose ? { loose } : {}) });
  const ball = (part, at, r, bone, o = {}) => lathe(part, at, Array.from({ length: (o.rows ?? 6) + 1 }, (_, i) => { const a = i / (o.rows ?? 6) * PI; return [cos(a) * r * (o.tall ?? 1), sin(a) * r]; }), bone, { cols: 8, ...o });
  /** Line around the neck lying on the skin: heights (sheet) in front and behind; sharp: how pointed in front. */
  const necklace = (front, back, sharp = 1.6, off = 0.003, n = 28, over = null) => { const zc = g.zNeck; return Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, y = lerp(Y(back), Y(front), ((1 + cos(a)) / 2) ** sharp), d = [sin(a), 0, cos(a)], hit = skin([0, y, zc], d, true) ?? 0.05, c = over && over([0, y, zc], d, true); return add([0, y, zc], d, max(hit, c ?? 0) + off); }); };
  const neckBone = (p) => { const t = smooth(g.J.neck.at[1] - 0.03, g.J.neck.at[1] + 0.05, p[1]); return { chest: 1 - t, neck: t }; };
  /** Place below the lobe of an ear, on its outside. */
  const lobe = (s, [y, z]) => { const d = headT([s * 0.3, y, z], [-s, 0, 0], false); return [s * (d === null ? 0.075 : 0.3 - d), y, z]; };
  return { drop, gown, drape, rope, plait, hairAt, lathe, ball, necklace, neckBone, lobe, head, skin, armPoint };
}
