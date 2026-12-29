// Small mesh tools for the baker. A mesh is { p: [[x,y,z]], n, w: [{bone: weight}], a: {name: [[...]]}, m: [morphs][vertex][3], tri: [[a,b,c]] }.
const { abs, hypot, max, min, sqrt } = Math;
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mixW = (a, b, k) => { const o = {}; for (const n in a) o[n] = a[n] * (1 - k); for (const n in b) o[n] = (o[n] ?? 0) + b[n] * k; return o; };

export function normals(p, tri) { const n = p.map(() => [0, 0, 0]); for (const [a, b, c] of tri) { const f = cross(sub(p[b], p[a]), sub(p[c], p[a])); for (const v of [a, b, c]) { n[v][0] += f[0]; n[v][1] += f[1]; n[v][2] += f[2]; } } return n.map(unit); }

/** Average with the neighbours. */
export function relax(m, times, hold = () => 0) { const N = m.p.map(() => new Set()); for (const t of m.tri) for (let i = 0; i < 3; i++) { N[t[i]].add(t[(i + 1) % 3]); N[t[i]].add(t[(i + 2) % 3]); } for (let k = 0; k < times; k++) m.p = m.p.map((p, i) => { if (!N[i].size) return p; const q = [0, 0, 0]; for (const j of N[i]) { q[0] += m.p[j][0]; q[1] += m.p[j][1]; q[2] += m.p[j][2]; } const h = hold(i); return mix(q.map((x) => x / N[i].size), p, 0.4 + 0.6 * h); }); return m; }

/** Even out the bone weights, so that cloth bends softly and cuts run smoothly. */
export function calm(m, times) { const N = m.p.map(() => new Set()); for (const t of m.tri) for (let i = 0; i < 3; i++) { N[t[i]].add(t[(i + 1) % 3]); N[t[i]].add(t[(i + 2) % 3]); } for (let k = 0; k < times; k++) m.w = m.w.map((w, i) => { const o = {}, n = N[i].size; for (const b in w) o[b] = w[b] * 0.4; for (const j of N[i]) for (const b in m.w[j]) o[b] = (o[b] ?? 0) + m.w[j][b] * 0.6 / n; return o; }); return m; }

/** Halve all edges; the new points follow a gentle curve. */
export function refine(m) { const E = new Map(), n = normals(m.p, m.tri), mid = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; if (!E.has(k)) { const c = mix(m.p[a], m.p[b], 0.5), d = sub(m.p[b], m.p[a]), bend = (dot(n[a], d) * -1 + dot(n[b], d)) * 0.11, q = unit(mix(n[a], n[b], 0.5)); E.set(k, m.p.length); m.p.push(add(c, q, bend)); m.w.push(mixW(m.w[a], m.w[b], 0.5)); for (const s in m.a) m.a[s].push(mix(m.a[s][a], m.a[s][b], 0.5)); } return E.get(k); }; const tri = []; for (const [a, b, c] of m.tri) { const x = mid(a, b), y = mid(b, c), z = mid(c, a); tri.push([a, x, z], [x, b, y], [z, y, c], [x, y, z]); } m.tri = tri; return m; }

