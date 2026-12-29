// Foreign towns, thresholds, favour and fear, waiting groups, deserted towns (docs/SPIELREGELN.md, section 7; docs/KAMPAGNE.md, section 5).
//
// town.favour[god], town.fear[god]: permille. Saved in sim.sys.convert: towns: town → { n: people, god: who won the last ones, by:
// whose violence killed the last ones, −1 nobody }, day: '<favour|fear> <town> <god>' → gained today, sums: '<food|healed> <town> <god>'
// → not yet rewarded, seen: key → tick until which it does not count again, taken: person → [town, god, x, z] while carried off,
// loads: pile of food → god who threw it.
// A group also has to: [x, z] where it waits, hunted: 1 soldiers have killed some of them, next: tick of the next death, refused?: 1, tale?: 1 its story judges what is done with it. Its people
// have town 0 and the act 'march' or 'wait'. goods: { food, wood, ore } from the stores of their town. Figures of the story (person.named) never leave and do not keep a town alive.

import { GRIEF } from '../data/army.js';
import { PEOPLE } from '../data/people.js';
import { WORK } from '../data/resources.js';
import { BUILDINGS } from '../data/buildings.js';
import { DEEDS } from '../data/creature.js';
import { CONVERT as C, FEELING as F } from '../data/impress.js';
import { DAY, M, TRIG, dist, dist2, heading, icos, idiv, isin, toward } from '../fixed.js';
import { reachable, walkTo, walkable } from '../nav.js';
import { allied, stanceOf } from '../relations.js';
import { ageOf, deposit, isDone, isFree } from '../town.js';
import { edgeDist } from '../work/shape.js';
import { touch } from '../work/sites.js';
import { deed } from './alignment.js';
import { dissolve } from './army/muster.js';
import { menOf } from './army/roster.js';
import { bareOf, fameOf } from './impress.js';
import { inInfluence } from './influence.js';
import { addPile } from './flora.js';
import { hurt, leaveTown } from './people/life.js';

const townOfId = (sim, town) => (typeof town === 'number' ? sim.get(town) : town);

// ---------- threshold ----------

/** Favour of a town for a god, permille 0 … 1000. */
export const favourOf = (sim, town, god) => townOfId(sim, town)?.favour?.[god] ?? 0;
/** Fear of a town of a god, permille 0 … 1000. */
export const fearOf = (sim, town, god) => townOfId(sim, town)?.fear?.[god] ?? 0;
/** What lowers the threshold now, permille of it: only the larger one counts. @returns {{ help: number, joy: number, fear: number }} */
export function aweOf(sim, town, god) {
  const good = favourOf(sim, town, god), bad = fearOf(sim, town, god), help = idiv(good * F.most, 1000), fear = idiv(bad * F.mostFear, 1000);
  return { help: help >= fear ? help : 0, joy: 0, fear: fear > help ? fear : 0 };
}
/** Share of threshold and garrison a town keeps towards a god, permille: less if its own god is a friend or vassal (R7). */
export const alliedShare = (sim, town, god) => (town.god >= 0 && town.god !== god && ['friend', 'vassal'].includes(stanceOf(sim, god, town.god)) ? C.allied : 1000);

/** Threshold as seen from one town of the god (null: from no distance). */
function threshold(sim, town, god, from) {
  const own = town.god >= 0 && !town.threshold ? idiv(bareOf(sim, town) * C.own, 1000) : 0, base = Math.max(town.threshold ?? C.threshold, own);
  const far = from ? idiv(Math.max(0, dist(town.x, town.z, from.x, from.z) - C.from), C.step) * C.perStep : 0, a = aweOf(sim, town, god);
  return idiv(idiv(base * alliedShare(sim, town, god), 1000) * Math.max(100, 1000 + far + (town.threat ?? 0) - a.help - a.fear), 1000);
}

/**
 * The strongest claim of a god on a foreign town: { threshold, impress, ratio (permille; above 1000 people leave), from: town id or 0 }.
 * One town of the god counts fully, each other one half (R6); his name counts once.
 */
