// The map behind path finding: 512 × 512 cells of 1 m in sim.cache.nav. It depends only on saved state (heights, buildings,
// sim.sys.nav), so it is the same after loading. Queries call navGrid(), which refreshes what has changed.
//
// Saved in sim.sys.nav: roads = runs of cells [first, length, …], trod = { 2 m cell: footsteps }, seen = highest building id
// that has already pushed people away.

import { M, clamp, dist2, icos, idiv, isin, isqrt, TRIG } from './fixed.js';
import { GRID, SIZE } from './terrain.js';
import { NAV, TROD } from './data/nav.js';
import { BUILDINGS } from './data/buildings.js';
import { doorOf } from './town.js';

/** Cells per side */
export const N = SIZE / M;
/** 2 m cells per side of the trampled paths */
export const TN = N / 2;
export const cellAt = (x, z) => (x < 0 || z < 0 || x >= SIZE || z >= SIZE ? 0 : Math.trunc(z / M) * N + Math.trunc(x / M)); // 0 is always blocked
export const midX = (k) => (k % N) * M + M / 2;
export const midZ = (k) => Math.trunc(k / N) * M + M / 2;

/** Start again after a new game or loading. The expensive part follows with the first question. */
export function resetNav(sim) {
  const s = (sim.sys.nav ??= { roads: [], trod: {}, seen: 0 });
  const c = sim.cache.nav = {
    ready: false, roadVersion: 1, trodVersion: 1, road: new Uint8Array(N * N), trod: new Uint8Array(TN * TN),
    /** 1 = free */ open: new Uint8Array(N * N),
    /** 1 = water or too steep */ ground: new Uint8Array(N * N),
    /** Number of buildings on a cell: blocking ones, fields and gardens */ cover: new Uint8Array(N * N), soft: new Uint8Array(N * N),
    /** Connected areas and their size */ region: new Int32Array(N * N), sizes: /** @type {number[]} */ ([]), mapVersion: 0,
    heights: new Int32Array(GRID * GRID), known: new Map(), /** the buildings of the last comparison and what was known of them */ list: /** @type {any[]} */ ([]), rows: /** @type {any[]} */ ([]), terrainVersion: -1, count: -1, hint: undefined, /** the creatures of this tick, for walk() */ beasts: /** @type {any[]} */ ([]), beastTick: -1,
  };
  for (let i = 0; i < s.roads.length; i += 2) c.road.fill(1, s.roads[i], s.roads[i] + s.roads[i + 1]);
  for (const k in s.trod) c.trod[+k] = s.trod[k];
  return c;
}

/** The up-to-date map. @param {boolean} [thorough] compare all buildings even without a hint of a change */
export function navGrid(sim, thorough = false) {
  const c = sim.cache.nav ?? resetNav(sim), t = sim.terrain.version;
  if (c.ready && !thorough && c.terrainVersion === t && c.count === sim.count('building') && c.hint === sim.cache.buildingsChanged) return c;
  let changed = !c.ready;
  if (c.terrainVersion !== t || !c.ready) changed = updateGround(c, sim.terrain.heights) || changed;
  changed = updateBuildings(sim, c) || changed;
  c.ready = true; c.terrainVersion = t; c.count = sim.count('building'); c.hint = sim.cache.buildingsChanged;
  if (changed) { findRegions(c); c.mapVersion++; }
  return c;
}

const setOpen = (c, k) => { c.open[k] = c.ground[k] || c.cover[k] ? 0 : 1; };

function updateGround(c, heights) {
  const all = !c.ready, seen = c.heights;
  let changed = false;
  for (let k = 0; k < heights.length; k++) {
    if (!all && heights[k] === seen[k]) continue;
    seen[k] = heights[k];
    if (all) continue;
    changed = true;
    const i = k % GRID, j = Math.trunc(k / GRID);
    for (let b = Math.max(0, j - 1); b <= Math.min(GRID - 2, j); b++) for (let a = Math.max(0, i - 1); a <= Math.min(GRID - 2, i); a++) quad(c, heights, a, b);
  }
  if (all) for (let j = 0; j < GRID - 1; j++) for (let i = 0; i < GRID - 1; i++) quad(c, heights, i, j);
  return changed || all;
}

