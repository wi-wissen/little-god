// The last step for a person: two light versions for the distance out of the finished files, all people together in public/folk/far.bin.
//   node scripts/people/far.mjs [name,name…]     makes these anew and keeps the others; without names everybody of CAST who is in the file already; `all`: everybody of CAST
//   LOOK=1 …                                     also a picture beside the finished one, shots/people/far-<name>.png (near, medium, low; good and evil; front, side, back)
//   KEEP_FACES=1 …                               reuse face coordinates and pictures for geometry-only iterations with the same cast
// far-shape.mjs shape, far-colour.mjs colours, src/render/near/farFile.js the file, src/render/near/far.js the game. Run it again after a bake, paint or dye of a person.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawn } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { constants, gunzipSync, gzipSync } from 'node:zlib';
import { CAST } from '../../src/render/near/cast.js';
import { EVIL, JOINTS, LIMB, MAGIC, read, STREAMS, TRIANGLES, UNIT } from '../../src/render/near/farFile.js';
import { createHuman, vary } from '../../src/render/models/folk/scene/human.js';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { VARIANTS } from '../../src/render/models/folk/scene/variants.js';
import { colourOf, loadPictures, needed } from './far-colour.mjs';
import { fit, hypot3, onTriangle, sub, cross, unit } from './far-mesh.mjs';
import { oda } from './far-oda.mjs';
import { ARMS, COLD, lighten, surface } from './far-shape.mjs';

const { abs, asin, max, min, round } = Math, ROOT = fileURLToPath(new URL('../../', import.meta.url)), FILE = join(ROOT, 'public/folk/far.bin');
const slice = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), byte = (x) => max(0, min(255, round(x))), srgb = (x) => byte(255 * (x <= 0.0031308 ? 12.92 * max(0, x) : 1.055 * x ** (1 / 2.4) - 0.055));

function human(name) {
  const other = VARIANTS[name];
  const parts = unpack(slice(readFileSync(join(ROOT, `public/folk/human-${other?.from ?? name}-1.bin`))));
  if (other) vary(parts, other);
  return { parts, person: createHuman(parts) };
}

/** Places on the finished surface with their colour and direction. */
function samples(s, look, eyes) {
  const out = []; let base = 0;
  s.rest.forEach((m, k) => {
    const g = m.mesh.geometry, uv = g.attributes.uv, tone = g.attributes.tone, lock = g.attributes.lock, own = g.attributes.normal;
    for (let t = 0; t < m.tri.length; t += 3) {
      const v = [m.tri[t], m.tri[t + 1], m.tri[t + 2]], P = v.map((i) => [m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]]), area = hypot3(cross(sub(P[1], P[0]), sub(P[2], P[0]))) / 2, n = max(1, min(60, round(area * 9e4))), list = []; let there = 0, cold = 0;
      for (let q = 0; q < n; q++) {
        let a = (q + 0.5) / n, b = (q * 0.618034 + 0.31) % 1; if (n === 1) a = b = 1 / 3; else if (a + b > 1) { a = 1 - a; b = 1 - b; } const w = [1 - a - b, a, b], mixed = (f) => w[0] * f(v[0]) + w[1] * f(v[1]) + w[2] * f(v[2]);
        const c = m.part in ARMS ? { good: [0, 1, 2].map((j) => mixed((i) => g.attributes.color.getComponent(i, j))), evil: [0, 1, 2].map((j) => mixed((i) => g.attributes.cold.getComponent(i, j))), dye: 0, alpha: 1 } : colourOf(look, m.part, uv ? mixed((i) => uv.getX(i)) : 0, uv ? mixed((i) => uv.getY(i)) : 0, { tone: tone ? mixed((i) => tone.getX(i)) : 0, lock: lock ? mixed((i) => lock.getX(i)) : 1, at: m.part === 'eye' ? unit([0, 1, 2].map((j) => mixed((i) => own.getComponent(i, j)))) : undefined });
        const p = [0, 1, 2].map((j) => w[0] * P[0][j] + w[1] * P[1][j] + w[2] * P[2][j]); list.push({ k, t: base + t / 3, p, n: [0, 1, 2].map((j) => mixed((i) => m.n[i * 3 + j])), area: area / n, c }); there += c.alpha; cold += c.coldAlpha ?? c.alpha;
      }
      if (max(there, cold) < n / 2) s.solid[base + t / 3] = 0; else out.push(...list.filter((x) => x.c.alpha || x.c.coldAlpha));
    }
    base += m.tri.length / 3;
  }); void eyes;
  return out;
}

