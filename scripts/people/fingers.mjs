// Fewer triangles for hands that shall bend: what a triangle costs is judged in several poses at once (open, loose, around a handle, a fist), else long
// thin ones stay across the joints and stand up as spikes when the hand closes. Edges of the picture may shrink along themselves.
// Used by bake.mjs; HANDS=1 bake.mjs [name] puts new hands into finished files and leaves everything else as it is.
import * as T from 'three';
import { bend, freePose, gripOf, handOf, SIZE } from '../../src/render/models/folk/scene/grip.js';
import { compact, cross, dot, sub, unit } from './mesh.mjs';

const { hypot } = Math, SIDES = ['L', 'R'];
/** Matrices of the finger bones for a pose, from the resting place. @param {Record<string, { at: number[], to: number[] }>} J */
function bones(J, poseOf) {
  const out = {};
  for (const s of SIDES) {
    const h = handOf(J, s), B = {}, root = new T.Object3D(); for (const f of ['f0', 'f1', 'f2', 'f3', 'th']) { let last = root, from = [0, 0, 0]; for (const c of 'abc') { const b = B[f + c + s] = new T.Object3D(), at = J[f + c + s].at; b.position.set(...sub(at, from)); from = at; last.add(b); last = b; } }
    bend(h, /** @type {any} */ (B), poseOf(h)); root.updateMatrixWorld(true); for (const n in B) out[n] = B[n].matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(...J[n].at.map((x) => -x)));
  }
  return out;
}
const V = new T.Vector3(), W = new T.Vector3();
/** Points in a pose. w: weights by the name of the bone */
export function posed(p, w, J, poseOf) { const M = bones(J, poseOf); return p.map((a, i) => { V.set(0, 0, 0); let sum = 0; for (const b in w[i]) { const k = w[i][b]; sum += k; W.set(...a); if (M[b]) W.applyMatrix4(M[b]); V.addScaledVector(W, k); } return V.multiplyScalar(1 / (sum || 1)).toArray(); }); }
export const POSES = [(h) => freePose(h, 0.4), (h) => gripOf(h, { r: 0.014 }).pose, (h) => gripOf(h, { r: 0 }).pose, (h) => gripOf(h, { r: 0.045 }).pose];
export { SIZE };

const FINGER = /^(f\d|th)[abc][LR]$/, HAND = /^(hand|f\d.|th.)[LR]$/, share = (w, re) => { let k = 0, all = 0; for (const b in w) { all += w[b]; if (re.test(b)) k += w[b]; } return k / (all || 1); };
/**
 * @param {any} m mesh as in mesh.mjs @param {number} goal triangles @param {any} J joints @param {number} [keep] points of each open sleeve end that stay; all others there may go
 */
