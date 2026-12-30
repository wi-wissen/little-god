// Calling people to the flag, arming them, building engines, sending them home, merging.

import { clearFields } from '../../shape.js';
import { ARMS, ARMY, COURAGE } from '../../data/army.js';
import { SPARED, YIELD } from '../../data/creature.js';
import { M, dist2, idiv } from '../../fixed.js';
import { reachable, walk, walkTo } from '../../nav.js';
import { navGrid } from '../../navgrid.js';
import { addPerson, isAdult, isFree } from '../../town.js';
import { assign } from '../../work/crew.js';
import { interrupt } from '../people/life.js';
import { formation } from './march.js';
import { engineOf, forget, menOf, recruitsOf, topHp } from './roster.js';

/** Who can be called up? */
export const isCivil = (sim, p, town) => p.town === town && !p.platoon && !p.named && !!p.needs && !p.disciple && p.job !== 'breeder' && !p.vines && isFree(p) && p.act !== 'held' && p.act !== 'down' && isAdult(sim, p) && !(p.spared > sim.tick);
export const affordable = (town, arm) => { const { wood, ore } = ARMS[arm].cost; return Math.min(wood ? idiv(town.stock.wood, wood) : 9999, ore ? idiv(town.stock.ore, ore) : 9999); };
const pay = (town, arm) => { town.stock.wood -= ARMS[arm].cost.wood; town.stock.ore -= ARMS[arm].cost.ore; };

export function newPlatoon(sim, { god, town, arm, size, x, z, rot = 0 }) {
  const q = sim.add({
    kind: 'platoon', x, z, rot, god, town, arm, want: size, level: 1, xp: 0, order: '', target: 0, link: 0, mood: COURAGE.start,
    // open: people still to be called, ready: 1 after the muster, had and peak: men at the last look and at the start of a fight,
    // to: goal of the order, short: the way ends before a wall, next: tick of the next plan, busy: in a fight, wait: men left behind, leave and since: ticks
    open: size, ready: 0, had: 0, peak: size, to: [x, z], short: 0, next: 0, busy: 0, wait: 0, leave: 0, since: sim.tick, walls: 0, path: null,
    ...(arm === 'catapult' ? { work: 0, shotAt: 0, aim: 0 } : {}),
  });
  forget(sim);
  return q;
}

/** Make somebody a soldier at once (also for lands and tests). */
export function enlist(sim, q, p) {
  interrupt(sim, p);
  assign(sim, p, '', null);
  Object.assign(p, { platoon: q.id, job: 'soldier', disciple: 0, place: 0, goal: 0, act: 'march', anim: 'stand', recruit: 0, far: 0, post: null, on: 0, wall: 0 });
  p.maxHp = topHp(q.arm, q.level);
  p.hp = Math.max(1, idiv(p.hp * p.maxHp, 100));
  forget(sim);
}
/** A platoon that is ready at once, with people of its own: for lands, tests and measurements. */
export function addPlatoon(sim, town, arm, n, x, z, { level = 1, rot = 0 } = {}) {
  const q = newPlatoon(sim, { god: town.god, town: town.id, arm, size: n, x, z, rot });
  Object.assign(q, { level, open: 0, ready: 1, had: n, paid: 1 });
  for (let k = 0; k < n; k++) enlist(sim, q, addPerson(sim, town, x, z));
  if (arm === 'catapult') addEngine(sim, q, n);
  const { at } = formation(q, n, navGrid(sim));
  menOf(sim, q).forEach((p, k) => { const to = at(k); sim.move(p, to.x, to.z); });
  return q;
}
function addEngine(sim, q, crew) {
  sim.add({ kind: 'engine', platoon: q.id, x: q.x, z: q.z, rot: q.rot, hp: topEngine(q), crew, w: 3000, d: 4500, h: 2500 });
  forget(sim);
}
/** Back to ordinary life. */
export function release(sim, p) {
  const { hp, maxHp = 100 } = p;
  interrupt(sim, p);
  clearFields(p, 'platoon', 'recruit', 'maxHp', 'post', 'on', 'far', 'wall');
  p.job = '';
  p.hp = Math.max(1, Math.min(100, idiv(hp * 100, maxHp)));
  p.until = sim.tick;
}
/** He lays down his weapons before a creature and goes home; for the fight he counts as beaten. */
export function yieldTo(sim, p, by) {
  const q = sim.get(p.platoon), at = { x: p.x, z: p.z };
  release(sim, p);
  forget(sim);
  // he takes his time; until he stands again he still looks like a soldier (people.js)
  Object.assign(p, { spared: sim.tick + SPARED, sparedBy: by, job: 'soldier', act: 'down', anim: 'yield', until: sim.tick + YIELD });
  sim.emit('fell', { id: p.id, platoon: q?.id ?? 0, by, spared: 1, ...at });
  sim.emit('yielded', { id: p.id, god: q?.god ?? -1, by, arm: q?.arm ?? 'sword', ...at });
}
/** The end of a platoon; everybody left goes home. @param {string} [why] nothing: ordered by the god */
export function dissolve(sim, q, why = '') {
  const men = [...menOf(sim, q), ...recruitsOf(sim, q)], e = engineOf(sim, q);
  for (const p of men) release(sim, p);
  if (e) sim.remove(e);
  sim.remove(q);
  forget(sim);
  for (const o of sim.all('platoon')) if (o.link === q.id) Object.assign(o, { link: 0, order: '', target: 0, path: null });
  sim.emit(why ? 'platoonLost' : 'disbanded', { id: q.id, god: q.god, arm: q.arm, n: men.length, x: q.x, z: q.z, ...(why ? { why } : {}) });
}

