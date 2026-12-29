// Running a town: what to build next, who works where, what the hand fetches. Every function that starts an errand returns true.

import { wantsCharge } from '../sim/work/charge.js';
import { isHidden } from '../sim/data/trifles.js';
import { ARMS } from '../sim/data/army.js';
import { BUILDINGS, SAME_MIN, crewOf, fieldWorkers } from '../sim/data/buildings.js';
import { JOBS, PEOPLE } from '../sim/data/people.js';
import { MINDS, RIVAL as R } from '../sim/data/rival.js';
import { M, dist2, idiv, rotate } from '../sim/fixed.js';
import { isAdult, isFree } from '../sim/town.js';
import { fits } from '../sim/work/places.js';
import { jobOf, needOf } from '../sim/work/sites.js';
import { wishOf } from '../sim/systems/people.js';
import { inInfluence } from '../sim/systems/influence.js';
import { gravest } from '../sim/systems/rival/watch.js';
import { besideHouse, carry, errand, loose, wallOf } from './hand.js';
import { evenOf, mightiest, peopleArmed, planned, valueOf } from './view.js';
import { search, startSearch } from './place.js';

const FIELD = { w: 20 * M, d: 14 * M };
const HOMES = ['manor', 'cottage', 'villa', 'house', 'hut'];
const unlocked = (sim, god, type) => !BUILDINGS[type].tribute || sim.gods[god].unlocked.includes(type);
/** Share of the n-th equal building, permille */
const repeated = (type, n) => { let f = 1000; for (; n > 0 && f > SAME_MIN; n--) f = Math.max(SAME_MIN, idiv(f * BUILDINGS[type].same, 1000)); return f; };

/** Material that open sites still wait for. */
export function lacking(v) {
  const out = { wood: 0, ore: 0 };
  for (const b of v.own) { const j = jobOf(b); if (j) { out.wood += needOf(j, 'wood'); out.ore += needOf(j, 'ore'); } }
  return out;
}
/** Ore that can still be had: stock, rocks within the border, a mine counts as a promise. */
function oreAhead(sim, god, v) {
  let n = v.town.stock.ore - lacking(v).ore;
  for (const kind of ['rock', 'mine']) for (const e of sim.near(v.town.x, v.town.z, R.gather, kind)) if (e.ore > 0 && !isHidden(e) && inInfluence(sim, god, e.x, e.z)) n += Math.min(e.ore, 2500);
  return n;
}

/** What a mind strives for; at skill 0 with its `easy` values. */
const EASY = Object.fromEntries(Object.entries(MINDS).map(([k, m]) => [k, { ...m, ...m.easy }]));
export const mindOf = (s) => (s.skill ? MINDS : EASY)[s.mind];

/** Share of the grown-ups it takes to meet the armies of the people he watches, permille; the more they annoy him, the more */
function wariness(sim, god, s) {
  const { foe, step } = peopleArmed(sim, god);
  if (!foe) return 0;
  let n = 0;
  for (const p of sim.all('person')) if (sim.get(p.town)?.god === god && isAdult(sim, p)) n++;
  return Math.min(R.waryMost, idiv(idiv(foe * R.wary[s.skill] * 100, 1000 * Math.max(1, n)) * R.watch.guards[step], R.watch.guards[1]));
}
/** Permille of the grown-ups under arms; the longer the game, the more, so that it comes to an end. */
export function armyShare(sim, god, s) {
  const calm = planned(sim, god), m = calm ? MINDS[s.mind] : mindOf(s), army = calm ? m.guards : m.army;
  // Balance of power: who is careful arms in time next to a strong army
  const big = mightiest(sim, god), least = big && m.beside && big.army >= valueOf(R.alarming, big, s.skill) ? valueOf(m.beside, big, s.skill) : 0;
  // People who play may come long before the others; who sees them arm does the same
  const wary = wariness(sim, god, s), more = calm ? 1000 : R.watch.guards[gravest(sim, god).step];
  return Math.min(Math.max(wary, calm ? R.armedGuards : R.armed), idiv(Math.max(least, wary, idiv(army[sim.tick >= m.late ? 1 : 0] * more, 1000)) * evenOf(sim, s, 'arms'), 1000) + idiv(Math.max(0, sim.tick - R.patience) * R.arming, 600));
}

// ---------- what to build ----------

