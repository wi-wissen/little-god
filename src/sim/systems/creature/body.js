// Body of the creature: size, strength, needs, growth, what it carries and holds.

import { dayTick, isGiven } from '../../clock.js';
import { CREATURE as C, CHARACTER, AGES, DESPAIR, HEALTH, PRACTICE, VICE } from '../../data/creature.js';
import { BUILDINGS } from '../../data/buildings.js';
import { DAY, M, TURN, clamp, idiv, turnTo, wrap } from '../../fixed.js';
import { allied } from '../../relations.js';
import { clearFields } from '../../shape.js';
import { groundOf } from '../physics.js';
import { addPile, replant } from '../flora.js';

/** Value between [small, grown] for its size. */
export const bySize = (c, [a, b]) => a + idiv((b - a) * c.grow, 1000);
/** Height in mm. */
export const heightOf = (c) => bySize(c, [C.minHeight, C.maxHeight]);
export const radiusOf = (c) => idiv(heightOf(c), 5);
/** Strength in permille: muscle and a little the species. */
export const strength = (c) => idiv(idiv((C.weak + idiv(C.strong * c.muscle, 1000)) * C.strength[c.species], 1000) * (c.frantic?.kind === 'wild' ? DESPAIR.force : 1000), 1000);
/** Value by size and strength (load, blows). */
export const byForce = (c, range) => idiv(bySize(c, range) * strength(c), 1000);
/** Performance in a role, permille: what has been bought, as far as practice fills it. */
export function skill(sim, c, role) {
  const u = sim.gods[c.god]?.unlocked ?? [], [none, some, all] = C.level[role], n = c.skills?.[PRACTICE.of[role]] ?? 0, [first, second] = PRACTICE.full, best = u.includes(`creature.${role}.2`);
  if (!best && !u.includes(`creature.${role}.1`)) return none;
  return none + idiv((some - none) * Math.min(n, first), first) + (best ? idiv((all - some) * clamp(n - first, 0, second - first), second - first) : 0);
}
/** 0 small, 1 half-grown, 2 grown up */
export const ageOf = (c) => AGES.from.filter((n) => c.grow >= n).length;
export const isContent = (c) => Object.values(c.needs).every((n) => n >= HEALTH.well);
/** How much it follows its god */
export function trust(c, n) { c.trust = clamp(c.trust + n, 0, 1000); }
export function train(c, muscle, fat = 0) { c.muscle = clamp(c.muscle + muscle, 0, 1000); c.fat = clamp(c.fat + fat, 0, 1000); }
/** Walking burns fat. */
export function exercise(c, way) { c.way += way; const n = idiv(c.way, 100 * M); if (n) { c.way -= n * 100 * M; train(c, n * C.wayMuscle, -n * C.wayFat); c.fit = clamp((c.fit ?? 0) + n * HEALTH.fit, 0, 1000); } }

/** Change the alignment; the same deed counts less every time (thousandths are kept in c.sway). */
export function sway(c, key, amount) {
  if (!amount) return;
  const k = c.habit[key] ?? 1000;
  c.habit[key] = idiv(k * C.habit, 1000);
  c.sway += amount * k;
  const n = idiv(c.sway, 1000) + 0;
  c.sway -= n * 1000;
  c.align = clamp(c.align + n, -1000, 1000);
}

/** The own pen it lies at, or null. */
export const penAt = (sim, c) => sim.nearest(c.x, c.z, 24 * M, 'building', (b) => BUILDINGS[b.type].perk === 'pen' && !b.site && sim.get(b.town)?.god === c.god);

export const maxHp = (c) => bySize(c, C.hp);
/** Part of a daily amount that falls on this tick (or on the last `every` ones), in whole numbers. */
export const perDay = (sim, n, every = 1) => Math.floor((n * sim.tick) / DAY) - Math.floor((n * (sim.tick - every)) / DAY);
/** Evening and night, like the sky (render/dayTime.js): 0 sunrise … 800 sunset … 1000. */
export const phase = (sim) => idiv(((dayTick(sim) + C.early) % DAY) * 1000, DAY);
export const isDark = (sim) => phase(sim) >= 800;
/** Bedtime of the creature: the night, and the day after a night it was robbed of. */
export const isNight = (sim) => isDark(sim) || sim.sys.clock?.beast > 0;

export function give(c, need, n) { c.needs[need] = clamp(c.needs[need] + n, 0, 1000); }

export function grow(c, n) {
  const before = maxHp(c);
  c.grow = clamp(c.grow + n, 0, 1000);
  if (c.hp > 0) c.hp += maxHp(c) - before;
}
/** Growth in the campaign, where a creature lives through eight lands */
const pace = (sim, n) => (sim.options.story ? idiv(n * C.storyGrowth, 1000) : n);
/** Eat something of this value (0 … 1000); full meals make it grow. */
export function feed(sim, c, value) {
  const n = Math.min(value, 1000 - c.needs.food), step = idiv(1000, pace(sim, C.growPerMeal));
  // Heavy meals settle, and what was more than hunger settles even more
  c.plump += n * C.mealFat + (value - n) * C.overFat;
  train(c, 0, idiv(c.plump, 1000));
  c.plump %= 1000;
  c.needs.food += n;
  c.meal += n;
  if (c.meal >= step) { grow(c, idiv(c.meal, step)); c.meal %= step; }
}

