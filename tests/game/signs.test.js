// Signs of the miracles: drawn by synthetic, untidy fingers.

import { describe, it, expect } from 'vitest';
import { SIGNS, recognise } from '../../src/game/signs.js';
import { MIRACLES } from '../../src/sim/data/miracles.js';
import { Rng } from '../../src/sim/rng.js';

const gen = (seed) => { const r = new Rng(seed); return (a = 0, b = 1) => a + ((b - a) * r.next()) / 4294967296; };

/** Points along a line of corners; corners are cut a little, the finger is fast in the middle of a stroke or anywhere. */
function draw(f, corners, { aspect = 1, size = f(60, 420), tilt = f(-14, 14), noise = f(0.002, 0.014), wobble = f(0, 0.025), jitter = 0.035, cut = f(0, 0.07) } = {}) {
  let p = corners.map((q) => ({ x: (q.x + f(-jitter, jitter)) * aspect, y: q.y + f(-jitter, jitter) }));
  if (cut && p.length < 20) p = p.flatMap((q, i) => {
    const a = p[i - 1], b = p[i + 1];
    if (!a || !b) return [q];
    const to = (o) => { const l = Math.hypot(o.x - q.x, o.y - q.y) || 1, k = Math.min(0.4, cut / l); return { x: q.x + (o.x - q.x) * k, y: q.y + (o.y - q.y) * k }; };
    const s = to(a), e = to(b);
    return [s, { x: (s.x + 2 * q.x + e.x) / 4, y: (s.y + 2 * q.y + e.y) / 4 }, e];
  });
  const out = [], c = Math.cos((tilt * Math.PI) / 180), s = Math.sin((tilt * Math.PI) / 180), x0 = f(50, 900), y0 = f(50, 700), w1 = f(0, 6), w2 = f(0, 6);
  let speed = f(0.02, 0.08), way = 0;
  const put = (x, y) => {
    x += Math.sin(way * 7 + w1) * wobble + f(-noise, noise); y += Math.sin(way * 6 + w2) * wobble + f(-noise, noise);
    out.push({ x: Math.round(x0 + (x * c - y * s) * size), y: Math.round(y0 + (x * s + y * c) * size) });
  };
  put(p[0].x, p[0].y);
  let rest = speed;
  for (let i = 1; i < p.length; i++) {
    const l = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
    let at = 0;
    while (at + rest < l) {
      at += rest; way += rest;
      put(p[i - 1].x + ((p[i].x - p[i - 1].x) * at) / l, p[i - 1].y + ((p[i].y - p[i - 1].y) * at) / l);
      speed = Math.min(0.12, Math.max(0.01, speed * f(0.75, 1.33))); rest = speed;
    }
    rest -= l - at;
  }
  return out;
}

const L = (...p) => p.map(([x, y]) => ({ x, y }));
/** Two bowls whose middle peak ends lower than the arms */
const bowls = (dip) => SIGNS.water.points.map((q) => ({ x: q.x, y: q.y + (1 - q.y) * dip * Math.max(0, 1 - Math.abs(q.x - 0.5) * 4) }));
const variants = {
  water: (f) => ({ points: bowls(f(0, 0.4)), aspect: f(0.9, 2.2), jitter: 0.006 }),
  heal(f) {
    // Begins at the notch, at the tip or anywhere, and does not quite close
    const loop = SIGNS.heal.points.slice(0, -1), s = [0, 24, Math.floor(f(0, 48))][Math.floor(f(0, 3))], all = [...loop.slice(s), ...loop.slice(0, s), loop[s]];
    return { points: all.slice(0, all.length - Math.floor(f(0, 3))), aspect: f(0.8, 1.35), jitter: 0.006 };
  },
  shield: (f) => ({ points: SIGNS.shield.points.slice(0, f() < 0.6 ? 8 : 7), aspect: f(0.75, 1.4) }),
  fire(f) { const n = Math.floor(f(6, 11)); return { points: Array.from({ length: n + 1 }, (_, i) => ({ x: i / n, y: i % 2 ? 0 : 1 })), aspect: f(0.4, 0.2 * n), cut: f(0, 0.05) }; },
  // One in four goes there and back along both arms
  lightning: (f) => ({ points: f() < 0.25 ? L([0, 0], [0, 1], [0.03, 0], [1, 0], [1, 1], [0.97, 0]) : SIGNS.lightning.points, aspect: f(0.6, 1.6) }),
  overgrowth: (f) => ({ points: SIGNS.overgrowth.points, aspect: f(0.65, 1.65) }),
};

