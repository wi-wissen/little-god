// Roads drawn by the player, trampled paths, and making room for new buildings. Path finding itself: ../nav.js.

import { M, dist } from '../fixed.js';
import { distanceTo } from '../terrain.js';
import { N, cellAt, fadeTrod, footprint, isOpenType, midX, midZ, navGrid, nearestCell, paintRoad, resetNav, roomy } from '../navgrid.js';
import { NAV, ROAD, TROD } from '../data/nav.js';
import { layBeds } from '../roadbed.js';
import { mayAct } from './hand.js';

const inside = (sim, x, z) => Number.isSafeInteger(x) && Number.isSafeInteger(z) && sim.terrain.inside(x, z);

/** Cells whose middle is at most r away from a shape { x, z } or { points }. */
function cellsNear(shape, r) {
  const xs = shape.points?.map((p) => p[0]) ?? [shape.x], zs = shape.points?.map((p) => p[1]) ?? [shape.z], out = [];
  const lo = (v) => Math.max(1, Math.trunc((Math.min(...v) - r) / M)), hi = (v) => Math.min(N - 2, Math.trunc((Math.max(...v) + r) / M));
  for (let j = lo(zs); j <= hi(zs); j++) for (let i = lo(xs); i <= hi(xs); i++) if (distanceTo(shape, i * M + M / 2, j * M + M / 2) <= r) out.push(j * N + i);
  return out;
}

/** A road that a land has from the beginning, along points in mm: like a built one, on a bed of its own. What grows or lies there makes room. */
export function layRoad(sim, points) {
  const c = navGrid(sim, true);
  paintRoad(sim, cellsNear({ points }, ROAD.half).filter((k) => c.open[k] && !c.soft[k]), 1);
  layBeds(sim.terrain, sim.sys.nav.roads, sim.all('building'));
  for (const kind of ['tree', 'rock']) for (const e of [...sim.all(kind)]) if (!e.named && distanceTo({ points }, e.x, e.z) < ROAD.half + (e.r ?? 0) + M) sim.remove(e);
}

/** Everybody on the place of a new building, or shut in between houses by it, steps aside. */
function makeRoom(sim, c, b, cells) {
  for (const e of sim.near(b.x, b.z, Math.trunc((b.w + b.d) / 2) + NAV.pocket * M / 2)) {
    if (!['person', 'creature', 'animal'].includes(e.kind) || e.heldBy !== undefined || e.fly) continue;
    const k = cellAt(e.x, e.z), shut = c.open[k] && !roomy(c, k);
    if (!cells.includes(k) && !shut) continue;
    const to = nearestCell(e.x, e.z, NAV.escape, (o) => roomy(c, o));
    if (to) sim.move(e, midX(to), midZ(to));
  }
}

export default {
  id: 'nav',
  init: () => ({ roads: [], trod: {}, seen: 0 }),
  load: (sim) => { resetNav(sim); },
  commands: {
    /** A straight piece of road { x0, z0, x1, z1 } */
    road: {
      check(sim, { god, x0, z0, x1, z1 }) {
        if (!inside(sim, x0, z0) || !inside(sim, x1, z1)) return 'err.road.ground';
        const len = dist(x0, z0, x1, z1), n = Math.trunc(len / 250) + 1, c = navGrid(sim, true);
        if (len > ROAD.maxLength) return 'err.road.long';
        if (!mayAct(sim, god, x0, z0) || !mayAct(sim, god, x1, z1)) return 'err.influence';
        for (let s = 0; s <= n; s++) {
          const k = cellAt(x0 + Math.trunc(((x1 - x0) * s) / n), z0 + Math.trunc(((z1 - z0) * s) / n));
          if (!c.open[k] || c.soft[k]) return 'err.road.ground';
        }
        return null;
      },
      run(sim, { god, x0, z0, x1, z1 }) {
        const c = navGrid(sim, true);
        paintRoad(sim, cellsNear({ points: [[x0, z0], [x1, z1]] }, ROAD.half).filter((k) => c.open[k] && !c.soft[k]), 1);
        sim.emit('road', { god, x: x1, z: z1 });
      },
    },
    /** Remove roads around a place { x, z, r } */
    unroad: {
      check(sim, { god, x, z, r }) {
        if (!inside(sim, x, z) || !Number.isSafeInteger(r) || r < ROAD.minErase || r > ROAD.maxErase) return 'err.road.range';
        if (!mayAct(sim, god, x, z)) return 'err.influence';
        const { road } = navGrid(sim);
        return cellsNear({ x, z }, r).some((k) => road[k]) ? null : 'err.road.none';
      },
      run(sim, { god, x, z, r }) { paintRoad(sim, cellsNear({ x, z }, r), 0); sim.emit('unroad', { god, x, z }); },
    },
  },
  tick(sim) {
    const s = sim.sys.nav, c = navGrid(sim, true);
    // Ids rise along the list, so the new ones stand at its end
    const list = sim.list('building');
    let i = list.length;
    while (i && list[i - 1].id > s.seen) i--;
    for (; i < list.length; i++) {
      const b = list[i];
      s.seen = b.id;
      const cells = footprint(b);
      paintRoad(sim, cells, 0);
      if (!isOpenType(b.type)) makeRoom(sim, c, b, cells);
    }
    if (sim.tick % TROD.every === 0) fadeTrod(sim);
  },
};
