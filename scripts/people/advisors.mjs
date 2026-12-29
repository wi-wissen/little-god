// The heads of Flaum and Ruß for the game: node scripts/people/advisors.mjs [name] → public/folk/advisor-<name>.bin and -1.bin (light), pictures public/textures/advisors/<name>-{skin,folds,hair,loops}.webp
// Both are people of the full chain with an own head sheet (flaum.mjs, russ.mjs: bake, hair.py, bake, paint.py). Out of the baked person come face with neck, eyes, teeth, hair and hands with the skeleton; the
// costume is made in src/render/models/advisors.js. They are no citizens: their own files are taken away again (KEEP=1 leaves them for more rounds). See README, "The two advisors".
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { pack, unpack } from '../../src/render/models/folk/scene/pack.js';
import { crowns } from './crowns.mjs';
import { settleExpression } from './advisor-face.mjs';
import { thin } from './mesh.mjs';
import { tighten } from './tight.mjs';

const at = (p) => fileURLToPath(new URL(`../../public/${p}`, import.meta.url));
/** Attributes the game reads of each piece, triangles at most for near and for the light version (0: as it is) */
const PARTS = { face: [['position', 'normal', 'uv', 'skinIndex', 'skinWeight'], 15500, 3300], lashes: [['position', 'normal'], 0, 0], teeth: [['position', 'uv'], 0, 0], mane: [['position', 'normal', 'uv'], 11500, 2100], stray: [['position', 'normal', 'uv', 'lock'], 0, 0], hands: [['position', 'normal', 'skinIndex', 'skinWeight'], 0, 0] };
/** What the small size asks for beyond the drawing. size: whole head, eyes: larger by this share */
const WHO = { flaum: { size: 1.18, eyes: 0.12 }, russ: { size: 1.18, eyes: 0.12 } };
const rows = (a) => Array.from({ length: a.count }, (_, i) => Array.from({ length: a.itemSize }, (_, c) => a.getComponent(i, c)));
const read = (f) => { const b = readFileSync(at(`folk/${f}.bin`)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

/** Fewer triangles; movements and everything else stay with their points. eye: the front of the face keeps more */
function fewer(g, most, eye) {
  const m = { p: rows(g.attributes.position), n: rows(g.attributes.normal), w: rows(g.attributes.position).map(() => ({})), a: Object.fromEntries(Object.entries(g.attributes).filter(([k]) => !['position', 'normal'].includes(k)).map(([k, a]) => [k, rows(a)])), m: g.morphAttributes.position?.map(rows) ?? null, tri: rows(new T.BufferAttribute(new Uint32Array(g.index.array), 3)) };
  const q = thin(m, most, eye ? (v) => (m.p[v][2] > eye[2] && m.p[v][1] > eye[1] - 0.11 && m.p[v][1] < eye[1] + 0.07 ? 6 : 1) : undefined, true), o = new T.BufferGeometry(); o.setIndex(q.tri.flat());
  for (const [k, l] of [['position', q.p], ['normal', q.n], ...Object.entries(q.a)]) o.setAttribute(k, new T.BufferAttribute(k === 'skinIndex' ? new Uint16Array(l.flat()) : new Float32Array(l.flat()), l[0].length));
  if (q.m) { o.morphTargetsRelative = true; o.morphAttributes.position = q.m.map((l) => new T.Float32BufferAttribute(l.flat(), 3)); } return o;
}
const mix = (a, b) => a.map((x, i) => (x + b[i]) / 2), sub = (a, b) => a.map((x, i) => x - b[i]), dist = (a, b) => Math.hypot(...sub(a, b)), KEY = (p) => p.map((x) => Math.round(x * 2e4)).join();
/** Splits edges longer than `long` where wanted(p) holds, so that a coarse place can be round; every edge is judged by its ends alone, so that no gap opens at a seam of the picture. */
function finer(g, long, wanted) {
  const A = Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, rows(a)])), M = (g.morphAttributes.position ?? []).map(rows), ix = Array.from(g.index.array), out = [], made = new Map(), p = A.position, split = (a, b) => dist(p[a], p[b]) > long && wanted(mix(p[a], p[b]));
  const half = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (!made.has(key)) {
    const n = p.length; for (const k in A) if (!k.startsWith('skin')) A[k].push(mix(A[k][a], A[k][b])); for (const m of M) m.push(mix(m[a], m[b]));
    if (A.skinIndex) { const w = new Map(); for (const i of [a, b]) A.skinIndex[i].forEach((bone, c) => w.set(bone, (w.get(bone) ?? 0) + A.skinWeight[i][c] / 2)); const l = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), all = l.reduce((x, y) => x + y[1], 0); while (l.length < 4) l.push([0, 0]); A.skinIndex.push(l.map((x) => x[0])); A.skinWeight.push(l.map((x) => x[1] / all)); }
    made.set(key, n); } return made.get(key); };
  for (let i = 0; i < ix.length; i += 3) {
    let t = ix.slice(i, i + 3), e = t.map((v, c) => split(v, t[(c + 1) % 3])); const n = e.filter(Boolean).length; if (!n) { out.push(...t); continue; }
    if (n === 3) { const [x, y, z] = [half(t[0], t[1]), half(t[1], t[2]), half(t[2], t[0])]; out.push(t[0], x, z, x, t[1], y, z, y, t[2], x, y, z); continue; }
    while (n === 1 ? !e[0] : e[2]) { t = [t[1], t[2], t[0]]; e = [e[1], e[2], e[0]]; } const x = half(t[0], t[1]); if (n === 1) { out.push(t[0], x, t[2], x, t[1], t[2]); continue; } const y = half(t[1], t[2]); out.push(x, t[1], y, t[0], x, y, t[0], y, t[2]);
  }
  const o = new T.BufferGeometry(); for (const k in A) o.setAttribute(k, new T.BufferAttribute(k === 'skinIndex' ? new Uint16Array(A[k].flat()) : new Float32Array(A[k].flat()), A[k][0].length)); o.setIndex(out); if (M.length) { o.morphTargetsRelative = true; o.morphAttributes.position = M.map((m) => new T.Float32BufferAttribute(m.flat(), 3)); } return o;
}
/** Smooths places without shrinking them (share(p) 0..1 says how much) and gives them round normals; corners at the same place move together */
function smooth(g, share, times) {
  const P = g.attributes.position, p = rows(P), ids = new Map(), at = p.map((q) => { const k = KEY(q); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); }), n = ids.size, q = Array(n), by = Array.from({ length: n }, () => new Set()), ix = g.index.array; at.forEach((v, i) => { q[v] ??= p[i]; });
  for (let i = 0; i < ix.length; i += 3) for (let c = 0; c < 3; c++) { const a = at[ix[i + c]], b = at[ix[i + (c + 1) % 3]]; if (a !== b) { by[a].add(b); by[b].add(a); } }
  const w = q.map(share); let now = q.slice(); for (let t = 0; t < times * 2; t++) { const f = t % 2 ? -0.52 : 0.5; now = now.map((v, i) => { if (!w[i] || by[i].size < 3) return v; const m = [0, 0, 0]; for (const j of by[i]) for (let c = 0; c < 3; c++) m[c] += now[j][c] / by[i].size; return v.map((x, c) => x + (m[c] - x) * f * w[i]); }); }
  const N = Array.from({ length: n }, () => new T.Vector3()), a = new T.Vector3(), b = new T.Vector3(); for (let i = 0; i < ix.length; i += 3) { const v = [0, 1, 2].map((c) => at[ix[i + c]]); a.fromArray(sub(now[v[1]], now[v[0]])); b.fromArray(sub(now[v[2]], now[v[0]])); a.cross(b); for (const k of v) N[k].add(a); }
  const O = g.attributes.normal, one = new T.Vector3(); at.forEach((v, i) => { P.setXYZ(i, ...now[v]); const k = Math.min(1, w[v] * 2); if (k && N[v].lengthSq()) { one.fromBufferAttribute(O, i).multiplyScalar(1 - k).addScaledVector(N[v].normalize(), k).normalize(); O.setXYZ(i, one.x, one.y, one.z); } }); return g;
}
const bell = (x, w) => Math.exp(-((x / w) ** 2)), ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Moves points (and their movements) of a piece */
function shaped(g, move) {
  const p = rows(g.attributes.position), q = p.map(move), o = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a);
  o.setAttribute('position', new T.Float32BufferAttribute(q.flat(), 3)); o.setIndex(g.index);
  if (g.morphAttributes.position) { o.morphTargetsRelative = true; o.morphAttributes.position = g.morphAttributes.position.map((m) => new T.Float32BufferAttribute(rows(m).flatMap((d, i) => move(p[i].map((x, c) => x + d[c])).map((x, c) => x - q[i][c])), 3)); } return o;
}
/** Neck below the eyes: height, half width, middle in depth; the costume is built around it (the same table in src/render/models/advisors.js) */
const NECK = [[0.115, 0.041, 0.012], [0.15, 0.044, 0.012], [0.19, 0.047, 0.012], [0.225, 0.056, 0.014], [0.255, 0.076, 0.018], [0.29, 0.104, 0.024], [0.33, 0.122, 0.030]];