/** Cut away where g(point, weights) > 0. Points on the cut are marked in m.cut. */
export function clip(m, g) {
  const G = m.p.map((p, i) => g(p, m.w[i])), E = new Map(), tri = []; m.cut ??= new Set();
  const at = (a, b) => { const k = a < b ? `${a},${b}` : `${b},${a}`; if (!E.has(k)) { const t = G[a] / (G[a] - G[b]); E.set(k, m.p.length); m.p.push(mix(m.p[a], m.p[b], t)); m.w.push(mixW(m.w[a], m.w[b], t)); for (const s in m.a) m.a[s].push(mix(m.a[s][a], m.a[s][b], t)); if (m.m) for (const q of m.m) q.push(mix(q[a], q[b], t)); G.push(0); m.cut.add(m.p.length - 1); } return E.get(k); };
  for (const t of m.tri) { const poly = []; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (G[a] <= 0) poly.push(a); if ((G[a] <= 0) !== (G[b] <= 0)) poly.push(at(a, b)); } for (let i = 2; i < poly.length; i++) tri.push([poly[0], poly[i - 1], poly[i]]); }
  m.tri = tri; return m;
}
export const border = (m) => { const E = new Map(); for (const t of m.tri) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], k = a < b ? `${a},${b}` : `${b},${a}`; E.set(k, E.has(k) ? null : [a, b]); } return [...E.values()].filter(Boolean); };
/** Fold the open edges inwards, so that cloth looks thick. */
export function hem(m, deep = 0.006, back = 0.004) { const n = normals(m.p, m.tri), IN = new Map(), B = border(m), side = new Map(); for (const [a, b] of B) { const d = unit(sub(m.p[b], m.p[a])); for (const v of [a, b]) side.set(v, add(side.get(v) ?? [0, 0, 0], cross(d, n[v]))); } const inner = (v) => { if (!IN.has(v)) { IN.set(v, m.p.length); m.p.push(add(add(m.p[v], n[v], -deep), unit(side.get(v)), -back)); m.w.push(m.w[v]); for (const s in m.a) m.a[s].push(m.a[s][v]); } return IN.get(v); }; for (const [a, b] of B) { const c = inner(a), d = inner(b); m.tri.push([a, c, b], [b, c, d]); } m.n = m.p.map((_, i) => n[i]); for (const [v, i] of IN) m.n[i] = n[v]; return m; }
export function compact(m) { const id = new Map(), keep = []; m.tri = m.tri.map((t) => t.map((v) => { if (!id.has(v)) { id.set(v, keep.length); keep.push(v); } return id.get(v); })); const pick = (l) => keep.map((v) => l[v]); m.p = pick(m.p); m.w = pick(m.w); if (m.n) m.n = pick(m.n); for (const s in m.a) m.a[s] = pick(m.a[s]); if (m.m) m.m = m.m.map(pick); if (m.mn) m.mn = m.mn.map(pick); return m; }

/** free: open edges may shrink too (for the far levels).
 * Fewer triangles by pulling a point onto its neighbour where it costs least shape; the points that stay keep everything. weight(v): how precious, Infinity: stays */
export function thin(m, goal, weight = () => 1, free = false) {
  if (m.tri.length <= goal) return m; const key = (p) => p.map((x) => Math.round(x * 2e4)).join(), W = new Map(), id = m.p.map((p) => { const k = key(p); if (!W.has(k)) W.set(k, W.size); return W.get(k); }), copies = []; id.forEach((g, v) => (copies[g] ??= []).push(v));
  const P = copies.map((c) => m.p[c[0]]), tris = m.tri.map((t) => t.slice()), alive = tris.map(() => true), at = P.map(() => new Set()), Q = P.map(() => new Float64Array(10)); let count = 0;
  tris.forEach((t, i) => { const g = t.map((v) => id[v]); if (g[0] === g[1] || g[1] === g[2] || g[0] === g[2]) { alive[i] = false; return; } count++; g.forEach((x) => at[x].add(i)); const f = cross(sub(P[g[1]], P[g[0]]), sub(P[g[2]], P[g[0]])), l = hypot(...f) || 1e-12, n = f.map((x) => x / l), d = -dot(n, P[g[0]]), q = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d]; for (const x of g) for (let k = 0; k < 10; k++) Q[x][k] += q[k] * l; });
  if (free) { // planes standing on the open edges keep hems and cuffs where they are
    const E = new Map(); tris.forEach((t, i) => { if (alive[i]) { const g = t.map((v) => id[v]); for (let k = 0; k < 3; k++) { const a = g[k], b = g[(k + 1) % 3], e = a < b ? `${a},${b}` : `${b},${a}`; E.set(e, E.has(e) ? null : [a, b, g[(k + 2) % 3]]); } } });
    for (const e of E.values()) if (e) { const [a, b, o] = e, d = sub(P[b], P[a]), n = unit(cross(d, cross(d, sub(P[o], P[a])))), w = -dot(n, P[a]), s = 4 * dot(d, d), q = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * w, n[1] * n[1], n[1] * n[2], n[1] * w, n[2] * n[2], n[2] * w, w * w]; for (const x of [a, b]) for (let k = 0; k < 10; k++) Q[x][k] += q[k] * s; }
  }
  const cost = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const gid = (i) => tris[i].map((v) => id[v]), open = P.map(() => false); { const E = new Map(); tris.forEach((t, i) => { if (alive[i]) { const g = gid(i); for (let k = 0; k < 3; k++) { const a = g[k], b = g[(k + 1) % 3], e = a < b ? `${a},${b}` : `${b},${a}`; E.set(e, (E.get(e) ?? 0) + 1); } } }); for (const [e, n] of E) if (n === 1 && !free) for (const x of e.split(',')) open[x] = true; }
  const near = (u) => { const s = new Set(); for (const i of at[u]) for (const x of gid(i)) if (x !== u) s.add(x); return s; }, WT = copies.map((c) => weight(c[0]));
  const best = (u) => { if (open[u] || WT[u] === Infinity || copies[u].length > 1 || !at[u].size) return null; let b = null; for (const v of near(u)) { const c = (cost(Q[u], P[v]) + 1e-9 * hypot(...sub(P[u], P[v])) + 2e-5 * hypot(...sub(P[u], P[v])) ** 3) * WT[u]; if (!b || c < b[0]) b = [c, v]; } return b; };
  const heap = [], up = (e) => { heap.push(e); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; }, stamp = P.map(() => 0), push = (u) => { const b = best(u); stamp[u]++; if (b) up([b[0], u, b[1], stamp[u]]); };
  P.forEach((_, u) => push(u));
  while (count > goal && heap.length) {
    const [, u, v, s] = pop(); if (s !== stamp[u] || !at[u].size) continue; const uv = [...at[u]].filter((i) => gid(i).includes(v)); if (uv.length !== 2 && !(free && uv.length === 1)) continue; const nu = near(u), nv = near(v); let common = 0; for (const x of nu) if (nv.has(x)) common++; if (common !== uv.length) continue;
    const old = copies[u][0], targets = new Set(uv.map((i) => tris[i].find((x) => id[x] === v))); if (targets.size !== 1) continue; const to = [...targets][0]; let bad = false; for (const i of at[u]) if (!uv.includes(i)) { const g = gid(i), a = g.map((x) => P[x]), b = g.map((x) => P[x === u ? v : x]), n0 = cross(sub(a[1], a[0]), sub(a[2], a[0])), n1 = cross(sub(b[1], b[0]), sub(b[2], b[0])); if (dot(n0, n1) < 0.35 * hypot(...n0) * hypot(...n1)) { bad = true; break; } } if (bad) continue;
    for (const i of uv) { alive[i] = false; count--; for (const x of gid(i)) at[x].delete(i); } for (const i of [...at[u]]) { tris[i] = tris[i].map((x) => (x === old ? to : x)); at[v].add(i); } at[u].clear(); for (let k = 0; k < 10; k++) Q[v][k] += Q[u][k]; for (const x of [v, ...near(v)]) push(x);
  }
  return compact({ ...m, a: { ...m.a }, tri: tris.filter((_, i) => alive[i]) });
}