const arc = (from, to, rx = 0.5, ry = 0.5) => Array.from({ length: 60 }, (_, i) => { const a = from + ((to - from) * i) / 59; return { x: 0.5 + Math.cos(a) * rx, y: 0.5 + Math.sin(a) * ry }; });
const others = {
  line: (f) => ({ points: L([0, 0], [1, f(-1, 1)]), tilt: f(0, 360) }),
  arc: (f) => { const a = f(0, 6.3); return { points: arc(a, a + f(0.6, 5), 0.5, f(0.3, 0.6)), jitter: 0 }; },
  circle: (f) => { const a = f(0, 6.3); return { points: arc(a, a + (f() < 0.5 ? -1 : 1) * f(5.6, 13), 0.5, f(0.35, 0.65)), jitter: 0.004 }; },
  // Dragging the map about: a long, soft curve with a change of direction
  drag(f) { const c = [f(-1, 1), f(-1, 1), f(-0.6, 0.6), f(-0.6, 0.6)]; return { points: Array.from({ length: 50 }, (_, i) => { const t = i / 49; return { x: c[0] * t * 2 + c[2] * Math.sin(t * 3), y: c[1] * t * 2 + c[3] * Math.sin(t * 4) }; }), jitter: 0, tilt: 0 }; },
  corner: (f) => ({ points: L([0, 0], [f(0.3, 1), 0], [f(0, 1), f(0.4, 1)]), tilt: f(0, 360) }),
  there: (f) => ({ points: L([0, 0], [1, f(-0.2, 0.2)], [0, f(-0.2, 0.2)], [1, f(-0.2, 0.2)]), tilt: f(0, 360) }),
  scrawl: (f) => { let x = 0, y = 0, a = f(0, 6.3); return { points: Array.from({ length: 40 }, () => { a += f(-1.1, 1.1); x += Math.cos(a) * 0.08; y += Math.sin(a) * 0.08; return { x, y }; }), jitter: 0, tilt: 0 }; },
  polygon: (f) => ({ points: Array.from({ length: Math.floor(f(4, 9)) }, () => ({ x: f(), y: f() })), tilt: 0 }),
};

describe('signs', () => {
  it('has one sign for every miracle', () => { expect(Object.keys(SIGNS).sort()).toEqual(Object.keys(MIRACLES).sort()); for (const k in SIGNS) expect(recognise(SIGNS[k].points.map((q) => ({ x: q.x * 200 * SIGNS[k].aspect, y: q.y * 200 })))?.key).toBe(k); });

  for (const key of Object.keys(variants)) it(`recognises ${key} in 9 of 10 untidy traces`, () => {
    const f = gen(77), seen = {};
    for (let i = 0; i < 300; i++) {
      const { points, ...o } = variants[key](f), way = draw(f, points, o);
      if (f() < 0.5) way.reverse();
      const got = recognise(way)?.key ?? 'none';
      seen[got] = (seen[got] ?? 0) + 1;
    }
    expect(seen[key] / 300, JSON.stringify(seen)).toBeGreaterThanOrEqual(0.9);
  });

  it('stays silent for lines, arcs, circles, drags and scrawls', () => {
    const f = gen(5), hits = {};
    let n = 0, wrong = 0;
    for (const k of Object.keys(others)) for (let i = 0; i < 250; i++) {
      const { points, ...o } = others[k](f), got = recognise(draw(f, points, o));
      n++;
      if (got) { wrong++; const h = `${k}:${got.key}`; hits[h] = (hits[h] ?? 0) + 1; }
    }
    expect(wrong / n, JSON.stringify(hits)).toBeLessThan(0.03);
    for (const k of ['line', 'arc', 'circle', 'drag', 'corner']) expect(Object.entries(hits).filter(([h]) => h.startsWith(k)).reduce((s, [, v]) => s + v, 0) / 250, `${k} ${JSON.stringify(hits)}`).toBeLessThan(0.03);
  });

  it('ignores taps and nonsense', () => {
    expect(recognise([])).toBe(null);
    expect(recognise([{ x: 160, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 200 }, { x: 160, y: 200 }])).toBe(null);
    expect(recognise(Array.from({ length: 30 }, () => ({ x: 5, y: 5 })))).toBe(null);
    expect(recognise(SIGNS.water.points.map((q) => ({ x: q.x * 12, y: q.y * 9 })))).toBe(null);
  });
});
