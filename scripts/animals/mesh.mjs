// Tools for bake.mjs: a smooth body from blobs, simplified where nobody looks; curls, locks, feathers, ears, horns and eyes set onto it.
// Units of the drawings: the side view is 100 high, x left (of the animal), y up, z forward from the tail end of the drawing.

import * as T from 'three';
import { makeField, noise, sculpt } from '../../src/render/models/creature/sculpt.js';

export const KIND = { coat: 0, skin: 1, horn: 2, eye: 3, tuft: 4, mouth: 5, wool: 6 };
const K = 0.04; // creature/sculpt.js likes bodies of a few units
export const mul = (a, k) => a.map((x) => x * k), add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]);
export const len = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / (len(a) || 1)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** A blob on the left (x > 0) gets a twin; bones ending in L become R. */
export const both = (list) => list.flatMap((p) => { const m = (b) => b?.replace(/L$/, 'R'); return p.a[0] > 0.01 || p.b?.[0] > 0.01 ? [p, { ...p, a: [-p.a[0], p.a[1], p.a[2]], b: p.b && [-p.b[0], p.b[1], p.b[2]], bone: m(p.bone), to: m(p.to) }] : [p]; });

export function body(blobs) {
  const small = blobs.map((p) => ({ ...p, a: mul(p.a, K), b: p.b && mul(p.b, K), ra: p.ra * K, rb: p.rb && p.rb * K, k: (p.k ?? 6) * K, bones: ['b'] }));
  const f = makeField(small), field = (x, y, z, near) => f(x * K, y * K, z * K, near) / K;
  const normal = (p, e = 0.5) => unit([field(p[0] + e, p[1], p[2]) - field(p[0] - e, p[1], p[2]), field(p[0], p[1] + e, p[2]) - field(p[0], p[1] - e, p[2]), field(p[0], p[1], p[2] + e) - field(p[0], p[1], p[2] - e)]);
  const onto = (p) => { for (let i = 0; i < 4; i++) p = add(p, normal(p), -field(...p)); return p; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of blobs) for (const [c, r] of [[p.a, p.ra], [p.b ?? p.a, p.rb ?? p.ra]]) for (let i = 0; i < 3; i++) { const w = r * Math.max(1, [p.sx ?? 1, p.sy ?? 1, 1][i]) + 3; lo[i] = Math.min(lo[i], c[i] - w); hi[i] = Math.max(hi[i], c[i] + w); }
  /** Weights of bones: every blob pulls with its bone (`to` at its far end), the nearest most. */
  const solid = blobs.filter((p) => !p.cut && !p.puff).map((p) => ({ p, f: makeField([{ ...p, k: 1 }]) }));
  const skin = (q, soft = 2.2) => {
    const sum = {}; let best = 1e9; const all = solid.map(({ p, f }) => { const d = f(...q); best = Math.min(best, d); return [p, d]; });
    for (const [p, d] of all) { const w = Math.exp(-(d - best) / (p.soft ?? soft)); if (w < 0.01 || d > 8.9 && d > best) continue; /* the field knows no distance above 9 */ let t = 0; if (p.to) { const v = sub(p.b, p.a); t = smooth(0.15, 0.85, dot(sub(q, p.a), v) / dot(v, v)); } sum[p.bone] = (sum[p.bone] ?? 0) + w * (1 - t); if (t) sum[p.to] = (sum[p.to] ?? 0) + w * t; }
    return Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 2);
  };
  const tag = (q) => { let best = 1e9, r = null; for (const { p, f } of solid) { const d = f(...q); if (d < best) { best = d; r = p; } } return r; };
  return {
    blobs, field, normal, onto, skin, tag, lo, hi,
    mesh(cell) {
      const { geometry: g } = sculpt({ blobs: small, joints: { b: { at: [0, 0, 0], to: [0, 1, 0] } }, bounds: [mul(lo, K), mul(hi, K)], cell: cell * K, coat: () => ({ color: new T.Color(), fur: 0 }) });
      const p = g.attributes.position; return { v: Array.from({ length: p.count }, (_, i) => mul([p.getX(i), p.getY(i), p.getZ(i)], 1 / K)), t: [...g.index.array] };
    },
    /** Walk from outside against `dir` until the skin is hit. */
    hit(from, dir) { let p = from; for (let i = 0; i < 200; i++) { const d = field(...p); if (d < 0.05) return p; p = add(p, dir, Math.max(0.1, d * 0.6)); } return null; },
  };
}