export function claimOf(sim, town, god) {
  const t = townOfId(sim, town), own = [];
  let best = null, sum = 0;
  if (t) for (const o of sim.all('town')) if (o.god === god && o !== t) { const n = bareOf(sim, o); own.push([o, n]); sum += n; }
  for (const [o, n] of own) {
    const need = threshold(sim, t, god, o), impress = Math.max(0, n + idiv((sum - n) * C.further, 1000) + fameOf(sim, god)), ratio = idiv(impress * 1000, Math.max(1, need));
    if (!best || ratio > best.ratio) best = { threshold: need, impress, ratio, from: o.id };
  }
  return best ?? { threshold: t ? threshold(sim, t, god, null) : 0, impress: 0, ratio: 0, from: 0 };
}
/** Threshold of a foreign town for a god, distance and refusals included. */
export function thresholdOf(sim, town, god) { return claimOf(sim, town, god).threshold; }

// ---------- favour and fear ----------

function feel(sim, kind, town, god, amount, why) {
  const t = townOfId(sim, town), s = sim.sys.convert, key = `${kind} ${t?.id} ${god}`;
  if (t?.kind !== 'town' || !sim.gods[god] || t.god === god || t.ruin || !(amount > 0) || allied(sim, god, t.god)) return 0;
  const was = t[kind]?.[god] ?? 0, n = Math.min(Math.trunc(amount), F.perDay - (s.day[key] ?? 0), 1000 - was);
  if (n <= 0) return 0;
  (t[kind] ??= {})[god] = was + n;
  s.day[key] = (s.day[key] ?? 0) + n;
  sim.emit(kind, { town: t.id, god, n, why, x: t.x, z: t.z });
  return n;
}
/** A foreign town likes a god better. @param {number} n permille @param {string} [why] @returns {number} what counted within the limit of the day */
export const addFavour = (sim, town, god, n, why = 'story') => feel(sim, 'favour', town, god, n, why);
/** … or fears it more. */
export const addFear = (sim, town, god, n, why = 'story') => feel(sim, 'fear', town, god, n, why);

function fade(sim) {
  for (const t of sim.all('town')) for (const kind of ['favour', 'fear']) if (t[kind]) {
    for (const god in t[kind]) if (--t[kind][god] <= 0) delete t[kind][god];
    if (!Object.keys(t[kind]).length) delete t[kind];
  }
}
/** Has this not happened for a while? */
function anew(sim, key, ticks) {
  const { seen } = sim.sys.convert;
  if (seen[key] > sim.tick) return false;
  seen[key] = sim.tick + ticks;
  return true;
}
/** Collect until there is enough for a reward. */
function collect(sim, what, town, god, n) {
  const { sums } = sim.sys.convert, key = `${what} ${town.id} ${god}`, all = (sums[key] ?? 0) + n, { per, n: gain } = F[what], times = idiv(all, per);
  if (all - times * per) sums[key] = all - times * per; else delete sums[key];
  if (times) addFavour(sim, town, god, times * gain, what);
}

/** Closest foreign town that sees what happens at a place. */
function witness(sim, god, x, z, r = F.r) {
  let best = null, bd = r * r;
  for (const t of sim.all('town')) if (t.god !== god && !t.ruin && !allied(sim, god, t.god)) { const d = dist2(x, z, t.x, t.z); if (d <= bd) { best = t; bd = d; } }
  return best;
}
/** Food for the stores of a foreign town. @returns {number} what was taken */
function feed(sim, god, amount, x, z) {
  let left = amount;
  for (const b of sim.near(x, z, 40 * M, 'building')) {
    const t = sim.get(b.town);
    if (!left || !t || t.god === god || t.ruin || !isDone(b) || !BUILDINGS[b.type].store || edgeDist(b, x, z) > WORK.pourReach) continue;
    const n = deposit(sim, t, 'food', left);
    left -= n;
    if (n) collect(sim, 'food', t, god, n);
  }
  return amount - left;
}
/** Whose rain put out a fire at this place? */
function rainOver(sim, x, z) {
  for (const m of sim.all('miracle')) if (m.type === 'water' && !m.air && dist2(m.x, m.z, x, z) <= (m.r + 20 * M) * (m.r + 20 * M)) return m.god;
  return -1;
}

