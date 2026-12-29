// Day and night: pure functions from the tick of the simulation (and the alignment) to directions, colours and strengths.

import { Color, Vector3 } from 'three';
import { DAY } from '../sim/fixed.js';
import { clamp, lerp, ss } from './kit/random.js';

/** Night is the last fifth of the day (share of tick % DAY); people go to sleep by it. */
export const NIGHT_FROM = 0.8;
/** The evening turns golden from here on. */
export const GOLD_FROM = 0.72;
/** The disc of the sun crosses the horizon; at tick 0 it is just up, at NIGHT_FROM nearly gone. */
const RISE = -0.015, SET = 0.82;
/** Lowest height of the lamp. */
const LOW = 0.19;
const TOP = (52 * Math.PI) / 180, DEEP = (28 * Math.PI) / 180;

/** Ground and sky turn evil only below neutral, and joyful only above (docs/STIL.md, three states). */
export const evilOf = (align) => 1 - ss(0.1, 0.5, align);
export const joyOf = (align) => ss(0.5, 0.95, align);

/** 0 just after sunrise, 0.72 golden evening, 0.8 night, 1 next morning. */
export const dayPhase = (tick) => (tick % DAY) / DAY;

/**
 * The clock may be turned forward (command dayTime): the shift that is shown follows the real one, always forward, within about two
 * seconds. Time that simply passes is not smoothed.
 * @param {number} shown @param {number} goal ticks 0 … DAY − 1 @param {number} dt seconds
 */
export function followShift(shown, goal, dt) {
  const gap = (((goal - shown) % DAY) + DAY) % DAY, step = Math.max(gap * (1 - Math.exp(-dt * 1.8)), DAY * 0.03 * dt);
  return gap <= step ? goal : (shown + step) % DAY;
}

/** Share of night 0 … 1: dusk around NIGHT_FROM, darkest at 0.9, dawn in the last 3 %. */
export const nightShare = (p) => ss(NIGHT_FROM - 0.02, 0.9, p) * (1 - ss(0.97, 1, p));

/** Direction to the sun (unit vector); below the horizon at night. */
export function sunDirection(p, out = new Vector3()) {
  if (p > 1 + RISE) p -= 1;
  const day = p < SET, t = day ? (p - RISE) / (SET - RISE) : (p - SET) / (1 + RISE - SET), s = Math.sin(clamp(t) * Math.PI);
  const el = day ? s ** 0.8 * TOP : -s * DEEP, az = Math.PI * (day ? t : 1 + t) - 0.35;
  return out.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
}

/** The moon crosses the sky at night, high enough for short shadows. */
export function moonDirection(p, out = new Vector3()) {
  const t = clamp((((p - NIGHT_FROM + 1.5) % 1) - 0.5) / (1 - NIGHT_FROM), -0.2, 1.2), az = 0.5 + t * 1.6, el = 0.6 + 0.3 * Math.sin(clamp(t) * Math.PI);
  return out.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
}