/** Quadric edge collapse. care(p): how dear a place is (1 = normal). */
export function simplify({ v, t }, target, care = () => 1) {
  const n = v.length, P = v.map((p) => [...p]), Q = Array.from({ length: n }, () => new Float64Array(10)), near = Array.from({ length: n }, () => new Set()), tri = [], dear = P.map(care);
  for (let i = 0; i < t.length; i += 3) { const a = [t[i], t[i + 1], t[i + 2]]; if (a[0] === a[1] || a[1] === a[2] || a[0] === a[2]) continue; const id = tri.push(a) - 1; a.forEach((k) => near[k].add(id)); }
  for (const a of tri) { const c = cross(sub(P[a[1]], P[a[0]]), sub(P[a[2]], P[a[0]])), l = len(c); if (l < 1e-12) continue; const m = mul(c, 1 / l), d = -dot(m, P[a[0]]), q = [...m, d]; for (const k of a) { let i = 0; for (let x = 0; x < 4; x++) for (let y = x; y < 4; y++) Q[k][i++] += q[x] * q[y] * l; } }
  const err = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const heap = [], stamp = new Uint32Array(n), push = (e) => { let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].c <= heap[i].c) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const r = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k].c < heap[m].c) m = k; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
  const edge = (a, b) => { const q = Q[a].map((x, i) => x + Q[b][i]), mid = mix(P[a], P[b], 0.5); let at = mid, c = err(q, mid); for (const p of [P[a], P[b]]) { const e = err(q, p); if (e < c) { c = e; at = p; } } const l2 = dot(sub(P[a], P[b]), sub(P[a], P[b])); push({ c: (Math.max(0, c) + 1e-3 * l2 * l2) * Math.max(dear[a], dear[b]), a, b, at, s: stamp[a] + stamp[b] }); };
  const seen = new Set(); for (const a of tri) for (let i = 0; i < 3; i++) { const x = Math.min(a[i], a[(i + 1) % 3]), y = Math.max(a[i], a[(i + 1) % 3]), k = x * n + y; if (!seen.has(k)) { seen.add(k); edge(x, y); } }
  let left = tri.length; const dead = new Uint8Array(n);
  for (let pass = 0, before = 0; left > target && before !== left && pass < 40; pass++) { before = left; if (pass) near.forEach((s, x) => s.forEach((i) => tri[i].forEach((y) => { if (x < y) edge(x, y); })));
  while (left > target && heap.length) {
    const { a, b, at, s } = pop(); if (dead[a] || dead[b] || s !== stamp[a] + stamp[b]) continue;
    // No fins and no folded triangles
    const ring = (k) => new Set([...near[k]].flatMap((i) => tri[i])), A = ring(a), B = ring(b); let common = 0; for (const k of A) if (B.has(k) && k !== a && k !== b) common++; if (common > 2) continue;
    let bad = false; for (const k of [a, b]) for (const i of near[k]) { const q = tri[i]; if (q.includes(a) && q.includes(b)) continue; const o = q.map((j) => P[j]), w = q.map((j) => (j === a || j === b ? at : P[j])), u = cross(sub(o[1], o[0]), sub(o[2], o[0])), r = cross(sub(w[1], w[0]), sub(w[2], w[0])); if (dot(u, r) < 0.25 * len(u) * len(r)) bad = true; } if (bad) continue;
    P[a] = [...at]; Q[a] = Q[a].map((x, i) => x + Q[b][i]); dear[a] = Math.max(dear[a], dear[b]); dead[b] = 1; stamp[a]++;
    for (const i of [...near[b]]) { const q = tri[i]; if (q.includes(a)) { for (const k of q) near[k].delete(i); left--; } else { q[q.indexOf(b)] = a; near[a].add(i); } }
    near[b].clear();
    for (const k of new Set([...near[a]].flatMap((i) => tri[i]))) if (k !== a) edge(a, k);
  } }
  const place = new Map(), out = { v: [], t: [] }, used = new Set(); near.forEach((s) => s.forEach((i) => used.add(i)));
  for (const i of used) for (const k of tri[i]) { if (!place.has(k)) place.set(k, out.v.push(P[k]) - 1); out.t.push(place.get(k)); }
  return out;
}

