// Shape of a finished person for the distance (far.mjs): arms and legs straight down as in the crowd, nothing that nobody sees, few triangles, and for every
// point how far it goes along with elbow, shoulder, trunk … instead of 49 bones.
import * as T from 'three';
import { doing } from '../../src/render/models/folk/scene/doing.js';
import { V } from '../../src/render/models/folk/scene/clay.js';
import { DRAWN, SHEATHED as AWAY_WHEN_DRAWN, LIMB } from '../../src/render/near/farFile.js';
import { hull } from './far-hull.mjs';
import { cross, dot, hypot3, lessen, sub, unit } from './far-mesh.mjs';

const { abs, cos, max, min, PI, round, sin } = Math;
/** Never seen from afar, or too small to matter */
const AWAY = new Set(['lashes', 'teeth', 'maw', 'stray', 'ear', 'pin', 'drops', 'earrings', 'bell', 'badge', 'studs', 'studsUp', 'tattoo', 'string', 'string2']);
/** Weapons (scene/arms.js): the sword is in the fist only when it is needed, else its hilt looks out of the sheath */
export const ARMS = { sword: DRAWN, hilt: AWAY_WHEN_DRAWN, sheath: 0, shield: 0, bow: 0, quiver: 0 };
/** Only the evil side wears them */
export const COLD = new Set(['collar', 'cold', 'coldTress']);
/** Cloth that hangs over the legs without being trousers */
/** Cloth that hangs over the legs, whatever bones it knows */
const HANGS = /^(skirt|apron|lap|kilt|coat|tail|tails|stole|fringe|bib|ends|sash|cloths|tassets|over|tab|pteruges|border|hemline|trims|cold|fall|cloak|cape|mantle|poncho|shawl|vest)$/;
const LEGWEAR = /^(trousers|stockings|boots|legs|greaves|face|hands|sleeves|mane|tress|strands|braid)$/;

/** The pose of rest of the crowd (folk/poses.js: all angles nothing). */
const straight = (p) => ({ look: V(0, p.height * 0.93, 5), face: {}, plain: true, knees: 0, hands: Object.fromEntries([['L', 1], ['R', -1]].map(([s, q]) => { const [x, , z] = p.joints[`arm${s}`].at; return [s, { p: V(x, -9, z), f: V(0, -1, 0.06), n: V(-q, 0, 0.1), curl: 0.42, pole: V(0, 0, -1) }]; })) });

/** All triangles of a posed person as they stand in the world. @returns {{ part: string, p: Float64Array, n: Float64Array, tri: ArrayLike<number>, mesh: T.Mesh }[]} */
function posed(human, parts, o) {
  human.pose(o.time ?? 2.5, o); human.object.updateMatrixWorld(true); const v = new T.Vector3(), m4 = new T.Matrix4(), out = [], names = new Map(Object.entries(parts).map(([k, g]) => [g, k]));
  const all = human.arms ? [...human.meshes] : human.meshes;
  for (const mesh of all) {
    const own = names.get(mesh.geometry), part = own ?? (human.arms?.meshes.includes(mesh) ? mesh.name : 'eye'), rank = human.parts && mesh.userData.off; if (AWAY.has(part) || rank) continue;
    const g = mesh.geometry, N = g.attributes.position.count, p = new Float64Array(N * 3), n = new Float64Array(N * 3), at = g.attributes.skinIndex, w = g.attributes.skinWeight, bones = mesh.isSkinnedMesh ? mesh.skeleton.bones.map((b, i) => new T.Matrix4().multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i])) : null;
    for (let i = 0; i < N; i++) {
      if (bones) { mesh.getVertexPosition(i, v); const e = m4.elements.fill(0); for (let k = 0; k < 4; k++) { const b = bones[at.getComponent(i, k)].elements, q = w.getComponent(i, k); for (let j = 0; j < 16; j++) e[j] += b[j] * q; } } else { v.fromBufferAttribute(g.attributes.position, i); m4.copy(mesh.matrixWorld); }
      v.applyMatrix4(mesh.matrixWorld); v.toArray(p, i * 3); v.fromBufferAttribute(g.attributes.normal, i).transformDirection(m4).toArray(n, i * 3);
    }
    out.push({ part, p, n, tri: g.index?.array ?? Uint32Array.from({ length: N }, (_, i) => i), mesh });
  }
  return out;
}

