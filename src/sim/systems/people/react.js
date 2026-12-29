// Reactions: fear, the hand of a god, being carried and set down.

import { GAZE } from '../../data/creature.js';
import { PEOPLE as P } from '../../data/people.js';
import { M, TRIG, rotate, dist2, heading, icos, idiv, isin } from '../../fixed.js';
import { walkTo, walkable } from '../../nav.js';
import { face, isAdult, isFree } from '../../town.js';
import { makeDisciple } from '../../work.js';
import { begin, rest, isChild } from './day.js';
import { indoors, interrupt, leaveTown, lieDown, shake } from './life.js';

const away = (p, x, z, turn, way) => { const a = heading(p.x - x, p.z - z) + turn; return { x: p.x + idiv(isin(a) * way, TRIG), z: p.z + idiv(icos(a) * way, TRIG) }; };

export const canFlee = (sim, p) => isFree(p) && !p.platoon && !p.extra && !indoors(p) && p.act !== 'down' && !(p.act === 'flee' && p.until > sim.tick);

/** Run away from a place. */
export function flee(sim, p, x, z) {
  if (!canFlee(sim, p)) return;
  for (const turn of [sim.rng.range(-300, 300), 700, -700]) {
    const to = away(p, x, z, turn, P.fleeWay);
    if (walkable(sim, to.x, to.z) && begin(sim, p, 'flee', to.x, to.z, { ticks: P.fleeTicks })) return;
  }
  interrupt(sim, p);
  p.act = 'flee'; p.anim = 'flee'; p.until = sim.tick + P.fleeTicks;
}
/** Everybody around a place flees from it. */
export function scare(sim, x, z, r = P.scareRadius, except = 0) { for (const p of sim.near(x, z, r, 'person')) if (p.id !== except) flee(sim, p, x, z); }

/** Set down gently by the hand: shaken off, a disciple is dismissed; else new town, new vocation; at the centre a disciple is dismissed. */
function setDown(sim, p, { god, x, z, shaken }) {
  interrupt(sim, p);
  if (p.platoon) return; // back to the flag
  if (p.extra) { p.act = 'held'; return; } // trifles.js goes on from there
  if (shaken) { shake(sim, p); return; }
  let town = null, bd = 0;
  for (const t of sim.all('town')) { const d = dist2(x, z, t.x, t.z); if (!town || d < bd) { town = t; bd = d; } }
  if (town && town.id !== p.town && town.god === god && bd <= P.joinRadius * P.joinRadius) leaveTown(sim, p, town.id);
  if (!isAdult(sim, p) || sim.get(p.town)?.god !== god) return;
  const c = sim.nearest(x, z, 20 * M, 'building', (b) => b.type === 'centre' && b.town === p.town && at(b, x, z));
  if (c) { shake(sim, p); return; }
  // A founder of families gets p.goal = partner; housing.js brings the two together
  const job = makeDisciple(sim, p, x, z);
  if (job) sim.emit('disciple', { id: p.id, job });
}
/** On or right beside a building? */
function at(b, x, z) { const o = rotate(x - b.x, z - b.z, -b.rot); return Math.abs(o.x) < idiv(b.w, 2) + P.atCentre && Math.abs(o.z) < idiv(b.d, 2) + P.atCentre; }

/** What hand and physics reported in this tick. */
export function heed(sim) {
  // Grows while people react; only the events up to here matter
  const n = sim.events.length;
  for (let i = 0; i < n; i++) {
    const e = sim.events[i];
    if (e.type === 'impact') { if (e.speed >= P.scareSpeed) scare(sim, e.x, e.z, P.scareRadius, e.id); continue; }
    if (e.type !== 'grabbed' && e.type !== 'setDown' && e.type !== 'rest' && e.type !== 'thrown' && e.type !== 'pushed') continue;
    const p = sim.get(e.id);
    if (p?.kind !== 'person') continue;
    if (e.type === 'grabbed' || e.type === 'pushed') seize(sim, p);
    else if (e.type === 'thrown') scare(sim, e.x, e.z, P.scareRadius, e.id);
    else if (!isFree(p)) continue;
    else if (e.type === 'setDown') setDown(sim, p, e);
    else lieDown(sim, p);
  }
}
/** In the hand or in the air: struggling. */
export function seize(sim, p) { p.door = undefined; interrupt(sim, p); p.act = 'held'; p.anim = 'flee'; }

const LAZY = new Set(['idle', 'play', 'wander', 'chat', 'sit', 'dance']);
const FIERCE = /^attack|\.person$/;

/** The creature that has let him live, if it is still about */
const saviour = (sim, p) => (p.spared > sim.tick ? sim.list('creature').find((c) => c.god === p.sparedBy && c.act !== 'faint' && dist2(p.x, p.z, c.x, c.z) <= GAZE.r * GAZE.r) : null);
/** He stands and looks after it for a while. */
export function gaze(sim, p) {
  const c = saviour(sim, p);
  if (!c) return;
  interrupt(sim, p);
  p.act = 'gaze'; p.anim = 'stand'; p.until = sim.tick + GAZE.ticks;
  face(p, c.x, c.z);
}

/** Part of every thought. @returns {boolean} reacted */
export function react(sim, p) {
  if (indoors(p) || p.act === 'down') return false;
  if (sim.count('fire')) { const f = sim.nearest(p.x, p.z, P.fireRadius, 'fire'); if (f) { flee(sim, p, f.x, f.z); return true; } }
  for (const c of sim.list('creature')) if (FIERCE.test(c.act) && !(p.spared > sim.tick && p.sparedBy === c.god) && dist2(p.x, p.z, c.x, c.z) < P.monsterRadius * P.monsterRadius) { flee(sim, p, c.x, c.z); return true; }
  if (p.act === 'gaze') { const c = saviour(sim, p); if (c) face(p, c.x, c.z); return !!c && sim.tick < p.until; }
  if (p.act === 'follow') return sim.tick < p.until && follow(sim, p);
  if (!LAZY.has(p.act)) return false;
  const r2 = P.handRadius * P.handRadius;
  for (const { id, hand: h, alignment } of sim.gods) {
    if (dist2(p.x, p.z, h.x, h.z) > r2 || sim.rng.int(4)) continue;
    if (alignment <= P.evilAlign) cower(sim, p, h);
    else if (isChild(sim, p)) { interrupt(sim, p); p.act = 'follow'; p.aim = id; p.until = sim.tick + sim.rng.range(80, 200); follow(sim, p); }
    else { interrupt(sim, p); face(p, h.x, h.z); p.act = 'wave'; p.anim = 'wave'; p.until = sim.tick + 30; }
    return true;
  }
  return false;
}

function cower(sim, p, h) {
  const to = away(p, h.x, h.z, 0, 6 * M);
  if (sim.rng.int(2) && walkable(sim, to.x, to.z) && begin(sim, p, 'back', to.x, to.z)) return;
  interrupt(sim, p);
  face(p, h.x, h.z);
  p.act = 'kneel'; p.anim = 'kneel'; p.until = sim.tick + 50;
}

/** Children run after a friendly hand. */
function follow(sim, p) {
  const h = sim.gods[p.aim].hand, d = dist2(p.x, p.z, h.x, h.z);
  if (d > 4 * P.handRadius * P.handRadius) { rest(sim, p, 20); return true; }
  if (d > 3 * M * 3 * M && walkable(sim, h.x, h.z) && walkTo(sim, p, h.x, h.z, { near: 2 * M })) { p.step = 0; p.anim = 'walk'; return true; }
  p.path = null; p.step = 1; p.anim = 'wave';
  face(p, h.x, h.z);
  return true;
}
