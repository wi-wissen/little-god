// Recognises the signs of the miracles (docs/SPIELREGELN.md, section 8) in the way of a finger or mouse. Pure functions in screen
// coordinates (px, y down), independent of size, place, speed, direction, and of small rotations.
//
// Two steps: the way is resampled, fitted into a unit box and compared with the templates of every sign; then the sign must show its
// marks (corners, notch, number of strokes), so that circles, arcs and camera drags are not mistaken for one.

const N = 64;
/** Smallest box (px) that counts as drawn on purpose */
export const MIN_SIZE = 28;
/** Rotations tried, degrees */
const TILTS = [0, -6, 6, -12, 12, -18, 18, -24, 24].map((d) => (d * Math.PI) / 180);
/** Largest mean distance to a template (share of the box) */
const LIMIT = 0.135;

const line = (...p) => p.map(([x, y]) => ({ x, y }));
/** Round W: two bowls, the middle peak reaches up to `mid` */
const bowls = (mid) => Array.from({ length: 41 }, (_, i) => {
  const t = i / 20, k = t < 1 ? 0 : 1, a = Math.PI * (t - k), x = (k + (1 - Math.cos(a)) / 2) / 2;
  const top = k === 0 ? (a < Math.PI / 2 ? 0 : mid) : a < Math.PI / 2 ? mid : 0;
  return { x, y: top + (1 - top) * Math.sin(a) };
});
const heart = Array.from({ length: 49 }, (_, i) => {
  const a = (i / 48) * 2 * Math.PI;
  return { x: 0.5 + Math.sin(a) ** 3 / 2, y: (12.2 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 29.2 };
});
const zigzag = (n) => Array.from({ length: n + 1 }, (_, i) => ({ x: i / n, y: i % 2 ? 0 : 1 }));

/** Line to show as a hint: points from 0 … 1 in drawing order, y down; aspect = width ÷ height that looks right. */
export const SIGNS = {
  water: { name: 'w', points: bowls(0.1), aspect: 1.4 },
  heal: { name: 'heart', points: heart, aspect: 1.05 },
  shield: { name: 'spiral', points: line([1, 0], [0, 0], [0, 1], [1, 1], [1, 0.36], [0.36, 0.36], [0.36, 0.68], [0.66, 0.68]), aspect: 1 },
  fire: { name: 'scribble', points: zigzag(7), aspect: 0.9 },
  lightning: { name: 'gate', points: line([0, 1], [0, 0], [1, 0], [1, 1]), aspect: 1 },
  overgrowth: { name: 'sprout', points: line([0, 0], [0.5, 1], [1, 0]), aspect: 1.15 },
};

// ---------- geometry ----------

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function lengthOf(p) { let l = 0; for (let i = 1; i < p.length; i++) l += gap(p[i - 1], p[i]); return l; }
function boxOf(p) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const q of p) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
/** n points in equal distances along the way */
function resample(p, n = N) {
  const step = lengthOf(p) / (n - 1), out = [{ ...p[0] }];
  let rest = step, a = p[0];
  for (let i = 1; i < p.length && out.length < n;) {
    const d = gap(a, p[i]);
    if (d < rest || d === 0) { rest -= d; a = p[i]; i++; continue; }
    a = { x: a.x + ((p[i].x - a.x) * rest) / d, y: a.y + ((p[i].y - a.y) * rest) / d };
    out.push(a); rest = step;
  }
  while (out.length < n) out.push({ ...p[p.length - 1] });
  return out;
}
const smooth = (p) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return i && i < p.length - 1 ? { x: (a.x + 2 * q.x + b.x) / 4, y: (a.y + 2 * q.y + b.y) / 4 } : q; });
const turned = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return p.map((q) => ({ x: q.x * c - q.y * s, y: q.x * s + q.y * c })); };
const fitted = (p) => { const b = boxOf(p); return p.map((q) => ({ x: (q.x - b.x) / (b.w || 1), y: (q.y - b.y) / (b.h || 1) })); };

/** Mean distance of two ways, both directions; closed ways may begin anywhere. */
function distance(p, t, closed) {
  let best = Infinity;
  for (let dir = 0; dir < 2; dir++) for (let s = 0; s < (closed ? N : 1); s += 2) {
    let sum = 0;
    for (let i = 0; i < N && sum < best; i++) { const k = (i + s) % N; sum += gap(p[i], t[dir ? N - 1 - k : k]); }
    best = Math.min(best, sum);
  }
  return best / N;
}

