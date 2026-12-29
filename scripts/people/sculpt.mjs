// Shapes a head after a drawn model sheet: rings of the base mesh around lids and lips, the profile line and outlines get measured places, a smooth warp of space takes everything else along.

const { abs, hypot, max, min, sin, sqrt } = Math, S3 = [0, 1, 2];
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const dist = (a, b) => hypot(...a.map((x, k) => x - b[k]));
/** Point of a polyline at the share t of its length. */
export function along(line, t) { const L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + dist(line[i], line[i - 1])); const s = clamp(t) * L.at(-1); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return line[i].map((x, q) => lerp(line[i - 1][q], x, k)); }
/** Smooth curve through points, as a fine polyline. */
export function curve(p, n = 8) { const o = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n; o.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } } o.push(p.at(-1)); return o; }
/** Value of a table [[x, y], …] at x. */
export function table(l, x) { if (x <= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const k = (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return lerp(l[i - 1][1], l[i][1], k * k * (3 - 2 * k) * 0.35 + k * 0.65); } return l.at(-1)[1]; }

/** Smooth displacement field through handles [place, shift] (kernel r plus a linear part). */
export function warp(H, soft = 0) {
  const n = H.length, N = n + 4, M = Array.from({ length: N }, () => new Float64Array(N + 3)), c = S3.map((k) => H.reduce((s, h) => s + h[0][k], 0) / n), R = 0.1, u = H.map((h) => h[0].map((x, k) => (x - c[k]) / R));
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] = i === j ? -(H[i][2] ?? soft) : hypot(u[i][0] - u[j][0], u[i][1] - u[j][1], u[i][2] - u[j][2]); M[i][n] = M[n][i] = 1; for (const k of S3) { M[i][n + 1 + k] = M[n + 1 + k][i] = u[i][k]; M[i][N + k] = H[i][1][k]; } }
  for (let i = 0; i < N; i++) { let p = i; for (let r = i + 1; r < N; r++) if (abs(M[r][i]) > abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; const a = M[i]; for (let r = i + 1; r < N; r++) { const b = M[r], f = b[i] / a[i]; if (f) for (let k = i; k < N + 3; k++) b[k] -= f * a[k]; } }
  const X = Array.from({ length: N }, () => [0, 0, 0]); for (let i = N - 1; i >= 0; i--) for (const k of S3) { let s = M[i][N + k]; for (let j = i + 1; j < N; j++) s -= M[i][j] * X[j][k]; X[i][k] = s / M[i][i]; }
  return (p) => { const q = p.map((x, k) => (x - c[k]) / R), o = [0, 0, 0]; for (let i = 0; i < n; i++) { const r = hypot(q[0] - u[i][0], q[1] - u[i][1], q[2] - u[i][2]), x = X[i]; o[0] += r * x[0]; o[1] += r * x[1]; o[2] += r * x[2]; } for (const k of S3) o[k] += X[n][k] + q[0] * X[n + 1][k] + q[1] * X[n + 2][k] + q[2] * X[n + 3][k]; return o; };
}

/** Neighbours, edge loops and the mirror image of vertices of the base mesh. */
export function topology(B, group = 'body') {
  const nb = new Map(), fs = new Map(), of = (m, k, d) => m.get(k) ?? m.set(k, d()).get(k); for (const f of B.faces) if (f.g === group) f.v.forEach((v, i) => { of(nb, v, () => new Set()).add(f.v[(i + 1) % f.v.length]).add(f.v.at(i - 1)); of(fs, v, () => []).push(f.v); });
  const next = (a, b) => { const n = [...nb.get(b)]; if (n.length !== 4) return null; const near = new Set(fs.get(b).filter((f) => f.includes(a)).flat()); return n.find((x) => !near.has(x)) ?? null; };
  const loop = (a, b) => { const l = [a, b]; for (let i = 0; i < 200; i++) { const c = next(l.at(-2), l.at(-1)); if (c === null) throw new Error(`open loop at ${l.at(-1)}`); if (c === a) return l; l.push(c); } throw new Error('endless loop'); };
  const V = B.V, cell = new Map(), key = (x, y, z) => [x, y, z].map((q) => Math.round(q * 20)).join(); for (let v = 0; v < V.length / 3; v++) of(cell, key(V[v * 3], V[v * 3 + 1], V[v * 3 + 2]), () => []).push(v);
  const twin = (v) => { let b = v, bd = 1e9; const p = [-V[v * 3], V[v * 3 + 1], V[v * 3 + 2]]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const u of cell.get(key(p[0] + i / 20, p[1] + j / 20, p[2] + k / 20)) ?? []) { const d = hypot(V[u * 3] - p[0], V[u * 3 + 1] - p[1], V[u * 3 + 2] - p[2]); if (d < bd) { bd = d; b = u; } } return b; };
  return { nb, loop, twin };
}