/** Colour of every point of the finished surface, softened over a few centimetres, times `far` metres: so a border or a patch counts like a bump. Three of the good side, one of the evil. */
function paint(s, all, far) {
  const out = s.rest.map((m) => new Float64Array((m.p.length / 3) * 4)), sum = out.map((o) => new Float64Array(o.length / 4)), cellOf = (k) => (/^(face|eye)$/.test(s.rest[k].part) ? 0.009 : 0.025), strong = { face: 2.2, eye: 2.2, mane: 0.4, braid: 0.4, tress: 0.4, strands: 0.4 }, face = s.rest.findIndex((m) => m.part === 'face'), cells = s.rest.map(() => new Map());
  for (const x of all) { const q = x.p.map((v) => Math.floor(v / cellOf(x.k))).join(), m = cells[s.rest[x.k].part === 'eye' ? face : x.k]; let c = m.get(q); if (!c) m.set(q, c = [0, 0, 0, 0, 0]); x.c.good.forEach((v, i) => { c[i] += v * x.area; }); c[3] += (x.c.evil[0] * 0.3 + x.c.evil[1] * 0.55 + x.c.evil[2] * 0.15) * x.area; c[4] += x.area; }
  s.rest.forEach((m, k) => { const CELL = cellOf(k), much = far * (strong[m.part] ?? 1); for (let i = 0; i < sum[k].length; i++) { const p = [0, 1, 2].map((j) => m.p[i * 3 + j] / CELL - 0.5), f = p.map(Math.floor), c = [0, 0, 0, 0, 0]; for (let e = 0; e < 8; e++) { const d = [e & 1, (e >> 1) & 1, e >> 2], w = d.reduce((n, v, j) => n * (v ? p[j] - f[j] : 1 - p[j] + f[j]), 1), g = cells[k].get(f.map((v, j) => v + d[j]).join()); if (g) for (let j = 0; j < 5; j++) c[j] += g[j] * w; } if (c[4]) for (let j = 0; j < 4; j++) out[k][i * 4 + j] = Math.sqrt(max(0, c[j] / c[4])) * much; } });
  return out;
}

/** What counts: outline of hair and clothes first, then face; hands and shoes little. */
const WEIGH = [
  (part, p, J) => (part === 'face' ? (p[2] > J.head[2] ? 9 : 2) : part === 'hands' ? 1.2 : /^(sword|bow)$/.test(part) ? 8 : /^crest(Far)?$/.test(part) ? 6 : part === 'boots' ? 0.8 : part === 'mane' ? 0.8 : 1),
  (part) => (part === 'face' ? 1.5 : part === 'hands' || part === 'stockings' ? 3 : /^(sword|bow)$/.test(part) ? 8 : /^crest(Far)?$/.test(part) ? 6 : part === 'shield' ? 2.5 : /^(hilt|sheath|quiver)$/.test(part) ? 0.3 : part === 'boots' ? 1.5 : part === 'mane' ? 1.8 : /^(bodice|blouse)$/.test(part) ? 1.6 : 1),
];

function person(name) {
  const start = performance.now(), { parts, person: h } = human(name), look = parts.extra.look;
  const s = surface(h, parts), J = s.joints;
  const custom = name === 'oda' ? oda : null;
  let dots;
  if (!custom || process.env.LOOK) {
    loadPictures(needed(look).filter((n) => existsSync(join(ROOT, `public/textures/folk/${n}.webp`))));
    const all = samples(s, look);
    s.watch();
    dots = all.filter((x) => s.seen[x.t] > 0);
  }
  const levels = custom ? TRIANGLES.map((goal, level) => {
    const mesh = custom(level === 1);
    if (mesh.tri.length > goal) throw new Error(`${name}: ${mesh.tri.length} triangles exceed ${goal}`);
    return mesh;
  }) : simplify(s, dots, name);
  // Arms hang clear of hips and skirt
  const arm = J.armL[1] - J.handL[1], wide = max(levels[0].halfWidthAtHand ?? 0, ...levels[0].p.map((p, i) => (levels[0].bound[i][0] % EVIL === LIMB.armL || levels[0].bound[i][0] % EVIL === LIMB.armR || p[1] > J.hips[1] + 0.05 || p[1] < J.handL[1] - 0.02 ? 0 : abs(p[0])))), spread = max(0, asin(min(0.6, (wide + 0.035 * h.height / 1.68 - J.armL[0]) / arm)));
  const at = Object.fromEntries(JOINTS.map((n) => { const v = J[{ arm: 'armL', fore: 'foreL', leg: 'legL', shin: 'shinL', foot: 'footL' }[n] ?? n]; return [n, v.map((x) => +x.toFixed(4))]; }));
  const count = {}; levels[0].tri.forEach((t) => { const k = levels[0].parts[t[0]]; count[k] = (count[k] ?? 0) + 1; }); console.log(name, levels.map((l) => `${l.p.length}/${l.tri.length}`).join(' '), JSON.stringify(count), `spread ${spread.toFixed(2)}`, `${((performance.now() - start) / 1000).toFixed(0)} s`);
  return { name, height: h.height, ...(look.robe ? { robe: 1 } : {}), at, spread: +spread.toFixed(3), levels, near: { s, all: dots } };
}