// ---------- marks ----------

/** Turning at every point (radians), measured over a few points on both sides. */
function bends(p) {
  const out = new Array(p.length).fill(0), k = 2;
  for (let i = k; i < p.length - k; i++) {
    const a = Math.atan2(p[i].y - p[i - k].y, p[i].x - p[i - k].x), b = Math.atan2(p[i + k].y - p[i].y, p[i + k].x - p[i].x);
    out[i] = Math.atan2(Math.sin(b - a), Math.cos(b - a)) / k;
  }
  return out;
}
/** Share of the whole turning that happens in the n sharpest corners, and the turning of those corners. */
function corners(p, n, wide = 3) {
  const b = bends(p), used = new Array(p.length).fill(false), list = [], total = b.reduce((s, v) => s + Math.abs(v), 0) || 1;
  for (let c = 0; c < n; c++) {
    let best = -1, turn = 0;
    for (let i = 0; i < p.length; i++) {
      let s = 0;
      for (let j = i - wide; j <= i + wide; j++) if (j >= 0 && j < p.length && !used[j]) s += b[j];
      if (Math.abs(s) > Math.abs(turn)) { turn = s; best = i; }
    }
    if (best < 0) break;
    for (let j = Math.max(0, best - wide); j <= Math.min(p.length - 1, best + wide); j++) used[j] = true;
    list.push({ at: best, turn });
  }
  return { share: list.reduce((s, c) => s + Math.abs(c.turn), 0) / total, list: list.sort((a, c) => a.at - c.at) };
}
/** Up and down strokes of at least `least` of the height, in a unit box. */
function strokes(p, least) {
  let n = 0, low = p[0].y, high = p[0].y, dir = 0;
  for (const { y } of p) {
    if (dir <= 0 && y - low > least) { n++; dir = 1; high = y; } else if (dir >= 0 && high - y > least) { n++; dir = -1; low = y; }
    low = dir > 0 ? low : Math.min(low, y); high = dir < 0 ? high : Math.max(high, y);
    if (dir > 0 && y >= high) { high = y; low = y; }
    if (dir < 0 && y <= low) { low = y; high = y; }
  }
  return n;
}
const DEG = Math.PI / 180;
/** Two square corners in the same direction, straight in between */
const twoCorners = (p, aspect) => {
  if (aspect < 0.3 || aspect > 3) return false;
  const { share, list: [a, b] } = corners(p, 2);
  return !!b && a.turn * b.turn > 0 && share > 0.56 && [a, b].every((c) => Math.abs(c.turn) > 48 * DEG && Math.abs(c.turn) < 130 * DEG);
};

