// Reads the CC0 human base mesh and its shape files (data only) and mixes them into one person. Data folder: see SOURCES.md in public/folk.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';

/** Bones of the rig → our small skeleton. */
const BONES = { Root: 'hips', pelvis: 'hips', spine_01: 'spine', spine_02: 'chest', spine_03: 'chest', neck_01: 'neck', head: 'head' };
for (const [a, s] of [['l', 'L'], ['r', 'R']]) { Object.assign(BONES, { [`clavicle_${a}`]: `clav${s}`, [`upperarm_${a}`]: `arm${s}`, [`lowerarm_${a}`]: `fore${s}`, [`hand_${a}`]: `hand${s}`, [`thigh_${a}`]: `leg${s}`, [`calf_${a}`]: `shin${s}`, [`foot_${a}`]: `foot${s}`, [`ball_${a}`]: `foot${s}` }); ['index', 'middle', 'ring', 'pinky', 'thumb'].forEach((f, i) => 'abc'.split('').forEach((k, j) => { BONES[`${f}_0${j + 1}_${a}`] = `${i < 4 ? `f${i}` : 'th'}${k}${s}`; })); }

const open = (name) => brotliDecompressSync(readFileSync(new URL(`./data/${name}.br`, import.meta.url)));
/** One pack of shapes: name → rows [point, x, y, z]; layout as written by pack-data.mjs. */
function pack(name) {
  const b = open(`${name}.bin`), size = b.readUInt32LE(0), n = b.readUInt32LE(4), index = JSON.parse(b.toString('utf8', 8, 8 + size)), col = (c, i) => { const o = 8 + size + c * 2 * n; return ((b[o + n + i] << 8 | b[o + i]) << 16) >> 16; };
  return { has: (k) => k in index, rows(k) { const [at, l] = index[k], out = []; let v = 0; for (let i = at; i < at + l; i++) out.push([v += col(0, i) & 0xffff, col(1, i) / 1000, col(2, i) / 1000, col(3, i) / 1000]); return out; } };
}

export function base() {
  const V = [], VT = [], faces = [], groups = {}; let g = '';
  for (const l of open('base.obj').toString().split('\n')) {
    if (l.startsWith('v ')) V.push(...l.slice(2).trim().split(/\s+/).map(Number)); else if (l.startsWith('vt ')) VT.push(l.slice(3).trim().split(/\s+/).slice(0, 2).map(Number)); else if (l.startsWith('g ')) g = l.slice(2).trim();
    else if (l.startsWith('f ')) { const c = l.slice(2).trim().split(/\s+/).map((x) => x.split('/').map((n) => n - 1)); faces.push({ g, v: c.map((x) => x[0]), t: c.map((x) => x[1]) }); }
  }
  for (const f of faces) { const s = groups[f.g] ??= new Set(); f.v.forEach((v) => s.add(v)); }
  const wt = JSON.parse(open('weights.json')).weights, rig = JSON.parse(open('rig.json')), W = Array.from({ length: V.length / 3 }, () => ({}));
  for (const b in wt) for (const [v, w] of wt[b]) if (W[v]) W[v][BONES[b]] = (W[v][BONES[b]] ?? 0) + w;
  const packs = [pack('ages'), pack('shapes')], shapes = new Map(), shape = (n) => { if (!shapes.has(n)) { const k = packs.find((q) => q.has(n)); if (!k) throw new Error(`no shape ${n}`); shapes.set(n, k.rows(n)); } return shapes.get(n); };
  const add = (A, n, k) => { if (k) for (const [v, x, y, z] of shape(n)) { A[v * 3] += x * k; A[v * 3 + 1] += y * k; A[v * 3 + 2] += z * k; } return A; };
  const joint = (A, o) => { const l = o.strategy === 'CUBE' ? [...groups[o.cube_name]] : o.vertex_indices ?? [o.vertex_index], p = [0, 0, 0]; for (const v of l) for (let k = 0; k < 3; k++) p[k] += A[v * 3 + k] / l.length; return p; };
  const joints = (A) => { const J = {}; for (const b in rig) { const n = BONES[b]; if (b === 'Root' || b === 'spine_03' || b.startsWith('ball')) continue; J[n] = { at: joint(A, rig[b].head), to: joint(A, rig[b].tail) }; } J.chest.to = joint(A, rig.spine_03.tail); return J; };
  // movements of the drawn face, in shares of the distance between the eyes: name → x y z per point
  const moves = {}, mouth = {}; if (existsSync(new URL('./data/moves.bin.br', import.meta.url))) { const b = open('moves.bin'), size = b.readUInt32LE(0), { names: ns, mouth: kept } = JSON.parse(b.toString('utf8', 4, 4 + size)), at = 4 + size; Object.assign(mouth, kept); let o = at; for (const n of ns) { const M = moves[n] = new Float64Array(V.length); for (const k of [0, 1, 2]) for (let v = 0; v < V.length / 3; v++, o += 2) M[v * 3 + k] = b.readInt16LE(o) / 20000; } }
  const keep = ({ sets, lips, inner }, size) => { const ns = Object.keys(sets), head = Buffer.from(JSON.stringify({ names: ns, mouth: { inner, lips: Object.fromEntries(Object.entries(lips).map(([k, l]) => [k, { corner: l.corner.map((c) => c.map((x) => x / size)), jaw: l.jaw.map((x) => x / size), rim: l.rim.map((x) => x / size), wide: l.wide }])) } })), n = V.length / 3, b = Buffer.alloc(4 + head.length + ns.length * n * 6); b.writeUInt32LE(head.length); head.copy(b, 4); let o = 4 + head.length; for (const k of ns) for (const a of [0, 1, 2]) for (let v = 0; v < n; v++, o += 2) b.writeInt16LE(Math.round(sets[k][v * 3 + a] / size * 20000), o); writeFileSync(new URL('./data/moves.bin.br', import.meta.url), brotliCompressSync(b)); };
  return { V: Float64Array.from(V), VT, faces, groups, W, shape, add, joints, moves, mouth, keep };
}

