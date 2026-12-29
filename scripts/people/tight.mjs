// The last step of a bake: makes the files of the people small (src/render/models/folk/scene/tight.js reads them; about a sixth of the size).
//   node scripts/people/tight.mjs [name…]        every plain file in public/folk (or only these) becomes tight; tight ones stay as they are
//   node scripts/people/tight.mjs --check <git>  opens the plain files of that commit and measures those of today against them, point by point
//   node scripts/people/tight.mjs --plain <file> writes a file in the plain form to the output, for paint.py and hair.py
// Every file is opened again and measured against its source before it is written; more than LIMIT and nothing is written.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { constants, gzipSync } from 'node:zlib';
import { pack, unpack } from '../../src/render/models/folk/scene/pack.js';
import { guess, isTight, MAGIC, rim, STEP, UNIT } from '../../src/render/models/folk/scene/tight.js';

/** Largest allowed distance: points, movements of the face and rest in mm, directions in degrees, directions of a movement and shares of the bones as they are, pictures in pixels of 2048 */
export const LIMIT = { position: 0.05, move: 0.05, rest: 0.11, normal: 0.5, turn: 0.0075, share: 0.0006, uv: 0.1, look: 0.0006 };
const { abs, hypot, max, round } = Math, slice = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length);

/** The way through the triangles. @returns {{ order: number[], A: number[], B: number[], C: number[], triangles: number[] }} */
function walk(index, points, put) {
  const T = index.length / 3, E = new Map(), edge = (a, b) => a * 65536 + b, done = new Uint8Array(T), id = new Int32Array(points).fill(-1), order = [], A = [], B = [], C = [], tri = [], R = rim(T, points); let seed = 0, left = T;
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const q = edge(index[t * 3 + k], index[t * 3 + (k + 1) % 3]), l = E.get(q); if (l) l.push(t); else E.set(q, [t]); }
  const see = (v, a, b, c) => { id[v] = order.length; order.push(v); A.push(a); B.push(b); C.push(c); }, far = (x) => { put('far', x & 255); put('farH', x >> 8); };
  while (left) {
    const g = R.pop();
    if (g < 0) { while (done[seed]) seed++; done[seed] = 1; left--; const v = [0, 1, 2].map((k) => { const x = index[seed * 3 + k], l = max(0, order.length - 1); if (id[x] < 0) { put('step', STEP.seed); see(x, l, l, l); } else { put('step', STEP.known); far(id[x]); } return id[x]; }); R.start(v[0], v[1], v[2]); tri.push(seed); continue; }
    const a = R.a[g], b = R.b[g], t = E.get(edge(order[b], order[a]))?.find((q) => !done[q]); if (t === undefined) { put('step', STEP.none); R.close(g, STEP.none, 0); continue; }
    done[t] = 1; left--; tri.push(t); const k = [0, 1, 2].find((q) => index[t * 3 + q] === order[b] && index[t * 3 + (q + 1) % 3] === order[a]), x = index[t * 3 + (k + 2) % 3], v = id[x];
    if (v < 0) { put('step', STEP.fresh); see(x, a, b, R.c[g]); R.close(g, STEP.fresh, id[x]); continue; }
    const p = R.prev[g], n = R.next[g], before = p >= 0 && p !== g && R.a[p] === v && R.b[p] === a, after = n >= 0 && n !== g && R.b[n] === v && R.a[n] === b, step = before && after && p !== n ? STEP.both : after ? STEP.next : before ? STEP.prev : STEP.far;
    put('step', step); if (step === STEP.far) far(order.length - 1 - v); R.close(g, step, v);
  }
  return { order, A, B, C, triangles: tri };
}