const CRUEL = /^attack|^steal|person$/;
let show = 0;
const HEED = {
  // The creature reports its show right before the deed
  awe(sim, e) { show = e.amount; },
  creatureDeed(sim, e) {
    const cruel = CRUEL.test(e.deed), good = e.deed.startsWith('help.') && DEEDS[e.deed], n = e.deed === 'dance' ? F.dance : show ? Math.max(1, idiv(show * F.show, 100)) : good ? F.help : 0;
    show = 0;
    if (n) (cruel ? addFear : addFavour)(sim, witness(sim, e.god, e.x, e.z), e.god, n, 'creature');
  },
  died(sim, e) {
    // Told once: soldiers are after people on their way
    if (!e.town && e.cause === 'slain') for (const g of sim.all('group')) if (!g.hunted && g.people.includes(e.id)) { g.hunted = 1; sim.emit('groupHunted', { id: g.id, god: g.god, by: e.by, x: e.x, z: e.z }); }
    const last = sim.sys.convert.towns[e.town];
    if (!last) return;
    last.by = e.by;
    if (e.by >= 0 && sim.get(e.town)?.god !== e.by) { addFear(sim, e.town, e.by, F.killed, 'killed'); last.god = -1; }
  },
  damaged(sim, e) { if (e.by >= 0 && sim.get(e.town)?.god !== e.by && anew(sim, `house ${e.id}`, F.again)) addFear(sim, e.town, e.by, F.damaged, 'damaged'); },
  impact(sim, e) {
    if (!(e.god >= 0) || sim.get(e.id)?.kind !== 'rock') return;
    const t = witness(sim, e.god, e.x, e.z, F.rock.r);
    if (t && anew(sim, `rock ${e.id}`, F.again)) addFear(sim, t, e.god, F.rock.n, 'rock');
  },
  healed(sim, e) {
    const p = sim.get(e.id), t = p?.kind === 'person' ? sim.get(p.town) : null;
    if (t && t.god !== e.god && anew(sim, `healed ${e.id}`, F.healed.again)) collect(sim, 'healed', t, e.god, 1);
  },
  fireOut(sim, e) {
    const god = e.quenched ? rainOver(sim, e.x, e.z) : -1;
    // Nobody is thanked for his own fire
    if (god >= 0 && god !== e.god) addFavour(sim, witness(sim, god, e.x, e.z), god, F.fireOut, 'fire');
  },
  thrown(sim, e) {
    const b = sim.get(e.id);
    if (b?.kind === 'pile' && b.res === 'food') sim.sys.convert.loads[b.id] = e.god;
    HEED.grabbed(sim, e);
  },
  grabbed(sim, e) {
    const p = sim.get(e.id), t = p?.kind === 'person' && !p.named ? sim.get(p.town) : null;
    if (t && t.god !== e.god) sim.sys.convert.taken[p.id] ??= [t.id, e.god, e.x, e.z];
  },
  setDown(sim, e) { HEED.rest(sim, e); },
  rest(sim, e) {
    const { taken, loads } = sim.sys.convert, from = taken[e.id], b = sim.get(e.id), god = e.god ?? loads[e.id];
    if (from) {
      delete taken[e.id];
      if (dist2(e.x, e.z, from[2], from[3]) >= F.taken.way * F.taken.way) addFear(sim, from[0], from[1], F.taken.n, 'taken');
    }
    // Food thrown or set down before the doors of a foreign store
    delete loads[e.id];
    if (b?.kind !== 'pile' || b.res !== 'food' || !(god >= 0)) return;
    b.amount -= feed(sim, god, b.amount, b.x, b.z);
    if (b.amount <= 0) sim.remove(b);
  },
};
function heed(sim) {
  const n = sim.events.length;
  show = 0;
  for (let i = 0; i < n; i++) { const e = sim.events[i]; if (Object.hasOwn(HEED, e.type)) HEED[e.type](sim, e); }
  if (sim.tick % F.soldier.every === 0) for (const c of sim.all('creature')) if (c.role === 'fight' && c.act !== 'faint') addFear(sim, witness(sim, c.god, c.x, c.z), c.god, F.soldier.n, 'soldier');
}
/** Forget what no longer matters. */
function tidy(sim) {
  const s = sim.sys.convert, gone = (key) => !sim.get(Number(key.split(' ')[1]));
  for (const k in s.seen) if (s.seen[k] <= sim.tick) delete s.seen[k];
  for (const list of [s.taken, s.loads]) for (const id in list) if (!sim.get(Number(id))) delete list[id];
  for (const k in s.sums) if (gone(k)) delete s.sums[k];
}

// ---------- groups ----------

