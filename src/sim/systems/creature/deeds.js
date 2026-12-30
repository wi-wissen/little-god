// How the deeds of DEEDS are done. A deed consists of legs: walk somewhere, act there for a while, then the next leg.
//
// { kinds: where to look (entity kinds), fits(sim, c, e): is this a target?, will?(sim, c, e): would it do this
//   unasked (without an order)?, pull?(sim, c, e): attraction in permille (default 1000),
//   seek?(sim, c): own search → { target } | { x, z } | null, start?(sim, c, e): first leg,
//   during?(sim, c, e, t): every tick while acting; true = done early, act?(sim, c, e): end of a leg → next leg or null }
// A leg: { target } or { x, z } or neither (on the spot), plus do, near, anim, ticks, slow; c.leg keeps it, with main = first target and n.

import { harm, livingTree } from '../miracles/harm.js';
import { isHidden } from '../../data/trifles.js';
import { CREATURE as C, DEEDS, MAGIC, CHARACTER, PROTECT, TOYS, TRUST, VICE } from '../../data/creature.js';
import { BUILDINGS, fieldWorkers, workOf } from '../../data/buildings.js';
import { PEOPLE } from '../../data/people.js';
import { NATURE, woodOf } from '../../data/nature.js';
import { M, TRIG, TURN, clamp, dist, dist2, heading, icos, idiv, isin } from '../../fixed.js';
import { SIZE } from '../../terrain.js';
import { walkable, reachable } from '../../nav.js';
import { PHYSICS } from '../../data/hand.js';
import { ageOf, capacity, deposit, doorOf, isDone, townOf } from '../../town.js';
import { launch, groundOf } from '../physics.js';
import { addPile, isRooted, waterTrees } from '../flora.js';
import * as army from '../army.js';
import { isVassal, provoke } from '../army/roster.js';
import * as build from '../build.js';
import * as people from '../people.js';
import { yieldTo } from '../army/muster.js';
import { startDuel } from '../duel/ring.js';
import { allied, hostile, peaceLeft } from '../../relations.js';
import { cast } from '../miracles.js';
import { addWork, isDamaged, maxHp as maxHpOf, jobOf, needOf, openRepair, workLimit as jobLimit } from '../../work/sites.js';
import { GRIEF } from '../../data/army.js';
import { byForce, bySize, feed, heightOf, isDeadly, isFight, isNight, isPeaceful, letGo, maxHp, phase, skill, spin, strength, take, spares, sway, train, trust, turn } from './body.js';
import { handNear } from './bond.js';
import { homeFirst, natureOf, viceStep } from './vices.js';

const free = (e) => e.heldBy === undefined && !e.fly && !isHidden(e);
const pileOf = (res) => (sim, c, e) => e.kind === 'pile' && e.res === res && free(e);
/** A rock it may play with, throw or eat; those of a story are no toys: moving them is the answer to a quest, and that is up to its god */
const isRock = (e) => e.kind === 'rock' && free(e) && !e.named && !e.noToy;
const isPerson = (sim, c, e) => e.kind === 'person' && (e.offered ? e.heldBy === undefined && !e.fly : free(e) && !e.door && !e.named); // not asleep indoors, nobody of the story unless its god is asked for it (lands/fjell)
const townOfThing = (sim, e) => sim.get(e.town);
const isOwn = (sim, c, e) => townOfThing(sim, e)?.god === c.god;
/** God of a person, soldier, engine or creature. */
const godOf = (sim, e) => (e.platoon ? sim.get(e.platoon)?.god : undefined) ?? (e.town ? townOfThing(sim, e)?.god : e.god) ?? -1;
/** Neither its own god nor an ally: whom it may harm */
const isOther = (sim, c, god) => god !== c.god && !allied(sim, c.god, god);
const isPrey = (sim, c, e) => isPerson(sim, c, e) && !allied(sim, c.god, godOf(sim, e));
const isSoldier = (e) => (e.kind === 'person' && !!e.platoon) || e.kind === 'engine';
/** In an agreed truce its blows rest as well: soldiers in a truce do not strike back. A vassal under attack defends himself. */
const atPeace = (sim, a, b) => !hostile(sim, a, b) && !isVassal(sim, a, b);
/** A foreign soldier or engine it can strike. */
const isFoe = (sim, c, e) => isSoldier(e) && free(e) && !e.door && !(e.hp <= 0) && isOther(sim, c, godOf(sim, e)) && !atPeace(sim, c.god, godOf(sim, e));
/** Whom it helps: the town around its blanket, foreign ones too; without a blanket the closest own one. */
export function aided(sim, c) {
  const o = circle(sim, c);
  let best = null, bd = 0;
  for (const t of sim.all('town')) {
    const d = o ? dist2(o.x, o.z, t.x, t.z) : dist2(c.x, c.z, t.x, t.z);
    if (t.ruin || (o ? d > (o.r + 35 * M) * (o.r + 35 * M) : t.god !== c.god)) continue;
    if (!best || d < bd) { best = t; bd = d; }
  }
  return best ?? townOf(sim, c.god);
}
const isAided = (sim, c, e) => e.town !== undefined && e.town === aided(sim, c)?.id;
const isStore = (e) => e.kind === 'building' && isDone(e) && !!BUILDINGS[e.type].store;
const isField = (e) => e.kind === 'building' && e.type === 'field' && isDone(e);
const loot = (t) => ['food', 'wood', 'ore'].reduce((a, b) => (t.stock[b] > t.stock[a] ? b : a));

