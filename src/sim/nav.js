// Path finding and walking on a grid of 1 m cells (map: navgrid.js, numbers: data/nav.js).
//
// A* over 8 neighbours without cutting corners, costs in whole numbers, roads are cheaper. The estimate knows how far the
// next road is, so a road somewhere on the land does not slow down searches elsewhere. Long ways are planned on a coarse map
// first; the exact search then stays near that way. Nothing here is saved except e.path.

import { M, dist, dist2, heading, headingAgain, isqrt, toward } from './fixed.js';
import { AVOID, NAV, ROAD } from './data/nav.js';
import { N, TN, cellAt, midX, midZ, navGrid, nearestCell, resetNav, roomy, tread } from './navgrid.js';
import { radiusOf } from './size.js';

export { doorFree } from './navgrid.js';

// ---------- search ----------

const DIRS = Int32Array.of(1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1);
/** Neighbours (bits of the first four directions) that must be free next to a diagonal step */
const SIDES = Int32Array.of(0, 0, 0, 0, 1 | 4, 2 | 4, 1 | 8, 2 | 8);
const { cost: GRASS, costDiag: GRASS_DIAG, roadCost: ROADS, roadDiag: ROADS_DIAG } = NAV;
const BUCKETS = 256;

// Working memory shared by all searches; mark: `run` = seen by this search, run + 1 = done, less = old
const cost = new Int32Array(N * N), mark = new Int32Array(N * N), from = new Uint8Array(N * N);
// The open cells: a stack per bucket, all in two arrays. head: number of the top entry, 0 = empty; below: the entry under it
const head = new Int32Array(BUCKETS);
let item = new Int32Array(4096), below = new Int32Array(4096), used = 0;
function push(bucket, k) {
  if (++used === item.length) { const a = new Int32Array(2 * used), b = new Int32Array(2 * used); a.set(item); b.set(below); item = a; below = b; }
  item[used] = k; below[used] = head[bucket]; head[bucket] = used;
}
const clear = () => { head.fill(0); used = 0; };
let run = 0;
/** Goal of the current search */
let gi = 0, gj = 0, gRoad = 0, roadMap = new Uint16Array(0);

/** Lower bound for the rest of the way: straight over grass, or over the nearest roads. */
function estimate(k) {
  const i = Math.abs((k & (N - 1)) - gi), j = Math.abs((k >> 9) - gj), hi = i > j ? i : j, lo = i > j ? j : i;
  const grass = GRASS * (hi - lo) + GRASS_DIAG * lo, road = ROADS * (hi - lo) + ROADS_DIAG * lo + roadMap[k] + gRoad;
  return grass < road ? grass : road;
}

/** What it costs at least to get from each cell to a road, less the gain of the same distance on the road. */
function roadDistances(c) {
  if (c.toRoad && c.toRoadVersion === c.roadVersion) return c.toRoad;
  const d = (c.toRoad ??= new Uint16Array(N * N)), a = NAV.cost, b = NAV.costDiag;
  c.toRoadVersion = c.roadVersion;
  if (c.road.indexOf(1) < 0) { d.fill(20000); return d; }
  for (let k = 0; k < N * N; k++) d[k] = c.road[k] ? 0 : 20000;
  for (let k = N + 1; k < N * N - N - 1; k++) d[k] = Math.min(d[k], d[k - 1] + a, d[k - N] + a, d[k - N - 1] + b, d[k - N + 1] + b);
  for (let k = N * N - N - 2; k > N; k--) d[k] = Math.min(d[k], d[k + 1] + a, d[k + N] + a, d[k + N + 1] + b, d[k + N - 1] + b);
  for (let k = 0; k < N * N; k++) d[k] = Math.trunc((d[k] * (NAV.cost - NAV.roadCost)) / NAV.cost);
  return d;
}

/**
 * @param {number} start @param {number} goal cell @param {number} stop squared distance (mm²) to x, z that is enough, 0: the cell itself
 * @param {Uint8Array|null} corridor allowed coarse cells @param {number} greed factor of the estimate; above 1 fast, but not the best way
 * @returns {number} last cell, 0 = not found, −1 = too many cells
 */
