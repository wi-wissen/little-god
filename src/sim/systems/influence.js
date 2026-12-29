// Border of the gods: union of circles (docs/SPIELREGELN.md, section 3). Where circles of two gods overlap, the one wins whose
// middle is closer in proportion to its radius, so everybody rules around the own buildings.
//
// Saved: { ready, towns, pop: people per town, circles: per god [x, z, r, …], last: per god the tick at which the hand was
// last inside }. The index over the circles is a cache; sim.cache.influence = { has } is what the other systems ask.

import { BUILDINGS, CENTRE_INFLUENCE } from '../data/buildings.js';
import { INFLUENCE as I } from '../data/influence.js';
import { M, dist2, clamp, idiv, isqrt } from '../fixed.js';
import { SIZE } from '../terrain.js';
import { asked } from './goals/help.js';

const CELL = 16 * M, N = SIZE / CELL;

function count(sim) {
  const pop = {};
  for (const t of sim.all('town')) pop[t.id] = 0;
  for (const p of sim.list('person')) if (pop[p.town] !== undefined) pop[p.town]++;
  return pop;
}

function measure(sim, pop) {
  const circles = sim.gods.map(() => /** @type {number[]} */ ([]));
  for (const b of sim.list('building')) { const r = radiusOf(sim, b, pop); if (r) circles[sim.get(b.town).god].push(b.x, b.z, r); }
  return circles;
}
/** In whole metres, so that not every birth moves the border; 0 = rules nothing */
function radiusOf(sim, b, pop) {
  if (b.site) return 0;
  const r = b.type === 'centre' ? 1 : BUILDINGS[b.type].influence;
  if (!r || !sim.gods[sim.get(b.town)?.god ?? -1]) return 0;
  return (b.type === 'centre' ? CENTRE_INFLUENCE.base + isqrt(CENTRE_INFLUENCE.root * CENTRE_INFLUENCE.root * pop[b.town]) : r) * M;
}
/** Would measure() give these circles? Asked in every tick, so nothing is made anew. */
const at = /** @type {number[]} */ ([]);
function unchanged(sim, pop, circles) {
  if (circles.length !== sim.gods.length) return false;
  at.length = circles.length; at.fill(0);
  // Most buildings rule nothing or stand still: town and radius are looked up only once per list of buildings
  const list = sim.list('building'), c = (sim.cache.rulers ??= { list: null, towns: null, rows: [] }), towns = sim.list('town');
  if (c.list !== list || c.towns !== towns) { c.list = list; c.towns = towns; c.rows = list.map((b) => ({ of: b.town, town: sim.get(b.town), r: b.type === 'centre' ? -1 : (BUILDINGS[b.type].influence ?? 0) * M })); }
  for (let i = 0; i < list.length; i++) {
    const b = list[i], o = c.rows[i];
    if (!o.r || b.site) continue;
    if (o.of !== b.town) { o.of = b.town; o.town = sim.get(b.town); }
    const god = o.town?.god ?? -1, l = circles[god], k = at[god];
    if (!l) continue;
    const r = o.r < 0 ? radiusOf(sim, b, pop) : o.r;
    if (!r) continue;
    if (l[k] !== b.x || l[k + 1] !== b.z || l[k + 2] !== r) return false;
    at[god] = k + 3;
  }
  for (let g = 0; g < circles.length; g++) if (at[g] !== circles[g].length) return false;
  return true;
}

/** Index: per cell of 16 m −1 nobody, a god, or the list [god, x, z, r², …] of circles that touch it. */
function index(sim) {
  const s = sim.sys.influence, cells = new Array(N * N).fill(-1);
  s.circles.forEach((list, god) => {
    for (let k = 0; k < list.length; k += 3) {
      const x = list[k], z = list[k + 1], r = list[k + 2], rr = r * r, to = (v) => clamp(idiv(v, CELL), 0, N - 1);
      for (let j = to(z - r); j <= to(z + r); j++) for (let i = to(x - r); i <= to(x + r); i++) {
        const x0 = i * CELL - x, x1 = x0 + CELL, z0 = j * CELL - z, z1 = z0 + CELL, o = j * N + i;
        const dx = Math.max(0, x0, -x1), dz = Math.max(0, z0, -z1), fx = Math.max(-x0, x1), fz = Math.max(-z0, z1);
        if (dx * dx + dz * dz > rr) continue;
        if (cells[o] === -1) cells[o] = { one: god, full: 0, list: [] };
        const c = cells[o];
        if (c.one !== god) c.one = -1;
        if (fx * fx + fz * fz <= rr) c.full = 1;
        c.list.push(god, x, z, rr);
      }
    }
  });
  const c = sim.cache.borders ??= { version: 0, lines: [] };
  c.cells = cells.map((e) => (e === -1 ? -1 : e.one >= 0 && e.full ? e.one : e.list));
  c.version++;
  c.lines = [];
  sim.cache.influenceVersion = c.version;
}

/** God who rules a place, −1 nobody. */
function ownerAt(sim, x, z) {
  if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) return -1;
  const c = sim.cache.borders.cells[Math.trunc(z / CELL) * N + Math.trunc(x / CELL)];
  if (typeof c === 'number') return c;
  let best = -1, least = 4097;
  for (let k = 0; k < c.length; k += 4) {
    const dx = x - c[k + 1], dz = z - c[k + 2], d2 = dx * dx + dz * dz;
    if (d2 > c[k + 3]) continue;
    const w = Math.trunc((d2 * 4096) / c[k + 3]);
    if (w < least) { least = w; best = c[k]; }
  }
  return best;
}

