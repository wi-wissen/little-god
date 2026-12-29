// Bakes the people of the town: node scripts/people/bake.mjs [name]. The CC0 human base lies in scripts/people/data.
// HANDS=1: only the hands are made anew and put into the finished files (fingers.mjs); everything else is only packed again (points move 0.05 mm at most).
// People are always dressed: skin under clothes is cut away here and never stored.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { pack, unpack } from '../../src/render/models/folk/scene/pack.js';
import { base, person } from './base.mjs';
import { thinHands } from './fingers.mjs';
import { garments } from './garments.mjs';
import { jewels } from './jewel.mjs';
import { settle } from './parts-star.mjs';
import { caster, add, clip, compact, mix, normals, relax, smooth, sub, thin, unit } from './mesh.mjs';
import { PEOPLE } from './people.mjs';
import { braids } from './braid.mjs';
import { waves } from './parts-waves.mjs';
import { borrowed, expressions, MOVES } from './moves.mjs';
import { refine } from './refine.mjs';
import { sculpt } from './sculpt.mjs';
import { loops, updo } from './updo.mjs';
import { tighten } from './tight.mjs';
import { fitMouth } from './crowns.mjs';

const only = process.argv[2], B = base(), out = new URL('../../public/folk/', import.meta.url); mkdirSync(out, { recursive: true });
const r4 = (x) => Math.round(x * 1e5) / 1e5, names = ['hips', 'spine', 'chest', 'neck', 'head', ...['L', 'R'].flatMap((s) => ['clav', 'arm', 'fore', 'hand', 'f0a', 'f0b', 'f0c', 'f1a', 'f1b', 'f1c', 'f2a', 'f2b', 'f2c', 'f3a', 'f3b', 'f3c', 'tha', 'thb', 'thc', 'leg', 'shin', 'foot'].map((b) => b + s))];
/** Triangles of both hands with what is seen of the arms: near, middle. */
const HANDS = [1280, 640];
/** Triangles at most per cloth. */
const LEAST = { bodice: 1900, boots: 1500 }; // far level: with less they lose their shape
const FEW = { cloak: 10000, bags: 1800, clasp: 700, lap: 3800, cloths: 1800, tools: 1600, wraps: 900, skirt: 6200, bodice: 3400, blouse: 2000, sleeves: 2800, apron: 3800, boots: 2400, collar: 700, trousers: 5000, tail: 3000, sash: 4200, scarf: 5200, ends: 2000, bag: 1500, stockings: 1200 };
const vec = (A, v) => [A[v * 3], A[v * 3 + 1], A[v * 3 + 2]];

