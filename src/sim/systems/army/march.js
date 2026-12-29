// Ways and formation. The flag has one way (q.path), its people keep their places in rows around it and step straight ahead; only
// who is left behind an obstacle gets a way of their own. Gates are open cells of the map, but closed for everybody except the
// town they belong to: `gates` knows them, ways are planned around them, and a step never leads into one.

import { ARMY } from '../../data/army.js';
import { ROAD } from '../../data/nav.js';
import { M, TRIG, dist, heading, icos, idiv, isin, isqrt, toward } from '../../fixed.js';
import { beside, dodge, walkTo } from '../../nav.js';
import { N, cellAt, footprint, midX, midZ, navGrid, nearestCell, roomy } from '../../navgrid.js';
import { isDone } from '../../town.js';
import { friendly } from './roster.js';

// ---------- gates ----------

/** Cells of all finished gates → town. */
function gates(sim) {
  const key = `${sim.cache.buildingsChanged ?? 0}/${sim.count('building')}`;
  if (sim.cache.gates?.key !== key) {
    const cells = new Map();
    for (const b of sim.all('building')) if (b.type === 'gate' && isDone(b)) for (const k of footprint({ ...b, type: 'wall' })) cells.set(k, b.town);
    sim.cache.gates = { key, cells };
  }
  return sim.cache.gates.cells;
}
/** What the people of a god can walk on now: { c: map, shut(k): a gate that does not open for them } */
export function ground(sim, god) {
  const c = navGrid(sim), g = gates(sim);
  return { c, shut: g.size ? (k) => { const t = g.get(k); return t !== undefined && !friendly(sim, sim.get(t)?.god ?? -1, god); } : () => false, closed: g.size > 0 };
}

/** Can the goal be reached without the gates of others? One flood per goal and state of the map, then a lookup. */
function reaches(sim, god, from, goal) {
  const { c } = ground(sim, god), cells = [...gates(sim)].filter(([, t]) => !friendly(sim, sim.get(t)?.god ?? -1, god)).map(([k]) => k), key = `${c.mapVersion}/${god}/${cells.join()}`;
  const memo = (sim.cache.armyReach ??= new Map());
  if (!memo.has(key)) { if (memo.size > 8) memo.clear(); memo.set(key, new Map()); }
  const maps = memo.get(key), g = roomy(c, goal) ? goal : nearestCell(midX(goal), midZ(goal), 45 * M, (o) => roomy(c, o));
  let seen = maps.get(g);
  if (!seen) {
    seen = new Uint8Array(N * N);
    const todo = new Int32Array(N * N), shut = new Set(cells);
    let n = 0;
    if (g) { todo[n++] = g; seen[g] = 1; }
    for (let i = 0; i < n; i++) for (const d of [1, -1, N, -N]) { const o = todo[i] + d; if (!seen[o] && c.open[o] && !shut.has(o)) { seen[o] = 1; todo[n++] = o; } }
    if (maps.size > 8) maps.clear();
    maps.set(g, seen);
  }
  return seen[from] === 1;
}

/** Walk the planned way in thought up to a closed gate. @returns {{ x: number, z: number, i: number }|null} last free place and its leg */
function gateOnWay(e, shut) {
  let x = e.x, z = e.z;
  const trail = [];
  for (let i = 0; i < e.path.length; i += 2) {
    const a = { x, z }, b = { x: e.path[i], z: e.path[i + 1] }, d = dist(x, z, b.x, b.z);
    for (let s = 0; s <= d; s += 500) {
      const p = toward(a, b, s);
      if (shut(cellAt(p.x, p.z))) return trail[Math.max(0, trail.length - 1 - idiv(ARMY.gate, 500))] ?? { x: e.x, z: e.z, i: 0 };
      trail.push({ x: p.x, z: p.z, i });
    }
    x = b.x; z = b.z;
  }
  return null;
}