function refresh(sim) {
  const s = sim.sys.influence;
  let fresh = sim.tick % I.every === 0 || !s.ready;
  s.towns = sim.count('town');
  if (!fresh) for (const t of sim.all('town')) fresh ||= s.pop[t.id] === undefined;
  if (fresh) s.pop = count(sim);
  s.ready = 1;
  if (unchanged(sim, s.pop, s.circles)) return;
  s.circles = measure(sim, s.pop);
  index(sim);
}

export default {
  id: 'influence',
  init: () => ({ ready: 0, towns: 0, pop: {}, circles: [], last: [] }),
  load(sim) {
    sim.sys.influence ??= this.init();
    if (!sim.sys.influence.ready) refresh(sim);
    index(sim);
    sim.cache.influence = { has: (god, x, z) => !sim.sys.influence.towns || ownerAt(sim, x, z) === god };
  },
  tick(sim) {
    refresh(sim);
    const { last } = sim.sys.influence;
    for (const { id, hand } of sim.gods) if (last[id] === undefined || inInfluence(sim, id, hand.x, hand.z)) last[id] = sim.tick;
  },
};

/** All circles of a god: [{ x, z, r }] in mm; changes only together with sim.cache.influenceVersion. */
export function circlesOf(sim, god) {
  const out = [], l = sim.sys.influence.circles[god] ?? [];
  for (let k = 0; k < l.length; k += 3) out.push({ x: l[k], z: l[k + 1], r: l[k + 2] });
  return out;
}
/** Ground inside the influence of a god? Everything is, as long as the land has no towns. */
export function inInfluence(sim, god, x, z) { return sim.cache.influence?.has(god, x, z) ?? true; }
/** God whose influence covers a place, −1 for nobody's land. */
export const rulerOf = (sim, x, z) => ownerAt(sim, x, z);

/** Additional range for hand and spells only. It never grants building rights, changes borders or renews the hand's grace period. */
export function divineRange(sim, god, x, z) {
  if (inInfluence(sim, god, x, z)) return true;
  if (!sim.count('wonder') || ownerAt(sim, x, z) >= 0) return false;
  for (const m of sim.all('wonder')) if (m.type === 'worldtree' && m.god === god && m.hp > 0 && sim.tick < m.until && dist2(m.x, m.z, x, z) <= m.r * m.r) return true;
  return false;
}

/** May the hand act here, on this thing if one is named? Outside the influence once the land is won, where it is asked for help and for a moment after leaving it, longer with many worshippers. */
export function reach(sim, god, x, z, e = undefined) {
  if (divineRange(sim, god, x, z)) return true;
  // The land is won: nobody is left who would mind
  if (sim.sys.goals?.result === 'won' && god === 0) return true;
  // The people of another god stay where they are, whoever asks for help there
  if (!(e?.kind === 'person' && ownerAt(sim, x, z) >= 0) && asked(sim, god, x, z, e)) return true;
  const out = sim.tick - (sim.sys.influence.last[god] ?? sim.tick);
  if (out <= I.reach) return true;
  let n = 0;
  for (const p of sim.all('person')) if (p.job === 'worshipper' && sim.get(p.town)?.god === god) n++;
  return out <= I.reach + n * I.reachPerWorshipper;
}

// ---------- outline for the renderer ----------

/** Closed outlines of a god's land: arrays of [x, z] in mm, a point about every 4 m, inland on the same side; holes are
 *  outlines too. Cached until sim.cache.influenceVersion changes. @returns {[number, number][][]} */
export function borderOf(sim, god) {
  const c = sim.cache.borders;
  return (c.lines[god] ??= trace(sim, god));
}

/** Marching squares; the crossings are searched exactly. */
function trace(sim, god) {
  if (!sim.sys.influence.circles[god]?.length) return [];
  // One column of points beyond each edge of the map, so that every line closes
  const S = I.outline, W = SIZE / S + 3, at = (k) => (k - 1) * S, own = (x, z) => ownerAt(sim, x, z) === god;
  const inside = new Uint8Array(W * W), next = new Map();
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) inside[j * W + i] = own(at(i), at(j)) ? 1 : 0;
  // Edges of the grid: k = to the right of point k, k + W² = below it
  const H = W * W;
  for (let j = 0; j < W - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = j * W + i, v = [inside[a], inside[a + 1], inside[a + W + 1], inside[a + W]], sum = v[0] + v[1] + v[2] + v[3];
    if (!sum || sum === 4) continue;
    const edges = [a, a + 1 + H, a + W, a + H], turn = edges.map((_, n) => v[(n + 1) % 4] - v[n]); // clockwise: 1 enters, −1 leaves
    const back = sum === 2 && v[0] === v[2] && own(at(i) + S / 2, at(j) + S / 2) ? 3 : 1;
    for (let n = 0; n < 4; n++) if (turn[n] === 1) { let m = n; do m = (m + back) % 4; while (turn[m] !== -1); next.set(edges[n], edges[m]); }
  }
  const point = (e) => {
    const k = e % H, i = k % W, j = Math.trunc(k / W), down = e >= H;
    let x0 = at(i), z0 = at(j), x1 = down ? x0 : x0 + S, z1 = down ? z0 + S : z0;
    if (!inside[k]) [x0, z0, x1, z1] = [x1, z1, x0, z0];
    for (let n = 0; n < 6; n++) { const x = Math.trunc((x0 + x1) / 2), z = Math.trunc((z0 + z1) / 2); if (own(x, z)) { x0 = x; z0 = z; } else { x1 = x; z1 = z; } }
    return /** @type {[number, number]} */ ([x0, z0]);
  };
  const out = [];
  for (const start of [...next.keys()]) {
    if (!next.has(start)) continue;
    const line = [];
    for (let e = start; next.has(e);) { line.push(point(e)); const to = next.get(e); next.delete(e); e = to; }
    if (line.length > 2) out.push(line);
  }
  return out;
}