function simplify(s, dots, name) {
  const J = s.joints, paints = [paint(s, dots, 0.09), paint(s, dots, 0.09)];
  const odd = dots.filter((x) => ![...x.p, ...x.n, ...x.c.good, ...x.c.evil].every(Number.isFinite)); if (odd.length) throw new Error(`${name}: ${odd.length} places without a colour, ${s.rest[odd[0].k].part} ${JSON.stringify(odd[0])}`);
  // The eye as it is seen between the lids
  const eyeK = new Set(s.rest.flatMap((r, k) => (r.part === 'eye' ? [k] : []))), eyes = [...eyeK].map((k) => { const l = dots.filter((x) => x.k === k && x.n[2] > 0.3), at = [0, 1, 2].map((j) => (j === 2 ? max(...l.map((x) => x.p[2])) + 0.012 : l.reduce((n, x) => n + x.p[j] * x.area, 0) / l.reduce((n, x) => n + x.area, 0))), wide = (j) => Math.sqrt(l.reduce((n, x) => n + (x.p[j] - at[j]) ** 2, 0) / l.length); return { at, w: 2.1 * wide(0), h: 2.3 * wide(1), dots: l }; });
  return TRIANGLES.map((goal, level) => {
    const sash = level === 1 && name === 'kambara-farmer';
    const m = lighten(s, dots, paints[level], goal - (sash ? 4 : 0), { fewest: level ? 0.4 : 0.25, eyes: level ? [] : eyes, lift: level ? 0.022 : 0.012, stiff: level ? 14 : 90, crumb: level ? 0.004 : 0.0012, edge: level ? 16 : 10, gap: level ? 0.02 : 0.011, skin: level ? new Set(['boots', 'mane', 'hands']) : new Set(), weigh: (part, p) => WEIGH[level](part, p, J), drop: (part) => level === 1 && ((sash && part === 'sash') || (COLD.has(part) && part !== 'cold') || /^(hilt|sheath|gold|beads|clasp|tools|metal|fringe|furTips|tassel|cord|topcord)$/.test(part)) });
    if (sash) {
      // The loose end is thin enough to disappear in the automatic reduction.
      // Keep four triangles on its measured folds and project the woven strip onto them.
      const k = s.rest.findIndex((r) => r.part === 'sash'), i = m.p.length;
      m.home[k] = k;
      for (const [x, y, z] of [[-0.12, 0.968, 0.28], [-0.01, 0.968, 0.3], [-0.124, 0.76, 0.273], [0, 0.76, 0.31], [-0.104, 0.56, 0.316], [-0.027, 0.568, 0.299]]) {
        m.p.push([x, y, z]); m.part.push(k); m.tie.push([LIMB.skirt, 0, 0, 0]);
      }
      for (const v of [i, i + 2]) m.tri.push([v, v + 2, v + 1], [v + 1, v + 2, v + 3]);
    }
    const of = m.part, T = m.tri, byPart = new Map(); T.forEach((t, i) => { const k = of[t[0]]; if (!byPart.has(k)) byPart.set(k, []); byPart.get(k).push(i); });
    const box = T.map((t) => [0, 1, 2].map((j) => [min(...t.map((v) => m.p[v][j])), max(...t.map((v) => m.p[v][j]))])), faceK = s.rest.findIndex((r) => r.part === 'face'), S = [];
    for (const x of dots) {
      const from = byPart.get(m.home[x.k]) ?? (eyeK.has(x.k) && level ? byPart.get(faceK) : null); if (!from) continue; let best = null;
      for (const i of from) { let far = 0; for (let j = 0; j < 3; j++) { const d = max(box[i][j][0] - x.p[j], x.p[j] - box[i][j][1], 0); far += d * d; } if (best && far >= best[0]) continue; const r = onTriangle(x.p, ...T[i].map((v) => m.p[v])); if (!best || r[0] < best[0]) best = [r[0], i, r[1], r[2]]; }
      if (best[0] > 0.004) continue; const w = [1 - best[2] - best[3], best[2], best[3]]; S.push({ v: T[best[1]], k: w, w: x.area * 1e4, c: [...x.c.good, ...x.c.evil, ...x.n, x.c.dye === 1 ? 1 : 0, x.c.dye === 2 ? 1 : 0, x.c.dye === 3 ? 1 : 0] });
    }
    for (const k of level ? [] : byPart.keys()) if (eyeK.has(k)) byPart.get(k).forEach((i, q) => { const l = eyes[q >> 1].dots, sum = (g) => [0, 1, 2].map((j) => (l.reduce((n, x) => n + g(x)[j] * x.area, 0) / l.reduce((n, x) => n + x.area, 0)) * 0.22); for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) S.push({ v: T[i], k: w, w: 1, c: [...sum((x) => x.c.good), ...sum((x) => x.c.evil), 0, 0, 1, 0, 0, 0] }); });
    // The trunk below: colour of what lies over it
    if (byPart.has(-1)) for (const v of new Set(byPart.get(-1).flatMap((i) => T[i]))) { const near = dots.map((x) => [Math.hypot(x.p[0] - m.p[v][0], x.p[1] - m.p[v][1], x.p[2] - m.p[v][2]), x]).sort((a, b) => a[0] - b[0]).slice(0, 60).map(([, x]) => x), mean = (g) => [0, 1, 2].map((j) => (near.reduce((n, x) => n + g(x)[j], 0) / near.length) * 0.8), at = [m.p[v][0], 0.02, m.p[v][2] - J.neck[2]]; S.push({ v: [v, v, v], k: [1, 0, 0], w: 50, c: [...mean((x) => x.c.good), ...mean((x) => x.c.evil), ...unit(at[0] || at[2] ? at : [0, 1, 0]), ...[1, 2, 3].map((d) => near.filter((x) => x.c.dye === d).length / near.length)] }); }
    const f = fit(m.p.length, S, T, 12), bound = m.tie;
    return { p: m.p, tri: T, n: m.p.map((_, i) => unit([f[6][i], f[7][i], f[8][i]])), good: m.p.map((_, i) => [f[0][i], f[1][i], f[2][i]]), evil: m.p.map((_, i) => [f[3][i], f[4][i], f[5][i]]), dye: m.p.map((_, i) => { const l = [f[9][i], f[10][i], f[11][i]], b = l.indexOf(max(...l)); return l[b] > 0.4 ? b + 1 : 0; }), bound: bound.map(([l, ...r], i) => [l + (COLD.has(s.rest[of[i]]?.part) ? EVIL : 0) + (ARMS[s.rest[of[i]]?.part] ?? 0), ...r]), parts: of.map((k) => s.rest[k]?.part ?? 'trunk') };
  });
}