/** Fewer triangles for bare arms: `keep` points of each open end stay, spread evenly, else it ends in a spike below the sleeve. */
export function thinArm(m, goal, _weight, _free, keep = 7) {
  const key = (v) => m.p[v].map((x) => Math.round(x * 2e4)).join(), E = new Map(), rim = new Map(), stay = new Set();
  for (const t of m.tri) for (let k = 0; k < 3; k++) { const a = key(t[k]), b = key(t[(k + 1) % 3]), e = a < b ? `${a}|${b}` : `${b}|${a}`, q = E.get(e); if (q) q.n++; else E.set(e, { n: 1, l: [t[k], t[(k + 1) % 3]] }); }
  for (const { n, l } of E.values()) if (n === 1) for (const v of l) rim.set(key(v), m.p[v]);
  for (const side of [1, -1]) { const l = [...rim].filter(([, p]) => p[0] * side > 0), got = []; while (got.length < Math.min(keep, l.length)) { const next = got.length ? l.reduce((a, b) => (Math.min(...got.map((g) => hypot(...sub(g[1], b[1])))) > Math.min(...got.map((g) => hypot(...sub(g[1], a[1])))) ? b : a)) : l[0]; got.push(next); stay.add(next[0]); } }
  return thin(m, goal, (v) => (stay.has(key(v)) ? Infinity : 1), true);
}

/** Rays against triangles. */
export function caster(p, tri) { const T = tri.map(([a, b, c]) => [p[a], sub(p[b], p[a]), sub(p[c], p[a])]); return (o, d, far = true) => { let best = null; for (const [a, e, f] of T) { const h = cross(d, f), q = dot(e, h); if (abs(q) < 1e-12) continue; const s = sub(o, a), u = dot(s, h) / q; if (u < -1e-6 || u > 1 + 1e-6) continue; const r = cross(s, e), v = dot(d, r) / q; if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = dot(f, r) / q; if (t > 1e-5 && (best === null || (far ? t > best : t < best))) best = t; } return best; }; }
export { sqrt };
