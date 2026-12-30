// Conquest of towns and the warning before an attack.
// Saved in sim.sys.army: sieges[town] = { god, done: millionths, all: ticks for the whole, on: 1 while the clock runs forward },
// warned[town] = tick until which nobody is warned again.

import { ARMS, ARMY, SIEGE as S, WARN as W } from '../../data/army.js';
import { clamp, dist, dist2, idiv } from '../../fixed.js';
import { edgeDist } from '../../work/shape.js';
import { touch } from '../../work/sites.js';
import { deed } from '../alignment.js';
import { townTaken } from '../convert.js';
import { bareOf } from '../impress.js';
import { gain } from './fight.js';
import { wayLength } from './march.js';
import { dissolve, release } from './muster.js';
import { friendly, menOf, recruitsOf, sides, strengths } from './roster.js';

const FULL = 1000000;
export const centreOf = (sim, town) => { for (const b of sim.all('building')) if (b.type === 'centre' && b.town === town) return b; return null; };

/** Own platoons that stand at the centre with the order to take it, not outside in front of a wall. */
const takers = (sim, b, god) => [...sim.all('platoon')].filter((q) => q.order === 'conquer' && q.next && !q.short && q.target === b.id && (god < 0 || q.god === god) && edgeDist(b, q.x, q.z) <= S.near && menOf(sim, q).some((p) => !p.vines));

/** Time a conquest takes: impress of the town against the army and creature there. */
export function siegeTime(sim, town, god, force) { return clamp(idiv(S.middle * bareOf(sim, town), Math.max(1, force * S.force)), S.least, S.most); }

function clock(sim, id, s) {
  const town = sim.get(id), b = town ? centreOf(sim, id) : null, { sieges } = sim.sys.army;
  if (!b || town.god === s.god) { delete sieges[id]; return; }
  if (sim.tick % 10 === 0) {
    const here = takers(sim, b, s.god), all = here.length ? strengths(sim, b.x, b.z, S.r, s.god) : [];
    const { foe } = sides(sim, all, s.god);
    s.on = here.length && !foe && here.some((q) => !q.busy) ? 1 : 0;
    if (s.on) s.all = siegeTime(sim, town, s.god, all[s.god]);
  }
  s.done = Math.max(0, s.done + (s.on ? Math.ceil(FULL / s.all) : -idiv(FULL, S.back)));
  if (s.done >= FULL) { take(sim, town, s.god, b); return; }
  if (sim.tick % 10 === 0) sim.emit('conquering', { town: id, god: s.god, left: idiv((FULL - s.done) * s.all, FULL), all: s.all, on: s.on, x: b.x, z: b.z });
  if (!s.done && !s.on) delete sieges[id];
}

/** The town with houses and people changes its god. */
export function take(sim, town, god, b = centreOf(sim, town.id)) {
  const from = town.god, near = b ? takers(sim, b, god) : [];
  delete sim.sys.army.sieges[town.id];
  // Platoons that called it their home belong to the next town, or lay down their arms
  town.god = god;
  let home = null;
  if (from >= 0) for (const t of sim.all('town')) if (t.god === from && (!home || dist2(t.x, t.z, town.x, town.z) < dist2(home.x, home.z, town.x, town.z))) home = t;
  for (const q of [...sim.all('platoon')]) if (q.town === town.id && q.god !== god) {
    for (const p of recruitsOf(sim, q)) release(sim, p);
    if (!home) { dissolve(sim, q, 'surrender'); continue; }
    q.town = home.id; q.open = 0;
    for (const p of menOf(sim, q)) { p.town = home.id; p.home = 0; }
  }
  townTaken(sim, town, god);
  touch(sim);
  deed(sim, god, 'cityTaken');
  sim.emit('townTaken', { town: town.id, name: town.name, from, god, last: from >= 0 && !home ? 1 : 0, x: town.x, z: town.z });
  for (const q of near) { Object.assign(q, { order: '', target: 0, path: null }); gain(sim, q, ARMY.town); }
}

/** Every tick. */
export function besiege(sim) {
  const { sieges } = sim.sys.army;
  if (sim.tick % 10 === 0) for (const q of sim.all('platoon')) if (q.order === 'conquer') {
    const b = sim.get(q.target);
    if (b && !sieges[b.town] && takers(sim, b, q.god).includes(q)) sieges[b.town] = { god: q.god, done: 0, all: S.middle, on: 0 };
  }
  for (const id of Object.keys(sieges)) clock(sim, Number(id), sieges[id]);
}

/** Tell a god that an army comes, as early as its way gives it away. */
export function watch(sim) {
  const { warned } = sim.sys.army, towns = [...sim.all('town')].filter((t) => t.god >= 0), found = new Map();
  for (const id in warned) if (warned[id] <= sim.tick) delete warned[id];
  for (const q of sim.all('platoon')) {
    if (q.order === 'flee') continue;
    let n = -1;
    for (const t of towns) {
      if (friendly(sim, t.god, q.god)) continue;
      const end = q.path?.length ? { x: q.path.at(-2), z: q.path.at(-1) } : q;
      if (dist2(end.x, end.z, t.x, t.z) > W.near * W.near && dist2(q.x, q.z, t.x, t.z) > W.near * W.near) continue;
      if (n < 0) n = menOf(sim, q).length;
      if (n < W.men) continue;
      const way = q.path?.length ? wayLength(q) - dist(end.x, end.z, t.x, t.z) : dist(q.x, q.z, t.x, t.z), left = Math.max(0, idiv(way - W.edge, ARMS[q.arm].speed));
      if (left > W.ahead) continue;
      const f = found.get(t);
      if (!f || left < f.left) found.set(t, { q, left });
    }
  }
  for (const [t, { q, left }] of found) {
    if (!warned[t.id]) sim.emit('warning', { god: t.god, town: t.id, by: q.god, x: q.x, z: q.z, in: left });
    warned[t.id] = sim.tick + W.quiet;
  }
}