const fold = (x) => (x < 0 ? -2 * x - 1 : 2 * x);
function weight(l) { const h = new Map(); for (const x of l) h.set(x, (h.get(x) ?? 0) + 1); let e = 0; for (const n of h.values()) e -= n * Math.log2(n / l.length); return e; }
/** A direction as a point of an unfolded octahedron */
function octahedron(x, y, z) { const s = abs(x) + abs(y) + abs(z) || 1; x /= s; y /= s; if (z < 0) [x, y] = [(1 - abs(y)) * (x < 0 ? -1 : 1), (1 - abs(x)) * (y < 0 ? -1 : 1)]; return [round(x * UNIT.normal), round(y * UNIT.normal)]; }

/** @param {ArrayBuffer} plain a file of pack() @returns {{ data: Uint8Array, off: Record<string, number>, ways: any }} the small file, how far it is off at most, and which old point became which */
export function tighten(plain) { return tightenParts(unpack(plain)); }

/** Reuse the tight source columns when only indices change. The triangle walk
 * compacts every attribute and morph to the referenced vertices in one pass. */
export function tightenParts(parts) {
  const extra = /** @type {any} */ (parts).extra, S = {}, orders = {}, head = { extra, parts: [], streams: [] }, put = (k, x) => (S[k] ??= []).push(x);
  for (const [name, g] of Object.entries(parts)) {
    const a = g.attributes, W = walk(g.index.array, a.position.count, put), { order, A, B, C } = W, N = order.length, e = { points: N, triangles: g.index.count / 3, at: {}, morph: {} }; head.parts.push([name, e]); orders[name] = W;
    const whole = (at, unit) => { const z = at.itemSize, q = new Int32Array(N * z); order.forEach((v, i) => { for (let k = 0; k < z; k++) q[i * z + k] = round(at.array[v * z + k] / unit); }); return q; };
    const code = (key, q, size) => Array.from({ length: size }, (_, k) => {
      let best = null; for (let m = 0; m < 4; m++) { const l = new Array(N); for (let i = 0; i < N; i++) l[i] = fold(q[i * size + k] - (i ? guess(m, q[A[i] * size + k], q[B[i] * size + k], q[C[i] * size + k]) : 0)); const w = weight(l); if (!best || w < best.w) best = { w, l, m }; }
      for (const u of best.l) { put(`${key}${k}`, u & 255); put(`${key}${k}H`, Math.min(255, u >> 8)); if (u >> 8 >= 255) { put('top', u & 255); put('top', u >> 8 & 255); put('top', u >> 16); } } return best.m;
    });
    const P = whole(a.position, UNIT.position); e.at.position = code('position', P, 3);
    for (const [k, at] of Object.entries(a)) {
      if (k === 'position' || k === 'skinWeight') continue;
      if (k === 'skinIndex') { e.at.bones = 1; bones(at.array, a.skinWeight.array, W); continue; }
      if (k === 'normal') { const q = new Int32Array(N * 2); order.forEach((v, i) => q.set(octahedron(at.array[v * 3], at.array[v * 3 + 1], at.array[v * 3 + 2]), i * 2)); e.at[k] = code(k, q, 2); continue; }
      if (k === 'rest') { const l = like(at.array, P, order); if (l) { e.at[k] = { like: l }; continue; } }
      const q = whole(at, k === 'rest' ? UNIT.position : k === 'uv' ? UNIT.uv : UNIT.look); e.at[k] = q.some((x) => x) ? code(k, q, at.itemSize) : { zero: at.itemSize };
    }
    for (const [k, l] of Object.entries(g.morphAttributes)) e.morph[k] = l.map((at) => { const q = whole(at, k === 'normal' ? UNIT.turn : UNIT.position); return q.some((x) => x) ? code(`morph.${k}`, q, 3) : 0; });
  }
  function bones(I, Q, { order, A, B, C }) {
    const all = order.map((v, i) => {
      const own = new Map(); for (let k = 0; k < 4; k++) if (Q[v * 4 + k] > 0) own.set(I[v * 4 + k], (own.get(I[v * 4 + k]) ?? 0) + Q[v * 4 + k]); const sum = [...own.values()].reduce((x, y) => x + y, 0) || 1; let rest = UNIT.bones, top = -1;
      for (const [j, w] of own) { const n = round((w / sum) * UNIT.bones); rest -= n; if (n) own.set(j, n); else own.delete(j); if (top < 0 || n > own.get(top)) top = j; } if (own.size) own.set(top, own.get(top) + rest); return { own, set: [...own.keys()] };
    });
    all.forEach(({ own, set }, i) => {
      const near = i ? [A[i], B[i], C[i]].findIndex((v) => all[v].set.length === set.length && all[v].set.every((j) => own.has(j))) : -1; if (near < 0) { put('set', 3 + set.length); for (const j of set) put('bone', j); } else { put('set', near); all[i].set = all[[A[i], B[i], C[i]][near]].set; }
      for (const j of all[i].set.slice(0, -1)) { const u = fold(own.get(j) - (i ? ((all[A[i]].own.get(j) ?? 0) + (all[B[i]].own.get(j) ?? 0)) >> 1 : 0)); put('share', u & 255); put('shareH', u >> 8); }
    });
  }
  const close = () => {
    head.streams = Object.entries(S).map(([k, l]) => [k, l.length]); const text = new TextEncoder().encode(JSON.stringify(head)), size = new Uint8Array(8); new DataView(size.buffer).setUint32(0, MAGIC, true); new DataView(size.buffer).setUint32(4, text.length, true);
    const all = Buffer.concat([size, text, ...Object.values(S).map((l) => Uint8Array.from(l))]), best = [constants.Z_DEFAULT_STRATEGY, constants.Z_FILTERED].flatMap((strategy) => [8, 9].map((memLevel) => gzipSync(all, { level: 9, memLevel, strategy }))).sort((p, q) => p.length - q.length)[0]; best[9] = 255; return best; // the same bytes on every system
  };
  const data = close(), off = distance(parts, unpack(slice(data)), orders); for (const [k, x] of Object.entries(off)) if (!(x <= LIMIT[k])) throw new Error(`${k} is off by ${x}, allowed ${LIMIT[k]}`); return { data, off, ways: orders };
}

