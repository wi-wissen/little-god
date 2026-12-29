// Changing what stands in a world. Every function takes a world and gives a new one, or the same one when nothing can be done; History
// remembers the way there and back. No picture, no page.

import { M, clamp, dist2, wrap } from '../fixed.js';
import { BUILDINGS } from '../data/buildings.js';
import { Rng } from '../rng.js';
import { SIZE } from '../terrain.js';
import { edgeDist } from '../work/shape.js';
import { lay } from './ground.js';
import { footprints, planOf, reachOf } from './plans.js';
import { PROPS, RELICS, SPECIES, full, isName, readThing } from './world.js';

/** Places are kept in steps of 10 cm: exact enough for every hand, and short in the script */
const fine = (v) => clamp(Math.round(v / 100) * 100, 0, SIZE - 100);
/** Trees and rocks keep so far away from buildings (mm) */
const ROOM = 2500;
const TOWN_NAMES = ['alder', 'brook', 'clover', 'dune', 'elder', 'fern', 'gorse', 'heath', 'iris', 'juniper', 'kelp', 'larch'];

export const thingOf = (world, id) => world.things.find((t) => t.id === id) ?? null;
export const homeOf = (world) => world.things.find((t) => t.kind === 'town' && t.god === 0) ?? null;
const names = (world, but) => new Set(world.things.filter((t) => t.name && t.id !== but).map((t) => t.name));