const SIDE = 640, DOT = 2.1 / SIDE, VIEWS = []; for (const [n, up] of [[14, 0.12], [12, 0.6], [6, 1.15]]) for (let i = 0; i < n; i++) VIEWS.push([(i / n) * 2 * PI + up, up]);
/** How much is seen of every triangle, in points of a picture of 3.3 mm. @param {(m: any) => boolean} shown */
function look(list, shown, seen, solid) {
  const S = SIDE, depth = new Float32Array(S * S), id = new Int32Array(S * S), k = 1 / DOT;
  for (const [turn, up] of VIEWS) {
    const c = cos(turn), s = sin(turn), cu = cos(up), su = sin(up); depth.fill(-9); id.fill(-1); let base = 0;
    for (const m of list) {
      const { p, tri } = m, N = p.length / 3, X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N);
      if (shown(m)) {
        for (let i = 0; i < N; i++) { const x = p[i * 3], y = p[i * 3 + 1] - 0.95, z = p[i * 3 + 2], f = x * s + z * c; X[i] = (x * c - z * s) * k + S / 2; Y[i] = (y * cu - f * su) * k + S / 2; Z[i] = f * cu + y * su; }
        for (let t = 0; t < tri.length; t += 3) {
          if (!solid[base + t / 3]) continue; const a = tri[t], b = tri[t + 1], d = tri[t + 2], x0 = X[a], y0 = Y[a], ux = X[b] - x0, uy = Y[b] - y0, vx = X[d] - x0, vy = Y[d] - y0, q = ux * vy - uy * vx; if (abs(q) < 1e-9) continue;
          const lx = max(0, Math.ceil(min(x0, X[b], X[d]))), hx = min(S - 1, Math.floor(max(x0, X[b], X[d]))), ly = max(0, Math.ceil(min(y0, Y[b], Y[d]))), hy = min(S - 1, Math.floor(max(y0, Y[b], Y[d])));
          for (let y = ly; y <= hy; y++) for (let x = lx; x <= hx; x++) { const e = ((x - x0) * vy - (y - y0) * vx) / q, f = (ux * (y - y0) - uy * (x - x0)) / q; if (e < 0 || f < 0 || e + f > 1) continue; const z = Z[a] + e * (Z[b] - Z[a]) + f * (Z[d] - Z[a]), i = y * S + x; if (z > depth[i]) { depth[i] = z; id[i] = base + t / 3; } }
        }
      }
      base += tri.length / 3;
    }
    for (let i = 0; i < id.length; i++) if (id[i] >= 0) seen[id[i]]++;
  }
}

