// Impress of towns, repetition, place, preview (docs/SPIELREGELN.md, section 7). Saved: town id → { total, parts, trees }; measured
// once a second. Buildings remember what stays with them for good: place (bonus of the spot) and road: 1 (once connected).

import { BUILDINGS, SAME_MIN, impressBy } from '../data/buildings.js';
import { IMPRESS as I } from '../data/impress.js';
import { DAY, M, TRIG, clamp, icos, idiv, isin } from '../fixed.js';
import { onRoad } from '../nav.js';
import { isAdult, isDone } from '../town.js';
import { edgeDist, placeOn } from '../work/shape.js';
import { maxHp } from '../work/sites.js';
import { homeInfo, townInfo } from './people/cache.js';
import { deed, inCampaign } from './alignment.js';
import { sheltered } from './ring.js';

/** Bonus of a spot: height, over the surroundings, view of the water; less than nothing in hollows. */
export function placeAt(sim, type, x, z) {
  if (I.plain.includes(type)) return 0;
  const p = I.place, land = sim.terrain, h = land.heightAt(x, z);
  let around = 0, wet = 0, n = 0;
  for (const r of p.rings) for (let a = 0; a < 4096; a += 512, n++) {
    const y = land.heightAt(x + idiv(isin(a) * r, TRIG), z + idiv(icos(a) * r, TRIG));
    around += Math.max(0, y);
    if (y < 0) wet++;
  }
  const height = idiv(clamp(h, 0, p.height[0]) * p.height[1], p.height[0]);
  const over = idiv(clamp(h - idiv(around, n), -p.over[0], p.over[0]) * p.over[1], p.over[0]);
  const all = clamp(height + over + idiv(Math.min(n, wet * 2) * p.view, n), p.min, p.max);
  return idiv(all * (p.share[BUILDINGS[type].group] ?? 1000), 1000) + 0;
}

const wantsRoad = (type) => !I.plain.includes(type) && !I.noRoad.includes(BUILDINGS[type].group);
/** Does a road lead past the walls? */
function hasRoad(sim, b) {
  const r = I.roadReach, X = idiv(b.w, 2), Z = idiv(b.d, 2);
  for (const e of [idiv(r, 2), r]) {
    for (let x = -X; x <= X; x += M) for (const z of [-Z - e, Z + e]) { const p = placeOn(b, x, z); if (onRoad(sim, p.x, p.z)) return true; }
    for (let z = -Z; z <= Z; z += M) for (const x of [-X - e, X + e]) { const p = placeOn(b, x, z); if (onRoad(sim, p.x, p.z)) return true; }
  }
  return false;
}
function treesAt(sim, b, seen) {
  if (BUILDINGS[b.type].line) return;
  sim.grid.scan(b.x, b.z, idiv(b.w + b.d, 2) + I.treeReach, 'tree', (t) => { if (!t.uprooted && !t.fly && t.heldBy === undefined && t.size >= I.treeSize && edgeDist(b, t.x, t.z) <= I.treeReach) seen.add(t.id); });
}

/** Share of the n-th equal building (from 0), permille */
function repeated(type, n) { let f = 1000; for (; n > 0 && f > SAME_MIN; n--) f = Math.max(SAME_MIN, idiv(f * BUILDINGS[type].same, 1000)); return f; }

/** What the name of a god adds to each of his towns: good impresses, evil does not. */
export const fameOf = (sim, god) => { const a = sim.gods[god]?.alignment ?? 0; return idiv(a * (a < 0 && inCampaign(sim) ? I.infamy : I.fame), 10) + 0; };
const sum = (parts) => { let n = 0; for (const k in parts) if (k !== 'fame') n += parts[k]; return Math.max(0, n); };
/** Impress of a town without the name of its god: what it is by itself. */
export const bareOf = (sim, town) => sum(impressOf(sim, town).parts);

/** @param {any[]} own finished buildings in order of ids */
function measure(sim, town, own, homeless, trees) {
  const kinds = {}, parts = { buildings: 0, place: 0, roads: 0, trees: trees * I.tree, people: 0, homeless: homeless ? homeless * I.homeless : 0, wall: 0, fame: fameOf(sim, town.god) };
  for (const b of own) {
    const n = kinds[b.type] = (kinds[b.type] ?? 0) + 1, whole = maxHp(b), hp = Math.min(b.hp, whole);
    const base = idiv(impressBy(b.type, b.w, b.d) * (b.storeys ?? 1) * repeated(b.type, n - 1), 1000);
    parts.buildings += idiv(base * hp, whole);
    parts.place += idiv((b.place ?? placeAt(sim, b.type, b.x, b.z)) * hp, whole) + 0;
    if (b.road) parts.roads += I.road;
  }
  parts.people = (townInfo(sim, town.id)?.beds ?? 0) * I.perPlace;
  if (sheltered(sim, town, own)) parts.wall = idiv(sum(parts) * I.wall, 1000);
  return { total: Math.max(0, sum(parts) + parts.fame), parts, trees };
}

