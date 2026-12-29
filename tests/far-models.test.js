// Far versions of the buildings: few triangles, one part, everything else as on the near model.

import { describe, expect, it } from 'vitest';
import { BufferAttribute, BufferGeometry } from 'three';
import { contacts, farLimit, freePanes } from '../src/render/models/buildings/far.js';
import { building, plain, PEOPLES, TYPES } from '../src/render/models/buildings/index.js';

const triangles = (m) => m.parts.reduce((s, { geometry: g }) => s + (g.index?.count ?? g.attributes.position.count) / 3, 0);
const levels = (t) => (t.startsWith('field') ? [0, 1, 2, 3] : t === 'tower' ? [1, 4, 8, 9, 10, 11, 12] : [0]);
/** Triangles of the near models, the four original peoples together, then Kambara (all levels together). Far versions must never change them; adjust when a near model is changed on purpose. */
const NEAR = {
  house: 28726, hut: 19104, cottage: 38355, manor: 47593, centre: 35926, tavern: 50392, graveyard: 48198, prison: 32178, nursery: 24688, retirement:
  47086, university: 44266, baths: 41668, amphitheatre: 61296, pen: 48116, field_tile: 3040,
  field_scarecrow: 11040, storehouse: 42774, market_pottery: 40980, market_plants: 53252, market_statues: 30152,
  granary: 41301, sawmill: 34283, smelter: 36843, mine: 29407, altar: 81520, temple: 157428, wonder_siren: 139880, wonder_quake: 150198, wonder_storm:
  153628, wonder_volcano: 166768, lamp: 3402, spike: 18184, meadow: 40308, well: 23030, fountain: 28385, fertility: 49339, column: 16516, name_fountain:
  25031, torture: 22712, statue_creature: 31331, bench: 4240, planter: 6718, arch: 17383, grave: 3144, armoury: 43529, archery: 36526, siegeworks:
  45533, wall: 10353, wall_strong: 10909, wall_corner: 14602, gate: 23915, gatehouse: 37947, tent: 11386, catapult: 12034, banner: 8320, captured_flag: 10048,
};

const KAMBARA = {
  villa: 8613, house: 6811, hut: 4416, cottage: 8760, manor: 12377, tower: 61375, centre: 11103, tavern: 12050, graveyard: 11542,
  prison: 8029, nursery: 6589, retirement: 11529, university: 13100, baths: 11019, amphitheatre: 15149, pen: 11585, field_tile: 760,
  field_scarecrow: 2176, storehouse: 9663, market_pottery: 10463, market_plants: 13317, market_statues: 8091, granary: 10695,
  sawmill: 9083, smelter: 8950, mine: 7215, altar: 20207, temple: 34201, wonder_siren: 36514, wonder_quake: 39081, wonder_storm: 39951,
  wonder_volcano: 41199, lamp: 1118, spike: 4991, meadow: 10574, well: 5150, fountain: 8256, fertility: 12960, column: 4256,
  name_fountain: 6647, torture: 5802, statue_creature: 8380, bench: 1124, planter: 1611, arch: 4157, grave: 762, armoury: 10931,
  archery: 8627, siegeworks: 11059, wall: 3051, wall_strong: 3115, wall_corner: 4636, gate: 6707, gatehouse: 10722, tent: 3140,
  catapult: 3401, banner: 2536, captured_flag: 3012,
};

