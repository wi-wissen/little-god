// A finished head on another body: everything measured of a head sheet moves to another height, size and depth, then a few lines may be changed.
// Soldiers have no head sheet of their own; they start from the most similar finished person.

/**
 * @param {object} S SHEET of a finished person
 * @param {{ eye: number, size?: number, ahead?: number, body: object, drawing?: string, change?: (s: object) => void }} o
 * drawing: the head sheet, by default that of the source; eye: height of the pupils in metres; size: 1 = as large as the source; ahead: metres forwards; change: last corrections on the finished numbers
 * rest.anchors: the landlady has none, the movements are measured on her; the numbers below are her rows in the drawing
 */
export function relative(S, { eye, size = 1, ahead = 0, body, drawing = S.drawing, change }) {
  const E = S.at[1], y = (v) => eye + (v - E) * size, z = (v) => v * size + ahead, x = (v) => v * size, xy = (l) => l.map(([a, b]) => [x(a), y(b)]), yz = (l) => l.map(([a, b]) => [y(a), z(b)]), xz = (l) => l.map(([a, b]) => [x(a), z(b)]), p3 = ([a, b, c]) => [x(a), y(b), z(c)];
  const o = { ...S, body, drawing, at: p3(S.at), from: y(S.from), rest: { ...S.rest, anchors: (S.rest.anchors ?? [189, 230.5, 293, 316, 375].map((q) => E - (q - 230.5) * S.rest.k)).map(y) },
    X: (v) => x(S.X(v)), F: (v) => y(S.F(v)), Y: (v) => y(S.Y(v)), Z: (v) => z(S.Z(v)), views: Object.fromEntries(Object.entries(S.views).map(([n, v]) => [n, { ...v, k: v.k * size }])),
    eye: { ...S.eye, c: p3(S.eye.c), r: x(S.eye.r), iris: x(S.eye.iris), lash: x(S.eye.lash), upper: xy(S.eye.upper), lower: xy(S.eye.lower) }, mouth: { ...S.mouth, line: xy(S.mouth.line), upper: xy(S.mouth.upper), lower: xy(S.mouth.lower), depth: xz(S.mouth.depth) },
    profile: S.profile.map((l) => ({ ...l, line: yz(l.line) })), ear: { ...S.ear, y: S.ear.y.map(y), z: S.ear.z.map(z), x: x(S.ear.x), wide: x(S.ear.wide), ...(S.ear.out ? { out: yz(S.ear.out).map(([a], i) => [a, x(S.ear.out[i][1])]) } : {}), ...(S.ear.keep ? { keep: x(S.ear.keep) } : {}) },
    marks: S.marks.map(([v, ...p]) => [v, ...p3(p)]), outlines: S.outlines.map((l) => ({ ...l, line: l.axis ? l.line.map(([a, b]) => [z(a), y(b)]) : xy(l.line) })), depths: S.depths.map(p3),
    hair: { ...S.hair, middle: p3(S.hair.middle), low: y(S.hair.low), ...(S.hair.braid ? { braid: { ...S.hair.braid, way: S.hair.braid.way.map(p3), wide: x(S.hair.braid.wide) } } : {}) }, brow: xy(S.brow),
    maw: [p3(S.maw[0]), S.maw[1].map(x)], teeth: { y: y(S.teeth.y), wide: x(S.teeth.wide), z: z(S.teeth.z) }, fine: ([a, b, c]) => S.fine([a / size, E + (b - eye) / size, (c - ahead) / size]), ...(S.dome ? { dome: { ...S.dome, c: [y(S.dome.c[0]), z(S.dome.c[1])] } } : {}) };
  delete o.gives; delete o.extra; change?.(o); return o;
}
/** Moves the points of the profile (lines of [y, z]) near a height: height, reach, metres forwards. */
export const bulge = (s, at, reach, more) => { for (const l of s.profile) l.line = l.line.map(([y, z]) => [y, z + more * Math.exp(-(((y - at) / reach) ** 2))]); };
/** The head without its braids: the crown of hair stays. */
export const noBraids = (s) => { delete s.hair.braid; s.hair.tendrils = s.hair.tendrils.filter((t) => t.only !== 'braid'); };