const groups = (sim) => { const own = new Map(); for (const t of sim.list('town')) own.set(t.id, []); for (const b of sim.list('building')) if (isDone(b)) own.get(b.town)?.push(b); return own; };

function measureAll(sim, count) {
  const s = sim.sys.impress, own = groups(sim), homeless = {}, now = {}, roads = sim.sys.nav.roads.length > 0;
  // A building without a road asks again only when there are new ones
  const asked = (sim.cache.roadless ??= new WeakMap()), paved = sim.cache.nav?.roadVersion ?? -1;
  for (const p of sim.list('person')) if (!p.home && p.needs && isAdult(sim, p)) homeless[p.town] = (homeless[p.town] ?? 0) + 1;
  for (const t of sim.all('town')) {
    const list = own.get(t.id);
    let trees = s[t.id]?.trees ?? -1;
    if (count || trees < 0) { const seen = new Set(); for (const b of list) treesAt(sim, b, seen); trees = seen.size; }
    for (const b of list) {
      b.place ??= placeAt(sim, b.type, b.x, b.z);
      if (roads && !b.road && wantsRoad(b.type) && asked.get(b) !== paved) { asked.set(b, paved); if (hasRoad(sim, b)) b.road = 1; }
    }
    now[t.id] = measure(sim, t, list, homeless[t.id] ?? 0, trees);
  }
  sim.sys.impress = now;
}

/** Once a day: is it good to live there? */
function character(sim) {
  const c = I.character;
  for (const t of sim.all('town')) {
    const homes = townInfo(sim, t.id)?.homes ?? [];
    if (t.god < 0 || homes.length < c.homes) continue;
    let sum = 0;
    for (const b of homes) sum += homeInfo(sim, b.id).env;
    const env = idiv(sum, homes.length);
    if (env >= c.spacious) deed(sim, t.god, 'spacious'); else if (env <= c.slum) deed(sim, t.god, 'slum');
  }
}

export default {
  id: 'impress',
  init: () => ({}),
  load(sim) { sim.sys.impress ??= {}; },
  tick(sim) {
    if (sim.tick % I.every === 0) measureAll(sim, sim.tick % I.treesEvery === 0);
    if (sim.tick % DAY === 0) character(sim);
  },
};

/** Impress of a town (id or entity) in points: { total, parts: { buildings, place, roads, trees, people, homeless, wall, fame } }, at most a second old. */
export function impressOf(sim, town) {
  const t = typeof town === 'number' ? sim.get(town) : town;
  if (!t) return { total: 0, parts: {} };
  const known = sim.sys.impress[t.id];
  if (known) return known;
  let homeless = 0;
  for (const p of sim.all('person')) if (p.town === t.id && !p.home && p.needs && isAdult(sim, p)) homeless++;
  const list = groups(sim).get(t.id) ?? [], seen = new Set();
  for (const b of list) treesAt(sim, b, seen);
  return measure(sim, t, list, homeless, seen.size);
}

/** What a building would add here: { base (repetition included), place, road, trees }. */
export function previewImpress(sim, god, type, x, z, rot = 0, w = BUILDINGS[type]?.w, d = BUILDINGS[type]?.d) {
  const def = BUILDINGS[type];
  if (!def) return { base: 0, place: 0, road: 0, trees: 0 };
  let town = null, bd = 0, n = 0;
  for (const t of sim.all('town')) if (t.god === god) { const d = (t.x - x) * (t.x - x) + (t.z - z) * (t.z - z); if (!town || d < bd) { town = t; bd = d; } }
  if (town) for (const b of sim.all('building')) if (b.town === town.id && b.type === type) n++;
  const b = { type, x, z, rot, w, d }, seen = new Set();
  treesAt(sim, b, seen);
  // Trees on the spot itself will be felled
  for (const id of [...seen]) { const t = sim.get(id); if (edgeDist(b, t.x, t.z) <= 600) seen.delete(id); }
  return { base: idiv(impressBy(type, w, d) * repeated(type, n), 1000), place: placeAt(sim, type, x, z), road: wantsRoad(type) && hasRoad(sim, b) ? I.road : 0, trees: seen.size * I.tree };
}
