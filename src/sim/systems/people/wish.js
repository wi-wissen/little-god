// The largest building wish of a town, shown at its centre. Kept in town.wish, renewed every second.

import { BUILDINGS, fieldWorkers } from '../../data/buildings.js';
import { JOBS, PEOPLE as P, WISH } from '../../data/people.js';
import { clamp, idiv } from '../../fixed.js';
import { capacity, isDone } from '../../town.js';
import { homeInfo, townInfo } from './cache.js';

const NONE = { type: '', score: 0 };

/** @returns {{ type: string, score: number }} building type ('' = content), score 0 … 1000 */
export function wishOf(sim, town) {
  const t = typeof town === 'number' ? sim.get(town) : town;
  return t?.wish ?? NONE;
}

/** @param {any} n totals of the town: { total, homeless, lack: { care, fun, faith } } */
function measure(sim, t, n) {
  if (!n.total) return NONE;
  const c = townInfo(sim, t.id), sites = new Set(), have = new Set(), unlocked = sim.gods[t.god]?.unlocked ?? [], max = capacity(sim, t.id);
  let harvest = 0, coming = 0;
  for (const b of sim.list('building')) if (b.town === t.id) {
    if (!isDone(b)) { sites.add(b.type); coming += BUILDINGS[b.type].beds ?? 0; } else have.add(b.type);
    if (b.type === 'field') harvest += fieldWorkers(b) * JOBS.farmer.perDay;
  }
  // Beds under way count: whoever has just built what was asked for is not asked again
  const beds = c.beds + coming, homeless = Math.max(0, n.homeless - coming), spare = clamp(idiv((beds - n.total + homeless) * 1000, Math.max(1, beds)), 0, WISH.spare), eaten = n.total * P.foodPerDay;
  const score = {
    // Homes: people outside, then a town without empty beds
    home: homeless ? WISH.full + idiv((1000 - WISH.full) * homeless, n.total) : idiv(WISH.full * (WISH.spare - spare), WISH.spare),
    // Food: small stores and too few fields; with enough fields it is only a matter of hands
    food: idiv(Math.max(0, 1000 - idiv(t.stock.food * 1000, eaten * WISH.foodDays)), harvest >= eaten ? 4 : 1),
    store: 0,
  };
  for (const r of ['food', 'wood', 'ore']) if (max && t.stock[r] * 1000 >= max * WISH.storeFull) score.store = WISH.store;
  for (const k of ['fun', 'care', 'faith']) score[k] = idiv(WISH.service * n.lack[k], n.total);
  let best = NONE;
  for (const k in WISH.answers) {
    const type = WISH.answers[k].find((y) => (!BUILDINGS[y].tribute || unlocked.includes(y)) && !(y === 'altar' && have.has(y))); // one altar is enough
    if (!type) continue;
    const s = score[k];
    if (s >= WISH.least && s > best.score && (k === 'home' || !WISH.answers[k].some((y) => sites.has(y)))) best = { type, score: s };
  }
  return best;
}

/** Averages, hunger and wishes of all towns. */
export function tendTowns(sim) {
  const sums = new Map();
  for (const t of sim.list('town')) sums.set(t.id, { total: 0, mood: 0, homeless: 0, lack: { fun: 0, care: 0, faith: 0 } });
  for (const p of sim.list('person')) {
    const s = sums.get(p.town);
    if (!s) continue;
    const h = p.home ? homeInfo(sim, p.home) : null;
    s.mood += p.mood; s.total++;
    if (!h) s.homeless++;
    else for (const k in s.lack) if (!h[k].length) s.lack[k]++;
  }
  for (const t of sim.list('town')) {
    const s = sums.get(t.id);
    if (s.total) t.mood = idiv(s.mood, s.total);
    if (t.stock.food > 0 || !s.total) t.hungry = 0; else if (!t.hungry) t.hungry = sim.tick;
    t.wish = measure(sim, t, s);
  }
}
