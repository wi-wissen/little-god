// Fighting: whom a soldier goes for, blows, arrows, stones, experience and courage. All blows of a tick are collected and fall at the
// same time, so that nobody has an advantage from standing first in the list.

import { harm, livingTree } from '../miracles/harm.js';
import { ARMS, ARMY, ARROW, COURAGE as C, KNIFE, STONE, WALLTOP } from '../../data/army.js';
import { BUILDINGS, IMPACT } from '../../data/buildings.js';
import { PHYSICS } from '../../data/hand.js';
import { WONDERS } from '../../data/wonders.js';
import { SKIRMISH } from '../../data/rival.js';
import { M, TRIG, dist, dist2, heading, icos, idiv, isin, isqrt } from '../../fixed.js';
import { cellAt } from '../../navgrid.js';
import { allied } from '../../relations.js';
import { isFree, townOf } from '../../town.js';
import { walkable } from '../../nav.js';
import { arrowsOf, sightOf } from '../../weather.js';
import { edgeDist } from '../../work/shape.js';
import { damage } from '../build.js';
import { attackersAround, heightOf, hurtCreature, isMenacing } from '../creature.js';
import { kindle } from '../fire.js';
import { inInfluence } from '../influence.js';
import { shielded } from '../miracles/shield.js';
import { launch, onLand, stopFlight } from '../physics.js';
import { hurt } from '../people/life.js';
import { scare } from '../people/react.js';
import { detour, step } from './march.js';
import { engineOf, friendly, headOf, lift, menOf, roster, sides, strengths, topHp } from './roster.js';

export const isWall = (b) => b.kind === 'building' && (!!BUILDINGS[b.type].line || b.type === 'gate');
/** God whom a thing serves, −1 for none. */
export const ownerOf = (sim, e) => (e.kind === 'platoon' || e.kind === 'creature' || livingTree(e) ? e.god : e.kind === 'engine' ? sim.get(e.platoon)?.god ?? -1 : e.kind === 'town' ? e.god : sim.get(e.town)?.god ?? -1);
/** Distance to the skin or wall of a thing. */
export const gap = (p, t) => (t.w ? edgeDist(t, p.x, p.z) : Math.max(0, dist(p.x, p.z, t.x, t.z) - (t.kind === 'creature' ? idiv(heightOf(t), 5) : 0)));
const alive = (sim, t) => !!t && sim.get(t.id) === t && t.hp > 0 && isFree(t) && t.act !== 'faint' && !t.door;

// ---------- experience ----------

export function gain(sim, q, points) {
  if (points <= 0 || q.level >= ARMY.levels) return;
  q.xp += points;
  while (q.level < ARMY.levels && q.xp >= ARMY.next * q.level) {
    const was = topHp(q.arm, q.level);
    q.xp -= ARMY.next * q.level;
    q.level++;
    const now = topHp(q.arm, q.level);
    for (const p of menOf(sim, q)) { p.maxHp = now; p.hp += now - was; }
    sim.emit('levelUp', { id: q.id, god: q.god, arm: q.arm, level: q.level, x: q.x, z: q.z });
  }
  if (q.level >= ARMY.levels) q.xp = 0;
}
const sizeOf = (sim, q) => Math.max(ARMY.leastSize, menOf(sim, q).length);
function slain(sim, q, victim, level) {
  sim.emit('fell', { id: victim.id, platoon: victim.platoon ?? 0, by: q.god, x: victim.x, z: victim.z });
  if (victim.platoon && level > q.level - ARMY.weak) gain(sim, q, idiv(ARMY.kill * level, sizeOf(sim, q)));
}

// ---------- targets ----------

/** What the leader of linked platoons attacks: those behind him go for it as well, each arm from its own distance. Null: nothing to join. */
export function preyOf(sim, q) {
  const head = headOf(sim, q), t = head !== q && head.order === 'attack' ? sim.get(head.target) : null;
  return t && t.kind !== 'building' && t.act !== 'faint' && !friendly(sim, ownerOf(sim, t), q.god) ? t : null;
}