/** Where its blanket lies and how far it roams from there, or null. */
export function blanket(sim, c) {
  const l = c.leash;
  if (!l) return null;
  const e = l.target ? sim.get(l.target) : null;
  return e ? { x: e.x, z: e.z, r: l.r } : l;
}
/** The same, unless it has been sent or called away for a while. */
export const circle = (sim, c) => (c.away > sim.tick ? null : blanket(sim, c));
/** Is that within its circle? Buildings count from their edge. */
export function inCircle(sim, c, x, z, extra = 0) {
  const o = circle(sim, c);
  return !o || dist2(x, z, o.x, o.z) <= (o.r + extra) * (o.r + extra);
}
export const allowed = (sim, c, e) => !isHidden(e) && inCircle(sim, c, e.x, e.z, e.w ? idiv(Math.max(e.w, e.d), 2) : 0) && !(c.shun && c.shun.id === e.id && c.shun.until > sim.tick);

/** Closest target of a deed. */
export function lookFor(sim, c, kinds, fits, r = C.sight) {
  let best = null, bd = 0;
  const ok = (e) => e !== c && !e.offered && fits(sim, c, e) && allowed(sim, c, e); // whoever is offered: only when its god says so
  for (const kind of kinds) {
    if (kind !== 'building') { const e = sim.nearest(c.x, c.z, r, kind, ok); if (e) { const d = dist2(c.x, c.z, e.x, e.z); if (!best || d < bd) { best = e; bd = d; } } continue; }
    for (const e of sim.all(kind)) { const d = dist2(c.x, c.z, e.x, e.z); if ((!best || d < bd) && ok(e)) { best = e; bd = d; } }
  }
  return best;
}

// ---------- parts used by several deeds ----------

/** Closest store of a town (default: the one it helps) within its circle. */
const storeFor = (sim, c, x, z, town = aided(sim, c)) => {
  let best = null, bd = 0;
  for (const b of sim.all('building')) if (b.town === town?.id && isStore(b) && allowed(sim, c, b)) { const d = dist2(x, z, b.x, b.z); if (!best || d < bd) { best = b; bd = d; } }
  return best;
};
const roomFor = (sim, c, res, t = aided(sim, c)) => { return t && storeFor(sim, c, c.x, c.z, t) ? capacity(sim, t.id) - t.stock[res] : 0; };
const bring = (sim, c, town) => { const s = storeFor(sim, c, c.x, c.z, town); return s ? { target: s.id, do: 'bring', ticks: 15 } : null; };
/** Put the load into the store; what does not fit stays before the door. */
function unload(sim, c, b) {
  train(c, C.lift);
  const { res, amount } = c.carry, left = amount - deposit(sim, townOfThing(sim, b), res, amount);
  c.carry = null;
  if (left) { const p = doorOf(b); addPile(sim, p.x, p.z, res, left); }
}
const load = (sim, c) => idiv(byForce(c, C.load) * skill(sim, c, 'gather'), 1000);
/** With greed it drags away up to twice as much */
const greedy = (sim, c) => idiv(load(sim, c) * (1000 + VICE.load * viceStep(c, 'greed')), 1000);
/** From a field: during the harvest it counts what is left (crop), before that the growth. */
function takeRipe(field, amount) {
  const crop = field.crop ?? 0, all = crop || idiv(field.ripe * fieldWorkers(field) * C.fieldFood, 1000), n = Math.min(amount, all);
  if (!n) return 0;
  field.ripe = idiv(field.ripe * (all - n), all);
  if (crop > n) field.crop = crop - n; else field.crop = undefined;
  return n;
}
const takeStock = (t, res, amount) => { const n = Math.min(amount, t.stock[res]); t.stock[res] -= n; return n; };
const takePile = (sim, pile, amount) => { const n = Math.min(amount, pile.amount); pile.amount -= n; if (!pile.amount) sim.remove(pile); return n; };

/** Food the town needs for the next days. */
function reserveOf(sim, t) { let n = 0; for (const p of sim.all('person')) if (p.town === t.id) n++; return n * PEOPLE.foodPerDay * C.reserveDays; }
export const isCruel = (sim, c) => (sim.gods[c.god]?.alignment ?? 0) <= C.cruelAt;

/** Collect one resource from its sources and carry it to the store. */
const gather = (res, kinds, fits, collect) => ({
  kinds, fits,
  pull(sim, c) {
    const t = aided(sim, c);
    if (roomFor(sim, c, res) <= 0) return 0;
    if (res !== 'food') return t.stock[res] < 1500 ? 1500 : 700;
    return t.stock.food < 2 * reserveOf(sim, t) ? 2500 : 700;
  },
  act(sim, c, e) {
    if (c.leg.do === 'bring') { unload(sim, c, e); return null; }
    const amount = collect(sim, c, e);
    if (amount > 0) c.carry = { res, amount };
    return amount > 0 ? bring(sim, c) : null;
  },
});

function fromTree(sim, c, tree) {
  const wood = Math.max(0, woodOf(tree) - (tree.cut ?? 0)), n = Math.min(load(sim, c), wood);
  sim.emit('treeFelled', { id: tree.id, by: c.id, x: tree.x, z: tree.z, dir: c.rot, god: c.god });
  sim.remove(tree);
  addPile(sim, tree.x, tree.z, 'wood', wood - n);
  return n;
}
function fromRock(sim, c, rock) {
  const n = Math.min(load(sim, c), rock.ore);
  rock.ore -= n;
  if (!rock.ore) sim.remove(rock);
  return n;
}

