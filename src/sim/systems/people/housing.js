// Homes, families and births.

import { PEOPLE as P } from '../../data/people.js';
import { DAY, idiv } from '../../fixed.js';
import { addPerson, ageOf, isAdult } from '../../town.js';
import { bedsOf, homeInfo, townInfo } from './cache.js';

/** Who lives where: { b, free, all, men, women } (adults only in men, women). */
function household(sim, b, people) {
  const h = { b, free: bedsOf(sim, b), all: [], men: [], women: [], founders: 0 };
  for (const p of people) enter(sim, h, p);
  return h;
}
function enter(sim, h, p) {
  p.home = h.b.id;
  h.free--; h.all.push(p);
  if (isAdult(sim, p)) (p.sex ? h.women : h.men).push(p);
}
function leave(h, p) {
  h.free++;
  for (const l of [h.all, h.men, h.women]) { const i = l.indexOf(p); if (i >= 0) l.splice(i, 1); }
}
/** Which sex lacks a partner here: 1 women needed, −1 men needed */
const surplus = (h) => Math.sign(h.men.length - h.women.length);
const settled = (p, h) => h.tied?.has(p.id);
function relocate(sim, from, to, p) { leave(from, p); enter(sim, to, p); }

/** Best home for somebody without one. */
function choose(sim, p, homes) {
  const mothers = p.mother ? sim.get(p.mother)?.home : 0, own = mothers && homes.find((h) => h.b.id === mothers && h.free > 0);
  if (own) return own;
  const adult = isAdult(sim, p);
  let best = null, score = 0;
  for (const h of homes) {
    if (h.free < 1) continue;
    const s = h.free + (adult && surplus(h) === (p.sex ? 1 : -1) ? 1000 : 0);
    if (s > score) { best = h; score = s; }
  }
  return best;
}

/** Family founders and their partners live together. A widowed founder takes the next partner in the house. */
function unite(sim, homes) {
  const where = new Map();
  for (const h of homes) for (const p of h.all) where.set(p.id, h);
  for (const h of homes) for (const p of [...h.all]) {
    if (p.job !== 'breeder' || !isAdult(sim, p)) continue;
    let q = p.goal ? sim.get(p.goal) : null;
    if (!q || q.town !== p.town || !isAdult(sim, q)) { q = (p.sex ? h.men : h.women).find((o) => !settled(o, h)) ?? null; p.goal = q?.id ?? 0; }
    if (!q) continue;
    let a = where.get(p.id), b = where.get(q.id);
    if (!b) continue;
    if (a !== b) {
      if (b.free > 0) { relocate(sim, a, b, p); where.set(p.id, b); a = b; }
      else if (a.free > 0 && !settled(q, b)) { relocate(sim, b, a, q); where.set(q.id, a); b = a; }
      else continue;
    }
    a.tied ??= new Set();
    if (!a.tied.has(q.id) && !a.tied.has(p.id)) a.founders++;
    a.tied.add(p.id).add(q.id);
  }
}

/** At most one removal per round: singles find each other; full houses with several couples send somebody into an emptier one. */
function rearrange(sim, homes) {
  // The roomier home first: otherwise the crowded one, listed earlier, at once takes back whom it has just sent into an empty house
  const roomiest = homes.filter((h) => h.free > 0 && surplus(h)).sort((g, h) => h.free - g.free);
  for (const a of roomiest) for (const b of homes) if (surplus(b) === -surplus(a)) {
    const p = (surplus(b) > 0 ? b.men : b.women).findLast((q) => !settled(q, b));
    if (p) { relocate(sim, b, a, p); return; }
  }
  let roomy = null;
  for (const h of homes) if (h.free > 2 && (!roomy || h.free > roomy.free)) roomy = h;
  if (!roomy) return;
  for (const h of homes) if (!h.free && h.men.length + h.women.length > 2) {
    const p = (h.men.length >= h.women.length ? h.men : h.women).findLast((q) => !settled(q, h));
    if (p) { relocate(sim, h, roomy, p); return; }
  }
}