/** Is `rest` only the position, moved by a constant or squeezed to one? */
function like(rest, P, order) {
  for (const f of [1, 0]) { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; order.forEach((v, i) => { for (let k = 0; k < 3; k++) { const d = rest[v * 3 + k] - P[i * 3 + k] * UNIT.position * f; lo[k] = Math.min(lo[k], d); hi[k] = max(hi[k], d); } }); if (lo.every((x, k) => hi[k] - x < 0.0002)) return [f, ...lo.map((x, k) => round((x + hi[k]) * 5e5) / 1e6)]; } return null;
}

/** Largest differences of two forms of a person. `ways` says which old point became which new one; it is checked, not believed: every triangle must be there once, with its three points in the old turn. */
export function distance(before, after, ways) {
  const off = Object.fromEntries(Object.keys(LIMIT).map((k) => [k, 0])), names = Object.keys(before), must = (x, what) => { if (!x) throw new Error(`not the same person: ${what}`); };
  must(names.join() === Object.keys(after).join(), 'parts'); must(JSON.stringify(before.extra) === JSON.stringify(after.extra), 'extra');
  for (const n of names) {
    const g = before[n], h = after[n], { order, triangles } = ways[n], a = g.index.array, b = h.index.array; must(a.length === b.length && new Set(triangles).size * 3 === a.length && new Set(order).size === order.length && h.attributes.position.count === order.length, `${n}: triangles`);
    triangles.forEach((t, i) => { const [x, y, z] = [0, 1, 2].map((k) => order[b[i * 3 + k]]), [p, q, r] = [0, 1, 2].map((k) => a[t * 3 + k]); must((x === p && y === q && z === r) || (x === q && y === r && z === p) || (x === r && y === p && z === q), `${n}: triangle ${t}`); });
    must(Object.keys(g.attributes).sort().join() === Object.keys(h.attributes).sort().join() && Object.keys(g.morphAttributes).join() === Object.keys(h.morphAttributes).join(), `${n}: columns`);
    const far = (key, p, q, by) => { must(p.itemSize === q.itemSize && p.array.constructor === q.array.constructor, `${n}: ${key}`); const z = p.itemSize; order.forEach((v, i) => { let d = 0; for (let k = 0; k < z; k++) d = hypot(d, p.array[v * z + k] - q.array[i * z + k]); off[key] = max(off[key], d * by); }); };
    const A = g.attributes, B = h.attributes; far('position', A.position, B.position, 1000); if (A.rest) far('rest', A.rest, B.rest, 1000); if (A.uv) far('uv', A.uv, B.uv, 2048); for (const k of ['tone', 'lock']) if (A[k]) far('look', A[k], B[k], Math.SQRT1_2);
    for (const k of Object.keys(A)) must(/^(position|rest|uv|tone|lock|normal|skinIndex|skinWeight)$/.test(k), `${n}: unknown column ${k}`);
    order.forEach((v, i) => {
      if (A.normal) { const [p, q] = [[A.normal.array, v], [B.normal.array, i]].map(([l, j]) => [l[j * 3], l[j * 3 + 1], l[j * 3 + 2]]), l = hypot(...p); if (l > 0) off.normal = max(off.normal, 2 * Math.asin(Math.min(1, hypot(p[0] / l - q[0], p[1] / l - q[1], p[2] / l - q[2]) / 2)) * 180 / Math.PI); }
      if (!A.skinIndex) return; const w = new Map(); for (let k = 0; k < 4; k++) { const [x, y] = [A.skinIndex.array[v * 4 + k], B.skinIndex.array[i * 4 + k]]; w.set(x, (w.get(x) ?? 0) + A.skinWeight.array[v * 4 + k]); w.set(y, (w.get(y) ?? 0) - B.skinWeight.array[i * 4 + k]); } for (const x of w.values()) off.share = max(off.share, abs(x));
    });
    for (const [k, l] of Object.entries(g.morphAttributes)) { must(l.length === h.morphAttributes[k].length, `${n}: movements`); l.forEach((p, i) => far(k === 'normal' ? 'turn' : 'move', p, h.morphAttributes[k][i], k === 'normal' ? 1 : 1000)); }
  }
  return off;
}