/** Evenly spread places on the skin. where(p, n) → share 0 … 1 */
export function scatter(B, gap, where, seed = 1) {
  const r = rnd(seed), { v, t } = B.rough ??= B.mesh(2), area = [], out = [], cells = new Map(), key = (p) => p.map((x) => Math.floor(x / gap)).join(); let sum = 0;
  for (let i = 0; i < t.length; i += 3) area.push(sum += len(cross(sub(v[t[i + 1]], v[t[i]]), sub(v[t[i + 2]], v[t[i]]))) / 2);
  for (let i = 0; i < (sum / gap / gap) * 14; i++) {
    const x = r() * sum; let a = 0, b = area.length - 1; while (a < b) { const m = (a + b) >> 1; if (area[m] < x) a = m + 1; else b = m; }
    let u = r(), w = r(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const [A, C, D] = [0, 1, 2].map((k) => v[t[a * 3 + k]]), p = add(add(A, sub(C, A), u), sub(D, A), w), n = B.normal(p); if (where(p, n) <= r()) continue;
    const c = p.map((q) => Math.floor(q / gap)); let free = true; for (let X = -1; X < 2 && free; X++) for (let Y = -1; Y < 2 && free; Y++) for (let Z = -1; Z < 2; Z++) if ((cells.get([c[0] + X, c[1] + Y, c[2] + Z].join()) ?? []).some((q) => len(sub(q, p)) < gap)) { free = false; break; }
    if (!free) continue; const k = key(p); cells.set(k, [...(cells.get(k) ?? []), p]); out.push({ p, n });
  }
  return out;
}

/** A mesh in the making. Each vertex: { p, n, kind, tone?, bone: [[name, w] …], e: evil offset, view?: skin point that gives the colour, sway } */
export class Build {
  constructor(B) { this.B = B; this.v = []; this.t = []; }

  skin(cell, target, o = {}) {
    const { B } = this, m = simplify(B.mesh(cell), target, o.care), base = this.v.length;
    for (const q of m.v) { const p = B.onto(q), tag = B.tag(p); this.v.push({ p, n: B.normal(p, o.normal ?? 0.6), kind: KIND[tag.kind ?? 'coat'], tone: tag.tone, wool: tag.wool, bone: B.skin(p), e: o.evil?.(p) ?? [0, 0, 0] }); }
    this.t.push(...m.t.map((i) => i + base)); return this;
  }

  /** Fleece: soft round puffs grow out of the body itself; evil hangs down in wet strands close to the skin, the same mesh. where(p) → 0 … 1 */
  fleece(gap, size, where, seed = 4) {
    const base = this.B, r = rnd(seed), list = scatter(base, gap, where, seed), wool = list.map(({ p, n }) => { const s = size * (0.8 + 0.45 * r()); return { a: add(p, n, -0.32 * s), ra: s, k: 1.7, wool: true, puff: true }; });
    this.base = base; this.B = body([...base.blobs, ...wool]); this.B.skin = base.skin;
    return this;
  }
  /** After skin(): what is wool, how high on its puff, and its evil place. tone(p) → colour */
  strands(tone) {
    const { B, base = B } = this, flat = (p) => { const d = base.field(...p); return add(p, base.normal(p, 1), -d); };
    for (const v of this.v) if (v.wool) {
      const high = (q) => smooth(0.25, 0.75, noise(q[0] * 0.3 + 9, q[1] * 0.035, q[2] * 0.3 + 4)), q = flat(v.p), n = base.normal(q, 1.2), up = base.field(...v.p), down = add([0, -1, 0], n, n[1]), e = add(add(q, n, 0.3 + 3 * high(q)), down, 1.6 * (1 - Math.abs(n[1]))), across = unit(cross([0, 1, 0], n)), slope = (high(add(q, across, 0.6)) - high(add(q, across, -0.6))) * 2.5;
      Object.assign(v, { kind: KIND.wool, tone: tone(v.p), keep: true, tip: base === this.B ? 0.55 : clamp(up / 3.6), sway: high(q), e: sub(e, v.p), wet: unit(add(n, across, -slope)) });
    }
    return this;
  }

  /** Eyebrows: thin, lying on the skin. points [x, y, z] of the left one */
  brow(points, r, tone) {
    for (const s of [1, -1]) { const list = points.map((q) => this.B.onto([q[0] * s, q[1], q[2]])).map((q, i) => [...add(q, this.B.normal(q), 0.1), r * Math.sin(Math.PI * (0.15 + (0.75 * i) / (points.length - 1)))]); this.tube(list, 'head', { sides: 5, kind: 'skin', tone, up: [0.3 * s, 0.2, 1] }); }
    return this;
  }

  /** Locks of hair or feathers: flat, folded along the middle. flow(p, n) → direction; o: long, wide, rows, lift, fold, droop, blunt (feather) */
  locks(list, flow, o = {}) {
    const { long = 8, wide = 2, rows = 2, lift = 0.25, fold = 0.35, droop = 0.5, seed = 5, blunt = 0, vary = 0.35, kind = 'tuft', tone, wet = 1, root = -0.4, own = false, bone, sway = 0.6 } = o, r = rnd(seed), { B } = this;
    let nr = 0;
    for (const { p, n, L = 1, W = 1, dir } of list) {
      const dye = Array.isArray(tone) ? tone[(nr++ * 7) % tone.length] : tone;
      const l = long * L * (1 - vary + 2 * vary * r()), w = wide * W * (1 - vary * 0.6 + 1.2 * vary * r()), f0 = dir ?? flow(p, n, r), f = unit(add(f0, n, -dot(f0, n))), side = unit(cross(f, n)), b = bone ? [[bone, 1]] : B.skin(p), base = this.v.length;
      let q = add(p, n, root), d = unit(add(f, n, lift));
      for (let i = 0; i <= rows; i++) {
        const t = i / rows, half = w * (blunt ? Math.sqrt(Math.max(0, 1 - ((t - 0.35) / 0.66) ** 2 * (t > 0.35 ? 1 : 0.35))) : Math.pow(Math.sin(Math.PI * Math.min(0.98, 0.28 + 0.7 * t)), 0.9)), up = unit(cross(side, d)), top = dot(up, n) < 0 ? mul(up, -1) : up;
        const evil = wet ? add(mul(n, -0.35 * lift * l * t * wet), [0, -1, 0], 0.22 * l * t * wet) : [0, 0, 0], last = i === rows && !blunt;
        for (const k of last ? [0] : [-1, 0, 1]) this.v.push({ p: add(add(q, side, k * half), top, (k ? -fold * half : 0)), n: unit(add(add(top, side, k * 0.5), n, 0.6)), kind: KIND[kind], tone: dye, bone: b, view: own ? undefined : add(p, f, l * t * 0.6), at: n, sway: sway * t * t * l * 0.1, e: k ? add(evil, side, -k * half * 0.45 * wet) : evil, tip: t });
        if (i) { const a = base + (i - 1) * 3, c = base + i * 3; if (last) this.t.push(a, c, a + 1, a + 1, c, a + 2); else this.t.push(a, c, a + 1, a + 1, c, c + 1, a + 1, c + 1, a + 2, a + 2, c + 1, c + 2); }
        d = unit(add(d, [0, -1, 0], (droop * 1.2) / rows)); q = add(q, d, l / rows);
      }
    }
    return this;
  }

  /** Tube through points [x, y, z, r, tone?]: horns, legs of birds, tails. */
  tube(points, bone, { sides = 6, kind = 'horn', tone, evil, flat = 1, view = false, bones, cap = true, up = [0, 0, 1] } = {}) {
    const base = this.v.length, n = points.length;
    points.forEach((q, i) => {
      const p = q.slice(0, 3), d = unit(sub(points[Math.min(n - 1, i + 1)].slice(0, 3), points[Math.max(0, i - 1)].slice(0, 3))); let s = cross(d, up); if (len(s) < 0.1) s = cross(d, [1, 0, 0]); s = unit(s); const u = unit(cross(s, d));
      for (let k = 0; k < sides; k++) { const a = (k / sides) * 6.2832, o = add(mul(s, Math.cos(a)), u, Math.sin(a)), x = add(add(p, s, Math.cos(a) * q[3]), u, Math.sin(a) * q[3] * flat); this.v.push({ p: x, n: unit(o), kind: KIND[kind], tone: q[4] ?? tone, bone: bones?.[i] ?? [[bone, 1]], e: evil?.(x, i / (n - 1)) ?? [0, 0, 0], own: !view }); }
      if (i) for (let k = 0; k < sides; k++) { const a = base + (i - 1) * sides + k, b = base + (i - 1) * sides + ((k + 1) % sides); this.t.push(a, b, a + sides, b, b + sides, a + sides); }
    });
    if (cap) for (const at of [0, n - 1]) { const q = points[at], c = this.v.length, d = unit(sub(q.slice(0, 3), points[at ? n - 2 : 1].slice(0, 3))); this.v.push({ ...this.v[base + at * sides], p: add(q.slice(0, 3), d, q[3] * 0.6), n: d }); for (let k = 0; k < sides; k++) { const a = base + at * sides + k, b = base + at * sides + ((k + 1) % sides); this.t.push(...(at ? [a, b, c] : [b, a, c])); } }
    return this;
  }

  /** Leaf with thickness: ears, combs, webs. rows: [centre x, y, z, half width]; side: across, face: where its inside looks */
  leaf(rows, side, face, bone, { tone, inner, cup = 0.35, thick = 0.5, evil, kind = 'coat', seen = true, cols = 4, edge } = {}) {
    // Rounder between the given rows
    if (cols > 3) rows = rows.flatMap((q, i) => (i ? [q.map((_, k) => { const a = rows[Math.max(0, i - 2)][k], b = rows[i - 1][k], c = q[k], d = rows[Math.min(rows.length - 1, i + 1)][k]; return Math.max(k === 3 ? 0.2 : -1e9, (9 * (b + c) - a - d) / 16); }), q] : [q]));
    side = unit(side); face = unit(face);
    for (const back of [0, 1]) {
      const base = this.v.length;
      rows.forEach((q, i) => { const t = i / (rows.length - 1); for (let k = 0; k <= cols; k++) { const u = (k / cols) * 2 - 1, h = q[3], c = cup * h * (u * u - 1) - (back ? thick * (1 - u * u) * (h > 0.2 ? 1 : 0) : 0), p = add(add(q.slice(0, 3), side, u * h), face, c); this.v.push({ p, n: unit(add(mul(face, back ? -1 : 1), side, (back ? 1 : -1) * u * 0.7)), kind: KIND[kind], tone: back ? tone : Math.abs(u) > 0.8 ? (edge ?? tone) : (inner ?? tone), bone: [[bone, 1]], e: evil?.(p, t) ?? [0, 0, 0], own: !seen, sway: 0 }); } });
      for (let i = 1; i < rows.length; i++) for (let k = 0; k < cols; k++) { const a = base + (i - 1) * (cols + 1) + k, c = a + cols + 1, f = [a, a + 1, c, a + 1, c + 1, c], g = cross(sub(this.v[a + 1].p, this.v[a].p), sub(this.v[c].p, this.v[a].p)), ok = dot(g, face) * (back ? -1 : 1) >= 0; for (let j = 0; j < 6; j += 3) this.t.push(f[j], ...(ok ? [f[j + 1], f[j + 2]] : [f[j + 2], f[j + 1]])); }
    }
    return this;
  }

  /** The visible half of an eyeball; the shader draws iris, pupil and lids from the direction kept in e. */
  eye([x, y, z], r, look, bone, iris, { rings = 8, sides = 14, tall = 1, out = 0.46 } = {}) {
    const g = unit(look), skin = (this.base ?? this.B).hit(add([x, y, z], g, 14), mul(g, -1)); if (skin) [x, y, z] = add(skin, g, -r * (1 - out)); // it looks out by the same share everywhere
    for (const s of [1, -1]) {
      const f = unit([look[0] * s, look[1], look[2]]), side = unit(cross([0, 1, 0], f)), up = cross(f, side), base = this.v.length;
      for (let i = 0; i <= rings; i++) for (let k = 0; k < (i ? sides : 1); k++) { const a = (i / rings) * 1.9, b = (k / sides) * 6.2832, l = [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)], d = add(add(mul(side, l[0]), up, l[1] * tall), f, l[2]); this.v.push({ p: add([x * s, y, z], d, r), n: unit(d), kind: KIND.eye, tone: iris, bone: [[bone, 1]], e: mul(l, r), own: true }); }
      for (let i = 1; i <= rings; i++) for (let k = 0; k < sides; k++) { const at = (j, m) => (j ? base + 1 + (j - 1) * sides + (m % sides) : base), a = at(i - 1, k), b = at(i, k), c = at(i, k + 1), d = at(i - 1, k + 1); this.t.push(a, b, c); if (i > 1) this.t.push(a, c, d); }
    }
    return this;
  }
}