/** Direction away from the own town, so that games end well. */
function outwards(sim, c) { const t = townOf(sim, c.god); return t && (t.x !== c.x || t.z !== c.z) ? heading(c.x - t.x, c.z - t.z) : sim.rng.int(TURN); }
function fling(sim, c, e, rot, [ahead, up], y) {
  launch(sim, e, { x: e.x, y, z: e.z, vx: idiv(isin(rot) * ahead, TRIG) + 0, vy: up, vz: idiv(icos(rot) * ahead, TRIG) + 0 }, c.god, spares(c));
  sim.emit('thrown', { id: e.id, god: c.god, by: c.id, x: e.x, z: e.z });
}
/** Snatch it, then eat it. */
const catcher = (kind, fits) => ({
  kinds: [kind], fits,
  start: (sim, c, e) => ({ target: e.id, anim: 'pickup', ticks: 4 }),
  act(sim, c, e) {
    if (c.leg.do !== 'eat') { take(sim, c, e); return { do: 'eat', anim: 'eat', ticks: DEEDS[c.act].ticks }; }
    const it = letGo(sim, c);
    if (it) swallow(sim, c, it);
    return null;
  },
});
/** Lift it, wind up, throw. */
const thrower = (kind, fits, speed, dir) => ({
  kinds: [kind], fits,
  act(sim, c, e) {
    if (c.leg.do !== 'throw') { take(sim, c, e); return { do: 'throw', anim: 'throw', ticks: 12 }; }
    const y = Math.max(groundOf(sim, c.x, c.z), 0) + heightOf(c), it = letGo(sim, c);
    if (it) { c.rot = dir(sim, c); train(c, C.lift); fling(sim, c, it, c.rot, speed.map((v) => idiv(v * strength(c), 1000)), y); }
    return null;
  },
});

const blow = (sim, c, what) => idiv(idiv(byForce(c, C.blow[what]) * skill(sim, c, 'fight'), 1000) * (natureOf(c) === 'tyrant' ? CHARACTER.blow : 1000), 1000);
/** An accomplice is mean where the hand of its god is, and hardly anywhere else. Permille */
function accomplice(sim, c, e) { const h = handOf(sim, c); return natureOf(c) !== 'accomplice' ? 1000 : dist(h.x, h.z, e.x, e.z) <= CHARACTER.where ? CHARACTER.near : CHARACTER.elsewhere; }
/** A tyrant has no respect for its own town either */
const plunders = (sim, c, e) => isOwn(sim, c, e) && natureOf(c) === 'tyrant';
/** What it may still break of an own house */
const spared = (sim, c, e) => isOwn(sim, c, e) && e.hp * 1000 <= maxHpOf(e) * VICE.spare;
/** Strike all soldiers and engines before it. */
function sweep(sim, c, e) {
  const r = C.sweepReach + idiv(heightOf(c), 5), n = blow(sim, c, 'army');
  let left = bySize(c, C.sweep);
  for (const o of [e, ...sim.near(e.x, e.z, r).filter((q) => q !== e && isFoe(sim, c, q))]) {
    if (left-- <= 0) return;
    provoke(sim, c.god, godOf(sim, o));
    if (o.kind === 'person') { if (spares(c) && n >= o.hp) yieldTo(sim, o, c.god); else people.hurt(sim, o, n, 'battle', c.god); }
    // Engines belong to the army; without its help the wood just breaks
    else if (army.hurtEngine) army.hurtEngine(sim, o, n, c.god);
    else { o.hp = Math.max(0, o.hp - n); if (!o.hp) { sim.remove(o); sim.emit('fell', { id: o.id, platoon: o.platoon, by: c.god, x: o.x, z: o.z }); } }
  }
}
/** Whom fire and lightning are for: soldiers, creatures and houses of other gods, never neutral villages. */
const isEnemy = (sim, c, e) => (e.kind === 'creature' ? isOther(sim, c, e.god) && e.act !== 'faint' && !isPeaceful(e) : e.kind === 'building' ? isOther(sim, c, godOf(sim, e)) && godOf(sim, e) >= 0 && e.hp > 1 : isFoe(sim, c, e));
/** Hurt people and soldiers of its own god or of the town it helps. */
const isWounded = (sim, c, e) => (e.kind === 'person' ? free(e) && !e.door && e.hp < C.wounded && (godOf(sim, e) === c.god || (!e.platoon && isAided(sim, c, e))) : e.kind === 'creature' && e.god === c.god && e.hp * 1000 < maxHp(e) * MAGIC.hurtBelow);
/** Is one of its people close to this foe? */
const threatens = (sim, c, e) => !!sim.nearest(e.x, e.z, PROTECT.near, 'person', (p) => !p.platoon && sim.get(p.town)?.god === c.god);
/** Fires it puts out: not on the houses of foes, and a cruel god's own fires may burn. */
function toQuench(sim, c, f) {
  const e = f.on ? sim.get(f.on) : null, god = e ? godOf(sim, e) : -1;
  return (god < 0 || god === c.god || isAided(sim, c, e)) && !(f.god === c.god && isCruel(sim, c));
}
/** A miracle it throws from its paws to the target, or lets loose around itself. */
const spell = (type, kinds, fits) => ({
  kinds, fits,
  act(sim, c, e) {
    const t = MAGIC.flight, y = Math.max(groundOf(sim, c.x, c.z), 0) + idiv(heightOf(c) * 4, 5);
    const to = e ?? { x: c.x, z: c.z }, drop = Math.max(groundOf(sim, to.x, to.z), 0) + (e?.h ? idiv(e.h, 2) : 0) - y;
    // Falls after t ticks exactly there; the first tick already falls by half the gravity
    cast(sim, c.god, type, { x: c.x, y, z: c.z, vx: idiv(to.x - c.x, t) + 0, vy: idiv(drop, t) + idiv(PHYSICS.gravity * t, 2), vz: idiv(to.z - c.z, t) + 0, mode: 'throw' });
    c.magic[type] = sim.tick + MAGIC.rest[type];
    return null;
  },
});

/** Blows until the target is gone or it has had enough. Foreign targets attract, one's own hardly. */
const fighter = (kinds, fits, strike) => ({
  kinds, fits,
  pull: (sim, c, e) => idiv((e.town && isOwn(sim, c, e) ? (c.role === 'fight' ? 0 : plunders(sim, c, e) ? 1200 : 300) : 2500) * accomplice(sim, c, e), 1000),
  start: (sim, c, e) => ({ target: e.id, reach: e.w && Math.min(e.w, e.d) < 6 * M ? 1500 - idiv(Math.max(e.w, e.d) - Math.min(e.w, e.d), 2) : undefined }),
  act(sim, c, e) {
    strike(sim, c, e);
    sim.emit('blow', { id: c.id, target: e.id, god: c.god, x: e.x, z: e.z });
    return sim.get(e.id) === e && !(e.hp <= (e.type === 'centre' ? 1 : 0)) && c.leg.n < 5 ? { target: e.id, anim: c.leg.n % 2 ? 'punch' : 'kick' } : null;
  },
});

