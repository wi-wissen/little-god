// The small form of a person's file, read here and written by scripts/people/tight.mjs. All whole numbers, so it opens alike everywhere.
// gzip around: 'LGT1', length of the head, head (JSON), then streams of bytes that belong together, so that they shrink well.
// Shape: the triangles are walked from neighbour to neighbour. Every step says in one byte which point closes the next triangle at an open
// edge (a → b); mostly a new one. A new point is guessed from the edge and the point c behind it, only the miss is stored (low and high bytes apart).

export const MAGIC = 0x3154474c; // 'LGT1'
/** Steps of the walk: new point, last of the next edge, first of the edge before, both, any known point, nothing there, start with a new or a known point */
export const STEP = { fresh: 0, next: 1, prev: 2, both: 3, far: 4, none: 5, seed: 6, known: 7 };
/** Whole numbers of one unit: metres, pictures (a sixteenth of a pixel at 2048), looks, directions, shares of the bones */
export const UNIT = { position: 1 / 20000, uv: 1 / 16384, look: 1 / 1024, normal: 400, turn: 1 / 128, bones: 4095 };

/** A gzip file? (the old form begins with a length that can be divided by 4) @param {Uint8Array} b */
export const isTight = (b) => b[0] === 0x1f && b[1] === 0x8b;

/** The open edges round the part that is already known, as rings. @param {number} triangles @param {number} points */
export function rim(triangles, points) {
  const n = triangles * 3, a = new Int32Array(n), b = new Int32Array(n), c = new Int32Array(n), prev = new Int32Array(n).fill(-1), next = new Int32Array(n).fill(-1), on = new Uint8Array(n), out = new Int32Array(points).fill(-1), stack = new Int32Array(n); let count = 0, top = 0;
  const link = (p, q) => { if (p >= 0) next[p] = q; if (q >= 0) prev[q] = p; }, gate = (x, y, z) => { a[count] = x; b[count] = y; c[count] = z; on[count] = 1; out[x] = count; stack[top++] = count; return count++; };
  return {
    a, b, c, prev, next,
    /** next open edge or −1 */
    pop() { while (top) { const g = stack[--top]; if (on[g]) return g; } return -1; },
    start(x, y, z) { const g = gate(z, x, y), h = gate(y, z, x), i = gate(x, y, z); link(g, i); link(i, h); link(h, g); },
    /** a triangle lies at the edge g, its third point is v */
    close(g, step, v) {
      on[g] = 0; if (step === STEP.none) return; const p = prev[g], n = next[g], x = a[g], y = b[g];
      if (step === STEP.both) { on[p] = on[n] = 0; link(prev[p], next[n]); } else if (step === STEP.next) { on[n] = 0; const q = gate(x, v, y), m = next[n]; link(p, q); link(q, m); } else if (step === STEP.prev) { on[p] = 0; const q = gate(v, y, x), m = prev[p]; link(m, q); link(q, n); } else {
        const o = step === STEP.far ? out[v] : -1, before = o < 0 ? -1 : prev[o], q = gate(x, v, y), r = gate(v, y, x); link(p, q); link(r, n); if (o >= 0 && o !== g) { link(q, o); link(before, r); } else link(q, r);
      }
    },
  };
}

/** A guess from the ends of the edge and the point behind it: 0 nothing, 1 the middle, 2 the fourth corner, 3 between both. */
export const guess = (mode, a, b, c) => (mode === 0 ? 0 : mode === 1 ? (a + b) >> 1 : mode === 2 ? a + b - c : (3 * (a + b) - 2 * c) >> 2);

/** All at once. @param {Uint8Array} bytes without gzip */
export function read(bytes) { const steps = readSteps(bytes); for (;;) { const { done, value } = steps.next(); if (done) return value; } }

