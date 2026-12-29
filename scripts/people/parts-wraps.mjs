// Leather or cloth wound around the forearms.
import { smooth } from './mesh.mjs';

const { cos, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t;

/** @param {object} kit @param {{ from: number, to: number, r: [number, number], d?: [number, number], turns?: number, deep?: number, box?: string, kind?: string }} o from, to: place on the arm (1 elbow, 2 wrist); r, d: half width and depth in points at both ends; turns, deep: windings and their depth (metres) */
export function wraps({ D, k, put, sheet, armAt, drawnArm, arms }, { from, to, r, d = r, turns = 6, deep = 0.0016, box = 'wraps', kind = 'leather' }) {
  for (const s of ['L', 'R']) {
    const { q } = arms[s], shape = (u, v) => { const t = lerp(from, to, v), a = u * 2 * PI + PI, w = deep * (1 - ((v * turns + 0.5 * sin(a) + 9) % 1)) + 0.001 * sin(a * 3 + v * 9); return [t, a * q, lerp(r[0], r[1], v) * k + w, lerp(d[0], d[1], v) * k + w, 0]; };
    put('wraps', sheet(24, 30, (u, v) => armAt(s, ...shape(u, v)), (p, u, v) => { const h = 0.35 * smooth(0.8, 1, v); return { [`fore${s}`]: 1 - h, [`hand${s}`]: h }; }, { turn: 0.003, ends: [1, 1, 0, 0], q: (u, v) => drawnArm(s, ...shape(u, v)) }), { box: D.boxes[`${box}${s}`], kind, dye: box });
  }
}