const audience = (sim, c, r) => sim.near(c.x, c.z, r, 'person').filter(free);
function cheer(p, fun, faith = 0) { p.needs.fun = Math.min(1000, p.needs.fun + fun); p.needs.faith = Math.min(1000, p.needs.faith + faith); }
const handOf = (sim, c) => sim.gods[c.god].hand;
const here = () => ({});
/** Its own pen, if there is one within its circle. */
const penOf = (sim, c) => { for (const b of sim.all('building')) if (BUILDINGS[b.type].perk === 'pen' && isDone(b) && isOwn(sim, c, b) && allowed(sim, c, b)) return b; return null; };

/** An altar of its god within its circle */
const altarOf = (sim, c) => { for (const b of sim.all('building')) if (b.type === 'altar' && isDone(b) && isOwn(sim, c, b) && allowed(sim, c, b)) return b; return null; };

// ---------- the deeds ----------

/** Work that the delivered material allows. */
const workLimit = (b) => { const t = BUILDINGS[b.type], all = t.wood + t.ore; return all ? idiv(workOf(b.type) * (b.site.wood + b.site.ore), all) : workOf(b.type); };
/** Next step of the work on a building site. */
function buildLeg(sim, c, site) {
  const s = site?.site;
  if (!s) return null;
  if (c.carry) return { target: site.id, do: 'bring', ticks: 10 };
  if (c.leg?.n > 20) return null;
  if (s.work < workLimit(site)) return { target: site.id, do: 'hammer', ticks: 200 };
  const res = lacking(sim, site), store = res && storeFor(sim, c, c.x, c.z);
  return store ? { target: store.id, do: 'fetch', anim: 'pickup', ticks: 10 } : null;
}
/** Material the site still needs and the town has. */
const lacking = (sim, b) => ['wood', 'ore'].find((r) => b.site[r] < BUILDINGS[b.type][r] && townOfThing(sim, b)?.stock[r] > 0);

/** Is there work at the damage, or material for it in the store? */
function canMend(sim, c, b) {
  const j = jobOf(b), t = townOfThing(sim, b);
  if (j && j.s.work < jobLimit(j)) return true;
  return ['wood', 'ore'].some((r) => (j ? needOf(j, r) > 0 : BUILDINGS[b.type][r] > 0) && t?.stock[r] > 0) ? !!storeFor(sim, c, b.x, b.z) : !j && !BUILDINGS[b.type].wood && !BUILDINGS[b.type].ore;
}
/** Next step of a repair: the same as at a site, only that the job belongs to a finished building */
function repairLeg(sim, c, b) {
  if (!b || b.site || b.grow || !isDamaged(b) || c.leg?.n > 20) return null;
  openRepair(b);
  const j = jobOf(b), stock = townOfThing(sim, b)?.stock;
  if (c.carry) return { target: b.id, do: 'bring', ticks: 10 };
  if (j.s.work < jobLimit(j)) return { target: b.id, do: 'hammer', ticks: 200 };
  const res = ['wood', 'ore'].find((r) => needOf(j, r) > 0 && stock?.[r] > 0), store = res && storeFor(sim, c, c.x, c.z);
  return store ? { target: store.id, do: 'fetch', anim: 'pickup', ticks: 10 } : null;
}
/** People are afraid of a creature that breaks their houses, until it is mended. */
const DREAD = idiv(GRIEF.ticks * C.dread, GRIEF.points);
function scar(sim, b) {
  const t = townOfThing(sim, b);
  if (sim.get(b.id) !== b || b.scar || !t) return;
  b.scar = 1;
  t.grief = Math.max(t.grief ?? 0, sim.tick) + DREAD;
}
function mended(sim, c, b) {
  const t = townOfThing(sim, b), together = handNear(sim, c);
  if (t?.grief) t.grief = Math.max(sim.tick, t.grief - DREAD);
  trust(c, together ? TRUST.mended : TRUST.together);
  sim.emit('mended', { id: c.id, god: c.god, building: b.id, together: together ? 1 : 0, x: b.x, z: b.z });
}

