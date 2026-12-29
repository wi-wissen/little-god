// Where to build: places on rings around the town are tested a few per tick, the best of the good ones is taken.
// Saved: s.search = { type, town, n: next candidate, found: [score, x, z, rot, …] best so far, good: how many were allowed, w?, d? }

import { BUILDINGS } from '../sim/data/buildings.js';
import { RIVAL as R } from '../sim/data/rival.js';
import { M, dist, heading, idiv, isqrt } from '../sim/fixed.js';
import { checkPlace } from '../sim/systems/build.js';
import { inInfluence } from '../sim/systems/influence.js';
import { previewImpress } from '../sim/systems/impress.js';
import { fertility } from '../sim/work/fields.js';

const STEP = 5 * M, RINGS = 24;
/** Offsets of the candidates, closest first; the last ones are 120 m away. */
const CANDIDATES = [];
for (let j = -RINGS; j <= RINGS; j++) for (let i = -RINGS; i <= RINGS; i++) { const d = i * i + j * j; if (d >= 4 && d <= RINGS * RINGS) CANDIDATES.push([i * STEP, j * STEP, d]); }
CANDIDATES.sort((a, b) => a[2] - b[2] || a[1] - b[1] || a[0] - b[0]);

/** Wanted distance from the centre by use, mm: [from, best, weight of a step of 5 m beyond it] */
const RANGE = { home: [14, 30, 12], supply: [18, 36, 8], war: [30, 50, 5], decor: [12, 26, 9], big: [16, 34, 7], dread: [34, 50, 4] };
const isTrade = (type) => !!BUILDINGS[type].trade || BUILDINGS[type].group === 'dread' || type === 'tavern';

export const startSearch = (type, town, more = {}) => ({ type, town, n: 0, found: [], good: 0, ...more });

/** @returns {number} points: impress is worth its points, everything else is compared with it */
function score(sim, god, town, s, x, z, rot) {
  const def = BUILDINGS[s.type], range = RANGE[def.group], d = dist(x, z, town.x, town.z), w = s.w ?? def.w, dd = s.d ?? def.d;
  let p = 0;
  if (s.type === 'field') p = idiv(fertility(sim, x, z), 4);
  else { const v = previewImpress(sim, god, s.type, x, z, rot); p = v.base + v.place * 2 + v.road + v.trees; }
  p -= idiv(Math.max(0, d - range[1] * M) * range[2], STEP) + idiv(Math.max(0, range[0] * M - d) * 20, STEP);
  const home = !!def.beds, trade = isTrade(s.type);
  let crowd = 0;
  sim.grid.scan(x, z, 40 * M, 'building', (b, d2) => {
    const other = BUILDINGS[b.type];
    // Workshops and homes keep apart; homes stay loose
    if (((home && isTrade(b.type)) || (trade && other.beds)) && d2 < 35 * M * 35 * M) p -= 45;
    if (home && other.beds && d2 < 18 * M * 18 * M) crowd++;
    if ((def.need || def.group === 'decor') && other.beds) p += 6;
    if (home && other.need && d2 <= other.r * other.r) p += 5;
    // Space for a way between the houses
    const gap = isqrt(d2) - idiv(Math.max(w, dd) + Math.max(b.w, b.d), 2);
    if (gap < 2500) p -= 14;
  });
  if (crowd > 4) p -= (crowd - 4) * 30;
  return p;
}

/** Look at a few more places. @returns {null | false | { x: number, z: number, rot: number }} null: not yet, false: nowhere */
export function search(sim, god, skill, s) {
  const town = sim.get(s.town);
  if (!town || town.god !== god) return false;
  const best = () => (s.found.length ? { x: s.found[1], z: s.found[2], rot: s.found[3] } : false);
  for (let k = 0, look = 0; k < R.tests && look < 40; look++) {
    if (s.n >= CANDIDATES.length || s.good >= R.spots[skill]) return best();
    const [dx, dz] = CANDIDATES[s.n++], x = town.x + dx, z = town.z + dz;
    // Cheap questions first
    if (!sim.terrain.inside(x, z) || sim.terrain.heightAt(x, z) < 300 || !inInfluence(sim, god, x, z)) continue;
    if (sim.nearest(x, z, 5 * M, 'building')) continue;
    k++;
    const rot = idiv(heading(town.x - x, town.z - z) + 512, 1024) % 4 * 1024;
    if (checkPlace(sim, god, s.type, x, z, rot, s.w, s.d)) continue;
    s.good++;
    const p = score(sim, god, town, s, x, z, rot);
    if (!s.found.length || p > s.found[0]) s.found = [p, x, z, rot];
  }
  return null;
}