/** Everything that happens by itself. */
export function live(sim, c) {
  const asleep = c.act === 'sleep' && c.step === 2, out = c.act === 'faint';
  give(c, 'food', -perDay(sim, asleep ? idiv(C.decay.food, 2) : C.decay.food));
  give(c, 'rest', asleep || out ? perDay(sim, C.sleepRest) : -perDay(sim, idiv(C.decay.rest * (1000 - idiv(HEALTH.saved * (c.fit ?? 0), 1000)), 1000)));
  if (c.fit) c.fit = Math.max(0, c.fit - perDay(sim, HEALTH.slack));
  if (!asleep && !out) give(c, 'fun', -perDay(sim, C.decay.fun));
  const rests = asleep && !isGiven(sim), pen = rests ? penAt(sim, c) : null;
  grow(c, perDay(sim, idiv(pace(sim, C.growPerDay) * (isContent(c) ? HEALTH.content : 1000), 1000)) + (pen ? perDay(sim, pace(sim, C.growPen)) : 0));
  train(c, -perDay(sim, C.slack));
  c.dull = clamp(c.dull + (c.role === 'free' ? -perDay(sim, C.wakePerDay) : perDay(sim, C.dullPerDay)), 0, 1000);
  if (sim.tick % DAY === 0) {
    for (const k in c.habit) { c.habit[k] += C.habitBack; if (c.habit[k] >= 1000) delete c.habit[k]; }
    for (const k in c.lean) if (c.lean[k] < 0) c.lean[k] = Math.min(0, c.lean[k] + C.forgive);
  }
  if (out || c.hp <= 0) return; // struck down in this tick: it faints, it does not heal
  // Hunger makes it slow and stops healing, but never kills
  const full = maxHp(c), change = c.needs.food ? (pen ? C.penHeal : rests ? C.sleepHeal : C.heal) : 0;
  c.hp = clamp(c.hp + perDay(sim, idiv(full * change, 1000)), 0, full);
  if (c.weak && c.hp * 1000 >= full * C.recovered) c.weak = 0;
}

/** Turn a little towards an angle. */
export function turn(c, rot, most = 160) { c.rot = wrap(c.rot + clamp(turnTo(c.rot, rot), -most, most)); }
export const spin = (c, by) => { c.rot = (c.rot + by) % TURN; };

// ---------- in its paws ----------

/** Pick up a thing or person. It counts as held by its god. */
export function take(sim, c, e) {
  if (e.kind === 'tree') e.uprooted = 1;
  e.heldBy = c.god;
  c.holds = e.id;
  carryAlong(sim, c);
}
export const held = (sim, c) => (c.holds ? sim.get(c.holds) ?? null : null);
export function carryAlong(sim, c) {
  const e = held(sim, c);
  if (!e || e.heldBy === undefined) { c.holds = 0; return; }
  sim.move(e, c.x, c.z);
  e.y = Math.max(groundOf(sim, c.x, c.z), 0) + idiv(heightOf(c) * 11, 20);
}
/** Let go of the held thing; it then stands on the ground. @returns {any} the thing */
export function letGo(sim, c) {
  const e = held(sim, c);
  c.holds = 0;
  if (!e || e.heldBy === undefined) return null;
  clearFields(e, 'heldBy', 'y');
  return e;
}
/** Empty the paws: things are set down, resources become a pile. */
export function putDown(sim, c) {
  const e = letGo(sim, c);
  if (e?.kind === 'tree') replant(sim, e);
  if (c.carry && !sim.terrain.isWater(c.x, c.z)) addPile(sim, c.x, c.z, c.carry.res, c.carry.amount);
  c.carry = null;
}

// ---------- harm ----------

const FIERCE = /^(attack|duel|protect)|\.person$/, FIGHTS = /^(attack|protect)|\.person$|^steal$/;
/** Deeds against others: closed to a creature that keeps the peace. */
export const isFight = (deed) => FIGHTS.test(deed);
/** Beaten and not yet recovered (weak), or without a god to fight for (retired): it harms nobody, and nobody has to beat it. */
export const isPeaceful = (c) => !!(c.weak || c.retired);
/** Is it up to a fight? Who plays, dances or looks around frightens no soldier and holds no town. */
export const isMenacing = (sim, c) => c.act !== 'faint' && !isPeaceful(c) && (c.role === 'fight' || c.angry > sim.tick || FIERCE.test(c.act));

/** A blow against a creature; at 0 it faints (systems/creature.js). @param {number} [by] god @param {string} [cause] duel, or anything else */
export function hurtCreature(sim, c, amount, by = -1, cause = '') {
  if (c.act === 'faint' || !(amount > 0) || allied(sim, by, c.god)) return;
  // fat softens a blow a little, a defiant one grits its teeth
  amount = Math.max(1, idiv(idiv(amount * (1000 - (cause === 'duel' ? 0 : idiv(HEALTH.padded * c.fat, 1000))), 1000) * (1000 - VICE.hide * VICE.steps.filter((s) => c.vices?.defiance >= s).length), 1000));
  c.hp = Math.max(0, c.hp - amount);
  if (by >= 0 && by !== c.god) c.angry = sim.tick + C.angry;
  sim.emit('creatureHurt', { id: c.id, god: c.god, by, amount, cause, x: c.x, z: c.z });
}
/** Does it fight without killing? A purely good one always; the others not when they are beside themselves. */
export const spares = (c) => c.align >= CHARACTER.pure || (c.align >= CHARACTER.good && c.frantic?.kind !== 'wild');
/** Deeds that can only kill: nothing for a gentle creature, not even by order */
export const isDeadly = (deed) => /\.person$|^attack\.(lightning|fire)$/.test(deed);
/** How many soldiers find room around it. */
export const attackersAround = (c) => Math.max(3, idiv((radiusOf(c) + 700) * 6283, 1000 * C.attacker));