export const BEHAVIOUR = {
  'eat.food': {
    // It does not take the last food from the people
    will(sim, c, e) { const t = e.kind === 'building' && !isCruel(sim, c) ? townOfThing(sim, e) : null; return !t || t.stock.food > reserveOf(sim, t); },
    kinds: ['pile', 'building'],
    fits: (sim, c, e) => (e.kind === 'pile' ? e.res === 'food' && free(e) : isOwn(sim, c, e) && (isField(e) ? e.ripe >= 300 : isStore(e) && townOfThing(sim, e).stock.food > 0)),
    act(sim, c, e) {
      const meal = bySize(c, C.meal), all = Math.max(1, Math.ceil(((1000 - c.needs.food) * meal) / 1000));
      const t = isStore(e) && !c.leg.ordered && !isCruel(sim, c) ? townOfThing(sim, e) : null, want = t ? clamp(t.stock.food - reserveOf(sim, t), 0, all) : all;
      const n = e.kind === 'pile' ? takePile(sim, e, want) : isField(e) ? takeRipe(e, want) : takeStock(townOfThing(sim, e), 'food', want);
      feed(sim, c, idiv(n * 1000, meal));
      return null;
    },
  },
  'eat.animal': catcher('animal', (sim, c, e) => e.kind === 'animal' && free(e)),
  'eat.person': catcher('person', isPrey),
  'eat.rock': {
    kinds: ['rock'], fits: (sim, c, e) => isRock(e),
    act(sim, c, e) {
      feed(sim, c, C.bite.rock);
      if (e.size < 600) sim.remove(e); else { e.size -= 200; e.ore = Math.min(e.ore, idiv(NATURE.rockOre * e.size, 1000)); }
      return null;
    },
  },
  sleep: {
    seek: (sim, c) => { const pen = penOf(sim, c); if (pen) return doorOf(pen); return inCircle(sim, c, c.bed.x, c.bed.z) && dist(c.x, c.z, c.bed.x, c.bed.z) < 200 * M ? { x: c.bed.x, z: c.bed.z } : {}; },
    pull: (sim, c) => (isNight(sim) ? 3000 : c.needs.rest < 350 ? 1000 : 150),
    // The wolf turns around before lying down, the cow or panda sits down plump first
    start: (sim, c) => ({ ...BEHAVIOUR.sleep.seek(sim, c), ...(c.species === 'wolf' ? { do: 'circle', anim: 'walk', ticks: 32 } : c.species === 'cow' || c.species === 'panda' ? { do: 'circle', anim: 'sit', ticks: 25 } : {}) }),
    during(sim, c) {
      if (c.leg.do === 'circle') { if (c.species === 'wolf') spin(c, idiv(TURN, 16)); return false; }
      return c.needs.rest >= 990 && !isNight(sim);
    },
    act: (sim, c) => (c.leg.do === 'circle' ? {} : null),
  },
  'play.toy': {
    kinds: ['toy'], fits: (sim, c, e) => e.kind === 'toy' && free(e),
    start(sim, c, e) {
      if (c.fetch?.id === e.id) return { target: e.id, do: 'fetch', anim: 'pickup', ticks: 5 };
      return { target: e.id, anim: e.toy === 'ball' ? 'kick' : 'happy', ticks: e.toy === 'ball' ? 12 : 50 };
    },
    act(sim, c, e) {
      const { fetch } = c;
      if (c.leg.do === 'fetch') { take(sim, c, e); return { x: fetch.x, z: fetch.z, do: 'bring', anim: 'pickup', reach: 3 * M, ticks: 5 }; }
      if (c.leg.do === 'bring') { const it = letGo(sim, c); c.fetch = null; if (it) sim.emit('fetched', { id: it.id, by: c.id, god: c.god, x: it.x, z: it.z }); return { do: 'proud', anim: 'happy', ticks: 20 }; }
      if (e?.toy === 'ball') return BEHAVIOUR.play.act(sim, c, e);
      if (e) sway(c, `toy.${e.toy}`, TOYS[e.toy].align);
      return null;
    },
  },
  play: {
    kinds: ['rock', 'tree'],
    fits: (sim, c, e) => e.kind === 'animal' || (e.kind === 'tree' && isRooted(e)) || (isRock(e) && e.size <= 700 + c.grow),
    start: (sim, c, e) => ({ target: e.id, anim: e.kind === 'rock' ? 'kick' : 'happy', ticks: e.kind === 'rock' ? 12 : 40 }),
    // A rock is kicked, chased and kicked again
    act(sim, c, e) {
      if (e.kind !== 'rock' && e.kind !== 'toy') return null;
      if (!e.fly) { c.rot = outwards(sim, c); fling(sim, c, e, c.rot, C.kick, Math.max(groundOf(sim, e.x, e.z), 0) + 100); }
      return c.leg.n < 4 ? { target: e.id, do: 'chase', anim: 'kick', ticks: 12 } : null;
    },
  },
  dance: {
    seek(sim, c) { const p = lookFor(sim, c, ['person'], isPerson, 60 * M); return p ? { target: p.id } : {}; },
    fits: (sim, c, e) => isPerson(sim, c, e) || e.kind === 'building',
    pull: (sim, c, e) => (e ? 1000 : 200),
    during(sim, c, e, t) {
      if (t % 10 || !t) return false;
      const all = audience(sim, c, C.dance.r);
      const k = skill(sim, c, 'entertain');
      for (const p of all) cheer(p, idiv(C.dance.fun * k, 1000), idiv(C.dance.faith * k, 1000));
      if (all.length) c.leg.seen = 1;
      return false;
    },
  },
  greet: {
    kinds: ['person'], fits: (sim, c, e) => (e.kind === 'person' || e.kind === 'animal' || e.kind === 'creature') && (free(e) || (!!e.offered && e.heldBy === undefined)),
    act(sim, c) { for (const p of audience(sim, c, C.greet.r + heightOf(c))) cheer(p, idiv(C.greet.fun * skill(sim, c, 'entertain'), 1000)); return null; },
  },
  'help.food': gather('food', ['pile', 'building'], (sim, c, e) => (pileOf('food')(sim, c, e) && !e.kept) || (isField(e) && isAided(sim, c, e) && e.ripe >= 900),
    (sim, c, e) => (e.kind === 'pile' ? takePile(sim, e, load(sim, c)) : takeRipe(e, load(sim, c)))),
  'help.wood': gather('wood', ['pile', 'tree'], (sim, c, e) => (pileOf('wood')(sim, c, e) && !e.kept) || (e.kind === 'tree' && !e.named && e.size >= 400 && free(e)),
    (sim, c, e) => (e.kind === 'pile' ? takePile(sim, e, load(sim, c)) : fromTree(sim, c, e))),
  'help.ore': gather('ore', ['pile', 'rock'], (sim, c, e) => pileOf('ore')(sim, c, e) || (isRock(e) && e.ore > 0),
    (sim, c, e) => (e.kind === 'pile' ? takePile(sim, e, load(sim, c)) : fromRock(sim, c, e))),
  'help.build': {
    kinds: ['building'],
    fits: (sim, c, e) => e.kind === 'building' && !!e.site && isAided(sim, c, e) && (e.site.work < workLimit(e) || (!!lacking(sim, e) && !!storeFor(sim, c, e.x, e.z))),
    start: buildLeg,
    during(sim, c, e) {
      if (c.leg.do !== 'hammer') return false;
      const n = C.builders * skill(sim, c, 'build');
      if (!e.site) return true;
      // The building system knows how a site is finished
      if (build.addWork) build.addWork(sim, e, n); else e.site.work = Math.min(workLimit(e), e.site.work + n);
      return !e.site || e.site.work >= workLimit(e);
    },
    act(sim, c, e) {
      const site = sim.get(c.leg.main);
      if (!site?.site) return null;
      if (c.leg.do === 'fetch') {
        const res = lacking(sim, site), t = townOfThing(sim, e), amount = res ? takeStock(t, res, Math.min(load(sim, c), BUILDINGS[site.type][res] - site.site[res])) : 0;
        if (amount) c.carry = { res, amount };
      } else if (c.leg.do === 'bring' && c.carry) {
        const { res, amount } = c.carry, n = clamp(BUILDINGS[site.type][res] - site.site[res], 0, amount);
        site.site[res] += n;
        train(c, C.lift);
        c.carry = amount > n ? { res, amount: amount - n } : null;
        if (c.carry) return null;
      }
      return buildLeg(sim, c, site);
    },
  },
  'help.repair': {
    kinds: ['building'],
    fits: (sim, c, e) => e.kind === 'building' && !e.site && !e.grow && isDamaged(e) && isAided(sim, c, e) && canMend(sim, c, e),
    // Unasked only what it has broken itself, when it is fond enough of its god, or as a builder
    will: (sim, c, e) => c.role === 'build' || (!!e.scar && c.trust >= TRUST.helps),
    start: repairLeg,
    during(sim, c, e) {
      if (c.leg.do !== 'hammer') return false;
      const j = jobOf(e);
      if (!j) return true;
      const own = !!e.repair, done = addWork(sim, e, C.builders * skill(sim, c, 'build') * (handNear(sim, c) ? 2 : 1));
      if (done && own) mended(sim, c, e);
      return done || j.s.work >= jobLimit(j);
    },
    act(sim, c, e) {
      const b = sim.get(c.leg.main);
      if (!b || !isDamaged(b)) return null;
      const j = jobOf(b);
      if (c.leg.do === 'fetch') {
        const t = townOfThing(sim, e), res = j && ['wood', 'ore'].find((r) => needOf(j, r) > 0 && t.stock[r] > 0), amount = res ? takeStock(t, res, Math.min(load(sim, c), needOf(j, res))) : 0;
        if (amount) c.carry = { res, amount };
      } else if (c.leg.do === 'bring' && c.carry) {
        const { res, amount } = c.carry, n = j ? Math.min(amount, needOf(j, res)) : 0;
        if (j) j.s[res] += n;
        train(c, C.lift);
        c.carry = amount > n ? { res, amount: amount - n } : null;
        if (c.carry) return null;
      }
      return repairLeg(sim, c, b);
    },
  },
  'help.water': {
    kinds: ['building'], fits: (sim, c, e) => isField(e) && isAided(sim, c, e) && e.ripe < 700,
    act(sim, c, e) {
      e.ripe = Math.min(1000, e.ripe + C.water);
      waterTrees(sim, e.x, e.z, 10 * M, 200);
      sim.emit('watered', { id: c.id, god: c.god, x: e.x, z: e.z });
      c.shun = { id: e.id, until: sim.tick + C.shunTicks };
      return null;
    },
  },
  steal: {
    kinds: ['building'],
    fits: (sim, c, e) => { const t = isStore(e) && townOfThing(sim, e); return !!t && isOther(sim, c, t.god) && t.stock[loot(t)] >= 200 && roomFor(sim, c, loot(t), townOf(sim, c.god)) > 0; },
    pull: (sim, c, e) => idiv(2000 * accomplice(sim, c, e), 1000),
    act(sim, c, e) {
      if (c.leg.do === 'bring') { unload(sim, c, e); return null; }
      const t = townOfThing(sim, e), res = loot(t), amount = takeStock(t, res, greedy(sim, c));
      if (!amount) return null;
      c.carry = { res, amount };
      sim.emit('stolen', { god: c.god, from: t.id, res, amount, x: e.x, z: e.z });
      return bring(sim, c, townOf(sim, c.god));
    },
  },
  'throw.rock': thrower('rock', (sim, c, e) => isRock(e) && e.size <= 700 + c.grow, C.throwRock, outwards),
  'throw.person': thrower('person', isPrey, C.throwPerson, (sim) => sim.rng.int(TURN)),
  'attack.person': fighter(['person'], (sim, c, e) => isPrey(sim, c, e) && !e.platoon, (sim, c, e) => people.hurt(sim, e, spares(c) ? Math.min(e.hp - 1, blow(sim, c, 'person')) : blow(sim, c, 'person'), 'creature', c.god)),
  'attack.house': fighter(['building', 'wonder'], (sim, c, e) => livingTree(e)
    ? isOther(sim, c, e.god) && !atPeace(sim, c.god, e.god) && !peaceLeft(sim, c.god, e.god)
    : e.kind === 'building' && !(e.type === 'centre' && e.hp <= 1) && !allied(sim, c.god, godOf(sim, e)), (sim, c, e) => {
    if (livingTree(e)) { harm(sim, e, blow(sim, c, 'house'), 'creature', c.god); return; }
    build.damage?.(sim, e, isOwn(sim, c, e) ? Math.min(Math.max(0, e.hp - idiv(maxHpOf(e) * VICE.spare, 1000)), blow(sim, c, 'house')) : blow(sim, c, 'house'), c.god);
    if (isOwn(sim, c, e)) scar(sim, e);
  }),
  // What it has seen at the altar: it brings somebody there and lays him into the basin
  'offer.person': {
    kinds: ['person'], fits: (sim, c, e) => isPrey(sim, c, e) && !e.platoon && !!altarOf(sim, c),
    act(sim, c, e) {
      if (c.leg.do !== 'bring') { take(sim, c, e); const a = altarOf(sim, c); return a ? { target: a.id, do: 'bring', anim: 'pray', ticks: 15 } : null; }
      const it = letGo(sim, c);
      if (it) { sim.move(it, e.x, e.z); sim.emit('setDown', { id: it.id, god: c.god, by: c.id, x: e.x, z: e.z }); }
      return null;
    },
  },
  // Greed: food for its own little heap. With little trust from the own store, but never the last of it
  'vice.hoard': {
    kinds: ['building'],
    fits: (sim, c, e) => isStore(e) && townOfThing(sim, e).stock.food > (isOwn(sim, c, e) ? idiv(reserveOf(sim, townOfThing(sim, e)) * VICE.spareDays, C.reserveDays) : 0) && !allied(sim, c.god, godOf(sim, e)),
    will: (sim, c, e) => isOwn(sim, c, e) === homeFirst(c),
    act(sim, c, e) {
      if (c.leg.do === 'heap') { addPile(sim, c.x, c.z, 'food', c.carry?.amount ?? 0); c.carry = null; return null; }
      const t = townOfThing(sim, e), left = isOwn(sim, c, e) ? idiv(reserveOf(sim, t) * VICE.spareDays, C.reserveDays) : 0, amount = Math.min(greedy(sim, c), t.stock.food - left);
      if (amount <= 0) return null;
      c.carry = { res: 'food', amount: takeStock(t, 'food', amount) };
      if (t.god !== c.god) sim.emit('stolen', { god: c.god, from: t.id, res: 'food', amount, x: e.x, z: e.z });
      const home = blanket(sim, c) ?? c.bed;
      return { x: home.x, z: home.z, do: 'heap', anim: 'pickup', reach: 10 * M, ticks: 10 };
    },
  },
  // Envy: what others admire has to go, and a child loses its toy
  'vice.topple': {
    ...fighter(['building'], (sim, c, e) => e.kind === 'building' && isDone(e) && BUILDINGS[e.type].group === 'decor' && BUILDINGS[e.type].h > 1000 && !allied(sim, c.god, godOf(sim, e)) && !spared(sim, c, e), (sim, c, e) => {
      const most = isOwn(sim, c, e) ? Math.max(0, e.hp - idiv(maxHpOf(e) * VICE.spare, 1000)) : e.hp;
      build.damage(sim, e, Math.min(most, blow(sim, c, 'house')), c.god);
      if (isOwn(sim, c, e)) scar(sim, e);
    }),
    will: (sim, c, e) => isOwn(sim, c, e) === homeFirst(c),
    pull: (sim, c, e) => (isOwn(sim, c, e) ? 1000 : idiv(2000 * accomplice(sim, c, e), 1000)),
  },
  'vice.snatch': {
    kinds: ['person'], fits: (sim, c, e) => isPerson(sim, c, e) && !e.platoon && ageOf(sim, e) < PEOPLE.adultAt,
    act(sim, c, e) {
      if (c.leg.do === 'gloat') return null;
      e.needs.fun = Math.max(0, e.needs.fun - 400);
      people.flee?.(sim, e, c.x, c.z);
      return { do: 'gloat', anim: 'happy', ticks: 25 };
    },
  },
  // The fight itself: systems/duel.js
  'attack.creature': {
    kinds: ['creature'], fits: (sim, c, e) => e.kind === 'creature' && isOther(sim, c, e.god) && e.act !== 'faint' && !isPeaceful(e) && !e.fight,
    pull: (sim, c) => (c.hp * 2 < maxHp(c) ? 300 : 2500),
    start: (sim, c, e) => ({ target: e.id, reach: M + idiv(heightOf(e), 5), ticks: 1 }),
    act(sim, c, e) { startDuel(sim, c, e); return null; },
  },
  // Its blows sweep through a whole crowd
  'attack.army': {
    ...fighter(['person', 'engine'], isFoe, sweep),
    act(sim, c, e) {
      sweep(sim, c, e);
      sim.emit('blow', { id: c.id, target: e.id, god: c.god, x: e.x, z: e.z });
      const next = c.leg.n < 14 ? sim.nearest(c.x, c.z, 25 * M, undefined, (o) => isFoe(sim, c, o) && allowed(sim, c, o)) : null;
      return next ? { target: next.id, anim: c.leg.n % 3 ? 'kick' : 'punch' } : null;
    },
  },
  // A foe comes too close to its people. Defending costs nothing
  protect: {
    kinds: ['person', 'engine', 'creature'],
    fits: (sim, c, e) => (e.kind === 'creature' ? BEHAVIOUR['attack.creature'].fits(sim, c, e) && hostile(sim, c.god, e.god) : isFoe(sim, c, e) && hostile(sim, c.god, godOf(sim, e))) && dist2(c.x, c.z, e.x, e.z) <= PROTECT.see * PROTECT.see && threatens(sim, c, e),
    pull: (sim, c) => (c.hp * 3 < maxHp(c) ? 200 : 3000),
    start: (sim, c, e) => (e.kind === 'creature' ? BEHAVIOUR['attack.creature'].start(sim, c, e) : { target: e.id }),
    act(sim, c, e) { return e?.kind === 'creature' ? BEHAVIOUR['attack.creature'].act(sim, c, e) : BEHAVIOUR['attack.army'].act(sim, c, e); },
  },
  // A short scuffle with the hand that has nudged it
  tussle: { seek: () => null, start: (sim, c) => { const h = handOf(sim, c); return { x: h.x, z: h.z }; }, act: () => null },
  'attack.lightning': spell('lightning', ['person', 'engine', 'creature', 'building'], isEnemy),
  'attack.fire': spell('fire', ['person', 'engine', 'creature', 'building'], isEnemy),
  'help.rain': {
    ...spell('water', ['fire', 'building'], (sim, c, e) => (e.kind === 'fire' ? toQuench(sim, c, e) : isField(e) && !e.crop && isAided(sim, c, e) && e.ripe < 500)),
    pull: (sim, c, e) => (e.kind === 'fire' ? 6000 : 700),
  },
  'help.heal': {
    ...spell('heal', ['person', 'creature'], isWounded),
    // Itself first
    seek(sim, c) {
      if (c.hp * 1000 < maxHp(c) * MAGIC.hurtBelow) return {};
      const e = lookFor(sim, c, ['person', 'creature'], isWounded);
      return e ? { target: e.id } : null;
    },
    pull: (sim, c, e) => (e ? 3000 : 5000),
  },
  explore: {
    seek(sim, c) {
      const o = circle(sim, c) ?? { x: c.x, z: c.z, r: 60 * M };
      for (let i = 0; i < 6; i++) {
        const a = sim.rng.int(TURN), d = sim.rng.range(idiv(o.r, 5), idiv(o.r * 9, 10));
        const x = clamp(o.x + idiv(isin(a) * d, TRIG), 0, SIZE - 1) + 0, z = clamp(o.z + idiv(icos(a) * d, TRIG), 0, SIZE - 1) + 0;
        if (walkable(sim, x, z) && reachable(sim, c.x, c.z, x, z)) return { x, z };
      }
      return null;
    },
  },
  follow: {
    seek(sim, c) { const h = handOf(sim, c), d = dist(c.x, c.z, h.x, h.z); return d < C.sight && d > 8 * M && inCircle(sim, c, h.x, h.z) && walkable(sim, h.x, h.z) ? { x: h.x, z: h.z } : null; },
    // It stays with the hand for a while
    act(sim, c) { const to = c.leg.n < 5 && BEHAVIOUR.follow.seek(sim, c); return to || null; },
  },
  'quirk.mane': { seek: here },
  'quirk.listen': { seek: here },
  'quirk.snack': { seek: here },
  'quirk.clap': { seek: here },
  'quirk.howl': { seek: (sim) => (phase(sim) >= 700 ? {} : null), pull: () => 3000 },
  'quirk.chew': { seek: here },
  'quirk.stalk': {
    // Creeps up on animals (without any, on people or rocks), waits, and only wants to play
    seek(sim, c) { const e = lookFor(sim, c, ['animal'], (s, k, a) => free(a), 60 * M) ?? lookFor(sim, c, ['person', 'rock'], (s, k, a) => free(a), 40 * M); return e ? { target: e.id } : null; },
    start: (sim, c, e) => ({ target: e.id, slow: 1 }),
    act: (sim, c) => (c.leg.do ? null : { do: 'pounce', anim: 'happy', ticks: 15 }),
  },
  'quirk.inspect': {
    seek(sim, c) {
      const all = [];
      for (const kind of ['tree', 'rock', 'pile', 'person']) { const e = lookFor(sim, c, [kind], (s, k, a) => free(a), 40 * M); if (e) all.push(e); }
      return all.length ? { target: all[sim.rng.int(all.length)].id } : null;
    },
  },
  'quirk.mimic': {
    seek(sim, c) { const h = handOf(sim, c); return (h.holds || h.scoop || h.pouring) && dist(c.x, c.z, h.x, h.z) < 60 * M ? {} : null; },
    during(sim, c) { const h = handOf(sim, c); turn(c, heading(h.x - c.x, h.z - c.z)); return false; },
    act: (sim, c) => (c.leg.do ? null : { do: 'throw', anim: 'throw', ticks: 15 }),
  },
};