/** One level as the bytes of the file. */
function bytes({ p, n, good, evil, dye, bound, tri }) {
  // Points in the order of the triangles: neighbours are alike
  const id = new Map(), order = []; const index = tri.flatMap((t) => t.map((v) => { if (!id.has(v)) { id.set(v, order.length); order.push(v); } return id.get(v); })), P = order.length, d = new Uint8Array(P * STREAMS);
  order.forEach((v, i) => {
    const put = (stream, x) => { d[stream * P + i] = x; }; p[v].forEach((x, j) => { const q = round(x / UNIT) & 65535; put(j * 2, q & 255); put(j * 2 + 1, q >> 8); }); n[v].forEach((x, j) => put(6 + j, byte((x * 0.5 + 0.5) * 255)));
    put(9, bound[v][0]); for (let j = 0; j < 3; j++) { put(10 + j, byte(bound[v][j + 1] * 255)); put(13 + j, srgb(good[v][j])); put(16 + j, srgb(evil[v][j])); } put(19, dye[v]);
  });
  const c = new Uint8Array(index.length * 2); let last = 0; index.forEach((v, i) => { const e = ((v - last) << 1 ^ (v - last) >> 31) & 65535; last = v; c[i] = e & 255; c[index.length + i] = e >> 8; });
  return { counts: [P, tri.length], data: Buffer.concat([Buffer.from(d), Buffer.from(c)]) };
}