/** Shares of the crowd's joints out of the bones of a point. */
function limbOf(w, part) {
  const sum = (r) => Object.entries(w).reduce((n, [k, v]) => n + (r.test(k) ? v : 0), 0), armL = sum(/^(arm|fore|hand|f\d.|th.)L$/), armR = sum(/^(arm|fore|hand|f\d.|th.)R$/), legL = sum(/^(leg|shin|foot)L$/), legR = sum(/^(leg|shin|foot)R$/), arm = max(armL, armR), leg = legL + legR, head = sum(/^head$/) + 0.4 * sum(/^neck$/), trunk = min(1, sum(/^(chest|neck|head|clav.)$/) + armL + armR + 0.5 * sum(/^spine$/));
  if (part === 'mane' || part === 'face' || part === 'eye') return [LIMB.trunk, head, 0, 1];
  if (part === 'braid' || part === 'tress' || part === 'strands') return [LIMB.trunk, head, 0, trunk];
  if (arm > 0.02 && arm >= leg) { const s = armL > armR ? 'L' : 'R', fore = sum(new RegExp(`^(fore|hand|f\\d.|th.)${s}$`)); return [s === 'L' ? LIMB.armL : LIMB.armR, min(1, fore), arm, 1]; }
  if ((LEGWEAR.test(part) || (!HANGS.test(part) && max(legL, legR) > 0.5)) && leg > 0.02) { const s = legL > legR ? 'L' : 'R', own = max(legL, legR); return [s === 'L' ? LIMB.legL : LIMB.legR, min(1, sum(new RegExp(`^(shin|foot)${s}$`)) / own), own, min(1, sum(new RegExp(`^foot${s}$`)))]; }
  return null; // trunk or hanging cloth: decided by the height
}

/**
 * The person as a cloud of finished surface: posed, without what is never seen. Every part keeps its own points.
 * @param {any} human from createHuman @param {any} parts
 */
export function surface(human, parts) {
  // As with experience 4: what belongs to other ranks is left out
  human.setRank?.(4); const ranks = parts.extra.look.ranks ?? {}; for (const m of human.meshes) { const n = Object.keys(parts).find((k) => parts[k] === m.geometry), r = n && ranks[n]; m.userData.off = !!r && (r[0] > 4 || r[1] < 4); }
  human.setAlignment(1);
  const rest = posed(human, parts, straight(human)), J = {}, at = (n) => human.bones[n].getWorldPosition(new T.Vector3()).toArray();
  for (const n of ['hips', 'spine', 'neck', 'head', 'armL', 'foreL', 'handL', 'legL', 'shinL', 'footL']) J[n] = at(n);
  const total = rest.reduce((n, m) => n + m.tri.length / 3, 0), seen = new Float64Array(total), solid = new Uint8Array(total).fill(1);
  return { rest, joints: J, seen, solid,
    /** solid[] is known: look from all sides, in some poses, good and evil */
    watch() {
      const turns = [null, ['walk', 0.25], ['walk', 0.75], ['sit', 1], ['cheer', 0.4]];
      for (const good of [1, 0]) for (const t of turns) { if (!good && t && t[0] !== 'walk') continue; human.setAlignment(good); const list = t ? posed(human, parts, { ...doing(t[0], human, t[1], !!good), pos: [0, 0], time: t[1] }) : rest; if (t) for (const m of list) { const [x, z] = [human.object.position.x, human.object.position.z]; for (let i = 0; i < m.p.length; i += 3) { m.p[i] -= x; m.p[i + 2] -= z; } } look(list, (m) => !!good !== COLD.has(m.part) || !good, seen, solid); }
      human.setAlignment(1);
    } };
}

/** Bone names and shares of a point. */
export function sharesOf(mesh, i) { const g = mesh.geometry, w = {}; if (!mesh.isSkinnedMesh) { let b = mesh.parent; while (b && !b.isBone) b = b.parent; return { [b?.name ?? 'head']: 1 }; } for (let k = 0; k < 4; k++) { const v = g.attributes.skinWeight.getComponent(i, k), b = mesh.skeleton.bones[g.attributes.skinIndex.getComponent(i, k)].name; if (v > 0) w[b] = (w[b] ?? 0) + v; } return w; }

/** What a point hangs on: [limb, a, b, c] as in LIMB. y: its height, hem: the hips */
function tieOf(mesh, part, i, y, hem) {
  const w = sharesOf(mesh, i), own = limbOf(w, part); if (own) return own;
  const sum = (r) => Object.entries(w).reduce((n, [b, x]) => n + (r.test(b) ? x : 0), 0), trunk = min(1, sum(/^(chest|neck|head|clav.)$/) + 0.5 * sum(/^spine$/)), legs = sum(/^(leg|shin|foot)/);
  if (/^(cloak|cape|shawl|poncho|mantle)$/.test(part)) return [LIMB.cloak, 0, 0, 1];
  if (legs > 0.01 || y < hem - 0.02) return [LIMB.skirt, 0, 0, trunk];
  return [LIMB.trunk, min(1, sum(/^head$/) + 0.4 * sum(/^neck$/)), 0, trunk];
}