for (const name of process.argv[2] ? [process.argv[2]] : ['flaum', 'russ']) {
  const W = WHO[name], S = W.size;
  let teeth;
  for (const light of [0, 1]) {
    const from = read(`human-${name}${light ? '-1' : ''}`), B = from.extra, J = B.joints, [ex, ey, ez] = B.eyes[0].at, R = B.eyes[0].r * S, hz = J.head.at[2], put = ([x, y, z]) => [x * S, ey + (y - ey) * S, hz + (z - hz) * S], eye = put([ex, ey, ez]), L = {};
    const bend = ([x, y, z]) => {
      const s = Math.sign(x) || 1, d = Math.hypot(x * s - eye[0], y - ey, z - eye[2]), g = 1 + W.eyes * bell(Math.max(0, d - R * 1.02), 0.013), p = [s * (eye[0] + (x * s - eye[0]) * g), ey + (y - ey) * g, eye[2] + (z - eye[2]) * g], low = ey - y; p[0] *= 1 - 0.035 * ramp(0.02, 0.055, low) - 0.03 * ramp(0.07, 0.115, low); // cheeks and jaw a little slimmer: at this size the lamps widen them
      // the drawn neck runs into the shoulders of the small body
      const k = ramp(0.165, 0.215, low); if (!k) return p; let i = 0; while (i < NECK.length - 2 && NECK[i + 1][0] < low) i++; const t = Math.min(1, (low - NECK[i][0]) / (NECK[i + 1][0] - NECK[i][0])), [, r, mid] = NECK[i].map((v, c) => v + (NECK[i + 1][c] - v) * t), a = Math.atan2(p[0], p[2] - mid), q = [Math.sin(a) * r, p[1], mid + Math.cos(a) * r * (0.92 - 0.17 * ramp(0.21, 0.26, low))]; return p.map((v, c) => v + (q[c] - v) * k);
    };
    for (const [n, [keep, ...most]] of Object.entries(PARTS)) {
      let g = from[n]; if (!g) continue; const few = most[light];
      if (n === 'stray') { const l = rows(g.attributes.lock); g.setAttribute('lock', new T.Float32BufferAttribute(l.map(([one, loose]) => [Math.max(0.3, one), loose]).flat(), 2)); }
      if (n === 'face') { // the dark lining of the mouth lies in the corner of the picture, so it goes: the figure has a dark sheet behind its mouth
        const uv = g.attributes.uv, dark = (i) => uv.getX(i) < 0.015 && Math.abs(uv.getY(i) - 0.5) > 0.485, ix = Array.from(g.index.array), l = []; for (let i = 0; i < ix.length; i += 3) if (![0, 1, 2].every((c) => dark(ix[i + c]))) l.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(l); if (few < l.length / 3) g = fewer(g, few, [0, ey, ez]);
        const neck = ([, y]) => ramp(ey - 0.115 * S, ey - 0.135 * S, y); g = shaped(g, put); if (!light) for (let i = 0; i < 3; i++) g = finer(g, 0.0135, ([, y]) => y < ey - 0.105 * S && y > ey - 0.26); g = shaped(g, bend); g = smooth(g, neck, light ? 2 : 8);
      } else if (n !== 'hands') { if (few && few < g.index.count / 3) g = fewer(g, few, null); g = shaped(g, n === 'mane' || n === 'stray' ? put : (p) => bend(put(p))); }
      const o = L[n] = new T.BufferGeometry(); o.setIndex(g.index); for (const k of keep) o.setAttribute(k, g.attributes[k]); if (g.morphAttributes.position) { o.morphTargetsRelative = true; o.morphAttributes.position = g.morphAttributes.position; }
    }
    // Use the fitted full arch in both versions. Unlike the citizen's head,
    // these parts follow the head directly and need no skin weights.
    teeth ??= crowns(name, L.teeth);
    L.teeth = teeth;
    const extra = { height: B.height, joints: J, names: B.names, moves: B.moves, eyes: [1, -1].map((s) => ({ at: [s * eye[0], ey, eye[2]], r: R * (1 + W.eyes) })), head: [0, ey, eye[2] - 0.03] };
    settleExpression(name, L, extra);
    // the closed lid lies on the larger ball
    { const p = L.face.attributes.position, m = L.face.morphAttributes.position[B.moves.indexOf('blink')]; for (const e of extra.eyes) for (let i = 0; i < p.count; i++) { const q = [0, 1, 2].map((c) => p.getComponent(i, c) + m.getComponent(i, c) - e.at[c]), d = Math.hypot(...q), want = e.r * 1.025; if (d < want && q[2] > e.r * 0.45) for (let c = 0; c < 3; c++) m.setComponent(i, c, m.getComponent(i, c) + q[c] * (want / d - 1)); } }
    const { data } = tighten(/** @type {ArrayBuffer} */ (pack(L, extra).buffer)); writeFileSync(at(`folk/advisor-${name}${light ? '-1' : ''}.bin`), data); console.log(name, light, Object.entries(L).map(([n, g]) => `${n} ${g.index.count / 3}`).join(', '), Math.round(data.length / 1024), 'KB');
  }
  execFileSync('python3', ['-I', fileURLToPath(new URL('./small-advisors.py', import.meta.url)), name], { stdio: 'inherit' });
  if (!process.env.KEEP) { for (const l of ['', '-1']) rmSync(at(`folk/human-${name}${l}.bin`), { force: true }); for (const f of readdirSync(at('textures/folk'))) if (f.endsWith(`_${name}.webp`)) rmSync(at(`textures/folk/${f}`)); }
}