const asked = process.argv[2], PIECE = process.env.PIECE; const old = !PIECE && existsSync(FILE) ? read(new Uint8Array(gunzipSync(readFileSync(FILE)))) : { people: [] }, all = Object.entries(CAST).filter(([, r]) => !r[5]?.later).map(([n]) => n);
const names = asked === 'light' ? [] /* only pack the small file again */ : asked === 'all' ? all : asked ? asked.split(',') : old.people.map((p) => p.name), made = new Map();
// Workers replace entire records, so keep the atlas order and coordinates before merging.
const faces = !PIECE && process.env.KEEP_FACES === '1' ? old.people.map(({ name, face }) => ({ name, face })) : null;
// Several at once, each a file of its own that is put together here
if (!PIECE && names.length > 1) {
  // Each person a run of its own, three at a time: the pictures and meshes of many do not fit into memory
  const files = names.map((n) => join(ROOT, `scripts/people/work/far-${n}.bin`)), queue = names.map((n, i) => [n, files[i]]); mkdirSync(join(ROOT, 'scripts/people/work'), { recursive: true });
  const run = ([n, f]) => new Promise((done, fail) => { spawn(process.execPath, [fileURLToPath(import.meta.url), n], { env: { ...process.env, PIECE: f }, stdio: 'inherit' }).on('close', (code, signal) => (code !== 0 ? fail(new Error(`${n} ended with ${code ?? signal}`)) : done())); });
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
  for (const f of files) for (const p of read(new Uint8Array(gunzipSync(readFileSync(f)))).people) { const i = old.people.findIndex((q) => q.name === p.name); if (i < 0) old.people.push(p); else old.people[i] = p; }
} else for (const n of names) { const p = person(n); made.set(n, p); if (process.env.LOOK) picture(p); }
// Kept ones go over as they are
const raw = ({ points, triangles, data, index }) => { const c = new Uint8Array(index.length * 2); let last = 0; index.forEach((v, i) => { const e = ((v - last) << 1 ^ (v - last) >> 31) & 65535; last = v; c[i] = e & 255; c[index.length + i] = e >> 8; }); return { counts: [points, triangles], data: Buffer.concat([Buffer.from(data), Buffer.from(c)]) }; };
const list = all.filter((n) => made.has(n) || old.people.some((p) => p.name === n)).map((n) => { const p = made.get(n) ?? old.people.find((q) => q.name === n), l = p.levels.map(made.has(n) ? bytes : raw); return { head: { name: n, height: p.height, ...(p.robe ? { robe: 1 } : {}), at: p.at, spread: p.spread, ...(p.face ? { face: p.face } : {}), counts: l.map((x) => x.counts) }, data: l.map((x) => x.data) }; });
const pack = (people) => { const head = Buffer.from(JSON.stringify({ people: people.map((p) => p.head) })), first = Buffer.alloc(8); first.writeUInt32LE(MAGIC, 0); first.writeUInt32LE(head.length, 4); return gzipSync(Buffer.concat([first, head, ...people.flatMap((p) => p.data)]), { level: constants.Z_BEST_COMPRESSION }); };
if (faces) {
  if (list.length !== faces.length || list.some(({ head }, i) => head.name !== faces[i].name || !faces[i].face)) {
    throw new Error('Cast changed or face missing: run without KEEP_FACES');
  }
  list.forEach(({ head }, i) => { head.face = faces[i].face; });
}
const file = pack(list); writeFileSync(PIECE ?? FILE, file);
// The lowest quality never draws the medium level: a file without it
if (!PIECE) { const light = pack(list.map((p) => ({ head: { ...p.head, counts: [[0, 0], p.head.counts[1]] }, data: [p.data[1]] }))); writeFileSync(FILE.replace('.bin', '-1.bin'), light); console.log(`${list.length} people, ${(file.length / 1024).toFixed(0)} KB, light ${(light.length / 1024).toFixed(0)} KB`); }
// The faces lie in the order of the file: rebuild together unless only geometry changed
if (!PIECE && !faces && asked !== 'light') execFileSync(process.execPath, [join(ROOT, 'scripts/people/far-faces.mjs')], { stdio: 'inherit' });

