// Inside of a mouth: gums, teeth, palate and tongue along the lips of the species, as strands (plan.mjs). Everything is written with the mouth shut, in pixels of the
// drawing: the jaw of `strand('jaw', …)` opens by itself. `inside`: 1 flesh above, 2 below, 3 teeth above, 4 below (shade.js). `fine` parts are drawn on the high level only. Shut, all of it lies in the flesh of the other half; only what `wicked` sends outside is seen.
import { lipsOf } from './shape.mjs';
import { strand } from './plan.mjs';
import { cos, lerp, max, min, sin, smooth } from './math.mjs';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), hex = (c) => `#${c.map((x) => Math.round(min(1, max(0, x)) * 255).toString(16).padStart(2, '0')).join('')}`;
const mixed = (a, b, t) => { const [p, q] = [rgb(a), rgb(b)]; return hex(p.map((x, i) => lerp(x, q[i], t))); };
const ROOT = '#c9a27a', IVORY = '#fbeed2', GUM = '#b45a5e', DEEP = '#4a1719', SHADE = '#6b4438', TONGUE = ['#7a2e34', '#c8686a'];

/**
 * The teeth of one half of the mouth, by kind: [share of the way from the middle to the corner, kind, half width, height], in shares of `u` (half the width of the mouth).
 * i incisor (a spade), c canine (a bent cone), m molar (low, blunt, broad), t flat broad tooth like that of a human
 */
export const SETS = {
  cat: { up: [[0.075, 'i', 0.062, 0.13], [0.2, 'i', 0.062, 0.135], [0.325, 'i', 0.066, 0.15], [0.5, 'c', 0.092, 0.3], [0.7, 'm', 0.095, 0.15], [0.86, 'm', 0.1, 0.13]], low: [[0.07, 'i', 0.054, 0.11], [0.19, 'i', 0.054, 0.115], [0.3, 'i', 0.056, 0.12], [0.43, 'c', 0.08, 0.24], [0.66, 'm', 0.09, 0.14], [0.84, 'm', 0.095, 0.13]] },
  dog: { up: [[0.07, 'i', 0.062, 0.13], [0.19, 'i', 0.062, 0.14], [0.31, 'i', 0.066, 0.16], [0.47, 'c', 0.095, 0.34], [0.68, 'm', 0.09, 0.17], [0.85, 'm', 0.1, 0.16]], low: [[0.07, 'i', 0.054, 0.11], [0.18, 'i', 0.054, 0.12], [0.29, 'i', 0.056, 0.12], [0.41, 'c', 0.082, 0.28], [0.64, 'm', 0.085, 0.15], [0.82, 'm', 0.09, 0.14]] },
  // flat and broad, the canines hardly longer
  ape: { up: [[0.075, 't', 0.098, 0.17], [0.23, 't', 0.088, 0.155], [0.375, 'c', 0.075, 0.2], [0.51, 't', 0.075, 0.14], [0.66, 'm', 0.08, 0.13]], low: [[0.06, 't', 0.075, 0.14], [0.19, 't', 0.075, 0.14], [0.325, 'c', 0.068, 0.165], [0.46, 't', 0.07, 0.125], [0.62, 'm', 0.08, 0.12]] },
  // no teeth: a smooth edge of horn on both halves
  beak: { up: [], low: [] },
  // above nothing but the smooth roof: a row there would hang in the air of her high mouth
  cow: { up: [], low: [[0.07, 't', 0.085, 0.15], [0.21, 't', 0.085, 0.15], [0.345, 't', 0.08, 0.14], [0.47, 't', 0.075, 0.125], [0.6, 'm', 0.1, 0.1], [0.74, 'm', 0.11, 0.1], [0.93, 'c', 0.05, 0.1]] },
};
/** Points of a tooth away from its root, [out from the arch, down], shares of width and height; radii in shares of its width; share of its depth */
const SHAPE = {
  i: { line: [[0, -0.35], [0.1, 0.35], [0.12, 0.9], [0.08, 1]], r: [0.72, 0.95, 0.86, 0.03], flat: 0.55, n: 5 }, t: { line: [[0, -0.35], [0.12, 0.3], [0.12, 0.92], [0.08, 1]], r: [0.7, 0.92, 0.9, 0.03], flat: 0.5, n: 5 },
  /* long roots: the roof rises towards the back */ m: { line: [[0, -1.7], [0, 0.35], [0, 0.88], [0, 0.96]], r: [0.88, 1, 0.8, 0.03], flat: 0.8, n: 5 }, c: { line: [[0, -0.3], [0.32, 0.18], [0.42, 0.52], [0.22, 0.82], [-0.1, 1]], r: [1, 1, 0.76, 0.42, 0.05], flat: 0.95, n: 5 },
};

