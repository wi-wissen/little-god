// The one camera of the stage of the creature: the picture is taken with it (site/studio/film.js) and the live creature is drawn with it (soul.js).
// Metres from the feet of the creature. size: of the picture; tall: how much of the window the cub, the giant and the giant over the buttons fill; at: where his feet stand [x, y cub, y giant, y over the buttons];
// face: where his head stands when the camera is close, and how much of the window it fills [x, y, share]. upright: the same for upright windows.
const A = Math.PI / 4 - 0.12, out = (d, y) => [d * Math.sin(A), y, d * Math.cos(A)], beside = (d, y) => [-d * Math.cos(A), y, d * Math.sin(A)];
export const VIEW = {
  day: 0.16, turn: A, fov: 36, from: out(25, 0.7), to: beside(2.6, 4.6), size: [2560, 1440], tall: [0.52, 0.86, 0.7], at: [0.62, 0.9, 0.95, 0.83], face: [0.7, 0.52, 0.66],
  upright: { fov: 60, from: out(25, 0.7), to: beside(0, 4), size: [1440, 2560], tall: [0.36, 0.62, 0.47], at: [0.5, 0.78, 0.9, 0.745], face: [0.5, 0.62, 0.42] },
};