/** Living enemies around the flag within r: soldiers, engines, creatures that are up to a fight. */
function foesOf(sim, q, r) {
  const c = roster(sim), out = [], rr = r * r, far = (r + ARMY.pursue * 6) * (r + ARMY.pursue * 6);
  for (const o of sim.all('platoon')) {
    if (friendly(sim, o.god, q.god) || dist2(o.x, o.z, q.x, q.z) > far) continue;
    for (const list of [c.men, c.recruits]) for (const m of list.get(o.id) ?? []) if (dist2(m.x, m.z, q.x, q.z) <= rr && alive(sim, m)) out.push(m);
    const e = o.arm === 'catapult' ? engineOf(sim, o) : null;
    if (e && dist2(e.x, e.z, q.x, q.z) <= rr) out.push(e);
  }
  for (const b of sim.all('creature')) if (!friendly(sim, b.god, q.god) && alive(sim, b) && (b.id === (preyOf(sim, q)?.id ?? q.target) || isMenacing(sim, b)) && dist2(b.x, b.z, q.x, q.z) <= rr) out.push(b);
  return out;
}

/** Settlers of an enemy whom nobody protects on their way. Troops of a good god let them go; on its own ground no troop raises arms against people who were neighbours a moment ago. */
function settlersOf(sim, q, r) {
  const out = [];
  if (sim.gods[q.god]?.alignment > 0) return out;
  for (const g of sim.all('group')) {
    if (friendly(sim, g.god, q.god) || dist2(g.x, g.z, q.x, q.z) > 4 * r * r) continue;
    for (const id of g.people) { const p = sim.get(id); if (p?.town === 0 && alive(sim, p) && dist2(p.x, p.z, q.x, q.z) <= r * r && !inInfluence(sim, q.god, p.x, p.z)) out.push(p); }
  }
  return out;
}

/** Look around: everybody chooses an enemy. q.busy = is there a fight? */
export function look(sim, q, men, g) {
  const A = ARMS[q.arm], crew = q.arm === 'catapult', bow = q.arm === 'bow', holds = !q.order || q.order === 'garrison';
  const wall = q.order === 'garrison', t = q.target && q.order === 'attack' ? sim.get(q.target) : preyOf(sim, q);
  if (q.order === 'flee' || q.leave > sim.tick) { for (const p of men) p.aim = 0; q.busy = 0; return; }
  const r = crew ? 10 * M : idiv((wall ? A.sight + WALLTOP.range : holds ? A.sight : A.halt) * sightOf(sim), 1000), foes = foesOf(sim, q, r + ARMY.pursue), own = foes.length ? new Map(foes.map((e) => [e.id, e])) : null;
  if (t && !foes.includes(t) && (t.kind === 'person' || t.kind === 'engine') && alive(sim, t) && dist2(t.x, t.z, q.x, q.z) <= (r + ARMY.pursue) * (r + ARMY.pursue)) foes.push(t);
  if (!foes.length && !t && !crew && !wall) for (const p of settlersOf(sim, q, r)) foes.push(p);
  // Somebody unarmed who walks away is no fight: the flag goes on after them
  const prey = t?.kind === 'person' && !t.platoon ? t : null;
  // Buildings under attack, once the flag has come close
  const house = t?.kind === 'building' && gap(q, t) <= A.stand + 8 * M ? t : null;
  const crowd = new Map(), near = foes.map((e) => ({ e, in: dist2(e.x, e.z, q.x, q.z) <= r * r, reg: g.c.region[cellAt(e.x, e.z)] }));
  // In a fight a man goes on to the next enemy near him, even if that one stands outside the circle of the flag
  const beside = q.busy && !wall ? ARMY.beyond * ARMY.beyond : 0, most = bow ? ARMY.shooters : ARMY.around;
  let busy = 0, searches = ARMY.searches;
  for (const p of men) if (p.aim) crowd.set(p.aim, (crowd.get(p.aim) ?? 0) + 1);
  for (const p of men) {
    const reach = bow ? A.range + (p.on ? WALLTOP.range : 0) : KNIFE.range + 500, was = p.aim, old = was ? own?.get(was) ?? (house?.id === was ? null : foes.find((e) => e.id === was)) : null;
    if (old && alive(sim, old) && gap(p, old) <= reach) { if (old !== prey) busy++; p.far = 0; continue; }
    if (was) crowd.set(was, crowd.get(was) - 1);
    p.aim = 0;
    if (!isFree(p)) continue;
    let best = null, least = 0;
    const reg = foes.length ? g.c.region[cellAt(p.x, p.z)] : 0;
    for (const o of near) {
      const { e } = o, d2 = dist2(p.x, p.z, e.x, e.z);
      if (!o.in && e !== old && d2 > beside) continue;
      if (best && d2 >= least * least) continue;
      // Only archers reach what stands on or behind walls
      if (!bow && (e.on || o.reg !== reg)) continue;
      // There is room for some only, and no need for more
      if ((crowd.get(e.id) ?? 0) >= (e.kind === 'creature' ? (bow ? 999 : attackersAround(e)) : e.kind === 'engine' ? 2 * most : most)) continue;
      const d = isqrt(d2);
      if (wall && d > reach) continue;
      const s = d + (crowd.get(e.id) ?? 0) * (bow ? 800 : 1500);
      if (!best || s < least) { best = e; least = s; }
    }
    if (best) {
      if (best !== prey) busy++;
      // Somebody who does not get closer looks for a way around
      if (!bow || least > reach) {
        if (best.id === was && p.far && least > p.far - 500 && !p.path && searches > 0 && least > 5 * M) { searches--; detour(sim, p, q.god, best.x, best.z, 2 * M); }
        p.far = least;
      }
    } else best = house;
    if (best) { p.aim = best.id; crowd.set(best.id, (crowd.get(best.id) ?? 0) + 1); if (best.id !== was) p.path = null; }
  }
  q.busy = busy ? 1 : 0;
}

