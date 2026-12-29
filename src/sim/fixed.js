// Integer maths for the simulation. Lengths in mm (1000 = 1 m), angles in 1/4096 turn, shares in permille.

export const M = 1000;
export const TURN = 4096;
export const TICKS_PER_SECOND = 10;
/** 1 game day = 8 minutes. */
export const DAY = 8 * 60 * TICKS_PER_SECOND;
/** Scale of isin/icos. */
export const TRIG = 16384;

/** @param {number} s seconds → ticks */
export const secondsToTicks = (s) => Math.round(s * TICKS_PER_SECOND);

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
/** Integer division truncating towards 0. */
export const idiv = (a, b) => Math.trunc(a / b);

/** Integer square root (rounded down). Math.sqrt is exactly rounded, the loops secure large values. */
export function isqrt(n) {
  if (n <= 0) return 0;
  let r = Math.floor(Math.sqrt(n));
  while (r * r > n) r--;
  while ((r + 1) * (r + 1) <= n) r++;
  return r;
}

export const dist2 = (ax, az, bx, bz) => (bx - ax) * (bx - ax) + (bz - az) * (bz - az);
export const dist = (ax, az, bx, bz) => isqrt(dist2(ax, az, bx, bz));

// Sine table from a Taylor series: only + * /, therefore identical in every engine.
const PI = 3.141592653589793;
const SIN = new Int32Array(TURN);
for (let i = 0; i < TURN; i++) {
  const q = i % 2048, k = q > 1024 ? 2048 - q : q, x = (k * PI) / 2048;
  let term = x, sum = x;
  for (let n = 1; n < 10; n++) { term = (-term * x * x) / (2 * n * (2 * n + 1)); sum += term; }
  SIN[i] = Math.round(sum * TRIG) * (i >= 2048 ? -1 : 1);
}
/** Wrap to 0 … 4095. */
export const wrap = (a) => ((a % TURN) + TURN) % TURN;
/** Sine × 16384. @param {number} a angle in 1/4096 turn */
export const isin = (a) => SIN[wrap(a)];
export const icos = (a) => SIN[wrap(a + 1024)];

/** Angle whose forward direction (+z at 0, +x at 1024) points along dx, dz: x = sin, z = cos. */
export function heading(dx, dz) {
  if (dx === 0 && dz === 0) return 0;
  const ax = Math.abs(dx), az = Math.abs(dz);
  // Binary search in the first quadrant: sin(a) * az <= cos(a) * ax
  let lo = 0, hi = 1024;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (SIN[mid] * az <= SIN[1024 - mid] * ax) lo = mid; else hi = mid - 1; }
  if (dz < 0) lo = 2048 - lo;
  return wrap(dx < 0 ? -lo : lo);
}

/** heading(), when it probably still is `old`: checking is cheaper than searching. */
export function headingAgain(dx, dz, old) {
  if (dx !== 0 || dz !== 0) {
    const turn = dx < 0 ? (TURN - old) % TURN : old, a = dz < 0 ? 2048 - turn : turn;
    if (a >= 0 && a <= 1024) {
      const ax = Math.abs(dx), az = Math.abs(dz);
      if (SIN[a] * az <= SIN[1024 - a] * ax && (a === 1024 || SIN[a + 1] * az > SIN[1023 - a] * ax)) return old;
    }
  }
  return heading(dx, dz);
}

/** Signed shortest way from angle a to b (-2048 … 2047). */
export const turnTo = (a, b) => wrap(b - a + 2048) - 2048;

/** Rotate a local offset (x right, z forward) by angle rot into world axes. */
export function rotate(x, z, rot) {
  const s = isin(rot), c = icos(rot);
  return { x: Math.round((x * c + z * s) / TRIG), z: Math.round((z * c - x * s) / TRIG) };
}

/** Point d mm from a towards b. */
export function toward(a, b, d) {
  const dx = b.x - a.x, dz = b.z - a.z, len = isqrt(dx * dx + dz * dz) || 1;
  return { x: a.x + Math.trunc((dx * d) / len), z: a.z + Math.trunc((dz * d) / len) };
}
