// Wooden spoons that hang from a belt.
import { clamp, smooth } from './mesh.mjs';

const { cos, max, PI, sin } = Math;

/** @param {object} kit @param {{ x: number, y: number, z: number, long: number, wide: number, bowl: number, lean?: number, box?: string, dye?: string, part?: string }} o upper end (x front view, y, z side view), whole length, width and length of the bowl in points; lean: points the lower end lies further to her left */
export function spoon({ D, k, X, Y, Z, put, sheet }, { x, y, z, long, wide, bowl, lean = 0, box = 'spoon', dye = 'spoon', part = 'bags' }) {
  const L = long * k, b = 1 - bowl / long, w = wide * k / 2;
  put(part, sheet(14, 26, (u, v) => { const a = u * 2 * PI, t = clamp((v - b) / (1 - b)), r = v < b ? k * (2.2 + 1.2 * smooth(0.25, 0, v)) : max(k * 2, w * sin(PI * clamp(t * 0.93 + 0.07)) ** 0.6), flat = v < b ? 0.6 : 0.28, end = v === 0 || v === 1 ? 0.05 : 1, front = cos(a), hollow = front > 0 ? smooth(0, 0.3, t) * smooth(1, 0.75, t) * (1 - sin(a) ** 2) * 0.5 : 0; return [X(x + lean * v) + sin(a) * r * end, Y(y) - v * L, Z(z) + front * r * flat * end * (1 - 2 * hollow) + 0.004 * smooth(b, 1, v)]; }, () => ({ hips: 1 })), { box: D.boxes[box], dye, kind: 'leather', loose: () => 0 });
}