// ---------- blows ----------

/** One tick of a soldier with a target. @returns {boolean} false: nothing to do here */
export function combat(sim, q, p, g, blows) {
  const t = sim.get(p.aim);
  if (!alive(sim, t)) { p.aim = 0; p.path = null; return false; }
  const A = ARMS[q.arm], bow = q.arm === 'bow', d = gap(p, t), hand = q.arm === 'sword' ? A : KNIFE, close = d <= hand.range && !p.on && !t.on;
  if (close || (bow && d <= A.range + (p.on ? WALLTOP.range : 0))) {
    p.path = null;
    p.act = bow && !close ? 'shoot' : 'fight';
    p.anim = p.act;
    const w = bow && !close ? A : hand;
    if ((sim.tick + p.id * 7) % w.every) return true;
    p.rot = heading(t.x - p.x, t.z - p.z);
    if (w === A && bow) shoot(sim, q, p, t, d, blows); else {
      const n = lift(q.level, hand.damage);
      blows.push({ t, n: t.kind === 'building' ? (isWall(t) ? 0 : idiv(n * ARMY.raze, 1000)) : n, p, q });
    }
    return true;
  }
  if (p.on || q.order === 'garrison') return false;
  p.act = 'march'; p.anim = 'walk';
  if (p.path) { follow(sim, g, p, A.speed); return true; }
  let { x, z } = t;
  if (!t.w && d < 5 * M) {
    // The last steps lead around the enemy, so that they do not stand inside each other
    const a = heading(p.x - t.x, p.z - t.z) + ((p.id * 397) % 1200) - 600, r = 1000 + (t.kind === 'creature' ? idiv(heightOf(t), 5) : 0);
    x += idiv(isin(a) * r, TRIG); z += idiv(icos(a) * r, TRIG);
  }
  step(sim, g, p, x, z, A.speed);
  return true;
}
/** Along the own way of a single soldier. */
export function follow(sim, g, p, speed) {
  const [x, z] = p.path;
  if (dist2(p.x, p.z, x, z) < 400 * 400) p.path.splice(0, 2); else if (!step(sim, g, p, x, z, speed)) p.path = [];
  if (!p.path.length) { p.path = null; p.far = 0; }
}