// lo, mid, hi: sky from the horizon to the zenith (lo is also the fog); light, sky, ground: lamps; cloud and its shaded side
const row = (lo, mid, hi, light, lightI, sky, ground, hemiI, cloud, shade) => ({ c: [lo, mid, hi, light, sky, ground, cloud, shade].map((x) => new Color(`#${x}`)), i: [lightI, hemiI] });
/** good: golden and blue; neutral: clear; evil: cold rain over a moor, neutral with a trace of cold. Each at day, low sun, night. */
const PALETTE = {
  good: [
    row('eedfc0', '8ec6ee', '3d86cf', 'ffe5bd', 3.7, 'd2e0f0', '7f7a4c', 1.75, 'fff8ec', 'd9d3dc'),
    row('ffc070', 'f5bd8c', '6f98cf', 'ffb865', 5.6, 'f6d8b4', '96703f', 2.5, 'ffd9b0', 'c79a9c'),
    row('6f6a94', '3c477c', '151d40', '9fb4e8', 1.5, '6f86c8', '3a3a50', 2.3, '59618c', '39406a'),
  ],
  neutral: [
    row('e4e4da', '9bc8e6', '4a8ac4', 'fff0d8', 3.7, 'd4e0ea', '86805c', 1.8, 'f7f6f2', 'c6ccd4'),
    row('f8c084', 'e6b898', '6a8fc0', 'ffc27c', 5.2, 'ecd4b8', '8c6c48', 2.4, 'fad6b4', 'b39a9e'),
    row('5f6284', '363f68', '141b36', '9aaede', 1.5, '667cb8', '34364a', 2.3, '505878', '333a58'),
  ],
  evil: [
    row('a0a4a6', '7e8386', '5a5f63', 'e9e8e5', 2.8, 'cbd0d3', '5f5e58', 6.3, '9ca0a3', '484c50'),
    row('9a9c9c', '787b7e', '53575b', 'e6dfd4', 2.6, 'b6babd', '55544f', 6.0, '909496', '43474a'),
    row('3b3e42', '2a2c30', '17191c', 'bfc3c8', 2.0, '74787d', '2d2d2c', 5, '43464a', '202225'),
  ],
};
const NAMES = ['lo', 'mid', 'hi', 'light', 'sky', 'ground', 'cloud', 'shade'];

/** @returns an object to pass to skyMood(), so that nothing is allocated per frame */
export function createMood() {
  const m = { phase: 0, night: 0, gold: 0, align: 1, evil: 0, joy: 1, sunDir: new Vector3(), moonDir: new Vector3(), lightDir: new Vector3(), sunUp: 1, strength: 1, lightI: 0, hemiI: 0, rain: 0 };
  for (const n of NAMES) m[n] = new Color();
  return m;
}

/** Everything the sky, the lamps and the sea need. @param {number} tick @param {number} align 0 evil … 1 good */
export function skyMood(tick, align, out = createMood()) {
  const p = out.phase = dayPhase(tick), night = out.night = nightShare(p);
  sunDirection(p, out.sunDir); moonDirection(p, out.moonDir);
  const up = out.sunDir.y, gold = out.gold = p > 0.5 ? ss(GOLD_FROM - 0.06, GOLD_FROM + 0.02, p) * (1 - 0.4 * ss(0.9, 0.97, p)) : 0.6 * (1 - ss(0, 0.08, p)), evil = out.evil = evilOf(align), joy = out.joy = joyOf(align);
  out.align = align;
  out.rain = ss(0.3, 0.9, evil) * (0.75 + 0.25 * Math.sin(p * Math.PI * 10)); // drizzle, now more, now less
  out.sunUp = ss(0, 0.1, up);
  // One lamp: the sun, or the moon after sunset. Both are at zero when they change places.
  const moonUp = ss(0.55, 1, night), day = up > 0;
  out.lightDir.copy(day ? out.sunDir : out.moonDir);
  if (day && up < LOW) { out.lightDir.y = LOW; out.lightDir.normalize(); } // a low sun still lights the ground
  const wt = [(1 - night) * (1 - gold), (1 - night) * gold, night], wa = [['good', joy], ['neutral', (1 - joy) * (1 - evil)], ['evil', evil]];
  for (const n of NAMES) out[n].setRGB(0, 0, 0);
  let lightI = 0, hemiI = 0;
  for (const [name, a] of wa) for (let k = 0; k < 3; k++) {
    const w = a * wt[k], r = PALETTE[name][k];
    if (!w) continue;
    for (let i = 0; i < NAMES.length; i++) { const o = out[NAMES[i]], c = r.c[i]; o.r += c.r * w; o.g += c.g * w; o.b += c.b * w; }
    lightI += r.i[0] * w; hemiI += r.i[1] * w;
  }
  const strength = out.strength = day ? out.sunUp : moonUp;
  out.lightI = lightI * strength;
  out.hemiI = hemiI * lerp(1.2, 1, strength); // twilight stays readable
  return out;
}
