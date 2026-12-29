// Flag of a group that waits at the border: pole and cloth (one draw call for all), the cloth in the colour of the people.
// Good: a broad flag with a round knob; evil: torn into long points under a spike.

import * as T from 'three';
import { cone, cyl, sph } from '../kit/index.js';
import { Sketch } from '../nature/sketch.js';
import { solid } from '../nature/material.js';

export const BANNER_HIGH = 4.4;
const COLUMNS = 9, ROWS = 5, WIDE = 1.9, HIGH = 1.35;

export function bannerModel() {
  const s = new Sketch(), H = BANNER_HIGH;
  s.add(cyl(0.05, 0.075, H, 7), '#8a6242', '#2a2c34', [[0, H / 2, 0]]);
  s.add(sph(0.13, 10), '#d9b476', '#9fb2c8', [[0, H + 0.08, 0]], [[0, H + 0.1, 0], [0, 0, 0], [0.5, 0.5, 0.5]]);
  s.add(cone(0.1, 0.7, 6), '#d9b476', '#bcd8f0', [[0, H, 0], [0, 0, 0], [0.01, 0.01, 0.01]], [[0, H + 0.35, 0]], { glow: 0.5 });
  // A ring of stones holds the pole
  for (let i = 0; i < 5; i++) { const a = i * 1.257; s.add(sph(0.17, 6), '#a79a88', '#3f3d44', [[Math.sin(a) * 0.2, 0.05, Math.cos(a) * 0.2], [0, a, 0], [1, 0.7, 1]]); }
  // Cloth on both sides; the free end sways most
  for (const face of [1, -1]) {
    const first = s.count, n = new T.Vector3(0, 0, face);
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLUMNS; i++) {
      const u = i / COLUMNS, v = j / ROWS, y = H - 0.15 - v * HIGH * (1 - u * 0.12), saw = Math.abs(((v * 2.5) % 1) * 2 - 1);
      const wave = Math.sin(u * 5 + v) * 0.1 * u, band = v < 0.13 || v > 0.87;
      s.corner(new T.Vector3(0.05 + u * WIDE, y - u * 0.15, wave + face * 0.012), new T.Vector3(0.05 + u * WIDE * (0.72 + 0.62 * saw), y - u * u * 0.5, wave * 1.4 + face * 0.012), n, u, v, band ? '#f3ead8' : '#ffffff', band ? '#8fb0d0' : '#262c44', 0, 0.02 + u * u * 0.3, band ? 0 : 1);
    }
    const w = COLUMNS + 1;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLUMNS; i++) { const a = first + j * w + i, b = a + 1, c = a + w, d = c + 1; if (face > 0) s.I.push(a, c, b, b, c, d); else s.I.push(a, b, c, b, d, c); }
  }
  return { parts: [{ geometry: s.build(), material: solid({ both: true }) }] };
}