/** Progress towards the next child per round, 0 without a couple, a free bed or enough joy and sleep. */
function progress(sim, h) {
  const couples = Math.min(h.men.length, h.women.length), adults = h.men.length + h.women.length;
  if (!couples || h.free < 1) return 0;
  let mood = 0, rest = 0;
  for (const l of [h.men, h.women]) for (const p of l) { mood += p.mood; rest += p.needs.rest; }
  if (mood < P.childMood * adults || rest < P.childRest * adults) return 0;
  return idiv(P.housingEvery * (couples + Math.min(couples, h.founders)) * homeInfo(sim, h.b.id).births, 1000);
}
function births(sim, town, h) {
  const { b } = h, step = progress(sim, h);
  if (!step) return;
  b.breed = (b.breed ?? 0) + step;
  if (b.breed < P.childEvery) return;
  b.breed -= P.childEvery;
  const { door } = homeInfo(sim, b.id), mother = h.women[sim.rng.int(h.women.length)];
  const c = addPerson(sim, town, door.x, door.z, { days: 0, home: b.id, mother: mother.id });
  c.needs.home = 1000; c.mood = mother.mood;
  sim.emit('born', { id: c.id, x: c.x, z: c.z, town: town.id });
}

/** Children per day that a town can expect as it lives now, to a tenth. Changes nothing. */
export function birthsOf(sim, town) {
  const people = sim.list('person').filter((p) => p.town === town), at = new Map(people.map((p) => [p.id, p]));
  let n = 0;
  for (const b of townInfo(sim, town)?.homes ?? []) {
    const all = people.filter((p) => p.home === b.id), grown = all.filter((p) => isAdult(sim, p)), tied = new Set();
    const h = { b, free: bedsOf(sim, b) - all.length, men: grown.filter((p) => !p.sex), women: grown.filter((p) => p.sex), founders: 0 };
    for (const p of grown) if (p.job === 'breeder' && at.get(p.goal)?.home === b.id) { if (!tied.has(p.id) && !tied.has(p.goal)) h.founders++; tied.add(p.id).add(p.goal); }
    n += progress(sim, h);
  }
  return Math.round((n * DAY * 10) / (P.housingEvery * P.childEvery)) / 10;
}

/** Every few seconds, for all towns. */
export function tendHomes(sim) {
  const at = new Map(), homeless = new Map();
  const push = (m, k, p) => { const l = m.get(k); if (l) l.push(p); else m.set(k, [p]); };
  for (const p of sim.all('person')) {
    if (p.home && !sim.get(p.home)?.vines && homeInfo(sim, p.home)?.b.town !== p.town) p.home = 0;
    if (p.home) push(at, p.home, p); else push(homeless, p.town, p);
  }
  for (const town of sim.all('town')) {
    const homes = townInfo(sim, town.id).homes.map((b) => household(sim, b, at.get(b.id) ?? []));
    if (!homes.length) continue;
    const wait = homeless.get(town.id) ?? [];
    // Room given by a neighbour can disappear with it
    for (const h of homes) while (h.free < 0) { const p = h.all.findLast((q) => isAdult(sim, q)) ?? h.all.at(-1); leave(h, p); p.home = 0; wait.push(p); }
    const young = (p) => ageOf(sim, p) < P.adultAt;
    for (const p of [...wait.filter((q) => !young(q)), ...wait.filter(young)]) { const h = choose(sim, p, homes); if (h) enter(sim, h, p); }
    unite(sim, homes);
    rearrange(sim, homes);
    for (const h of homes) births(sim, town, h);
  }
}

/** Numbers of a town for UI, conditions and rules. */
export function populationOf(sim, town) {
  const n = { adults: 0, children: 0, old: 0, total: 0, homeless: 0, beds: 0 };
  for (const p of sim.all('person')) if (p.town === town) {
    const a = ageOf(sim, p);
    n[a < P.adultAt ? 'children' : a < P.oldAt ? 'adults' : 'old']++;
    n.total++;
    if (!p.home) n.homeless++;
  }
  n.beds = townInfo(sim, town)?.beds ?? 0;
  return n;
}