/** @returns {{ type: string, w?: number, d?: number } | null} */
export function nextBuilding(sim, god, s, v) {
  const m = mindOf(s), heads = v.heads, count = (t) => v.all[t] ?? 0;
  // Only the houses that the planned raids need
  if (planned(sim, god)) {
    const type = sim.def.raids.filter((r) => r.god === god && r.from === v.town.name).map((r) => ARMS[r.arm ?? 'sword'].from).find((t) => !count(t) && unlocked(sim, god, t) && !(s.nowhere[t] > sim.tick));
    return type ? { type } : null;
  }
  let beds = v.beds, homes = 0, plots = 0;
  for (const b of v.sites) if (BUILDINGS[b.type].beds) { beds += BUILDINGS[b.type].beds; homes++; }
  for (const b of v.own) if (b.type === 'field') plots += fieldWorkers(b);
  // Hands for twice of what is eaten, so that half a crew is enough
  if (plots * JOBS.farmer.perDay < heads * PEOPLE.foodPerDay * 2 && !v.sites.some((b) => b.type === 'field')) return { type: 'field', ...FIELD };
  const ore = oreAhead(sim, god, v), can = (t) => unlocked(sim, god, t) && !m.avoid.includes(t) && BUILDINGS[t].ore <= ore && !(s.nowhere[t] > sim.tick);
  const home = HOMES.filter(can);
  if (v.homeless > 4 && homes < 2) return home.includes('villa') ? { type: 'villa' } : null;
  if (beds < heads + R.spareBeds && homes < 2) return home.length ? { type: v.homeless ? 'villa' : home[0] } : null;
  // Easy splendid gods of free play have the house long before the first soldiers, so that an alarm finds them ready
  const soon = sim.def.free && !s.skill && s.mind === 'splendid' && !v.all.armoury && !v.all.archery;
  const wish = wishOf(sim, v.town), army = armyShare(sim, god, s), wary = !v.all.armoury && !v.all.archery && peopleArmed(sim, god).foe;
  let best = null, most = 0;
  for (const type in m.want) {
    const def = BUILDINGS[type], n = count(type);
    if (n >= m.want[type] || !can(type)) continue;
    let gain = idiv(def.impress * repeated(type, n) * m.impress, 1000000) + (def.group === 'decor' ? 40 : 110);
    if (wish.type === type) gain += wish.score;
    if (!n && m.early.includes(type)) gain += 4000;
    if (def.group === 'war') { if (!army && !n && !soon) continue; if (!n) gain += 700; if (!n && (wary || soon)) gain += 4000; }
    if (type === 'nursery' || type === 'granary' || type === 'tavern') gain += n ? 0 : 300;
    if (type === 'storehouse' && Math.max(v.town.stock.wood, v.town.stock.food) < 15000) continue;
    const worth = idiv(gain * 1000, def.wood + def.ore * 2 + 400);
    if (worth > most) { most = worth; best = type; }
  }
  // Beautiful homes for those who are still to come
  if (home.length && beds < heads + 3 * R.spareBeds && homes < 1 && most < 220) return { type: home[0] };
  return best ? { type: best } : home.length && beds < heads * 2 && homes < 1 ? { type: home[0] } : null;
}

/** Choose, look for a place, set the outline. @returns {boolean} errand */
export function develop(sim, god, s, v) {
  if (s.spot) {
    const { type, x, z, rot, w, d } = s.spot;
    s.spot = null;
    return errand(s, [{ go: [x, z] }, { wait: 5 }, { do: { type: 'build', building: type, x, z, rot, ...(w ? { w, d } : {}) } }]);
  }
  if (s.search) return false;
  const most = R.sites[s.skill] + idiv(v.adults, R.sitesPer);
  if (v.sites.filter((b) => !BUILDINGS[b.type].line).length >= most) return false;
  const next = nextBuilding(sim, god, s, v);
  if (next) { const { type, ...size } = next; s.search = startSearch(type, v.town.id, size); }
  return false;
}
/** Every tick while something is looked for. */
export function lookFurther(sim, god, s) {
  const q = s.search, r = search(sim, god, s.skill, q);
  if (r === null) return;
  s.search = null;
  if (r) s.spot = { type: q.type, ...r, ...(q.w ? { w: q.w, d: q.d } : {}) };
  // Try again when the border may have grown
  else s.nowhere[q.type] = sim.tick + 1800;
}

// ---------- hands ----------