function search(c, start, goal, x, z, stop, corridor, greed, limit) {
  const { open, road } = c;
  run += 2;
  roadMap = roadDistances(c);
  gi = goal & (N - 1); gj = goal >> 9; gRoad = roadMap[goal];
  clear();
  cost[start] = 0; mark[start] = run;
  let f = estimate(start) * greed, left = 1, n = 0;
  push(f % BUCKETS, start);
  while (left) {
    let q = f % BUCKETS;
    while (!head[q]) q = ++f % BUCKETS;
    const top = head[q], k = item[top];
    head[q] = below[top]; left--;
    if (mark[k] > run) continue;
    mark[k] = run + 1;
    if (k === goal || (stop && dist2(midX(k), midZ(k), x, z) <= stop)) return k;
    if (++n > limit) return -1;
    const base = cost[k];
    // Which of the four sides are free, bit by bit: a diagonal step needs both of its sides
    let sides = 0;
    for (let d = 0; d < 8; d++) {
      const o = k + DIRS[d];
      if (d < 4) { if (!open[o]) continue; sides |= 1 << d; } else if ((sides & SIDES[d]) !== SIDES[d] || !open[o]) continue;
      if (mark[o] > run || (corridor && !corridor[coarseOf(o)])) continue;
      const g = base + (road[o] ? (d > 3 ? ROADS_DIAG : ROADS) : d > 3 ? GRASS_DIAG : GRASS);
      if (mark[o] === run && cost[o] <= g) continue;
      mark[o] = run; cost[o] = g; from[o] = d;
      // Buckets work because the sum never falls and grows by less than BUCKETS per step
      const h = g + estimate(o) * greed;
      push((h > f ? h : f) % BUCKETS, o);
      left++;
    }
  }
  return 0;
}

// ---------- coarse map: 4 m cells ----------

const S = 4, CN = N / S;
const coarseOf = (k) => (k >> 11) * CN + ((k & (N - 1)) >> 2);
const cCost = new Int32Array(CN * CN), cDone = new Uint8Array(CN * CN), cFrom = new Int32Array(CN * CN), corridorMap = new Uint8Array(CN * CN);

/** Cost to cross each coarse cell, 0 = closed: dearer where something stands in the way, cheaper with a road. */
function coarseMap(c) {
  if (c.coarse && c.coarseMap === c.mapVersion && c.coarseRoads === c.roadVersion) return c.coarse;
  const m = (c.coarse ??= new Uint8Array(CN * CN));
  c.coarseMap = c.mapVersion; c.coarseRoads = c.roadVersion; c.leastCost = c.road.indexOf(1) < 0 ? 14 : 10;
  for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) {
    let free = 0, road = 0;
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const k = (j * S + v) * N + i * S + u; free += c.open[k]; road += c.road[k]; }
    m[j * CN + i] = free < 4 ? 0 : road >= S ? 10 : 14 + (16 - free);
  }
  return m;
}