/** Free ground at or around a place that can be reached from another. */
function freeSpot(sim, at, from) {
  for (let r = 0; r <= 24 * M; r += 4 * M) for (let k = 0; k < (r ? 8 : 1); k++) {
    const x = at.x + idiv(isin(k * 512) * r, TRIG) + 0, z = at.z + idiv(icos(k * 512) * r, TRIG) + 0;
    if (walkable(sim, x, z) && reachable(sim, from.x, from.z, x, z)) return { x, z };
  }
  return null;
}
/** Where a group waits: just outside the border on the way to the town; on ruled ground a little way out of the village. */
function borderSpot(sim, town, god, to) {
  const all = dist(town.x, town.z, to.x, to.z);
  let d = 0;
  while (d < all && !inInfluence(sim, god, toward(town, to, d).x, toward(town, to, d).z)) d += 2 * M;
  return toward(town, to, d ? Math.max(0, d - C.before) : Math.min(C.inside, idiv(all, 2)));
}

/** Whole households leave, the homeless first. */
function chooseLeavers(sim, folk, n) {
  const homes = [...new Set(folk.map((p) => p.home))].sort((a, b) => a - b), from = homes.length ? sim.rng.int(homes.length) : 0;
  const order = [...homes.slice(from), ...homes.slice(0, from)].sort((a, b) => (a ? 1 : 0) - (b ? 1 : 0));
  return order.flatMap((h) => folk.filter((p) => p.home === h)).slice(0, n);
}

function setOut(sim, town, god, claim, folk) {
  const n = folk.length <= C.rest ? folk.length : Math.min(folk.length, Math.max(C.least, idiv(folk.length * Math.min(C.most, idiv(C.share * claim.ratio, 1000)), 1000)));
  const free = folk.filter((p) => isFree(p) && !p.platoon), first = chooseLeavers(sim, free, n);
  // Whoever the creature of this god has spared needs no more persuading: he comes along on top, the longest waiting first. Not all at once, the others follow with the next groups
  const more = free.filter((p) => p.spared > sim.tick && p.sparedBy === god && !first.includes(p)).sort((a, b) => a.spared - b.spared || a.id - b.id);
  sendOff(sim, town, god, claim, [...first, ...more.slice(0, Math.min(first.length, C.spared))], folk.length);
}
/** Nobody is left to protect: the smallest platoon lays down its arms and leaves as well, with all the children. */
function giveUp(sim, town, god, claim) {
  // Not in the middle of a fight
  for (const o of sim.all('platoon')) if (o.town === town.id && o.busy) return;
  const q = [...sim.all('platoon')].filter((o) => o.town === town.id).sort((a, b) => menOf(sim, a).length - menOf(sim, b).length || a.id - b.id)[0];
  if (!q) return;
  const all = [...sim.all('person')].filter((p) => p.town === town.id && !p.named), men = all.filter((p) => p.platoon === q.id || !p.platoon);
  dissolve(sim, q, 'surrender');
  sendOff(sim, town, god, claim, men.filter(isFree), all.length);
}
/** Their share of the stores: nobody moves with empty hands. */
function pack(town, n, all) {
  const goods = {};
  for (const res of ['food', 'wood', 'ore']) { const k = idiv(idiv((town.stock?.[res] ?? 0) * Math.min(n, all), Math.max(1, all)) * C.goods, 1000); if (k > 0) { goods[res] = k; town.stock[res] -= k; } }
  return goods;
}
/** @param {number} all people of the town before they left */
function sendOff(sim, town, god, claim, people, all) {
  const first = people[0];
  if (!first) return;
  const to = freeSpot(sim, borderSpot(sim, town, god, sim.get(claim.from)), first) ?? { x: first.x, z: first.z };
  for (const p of people) leaveTown(sim, p, 0);
  const g = sim.add({ kind: 'group', x: first.x, z: first.z, rot: 0, town: town.id, god, people: people.map((p) => p.id), since: 0, to: [to.x, to.z], next: 0, goods: pack(town, people.length, all) });
  sim.sys.convert.towns[town.id].god = god;
  sim.emit('groupComes', { id: g.id, town: town.id, god, n: people.length, x: g.x, z: g.z });
}