function shoot(sim, q, p, t, d, blows) {
  const A = ARMS.bow, fire = q.level >= ARROW.fireFrom ? 1 : 0;
  let chance = ARROW.hit - idiv(ARROW.far * Math.min(d, A.range), A.range);
  if (t.anim === 'walk' || t.anim === 'run') chance -= ARROW.moving;
  if (t.on) chance -= ARROW.cover;
  chance = idiv(chance * arrowsOf(sim), 1000);
  const hit = sim.rng.int(1000) < chance, land = sim.terrain, off = hit ? 0 : 1500, wall = p.on ? sim.get(p.wall)?.h ?? 0 : 0;
  sim.emit('shot', {
    id: p.id, god: q.god, arm: 'bow', fire, x: p.x, y: land.heightAt(p.x, p.z) + wall + 1500, z: p.z,
    tx: t.x + (p.id % 2 ? off : -off), ty: land.heightAt(t.x, t.z) + (t.w ? idiv(t.h, 2) : 1000) + (t.on ? sim.get(t.wall)?.h ?? 0 : 0), tz: t.z + off,
  });
  if (!hit) return;
  if (t.kind !== 'building') blows.push({ t, n: lift(q.level, A.damage), p, q });
  if (fire && sim.rng.int(1000) < (t.kind === 'building' ? ARROW.fireHouse : ARROW.fire)) blows.push({ t, n: 0, p, q, lit: 1 });
}

/** Damage to an engine. @param {number} by god @returns {boolean} broken */
export function hurtEngine(sim, e, n, by) {
  if (sim.get(e.id) !== e || n <= 0 || allied(sim, by, ownerOf(sim, e))) return false;
  e.hp = Math.max(0, e.hp - n);
  sim.emit('engineHit', { id: e.id, god: ownerOf(sim, e), amount: n, by, x: e.x, z: e.z });
  if (e.hp > 0) return false;
  sim.remove(e);
  sim.emit('engineLost', { id: e.id, platoon: e.platoon, by, x: e.x, z: e.z });
  return true;
}

/** Free play: does a soldier stand before the centre of his own god? */
function atHome(sim, p) {
  if (!sim.def?.free) return false;
  const god = sim.get(p.platoon)?.god ?? -1, r = SKIRMISH.shelter.r;
  return god >= 0 && sim.list('town').some((t) => t.god === god && dist2(t.x, t.z, p.x, p.z) <= r * r);
}
/** Harm of a platoon to anything. @param {any} from place of the attacker, for domes */
export function wound(sim, q, t, amount, from) {
  if (amount <= 0 || t.named || !alive(sim, t)) return;
  const n = shielded(sim, t.x, t.z, t.platoon && atHome(sim, t) ? idiv(amount * SKIRMISH.shelter.harm, 1000) : amount, from);
  if (n <= 0) return;
  const level = sim.get(t.platoon ?? 0)?.level ?? 1;
  if (t.kind === 'person') { if (hurt(sim, t, n, t.platoon ? 'battle' : 'slain', q.god)) slain(sim, q, t, level); }
  else if (t.kind === 'creature') { hurtCreature(sim, t, n, q.god); if (!t.hp) gain(sim, q, idiv(ARMY.creature, sizeOf(sim, q))); }
  else if (t.kind === 'engine') { if (hurtEngine(sim, t, n, q.god) && level > q.level - ARMY.weak) gain(sim, q, idiv(5 * ARMY.kill * level, sizeOf(sim, q))); }
  else if (t.kind === 'building' && damage(sim, t, n, q.god)) gain(sim, q, ARMY.house);
}
/** All blows of this tick. */
export function settle(sim, blows) {
  const loud = new Map();
  for (const b of blows) {
    if (b.lit) { if (sim.get(b.t.id) === b.t && !b.t.on) kindle(sim, b.t, b.q.god); continue; }
    wound(sim, b.q, b.t, b.n, b.p);
    if (b.p.act === 'fight') loud.set(b.q, b.p);
  }
  for (const [q, p] of loud) {
    if ((sim.tick + q.id) % 10 < 3) sim.emit('clash', { id: q.id, god: q.god, x: p.x, z: p.z });
    if ((sim.tick + q.id) % ARMY.scareEvery === 0) scare(sim, p.x, p.z, ARMY.scare);
  }
}