for (const [name, spec] of Object.entries(PEOPLE)) {
  if (only && only !== name) continue; const t0 = performance.now(), { s, grow, ...it } = person(B, spec); let A = it.A; const A0 = A.slice(), shaped = sculpt(B, A, spec.sheet), J = B.joints(A), tris = (F) => F.flatMap((f) => (f.v.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]]).map((k) => ({ v: k.map((i) => f.v[i]), t: k.map((i) => f.t[i]) })));
  if (spec.shoulders) { // the shoulders sit where they are drawn: [further out, higher] in metres for joint and arm
    const [dx, dy] = spec.shoulders, own = (w) => { let k = 0; for (const b in w) k += /^(arm|fore|hand|f\d|th)/.test(b) ? w[b] : /^clav/.test(b) ? w[b] * 0.6 : 0; return Math.min(1, k); };
    for (let v = 0; v < A.length / 3; v++) { const k = own(B.W[v]); if (k) { A[v * 3] += Math.sign(A[v * 3]) * dx * k; A[v * 3 + 1] += dy * k; } }
    for (const n in J) if (/^(arm|fore|hand|f\d|th)/.test(n)) for (const e of ['at', 'to']) J[n][e] = [J[n][e][0] + Math.sign(J[n][e][0]) * dx, J[n][e][1] + dy, J[n][e][2]]; for (const s of ['L', 'R']) J[`clav${s}`].to = J[`arm${s}`].at;
  }
  let W = B.W, body = B.faces.filter((f) => f.g === 'body');
  const eyes = ['l', 'r'].map((q) => { const g = [...B.groups[`helper-${q}-eye`]].map((v) => vec(A, v)), c = [0, 1, 2].map((k) => (Math.min(...g.map((p) => p[k])) + Math.max(...g.map((p) => p[k]))) / 2); return { at: c, r: g.reduce((x, p) => x + Math.hypot(...sub(p, c)), 0) / g.length }; });
  eyes.forEach((e, i) => { const { at: [x, y, z], r } = shaped.eye; e.at = [i ? -x : x, y, z]; e.r = r; });
  const head = [0, (eyes[0].at[1] + eyes[1].at[1]) / 2, eyes[0].at[2] - 0.03];
  if (spec.sheet.drawnAs) { const wide = eyes[0].at[0] - eyes[1].at[0]; for (const [n, k] of Object.entries(spec.sheet.drawnAs)) for (let v = 0; v < A.length / 3; v++) { const w = k * wide * smooth(spec.sheet.eye.c[1] - 0.014, spec.sheet.eye.c[1] - 0.026, A[v * 3 + 1]); for (const a of [0, 1, 2]) A[v * 3 + a] -= B.moves[n][v * 3 + a] * w; } } // the drawn expression goes, the face at rest stays
  // movements of the face: base points with the shifts added; everybody gets the shifts measured on the drawn face
  const size = eyes[0].at[0] - eyes[1].at[0], drawn = spec.sheet.gives ? expressions(B, A, spec.sheet, shaped) : borrowed(B, A, size, shaped); if (spec.sheet.gives) B.keep(drawn, size);
  const hollow = new Set();
  let moved = MOVES.map((move) => { const M = A.slice(); if (move === 'blink') shaped.shut(M, 1); else { const d = drawn.sets[move]; for (let i = 0; i < M.length; i++) M[i] += d[i]; } return M; });
  { W = W.slice(); for (const v of drawn.inner) W[v] = { ...W[v], maw: 1 }; const fine = refine(body, [A, ...moved], W, (c) => spec.sheet.fine(c)); body = fine.faces; [A, ...moved] = fine.sets; W = fine.W; for (const w of W) if (w.maw) { if (w.maw > 0.45) hollow.add(w); delete w.maw; } }
  // the inside of the mouth never lies before the face, at rest or moved: what shows through (not what is seen through open lips) goes behind it; teeth and hollow below too
  const behind = (() => {
    const [cx, cy, cz] = spec.sheet.maw[0], CELL = 0.004, near = body.map((f) => f.v).filter((t) => t.some((v) => Math.hypot(A[v * 3] - cx, A[v * 3 + 1] - cy) < 0.075 && A[v * 3 + 2] > cz - 0.04)), inner = [...new Set(near.flat())].filter((v) => hollow.has(W[v])), outer = near.filter((t) => !t.some((v) => hollow.has(W[v])));
    const faces = [A, ...moved].map((M) => {
      const cells = new Map(), tri = outer.flatMap((t) => (t.length > 3 ? [[t[0], t[1], t[2]], [t[0], t[2], t[3]]] : [t])).map((t) => t.map((v) => vec(M, v)));
      for (const t of tri) { const [x0, x1, y0, y1] = [0, 1].flatMap((a) => [Math.min(...t.map((p) => p[a])), Math.max(...t.map((p) => p[a]))].map((x) => Math.floor(x / CELL))); for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = `${i},${j}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); } }
      return ([x, y]) => { let front = -9; for (const [a, b, c] of cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? []) { const q = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(q) < 1e-12) continue; const s = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / q, t = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / q; if (s >= 0 && t >= 0 && s + t <= 1) front = Math.max(front, a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2])); } return front; };
    });
    [A, ...moved].forEach((M, q) => { for (const v of inner) { const p = vec(M, v), front = faces[q](p); if (p[2] > front - 0.0002 && p[2] < front + 0.012) M[v * 3 + 2] = front - 0.002; } });
    /** Puts a piece with movements behind the face. */
    return (m) => { const back = (p, q) => { const front = faces[q](p); return p[2] > front - 0.0002 && p[2] < front + 0.02 ? [p[0], p[1], front - 0.002] : p; }; m.p.forEach((p, i) => { const rest = back(p, 0); m.m.forEach((l, q) => { l[i] = sub(back(add(p, l[i]), q + 1), rest); }); m.p[i] = rest; }); return m; };
  })();
  const all = tris(body), P = Array.from({ length: W.length }, (_, v) => vec(A, v)), N0 = normals(P, all.map((t) => t.v)), calmN = normals(relax({ p: P, tri: all.map((t) => t.v) }, 9).p, all.map((t) => t.v)), N = N0.map((n, v) => unit(mix(n, calmN[v], 0.6 * Math.min(1, W[v].head ?? 0)))); // softer light on the face than its fine shape would give
  const movedN = moved.map((M) => normals(P.map((_, v) => vec(M, v)), all.map((t) => t.v)));
  const weigh = (v) => W[v];
  /** Triangles of the base mesh as an own mesh, split where the picture has a seam. */
  const cutout = (list, uv, faceMoves, keepN = true) => { const id = new Map(), m = { p: [], n: [], w: [], a: { uv: [] }, m: faceMoves ? moved.map(() => []) : null, mn: faceMoves ? moved.map(() => []) : null, tri: [], src: [] }; m.tri = list.map((t) => t.v.map((v, i) => { const k = `${v}/${t.t[i]}`; if (!id.has(k)) { id.set(k, m.p.length); m.src.push(v); m.p.push(P[v]); m.w.push(weigh(v)); m.a.uv.push(uv[t.t[i]] ?? [0, 0]); m.n.push(N[v]); if (faceMoves) moved.forEach((M, q) => { m.m[q].push(sub(vec(M, v), P[v])); m.mn[q].push(sub(unit(mix(movedN[q][v], calmN[v], 0.6 * Math.min(1, W[v].head ?? 0))), N[v])); }); } return id.get(k); })); if (!keepN) delete m.n; return m; };
  const clothes = garments({ spec, J, P, all, W, name }), G = {};

  // skin: head and neck down to the collar, forearms and hands
  const big = (v, re) => { let k = 0; for (const b in W[v]) if (re.test(b)) k += W[v][b]; return k; }, HEAD = /^(head|neck)$/, ARM = spec.sheet.body.bareArm ? /^(arm|fore|hand|f\d|th)/ : /^(fore|hand|f\d|th)/;
  const faceT = all.filter((t) => t.v.some((v) => big(v, HEAD) > 0.02 || P[v][1] > J.neck.at[1] - (spec.sheet.chest ?? 0.13) * spec.height / 1.64 && Math.abs(P[v][0]) < 0.15)), handT = all.filter((t) => t.v.every((v) => big(v, ARM) > 0.05));
  let face = cutout(faceT, round(faceT), true); face.a.uv = face.p.map(wrap); face.a.rest = face.p.map((p) => sub(p, head)); clipKeep(face, (p, w) => Math.min(clothes.neck(p) - 0.012 * spec.height / 1.64, Math.max(J.neck.at[1] - p[1], Math.abs(p[0]) - 0.125 * spec.height / 1.64), 0.03 - (w.head ?? 0) * 0.1)); if (clothes.shoulders) face.p = face.p.map(([x, y, z]) => [Math.sign(x) * Math.min(Math.abs(x), clothes.shoulders - 0.006 + 0.09 * smooth(J.neck.at[1] + 0.015, J.neck.at[1] + 0.055, y) + 2 * Math.max(0, z - 0.02)), y, z]); face = compact(face); if (shaped) { seam(face); const dark = new Map(); face.tri = face.tri.map((t) => (t.some((v) => hollow.has(face.w[v])) ? t.map((v) => { if (!dark.has(v)) { const n = face.p.length; dark.set(v, n); for (const l of [face.p, face.n, face.w, ...Object.values(face.a), ...face.m, ...face.mn]) l.push(l[v]); face.a.uv[n] = [0.004, 0.996]; } return dark.get(v); }) : t)); }
  let hands = cutout(handT, B.VT); hands.a.rest = hands.p.map(() => [0, -9, 0]); clipKeep(hands, (p, w) => clothes.sleeve(p, w) + 0.004); hands = compact(hands); hands.p = clothes.arm(hands.p, hands.w); if (spec.sheet.body?.stout) { const n = normals(hands.p, hands.tri), key = (p) => p.map((x) => x.toFixed(5)).join(), sum = {}; hands.p.forEach((p, i) => { sum[key(p)] = add(sum[key(p)] ?? [0, 0, 0], n[i]); }); hands.p = hands.p.map((p, i) => add(p, unit(sum[key(p)]), spec.sheet.body.stout * Object.entries(hands.w[i]).reduce((x, [b, k]) => x + (/^(hand|f\d|th)/.test(b) ? k : 0), 0))); } // stout: strong fingers, metres
  /** Own picture coordinates of a drawn head: once around the axis, straight up; the join runs down the neck under the hair. */
  /** Triangles across the seam of the round picture get their own points on its far side. */
  function seam(m) { const N = m.p.length, rows = [...Object.values(m), ...Object.values(m.a), ...(m.m ?? []), ...(m.mn ?? [])].filter((l) => Array.isArray(l) && l.length === N), twin = new Map(); m.tri = m.tri.map((t) => { const hi = Math.max(...t.map((v) => m.a.uv[v][0])); return t.map((v) => { if (hi - m.a.uv[v][0] < 0.5) return v; if (!twin.has(v)) { for (const l of rows) l.push(l[v]); m.a.uv[m.p.length - 1] = [m.a.uv[v][0] + 1, m.a.uv[v][1]]; twin.set(v, m.p.length - 1); } return twin.get(v); }); }); }
  function wrap(p) { return [Math.atan2(p[0], (spec.sheet.fold && Math.abs(p[0]) < 0.035 && p[2] < spec.sheet.fold ? Math.min(p[2], 0.004) : p[2]) - 0.02) / 2 / Math.PI + 0.5, Math.max(0.006, (p[1] - spec.sheet.at[1] + 0.277) / 0.4)]; }
  function round(list) { for (const t of list) t.t = t.v; return []; }
  function clipKeep(m, g) { const n0 = m.n, before = m.p.length; clip(m, g); for (let i = before; i < m.p.length; i++) { let b = 0, bd = 1e9; for (let j = 0; j < before; j++) { const d = Math.hypot(...sub(m.p[i], m.p[j])); if (d < bd) { bd = d; b = j; } } n0[i] = n0[b]; if (m.mn) for (const q of m.mn) q[i] = q[b]; } }
  const { bare } = spec.sheet, kept = spec.sheet.ear.keep ?? 9, hidden = (p) => bare !== 'all' && !(bare && Math.abs(p[0]) > 0.064 && p[1] < head[1] + 0.01) && Math.abs(p[0]) < kept && (p[1] > head[1] + 0.02 && p[2] < 0.06 || p[2] < 0 && p[1] > head[1] - 0.06); // bare: ears ('ear') or the whole skull ('all') show; ear.keep: from this width on it is an ear that shows
  face = thin(face, spec.sheet.faceTriangles, (v) => { const [, y, z] = face.a.rest[v]; return hidden(face.p[v]) ? 0.05 : spec.sheet.fine(face.p[v]) > 1 ? 40 : z > 0.03 && y > -0.12 ? 9 : 1; }); hands = thinHands(hands, spec.sheet.body?.few?.hands ?? HANDS[0], J, 12);
  if (process.env.HANDS) { // both levels of the finished files; who has none is not in the game yet
    if (!existsSync(new URL(`human-${name}.bin`, out))) { console.log(name, 'has no file'); continue; }
    for (const level of [0, 1]) { const f = new URL(`human-${name}${level ? '-1' : ''}.bin`, out), b = readFileSync(f), parts = unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), was = parts.hands.index.count / 3, gone = Math.max(...names.flatMap((n) => J[n].at.map((x, k) => Math.abs(x - parts.extra.joints[n].at[k])))); parts.hands = geometry(level ? thinHands(hands, HANDS[1], J) : hands); if (gone > 0.0005) throw new Error(`${name}: other joints than in the file (${gone})`); writeFileSync(f, tighten(/** @type {ArrayBuffer} */ (pack(Object.fromEntries(Object.entries(parts).filter(([, g]) => g?.isBufferGeometry)), parts.extra).buffer)).data); console.log(name, level, 'hands', was, '→', parts.hands.index.count / 3, Math.round(performance.now() - t0), 'ms'); }
    continue;
  }
  if (spec.sheet.cavity) face.a.uv.forEach(([u, v], i) => { if (u < 0.005 && v > 0.99) face.p[i][2] -= spec.sheet.cavity * smooth(0.012, 0.026, Math.abs(face.p[i][1] - spec.sheet.maw[0][1])); }); // cavity: metres the hollow of the mouth moves back where it would come through the cheek
  G.face = face; G.hands = hands; if (clothes.parts.tattoo) settle(clothes.parts.tattoo, hands);

  G.lashes = shaped.lashes(vec, moved, MOVES);
  { const mane = updo(spec.sheet.hair, name, head), stray = loops(spec.sheet, name, head); if (mane) G.mane = mane; if (stray) G.stray = stray; if (spec.sheet.hair.braid) Object.assign(G, braids(spec.sheet, name, J)); if (spec.sheet.hair.locks) Object.assign(G, waves(spec.sheet, name)); if (G.braid && spec.sheet.body?.few?.braid) G.braid = thin(G.braid, spec.sheet.body.few.braid); }
  // teeth and the hollow behind the lips
  if (spec.sheet.body?.jewel && G.mane) Object.assign(G, jewels(spec.sheet.body, caster(G.mane.p, G.mane.tri.filter((t) => t.every((v) => G.mane.p[v][0] < 0.02))), caster(P, all.filter((t) => t.v.every((v) => W[v].head > 0.5)).map((t) => t.v))));
  G.teeth = behind(teeth(spec.sheet, drawn.lips)); G.maw = behind(maw(spec.sheet, drawn.lips));
  /** Shift of something that hangs on the lower jaw. */
  function jaw(lips, k = 1) { return MOVES.map((n) => (lips[n] ? [0, lips[n].jaw[1] * k, -0.15 * Math.abs(lips[n].jaw[1])] : [0, 0, 0])); }
  /** Two curved rows; uv.x counts the teeth. */
  function teeth({ teeth: { y, wide, z } }, lips) { const m = { p: [], w: [], a: { uv: [] }, m: MOVES.map(() => []), tri: [] }, J = jaw(lips); for (const low of [0, 1]) { const o = m.p.length, C = 44; for (let j = 0; j < 4; j++) for (let i = 0; i <= C; i++) { const u = (i / C) * 2 - 1, x = u * wide * (low ? 0.86 : 1), h = j / 3, n = u * 5.5, edge = 0.0009 * Math.abs(Math.sin(n * Math.PI + (low ? 0.6 : 0))) - 0.0008; m.p.push([x, low ? y - 0.0012 - h * 0.012 + edge * (1 - h) : y + h * 0.0165 - edge * (1 - h) + x * x * 2.2, z - (low ? 0.0042 : 0) - x * x * 19 - 0.003 * h * h]); m.w.push({ head: 1 }); m.a.uv.push([n + (low ? 0.2 : 0), low ? 1 - h * 0.6 : h]); m.m.forEach((l, q) => l.push(low ? J[q] : [0, 0, 0])); } for (let j = 0; j < 3; j++) for (let i = 0; i < C; i++) { const a = o + j * (C + 1) + i, b = a + C + 1; m.tri.push(...(low ? [[a, b, a + 1], [a + 1, b, b + 1]] : [[a, a + 1, b], [a + 1, b + 1, b]])); } } return m; }
  function maw(D, lips) { const [c, r] = D.maw, m = { p: [], w: [], a: { uv: [] }, m: MOVES.map(() => []), tri: [] }, J = jaw(lips), put = (p, u, low) => { m.p.push(p); m.w.push({ head: 1 }); m.a.uv.push([u, 0]); MOVES.forEach((n, q) => m.m[q].push([lips[n] ? p[0] * (Math.max(0, lips[n].wide - 0.02)) * 0.95 : 0, J[q][1] * low, 0])); }, grid = (n, k, at) => { const o = m.p.length; for (let i = 0; i <= k; i++) for (let j = 0; j <= n; j++) { at(i / k, j / n); if (i && j) { const q = o + i * (n + 1) + j; m.tri.push([q, q - 1, q - n - 1], [q - 1, q - n - 2, q - n - 1]); } } };
    grid(16, 7, (i, j) => { const a = i * 1.9, b = j * 2 * Math.PI, y = Math.sin(a) * Math.sin(b); put([c[0] + Math.sin(a) * Math.cos(b) * r[0], c[1] + y * r[1], c[2] - Math.cos(a) * r[2]], 0, smooth(0.3, -0.7, y)); });
    grid(10, 5, (i, j) => { const x = j * 2 - 1, a = i * 1.5; put([x * 0.02 * Math.cos(x * 0.9), c[1] - 0.012 + 0.006 * Math.sin(a) * (1 - x * x * 0.8) - 0.0012 * Math.exp(-((x / 0.15) ** 2)), c[2] - 0.01 + 0.036 * r[2] / 0.045 * Math.cos(a) * (1 - 0.25 * x * x)], 1, 1); }); return m; }
  // what dye.py needs: the clothes as they hang in the drawing
  { const work = new URL('./work/', import.meta.url); mkdirSync(work, { recursive: true }); writeFileSync(new URL(`${name}-dress.json`, work), JSON.stringify(Object.fromEntries(Object.entries(clothes.parts).map(([n, m]) => [n, { uv: m.a.uv, q: m.q.map((p) => p.map(r4)), tri: m.tri, dye: m.dye }])))); for (const m of Object.values(clothes.parts)) { delete m.q; delete m.dye; } }
  if (G.mane && spec.sheet.body?.few?.mane) G.mane = thin(G.mane, spec.sheet.body.few.mane, undefined, true);
  // Straight laces can use fewer points than the curved toe and welt.
  const contour = (n, m) => n === 'boots' && spec.sheet.body?.garments?.boot?.rounded
    ? v => m.p[v][1] < 0.035 ? 95 : m.p[v][1] < 0.09 ? 12 : 1
    : undefined;
  for (const [n, m] of Object.entries(clothes.parts)) G[n] = thin(m, (spec.sheet.body?.few?.[n] ?? spec.sheet.few?.[n] ?? FEW[n] ?? 1e9), contour(n, m));

  function geometry(m) {
    const g = new T.BufferGeometry(), count = m.p.length, n = m.n ?? normals(m.p, m.tri), set = (k, l, size) => g.setAttribute(k, new T.Float32BufferAttribute(l.flat(), size)); set('position', m.p, 3); set('normal', n, 3); for (const k in m.a) set(k, m.a[k].map((x) => (Array.isArray(x) ? x : [x])), Array.isArray(m.a[k][0]) ? m.a[k][0].length : 1); g.setIndex(m.tri.flat());
    const I = new Uint16Array(count * 4), Q = new Float32Array(count * 4); m.w.forEach((w, v) => { const l = Object.entries(w).filter((e) => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = l.reduce((x, e) => x + e[1], 0) || 1; l.forEach(([b, k], i) => { I[v * 4 + i] = names.indexOf(b); Q[v * 4 + i] = k / sum; }); }); g.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(Q, 4));
    if (m.m) { g.morphTargetsRelative = true; g.morphAttributes.position = m.m.map((l) => new T.Float32BufferAttribute(l.flat(), 3)); if (m.mn) g.morphAttributes.normal = m.mn.map((l) => new T.Float32BufferAttribute(l.flat(), 3)); } return g;
  }
  const extra = { height: spec.height, joints: Object.fromEntries(names.map((n) => [n, { at: J[n].at.map(r4), to: J[n].to.map(r4) }])), names, moves: MOVES, eyes: eyes.map((e) => ({ at: e.at.map(r4), r: r4(e.r) })), head: head.map(r4), look: spec.look, waist: r4(clothes.waist) };
  // hands: the open end of the bare arm keeps seven points, else it becomes a spike below the sleeve (arms.mjs mends finished files)
  // fitMouth builds Mira's near face directly from her dialogue face to keep all eyelid movements.
  // After between.mjs for the in-between ages, refresh with mouths.mjs before running middle.mjs.
  const levels = [];
  for (const [level, share] of [[0, 1], [1, 0.42]]) {
    const L = {}, few = level ? spec.sheet.body?.far ?? {} : {}; for (const [n, m] of Object.entries(G)) { if (few[n] === 0 || (level && n === 'face' && name.startsWith('mira-'))) continue; const q = level ? (n === 'hands' ? (h) => thinHands(h, few.hands ?? HANDS[1], J) : thin)(m, few[n] ?? (n === 'face' ? 3000 : Math.max(LEAST[n] ?? 0, Math.round(m.tri.length * share))), n === 'face' ? (v) => (m.p[v][2] > head[2] + 0.03 && m.p[v][1] > head[1] - 0.12 ? 6 : 1) : contour(n, m), true) : m; L[n] = geometry(q); }
    levels.push({ L, meta: { ...extra } });
  }
  fitMouth(name, levels[0].L, levels[1].L, levels[0].meta, levels[1].meta);
  for (const [level, { L, meta }] of levels.entries()) {
    const { data } = tighten(/** @type {ArrayBuffer} */ (pack(L, meta).buffer)), count = Object.fromEntries(Object.entries(L).map(([q, g]) => [q, g.index.count / 3])); writeFileSync(new URL(`human-${name}${level ? `-${level}` : ''}.bin`, out), data); console.log(name, level, Object.values(count).reduce((a, q) => a + q, 0), 'triangles', JSON.stringify(count), Math.round(data.length / 1024), 'KB', Math.round(performance.now() - t0), 'ms');
  }
}