/** The four cells between four points of the height map. Heights are bilinear, so the corners of a cell are its extremes. */
function quad(c, heights, i, j) {
  const q = j * GRID + i, h0 = heights[q], h1 = heights[q + 1], h2 = heights[q + GRID], h3 = heights[q + GRID + 1];
  const mean = (p, r) => (h0 * (2 - p) + h1 * p) * (2 - r) + (h2 * (2 - p) + h3 * p) * r;
  const steep = NAV.maxSlope * 8 * (NAV.maxSlope * 8);
  for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) {
    const x = 2 * i + u, z = 2 * j + v, k = z * N + x;
    const gx = (h1 - h0) * (3 - 2 * v) + (h3 - h2) * (1 + 2 * v), gz = (h2 - h0) * (3 - 2 * u) + (h3 - h1) * (1 + 2 * u); // × 8
    const wet = h0 < 0 || h1 < 0 || h2 < 0 || h3 < 0 ? mean(u, v) < 0 || mean(u + 1, v) < 0 || mean(u, v + 1) < 0 || mean(u + 1, v + 1) < 0 : false;
    // The outermost ring is closed, so that searches need no test for the edge of the map
    c.ground[k] = wet || gx * gx + gz * gz > steep || x === 0 || z === 0 || x === N - 1 || z === N - 1 ? 1 : 0;
    setOpen(c, k);
  }
}

/** Cells whose middle lies in the footprint; small things stand on at least one cell. */
export function footprint(b) {
  if (NAV.through.includes(b.type)) return [];
  const hw = b.w / 2 - NAV.shrink, hd = b.d / 2 - NAV.shrink, r = Math.trunc((b.w + b.d) / 2), s = isin(b.rot), co = icos(b.rot), out = [];
  const i0 = Math.max(0, Math.trunc((b.x - r) / M)), i1 = Math.min(N - 1, Math.trunc((b.x + r) / M));
  const j0 = Math.max(0, Math.trunc((b.z - r) / M)), j1 = Math.min(N - 1, Math.trunc((b.z + r) / M));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = i * M + M / 2 - b.x, z = j * M + M / 2 - b.z;
    if (Math.abs(x * co - z * s) <= hw * TRIG && Math.abs(z * co + x * s) <= hd * TRIG) out.push(j * N + i);
  }
  return out.length ? out : [cellAt(b.x, b.z)];
}

export const isOpenType = (type) => NAV.open.includes(type);

function updateBuildings(sim, c) {
  let changed = false;
  const put = (o, n) => {
    const map = o.soft ? c.soft : c.cover;
    for (const k of o.cells) { map[k] += n; setOpen(c, k); }
    if (!o.soft) changed = true;
  };
  const list = sim.list('building'), same = list === c.list, { rows } = c;
  if (!same) { c.list = list; rows.length = list.length; }
  for (let i = 0; i < list.length; i++) {
    const b = list[i], o = same ? rows[i] : rows[i] = c.known.get(b.id);
    if (o && o.x === b.x && o.z === b.z && o.rot === b.rot && o.w === b.w && o.d === b.d && o.type === b.type) continue;
    if (o) put(o, -1);
    const full = { x: b.x, z: b.z, rot: b.rot, w: b.w, d: b.d, type: b.type, soft: isOpenType(b.type), cells: footprint(b) };
    c.known.set(b.id, full); rows[i] = full;
    put(full, 1);
  }
  if (c.known.size !== sim.count('building')) for (const [id, o] of c.known) if (sim.get(id)?.kind !== 'building') { put(o, -1); c.known.delete(id); }
  return changed;
}

/** Label areas connected over the sides of cells: join the runs of free cells of neighbouring rows. */
function findRegions(c) {
  const { open, region } = c, up = [0], size = [0];
  const root = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  region.fill(0);
  for (let k = N; k < N * N; k++) {
    if (!open[k]) continue;
    let r = region[k - 1];
    const above = region[k - N];
    if (!r) { if (above) r = above; else { r = up.length; up.push(r); size.push(0); } } else if (above && above !== r) {
      const a = root(r), b = root(above);
      if (a < b) up[b] = a; else up[a] = b;
    }
    region[k] = r; size[r]++;
  }
  for (let r = up.length - 1; r > 0; r--) if (up[r] !== r) size[up[r]] += size[r]; // parents always have lower numbers
  for (let r = 1; r < up.length; r++) up[r] = up[up[r]];
  for (let k = N; k < N * N; k++) if (region[k]) region[k] = up[region[k]];
  c.sizes = size;
}

/** Free place in an area worth living in */
export const roomy = (c, k) => c.open[k] === 1 && c.sizes[c.region[k]] >= NAV.pocket;

/** Cell with the closest middle within r that fulfils `fits` (ties: lowest cell), or 0. */
export function nearestCell(x, z, r, fits) {
  const ci = Math.trunc(x / M), cj = Math.trunc(z / M), rings = Math.trunc(r / M) + 1;
  let best = 0, bd = r * r + 1;
  const look = (i, j) => {
    if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return;
    const k = j * N + i, d = dist2(x, z, i * M + M / 2, j * M + M / 2);
    if ((d < bd || (d === bd && k < best)) && fits(k)) { best = k; bd = d; }
  };
  for (let q = 0; q <= rings; q++) {
    if (best && (q - 1) * M > 0 && (q - 1) * M * ((q - 1) * M) > bd) break;
    if (!q) { look(ci, cj); continue; }
    for (let i = ci - q; i <= ci + q; i++) { look(i, cj - q); look(i, cj + q); }
    for (let j = cj - q + 1; j < cj + q; j++) { look(ci - q, j); look(ci + q, j); }
  }
  return best;
}