/** Does the way end on the ground around its goal? People are content with the closest place in front of a wall. */
function joined(c, e, x, z) {
  const k = cellAt(x, z), g = roomy(c, k) ? k : nearestCell(x, z, 45 * M, (o) => roomy(c, o)), end = e.path.length ? cellAt(e.path.at(-2), e.path.at(-1)) : cellAt(e.x, e.z);
  return !g || c.region[g] === c.region[end];
}
/** Plan a way for a flag. @returns {'ok'|'short'|'none'} short: it ends before a wall or a closed gate */
export function plan(sim, e, god, x, z, near = 0) {
  const { c, shut, closed } = ground(sim, god);
  if (walkTo(sim, e, x, z, { near })) {
    const stop = closed ? gateOnWay(e, shut) : null;
    if (!stop) return joined(c, e, x, z) ? 'ok' : 'short';
    if (reaches(sim, god, cellAt(e.x, e.z), cellAt(x, z))) {
      // The coarse map must not remember the gates that are closed for this search
      const cells = [...gates(sim).keys()].filter((k) => c.open[k] && shut(k));
      for (const k of cells) c.open[k] = 0;
      c.coarseMap = -1;
      const ok = walkTo(sim, e, x, z, { near });
      for (const k of cells) c.open[k] = 1;
      c.coarseMap = -1;
      if (ok) return 'ok';
      if (!walkTo(sim, e, x, z, { near })) return 'none';
    }
    e.path = [...e.path.slice(0, stop.i), stop.x, stop.z];
    return 'short';
  }
  // Enclosed: as close as possible
  const own = cellAt(e.x, e.z), start = roomy(c, own) ? own : nearestCell(e.x, e.z, 45 * M, (o) => roomy(c, o)), k = start && nearestCell(x, z, ARMY.before, (o) => c.region[o] === c.region[start]);
  if (!k || !walkTo(sim, e, midX(k), midZ(k))) return 'none';
  const stop = closed ? gateOnWay(e, shut) : null;
  if (stop) e.path = [...e.path.slice(0, stop.i), stop.x, stop.z];
  return 'short';
}
/** Way of a single soldier; never through a closed gate. */
export function detour(sim, p, god, x, z, near) {
  const { shut, closed } = ground(sim, god);
  if (!walkTo(sim, p, x, z, { near }) || (closed && gateOnWay(p, shut))) p.path = null;
  return !!p.path?.length;
}
export function wayLength(e) {
  let n = 0, x = e.x, z = e.z;
  for (let i = 0; i < (e.path?.length ?? 0); i += 2) { n += dist(x, z, e.path[i], e.path[i + 1]); x = e.path[i]; z = e.path[i + 1]; }
  return n;
}

// ---------- steps ----------

const SIDES = [512, -512, 1024, -1024];
/** One tick straight towards a place, around the corner if something is in the way. @param {any} g ground() @param {boolean} [climb] walls are no obstacle
 *  @returns {boolean} moved */
export function step(sim, g, p, x, z, speed, climb = false) {
  const { c, shut } = g, dx = x - p.x, dz = z - p.z, d = isqrt(dx * dx + dz * dz), k0 = cellAt(p.x, p.z);
  if (!d) return false;
  if (c.road[k0]) speed = idiv(speed * ROAD.speed, 1000);
  const free = (k) => climb || (c.open[k] ? k === k0 || !shut(k) : !c.open[k0] && c.ground[k] <= c.ground[k0]);
  const n = Math.min(d, speed);
  let nx = p.x + Math.trunc((dx * n) / d), nz = p.z + Math.trunc((dz * n) / d);
  if (!free(cellAt(nx, nz))) {
    const a = heading(dx, dz), hand = p.id % 2 ? 1 : -1;
    let ok = false;
    for (const s of SIDES) {
      nx = p.x + idiv(isin(a + s * hand) * speed, TRIG); nz = p.z + idiv(icos(a + s * hand) * speed, TRIG);
      if (free(cellAt(nx, nz))) { ok = true; break; }
    }
    if (!ok) return false;
  }
  // Around a creature that is not the one they fight
  const how = sim.count('creature') ? dodge(sim, p, nx, nz, [x, z], 0) : '';
  if (how === 'there') return false;
  if (how === 'around' && free(cellAt(beside.x, beside.z))) { nx = beside.x; nz = beside.z; }
  p.rot = heading(nx - p.x, nz - p.z);
  sim.move(p, nx, nz);
  return true;
}

// ---------- formation ----------

/** Rows behind the flag: { at(k): place of the k-th man } */
export function formation(q, n, c) {
  const w = Math.max(3, Math.min(ARMY.files, isqrt(2 * n))), s = isin(q.rot), co = icos(q.rot), region = c.region[cellAt(q.x, q.z)], deep = q.arm === 'catapult' ? 3500 : 1500;
  return {
    at(k) {
      const row = idiv(k, w), full = Math.min(w, n - row * w), lx = idiv((2 * (k % w) - full + 1) * ARMY.file, 2), lz = -row * ARMY.rank - deep;
      const ox = idiv(lx * co + lz * s, TRIG), oz = idiv(lz * co - lx * s, TRIG);
      // Where water or a wall lies between, they close up towards the flag
      const all = Math.max(1, idiv(Math.abs(ox) + Math.abs(oz), 1500));
      let x = q.x, z = q.z;
      for (let f = 1; f <= all; f++) {
        const nx = q.x + idiv(ox * f, all), nz = q.z + idiv(oz * f, all);
        if (region && c.region[cellAt(nx, nz)] !== region) break;
        x = nx; z = nz;
      }
      return { x, z };
    },
  };
}