/** One part of the clothes or body in every step. @param {Uint8Array} bytes without gzip @returns {Generator<void, { extra: any, parts: [string, { index: Uint16Array, at: [string, any, number][], morph: [string, Float32Array[]][] }][] }>} */
export function* readSteps(bytes) {
  const D = new DataView(bytes.buffer, bytes.byteOffset, bytes.length); if (D.getUint32(0, true) !== MAGIC) throw new Error('not a person');
  const n = D.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n))), S = {}, at = {}; let from = 8 + n;
  for (const [k, l] of head.streams) { S[k] = bytes.subarray(from, from += l); at[k] = 0; } if (from !== bytes.length) throw new Error('person cut short');
  const walk = (count, triangles) => {
    const index = new Uint16Array(triangles * 3), A = new Int32Array(count), B = new Int32Array(count), C = new Int32Array(count), R = rim(triangles, count), sym = S.step, far = S.far, farH = S.farH; let known = 0, t = 0, s = at.step, f = at.far;
    while (t < index.length) {
      const g = R.pop();
      if (g < 0) { for (let k = 0; k < 3; k++) { if (sym[s++] === STEP.seed) { A[known] = B[known] = C[known] = known ? known - 1 : 0; index[t + k] = known++; } else { index[t + k] = far[f] | farH[f] << 8; f++; } } R.start(index[t], index[t + 1], index[t + 2]); t += 3; continue; }
      const step = sym[s++], a = R.a[g], b = R.b[g]; if (step === STEP.none) { R.close(g, step, 0); continue; }
      let v; if (step === STEP.fresh) { v = known++; A[v] = a; B[v] = b; C[v] = R.c[g]; } else if (step === STEP.far) { v = known - 1 - (far[f] | farH[f] << 8); f++; } else v = step === STEP.prev ? R.a[R.prev[g]] : R.b[R.next[g]];
      index[t++] = b; index[t++] = a; index[t++] = v; R.close(g, step, v);
    }
    at.step = s; at.far = f; return { index, A, B, C, count };
  };
  /** whole numbers of one column */
  const column = (key, mode, W, out, k, size) => {
    const low = S[key], high = S[`${key}H`], { A, B, C, count } = W, from = at[key]; at[key] = from + count;
    for (let i = 0, o = k; i < count; i++, o += size) {
      const p = from + i, h = high[p]; let u = low[p] | h << 8; if (h === 255) { const w = S.top, q = at.top; u = w[q] | w[q + 1] << 8 | w[q + 2] << 16; at.top += 3; }
      const miss = (u >>> 1) ^ -(u & 1); out[o] = mode === 0 ? miss : mode === 1 ? miss + guess(1, out[A[i] * size + k], out[B[i] * size + k], 0) : miss + guess(mode, out[A[i] * size + k], out[B[i] * size + k], out[C[i] * size + k]);
    }
  };
  const whole = (key, modes, W) => { const out = new Int32Array(W.count * modes.length); modes.forEach((m, k) => column(`${key}${k}`, m, W, out, k, modes.length)); return out; };
  const real = (q, unit) => { const f = new Float32Array(q.length); for (let i = 0; i < q.length; i++) f[i] = q[i] * unit; return f; };
  const parts = [];
  for (const [name, e] of head.parts) {
    const W = walk(e.points, e.triangles), N = W.count, list = [], P = whole('position', e.at.position, W);
    for (const [k, m] of Object.entries(e.at)) {
      if (k === 'position') list.push([k, real(P, UNIT.position), 3]);
      else if (k === 'normal') { const q = whole(k, m, W), f = new Float32Array(N * 3); for (let i = 0; i < N; i++) { let x = q[i * 2] / UNIT.normal, y = q[i * 2 + 1] / UNIT.normal; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const u = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(u)) * (y < 0 ? -1 : 1); } const l = Math.sqrt(x * x + y * y + z * z); f[i * 3] = x / l; f[i * 3 + 1] = y / l; f[i * 3 + 2] = z / l; } list.push([k, f, 3]); }
      else if (k === 'bones') { const [I, Q] = bones(W); list.push(['skinIndex', I, 4], ['skinWeight', Q, 4]); }
      else if (m.zero) list.push([k, new Float32Array(N * m.zero), m.zero]);
      else if (m.like) { const f = new Float32Array(N * 3); for (let i = 0; i < f.length; i++) f[i] = P[i] * UNIT.position * m.like[0] + m.like[1 + (i % 3)]; list.push([k, f, 3]); } // like the position, only moved
      else list.push([k, real(whole(k, m, W), k === 'rest' ? UNIT.position : k === 'uv' ? UNIT.uv : UNIT.look), m.length]);
    }
    const morph = Object.entries(e.morph).map(([k, l]) => [k, l.map((m) => (m ? real(whole(`morph.${k}`, m, W), k === 'normal' ? UNIT.turn : UNIT.position) : new Float32Array(N * 3)))]);
    parts.push([name, { index: W.index, at: list, morph }]); yield;
  }
  /** Bones: most points have those of a neighbour; shares are guessed from both ends of the edge, the last is what is left. */
  function bones({ A, B, C, count }) {
    const I = new Uint8Array(count * 4), Q = new Int32Array(count * 4), many = new Uint8Array(count), same = S.set, bone = S.bone, low = S.share, high = S.shareH; let s = at.set, b = at.bone, p = at.share;
    const has = (v, j) => { for (let k = 0; k < many[v]; k++) if (I[v * 4 + k] === j) return Q[v * 4 + k]; return 0; };
    for (let i = 0; i < count; i++) {
      const f = same[s++], o = i * 4; if (f < 3) { const v = f === 0 ? A[i] : f === 1 ? B[i] : C[i]; many[i] = many[v]; for (let k = 0; k < many[v]; k++) I[o + k] = I[v * 4 + k]; } else { many[i] = f - 3; for (let k = 0; k < f - 3; k++) I[o + k] = bone[b++]; }
      let left = UNIT.bones, a = many[i] - 1; for (let k = 0; k < a; k++) { const u = low[p] | high[p] << 8; p++; const w = ((i ? has(A[i], I[o + k]) + has(B[i], I[o + k]) : 0) >> 1) + ((u >>> 1) ^ -(u & 1)); Q[o + k] = w; left -= w; } if (a >= 0) Q[o + a] = left;
    }
    at.set = s; at.bone = b; at.share = p; return [I, real(Q, 1 / UNIT.bones)];
  }
  return { extra: head.extra, parts };
}

