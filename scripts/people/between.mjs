// A person at an age between two finished ones: node scripts/people/between.mjs [name] (list: mira-ages.mjs). Seconds instead of a bake, and no pictures of its own.
// Both neighbours are the same base mesh with the same point numbers, so their points can be mixed one by one. The way from the neighbour `wear` to the mixture
// is a smooth warp of space; it takes the finished file of that neighbour along: skin, clothes, hair, movements of the face. Its picture coordinates stay, so its pictures fit.
import { readFileSync, writeFileSync } from 'node:fs';
import { pack, unpack } from '../../src/render/models/folk/scene/pack.js';
import { base, person } from './base.mjs';
import { smooth, sub, unit } from './mesh.mjs';
import { AGES } from './mira-ages.mjs';
import { PEOPLE } from './people.mjs';
import { sculpt, warp } from './sculpt.mjs';
import { tighten } from './tight.mjs';

const only = process.argv[2], B = base(), shaped = new Map(), folder = new URL('../../public/folk/', import.meta.url), at = (A, v) => [A[v * 3], A[v * 3 + 1], A[v * 3 + 2]], r5 = (x) => Math.round(x * 1e5) / 1e5, read = (n) => { const b = readFileSync(new URL(`human-${n}.bin`, folder)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };

/** Points of the base mesh of a finished person, by the same steps as in bake.mjs; and the rows around lids. */
function points(name) {
  if (shaped.has(name)) return shaped.get(name); const spec = PEOPLE[name], S = spec.sheet, { A } = person(B, spec), form = sculpt(B, A, S);
  if (spec.shoulders) { const [dx, dy] = spec.shoulders; for (let v = 0; v < A.length / 3; v++) { let k = 0; const w = B.W[v]; for (const b in w) k += /^(arm|fore|hand|f\d|th)/.test(b) ? w[b] : /^clav/.test(b) ? w[b] * 0.6 : 0; k = Math.min(1, k); A[v * 3] += Math.sign(A[v * 3]) * dx * k; A[v * 3 + 1] += dy * k; } }
  if (S.drawnAs) { const wide = form.eye.at[0] * 2; for (const [n, k] of Object.entries(S.drawnAs)) for (let v = 0; v < A.length / 3; v++) { const w = k * wide * smooth(S.eye.c[1] - 0.014, S.eye.c[1] - 0.026, A[v * 3 + 1]); for (const a of [0, 1, 2]) A[v * 3 + a] -= B.moves[n][v * 3 + a] * w; } }
  const one = { A, lids: form.lids.slice(0, 4).flatMap((l) => l.map(([v]) => v)) }; shaped.set(name, one); return one;
}

/** HANDS=1: the finished file with other hands, as in bake.mjs. */
const handsOnly = (n, hands) => { const { extra, ...was } = read(n); return pack({ ...Object.fromEntries(Object.entries(was).filter(([, g]) => g?.isBufferGeometry)), hands }, extra); };

for (const [name, { from, to, t, wear }] of Object.entries(AGES)) {
  if (only && only !== name) continue; const start = performance.now(), a = points(from), b = points(to), own = points(wear), blend = (p, q) => p.map((x, k) => x + (q[k] - x) * t), X = [from, to, wear].map((n) => read(n).extra);
  // handles: base points thinned to a grid that is fine at the face, middling at the hands, coarse elsewhere; and the joints
  const [E] = X[2].eyes, seen = new Set(), H = [], put = (p, q) => H.push([p, sub(q, p), 0.0003]), head = (p) => p[1] > E.at[1] - 0.13, goal = (v) => blend(at(a.A, v), at(b.A, v));
  for (const v of [...own.lids, ...B.groups.body]) { const p = at(own.A, v), face = head(p) && p[2] > 0.03, cell = face && Math.hypot(Math.abs(p[0]) - E.at[0], p[1] - E.at[1]) < 0.03 ? 0.006 : face ? 0.012 : head(p) ? 0.025 : Object.keys(B.W[v]).some((n) => /^(hand|f\d|th)/.test(n)) ? 0.02 : 0.05, key = [cell, ...p.map((x) => Math.round(x / cell))].join(); if (seen.has(key)) continue; seen.add(key); put(p, goal(v)); }
  const joints = Object.fromEntries(X[2].names.map((n) => [n, Object.fromEntries(['at', 'to'].map((e) => [e, blend(...X.slice(0, 2).map((x) => x.joints[n][e])).map(r5)]))]));
  const F = warp(H), free = (p) => { const d = F(p), sole = smooth(0.08, 0, p[1]); if (sole) d[1] -= sole * F([p[0], 0, p[2]])[1]; return [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; }; // soles stay on the ground
  let far = 0, sum = 0, n = 0; for (const v of B.groups.body) { const p = at(own.A, v); if (!head(p) || p[2] < 0.03) continue; const d = Math.hypot(...sub(free(p), goal(v))); far = Math.max(far, d); sum += d; n++; }
  const eyes = X[0].eyes.map((e, i) => ({ at: blend(e.at, X[1].eyes[i].at).map(r5), r: r5(e.r + (X[1].eyes[i].r - e.r) * t) })), middle = blend(X[0].head, X[1].head).map(r5), height = Math.round((X[0].height + (X[1].height - X[0].height) * t) * 1000) / 1000;
  /** The warp; lids and lashes keep their distance from the ball of the eye, else it shows through shut lids. */
  const W = (p, more = 0) => { const q = free(p), i = p[0] < 0 ? 1 : 0, e = X[2].eyes[i], c = eyes[i], d = Math.hypot(...sub(p, e.at)) - e.r, k = smooth(0.009, 0.004, Math.abs(d)); if (!k) return q; const o = sub(q, c.at), l = Math.hypot(...o), n = l + (c.r + d + more - l) * k; return c.at.map((x, j) => x + o[j] / l * n); };
  for (const level of ['', '-1']) {
    const parts = read(wear + level); let low = 9;
    for (const g of Object.values(parts)) {
      const P = g.attributes.position, N = g.attributes.normal, R = g.attributes.rest, M = g.morphAttributes, e = 0.0005;
      // `rest` is the place itself or the place seen from the head; anything else is no place and stays
      const [plain, hangs] = [[0, 0, 0], X[2].head].map((c) => !!R && P.array.every((x, i) => Math.abs(x - R.array[i] - c[i % 3]) < 0.0003));
      for (let i = 0; i < P.count; i++) {
        const p = [P.getX(i), P.getY(i), P.getZ(i)], q = W(p), J = [0, 1, 2].map((k) => sub(W(p.map((x, j) => x + (j === k ? e : 0))), q).map((x) => x / e)); // columns
        /** Turns a direction of the surface along: cofactors of J, right for every stretch. */
        const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], C = [cross(J[1], J[2]), cross(J[2], J[0]), cross(J[0], J[1])], turn = (v) => unit([0, 1, 2].map((k) => C[0][k] * v[0] + C[1][k] * v[1] + C[2][k] * v[2]));
        const n0 = [N.getX(i), N.getY(i), N.getZ(i)], n1 = turn(n0);
        (M.position ?? []).forEach((m, j) => { const d = [m.getX(i), m.getY(i), m.getZ(i)]; if (d.some((x) => x)) m.setXYZ(i, ...sub(W([0, 1, 2].map((k) => p[k] + d[k]), X[2].moves[j] === 'blink' ? 0.0008 : 0), q)); }); // shut lids lie a little further out: nearly shut ones let the iris through
        for (const m of M.normal ?? []) { const d = [m.getX(i), m.getY(i), m.getZ(i)]; if (d.some((x) => x)) m.setXYZ(i, ...sub(turn(unit([0, 1, 2].map((k) => n0[k] + d[k]))), n1)); }
        q[1] = Math.max(0, q[1]); P.setXYZ(i, ...q); N.setXYZ(i, ...n1); if (hangs) R.setXYZ(i, ...sub(q, middle)); else if (plain) R.setXYZ(i, ...q); low = Math.min(low, q[1]);
      }
    }
    const extra = { ...X[2], height, joints, eyes, head: middle, waist: r5(W([0, X[2].waist, 0])[1]) }, { data } = tighten(/** @type {ArrayBuffer} */ (process.env.HANDS ? handsOnly(name + level, parts.hands) : pack(parts, extra)).buffer); writeFileSync(new URL(`human-${name}${level}.bin`, folder), data);
    console.log(name + level, height, 'm,', H.length, 'handles, face off by', (sum / n * 1000).toFixed(3), 'at most', (far * 1000).toFixed(2), 'mm, lowest point', (low * 1000).toFixed(1), 'mm,', Math.round(data.length / 1024), 'KB', Math.round(performance.now() - start), 'ms');
  }
}