/** Set an idle grown-up down at a place. */
function appoint(sim, s, v, e, sex) {
  let best = null, bd = 0;
  for (const p of v.idle) { if (sex !== undefined && p.sex !== sex) continue; const d = dist2(p.x, p.z, e.x, e.z); if (!best || d < bd) { best = p; bd = d; } }
  if (!best) return false;
  const at = e.d ? wallOf(e) : { x: e.x + 1500, z: e.z };
  return errand(s, carry(best, at.x, at.z));
}
const open = (v, list, places) => (list ?? []).find((b) => (v.crew[b.id] ?? 0) < places(b));

/** One more at the mine, else at a rock. */
function mine(sim, god, s, v) {
  if ((v.jobs.miner ?? 0) * 10 >= v.adults || s.nowhere.mine > sim.tick) return false;
  const e = sim.nearest(v.town.x, v.town.z, R.gather, 'mine', (o) => fits(sim, v.town, 'miner', o)) ?? sim.nearest(v.town.x, v.town.z, R.gather, 'rock', (o) => fits(sim, v.town, 'miner', o));
  if (!e || !inInfluence(sim, god, e.x, e.z)) return false;
  s.nowhere.mine = sim.tick + 300;
  return appoint(sim, s, v, e);
}

/** Disciples for fields, sites, altar and mine; a third of the people stay free for everything else. */
export function staff(sim, god, s, v) {
  const m = mindOf(s), n = (job) => v.jobs[job] ?? 0;
  if (!v.idle.length) return false;
  const food = idiv(v.heads * PEOPLE.foodPerDay * (v.days < R.foodDays ? R.farmMore : R.farm), JOBS.farmer.perDay * 1000) + 1;
  if (n('farmer') < food) { const f = open(v, v.done.field, fieldWorkers); if (f && appoint(sim, s, v, f)) return true; }
  if (v.town.stock.ore < R.oreShort && !planned(sim, god) && mine(sim, god, s, v)) return true;
  if (v.idle.length * 4 < v.adults) return false;
  for (const b of v.sites) if (n('builder') * 1000 < v.adults * idiv(m.builders * evenOf(sim, s, 'build'), 1000) && (v.crew[b.id] ?? 0) < Math.min(crewOf(b.type), 4 + idiv(v.adults, 6))) return appoint(sim, s, v, b);
  if (n('worshipper') * 1000 < v.adults * m.pray) { const a = open(v, [...v.own.filter(wantsCharge), ...(v.done.altar ?? [])], (b) => BUILDINGS[b.type].prayers); if (a && appoint(sim, s, v, a)) return true; }
  return v.town.stock.ore < R.keep.ore + lacking(v).ore && mine(sim, god, s, v);
}

/** Too many of one kind go back to the others: set down at the centre. */
export function dismiss(sim, god, s, v) {
  const m = mindOf(s), n = (k) => v.jobs[k] ?? 0, over = (k, share) => n(k) > idiv(v.adults * share, 1000) + 2;
  const call = v.idle.length < 8 && n('soldier') * 1000 < v.adults * armyShare(sim, god, s) - 5000;
  const job = (call || !v.idle.length) && n('miner') && v.town.stock.ore > R.oreEnough ? 'miner' : call && n('worshipper') > 2 ? 'worshipper' : over('worshipper', m.pray) ? 'worshipper' : over('builder', idiv(m.builders * evenOf(sim, s, 'build'), 1000)) || (v.idle.length < 4 && n('builder') > 2) ? 'builder' : '';
  if (!job || !v.centre) return false;
  let p = null;
  for (const q of sim.all('person')) if (q.town === v.town.id && q.job === job && q.disciple && isFree(q) && !q.door) p = q;
  const at = wallOf(v.centre);
  return p ? errand(s, carry(p, at.x, at.z)) : false;
}

/** Two people become a family: he is set down beside her, away from every workplace. */
export function marry(sim, god, s, v) {
  const m = mindOf(s);
  if (planned(sim, god) || (v.jobs.breeder ?? 0) * 1000 >= v.adults * m.breed || v.beds <= v.heads || v.idle.length < 4 || s.nowhere.family > sim.tick) return false;
  s.nowhere.family = sim.tick + 250;
  for (const w of v.idle) {
    if (!w.sex || !isAdult(sim, w)) continue;
    let work = false;
    sim.grid.scan(w.x, w.z, 9 * M, undefined, (e) => { work ||= e.kind === 'tree' || e.kind === 'rock' || e.kind === 'mine'; });
    if (work || besideHouse(sim, w.x, w.z, 6 * M)) continue;
    let man = null, bd = 0;
    for (const p of v.idle) if (!p.sex) { const d = dist2(p.x, p.z, w.x, w.z); if (!man || d < bd) { man = p; bd = d; } }
    if (man) return errand(s, [{ to: man.id }, { do: { type: 'grab', target: man.id } }, { held: man.id }, { to: w.id }, { put: [w.x + 700, w.z] }]);
  }
  return false;
}