/** Keep somebody on the way or at the flag; meals, sleep and flight are their own business. */
function lead(sim, g, p, k) {
  if (!isFree(p) || ['eat', 'sleep', 'flee', 'down', 'held'].includes(p.act)) return;
  const a = k * 1130, r = k ? 1200 + 250 * k : 0, near = dist2(p.x, p.z, g.to[0], g.to[1]) <= (C.near + r) * (C.near + r);
  if (near && !p.path) {
    if (p.act !== 'wait') { Object.assign(p, { act: 'wait', step: 1, aim: 0 }); p.rot = heading(g.x - p.x, g.z - p.z); }
    p.anim = !g.refused && (sim.tick + p.id * 70) % 300 < 60 ? 'wave' : 'stand';
    p.until = sim.tick + 1000;
    return;
  }
  if (p.act === 'march' ? p.path : p.act === 'wait' && p.until > sim.tick && !near) return;
  let x = g.to[0] + idiv(isin(a) * r, TRIG) + 0, z = g.to[1] + idiv(icos(a) * r, TRIG) + 0;
  if (!walkable(sim, x, z)) [x, z] = g.to;
  const ok = walkTo(sim, p, x, z, { near: M }) && p.path;
  // Without a way they stay and try again after a while
  Object.assign(p, ok ? { act: 'march', anim: 'walk', step: 0, aim: 0, until: sim.tick + 1000 } : { act: 'wait', anim: 'stand', step: 1, aim: 0, until: sim.tick + 100 });
}

function tend(sim, g) {
  const people = g.people.map((id) => sim.get(id)).filter((p) => p?.kind === 'person' && p.town === 0);
  if (people.length !== g.people.length) g.people = people.map((p) => p.id);
  if (!people.length) {
    // What they carried is left lying
    for (const res in g.goods) addPile(sim, g.x, g.z, res, g.goods[res]);
    sim.remove(g); sim.emit(g.refused || g.dead ? 'groupDies' : 'groupGone', { id: g.id, god: g.god, town: g.town, x: g.x, z: g.z });
    return;
  }
  people.forEach((p, k) => lead(sim, g, p, k));
  // The flag goes with the first of them
  const head = people.find(isFree);
  if (head && (head.x !== g.x || head.z !== g.z)) { g.rot = heading(head.x - g.x, head.z - g.z); sim.move(g, head.x, head.z); }
  if (!g.since && head?.act === 'wait') {
    g.since = sim.tick;
    if (!g.next) g.next = sim.tick + C.patience;
    sim.emit('groupWaits', { id: g.id, town: g.town, god: g.god, n: people.length, x: g.x, z: g.z });
  }
  if (!g.next || sim.tick < g.next) return;
  g.next = sim.tick + C.dying;
  if (!g.refused && !g.dead && !g.tale) deed(sim, g.god, 'groupStarved');
  g.dead = (g.dead ?? 0) + 1;
  const p = people.findLast(isFree);
  if (p) hurt(sim, p, p.hp, 'waiting');
}

const groupError = (sim, { target, god }) => {
  const g = sim.get(target);
  if (g?.kind !== 'group' || g.god !== god || g.refused) return 'err.group.gone';
  return null;
};
/** Town of the god closest to a place. */
function homeFor(sim, god, x, z) {
  let best = null, bd = 0;
  for (const t of sim.all('town')) if (t.god === god) { const d = dist2(x, z, t.x, t.z); if (!best || d < bd) { best = t; bd = d; } }
  return best;
}

// ---------- towns ----------

/** The last have gone: a village vanishes, a town stays as a ruin that belongs to nobody. */
function desert(sim, town, last) {
  const village = town.village ? 1 : 0, was = town.god;
  sim.emit('townEmpty', { town: town.id, name: town.name, village, was, god: last.god, x: town.x, z: town.z });
  if (last.god < 0 && last.by >= 0 && was < 0) deed(sim, last.by, 'villageRuined');
  delete town.favour; delete town.fear;
  if (village) {
    for (const b of [...sim.all('building')]) if (b.town === town.id) sim.remove(b);
    // Figures of the story stay on the meadow, at home nowhere
    for (const p of sim.all('person')) if (p.town === town.id) Object.assign(p, { town: 0, home: 0, job: '', disciple: 0, place: 0, goal: 0 });
    sim.remove(town);
    touch(sim);
  } else { town.god = -1; town.ruin = 1; }
}

/** A town belongs to its conqueror (army.js): what it thought of the gods is over, from now on it resists with its own impress. */
export function townTaken(sim, town, god) {
  const s = sim.sys.convert;
  town.god = god;
  town.grief = sim.tick + GRIEF.ticks;
  for (const k of ['threshold', 'threat', 'ruin', 'village', 'favour', 'fear']) delete town[k];
  if (s.towns[town.id]) Object.assign(s.towns[town.id], { god: -1, by: -1 });
}

