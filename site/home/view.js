// The one camera of the stage of the creature: the picture is taken with it (site/studio/film.js) and the live creature is drawn with it (soul.js).
// Metres from the feet of the creature. size: of the picture; face: where his head stands in the window and how much of its height it fills [x, y, share]. upright: the same for upright windows.
const A = Math.PI / 4 - 0.12, out = (d, y) => [d * Math.sin(A), y, d * Math.cos(A)], beside = (d, y) => [-d * Math.cos(A), y, d * Math.sin(A)];
export const VIEW = {
  day: 0.16, turn: A, fov: 36, from: out(25, 0.7), to: beside(2.6, 4.6), size: [2560, 1440], face: [0.71, 0.45, 0.52],
  upright: { fov: 60, from: out(25, 0.7), to: beside(0, 4), size: [1440, 2560], face: [0.5, 0.33, 0.33] },
};