/** Any text → a name scripts can use; '' when nothing of it is left */
export function nameFrom(text) {
  const plain = String(text).replace(/[äöüÄÖÜß]/g, (c) => ({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss' })[c]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\W+/g, '_').replace(/^[^A-Za-z]+/, '').replace(/_+$/, '').slice(0, 30);
  return isName(plain) ? plain : '';
}
/** first, first2, first3 … whatever is still free */
function freeName(world, first) { const taken = names(world); if (!taken.has(first)) return first; for (let n = 2; ; n++) if (!taken.has(first + n)) return first + n; }

/** Without trees and rocks where the buildings of a town stand */
function makeRoom(things, town) {
  const prints = footprints(town), r = reachOf(town) + ROOM;
  return things.filter((t) => (t.kind !== 'tree' && t.kind !== 'rock') || dist2(t.x, t.z, town.x, town.z) > r * r || prints.every((b) => edgeDist(b, t.x, t.z) > ROOM));
}

/** What is missing in a new thing: name, inhabitants, the next relic that is still free … */
function complete(world, { kind, ...o }) {
  if (kind === 'town') {
    const god = o.god ?? -1, size = o.size ?? 'medium', free = [1, 2, 3].find((g) => !world.things.some((t) => t.kind === 'town' && t.god === g));
    const t = { kind, people: 'lindra', rot: 0, ...o, god: god > 0 ? free ?? 3 : god, size };
    if (t.god > 0) Object.assign(t, { people: 'fjell', mind: 'warlike', skill: 1, ...o, god: t.god, size });
    return { ...t, n: o.n ?? planOf(t).people, name: o.name ?? (god === 0 ? 'home' : freeName(world, TOWN_NAMES.find((n) => !names(world).has(n)) ?? 'village')) };
  }
  if (kind === 'tree') return { kind, species: SPECIES[0], size: 900, ...o };
  if (kind === 'rock') return { kind, size: 1000, ...o };
  if (kind === 'herd') return { kind, species: 'sheep', n: 6, ...o };
  if (kind === 'relic') return { kind, relic: RELICS.find((r) => !world.things.some((t) => t.relic === r)) ?? RELICS[0], ...o };
  if (kind === 'prop') return { kind, type: PROPS[0], rot: 0, ...o };
  if (kind === 'guest') return { kind, name: freeName(world, 'guest'), age: 30, sex: 0, ...o };
  return { kind, name: freeName(world, 'place'), ...o };
}

/**
 * Put a thing into the world. There is only one own town: a second one moves it.
 * @param {any} o { kind, x, z, … }; what is missing is filled in @returns {{ world: any, id: number, code: string }} code: why not, '' when it stands
 */
export function place(world, o) {
  const x = fine(o.x), z = fine(o.z);
  if (o.kind === 'town' && o.god === 0 && homeOf(world)) { const { id } = homeOf(world); return { world: move(world, id, x, z), id, code: '' }; }
  const thing = readThing({ ...complete(world, o), id: world.next, x, z });
  if (o.kind === 'town' && o.god > 0 && world.things.filter((t) => t.kind === 'town' && t.god > 0).length >= 3) return { world, id: 0, code: 'rivals' };
  if (full(world.things, thing)) return { world, id: 0, code: 'full' };
  return { world: { ...world, next: world.next + 1, things: [...(thing.kind === 'town' ? makeRoom(world.things, thing) : world.things), thing] }, id: thing.id, code: '' };
}

/** Replace one thing in its place in the list. */
function replace(world, id, thing) {
  const old = thingOf(world, id);
  if (!old || !thing) return world;
  const next = readThing(thing);
  if (JSON.stringify(next) === JSON.stringify(old)) return world;
  const things = world.things.map((t) => (t === old ? next : t));
  return { ...world, things: next.kind === 'town' ? makeRoom(things, next) : things };
}
export const move = (world, id, x, z) => { const t = thingOf(world, id); return replace(world, id, t && { ...t, x: fine(x), z: fine(z) }); };
export const canTurn = (t) => t?.kind === 'town' || t?.kind === 'prop';
/** @param {number} by 1/4096 turns */
export const turn = (world, id, by) => { const t = thingOf(world, id); return replace(world, id, t && (canTurn(t) ? { ...t, rot: wrap(t.rot + by) } : t)); };
/** Other values for a thing. A new size gives a town the plan and the people of that size. */
export function change(world, id, patch) {
  const t = thingOf(world, id);
  if (!t) return world;
  const next = { ...t, ...patch };
  if (t.kind === 'town' && patch.size && (patch.size !== t.size || t.buildings)) { for (const k of ['buildings', 'stock', 'threshold']) delete next[k]; next.n = patch.n ?? planOf(next).people; }
  const now = replace(world, id, next);
  return patch.name && t.name && patch.name !== t.name ? { ...now, story: renamed(world.story, t.name, patch.name) } : now;
}
/** The story goes on speaking of the same town, place or guest. Names that also mean something else in a script stay; the check then says so. */
function renamed(story, old, name) { return Object.hasOwn(BUILDINGS, old) || !isName(old) ? story : story.replace(new RegExp(`(?<=["'](?:who:)?)${old}(?=["'])`, 'g'), name); }
/** @param {number[]} ids */
export const remove = (world, ids) => { const things = world.things.filter((t) => !ids.includes(t.id)); return things.length === world.things.length ? world : { ...world, things }; };

/** Trees and rocks under a brush go. */
export const clear = (world, x, z, r) => remove(world, world.things.filter((t) => (t.kind === 'tree' || t.kind === 'rock') && dist2(t.x, t.z, x, z) <= r * r).map((t) => t.id));

/** A grove or a field of rocks: up to n more in the circle, where they can stand. heightAt(x, z) in mm */
export function sow(world, { kind, species, x, z, r, n }, heightAt) {
  const rng = new Rng(world.next * 31 + 7), gap = kind === 'tree' ? 3200 : 5000, towns = world.things.filter((t) => t.kind === 'town').map((t) => ({ t, prints: footprints(t), r: reachOf(t) + ROOM }));
  const near = world.things.filter((t) => (t.kind === 'tree' || t.kind === 'rock') && Math.abs(t.x - x) <= r + gap && Math.abs(t.z - z) <= r + gap);
  let now = world;
  for (let tries = n * 8, left = n; tries > 0 && left > 0; tries--) {
    const px = fine(x + rng.range(-r, r)), pz = fine(z + rng.range(-r, r));
    if (dist2(px, pz, x, z) > r * r || heightAt(px, pz) < 900 || near.some((t) => dist2(t.x, t.z, px, pz) < gap * gap)) continue;
    if (towns.some((o) => dist2(px, pz, o.t.x, o.t.z) < o.r * o.r && o.prints.some((b) => edgeDist(b, px, pz) < ROOM))) continue;
    const put = place(now, kind === 'tree' ? { kind, species, x: px, z: pz, size: rng.range(6, 10) * 100 } : { kind, x: px, z: pz, size: rng.range(6, 14) * 100 });
    if (put.code) break;
    now = put.world; near.push(thingOf(now, put.id)); left--;
  }
  return now;
}

/** The way there and back: { world before, world after, patch of the ground }. */
export class History {
  /** @param {{ world: any, grids: any }} state */
  constructor({ world, grids }, most = 100) { this.world = world; this.grids = grids; this.most = most; this.back = []; this.ahead = []; }
  get canUndo() { return this.back.length > 0; }
  get canRedo() { return this.ahead.length > 0; }
  /** @param {any} world new or unchanged world @param {any} [patch] end() of a stroke that is already in the grids @returns {boolean} was there anything to remember? */
  add(world, patch = null) {
    if (world === this.world && !patch) return false;
    this.back.push({ from: this.world, to: world, patch });
    if (this.back.length > this.most) this.back.shift();
    this.ahead = [];
    this.world = world;
    return true;
  }
  /** @returns {{ patch: any }|null} the step that was taken */
  undo() { const s = this.back.pop(); if (!s) return null; if (s.patch) lay(this.grids, s.patch, 'before'); this.world = s.from; this.ahead.push(s); return s; }
  redo() { const s = this.ahead.pop(); if (!s) return null; if (s.patch) lay(this.grids, s.patch, 'after'); this.world = s.to; this.back.push(s); return s; }
}

export const STEP_TURN = 256;
export const metres = (mm) => Math.round(mm / M);