// ---------- material ----------

const beauty = (sim, t) => besideHouse(sim, t.x, t.z);
/** Trees and rocks straight to the sites that wait for them, else into the store. */
export function fetch(sim, god, s, v, spare = false) {
  const { town } = v, want = lacking(v);
  for (const res of ['ore', 'wood']) {
    // Even with full stores: what the hand brings, nobody has to carry
    const site = v.own.find((b) => { const j = jobOf(b); return j && needOf(j, res) >= 250; }), to = site ?? v.centre;
    if (!site && want[res] + (spare ? R.keep[res] : 0) <= town.stock[res]) continue;
    if (!to) return false;
    const e = res === 'ore' ? loose(sim, god, 'rock', to.x, to.z, R.gather, (o) => o.ore > 100)
      : loose(sim, god, 'tree', to.x, to.z, R.gather, (o) => o.size >= 550 && !beauty(sim, o)) ?? (v.days < 1 ? null : loose(sim, god, 'tree', to.x, to.z, R.gather, (o) => o.size >= 550));
    if (!e) continue;
    const at = wallOf(to);
    return errand(s, carry(e, at.x, at.z));
  }
  return false;
}
/** Food that lies about while the stores are low. */
export function collect(sim, god, s, v) {
  if (v.days >= R.foodDays || !v.centre) return false;
  const e = loose(sim, god, 'pile', v.town.x, v.town.z, 90 * M, (o) => o.res === 'food' && o.amount >= 80);
  if (!e) return false;
  const at = wallOf(v.centre);
  return errand(s, carry(e, at.x, at.z));
}

// ---------- beauty ----------

/** A road along the front of a new house, if possible as far as the centre. */
export function pave(sim, god, s, v) {
  for (const b of v.own) {
    if (b.site || b.road || b.type === 'field' || BUILDINGS[b.type].line || b.type === 'gate' || BUILDINGS[b.type].group === 'decor' || s.roads.includes(b.id)) continue;
    s.roads.push(b.id);
    if (s.roads.length > 200) s.roads.shift();
    const w = idiv(b.w, 2), d = idiv(b.d, 2) + 1500, at = (x, z) => { const o = rotate(x, z, b.rot); return { x: b.x + o.x, z: b.z + o.z }; };
    const a = at(0, d), c = v.centre && b !== v.centre ? wallOf(v.centre) : null, lines = [];
    if (c) lines.push([a, c]);
    lines.push([at(-w, d), at(w, d)], [at(w + 1500, -d), at(w + 1500, d)], [at(-w - 1500, -d), at(-w - 1500, d)], [at(-w, -d), at(w, -d)]);
    for (const [p, q] of lines) {
      const cmd = { type: 'road', x0: p.x, z0: p.z, x1: q.x, z1: q.z };
      if (!sim.check({ ...cmd, god })) return errand(s, [{ go: [p.x, p.z] }, { do: cmd }, { go: [q.x, q.z] }]);
    }
    return false;
  }
  return false;
}
/** A tree beside a house. */
export function plant(sim, god, s, v) {
  if (!MINDS[s.mind].trees) return false;
  const list = v.own.filter((b) => !b.site && b.type !== 'field' && !BUILDINGS[b.type].line);
  if (!list.length) return false;
  const b = list[s.n % list.length], w = idiv(b.w, 2) + 2500, d = idiv(b.d, 2) + 2500, corners = [[w, -d], [-w, -d], [w, d], [-w, d]], [cx, cz] = corners[idiv(s.n, list.length) % 4];
  let near = 0;
  sim.grid.scan(b.x, b.z, w + d, 'tree', () => { near++; });
  if (near >= R.trees) return false;
  const o = rotate(cx, cz, b.rot), x = b.x + o.x, z = b.z + o.z;
  if (!sim.terrain.inside(x, z) || sim.terrain.isWater(x, z) || !inInfluence(sim, god, x, z) || besideHouse(sim, x, z, 1700) || sim.nearest(x, z, 3500, 'tree')) return false;
  const t = loose(sim, god, 'tree', x, z, 80 * M, (e) => e.size >= 350 && !beauty(sim, e));
  return t ? errand(s, carry(t, x, z)) : false;
}