/**
 * @param {object} B base @param {Float64Array} A its points, changed in place @param {object} D the drawing: measured places in metres, right half of the front view (x > 0)
 * @returns {{ move: (M: Float64Array) => Float64Array, eye: { at: number[], r: number }, rings: object }} move takes other states of the face along
 */
export function sculpt(B, A, D) {
  const { nb, loop, twin } = topology(B), at = (M, v) => [M[v * 3], M[v * 3 + 1], M[v * 3 + 2]], steps = [], low = D.from, top = low + 0.045, N = A.length / 3, body = [...B.groups.body], { c: C, r: R } = D.eye;
  const run = (F, M) => { for (let v = 0; v < N; v++) { const y = M[v * 3 + 1]; if (y < low) continue; const p = at(M, v), d = F(p), k = smooth(low, top, y); for (const i of S3) M[v * 3 + i] += d[i] * k; } };
  /** goal: vertex of the right half → place; the other side follows as its mirror image. */
  const bend = (goal, soft) => { const H = [], used = new Set(), put = (v, q, s) => { if (used.has(v)) return; used.add(v); const p = at(A, v); H.push([p, S3.map((k) => q[k] - p[k]), s]); }; for (const [v, q, s] of goal) { const m = twin(v); if (m === v) put(v, [0, q[1], q[2]], s); else { put(v, q, s); put(m, [-q[0], q[1], q[2]], s); } } for (const v of rest) put(v, at(A, v)); const F = warp(H, soft); run(F, A); steps.push(F); };
  /** The marked box also holds some skull above and behind the ear; an exact ear leaves it out. */
  const isEar = (v) => { const [x, y, z] = at(B.V, v); return D.inside.ear([x, y, z]) && (!D.ear.exact || y < 7.39 && (z > 0.36 || x > 0.76)); };
  const rest = body.filter((v, i) => { const y = A[v * 3 + 1]; return y > low - 0.03 && y < low + 0.012 && i % 5 === 0; }), goal = [], ball = (x, y, r) => { const q = r * r - (x - C[0]) ** 2 - (y - C[1]) ** 2; return C[2] + sqrt(max(q, (r * 0.3) ** 2)); };

  // lids: rings from the rim outwards; the upper ones form the fold over the lid
  const E = D.eye, up = curve(E.upper), dn = curve(E.lower), lids = E.rings.map(({ from: [a, b], up: [uo, uz], low: [lo, lz], tip }) => { const l = loop(a, b); return l.map((v, i) => { const upper = i >= 21 || i <= 9, t = upper ? ((i + 7) % 28) / 16 : (21 - i) / 12, L = upper ? up : dn, [x, y] = along(L, t), [x1, y1] = along(L, t - 0.03), [x2, y2] = along(L, t + 0.03), s = hypot(x2 - x1, y2 - y1), side = clamp(4 * t * (1 - t) * 1.6), o = upper ? lerp(tip, uo, side) : lerp(tip, lo, side), z = upper ? lerp(lz, uz, side) : lz, n = (upper ? 1 : -1), e = t < 0.5 ? -1 : 1, q = 1 - side, px = x + (n * -(y2 - y1) / s * (1 - q) + e * q) * o, py = y + n * (x2 - x1) / s * (1 - q) * o; return [v, [px, py, ball(px, py, R + z)]]; }); });
  const pocket = []; { const seen = new Set(lids.flatMap((l) => l.map((x) => x[0]))); let front = lids[0].map((x) => x[0]); for (let k = 1; k < 6; k++) { const n = new Set(); for (const v of front) for (const u of nb.get(v)) if (!seen.has(u)) { seen.add(u); n.add(u); } front = [...n]; pocket.push(front); } }
  for (const l of lids) goal.push(...l);
  // lips: rings from the skin above the lips to the line where they meet
  const Q = D.mouth, line = curve(Q.line), top2 = curve(Q.upper), bot = curve(Q.lower); for (const { from: [a, b], k, up: zu, low: zl, out = 0 } of Q.rings) loop(a, b).forEach((v, i) => { if (i > 19) return; const upper = i <= 11, t = upper ? i / 11 : (19 - i) / 8, tt = t, m = along(line, tt), o = along(upper ? top2 : bot, tt), e = 1 - t ** 4, x = lerp(o[0], m[0], k), y = lerp(o[1], m[1], k) + (upper ? 1 : -1) * out * (0.35 + 0.65 * e), px = x + out * (1 - e); goal.push([v, [px, y, table(Q.depth, px) + (upper ? zu : zl) * e]]); });
  // profile: the middle line between known marks
  for (const { v, line: l } of D.profile) { const p = v.map((x) => at(A, x)), L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + dist(p[i], p[i - 1])); const c = curve(l.map(([y, z]) => [0, y, z])); v.forEach((x, i) => goal.push([x, along(c, L[i] / L.at(-1))])); }
  for (const [v, x, y, z] of D.marks) goal.push([v, [x, y, z]]);
  { const e = body.filter(isEar), box = S3.map((k) => e.reduce(([a, b], v) => [min(a, A[v * 3 + k]), max(b, A[v * 3 + k])], [Infinity, -Infinity])), to = [null, D.ear.y, D.ear.z]; e.forEach((v, i) => { if (i % 6) return; const p = at(A, v), q = [1, 2].map((k) => lerp(...to[k], (p[k] - box[k][0]) / (box[k][1] - box[k][0]))); goal.push([v, [D.ear.out ? D.ear.x - D.ear.wide + (table(D.ear.out, q[0]) - D.ear.x + D.ear.wide) * (1 - ((box[0][1] - p[0]) / (box[0][1] - box[0][0])) ** 1.5) : D.ear.wide ? D.ear.x - D.ear.wide * ((box[0][1] - p[0]) / (box[0][1] - box[0][0])) ** 1.7 : D.ear.x + (p[0] - box[0][1]) * 1.15, ...q], D.ear.soft ?? 0.02]); }); }
  bend(goal, 0.0004);
  // outlines and depths: whatever vertex lies there now is moved to the measured place
  const fixed = goal.filter((_, i) => i % 2 === 0), inFace = new Set(body.filter((v) => D.inside.face(at(B.V, v)))), inNeck = new Set(body.filter((v) => D.inside.neck(at(B.V, v)))), sets = { face: [...inFace], neck: [...inNeck], skull: body.filter((v) => D.inside.skull(at(B.V, v))) };
  for (let round = 0; round < (D.rounds ?? 5); round++) {
    const more = []; for (const { set, axis, line: l } of D.outlines) { const c = curve(l), n = l.length * 2; for (let i = 0; i <= n; i++) { const t = i / n, p = along(c, t), a = along(c, t - 0.02), b = along(c, t + 0.02), s = hypot(b[0] - a[0], b[1] - a[1]) || 1, T = [(b[0] - a[0]) / s, (b[1] - a[1]) / s], nn = [-T[1], T[0]]; let best = -1, bd = -1e9; for (const v of sets[set]) { const q = [A[v * 3 + axis], A[v * 3 + 1]]; if (axis === 0 && q[0] < -1e-4) continue; const d = [q[0] - p[0], q[1] - p[1]]; if (abs(d[0] * T[0] + d[1] * T[1]) > 0.006) continue; const h = d[0] * nn[0] + d[1] * nn[1]; if (h > bd) { bd = h; best = v; } } if (best < 0 || abs(bd) > 0.06) continue; const q = at(A, best); q[axis] -= nn[0] * bd; q[1] -= nn[1] * bd; more.push([best, q, 0.05]); } }
    for (const [x, y, z] of D.depths) { let best = -1, bd = 1e9; for (const v of sets.face) { const d = hypot(A[v * 3] - x, A[v * 3 + 1] - y); if (d < 0.02 && d - A[v * 3 + 2] * 0.3 < bd) { bd = d - A[v * 3 + 2] * 0.3; best = v; } } if (best >= 0) more.push([best, [A[best * 3], A[best * 3 + 1], z], 0.04]); }
    const has = new Set(more.map((m) => m[0])); bend([...fixed.filter((f) => !has.has(f[0])), ...more], 0.002);
  }
  // exact lids and the pocket behind them, close to the ball
  const before = A.slice(), pin = (v, q) => { for (const [u, s] of [[v, 1], [twin(v), -1]]) { A[u * 3] = q[0] * s; A[u * 3 + 1] = q[1]; A[u * 3 + 2] = q[2]; } }; for (const l of lids.slice(0, 4)) for (const [v, q] of l) pin(v, q);
  pocket.forEach((l, i) => { for (const v of l) { const p = at(A, v), d = S3.map((k) => p[k] - C[k]), s = hypot(...d), r = R - 0.0008 - 0.0012 * i; pin(v, S3.map((k) => C[k] + d[k] / s * r)); } });
  // ears that show as a whole keep the form of the base ear inside the measured outline; the skull around them is drawn smooth again (ear.root: [height, x] of the root, where the jaw is narrower than the skull)
  if (D.ear.exact) {
    const e = body.filter(isEar), own = new Set(e), P = e.map((v) => at(B.V, v)), box = S3.map((k) => [min(...P.map((q) => q[k])), max(...P.map((q) => q[k]))]), share = (q, k) => (q[k] - box[k][0]) / (box[k][1] - box[k][0]), root = D.ear.x - D.ear.wide, N = 12, far = Array(N + 1).fill(0);
    for (const q of P) { const j = Math.round(share(q, 1) * N); far[j] = max(far[j], q[0]); } for (let r = 0; r < 2; r++) for (let j = 0; j <= N; j++) far[j] = max(far[j], 0.5 * ((far[j - 1] ?? 0) + (far[j + 1] ?? 0)));
    const deep = new Map(e.filter((v) => [...nb.get(v)].some((u) => !own.has(u))).map((v) => [v, 0])); for (let k = 1; k < 3; k++) for (const [v, d] of [...deep]) if (d === k - 1) for (const u of nb.get(v)) if (own.has(u) && !deep.has(u)) deep.set(u, k); // steps from the root
    e.forEach((v, i) => { const q = P[i], j = share(q, 1) * N, a = min(N - 1, j | 0), rim = lerp(far[a], far[a + 1], j - a), t = clamp((q[0] - box[0][0]) / (rim - box[0][0])), y = lerp(...D.ear.y, share(q, 1)); pin(v, [lerp(D.ear.root ? table(D.ear.root, y) : root, table(D.ear.out, y), t * ([0, 0.5, 0.85][deep.get(v)] ?? 1)), y, lerp(...D.ear.z, share(q, 2))]); });
    const near = new Map(e.map((v) => [v, 0])); let front = e; for (let k = 1; k <= (D.ear.ring ?? 5); k++) { const n = []; for (const v of front) for (const u of nb.get(v)) if (!near.has(u)) { near.set(u, k); n.push(u); } front = n; }
    const list = [...near.keys()].filter((v) => !own.has(v)), relax = (n) => { for (let r = 0; r < n; r++) for (const v of list) { const l = [...nb.get(v)]; pin(v, S3.map((k) => l.reduce((s, u) => s + A[u * 3 + k], 0) / l.length)); } }; relax(60);
    // a bald skull is a smooth dome through the measured half axes
    if (D.dome) { const { c: [yc, zc], wide, up: hi, down, back, front: fore, brow, p = 2.3 } = D.dome;
      for (const v of body) { const q = at(A, v); if (q[0] < -1e-4 || own.has(v) || q[1] < yc - down) continue; const y = q[1] - yc, z = q[2] - zc, r = ((abs(q[0]) / wide) ** p + (abs(y) / (y > 0 ? hi : down)) ** p + (abs(z) / (z > 0 ? fore : back)) ** p) ** (1 / p), s = smooth(0, 0.05, z), low2 = lerp(yc - down * 0.9, brow, s), w = smooth(low2, low2 + lerp(0.045, 0.02, s), q[1]); if (r > 0.3) pin(v, S3.map((k) => lerp(q[k], [0, yc, zc][k] + (q[k] - [0, yc, zc][k]) / r, w))); }
      relax(3); }
  }
  const fix = A.map((x, i) => x - before[i]);
  /** Lids shut: the upper rings slide over the ball onto the lower edge. */
  const shut = (M, k) => { lids.forEach((l, j) => l.forEach(([v, q], i) => { const upper = i > 21 || i < 9; if (!upper) return; const t = ((i + 7) % 28) / 16, [x, y] = along(dn, t), o = E.rings[j].up[0] * 1.5, to = [x, y + o, ball(x, y + o, R + 0.0016 + 0.0008 * j)], f = k * [1, 1, 0.95, 0.85, 0.5, 0.25][j]; for (const [u, s] of [[v, 1], [twin(v), -1]]) for (const a of S3) M[u * 3 + a] += ((a ? to[a] : to[a] * s) - A[u * 3 + a]) * f; })); return M; };
  /** Lashes: fine blades along the upper lid, tips gathered in groups of three, longest at the outer corner. */
  const lashes = (vec, moved, names) => { const m = { p: [], w: [], a: { uv: [] }, m: moved.map(() => []), tri: [] }, soft = D.eye.soft, n = soft ? 57 : 33; // eye.soft: many thin lashes, long only at the outer corner, and a thin line on the lid
    const heavy = (t) => 1 + ((D.eye.weight ?? 1) - 1) * smooth(0.25, 0.85, t); // eye.weight: stronger lashes and lash line towards the outer corner
    // shift of a place of the upper rim, between its neighbours
    const row = lids[1].map(([v], i) => [((i + 7) % 28) / 16, v, i]).filter(([, , i]) => i >= 21 || i <= 9).sort((a, b) => a[0] - b[0]), ride = (t, s) => { let i = 1; while (i < row.length - 1 && row[i][0] < t) i++; const f = clamp((t - row[i - 1][0]) / (row[i][0] - row[i - 1][0])), [a, b] = [row[i - 1][1], row[i][1]].map((v) => (s < 0 ? twin(v) : v)); return (M) => S3.map((k) => lerp(M[a * 3 + k] - A[a * 3 + k], M[b * 3 + k] - A[b * 3 + k], f)); };
    for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const t = 0.3 + 0.7 * (i / (n - 1)), [x, y] = along(up, t), [x1, y1] = along(up, t - 0.03), [x2, y2] = along(up, t + 0.03), d = hypot(x2 - x1, y2 - y1), jit = sin(i * 7.3) * 0.18, nx = -(y2 - y1) / d + 0.1 + 0.5 * smooth(0.3, 1, t) + (soft ? 0.35 * smooth(0.6, 1, t) : 0) + jit * (soft ? 0.25 : 0.5), ny = (x2 - x1) / d, l = D.eye.lash * (soft ? 0.2 + 1.15 * smooth(0.35, 1, t) ** 1.5 : 0.3 + 0.8 * smooth(0.3, 0.92, t)) * (1 + jit * (soft ? 0.6 : 1.2)), o = m.p.length, root = [x, y + 0.0006, ball(x, y, R + 0.0018)], tan = [(x2 - x1) / d, (y2 - y1) / d], pull = (1 - i % 3) * 0.0011 * (0.6 + 0.4 * sin(i));
    const carried = ride(t, s), low = along(dn, t);
    for (let j = 0; j < 4; j++) { const k = j / 3, wd = (soft ? 0.00027 : 0.00046) * heavy(t) * (1 - k) ** 0.8, c = [root[0] + nx * l * k ** 1.25 + tan[0] * pull * k, root[1] + ny * l * k ** 1.35 * 0.9 + tan[1] * pull * k, root[2] + l * 0.75 * (k - 0.35 * k * k)]; for (const e of j < 3 ? [-1, 1] : [0]) { m.p.push([(c[0] + tan[0] * wd * e) * s, c[1] + tan[1] * wd * e, c[2]]); m.w.push({ head: 1 }); m.a.uv.push([0, 0]); moved.forEach((M, q) => { if (names[q] === 'blink') m.m[q].push([(low[0] - x) * s, low[1] - y - ny * l * k * 1.35, ball(low[0], low[1], R + 0.0034) - root[2]]); else m.m[q].push(carried(M)); }); } }
    for (const [a, b, c] of [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4], [4, 5, 6]]) m.tri.push([o + a, o + b, o + c]);
  }
    // the lash line itself: one closed band along the rim, thicker towards the outer corner; shut lids show it as a single calm curve
    for (const s of [1, -1]) { const o = m.p.length, C = 28; for (let i = 0; i <= C; i++) { const t = i / C, thick = (soft ? 0.6 : 1) * (0.0005 + 0.0015 * smooth(0, 0.75, t) * (1 - 0.65 * smooth(0.93, 1, t))) * heavy(t), carried = ride(t, s), put = (c, lift) => { const [x, y] = along(c, t), [x1, y1] = along(c, t - 0.04), [x2, y2] = along(c, t + 0.04), d = hypot(x2 - x1, y2 - y1); return [-0.35, 1].map((e) => { const px = x - (y2 - y1) / d * thick * e, py = y + (x2 - x1) / d * thick * e; return [px * s, py, ball(px, py, R + lift)]; }); }, open = put(up, 0.0024), shut = put(dn, 0.0036);
      open.forEach((p, e) => { m.p.push(p); m.w.push({ head: 1 }); m.a.uv.push([0, 0]); moved.forEach((M, q) => m.m[q].push(names[q] === 'blink' ? shut[e].map((x, k) => x - p[k]) : carried(M))); }); if (i) { const a = o + i * 2; m.tri.push([a - 2, a - 1, a], [a - 1, a + 1, a]); } } }
    return m; };
  return { shut, lashes, lids, eye: { at: C, r: R }, move(M) { const O = M.slice(); for (const F of steps) run(F, O); return O.map((x, i) => x + fix[i]); } };
}
