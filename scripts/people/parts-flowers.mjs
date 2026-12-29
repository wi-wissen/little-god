// Blossoms, leaves and tassels as jewellery for hair or clothes. t: tools of parts-dress.mjs, g: what garments.mjs hands over.
import { add, cross, unit } from './mesh.mjs';

const { cos, PI, sin } = Math;

/** Two directions that span the plane across n; the second one points upwards. */
const plane = (n) => { const x = unit(cross([0, 1, 0], n)); return [x, cross(n, x)]; };

/** @param {object} o { at, n: looks to, r: radius, bone, petal: box and dye, gold: box and dye, turn } */
export function blossom({ put, sheet }, t, { at, n, r, bone, petal, gold, turn = 0.3, part = 'apron' }) {
  const N = unit(n), [A, B] = plane(N);
  for (let i = 0; i < 5; i++) { const a = turn + i / 5 * 2 * PI, d = add(A.map((x) => x * sin(a)), B, cos(a)), e = cross(N, d);
    put(part, sheet(4, 5, (u, v) => { const w = (2 * u - 1) * r * 0.46 * sin(PI * (0.1 + 0.8 * v ** 0.85)) ** 0.8, l = r * (0.1 + 0.9 * v) * (1 - 0.06 * cos(2 * PI * (u - 0.5)) * v), h = r * (0.22 * v * v + 0.10 * (2 * u - 1) ** 2 * v) + 0.0012 * (i % 2); return add(add(add(at, d, l), e, w), N, h); }, bone, { turn: 0.0012, ends: [0, 1, 1, 1], flip: true }), { ...petal, kind: 'linen' }); }
  t.ball(part, add(at, N, r * 0.12), r * 0.17, bone, { ...gold, rows: 4, cols: 7 });
  for (let i = 0; i < 7; i++) { const a = i / 7 * 2 * PI, d = add(A.map((x) => x * sin(a)), B, cos(a)); t.ball(part, add(add(at, d, r * 0.36), N, r * 0.24), r * 0.05, bone, { ...gold, rows: 2, cols: 4 }); }
}

/** Pointed leaf from `at` in direction d, facing n; round below 1: a feather. */
export function leaf({ put, sheet }, { at, d, n, long, wide, bone, look, part = 'apron', round = 1, rows = 6 }) {
  const D = unit(d), e = unit(cross(n, D)), N = cross(D, e);
  put(part, sheet(4, rows, (u, v) => add(add(add(at, D, long * v), e, (2 * u - 1) * wide * sin(PI * v ** 0.8) ** round * (1 + 0.12 * sin(v * 24))), N, -Math.abs(2 * u - 1) * wide * -0.25 + long * 0.12 * sin(v * 2)), bone, { turn: 0.0012, ends: [1, 1, 1, 1] }), { ...look, kind: 'linen' });
}

/** Feather: two halves with a smooth outline whose barbs (dye: BODY.strands) run from the quill outwards and forwards; it bends a little to n. */
export function feather({ put, sheet }, { at, d, n, long, wide, bone, look, part = 'apron', bend = 0.1 }) {
  const D = unit(d), e = unit(cross(n, D)), N = cross(D, e), half = (v) => wide * (0.10 + 0.90 * sin(PI * Math.min(1, v * 0.93 + 0.07) ** 0.85) ** 0.6);
  for (const s of [1, -1]) put(part, sheet(2, 14, (u, v) => add(add(add(at, D, long * v), e, s * u * half(v) * (s > 0 ? 1 : 0.86)), N, u * wide * 0.16 + long * bend * v * v), bone, { turn: 0.0008, ends: [1, 1, 1, 1], flip: s < 0 }), { ...look, kind: 'leather' });
}

/** String of beads that ends in a tassel; at: upper end, beads: number, step: metres, long: length of the tassel. */
export function tassel(t, { at, beads, step, r, long, wide, bone, gold, silk, part = 'apron', loose = 0.5 }) {
  const o = { loose: () => loose }; let p = at;
  for (let i = 0; i < beads; i++) { t.ball(part, p, r, () => bone(at), { ...gold, ...o, tall: 1.35, rows: 4, cols: 6 }); p = add(p, [0, -step, 0]); }
  t.ball(part, p, r * 1.7, () => bone(at), { ...gold, ...o, rows: 5, cols: 8 });
  t.lathe(part, add(p, [0, -r * 1.4, 0]), [[0, wide * 0.35], [-long * 0.12, wide * 0.6], [-long * 0.5, wide * 0.92], [-long * 0.85, wide], [-long, wide * 0.72], [-long * 0.98, 0.001]], () => bone(at), { ...silk, ...o, cols: 12 });
}