/** Coarse cells near the best coarse way, or null. */
function corridor(c, start, goal) {
  const m = coarseMap(c), s = coarseOf(start), g = coarseOf(goal), ti = g % CN, tj = Math.trunc(g / CN), least = c.leastCost;
  const guess = (k) => { const i = Math.abs((k % CN) - ti), j = Math.abs(Math.trunc(k / CN) - tj); return least * Math.max(i, j) + (least >> 1) * Math.min(i, j) - (least >> 2); };
  clear();
  cCost.fill(0x7fffffff); cDone.fill(0);
  cCost[s] = 0;
  let f = Math.max(0, guess(s)), left = 1;
  push(f % BUCKETS, s);
  while (left && !cDone[g]) {
    let q = f % BUCKETS;
    while (!head[q]) q = ++f % BUCKETS;
    const top = head[q], k = item[top], i = k % CN, j = Math.trunc(k / CN);
    head[q] = below[top]; left--;
    if (cDone[k]) continue;
    cDone[k] = 1;
    for (let b = Math.max(0, j - 1); b <= Math.min(CN - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(CN - 1, i + 1); a++) {
      const o = b * CN + a, w = m[o] || (o === g ? 14 : 0);
      if (!w || cDone[o]) continue;
      const n = cCost[k] + (a !== i && b !== j ? Math.trunc((w * 10) / 7) : w);
      if (n >= cCost[o]) continue;
      cCost[o] = n; cFrom[o] = k; left++;
      push(Math.max(f, n + guess(o)) % BUCKETS, o);
    }
  }
  if (!cDone[g]) return null;
  corridorMap.fill(0);
  for (let k = g; ; k = cFrom[k]) {
    const i = k % CN, j = Math.trunc(k / CN);
    for (let b = Math.max(0, j - 2); b <= Math.min(CN - 1, j + 2); b++) for (let a = Math.max(0, i - 2); a <= Math.min(CN - 1, i + 2); a++) corridorMap[b * CN + a] = 1;
    if (k === s) return corridorMap;
  }
}

// ---------- straight lines ----------

/** Cost of the straight way (as in the search) or −1 if something stands in or close to it. */
function straight(c, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, len = dist(ax, az, bx, bz), n = Math.trunc(len / 250) + 1, { open, road } = c;
  if (!len) return 0;
  const ox = Math.trunc((-dz * NAV.clearance) / len), oz = Math.trunc((dx * NAV.clearance) / len);
  let onRoads = 0;
  for (let s = 0; s <= n; s++) {
    const x = ax + Math.trunc((dx * s) / n), z = az + Math.trunc((dz * s) / n);
    if (!open[cellAt(x + ox, z + oz)] || !open[cellAt(x - ox, z - oz)]) return -1;
    onRoads += road[cellAt(x, z)];
  }
  return Math.trunc((len * (NAV.cost * (n + 1) - (NAV.cost - NAV.roadCost) * onRoads)) / ((n + 1) * M));
}

/** Turn the cells of the last search into few way points; straightens only where that is not slower. */
function pull(c, start, last, sx, sz, ex, ez) {
  const cells = [last];
  for (let k = last; k !== start;) { k -= DIRS[from[k]]; cells.push(k); }
  // Corners of the way, from the start on; a long straight piece is divided
  const px = [sx], pz = [sz], pc = [0];
  let since = 0;
  for (let i = cells.length - 2; i > 0; i--) {
    since++;
    if (cells[i + 1] - cells[i] === cells[i] - cells[i - 1] && since < 24) continue;
    px.push(midX(cells[i])); pz.push(midZ(cells[i])); pc.push(cost[cells[i]]);
    since = 0;
  }
  px.push(ex); pz.push(ez); pc.push(cost[last]);
  const out = [];
  for (let a = 0; a < px.length - 1;) {
    let b = a + 1;
    for (let t = b + 1, misses = 0; t < px.length && misses < 3 && dist2(px[a], pz[a], px[t], pz[t]) <= NAV.leg * NAV.leg; t++) {
      const w = straight(c, px[a], pz[a], px[t], pz[t]);
      if (w >= 0 && w <= pc[t] - pc[a] + NAV.cost / 2) { b = t; misses = 0; } else misses++;
    }
    out.push(px[b], pz[b]);
    a = b;
  }
  return out;
}

// ---------- public ----------

/** Cell from which somebody sets out: the own one, or the closest one out of a wall, the water or a gap between houses. */
function startCell(c, x, z) {
  const k = cellAt(x, z);
  if (roomy(c, k)) return k;
  const out = nearestCell(x, z, NAV.escape, (o) => roomy(c, o));
  if (!c.open[k]) return out || nearestCell(x, z, NAV.escape, (o) => c.open[o] === 1);
  // Out of a gap one squeezes past the houses, but never through water
  const n = out ? Math.trunc(dist(x, z, midX(out), midZ(out)) / 250) + 1 : 0;
  for (let s = 0; s <= n; s++) if (!out || c.ground[cellAt(x + Math.trunc(((midX(out) - x) * s) / n), z + Math.trunc(((midZ(out) - z) * s) / n))]) return k;
  return out;
}

/** The goal itself or its replacement in the area r, 0 = unreachable. */
function goalCell(c, r, x, z, near) {
  const k = cellAt(x, z);
  if (c.region[k] === r) return k;
  return nearestCell(x, z, roomy(c, k) ? near : Math.max(near, c.ground[k] ? NAV.goalSearch : NAV.escape), (o) => c.region[o] === r);
}

/** Plan a way and store it in e.path. @param {{ near?: number }} [o] arriving within `near` mm is enough
 *  @returns {boolean} false: unreachable (e.path = null) */
export function walkTo(sim, e, x, z, { near = 0 } = {}) {
  const c = navGrid(sim), own = cellAt(e.x, e.z), s = startCell(c, e.x, e.z);
  e.path = null;
  if (e.aside > 0) e.aside = undefined;
  if (!s) return false;
  const g = goalCell(c, c.region[s], x, z, near);
  if (!g) return false;
  const out = s === own ? [] : [midX(s), midZ(s)], sx = out[0] ?? e.x, sz = out[1] ?? e.z;
  const d = dist(sx, sz, x, z);
  if (near && d <= near) { e.path = out; return true; }
  // Exact place of arrival; what was asked for only if it is free
  const exact = c.region[cellAt(x, z)] === c.region[s];
  let ex = exact ? x : midX(g), ez = exact ? z : midZ(g);
  if (s === g) { e.path = [...out, ex, ez]; return true; }
  // Most ways: straight ahead, no road that could help
  roadMap = roadDistances(c);
  gi = g & (N - 1); gj = g >> 9; gRoad = 0;
  const i = Math.abs((s & (N - 1)) - gi), j = Math.abs((s >> 9) - gj);
  if (d <= NAV.leg) {
    const p = near ? toward({ x, z }, { x: sx, z: sz }, near - 2) : { x: ex, z: ez };
    gRoad = roadMap[g];
    const w = c.region[cellAt(p.x, p.z)] === c.region[s] ? straight(c, sx, sz, p.x, p.z) : -1;
    if (w >= 0 && w <= estimate(s) + NAV.cost / 2) { e.path = [...out, p.x, p.z]; return true; }
  }
  const stop = near * near, way = Math.max(i, j) > NAV.longWay ? corridor(c, s, g) : null;
  let last = way ? search(c, s, g, x, z, stop, way, 1, NAV.maxNodes) : 0;
  if (last <= 0) last = search(c, s, g, x, z, stop, null, 1, NAV.maxNodes);
  if (last < 0) last = search(c, s, g, x, z, stop, null, 2, N * N);
  if (last <= 0) return false;
  if (last !== g) { ex = midX(last); ez = midZ(last); }
  if (last !== s) out.push(...pull(c, s, last, sx, sz, ex, ez));
  e.path = out;
  return true;
}

/** Off the line of its path something stands in the way: plan again to the same goal, and for some steps go through whoever stands there, so that
 *  the same does not begin anew. @returns {boolean} */
function again(sim, e) { const { path } = e; e.aside = -AVOID.through; return !!path && walkTo(sim, e, path[path.length - 2], path[path.length - 1]) && !!e.path; }

/** Where somebody comes out who goes around a creature instead of into it: filled by dodge() */
export const beside = { x: 0, z: 0, side: 1 };
/** Would this step lead a person or an animal into a creature? Then it goes along its edge, on the side that is shorter.
 *  @param {number[]} path its way @param {number} at the place it is on its way to
 *  @returns {''|'around'|'next'|'there'} next: that place lies under the creature, on to the one after it; there: this is as close as one gets; through: no room around it */
export function dodge(sim, e, x, z, path, at) {
  const gx = path[at], gz = path[at + 1], last = at === path.length - 2;
  if (x === e.x && z === e.z) return '';
  for (const c of sim.list('creature')) {
    const nx = x - c.x, nz = z - c.z;
    if (nx > 4000 || nx < -4000 || nz > 4000 || nz < -4000 || c.y !== undefined || c.heldBy !== undefined || e.aim === c.id) continue;
    const R = radiusOf(c) + (AVOID.body[e.kind] ?? 0), px = e.x - c.x, pz = e.z - c.z, d2 = nx * nx + nz * nz, was = px * px + pz * pz;
    if (d2 >= R * R || d2 >= was) continue;
    const covered = dist2(gx, gz, c.x, c.z) < R * R;
    if (covered) {
      // Its own door is where it must get to, and one that walks on frees the place soon
      if (e.act === 'sleep') continue;
      if (!last) return 'next';
      if (!c.path) return 'there';
    }
    const r = isqrt(was), step = dist(x, z, e.x, e.z), { open } = navGrid(sim);
    if (r < R - AVOID.deep && !c.path) continue; // already in the middle of it: straight on, and out
    // The side once chosen stays; where it ends at a wall there is no way around
    const turn = px * (gz - c.z) - pz * (gx - c.x) >= 0 ? 1 : -1, far = Math.min(R, r + step);
    for (const s of covered ? [0] : e.aside === 2 ? [1] : e.aside === 3 ? [-1] : [turn, -turn]) {
      const u = px - Math.trunc((pz * s * step) / (r || 1)), v = pz + Math.trunc((px * s * step) / (r || 1)), l = isqrt(u * u + v * v) || 1;
      beside.x = c.x + Math.trunc((u * far) / l); beside.z = c.z + Math.trunc((v * far) / l);
      if (open[cellAt(beside.x, beside.z)]) { beside.side = s ? (s > 0 ? 2 : 3) : 1; return 'around'; }
    }
    if (!covered) return 'through';
  }
  return '';
}

/** The creatures of this tick */
function beastsOf(sim, c) { c.beastTick = sim.tick; return c.beasts = sim.list('creature'); }

/** One tick along e.path; sets x, z, rot. @param {number} speed mm per tick (roads add 40 %) @returns {'moving'|'there'|'stuck'} */
export function walk(sim, e, speed) {
  const { path } = e;
  if (!path || !path.length) { e.path = null; return 'there'; }
  // Runs for everybody in every tick: no objects, no calls that can be spared
  const c = navGrid(sim), x0 = e.x, z0 = e.z, { open, ground, road } = c;
  const start = cellAt(x0, z0);
  let x = x0, z = z0, k = start, left = road[k] ? Math.trunc((speed * ROAD.speed) / 1000) : speed, state = /** @type {'moving'|'there'|'stuck'} */ ('moving'), used = 0;
  while (left > 0) {
    const gx = path[used], gz = path[used + 1], dx = gx - x, dz = gz - z, d = isqrt(dx * dx + dz * dz), step = left < 500 ? left : 500, arrives = d <= step;
    if (dx !== 0 || dz !== 0) e.rot = headingAgain(dx, dz, e.rot);
    const qx = arrives ? gx : x + Math.trunc((dx * step) / d), qz = arrives ? gz : z + Math.trunc((dz * step) / d), o = cellAt(qx, qz);
    // Whoever is in a wall or a gap may leave it anywhere; all others stay on free cells
    if (!open[o] && (roomy(c, k) || ground[o] > ground[k])) { state = 'stuck'; break; }
    x = qx; z = qz; k = o;
    left -= arrives ? d : step;
    if (arrives) { used += 2; if (used >= path.length) { state = 'there'; break; } }
  }
  // Around a creature; it goes around the others by itself (avoid.js)
  if (e.aside !== undefined || (c.beastTick === sim.tick ? c.beasts : beastsOf(sim, c)).length) {
    const { beasts } = c;
    for (let i = 0; i < beasts.length; i++) {
      const b = beasts[i], bx = b.x - x, bz = b.z - z;
      if (bx > 4000 || bx < -4000 || bz > 4000 || bz < -4000 || b === e || e.aside < 0 || state === 'stuck') continue;
      if (e.kind !== 'person' && e.kind !== 'animal') break;
      const how = dodge(sim, e, x, z, path, Math.min(used, path.length - 2));
      if (!how) break;
      if (how === 'there') { e.path = null; e.aside = undefined; return 'there'; }
      if (how === 'through') { e.aside = -AVOID.through; break; }
      used = Math.min(used, path.length - 2); state = 'moving';
      if (how === 'next') { used += 2; x = x0; z = z0; e.aside ||= 1; } else { x = beside.x; z = beside.z; e.rot = heading(x - x0, z - z0); e.aside = beside.side > 1 ? beside.side : e.aside || 1; }
      k = cellAt(x, z);
      break;
    }
    if (e.aside !== undefined) {
      if (e.aside < 0) e.aside++;
      if (state === 'stuck' && e.aside > 0 && again(sim, e)) return 'moving';
      if (state !== 'moving') e.aside = undefined;
    }
  }
  if (state !== 'moving') e.path = null; else if (used) path.splice(0, used);
  // Within the same metre neither the index of places nor the trampled ground can change
  if (k === start && k) { e.x = x; e.z = z; } else if (x !== x0 || z !== z0) { sim.move(e, x, z); tread(sim, e, x0, z0); }
  return state;
}

/** Can one walk straight from one place to the other? */
export const clearLine = (sim, ax, az, bx, bz) => straight(navGrid(sim), ax, az, bx, bz) >= 0;
/** Cheap check over regions, without planning. */
export function reachable(sim, ax, az, bx, bz) {
  const c = navGrid(sim), s = startCell(c, ax, az);
  return !!s && !!goalCell(c, c.region[s], bx, bz, 0);
}
/** Can someone stand here (no water, no building, not too steep)? */
export const walkable = (sim, x, z) => navGrid(sim).open[cellAt(x, z)] === 1;
/** Is there a road on this place? */
export const onRoad = (sim, x, z) => (sim.cache.nav ?? resetNav(sim)).road[cellAt(x, z)] === 1;
/** For the renderer: 512 × 512 cells of 1 m, 1 = road; changes with sim.cache.nav.roadVersion. @returns {Uint8Array} */
export const roadCells = (sim) => (sim.cache.nav ?? resetNav(sim)).road;
/** For the renderer: footsteps 0 … 250 on size × size cells of 2 m; the version changes with visible differences only.
 *  @returns {{ cells: Uint8Array, size: number, version: number }} */
export function trodden(sim) { const c = sim.cache.nav ?? resetNav(sim); return { cells: c.trod, size: TN, version: c.trodVersion }; }