const OVER = /^(apron|lap|cloths|bib|over|tassets|peplum|strip|coat|tail|band)$/, LOCKS = new Set(['mane', 'braid', 'tress', 'strands', 'coldTress']);
/** The point of a cloud next to a place. @param {{ p: number[] }[]} list */
function finder(list, cell = 0.03) {
  const m = new Map(), key = (p) => p.map((v) => Math.floor(v / cell)).join(); for (const e of list) { const k = key(e.p); if (m.has(k)) m.get(k).push(e); else m.set(k, [e]); }
  return (p) => { const c = p.map((v) => Math.floor(v / cell)); for (let r = 1; r < 9; r++) { let best = null, far = (r * cell) ** 2; for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) for (const e of m.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) ?? []) { const d = (e.p[0] - p[0]) ** 2 + (e.p[1] - p[1]) ** 2 + (e.p[2] - p[2]) ** 2; if (d < far) { far = d; best = e; } } if (best) return best; } return null; };
}

/** A plain trunk below the clothes: through a gap at the neck or between two garments one sees this and not the back of the dress. */
function inside(s, dots) {
  const J = s.joints, neck = J.neck[1], shoulder = J.armL[1], g = J.armL[0] / 0.17, p = [], tri = [], trunk = dots.filter((d) => !/^(hands|sleeves|mane|braid|tress|strands|eye|boots|shield|sword|hilt|sheath|bow|quiver)$/.test(s.rest[d.k].part)), z0 = J.neck[2];
  /** Half as wide as the clothes leave room at a height, along x (0) or z (2) */
  const room = (y, j, most) => { const l = trunk.filter((d) => abs(d.p[1] - y) < 0.05 && abs(j ? d.p[0] : d.p[2] - z0) < 0.04).map((d) => abs(j ? d.p[2] - z0 : d.p[0])).filter((r) => r > 0.02); return min(most, l.length ? min(...l) * (j ? 0.42 : 0.62) : most * 0.5); };
  for (const [y, w, d] of [[J.hips[1] + 0.04, room(J.hips[1] + 0.04, 0, 0.12 * g), room(J.hips[1] + 0.04, 2, 0.05 * g)], [shoulder - 0.05 * g, room(shoulder - 0.05 * g, 0, 0.13 * g), room(shoulder - 0.05 * g, 2, 0.08 * g)], [shoulder + 0.025 * g, 0.105 * g, 0.035 * g], [neck + 0.05 * g, 0.036 * g, 0.036 * g]]) for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) p.push([a * w, y, z0 + b * d]);
  for (let r = 0; r < 12; r += 4) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri.push([r + i, r + j, r + j + 4], [r + i, r + j + 4, r + i + 4]); } return { p, tri };
}

/** The seen surface with few triangles. @param {ReturnType<typeof surface>} s @param {{ k: number, t: number, p: number[] }[]} dots places on it @param {Float64Array[]} paint colour of the points of every part (further values that count, in metres)
 *  @param {number} goal triangles @param {{ fewest?: number, weigh?: (part: string, p: number[]) => number, drop?: (part: string) => boolean, crumb?: number, edge?: number, skin?: Set<string>, gap?: number, eyes?: { at: number[], w: number, h: number }[], lift?: number, stiff?: number }} o fewest: how often a place must be seen, 1: from one side in full,
 *    crumb: square metres of a piece that is left out, skin: parts that get a closed skin in any case, gap: metres it closes, stiff: a part that cannot be brought below about twice so many triangles gets a skin, lift: metres by which aprons and the like stand off, eyes: two dark lozenges lie before the face
 *  @returns {{ p: number[][], tri: number[][], tie: number[][], part: number[], home: number[] }} part of every point; home: with which part a part has become one, −1 none */