// ---------- engines ----------

/** What the engine throws at: the target of its order, else engines and platoons in reach. */
export function aimEngine(sim, q, e) {
  const A = ARMS.catapult, t = q.order === 'siege' || q.order === 'attack' ? sim.get(q.target) : null, fits = (o) => { const d = gap(e, o); return d <= A.range && d >= STONE.near; };
  if (t && t.kind !== 'platoon') { q.aim = t.hp > 0 && fits(t) ? t.id : 0; if (q.aim) return; }
  let best = null, least = 0;
  for (const o of foesOf(sim, q, A.range)) { const d = dist(e.x, e.z, o.x, o.z) - (o.kind === 'engine' ? 30 * M : 0) + (t && o.platoon !== t.id ? 60 * M : 0); if ((!best || d < least) && fits(o)) { best = o; least = d; } }
  q.aim = best?.id ?? 0;
}
export function fire(sim, q, e, crew) {
  const t = q.aim ? sim.get(q.aim) : null;
  if (!t || !(t.hp > 0) || crew < 3 || sim.tick - q.shotAt < idiv(ARMS.catapult.every * ARMS.catapult.crew, crew)) return;
  const d = dist(e.x, e.z, t.x, t.z), off = idiv(d * STONE.spread, 1000), x = onLand(t.x + sim.rng.range(-off, off)), z = onLand(t.z + sim.rng.range(-off, off));
  const y = sim.terrain.heightAt(e.x, e.z) + 3000, ty = sim.terrain.heightAt(x, z) + (t.w ? idiv(t.h, 2) : 0), n = Math.max(STONE.least, idiv(d, STONE.pace));
  q.shotAt = sim.tick;
  e.rot = heading(t.x - e.x, t.z - e.z);
  const s = sim.add({ kind: 'rock', x: e.x, z: e.z, rot: e.rot, size: STONE.size, ore: 0, shot: q.id });
  launch(sim, s, { x: e.x, y, z: e.z, vx: idiv(x - e.x, n) + 0, vy: idiv(ty - y, n) + idiv(PHYSICS.gravity * n, 2), vz: idiv(z - e.z, n) + 0 }, q.god);
  sim.emit('shot', { id: s.id, god: q.god, arm: 'catapult', fire: q.level >= ARROW.fireFrom ? 1 : 0, x: e.x, y, z: e.z, tx: x, ty, tz: z });
}
/** A flying body has struck: stones of engines burst, engines suffer from every rock. */
export function burst(sim, body, hit, speed) {
  if (!body.shot) {
    if (hit?.kind !== 'engine' || speed < IMPACT.minSpeed) return;
    const mass = body.kind === 'rock' ? idiv(PHYSICS.mass.rock * body.size, 1000) : PHYSICS.mass[body.kind] ?? 100;
    if (mass >= IMPACT.minMass) hurtEngine(sim, hit, idiv(mass * speed, IMPACT.divisor), sim.sys.physics.bodies[body.id]?.by ?? -1);
    return;
  }
  const q = sim.get(body.shot), by = sim.sys.physics.bodies[body.id]?.by ?? -1, { x, z } = body, whose = q ?? { god: by, level: 1, id: 0, arm: 'catapult', xp: 0 };
  // build.js has already taken the damage of an ordinary rock
  if (hit?.kind === 'building') {
    const n = lift(whose.level, ARMS.catapult.damage) - (speed < IMPACT.minSpeed ? 0 : idiv(idiv(PHYSICS.mass.rock * body.size, 1000) * speed, IMPACT.divisor));
    if (sim.get(hit.id) !== hit) gain(sim, whose, ARMY.house); else wound(sim, whose, hit, n, body);
  } else if (hit?.kind === 'engine') wound(sim, whose, hit, lift(whose.level, STONE.engine), body);
  for (const m of sim.near(x, z, WONDERS.worldtree.blast, 'wonder')) {
    if (livingTree(m) && !friendly(sim, m.god, by)) harm(sim, m, lift(whose.level, ARMS.catapult.damage), 'catapult', by);
  }
  // Stones of seasoned crews come down burning
  if (whose.level >= ARROW.fireFrom && hit?.kind === 'building' && sim.get(hit.id) === hit && sim.rng.int(1000) < ARROW.fireStone) kindle(sim, hit, by);
  if (hit?.kind === 'person' && !(hit.hp > 0) && hit.platoon) slain(sim, whose, hit, sim.get(hit.platoon)?.level ?? 1);
  for (const p of sim.near(x, z, STONE.r, 'person')) if (p !== hit && !friendly(sim, ownerOf(sim, p), by)) wound(sim, whose, p, lift(whose.level, STONE.blast), body);
  for (const c of sim.all('creature')) if (!friendly(sim, c.god, by) && gap({ x, z }, c) <= STONE.r) wound(sim, whose, c, lift(whose.level, STONE.creature), body);
  stopFlight(sim, body);
  sim.remove(body);
  sim.emit('siegeHit', { x, z, id: hit?.id ?? 0, god: by });
}