/** Boxes of all groups of pieces of the standing part that cannot be reached from the ground, good or evil */
function hanging(m, evil) {
  const still = m.far ? m.parts.slice(0, 1) : m.parts.filter((_, i) => !(m.spin ?? []).some((s) => s.part === i)), P = [], tri = [], ids = new Map(), root = [];
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (const { geometry: g } of still) { const a = g.attributes, n = g.index?.count ?? a.position.count; for (let k = 0; k < n; k++) { const i = g.index ? g.index.getX(k) : k, v = [0, 1, 2].map((j) => a.position.array[i * 3 + j] + (evil ? a.aEvil?.array[i * 3 + j] ?? 0 : 0)), key = v.map((x) => Math.round(x * 1000)).join(); if (!ids.has(key)) { ids.set(key, root.length); root.push(root.length); P.push(...v); } tri.push(ids.get(key)); } }
  for (let t = 0; t < tri.length; t += 3) { root[find(tri[t + 1])] = find(tri[t]); root[find(tri[t + 2])] = find(tri[t]); }
  const { held } = contacts(P, tri, tri.length / 3, (t) => find(tri[t * 3]), m.far ? 0.8 : 0.4), boxes = new Map();
  tri.forEach((v) => { const c = find(v); if (held.has(c)) return; const b = boxes.get(c) ?? boxes.set(c, [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]).get(c); for (let j = 0; j < 3; j++) { b[j] = Math.min(b[j], P[v * 3 + j]); b[j + 3] = Math.max(b[j + 3], P[v * 3 + j]); } });
  return [...boxes.values()].filter((b) => Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > 0.01); // a point cannot be seen
}

/** Share of a model seen from three sides and from above where the far version lies more than 0.5 m deeper over at least 0.9 m: holes and lost pieces */
function holes(near, far, evil) {
  const step = 0.3, R = Math.hypot(...near.size) * 0.75, W = Math.ceil(2 * R / step); let bad = 0, all = 0;
  const depth = (m, turn, tilt) => {
    const Z = new Float32Array(W * W).fill(-1e9), [c, s, C, S] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt)], q = new Float64Array(9);
    for (const { geometry: g } of m.parts) {
      const A = g.attributes.position.array, E = g.attributes.aEvil?.array, n = g.index?.count ?? A.length / 3;
      for (let t = 0; t < n; t += 3) {
        for (let j = 0; j < 3; j++) { const i = (g.index ? g.index.getX(t + j) : t + j) * 3, [x, y, z] = [0, 1, 2].map((k) => A[i + k] + (evil && E ? E[i + k] : 0)), f = x * s + z * c; q[j * 3] = (x * c - z * s + R) / step; q[j * 3 + 1] = (y * C - f * S + R) / step; q[j * 3 + 2] = f * C + y * S; }
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = q, det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(det) < 1e-6) continue;
        for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(W - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(W - 1, Math.max(ax, bx, cx)); x++) {
          const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / det, v = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / det;
          if (u >= 0 && v >= 0 && u + v <= 1) Z[y * W + x] = Math.max(Z[y * W + x], az + u * (bz - az) + v * (cz - az));
        }
      }
    }
    return Z;
  };
  for (const side of [[0.4, 0.8], [2.5, 0.8], [4.6, 0.8], [0, 1.5]]) {
    const a = depth(near, ...side), b = depth(far, ...side), deep = (x, y) => a[y * W + x] > -1e8 && b[y * W + x] < a[y * W + x] - 0.5;
    for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) { if (a[y * W + x] > -1e8) all++; if (deep(x, y) && [-1, 0, 1].every((i) => [-1, 0, 1].every((j) => deep(x + i, y + j)))) bad++; }
  }
  return bad / all;
}
/** Colour of the highest surface over a point on the ground */
function above(m, x, z) {
  let top = -1e9, colour = [0, 0, 0];
  for (const { geometry: g } of m.parts) { const A = g.attributes.position.array, K = g.attributes.color.array, n = g.index?.count ?? A.length / 3; for (let t = 0; t < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => (g.index ? g.index.getX(t + j) : t + j) * 3), det = (A[b] - A[a]) * (A[c + 2] - A[a + 2]) - (A[b + 2] - A[a + 2]) * (A[c] - A[a]); if (Math.abs(det) < 1e-6) continue;
    const u = ((x - A[a]) * (A[c + 2] - A[a + 2]) - (z - A[a + 2]) * (A[c] - A[a])) / det, v = ((A[b] - A[a]) * (z - A[a + 2]) - (A[b + 2] - A[a + 2]) * (x - A[a])) / det, y = A[a + 1] + u * (A[b + 1] - A[a + 1]) + v * (A[c + 1] - A[a + 1]);
    if (u >= 0 && v >= 0 && u + v <= 1 && y > top) { top = y; colour = [...K.slice(a, a + 3)]; }
  } }
  return colour;
}
/** Allowed share of holes in percent where 1 is not enough: greenery on the cornices, chains and rubble that far versions leave out */
const HOLES = { wonder_quake: 2, wonder_storm: 1.5, wonder_volcano: 3.5 };