/** Call the closest free people as far as the stock lasts. Once a second. */
function draft(sim, q, town, waiting) {
  const crew = q.arm === 'catapult', can = Math.min(q.open, ARMY.draft, crew ? q.open : affordable(town, q.arm) - waiting);
  if (can <= 0) return;
  const list = [];
  for (const p of sim.all('person')) if (isCivil(sim, p, q.town)) list.push({ p, d: dist2(p.x, p.z, q.x, q.z) });
  list.sort((a, b) => a.d - b.d || a.p.id - b.p.id);
  let n = 0;
  for (const { p } of list) {
    if (n >= can) break;
    if (!reachable(sim, p.x, p.z, q.x, q.z)) continue;
    interrupt(sim, p);
    assign(sim, p, '', null);
    Object.assign(p, { platoon: q.id, job: 'soldier', recruit: 1, act: 'muster', anim: 'walk' });
    q.open--; n++;
  }
  if (n) forget(sim);
}

/** Once a second while the platoon is not complete. */
export function gather(sim, q) {
  const town = sim.get(q.town), waiting = recruitsOf(sim, q).length;
  if (!town) return;
  const men = menOf(sim, q).length;
  // On the march nobody is called, but an order given before anybody has come waits for the first
  if (q.open > 0 && (!q.order || (!q.ready && !men))) draft(sim, q, town, waiting);
  if (q.ready) return;
  if (q.arm === 'catapult') {
    if (men >= idiv(ARMS.catapult.crew, 2) && !q.paid && affordable(town, q.arm) > 0) { pay(town, q.arm); q.paid = 1; sim.emit('engineStart', { id: q.id, god: q.god, x: q.x, z: q.z }); }
    if (!q.paid) return;
    q.work += men * 10;
    if (q.work < ARMS.catapult.build) return;
    addEngine(sim, q, men);
  } else if (q.open > 0 || waiting || !men) return;
  q.ready = 1;
  sim.emit('mustered', { id: q.id, god: q.god, arm: q.arm, n: men, x: q.x, z: q.z });
}
export const topEngine = (q) => idiv(ARMS.catapult.hp * topHp('sword', q.level), ARMS.sword.hp);

/** Somebody on the way to the flag. */
export function report(sim, q, p, look) {
  if (look && !p.path && dist2(p.x, p.z, q.x, q.z) > ARMY.arrived * ARMY.arrived) { if (!walkTo(sim, p, q.x, q.z, { near: 4 * M })) { release(sim, p); forget(sim); } else p.anim = 'walk'; return; }
  if (p.path) { if (walk(sim, p, ARMY.hurry) !== 'moving') p.path = null; return; }
  p.anim = 'stand';
  if (!look) return;
  if (q.arm !== 'catapult') { const town = sim.get(q.town); if (!town || affordable(town, q.arm) < 1) return; pay(town, q.arm); }
  enlist(sim, q, p);
  sim.emit('armed', { id: p.id, platoon: q.id, god: q.god, arm: q.arm, x: p.x, z: p.z });
}

/** q joins `to`, which keeps flag and level. */
export function merge(sim, q, to) {
  const a = menOf(sim, q), b = menOf(sim, to), all = a.length + b.length, rest = recruitsOf(sim, q), top = topHp(to.arm, to.level);
  if (all) to.mood = idiv(q.mood * a.length + to.mood * b.length, all);
  for (const p of a) { p.hp = Math.max(1, idiv(p.hp * top, p.maxHp)); p.maxHp = top; p.town = to.town; if (q.town !== to.town) p.home = 0; }
  for (const p of [...a, ...rest]) Object.assign(p, { platoon: to.id, path: null, aim: 0, post: null, on: 0, wall: 0, far: 0 });
  if (q.town === to.town) to.open += q.open; else for (const p of rest) release(sim, p);
  to.want += q.want;
  to.had += a.length; to.peak = Math.max(to.peak, all);
  for (const o of sim.all('platoon')) if (o.link === q.id) { o.link = to.id === o.id ? 0 : to.id; o.target = o.link; if (!o.link) o.order = ''; }
  sim.remove(q);
  forget(sim);
  sim.emit('merged', { id: to.id, from: q.id, god: to.god, n: all, x: to.x, z: to.z });
}