// ---------- courage ----------

/** Once a second. */
export function courage(sim, q, men) {
  const n = men.length, lost = Math.max(0, q.had - n);
  q.had = n;
  if (lost) q.mood = Math.max(0, q.mood - idiv(C.loss * lost, Math.max(10, q.peak)));
  const side = sides(sim, strengths(sim, q.x, q.z, C.r, q.god), q.god), own = Math.max(1, side.own), { foe } = side;
  if (!foe) q.peak = n;
  let goal = C.base + C.level * q.level + (q.order === 'garrison' ? C.wall : 0) - (men[0]?.needs?.food === 0 ? C.hungry : 0);
  for (const c of sim.all('creature')) if (c.act !== 'faint' && dist2(c.x, c.z, q.x, q.z) <= C.r * C.r) goal += friendly(sim, c.god, q.god) ? C.creature : isMenacing(sim, c) ? -C.monster : 0;
  if (foe > own) goal -= Math.min(C.oddsMost, idiv((foe - own) * C.odds, own));
  goal = Math.max(0, Math.min(100, goal));
  q.mood += q.mood < goal ? 1 : q.mood > goal ? -Math.min(2, q.mood - goal) : 0;
  if (q.order === 'flee') {
    if (sim.tick - q.since < C.least || foe) { if (sim.tick - q.since < 600) { if (!q.path && foe) runAway(sim, q); return; } }
    Object.assign(q, { order: '', mood: Math.max(q.mood, C.rally), path: null, target: 0, since: sim.tick });
    sim.emit('rally', { id: q.id, god: q.god, x: q.x, z: q.z });
  } else if (q.mood < C.flee && foe && n && q.order !== 'garrison') {
    Object.assign(q, { order: 'flee', target: 0, link: 0, since: sim.tick, busy: 0 });
    runAway(sim, q);
    sim.emit('rout', { id: q.id, god: q.god, n, x: q.x, z: q.z });
  }
}
/** Away from the enemy, best towards home. */
function runAway(sim, q) {
  let x = 0, z = 0, n = 0;
  for (const p of foesOf(sim, q, C.r)) { x += p.x; z += p.z; n++; }
  const home = townOf(sim, q.god), away = n ? heading(q.x - idiv(x, n), q.z - idiv(z, n)) : home ? heading(home.x - q.x, home.z - q.z) : q.rot + 2048;
  q.path = null;
  for (const turn of [0, 400, -400, 900, -900]) {
    const tx = q.x + idiv(isin(away + turn) * C.way, TRIG), tz = q.z + idiv(icos(away + turn) * C.way, TRIG);
    if (sim.terrain.inside(tx, tz) && walkable(sim, tx, tz) && detour(sim, q, q.god, tx, tz, 2 * M)) return;
  }
}
