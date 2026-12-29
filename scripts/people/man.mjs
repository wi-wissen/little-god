// What the heads of the men share: nose marks, depths of the face, mouth and teeth, laid on the measured heights of the single person.
import { fine, INSIDE, LIDS, LIPS, profile } from './head.mjs';
import { REST } from './moves.mjs';

/** Mirror image of an outline around the line x = c. */
export const mirror = (l, c) => l.map(([x, y]) => [2 * c - x, y]);

/**
 * Rulers of a head sheet: X, F (front) and Y, Z (side) turn points into metres.
 * @param {{ K: number, KS?: number, EYE: number, eye: number, ear: number, zEar: number, level?: number[][] }} o K, KS: metres per point in front and from the side; eye: height of the pupils in front; ear: x of the ear in the side view and its place zEar; level: heights of the side view → heights of the front view
 */
export function rulers({ K, KS = K, EYE, eye, ear, zEar, level }) {
  const X = (px) => px * K, F = (y) => EYE - (y - eye) * K, Y = (y) => F(level ? line(level, y) : y), Z = (x) => zEar + (x - ear) * KS;
  return { X, F, Y, Z, f: (l) => l.map(([x, y]) => [X(x), F(y)]), s: (l) => l.map(([x, y]) => [Y(y), Z(x)]), sz: (l) => l.map(([x, y]) => [Z(x), Y(y)]) };
}
/** Straight lines through a table, going on beyond its ends. */
const line = (t, y) => { let i = 1; while (i < t.length - 1 && t[i][0] < y) i++; const [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };

/** Nostrils and wings of the nose, measured on the girl: aside, height from the base of the nose, depth from its tip. */
const NOSE = [[7099, .0215, 461, .1235], [7098, .0200, 455, .1285], [7053, .0192, 445, .1245], [7119, .0201, 471, .119], [11669, .0225, 459, .1185], [7054, .0096, 474, .1265], [7095, .0148, 473.5, .123], [7114, .0105, 468, .1285]].map(([v, x, y, z]) => [v, x, (477 - y) * 0.0005, z - 0.148]);
export const nose = ({ base, tip, wide = 1, deep = 1, high = 1 }) => NOSE.map(([v, x, y, z]) => [v, x * wide, base + y * high, tip + z * deep]);

/** Cheeks, temples and forehead: the landlady's depths before her eye ball, laid on other heights (front points: brow, eye, base of the nose, mouth, chin). */
const DEEP = [[0.048, 455, 0.1465], [0.061, 460, 0.1405], [0.072, 465, 0.128], [0.037, 495, 0.1435], [0.017, 355, 0.146], [0.037, 340, 0.139], [0.056, 342, 0.124], [0.0725, 385, 0.118], [0.065, 510, 0.122], [0.034, 285, 0.138], [0.027, 605, 0.152], [0.049, 575, 0.136]];
export const depths = ({ F, at, z, wide = 1, deep = 1 }) => DEEP.map(([x, y, d]) => [x * wide, F(line([[330, at[0]], [400.5, at[1]], [497, at[2]], [543, at[3]], [639, at[4]]], y)), z + (d - 0.1072) * deep]);

/** Everything of a sheet that follows from the measured heights. at: front points of brow, eyes, base of the nose, mouth and chin; lip: depth of the line of the lips */
export function sheet({ r: { F, X, Y, Z }, name, at, strength = 0.8, lines, lip, teeth = 0.037, size = 1, eye, mouth, ...rest }) {
  return { rest: { drawing: 'scripts/drawings/menschen/set-expressions.webp', size: 512, ...REST, anchors: at.map(F), strength }, drawing: `scripts/drawings/menschen/${name}-head.webp`, X, Y, Z, F, rounds: 7, wisps: {}, faceTriangles: 17500, inside: INSIDE,
    eye: { rings: LIDS, ...eye }, mouth: { rings: LIPS, ...mouth }, profile: profile(lines),
    fine: fine({ eye: [eye.c[0], eye.c[1]], mouth: F(at[3]), nose: F(at[2] - 16), chin: F(at[4] + 16), top: F(at[0] - 90), size, ear: 0.086 }),
    maw: [[0, F(at[3] + 5), lip - 0.0445 * size], [Math.min(0.031, teeth * 0.84), 0.022, 0.045]], teeth: { y: F(at[3] + 4), wide: teeth, z: lip - 0.009 }, ...rest };
}