export function lighten(s, dots, paint, goal, { fewest = 0.3, weigh = () => 1, drop = () => false, crumb = 0.0012, edge, skin = new Set(), gap = 0.011, eyes = [], lift = 0.006, stiff = 90 } = {}) {
  const x = [], tie = [], from = [], tri = [], home = s.rest.map(() => -1), pieces = []; let base = 0;
  for (const [k, m] of s.rest.entries()) {
    const id = new Map(), n = m.tri.length / 3, own = [], o = { k, part: m.part, x: [], tie: [], tri: [] }; if (m.part === 'eye' || drop(m.part)) { base += n; continue; }
    const ids = Int32Array.from({ length: m.p.length / 3 }, (_, i) => { const p = [m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2]], q = p.map((v) => round(v * 5e3)).join(); if (!id.has(q)) { id.set(q, o.x.length); o.x.push([...p, ...paint[k].subarray(i * 4, i * 4 + 4)]); o.tie.push(tieOf(m.mesh, m.part, i, p[1], s.joints.hips[1])); } return id.get(q); });
    // Seen itself or two neighbours well seen: no holes from bad luck
    const size = (t) => { const [a, b, c] = [0, 1, 2].map((q) => o.x[ids[m.tri[t * 3 + q]]]); return hypot3(cross(sub(b, a), sub(c, a))) / 2 / DOT ** 2; }, there = Uint8Array.from({ length: n }, (_, t) => (s.seen[base + t] > max(2, fewest * (/^(hands|sleeves)$/.test(m.part) ? 0.25 : 1) * size(t)) ? 1 : 0)), near = new Set(); for (let t = 0; t < n; t++) if (there[t]) for (let q = 0; q < 3; q++) near.add(ids[m.tri[t * 3 + q]]);
    for (let t = 0; t < n; t++) { const v = [0, 1, 2].map((q) => ids[m.tri[t * 3 + q]]); if (s.solid[base + t] && v[0] !== v[1] && v[1] !== v[2] && v[0] !== v[2] && (m.part === 'face' || there[t] || v.filter((q) => near.has(q)).length > 1)) own.push(v); }
    const root = new Map(), find = (a) => { while (root.get(a) !== a) { root.set(a, root.get(root.get(a))); a = root.get(a); } return a; }; for (const t of own) { for (const v of t) if (!root.has(v)) root.set(v, v); root.set(find(t[0]), find(t[1])); root.set(find(t[1]), find(t[2])); }
    const area = new Map(); for (const t of own) { const f = cross(sub(o.x[t[1]], o.x[t[0]]), sub(o.x[t[2]], o.x[t[0]])), r = find(t[0]); area.set(r, (area.get(r) ?? 0) + hypot3(f) / 2); }
    for (const t of own) if (area.get(find(t[0])) > (m.part === 'stockings' ? 0.0008 : crumb)) o.tri.push(t); base += n; if (!o.tri.length) continue; home[k] = k;
    pieces.push(o);
  }
  // Loose hair becomes one with the hair on the head; ropes and other thin things that cannot be thinned get a skin as well
  const locks = pieces.filter((o) => LOCKS.has(o.part) && !COLD.has(o.part)), rough = stiff < 50, cover = (list, wall, cell = rough ? 0.01 : 0.0065, wide = gap) => {
    const mine = new Set(list.map((o) => o.k)), all = dots.filter((d) => mine.has(d.k)), P = hull([...all, ...wall].map((d) => d.p), cell, wide), at = finder(list.flatMap((o) => { const used = new Set(o.tri.flat()); return o.x.flatMap((q, i) => (used.has(i) ? [{ p: q.slice(0, 3), o, i }] : [])); })), next = finder([...all.map((d) => ({ p: d.p, n: d.n, mine: 1 })), ...wall.map((d) => ({ p: d.p }))]);
    const o = { k: list[0].k, part: list[0].part, x: [], tie: [], tri: [] }, good = P.p.map((p) => { const e = at(p); o.x.push([...p, ...(e ? e.o.x[e.i].slice(3) : [0, 0, 0, 0])]); o.tie.push(e ? e.o.tie[e.i] : [0, 1, 0, 1]); return next(p); });
    // Nothing of the wall, and no lining
    o.tri = P.tri.filter((t) => t.filter((v) => good[v]?.mine).length > 1 && (list[0].part !== 'face' || t.some((v) => good[v]?.n && dot(good[v].n, cross(sub(P.p[t[1]], P.p[t[0]]), sub(P.p[t[2]], P.p[t[0]]))) > 0))); 
    // Holes like those of a chain cannot be thinned away: close wider ones
    if (wide < 0.06 && lessen(o, 30).tri.length > (rough ? 60 : 100)) { cover(list, wall, cell, wide * 1.6); return; }
    for (const q of list) { home[q.k] = o.k; pieces.splice(pieces.indexOf(q), 1); } pieces.push(o); };
  if (locks.length > 1) cover(locks, dots.filter((d) => s.rest[d.k].part === 'face'));
  for (const o of [...pieces]) if (o.part === 'face') cover([o], [], rough ? 0.008 : 0.006); else if (skin.has(o.part) || (!LOCKS.has(o.part) && o.tri.length > stiff * 2 && lessen(o, stiff).tri.length > stiff * 1.9)) cover([o], []);
  // Parts of many small things take the triangles away from the body: when all of them together need more than half, the most wasteful one gets a skin, then it is left out
  const least = (o) => { const area = o.tri.reduce((n, t) => n + hypot3(cross(sub(o.x[t[1]], o.x[t[0]]), sub(o.x[t[2]], o.x[t[0]]))), 0); return { o, n: o.tri.length < 9 ? o.tri.length : lessen(o, 8).tri.length, area }; }, body = /^(face|hands|sleeves|skirt|bodice|blouse|trousers|boots|legs|stockings|mane|cape|cloak|coat|plate|kilt|shield|crest|crestFar)$/; let need = pieces.map(least); const done = new Set();
  while (need.reduce((n, q) => n + q.n, 0) > goal * 0.5) {
    const worst = need.filter((q) => q.n > 8 && !(done.has(q.o.part) && body.test(q.o.part))).sort((a, b) => b.n / b.area - a.n / a.area)[0]; if (!worst) break; const { o } = worst; need = need.filter((q) => q !== worst);
    if (done.has(o.part) || LOCKS.has(o.part) || o.part === 'face') { if (body.test(o.part)) { done.add(o.part); need.push({ ...worst, n: 8 }); continue; } pieces.splice(pieces.indexOf(o), 1); home[o.k] = -1; continue; }
    done.add(o.part); cover([o], []); need.push(least(pieces.at(-1)));
  }
  for (const o of pieces) { const b = x.length; for (let i = 0; i < o.x.length; i++) { x.push(o.x[i]); tie.push(o.tie[i]); from.push(o.k); } for (const t of o.tri) tri.push(t.map((v) => v + b)); }
  // What is worn on top keeps away from what lies below: with few triangles both bend differently
  const out = tri.reduce((n, t) => { const f = cross(sub(x[t[1]], x[t[0]]), sub(x[t[2]], x[t[0]])); for (const v of t) for (let j = 0; j < 3; j++) n[v][j] += f[j]; return n; }, x.map(() => [0, 0, 0])); x.forEach((p, i) => { if (!OVER.test(s.rest[from[i]].part)) return; let n = unit(out[i]); if (n[0] * p[0] + n[2] * p[2] < 0) n = n.map((v) => -v); for (let j = 0; j < 3; j += 2) p[j] += n[j] * lift; });
  let core = rough ? inside(s, dots) : null; const few = () => lessen({ x, tri, tie }, goal - eyes.length * 2 - (core?.tri.length ?? 0), { weigh: (v) => weigh(s.rest[from[v]].part, x[v]), edge }), ends = (x, tie) => tie.reduce((o, t, i) => { if (t[0] >= LIMB.armL && t[0] <= LIMB.legR) o[t[0]] = min(o[t[0]] ?? 9, x[i][1]); return o; }, {});
  let m = few(); const used = new Set(tri.flat()), wanted = ends(x, tie.map((t, i) => (used.has(i) ? t : [0]))), got = ends(m.x, m.tie);
  // Hands and feet are worth more than the trunk below
  if (core && (m.tri.length > goal - core.tri.length || Object.keys(wanted).some((l) => (got[l] ?? 9) > wanted[l] + (+l < LIMB.legL ? 0.12 : 0.04)))) { core = null; m = few(); }
  // Small pieces that cannot be thinned any more: those with the smallest triangles go first
  if (m.tri.length > goal - (core?.tri.length ?? 0)) {
    const root = m.x.map((_, i) => i), find = (a) => { while (root[a] !== a) a = root[a] = root[root[a]]; return a; }; for (const [a, b, c] of m.tri) { root[find(a)] = find(b); root[find(b)] = find(c); }
    const size = new Map(); for (const t of m.tri) { const r = find(t[0]), q = size.get(r) ?? { r, n: 0, a: 0, body: body.test(s.rest[from[m.old[r]]].part) ? 1 : 0 }; q.n++; q.a += hypot3(cross(sub(m.x[t[1]], m.x[t[0]]), sub(m.x[t[2]], m.x[t[0]]))); size.set(r, q); }
    const gone = new Set(); let n = m.tri.length; for (const q of [...size.values()].sort((a, b) => a.body - b.body || a.a / a.n - b.a / b.n)) { if (n <= goal - eyes.length * 2 - (core?.tri.length ?? 0)) break; gone.add(q.r); n -= q.n; }
    m.tri = m.tri.filter((t) => !gone.has(find(t[0]))); const id = new Map(), keep = []; m.tri = m.tri.map((t) => t.map((v) => { if (!id.has(v)) { id.set(v, keep.length); keep.push(v); } return id.get(v); })); for (const k of ['x', 'tie', 'old']) m[k] = keep.map((v) => m[k][v]);
  }
  // Cloth across the chest: what has got over the middle belongs to the trunk and not to the other arm
  m.tie.forEach((t, i) => { if ((t[0] === LIMB.armL && m.x[i][0] < 0.02) || (t[0] === LIMB.armR && m.x[i][0] > -0.02)) m.tie[i] = [LIMB.trunk, 0, 0, 1]; });
  const p = m.x.map((v) => v.slice(0, 3)), part = m.old.map((v) => from[v]), k = s.rest.findIndex((r) => r.part === 'eye');
  for (const { at, w, h } of eyes) { const b = p.length, d = at[2]; p.push([at[0] - w, at[1], d - 0.004], [at[0], at[1] - h, d], [at[0] + w, at[1], d - 0.004], [at[0], at[1] + h, d]); for (let i = 0; i < 4; i++) { m.tie.push([LIMB.trunk, 1, 0, 1]); part.push(k); } m.tri.push([b, b + 1, b + 2], [b, b + 2, b + 3]); }
  if (core) { const b = p.length; for (const q of core.p) { p.push(q); m.tie.push(q[1] < s.joints.spine[1] ? [LIMB.trunk, 0, 0, 0.5] : [LIMB.trunk, 0, 0, 1]); part.push(-1); } for (const t of core.tri) m.tri.push(t.map((v) => v + b)); }
  return { p, tri: m.tri, tie: m.tie, part, home };
}
export { cross, dot, sub, unit };