/** Angle at which the lips are as wide as the mouth; behind it the cheeks begin */
const corner = (lips, u) => { let best = 0, wide = 0; for (let a = 0; a < 1.5; a += 0.01) { const x = sin(a) * min(lips.at(a, 0), lips.at(a, 1)); if (x > wide) { wide = x; best = a; } if (x >= u * 0.96) return a; } return best; };

/**
 * @param {any} A age of a species @param {any[]} list its blobs
 * @param {{ set: string, young?: number, inset?: number, out?: { up?: any, low?: any }, tongue?: number }} o set: of SETS; young 0 … 1: small round milk teeth; inset: thickness of the lips in shares of u, roof: [share of its width, how much lower it hangs] where the skin above is uneven; tongue, hump: how broad it is and how high its back lies, reach: how far towards the corner of the lips the rows go;
 *   out: what the canine becomes on a wicked one { x, z, long, wide, back?, spread? } in pixels as drawn: the middle of the tooth stands there, before the lip; without x and z right before both lips, off: so many of its half widths, drop: it leaves the lips so much earlier, even: his row stays straight when wicked, near: its root lies right behind the lip, not in the row
 */
export function mouth(A, list, { set, young = 0, inset = 0.27, reach = 1, out = {}, tongue = 1, hump = 0.12, roof = [1, 0], even = false }) {
  const L = A.lip, lips = lipsOf(A, list), u = L.corner[0], end = corner(lips, u), line = (x) => lips.Y.line(x), parts = [], sides = [1, -1];
  /** Middle of a half arch: t 0 in front … 1 at the corner; k: more or less far from the lips */
  const arch = (t, s, up, k = 1) => { const e = end * t * reach, d = max(u * 0.3, lips.at(e, up) - u * inset * (1 + (up ? 0.75 : 0.75 + 0.6 * young) * t) * k); return { p: [s * sin(e) * d, L.back + cos(e) * d], out: [s * sin(e), cos(e)], across: [cos(e) * s, 0, -sin(e)], /** just before both lips */ before: (off) => { const r = max(lips.at(e, 0), lips.at(e, 1)) + off; return [sin(e) * r, L.back + cos(e) * r]; } }; };
  for (const [half, bone, dir] of /** @type {const} */ ([['up', 'head', -1], ['low', 'jaw', 1]])) {
    const up = half === 'up' ? 1 : 0, teeth = SETS[set][half], bare = set === 'cow' && up, horn = set === 'beak', thick = u * (horn ? 0.07 : 0.085), deep = u * 0.035;
    if (!bare) for (const s of sides) {
      const at = (t) => { const { p } = arch(t, s, up); return [p[0], line(p[0]) - dir * (thick * 0.25 + deep), p[1]]; };
      // the ridge that holds them; from pink in front to dark behind. Of a cow the upper front has no teeth but a hard pad
      parts.push(strand(bone, [-0.05, 0.25, 0.5, 0.75, 1].map((t) => at(t)), [1, 1, 1, 0.9, 0.5].map((r) => r * thick), [1, 1], horn ? ['#a98d55', '#5a4526'] : [GUM, mixed(GUM, DEEP, 0.75)], { inside: up ? 1 : 2, seg: 4, n: 5, flat: 1 }));
      for (const [t, kind, w0, h0] of teeth) {
        const a = arch(t, s, up), S = SHAPE[kind], canine = kind === 'c', w = w0 * u * lerp(1, { c: 0.72, m: 0.62 }[kind] ?? 0.95, young), h = h0 * u * lerp(1, { c: 0.45, m: 0.5 }[kind] ?? 0.72, young), y = line(a.p[0]) + dir * (thick * 0.5 - deep), dark = 1 - 0.7 * smooth(0.45, 1, t);
        const place = ([o, d]) => [a.p[0] + a.out[0] * o * w, y + dir * d * h, a.p[1] + a.out[1] * o * w], c = [mixed(ROOT, SHADE, 1 - dark), mixed(IVORY, SHADE, 1 - dark)], bad = canine && out[half];
        // a wicked one has no two alike: a little longer or shorter each
        const uneven = canine ? (up ? 1.25 : 1.7) : even ? 1.12 : 1.15 + 0.3 * sin(t * 47 + up * 2 + s), more = { inside: bad ? 0 : up ? 3 : 4, seg: S.line.length - 1, n: S.n, flat: S.flat, across: a.across, ...(kind === 'm' ? { fine: true } : {}) };
        if (!bad) { parts.push(strand(bone, S.line.map(place), S.r.map((r) => r * w), [1, uneven], c, more)); continue; }
        // the canine that grows out between the lips: from the same root, thick there, a bent cone
        const { long, wide, back = 0.14, spread = 0.04, off = 0.3, drop = 0, near = 0 } = bad, [x, z] = bad.x === undefined ? a.before(wide * off) : [bad.x, bad.z], lip = line(x) - dir * drop, B = [[0.08, 0.5], [0.32, 0.12], [0.62, 0], [1, -1]].map(([d, i]) => [s * x * (1 + spread * smooth(0, 0.6, d)), lip + dir * d * long, i < 0 ? z - long * back : z - i * wide * 1.6]);
        parts.push({ ...strand(bone, S.line.map(place), S.r.map((r) => r * w), [1, 1], c, more), bad: { line: [near ? [s * x * 0.94, lip - dir * long * 0.3, z - wide * 2.4] : [a.p[0], y - dir * h * 0.3, a.p[1]], ...B], r: [1, 1.12, 0.92, 0.58, 0.05].map((r) => r * wide), c: [ROOT, IVORY].map(rgb) } });
      }
    }
    if (!up) continue;
    // the roof, a little ribbed
    const front = arch(0, 1, 1).p[1], wide = arch(0.75, 1, 1).p[0]; parts.push(strand('head', [0.03, 0.3, 0.6, 1].map((t) => { const z = lerp(front, L.back + 2, t); return [0, line(0) + u * (0.035 - roof[1]) + (line(wide) - line(0)) * 0.3 * t, z]; }), [0.45, 0.86, 0.98, roof[0] < 1 ? 0.55 : 1].map((r) => r * wide * roof[0]), [1, 1], [mixed(GUM, '#d98a86', 0.35), '#30090c'], { inside: true, seg: 5, n: 8, flat: 0.09, ring: 0.02, fine: true }));
  }
  // the tongue: broad, with a furrow, its tip on the lower teeth
  const tip = arch(0, 1, 0).p[1] - u * 0.1, w = arch(0.6, 1, 0).p[0] * 0.88 * tongue; parts.push(strand('jaw', [[0, line(0) - u * 0.2, L.back - 2], [0, line(0) + u * (hump * 1.3 - 0.07), lerp(L.back, tip, 0.35)], [0, line(0) + u * hump, lerp(L.back, tip, 0.72)], [0, line(0) + u * hump * 0.5, lerp(L.back, tip, 0.94)], [0, line(0) - u * 0.02, tip]], [0.95, 1, 0.92, 0.62, 0.08].map((r) => r * w), [1, 1], TONGUE, { inside: true, seg: 6, n: 10, flat: 0.26, groove: 0.45, across: [1, 0, 0] })); 
  return parts;
}
