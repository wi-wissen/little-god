// The shell of a turtle as plain numbers, without three: used by the game and by the pictures of the bake.
// Own space: x to its left, y out of the dome, z towards the head; half width, height of the dome and half length are 1.
const { min, max, abs, hypot, sin, cos, atan2, PI, sqrt } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Middles of the plates on the dome unrolled from its top (x, z: way over the surface, 1 = rim) and how wide each is: five along the spine, four on each side */
export const PLATES = [[0, 0.76, 0.21], [0, 0.4, 0.2], [0, 0.02, 0.23], [0, -0.38, 0.22], [0, -0.76, 0.24], ...[1, -1].flatMap((s) => [[s * 0.45, 0.65, 0.23], [s * 0.6, 0.22, 0.28], [s * 0.6, -0.24, 0.28], [s * 0.45, -0.66, 0.24]])];
/** Pieces of the rim */
export const RIM = 24;
/** Plate at a place: its number, distance to its border, how far out on it (0 middle … 1 border) */
export function plate(x, z) {
  let i = 0, low = 9; PLATES.forEach(([a, b], k) => { const d = hypot(x - a, z - b); if (d < low) { low = d; i = k; } }); const [a, b, r] = PLATES[i]; let edge = 1.02 - hypot(x, z);
  PLATES.forEach(([c, d], k) => { if (k !== i) edge = min(edge, ((x - c) ** 2 + (z - d) ** 2 - (x - a) ** 2 - (z - b) ** 2) / 2 / hypot(a - c, b - d)); }); const q = low / r; return { i, edge, out: clamp(q / (q + max(0, edge) / r + 1e-6)) };
}
/** Height of the dome over the plan */
const dome = (r) => max(0, 1 - r ** 2) ** 0.36;
/** Way over the surface → distance from the axis */
const WAY = [0]; for (let i = 1; i <= 400; i++) { const a = sin((i - 1) / 800 * PI), b = sin(i / 800 * PI); WAY.push(WAY[i - 1] + hypot(b - a, (dome(b) - dome(a)) * 1.15)); }
const axis = (s) => { const w = clamp(s) * WAY[400]; let i = 1; while (i < 400 && WAY[i] < w) i++; return sin((i - 1 + (w - WAY[i - 1]) / (WAY[i] - WAY[i - 1])) / 800 * PI); };
/**
 * Grid from the top over the rim to the hollow side. rows of the dome, sweep: how far the rim rises towards the neck
 * STEP: points along each piece of the rim
 * @returns {{ p: Float32Array, plan: Float32Array, index: Uint32Array }} plan: unrolled x, z, part (0 dome, 1 rim, 2 below)
 */
export function shell(rows = 40, sweep = 0, STEP = [0.025, 0.13, 0.5, 0.87, 0.975]) {
  let round = 0;
  const p = [], plan = [], index = [], F = STEP.length, turn = (k) => ((k / F | 0) + STEP[k % F]) / RIM * 2 * PI; round = RIM * F;
  const ring = (f) => { for (let k = 0; k < round; k++) { const t = turn(k), [q, c] = f(t, sin(t), cos(t), STEP[k % F]); q[1] += sweep * ss(0, 1.1, q[2]) * 1.2 * min(1, hypot(q[0], q[2])); p.push(...q); plan.push(...c); } };
  for (let j = 0; j <= rows; j++) ring((t, s, c) => { const way = 0.004 + 0.996 * (j / rows) ** 0.9, r = axis(way), x = s * r, z = c * r, q = plate(s * way, c * way), h = dome(r), up = 0.022 * ss(0, 0.1, q.edge) + 0.04 * (1 - q.out) - 0.014 * (1 - ss(0, 0.04, q.edge)), k = 1 + up * 1.15; return [[x * (0.93 + (k - 1)), h * k, z * (0.93 + (k - 1))], [s * way, c * way, 0]]; });
  // the rim: a thick roll in pieces, its seams lie a little deeper
  const roll = [[0.94, -0.01, 0], [0.96, 0.045, 0.7], [1.0, 0.07, 1], [1.07, 0.05, 1], [1.13, -0.005, 1], [1.155, -0.06, 1], [1.14, -0.125, 1], [1.07, -0.15, 0.7], [0.94, -0.12, 0.3]];
  for (const [r, y, k] of roll) ring((t, s, c, e) => { const fat = k * (e < 0.1 || e > 0.9 ? -0.022 : 0.003); return [[s * (r + fat), y + fat * (y > 0 ? 1 : -0.6), c * (r + fat)], [s * (1 + (r - 0.93)), c * (1 + (r - 0.93)), 1]]; });
  for (const [r, y] of [[0.8, 0.02], [0.5, 0.2], [0.01, 0.3]]) ring((t, s, c) => [[s * r, y, c * r], [s * r, c * r, 2]]);
  const all = p.length / 3 / round; for (let j = 0; j < all - 1; j++) for (let k = 0; k < round; k++) { const a = j * round + k, b = j * round + (k + 1) % round, c = a + round, d = b + round; index.push(a, c, b, b, c, d); }
  return { p: Float32Array.from(p), plan: Float32Array.from(plan), index: Uint32Array.from(index) };
}
/** Point of the dome at a place of the unrolled plan */
export const over = (x, z) => { const s = hypot(x, z), r = axis(s), k = s > 1e-6 ? r / s * 0.96 : 0; return [x * k, dome(r) * 1.06, z * k]; };
void atan2;