/** Near, medium and low beside each other, light from the upper left: only to judge outline and colours; the game has the last word. */
function picture({ name, near, levels, height }) {
  const W = 230, H = 420, turns = [0.35, 1.6, 3.4], cols = turns.length * 3, im = Buffer.alloc(W * cols * H * 2 * 3, 90), k = (H * 0.92) / height;
  const draw = (tri, X0, Y0, turn) => { const z = new Float32Array(W * H).fill(-9), c = Math.cos(turn), s = Math.sin(turn); for (const [P, N, C] of tri) { const q = P.map(([x, y, w]) => [(x * c - w * s) * k + W / 2, H * 0.96 - y * k, x * s + w * c]), e = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (abs(e) < 1e-6) continue; for (let y = max(0, Math.ceil(min(q[0][1], q[1][1], q[2][1]))); y <= min(H - 1, max(q[0][1], q[1][1], q[2][1])); y++) for (let x = max(0, Math.ceil(min(q[0][0], q[1][0], q[2][0]))); x <= min(W - 1, max(q[0][0], q[1][0], q[2][0])); x++) { const u = ((x - q[0][0]) * (q[2][1] - q[0][1]) - (y - q[0][1]) * (q[2][0] - q[0][0])) / e, v = ((q[1][0] - q[0][0]) * (y - q[0][1]) - (q[1][1] - q[0][1]) * (x - q[0][0])) / e, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const d = w * q[0][2] + u * q[1][2] + v * q[2][2]; if (d <= z[y * W + x]) continue; z[y * W + x] = d; const n = unit([0, 1, 2].map((j) => w * N[0][j] + u * N[1][j] + v * N[2][j])), nx = n[0] * c - n[2] * s, nz = n[0] * s + n[2] * c, l = 0.45 + 0.75 * max(0, -0.45 * nx + 0.6 * n[1] + 0.66 * nz), o = ((Y0 + y) * W * cols + X0 + x) * 3; for (let j = 0; j < 3; j++) im[o + j] = srgb((w * C[0][j] + u * C[1][j] + v * C[2][j]) * l); } } };
  [1, 0].forEach((good, row) => {
    const mine = levels.map((l) => l.tri.filter((t) => !good || !(l.bound[t[0]][0] & EVIL)).filter((t) => !(l.bound[t[0]][0] & 32)).map((t) => [t.map((v) => l.p[v]), t.map((v) => l.n[v]), t.map((v) => (good ? l.good : l.evil)[v])]));
    // near: every sample as a small square of its own
    turns.forEach((turn, i) => { const dots = near.all.filter((x) => (good ? x.c.alpha && !COLD.has(near.s.rest[x.k].part) : x.c.coldAlpha ?? x.c.alpha)), X0 = i * 3 * W, z = new Float32Array(W * H).fill(-9), c = Math.cos(turn), s = Math.sin(turn); for (const x of dots) { const X = (x.p[0] * c - x.p[2] * s) * k + W / 2, Y = H * 0.96 - x.p[1] * k, d = x.p[0] * s + x.p[2] * c, n = unit(x.n), l = 0.45 + 0.75 * max(0, -0.45 * (n[0] * c - n[2] * s) + 0.6 * n[1] + 0.66 * (n[0] * s + n[2] * c)); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const px = round(X) + a, py = round(Y) + b; if (px < 0 || py < 0 || px >= W || py >= H || d < z[py * W + px]) continue; z[py * W + px] = d; const o = ((row * H + py) * W * cols + X0 + px) * 3, q = good ? x.c.good : x.c.evil; for (let j = 0; j < 3; j++) im[o + j] = srgb(q[j] * l); } } mine.forEach((t, j) => draw(t, X0 + (j + 1) * W, row * H, turn)); });
  });
  const out = join(ROOT, `shots/people/far-${name}`); mkdirSync(join(ROOT, 'shots/people'), { recursive: true }); writeFileSync(`${out}.ppm`, Buffer.concat([Buffer.from(`P6 ${W * cols} ${H * 2} 255\n`), im])); execFileSync('python3', ['-I', '-c', 'import sys,os;from PIL import Image;Image.open(sys.argv[1]+".ppm").save(sys.argv[1]+".png");os.remove(sys.argv[1]+".ppm")', out]);
}