/** gzip opened without help, for browsers that cannot (Safari before 16.4, Firefox before 113) and where nobody can wait. @param {Uint8Array} b @returns {Uint8Array} */
export function gunzip(b) {
  let p = 10, hold = 0, bits = 0, o = 0; if (b[3]) throw new Error('gzip: only the plain head'); const out = new Uint8Array(new DataView(b.buffer, b.byteOffset, b.length).getUint32(b.length - 4, true));
  const take = (n) => { while (bits < n) { hold |= b[p++] << bits; bits += 8; } const v = hold & ((1 << n) - 1); hold >>>= n; bits -= n; return v; };
  /** table of all patterns of up to `most` bits → symbol << 4 | length */
  const table = (lengths) => {
    const most = Math.max(1, ...lengths), T = new Uint16Array(1 << most), count = new Uint16Array(17), first = new Uint16Array(17); for (const l of lengths) if (l) count[l]++; for (let l = 1, c = 0; l < 17; l++) { first[l] = c; c = (c + count[l]) << 1; }
    lengths.forEach((l, s) => { if (!l) return; let c = first[l]++, r = 0; for (let i = 0; i < l; i++) { r = r << 1 | (c & 1); c >>= 1; } for (; r < T.length; r += 1 << l) T[r] = s << 4 | l; }); return { T, most };
  };
  const next = ({ T, most }) => { while (bits < most) { hold |= (b[p++] ?? 0) << bits; bits += 8; } const e = T[hold & ((1 << most) - 1)], l = e & 15; if (!l) throw new Error('gzip: broken'); hold >>>= l; bits -= l; return e >> 4; };
  const LONG = [], WIDE = []; for (let i = 0, x = 3; i < 28; i++) { const e = i < 8 ? 0 : (i >> 2) - 1; LONG.push([x, e]); x += 1 << e; } LONG.push([258, 0]); for (let i = 0, x = 1; i < 30; i++) { const e = i < 4 ? 0 : (i >> 1) - 1; WIDE.push([x, e]); x += 1 << e; }
  for (let last = 0; !last;) {
    last = take(1); const kind = take(2); let lit, dist;
    if (kind === 0) { p -= bits >> 3; hold = bits = 0; const n = b[p] | b[p + 1] << 8; out.set(b.subarray(p + 4, p + 4 + n), o); o += n; p += 4 + n; continue; }
    if (kind === 1) { lit = table(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))); dist = table(Array(30).fill(5)); } else {
      const nl = take(5) + 257, nd = take(5) + 1, nc = take(4) + 4, c = Array(19).fill(0); for (let i = 0; i < nc; i++) c[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = take(3); const C = table(c), l = [];
      while (l.length < nl + nd) { const s = next(C); if (s < 16) l.push(s); else { const v = s === 16 ? l.at(-1) : 0; for (let n = s === 16 ? 3 + take(2) : s === 17 ? 3 + take(3) : 11 + take(7); n; n--) l.push(v); } } lit = table(l.slice(0, nl)); dist = table(l.slice(nl));
    }
    for (;;) { if (p > b.length || o > out.length) throw new Error('gzip: cut short'); const s = next(lit); if (s < 256) out[o++] = s; else if (s === 256) break; else { const [x, e] = LONG[s - 257], n = x + (e ? take(e) : 0), [y, h] = WIDE[next(dist)], d = y + (h ? take(h) : 0); for (let k = 0; k < n; k++, o++) out[o] = out[o - d]; } }
  }
  if (o !== out.length) throw new Error('gzip: cut short'); return out;
}

/** @param {ArrayBuffer} buffer @returns {Promise<Uint8Array>} opened by the browser itself where it can */
export async function open(buffer) {
  if (typeof DecompressionStream === 'undefined') return gunzip(new Uint8Array(buffer));
  return new Uint8Array(await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
