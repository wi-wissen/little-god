// Flight of an arrow from the event 'shot'. The view that draws the arrow and the flame on it share this way.

/** Metres per second */
export const ARROW_SPEED = 34;

/**
 * @param {{ x: number, y: number, z: number, tx: number, ty: number, tz: number }} e mm
 * @returns {{ time: number, at: (t: number, out: any) => any, slope: (t: number, out: any) => any }} time: seconds of flight; at: place in metres after t seconds; slope: direction of flight, not normalized
 */
export function arrowFlight(e) {
  const x = e.x / 1000, y = e.y / 1000, z = e.z / 1000, dx = e.tx / 1000 - x, dy = e.ty / 1000 - y, dz = e.tz / 1000 - z, d = Math.hypot(dx, dz), time = Math.max(0.15, Math.hypot(d, dy) / ARROW_SPEED), high = d * 0.14;
  const set = (o, a, b, c) => { o.x = a; o.y = b; o.z = c; return o; };
  return {
    time,
    at(t, out) { const k = Math.min(1, Math.max(0, t / time)); return set(out, x + dx * k, y + dy * k + high * 4 * k * (1 - k), z + dz * k); },
    slope(t, out) { const k = Math.min(1, Math.max(0, t / time)); return set(out, dx, dy + high * 4 * (1 - 2 * k), dz); },
  };
}
