// What people need to know about buildings, per town and per home. Pure function of the finished buildings, never saved.

import { BUILDINGS, HOME_AURA, TRADE_AURA } from '../../data/buildings.js';
import { PEOPLE as P, PERKS, ZEAL } from '../../data/people.js';
import { clamp, dist, dist2, idiv } from '../../fixed.js';
import { doorOf, isDone } from '../../town.js';

const within = (a, b, r) => dist2(a.x, a.z, b.x, b.z) <= r * r;
const auraOf = (type) => HOME_AURA[type] ?? (BUILDINGS[type].trade ? TRADE_AURA : null);
/** Value of an aura at a distance, in hundredths of a point: linear from the building to the edge. */
const fade = ([a, b], d, r) => a * 100 + idiv((b - a) * 100 * d, r);

/** Beds of a home by itself, without its neighbours. */
export const ownBeds = (b) => (BUILDINGS[b.type].beds ?? 0) * (b.storeys ?? 1);

/** Services and surroundings of a place (a home, or the centre for the homeless). */
function info(at, own, all) {
  const s = P.surround, i = { b: at, door: doorOf(at), env: 0, old: 0, beds: ownBeds(at), care: [], fun: [], faith: [], nursery: 0, harsh: 0, births: 1000 };
  const seen = new Set(), def = BUILDINGS[at.type];
  let room = 0, aura = 0, joy = 0, homes = 0;
  for (const b of own) {
    const t = BUILDINGS[b.type], a = HOME_AURA[b.type];
    if (b !== at && a?.room && within(at, b, a.r)) room += a.room;
    if (!t.r || !within(at, b, t.r)) continue;
    if (t.need) i[t.need].push(b);
    if (seen.has(b.type)) continue;
    seen.add(b.type);
    i.births += P.births[b.type] ?? 0;
    i.env += PERKS[b.type]?.mood ?? 0;
    i.old += PERKS[b.type]?.old ?? 0;
    if (b.type === 'nursery') i.nursery = 1;
    if (PERKS[b.type]?.mood < 0) i.harsh = 1;
  }
  i.beds += Math.min(room, HOME_AURA[at.type]?.ownMax ?? 0);
  for (const b of all) {
    if (b === at) continue;
    const a = auraOf(b.type), d = dist(at.x, at.z, b.x, b.z);
    if (a && d <= a.r) aura += fade(a.mood, d, a.r);
    if (d <= s.joyR) joy += s.joy[b.type] ?? 0;
    if (BUILDINGS[b.type].group === 'home' && d <= s.crowdR) homes++;
  }
  i.env += idiv(aura, 100) + Math.min(joy, s.joyMax) + Math.max(0, homes - s.crowdFrom) * s.crowd;
  if (def.slumFrom && (at.storeys ?? 1) >= def.slumFrom) i.env += s.slum;
  i.env = clamp(i.env, -s.limit, s.limit);
  return i;
}

function build(sim) {
  const towns = new Map(), homes = new Map(), all = [...sim.all('building')].filter(isDone);
  for (const t of sim.all('town')) towns.set(t.id, { own: [], homes: [], stores: [], graves: [], perks: [], centre: null, beds: 0 });
  for (const b of all) {
    const t = towns.get(b.town), def = BUILDINGS[b.type];
    if (!t) continue;
    t.own.push(b);
    if (def.beds) t.homes.push(b);
    if (def.store) t.stores.push(b);
    if (def.perk === 'graves') t.graves.push(b);
    if (PERKS[b.type]?.work || ZEAL.of[b.type]) t.perks.push(b);
    if (b.type === 'centre') t.centre = b;
  }
  for (const t of towns.values()) {
    for (const h of t.homes) { const i = info(h, t.own, all); homes.set(h.id, i); t.beds += i.beds; }
    const c = t.centre ?? t.own[0];
    t.info = c ? { ...info(c, t.own, all), env: 0, old: 0 } : null;
  }
  return { towns, homes };
}