describe('far versions', () => {
  it.each(Object.keys(TYPES))('%s', (type) => {
    let near = 0, kambara = 0;
    for (const people of PEOPLES) for (const level of levels(type)) {
      const m = building(type, people, level), all = triangles(m), f = building(type, people, level, { far: true }), name = `${type} ${people} ${level}`;
      if (people === 'kambara') kambara += all; else near += all;
      expect(triangles(m), name).toBe(all);
      expect(building(type, people, level), name).toBe(m);
      expect(building(type, people, level, { far: true }), name).toBe(f);
      if (type.startsWith('field')) { expect(f, name).toBe(m); continue; }
      expect(triangles(f), name).toBeLessThanOrEqual(farLimit(Math.max(all, triangles(plain(type, people, level))))); // of small plants the plain form is the larger one
      expect(f.parts.length, name).toBe(1 + (m.spin?.length ?? 0));
      for (const k of ['door', 'fires', 'smoke', 'spots']) expect(f[k], `${name} ${k}`).toEqual(m[k]);
      expect(f.size.slice(0, 2), name).toEqual(m.size.slice(0, 2)); expect(Math.abs(f.size[2] - m.size[2]), name).toBeLessThan(0.1); // finer forms end a few millimetres higher
      for (const { geometry: g } of f.parts) {
        expect(g.index, name).toBeNull();
        expect(triangles(f), name).toBeGreaterThan(8);
        for (const a of ['position', 'normal', 'uv', 'color', 'aEvil', 'aDark']) expect(g.attributes[a].array.every(Number.isFinite), `${name} ${a}`).toBe(true);
      }
    }
    if (NEAR[type]) expect(near).toBe(NEAR[type]);
    expect(kambara).toBe(KAMBARA[type]);
  }, 120000);

  it.each(Object.keys(TYPES).filter((t) => !t.startsWith('field')))('%s: nothing hangs in the air', (type) => {
    for (const people of PEOPLES) for (const level of levels(type)) for (const evil of [false, true]) {
      const far = hanging(building(type, people, level, { far: true }), evil); if (!far.length) continue;
      const near = hanging(plain(type, people, level), evil), alone = far.filter((b) => !near.some((q) => [0, 1, 2].every((j) => b[j] < q[j + 3] + 0.3 && b[j + 3] > q[j] - 0.3)));
      expect(alone.map((b) => b.map((v) => +v.toFixed(1))), `${type} ${people} ${level} ${evil ? 'evil' : 'good'}`).toEqual([]);
    }
  }, 40000);

  it.each(Object.keys(TYPES).filter((t) => !t.startsWith('field')))('%s: no holes', (type) => {
    for (const people of PEOPLES) for (const evil of [false, true]) expect(100 * holes(plain(type, people), building(type, people, 0, { far: true }), evil), `${type} ${people} ${evil ? 'evil' : 'good'}`).toBeLessThan(HOLES[type] ?? 1);
  }, 40000);

  it('a wall that lies before half a window lets it out, good and evil', () => {
    const quad = (z0, z1, x0, x1, light) => [[x0, 0, z0], [x1, 0, z1], [x1, 1, z1], [x0, 0, z0], [x1, 1, z1], [x0, 1, z0]].map((p) => ({ p, light })), all = [...quad(0.05, 0.05, 0, 1, 1), ...quad(0, 0.15, -1, 2, 0)], g = new BufferGeometry(), put = (name, size, f) => g.setAttribute(name, new BufferAttribute(new Float32Array(all.flatMap(f)), size));
    put('position', 3, (c) => c.p); put('aEvil', 3, (c) => [0, 0, c.light ? 0 : 0.1]); put('aDark', 4, (c) => [0, 0, 0, c.light]); put('aFar', 2, () => [0, -1]); freePanes(g);
    const { position: P, aEvil: E } = g.attributes; for (let i = 0; i < 6; i++) { const wall = (P.getX(i) + 1) * 0.05; expect(P.getZ(i)).toBeGreaterThan(wall); expect(P.getZ(i)).toBeLessThan(wall + 0.12); expect(P.getZ(i) + E.getZ(i)).toBeGreaterThan(wall + 0.1); } expect(P.getZ(6)).toBe(0);
  });
  it('no window is a triangle', () => {
    const half = [];
    for (const type of ['house', 'cottage', 'manor', 'villa', 'hut', 'tavern', 'nursery', 'retirement', 'university', 'storehouse', 'tower']) if (TYPES[type]) for (const people of PEOPLES) {
      const { position: { array: P }, aDark: { array: D }, aFar: { array: F } } = building(type, people, 0, { far: true }).parts[0].geometry.attributes, root = new Map(), size = new Map(), find = (k) => { while (root.get(k) !== k) k = root.get(k); return k; }, key = (i) => [0, 1, 2].map((j) => Math.round(P[i * 3 + j] * 2000)).join(), lit = [];
      for (let i = 0; i < P.length / 3; i += 3) if (D[i * 4 + 3] > 0.5 || F[i * 2 + 1] > 0.5) { const k = [0, 1, 2].map((j) => key(i + j)); for (const q of k) if (!root.has(q)) root.set(q, q); root.set(find(k[1]), find(k[0])); root.set(find(k[2]), find(k[0])); lit.push(k[0]); }
      for (const k of lit) size.set(find(k), (size.get(find(k)) ?? 0) + 1); for (const [k, n] of size) if (n === 1) half.push(`${type} ${people} at ${k}`);
    }
    expect(half).toEqual([]);
  });
  it('keeps the carpets of temple and altar', () => {
    const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    for (const people of PEOPLES) for (const [type, at] of /** @type {[string, number[]][]} */ ([['temple', [9.9, 10.9, 12.1]], ['altar', [5.4, 6.4]]])) for (const z of at) {
      const [n, f] = [building(type, people), building(type, people, 0, { far: true })].map((m) => above(m, 0.15, z)), stone = above(building(type, people, 0, { far: true }), 2.4, z);
      expect(apart(n, f), `${type} ${people} ${z}`).toBeLessThan(0.12); expect(apart(f, stone), `${type} ${people} ${z}`).toBeGreaterThan(0.2);
    }
  });

  it('shares one material', () => {
    const [a, b, c] = [['house', 'lindra'], ['temple', 'ash'], ['well', 'fjell']].map(([t, p]) => building(t, p, 0, { far: true }).parts[0].material);
    expect(a).toBe(b); expect(a).toBe(c);
  });

  it('keeps height and width, good and evil', () => {
    for (const type of ['house', 'manor', 'storehouse', 'temple', 'gatehouse']) for (const people of PEOPLES) {
      const box = (m, evil) => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (const { geometry: { attributes: a } } of m.parts) for (let i = 0; i < a.position.count * 3; i++) { const v = a.position.array[i] + (evil ? a.aEvil.array[i] : 0); lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); } return hi.map((v, i) => v - lo[i]); };
      const n = building(type, people), f = building(type, people, 0, { far: true });
      for (const evil of [false, true]) { const a = box(n, evil), b = box(f, evil); for (let i = 0; i < 3; i++) { expect(b[i] / a[i], `${type} ${people} ${evil} ${'xyz'[i]}`).toBeGreaterThan(0.75); expect(b[i] / a[i]).toBeLessThan(1.01); } }
    }
  });
});
