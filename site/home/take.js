// The one take of the creature: what the scroll (0 … 1) does to it. No clock in here, so the way back runs exactly backwards.
// grow: cub … giant · soul: what his master's deeds have made of him, 0 … 1 · close: 0 the whole animal, 1 his face fills the window · turn: how far he has turned round

/** [scroll, grow, soul, close, turn] */
const KEYS = [
  [0, 0, 0.8, 0, 0.62],
  [0.05, 0.02, 0.8, 0, 0.55],
  [0.33, 1, 0.8, 0, -0.25],
  [0.4, 1, 0.8, 1, -0.3],
  [0.61, 1, 0, 1, 0.42],
  [0.68, 1, 0, 0, 0.2],
  [0.72, 1, 0, 0, 0.1],
  [0.78, 1, 0.22, 0.9, -0.1],
  [0.91, 1, 1, 0.9, -0.38],
  [1, 1, 1, 0, -0.12],
];
const ss = (k) => k * k * (3 - 2 * k);
export function take(k) {
  k = Math.min(1, Math.max(0, k)); let i = 1; while (i < KEYS.length - 1 && KEYS[i][0] < k) i++;
  const a = KEYS[i - 1], b = KEYS[i], t = (k - a[0]) / (b[0] - a[0]), mix = (n, s) => a[n] + (b[n] - a[n]) * s;
  return { grow: mix(1, t), soul: mix(2, t), close: mix(3, ss(t)), turn: mix(4, t) };
}
/** From here on the visitor's own deeds count */
export const FREE = 0.94;
/** Few words, each for its stretch of the way: [key of the text, from, to] */
export const LINES = [['h', 0, 0.08], ['grows', 0.09, 0.2], ['up', 0.21, 0.35], ['throw', 0.4, 0.465], ['sheep', 0.47, 0.535], ['war', 0.54, 0.615], ['bad', 0.645, 0.735], ['heal', 0.76, 0.81], ['guests', 0.815, 0.865], ['pet', 0.87, 0.93], ['you', 0.955, 1]];
/** What he does when the scroll passes here, on the way down: [scroll, act] */
export const ACTS = [[0.985, 'happy']];
/** Stages shown one beside the other where nothing may move */
export const STAGES = [0, 0.16, 0.33, 0.49, 0.6, 0.7];