const here = fileURLToPath(new URL('../../public/folk/', import.meta.url));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [first, ...more] = process.argv.slice(2), mb = (x) => (x / 1e6).toFixed(2), worst = {}, line = (off) => Object.entries(off).map(([k, x]) => `${k} ${x.toFixed(4)}`).join(', '); let was = 0, is = 0;
  const files = readdirSync(here).filter((f) => /^(human|advisor)-.*\.bin$/.test(f)), say = (f, b, t, off) => { was += b; is += t; for (const k in off) worst[k] = max(worst[k] ?? 0, off[k]); console.log(f, b, '→', t, line(off)); };
  if (first === '--plain') { const parts = unpack(slice(readFileSync(more[0]))); process.stdout.write(pack(parts, /** @type {any} */ (parts).extra)); } else {
    for (const f of files) {
      const data = readFileSync(here + f);
      if (first === '--check') { let old = null; try { old = execFileSync('git', ['show', `${more[0]}:public/folk/${f}`], { cwd: here, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { console.log(f, 'is new since then'); continue; } if (isTight(old)) { console.log(f, 'was tight already'); continue; } const { data: again, off } = tighten(slice(old)); if (!data.equals(again)) { console.log(f, 'IS ANOTHER PERSON'); process.exitCode = 1; } else say(f, old.length, data.length, off); continue; }
      if (isTight(data) || (first && ![first, ...more].some((n) => f.replace(/^\w+-|(-1)?\.bin$/g, '') === n))) continue;
      const { data: small, off } = tighten(slice(data)); writeFileSync(here + f, small); say(f, data.length, small.length, off);
    }
    console.log(`${mb(was)} MB → ${mb(is)} MB, at most off: ${line(worst)}`);
  }
}