/** Every sign: templates and marks; p is fitted into the unit box, q keeps its proportions. */
const RULES = [
  { key: 'water', shapes: [bowls(0.05), bowls(0.4)], ok: (p, a) => a > 0.6 && a < 4 && strokes(p, 0.3) === 4 && Math.abs(p[0].y - p[N - 1].y) < 0.45 && gap(p[0], p[N - 1]) > 0.7 },
  {
    key: 'heal', closed: 1, shapes: [heart],
    ok(p, a) {
      if (a < 0.5 || a > 2 || gap(p[0], p[N - 1]) > 0.3) return false;
      // The notch above, the tip below
      const top = Math.min(...p.filter((q) => Math.abs(q.x - 0.5) < 0.1).map((q) => q.y)), low = p.filter((q) => q.y > 0.84).map((q) => q.x);
      const dent = Math.max(...p.filter((q) => Math.abs(q.x - 0.5) < 0.2 && q.y < 0.6).map((q) => q.y), 0);
      return Math.max(top, dent) > 0.1 && Math.max(...low) - Math.min(...low) < 0.56;
    },
  },
  {
    key: 'shield', shapes: [SIGNS.shield.points, SIGNS.shield.points.slice(0, 7), SIGNS.shield.points.slice(0, 6)].flatMap((s) => [s, s.map((q) => ({ x: 1 - q.x, y: q.y }))]),
    ok(p, a, q) {
      if (a < 0.4 || a > 2.5) return false;
      const { share, list } = corners(q, 5, 2), way = Math.sign(list.reduce((s, c) => s + c.turn, 0));
      return share > 0.55 && list.filter((c) => c.turn * way > 40 * DEG).length >= 4;
    },
  },
  { key: 'lightning', shapes: [SIGNS.lightning.points, line([0, 0], [0, 1], [0, 0], [1, 0], [1, 1], [1, 0])], ok: (p, a, q) => gap(p[0], p[N - 1]) > 0.6 && (twoCorners(q, a) || retraced(p, 'y')) },
  {
    key: 'overgrowth', shapes: [SIGNS.overgrowth.points],
    ok(p, a, q, tilt) {
      if (Math.abs(tilt) > 12 * DEG || a < 0.45 || a > 2.4 || Math.max(p[0].y, p[N - 1].y) > 0.28 || strokes(p, 0.3) !== 2) return false;
      const tip = p.findIndex((v) => v.y === 1);
      if (tip < 0 || Math.abs(p[tip].x - 0.5) > 0.12) return false;
      // Both leaves are nearly straight and meet at a pointed base, even with a shaky finger.
      const { x, y } = p[tip];
      const l = gap(q[0], q[tip]), r = gap(q[N - 1], q[tip]);
      // A sprout has an acute tip. Reject rotated right angles (law of cosines).
      if (gap(q[0], q[N - 1]) ** 2 > l * l + r * r - 2 * Math.cos(79 * DEG) * l * r) return false;
      return p.every((v, i) => {
        const end = p[i < tip ? 0 : N - 1];
        return Math.abs((v.x - x) * (end.y - y) - (v.y - y) * (end.x - x)) < 0.115;
      });
    },
  },
];
/** Both arms drawn there and back: beginning, corners and end lie close together */
const retraced = (p, k) => p[0][k] < 0.3 && p[N - 1][k] < 0.3 && corners(p, 4, 2).list.filter((c) => Math.abs(c.turn) > 60 * DEG).length === 4;

for (const r of RULES) r.shapes = r.shapes.map((s) => fitted(resample(s)));

/** Tight up and down: at least five steep strokes that move on to one side. */
function scribble(way) {
  let best = 0;
  for (const tilt of TILTS) {
    const q = turned(way, tilt), b = boxOf(q);
    if (b.h < b.w * 0.45 || b.h > b.w * 9) continue;
    const p = fitted(q), n = strokes(p, 0.5), last = p[p.length - 1];
    if (n < 5 || n > 14 || Math.abs(last.x - p[0].x) < 0.6 || b.w / n > b.h * 0.42) continue;
    let back = 0, sum = 0;
    const side = Math.sign(last.x - p[0].x);
    for (let i = 1; i < p.length; i++) { const d = (p[i].x - p[i - 1].x) * side; sum += Math.abs(d); if (d < 0) back -= d; }
    // Most of the way goes up and down; it hardly turns back
    best = Math.max(best, (lengthOf(p) / (n * 1.05) > 0.7 ? 1 : 0.5) * (1 - back / sum));
  }
  return best;
}

/**
 * Which sign was drawn?
 * @param {{ x: number, y: number }[]} points way of the pointer in px @param {{ min?: number }} [o] smallest size in px
 * @returns {{ key: string, score: number }|null} key of the miracle, score 0 … 1
 */
export function recognise(points, { min = MIN_SIZE } = {}) {
  if (!points || points.length < 3) return null;
  const b = boxOf(points);
  if (!(Math.max(b.w, b.h) >= min) || Math.min(b.w, b.h) < Math.max(b.w, b.h) * 0.12) return null;
  const fine = smooth(resample(points, 160)), flames = scribble(fine);
  if (flames > 0.6) return { key: 'fire', score: flames };
  const way = smooth(resample(fine));
  let best = null;
  for (const tilt of TILTS) {
    const q = turned(way, tilt), box = boxOf(q), p = fitted(q);
    for (const r of RULES) for (const s of r.shapes) {
      const d = distance(p, s, r.closed) + Math.abs(tilt) * 0.03;
      if (d < LIMIT && (!best || d < best.d) && r.ok(p, box.w / (box.h || 1), q, tilt)) best = { key: r.key, d };
    }
  }
  return best && { key: best.key, score: Math.round((1 - best.d / LIMIT / 2) * 1000) / 1000 };
}