export function thinHands(m, goal, J, keep = 7) {
  const key = (p) => p.map((x) => Math.round(x * 2e4)).join(), ids = new Map(), id = m.p.map((p) => { const k = key(p); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); }), copies = []; id.forEach((g, v) => (copies[g] ??= new Set()).add(v));
  const first = copies.map((c) => [...c][0]), sets = [m.p, ...POSES.map((f) => posed(m.p, m.w, J, f))].map((l) => first.map((v) => l[v])), value = first.map((v) => 1 + 2.5 * share(m.w[v], HAND) + 3 * share(m.w[v], FINGER));
  const tris = m.tri.map((t) => t.slice()), alive = tris.map(() => true), at = copies.map(() => new Set()), Q = sets.map(() => copies.map(() => new Float64Array(10))), gid = (i) => tris[i].map((v) => id[v]); let count = 0;
  const plane = (n, d, s, q) => { const l = [n[0] * n[0], n[0] * n[1], n[0] * n[2], n[0] * d, n[1] * n[1], n[1] * n[2], n[1] * d, n[2] * n[2], n[2] * d, d * d]; for (let k = 0; k < 10; k++) q[k] += l[k] * s; };
  tris.forEach((t, i) => { const g = gid(i); if (g[0] === g[1] || g[1] === g[2] || g[0] === g[2]) { alive[i] = false; return; } count++; for (const x of g) at[x].add(i); sets.forEach((P, k) => { const f = cross(sub(P[g[1]], P[g[0]]), sub(P[g[2]], P[g[0]])), l = hypot(...f) || 1e-12, n = f.map((x) => x / l); for (const x of g) plane(n, -dot(n, P[g[0]]), l, Q[k][x]); }); });
  // the open end: planes standing on it, and a few points that stay for good
  const E = new Map(), rim = new Set(), stay = new Set(); tris.forEach((_, i) => { if (alive[i]) { const g = gid(i); for (let k = 0; k < 3; k++) { const a = g[k], b = g[(k + 1) % 3], e = a < b ? `${a},${b}` : `${b},${a}`; E.set(e, E.has(e) ? null : [a, b, g[(k + 2) % 3]]); } } });
  for (const e of E.values()) if (e) { const [a, b, o] = e, P = sets[0], d = sub(P[b], P[a]), n = unit(cross(d, cross(d, sub(P[o], P[a])))); for (const x of [a, b]) { rim.add(x); plane(n, -dot(n, P[a]), 4 * dot(d, d), Q[0][x]); } }
  for (const side of [1, -1]) { const l = [...rim].filter((x) => sets[0][x][0] * side > 0), got = [], apart = (x) => Math.min(...got.map((g) => hypot(...sub(sets[0][g], sets[0][x])))); while (got.length < Math.min(keep, l.length)) got.push(got.length ? l.reduce((a, b) => (apart(b) > apart(a) ? b : a)) : l[0]); for (const x of got) stay.add(x); }
  const near = (u) => { const s = new Set(); for (const i of at[u]) for (const x of gid(i)) if (x !== u) s.add(x); return s; }, cost = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
  const price = (u, v) => { let c = 0; sets.forEach((P, k) => { const l = hypot(...sub(P[u], P[v])); c += Math.max(0, cost(Q[k][u], P[v]) + cost(Q[k][v], P[v])) + 2e-9 * l + 2e-4 * l ** 4; }); return c * value[u]; };
  /** Where every copy of a point goes when it moves to its neighbour, or null: then the picture would tear */
  const way = (u, v) => { const to = new Map(); for (const i of at[u]) { const t = tris[i], a = t.find((x) => id[x] === u), b = t.find((x) => id[x] === v); if (b === undefined) continue; if (to.has(a) && to.get(a) !== b) return null; to.set(a, b); } return to.size === copies[u].size ? to : null; };
  const fits = (u, v) => {
    if (stay.has(u)) return null; const both = [...at[u]].filter((i) => gid(i).includes(v)); if (rim.has(u) && (!rim.has(v) || both.length !== 1)) return null; if (!rim.has(u) && both.length !== 2) return null;
    const nu = near(u), nv = near(v); let common = 0; for (const x of nu) if (nv.has(x)) common++; if (common !== both.length) return null; const to = way(u, v); if (!to) return null;
    for (const i of at[u]) if (!both.includes(i)) { const g = gid(i); for (let k = 0; k < sets.length; k++) { const P = sets[k], a = g.map((x) => P[x]), b = g.map((x) => P[x === u ? v : x]), n0 = cross(sub(a[1], a[0]), sub(a[2], a[0])), n1 = cross(sub(b[1], b[0]), sub(b[2], b[0])), long = Math.max(...[0, 1, 2].map((j) => hypot(...sub(b[j], b[(j + 1) % 3])))); if (dot(n0, n1) < (k ? 0.1 : 0.4) * hypot(...n0) * hypot(...n1)) return null; if (!k && hypot(...n1) < 0.09 * long * long && hypot(...n1) / long ** 2 < hypot(...n0) / Math.max(...[0, 1, 2].map((j) => hypot(...sub(a[j], a[(j + 1) % 3])))) ** 2) return null; } }
    return { both, to };
  };
  // a plain list, sorted anew now and then, is enough for two hands
  while (count > goal) {
    const list = []; copies.forEach((_, u) => { if (!at[u].size || stay.has(u)) return; let best = null; for (const v of near(u)) { const c = price(u, v); if ((!best || c < best[0]) && fits(u, v)) best = [c, u, v]; } if (best) list.push(best); }); if (!list.length) break;
    list.sort((a, b) => a[0] - b[0]); const touched = new Set(), most = Math.max(4, Math.min(list.length / 8, (count - goal) / 2)); let done = 0;
    for (const [, u, v] of list) { if (done >= most || count <= goal) break; if (touched.has(u) || touched.has(v)) continue; const f = fits(u, v); if (!f) continue; for (const x of near(u)) touched.add(x); touched.add(u);
      for (const i of f.both) { alive[i] = false; count--; for (const x of gid(i)) at[x].delete(i); } for (const i of [...at[u]]) { tris[i] = tris[i].map((x) => { const to = f.to.get(x); return to ?? x; }); at[v].add(i); } at[u].clear(); for (const q of Q) for (let k = 0; k < 10; k++) q[v][k] += q[u][k]; done++; }
    if (!done) break;
  }
  return compact({ ...m, a: { ...m.a }, tri: tris.filter((_, i) => alive[i]) });
}