function swallow(sim, c, e) {
  if (e.kind === 'person' && spares(c)) { people.flee(sim, e, c.x, c.z); return; } // it has become gentle with him between its teeth
  feed(sim, c, C.bite[e.kind]);
  train(c, C.meat);
  sim.emit('eaten', { id: e.id, kind: e.kind, by: c.id, god: c.god, x: e.x, z: e.z });
  if (e.kind === 'person') sim.emit('died', { id: e.id, cause: 'eaten', by: c.god, x: e.x, z: e.z, town: e.town });
  sim.remove(e);
}

const LINES = /^(wall|strongWall|gate)$/;
/** May it use a deed that has to be bought, and has it recovered since the last time? */
export function ready(sim, c, deed) {
  if (isPeaceful(c) && isFight(deed)) return false;
  if (isDeadly(deed) && spares(c)) return false;
  const type = DEEDS[deed]?.unlock;
  return !type || ((!!sim.options.free || !!sim.gods[c.god]?.unlocked.includes(`creature.${type}`)) && (c.magic[type] ?? 0) <= sim.tick);
}

/** What a tap on a thing means for the creature (command creatureUse without deed), or '' . */
export function useOf(sim, c, e) {
  const hungry = c.needs.food < 700, fits = (deed) => BEHAVIOUR[deed].fits(sim, c, e);
  const list = {
    pile: [e.res === 'food' && hungry && 'eat.food', `help.${e.res}`, 'eat.food'],
    tree: ['help.wood', 'play'], rock: [c.role === 'gather' && 'help.ore', 'play', 'help.ore'],
    person: [e.offered && 'eat.person', 'attack.army', 'greet'], animal: [hungry && 'eat.animal', 'greet'], creature: ['attack.creature', 'greet'], toy: ['play.toy'], engine: ['attack.army'], fire: ['help.rain'],
    wonder: ['attack.house'],
    building: ['help.build', 'help.repair', hungry && 'eat.food', 'help.food', (c.role === 'fight' || LINES.test(e.type)) && !isOwn(sim, c, e) && 'attack.house', 'steal', 'help.water', 'eat.food', 'dance'],
  }[e.kind] ?? [];
  const store = (deed) => !/^help\.(food|wood|ore)$/.test(deed) || roomFor(sim, c, deed.slice(5)) > 0;
  // Too weak to fight: then it does not wave at the enemy instead
  if (isPeaceful(c) && (isFoe(sim, c, e) || (e.kind === 'creature' && e.god !== c.god))) return '';
  return list.find((d) => d && ready(sim, c, d) && fits(d) && store(d)) ?? '';
}