/** Somebody left a town for a god without a flag: should it be the last one, the town is his success. */
export function won(sim, town, god) { const last = sim.sys.convert.towns[town.id]; if (last) last.god = god; }

function tendTowns(sim) {
  const folk = new Map(), s = sim.sys.convert;
  for (const t of sim.all('town')) folk.set(t.id, []);
  for (const p of sim.all('person')) if (!p.named) folk.get(p.town)?.push(p);
  for (const id in s.towns) if (!folk.has(Number(id))) delete s.towns[id];
  for (const [id, list] of folk) {
    const town = sim.get(id), last = (s.towns[id] ??= { n: 0, god: -1, by: -1 });
    if (list.length) { last.n = list.length; delete town.ruin; } else if (last.n) { last.n = 0; desert(sim, town, last); continue; }
    // Soldiers go on having children; those alone keep no town
    const alone = list.some((p) => p.platoon) && list.every((p) => p.platoon || ageOf(sim, p) < PEOPLE.adultAt);
    if (!list.length || (sim.tick + id * 37 * C.look) % (alone ? C.giveUp : C.every)) continue;
    let best = null, winner = -1;
    for (const { id: god } of sim.gods) if (god !== town.god && !allied(sim, god, town.god)) { const c = claimOf(sim, town, god); if (c.ratio > (best?.ratio ?? 1000)) { best = c; winner = god; } }
    if (best) { if (alone) giveUp(sim, town, winner, best); else setOut(sim, town, winner, best, list); }
  }
}

const fresh = () => ({ towns: {}, day: {}, sums: {}, seen: {}, taken: {}, loads: {} });

export default {
  id: 'convert',
  init: fresh,
  load(sim) { sim.sys.convert = { ...fresh(), ...sim.sys.convert }; },
  /** The hand pours food into the stores of a foreign town */
  pour: (sim, god, res, amount, x, z) => (res === 'food' ? feed(sim, god, amount, x, z) : 0),
  commands: {
    /** Take a waiting group in { target } */
    accept: {
      check: (sim, cmd) => groupError(sim, cmd) ?? (homeFor(sim, cmd.god, 0, 0) ? null : 'err.build.town'),
      run(sim, { target, god }) {
        const g = sim.get(target), town = homeFor(sim, god, g.x, g.z);
        let n = 0;
        for (const id of g.people) { const p = sim.get(id); if (p?.kind === 'person' && p.town === 0) { leaveTown(sim, p, town.id); n++; } }
        const goods = {};
        for (const res in g.goods) { const k = deposit(sim, town, res, g.goods[res]); if (k) goods[res] = k; if (g.goods[res] > k) addPile(sim, g.x, g.z, res, g.goods[res] - k); }
        sim.remove(g);
        sim.emit('groupJoins', { id: g.id, god, town: town.id, from: g.town, n, goods, x: g.x, z: g.z });
        if (!g.dead && !g.tale && (!g.since || sim.tick - g.since <= C.fast)) deed(sim, god, 'groupFast');
      },
    },
    /** Send it away { target } */
    decline: {
      check: groupError,
      run(sim, { target, god }) {
        const g = sim.get(target), from = sim.get(g.town), own = homeFor(sim, god, g.x, g.z);
        if (from?.kind === 'town') from.threat = (from.threat ?? 0) + C.refusal;
        g.refused = 1;
        g.next = sim.tick + C.dying;
        const away = own ? toward(own, g, dist(own.x, own.z, g.x, g.z) + C.away) : g, to = sim.terrain.inside(away.x, away.z) ? freeSpot(sim, away, g) : null;
        if (to) g.to = [to.x, to.z];
        for (const id of g.people) { const p = sim.get(id); if (p?.act === 'wait') p.until = sim.tick; }
        sim.emit('groupRefused', { id: g.id, god, town: g.town, n: g.people.length, x: g.x, z: g.z });
        if (!g.tale) deed(sim, god, 'groupRefused');
      },
    },
  },
  tick(sim) {
    heed(sim);
    if (sim.tick % C.look === 0) tendTowns(sim);
    for (const g of sim.all('group')) if ((sim.tick + g.id) % C.look === 0) tend(sim, g);
    if (sim.tick % idiv(DAY, F.fadePerDay) === 0) { fade(sim); tidy(sim); }
    if (sim.tick % DAY === 0) sim.sys.convert.day = {};
  },
};