/** How far a building of this type is felt by homes, mm */
const FELT = Math.max(P.surround.joyR, P.surround.crowdR);
/** Homes whose surroundings a further finished building would change: [{ id, delta }] in points of mood. */
export function changedHomes(sim, b) {
  const all = sim.list('building').filter(isDone), r = Math.max(FELT, auraOf(b.type)?.r ?? 0, BUILDINGS[b.type].r ?? 0), out = [];
  for (const h of all) {
    if (!BUILDINGS[h.type].beds || !within(h, b, r)) continue;
    const own = all.filter((o) => o.town === h.town), delta = info(h, h.town === b.town ? [...own, b] : own, [...all, b]).env - info(h, own, all).env;
    if (delta) out.push({ id: h.id, delta });
  }
  return out;
}

/** Rebuild when the finished buildings have changed. */
export function refresh(sim) {
  let sig = sim.count('town');
  for (const b of sim.list('building')) sig = (Math.imul(sig, 31) + b.id * 64 + (b.storeys ?? 0) * 2 + (b.site || b.vines ? 1 : 0) + b.town * 7919) | 0;
  if (sim.cache.people?.sig !== sig) sim.cache.people = { sig, ...build(sim) };
  sim.cache.people.tick = sim.tick;
  return sim.cache.people;
}
/** For other systems, which may ask before our own tick. */
const fresh = (sim) => (sim.cache.people?.tick === sim.tick ? sim.cache.people : refresh(sim));

export const townInfo = (sim, id) => fresh(sim).towns.get(id);
export const homeInfo = (sim, id) => fresh(sim).homes.get(id);
/** Surroundings that count for a person: the home, else the town centre. May be null. */
export const infoOf = (sim, p) => (p.home && homeInfo(sim, p.home)) || townInfo(sim, p.town)?.info || null;

/** Beds of a home including the room its neighbours give; storeys of a highrise count. */
export const bedsOf = (sim, home) => homeInfo(sim, home.id)?.beds ?? ownBeds(home);

/** What one building makes of the work at a place, permille: linear from its walls to the edge. kind: 'field', 'trade' or '' for all other work. */
function zealFrom(b, kind, x, z) {
  const e = ZEAL.of[b.type], at = e && ((kind && e[kind]) || e.all);
  if (!at) return 0;
  const wall = idiv(b.w + b.d, 4), d = Math.max(0, dist(b.x, b.z, x, z) - wall), r = e.r - wall;
  return d > r ? 0 : idiv((at[0] + idiv((at[1] - at[0]) * d, r)) * ZEAL.strength, 1000);
}
/** Everything around that makes work at a place faster or slower: { sum: permille within the limits, parts: [{ type, n }] }, strongest first.
 *  @param {any} [more] a building that does not stand there yet */
export function workAround(sim, town, kind, x, z, more = null) {
  const list = townInfo(sim, town)?.perks ?? [], best = new Map();
  const add = (b) => {
    // One trade does not help another
    const p = kind === 'trade' && BUILDINGS[b.type].boosts ? 0 : PERKS[b.type]?.work, n = (p && dist2(b.x, b.z, x, z) <= BUILDINGS[b.type].r * BUILDINGS[b.type].r ? p : 0) + zealFrom(b, kind, x, z);
    if (n && Math.abs(n) > Math.abs(best.get(b.type) ?? 0)) best.set(b.type, n);
  };
  for (const b of list) add(b);
  if (more) add(more);
  let sum = 0;
  for (const n of best.values()) sum += n;
  return { sum: clamp(sum, ZEAL.least, ZEAL.most), parts: [...best].map(([type, n]) => ({ type, n })).sort((a, b) => Math.abs(b.n) - Math.abs(a.n) || (a.type < b.type ? -1 : 1)) };
}
/** Kind of a place of work for ZEAL. */
export const kindOf = (b) => (b?.type === 'field' ? 'field' : BUILDINGS[b?.type]?.boosts ? 'trade' : '');
/** The same for somebody at work: fields and trades by their building, everybody else by where they are. */
export function perkWork(sim, p) {
  if (!townInfo(sim, p.town)?.perks.length) return 0;
  const b = p.place ? sim.get(p.place) : null, kind = kindOf(b), at = kind ? b : p;
  return workAround(sim, p.town, kind, at.x, at.z).sum;
}