/** years, muscle and weight 0..1 (0.5 middle), shapes: { 'folder/name': amount }, "both:" does left and right. Metres, feet at 0. */
export function person(B, { years, muscle = 0.45, weight = 0.4, height, shapes = {}, eyes = 1, skull = 1, sex = 'female', people = 'caucasian', shoulderAt }) {
  const A = B.V.slice(), age = years < 25 ? (years - 1) / 48 : 0.5 + (years - 25) / 130, mix = (x, l) => { for (let i = 1; i < l.length; i++) if (x <= l[i][0]) { const k = (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return { [l[i - 1][1]]: 1 - k, [l[i][1]]: k }; } return { [l.at(-1)[1]]: 1 }; };
  const ages = mix(age, [[0, 'baby'], [0.1875, 'child'], [0.5, 'young'], [1, 'old']]), mus = mix(muscle, [[0, 'minmuscle'], [0.5, 'averagemuscle'], [1, 'maxmuscle']]), wei = mix(weight, [[0, 'minweight'], [0.5, 'averageweight'], [1, 'maxweight']]);
  for (const a in ages) { B.add(A, `macrodetails/${people}-${sex}-${a}`, ages[a]); for (const m in mus) for (const w in wei) B.add(A, `macrodetails/universal-${sex}-${a}-${m}-${w}`, ages[a] * mus[m] * wei[w]); if (a !== 'baby') B.add(A, `macrodetails/proportions/${sex}-${a}-averagemuscle-averageweight-idealproportions`, ages[a] * 0.35); }
  for (const [n, k] of Object.entries(shapes)) for (const q of n.startsWith('both:') ? ['l-', 'r-'] : ['']) { const m = n.replace('both:', '').split('/'); m[m.length - 1] = q + m.at(-1); B.add(A, m.join('/'), k); }
  let lo = 1e9, hi = -1e9; for (const v of B.groups.body) { lo = Math.min(lo, A[v * 3 + 1]); hi = Math.max(hi, A[v * 3 + 1]); } const s = height / (hi - lo); for (let i = 0; i < A.length; i++) A[i] = (A[i] - (i % 3 === 1 ? lo : 0)) * s;
  // larger eyes: lids, sockets, balls and lashes grow together around each eye and fade out into the face; the head grows a little around the neck
  const grow = new Float64Array(A.length / 3).fill(1), N = A.length / 3, neck = B.joints(A).head.at;
  for (const q of ['l', 'r']) { const id = [...B.groups[`helper-${q}-eye`]], c = [0, 1, 2].map((k) => { const l = id.map((v) => A[v * 3 + k]); return (Math.min(...l) + Math.max(...l)) / 2; }), r = Math.hypot(...[0, 1, 2].map((k) => A[id[0] * 3 + k] - c[k])), to = [c[0] * (1 + (eyes - 1) * 0.1), c[1], c[2] - (eyes - 1) * r * 0.85]; for (let v = 0; v < N; v++) { const d = [0, 1, 2].map((k) => A[v * 3 + k] - c[k]), l = Math.hypot(d[0] * (d[0] * c[0] < 0 ? 1.45 : 1), d[1], d[2]) / r; if (l > 3.2 || d[0] * c[0] < 0 && Math.abs(d[0]) > Math.abs(c[0])) continue; const t = Math.min(1, Math.max(0, (3.2 - l) / 1.8)), f = t * t * (3 - 2 * t), k = 1 + (eyes - 1) * f; grow[v] = Math.max(grow[v], k); for (let i = 0; i < 3; i++) A[v * 3 + i] = c[i] + d[i] * k + (to[i] - c[i]) * f; } }
  for (let v = 0; v < N; v++) { const k = 1 + (skull - 1) * Math.min(1, B.W[v].head ?? 0); grow[v] *= k; for (let i = 0; i < 3; i++) A[v * 3 + i] = neck[i] + (A[v * 3 + i] - neck[i]) * k; }
  // shoulderAt: [aside, height] of the drawn shoulder joint; arms move as they are, the trunk between them follows smoothly
  if (shoulderAt) { const j = B.joints(A).armL.at, dx = shoulderAt[0] - j[0], dy = shoulderAt[1] - j[1], S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; for (let v = 0; v < N; v++) { const w = B.W[v], x = A[v * 3]; let l = 0; for (const b in w) if (/^(arm|fore|hand|f\d|th)/.test(b)) l += w[b]; const k = l + (1 - l) * S(0.03, Math.abs(j[0]), Math.abs(x)) * S(j[1] - 0.4, j[1] - 0.12, A[v * 3 + 1]) * (1 - Math.min(1, w.head ?? 0)); A[v * 3] += Math.sign(x) * dx * k; A[v * 3 + 1] += dy * k; } }
  return { A, s, grow };
}