/** Do people go to the door of such a building? */
const hasDoor = (type) => { const t = BUILDINGS[type]; return !t.line && !isOpenType(type) && !NAV.through.includes(type) && (t.group !== 'decor' || !!t.need); };

const SIDES = [1, -1, N, -N], yard = { run: 0, seen: new Int32Array(N * N), todo: /** @type {number[]} */ ([]) };
/** Is there a way from k to at least `need` cells while `shut` is closed? */
function leadsOut(c, k, shut, need) {
  if (!c.open[k] || shut.has(k)) return false;
  const { open } = c, { seen, todo } = yard;
  let n = 1;
  yard.run++; seen[k] = yard.run; todo[0] = k;
  for (let i = 0; i < n; i++) {
    if (n >= need) return true;
    for (let d = 0; d < 4; d++) { const o = todo[i] + SIDES[d]; if (open[o] && seen[o] !== yard.run && !shut.has(o)) { seen[o] = yard.run; todo[n++] = o; } }
  }
  return false;
}

/**
 * For the build check: would the door of this building be reachable, and those of its neighbours too?
 * @param {{ type: string, x: number, z: number, rot: number, w: number, d: number, id?: number }} b planned or standing
 */
export function doorFree(sim, b) {
  const c = navGrid(sim), shut = new Set(isOpenType(b.type) ? [] : footprint(b));
  const door = (o) => { const at = doorOf(o); return cellAt(at.x, at.z); };
  const fine = (k) => leadsOut(c, k, shut, c.sizes[c.region[k]] >= 2 * NAV.yard ? NAV.yard : NAV.pocket);
  if (hasDoor(b.type) && !fine(door(b))) return false;
  if (!shut.size) return true;
  for (const o of sim.near(b.x, b.z, Math.trunc((b.w + b.d) / 2) + NAV.escape, 'building')) {
    if (o.id === b.id || !hasDoor(o.type)) continue;
    const k = door(o);
    if (roomy(c, k) && !fine(k)) return false; // a door that is shut already is not the fault of the new building
  }
  return true;
}

/** Set or clear road cells. @param {Iterable<number>} cells @param {0|1} v @returns {boolean} something changed */
export function paintRoad(sim, cells, v) {
  const c = sim.cache.nav ?? resetNav(sim), { road } = c;
  let changed = false;
  for (const k of cells) if (road[k] !== v) { road[k] = v; changed = true; }
  if (!changed) return false;
  const runs = [];
  for (let k = road.indexOf(1); k >= 0; k = road.indexOf(1, k)) { const from = k; while (road[k]) k++; runs.push(from, k - from); }
  sim.sys.nav.roads = runs;
  c.roadVersion++;
  return true;
}

/** What one step adds. @param {number} step of its kind @param {number} v strength so far @param {number} [folk] people of the town */
export function treadGain(step, v, folk = TROD.folk) {
  const p = clamp(isqrt(idiv(TROD.folk * 1000000, Math.max(1, folk))), TROD.least, TROD.most);
  return Math.max(1, idiv((v ? step : step * TROD.first) * p * (TROD.max - v), TROD.max * 1000));
}

/** Somebody walked from one place to another within a tick. */
export function tread(sim, e, x0, z0) {
  const t = Math.trunc(e.z / (2 * M)) * TN + Math.trunc(e.x / (2 * M));
  if (t === Math.trunc(z0 / (2 * M)) * TN + Math.trunc(x0 / (2 * M))) return;
  const c = sim.cache.nav, n = TROD.step[e.kind] ?? 0, old = c.trod[t];
  if (!n || old >= TROD.max || c.road[cellAt(e.x, e.z)]) return;
  const v = Math.min(TROD.max, old + treadGain(n, old, sim.sys.nav.folk?.[e.town]));
  c.trod[t] = sim.sys.nav.trod[t] = v;
  if (Math.trunc(v / TROD.level) !== Math.trunc(old / TROD.level)) c.trodVersion++;
}

/** Grass grows back; and how many live in each town is counted anew, see treadGain(). */
export function fadeTrod(sim) {
  const c = sim.cache.nav ?? resetNav(sim), { trod } = sim.sys.nav, left = {};
  for (const k in trod) {
    const v = trod[k] - (trod[k] >= TROD.stages[2] ? TROD.pathFade : TROD.fade);
    c.trod[+k] = Math.max(0, v);
    if (v > 0) left[k] = v;
  }
  sim.sys.nav.trod = left;
  const folk = sim.sys.nav.folk = {};
  for (const p of sim.all('person')) if (p.town) folk[p.town] = (folk[p.town] ?? 0) + 1;
  c.trodVersion++;
}
