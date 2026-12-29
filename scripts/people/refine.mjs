// Finer faces where people look: splits quads of the base mesh again and again, new points lie on smooth curves through the old rows of points, so lids and lips stay exactly as measured but turn round.

/**
 * @param {{ v: number[], t: number[], g: string }[]} faces @param {(ArrayLike<number>)[]} sets positions (x y z ...) that get the new points too: rest shape first, then the movements
 * @param {object[]} W weights per point @param {(c: number[]) => number} level how often to split at a place
 * @returns {{ faces: object[], sets: number[][], W: object[] }} the old points keep their numbers
 */
export function refine(faces, sets, W, level) {
  sets = sets.map((A) => Array.from(A)); W = W.slice(); let list = faces.map((f) => ({ ...f, depth: 0 }));
  for (let round = 1; round <= 3; round++) {
    const A = sets[0], key = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a), edges = new Map(), at = new Map(), split = new Map(); let any = false;
    const middle = (f) => [0, 1, 2].map((k) => f.v.reduce((s, v) => s + A[v * 3 + k], 0) / f.v.length);
    list.forEach((f, i) => f.v.forEach((a, k) => { const b = f.v[(k + 1) % f.v.length], e = key(a, b); if (!edges.has(e)) { edges.set(e, [a, b, []]); for (const x of [a, b]) { if (!at.has(x)) at.set(x, []); at.get(x).push(e); } } edges.get(e)[2].push(i); }));
    const wanted = list.map((f) => f.depth === round - 1 && level(middle(f)) >= round); if (!wanted.includes(true)) break;
    /** The point beyond `a` on the row b - a, if four edges meet there. */
    const beyond = (e, a) => { const l = at.get(a); if (l.length !== 4) return -1; const own = edges.get(e)[2]; for (const o of l) if (o !== e) { const q = edges.get(o); if (!q[2].some((i) => own.includes(i))) return q[0] === a ? q[1] : q[0]; } return -1; };
    const add = (value, w) => { for (const M of sets) M.push(...[0, 1, 2].map((k) => value(M, k))); W.push(w); any = true; return W.length - 1; };
    const blend = (l) => { const w = {}; for (const v of l) for (const b in W[v]) w[b] = (w[b] ?? 0) + W[v][b] / l.length; return w; };
    const half = (a, b) => { const e = key(a, b); if (!split.has(e)) { const p = beyond(e, a), q = beyond(e, b); split.set(e, add((M, k) => { const x = M[a * 3 + k], y = M[b * 3 + k]; return (x + y) / 2 + ((p < 0 ? x - y : x - M[p * 3 + k]) + (q < 0 ? y - x : y - M[q * 3 + k])) / 16; }, blend([a, b]))); } return split.get(e); };
    list.forEach((f, i) => { if (wanted[i]) f.v.forEach((a, k) => half(a, f.v[(k + 1) % f.v.length])); });
    list = list.flatMap((f, i) => {
      const n = f.v.length, mid = f.v.map((a, k) => split.get(key(a, f.v[(k + 1) % n]))), face = (v, depth) => ({ g: f.g, v, t: v, depth }); if (mid.every((m) => m === undefined)) return [f];
      if (wanted[i] && n === 4) { const c = add((M, k) => mid.reduce((s, m) => s + M[m * 3 + k], 0) / 2 - f.v.reduce((s, v) => s + M[v * 3 + k], 0) / 4, blend(f.v)); return f.v.map((v, k) => face([v, mid[k], c, mid[(k + 3) % 4]], round)); }
      if (wanted[i]) return [...f.v.map((v, k) => face([v, mid[k], mid[(k + 2) % 3]], round)), face(mid, round)];
      // neighbours of split faces: a fan from one of the new points closes the edge without cracks
      const rim = f.v.flatMap((v, k) => (mid[k] === undefined ? [v] : [v, mid[k]])), s = rim.findIndex((v) => mid.includes(v)), r = [...rim.slice(s), ...rim.slice(0, s)]; return r.slice(1, -1).map((v, k) => face([r[0], v, r[k + 2]], 9));
    });
    if (!any) break;
  }
  return { faces: list, sets, W };
}
