// Platoons, soldiers, siege engines, fighting, conquest (docs/SPIELREGELN.md, section 10).
//
// A platoon (types.js) is a flag with orders; its people are ordinary people with { platoon }. Parts: roster (who belongs to it,
// strength), muster (calling, arming, sending home), march (ways, gates, formation), fight (targets, blows, courage), siege (conquest,
// warning). More state of a platoon: army/muster.js. More fields of a soldier: recruit 1 on the way to the flag, maxHp, aim: enemy,
// post [x, z] and wall: place on a wall, on: 1 up there, far: distance at the last look, path only for detours.
// Orders besides types.js: 'flee' until they rally. Events besides types.js: armed, engineStart, engineHit, engineLost, disbanded, merged, rout, rally.

import { livingTree } from './miracles/harm.js';
import { dayTick } from '../clock.js';
import { ARMS, ARMY, ARROW, COURAGE, WALLTOP } from '../data/army.js';
import { PEOPLE } from '../data/people.js';
import { DAY, M, dist, dist2, idiv, rotate, turnTo, wrap } from '../fixed.js';
import { walk, walkable } from '../nav.js';
import { marchOf } from '../weather.js';
import { isDone, isFree } from '../town.js';
import { placeOn } from '../work/shape.js';
import { inInfluence } from './influence.js';
import { die, hurt } from './people/life.js';
import { share } from './people/needs.js';
import { allied, peaceLeft, stanceOf } from '../relations.js';
import { aimEngine, burst, combat, courage, fire, follow, isWall, look, ownerOf, preyOf, settle } from './army/fight.js';
import { detour, formation, ground, plan, step } from './army/march.js';
import { affordable, dissolve, gather, isCivil, merge, newPlatoon, report } from './army/muster.js';
import { engineOf, feud, friendly, headOf, isVassal, menOf, platoonsOf, recruitsOf, strengthAt } from './army/roster.js';
import { besiege, centreOf, watch } from './army/siege.js';

export { platoonsOf, strengthAt };
export { engineOf, headOf, menOf } from './army/roster.js';
export { addPlatoon, enlist } from './army/muster.js';
export { hurtEngine } from './army/fight.js';
export { siegeTime } from './army/siege.js';

// ---------- orders ----------

/** What an order means: { order, target } or { error }. Linked platoons act together: it is an order for the one the others follow. */
export function meaning(sim, q, at) {
  q = headOf(sim, q);
  if (!at) return { order: 'move', target: 0 };
  let e = sim.get(at);
  if (!e || e === q) return { error: 'err.army.target' };
  if (e.kind === 'person' && e.platoon) e = sim.get(e.platoon) ?? e;
  if (e.kind === 'engine') e = sim.get(e.platoon) ?? e;
  if (e.kind === 'town') e = centreOf(sim, e.id) ?? e;
  if (e.type === 'centre' && (stanceOf(sim, q.god, ownerOf(sim, e)) === 'truce' || (peaceLeft(sim, q.god, ownerOf(sim, e)) && !allied(sim, q.god, ownerOf(sim, e))))) return { error: 'err.army.truce' };
  // Taking a building of a vassal is an attack, his people and platoons are met as friends until then
  const own = friendly(sim, ownerOf(sim, e), q.god) && !(e.kind === 'building' && isVassal(sim, ownerOf(sim, e), q.god)), engine = q.arm === 'catapult';
  if (e.kind === 'platoon') return e === q ? { order: 'move', target: 0 } : { order: own ? 'follow' : 'attack', target: e.id };
  if (e.kind === 'creature') return { order: own ? 'follow' : 'attack', target: e.id };
  if (e.kind === 'person') return own || e.named ? { order: 'move', target: 0 } : { order: 'attack', target: e.id };
  if (livingTree(e) && engine && !own && !allied(sim, q.god, e.god)) return { order: 'siege', target: e.id };
  if (e.kind !== 'building') return { order: 'move', target: 0 };
  if (own) return isWall(e) && isDone(e) && !engine ? { order: 'garrison', target: e.id } : { order: 'move', target: 0 };
  if (e.type === 'centre') return engine ? { error: 'err.army.centre' } : { order: 'conquer', target: e.id };
  if (engine) return { order: 'siege', target: e.id };
  if (isWall(e)) return { error: 'err.army.wall' };
  return q.arm === 'bow' && q.level < ARROW.fireFrom ? { error: 'err.army.arrows' } : { order: 'attack', target: e.id };
}

const AGAINST = new Set(['attack', 'siege', 'conquer']);

/** Where the flag has to go: { x, z, near } or null when the order has lost its sense. */
function goalOf(sim, q) {
  if (q.order === 'move') return { x: q.to[0], z: q.to[1], near: 0 };
  const t = q.target ? sim.get(q.target) : null, A = ARMS[q.arm];
  if (!t || (t.kind === 'creature' && t.act === 'faint' && q.order === 'attack')) return null;
  const own = friendly(sim, ownerOf(sim, t), q.god), half = t.w ? idiv(Math.max(t.w, t.d), 2) : 0;
  switch (q.order) {
    case 'attack': return own ? null : { x: t.x, z: t.z, near: half + A.stand };
    case 'siege': return own ? null : { x: t.x, z: t.z, near: A.stand };
    case 'conquer': return own ? null : { x: t.x, z: t.z, near: half + 5 * M };
    case 'garrison': {
      if (!own) return null;
      const town = sim.get(t.town), side = rotate(town.x - t.x, town.z - t.z, -t.rot).z < 0 ? -1 : 1, p = placeOn(t, 0, side * (idiv(t.d, 2) + 2500));
      return { ...p, near: 1500 };
    }
    case 'follow': {
      if (!own) return null;
      const foe = preyOf(sim, q);
      if (foe) return { x: foe.x, z: foe.z, near: A.stand };
      const k = q.link ? [...sim.all('platoon')].filter((o) => o.link === q.link && o.id < q.id).length : 0, side = (k % 2 ? -1 : 1) * (idiv(k, 2) + 1);
      const p = placeOn({ x: t.x, z: t.z, rot: t.rot }, side * ARMY.beside, -2 * M);
      return walkable(sim, p.x, p.z) ? { ...p, near: M } : { x: t.x, z: t.z, near: ARMY.beside };
    }
    default: return null;
  }
}

function offWall(p) { p.far = 0; p.post = null; p.on = 0; p.wall = 0; }
function setOrder(sim, q, order, target, x, z) {
  Object.assign(q, { order, target, link: order === 'follow' ? q.link : 0, to: [x, z], path: null, short: 0, next: 0, busy: 0, since: sim.tick, leave: order === 'move' || order === 'garrison' ? sim.tick + ARMY.leave : 0 });
  if (q.tied) q.tied = 0;
  for (const p of menOf(sim, q)) { p.aim = 0; p.path = null; offWall(p); }
}
const halt = (q) => Object.assign(q, { order: '', target: 0, link: 0, path: null, short: 0 });

/** An engine whose target is gone goes on with the next wall or house in reach. */
function nextSiege(sim, q) {
  let best = null, least = 0;
  for (const b of sim.all('building')) if (b.type !== 'centre' && ownerOf(sim, b) >= 0 && !friendly(sim, ownerOf(sim, b), q.god) && dist2(b.x, b.z, q.x, q.z) <= ARMS.catapult.range * ARMS.catapult.range) {
    const d = dist(b.x, b.z, q.x, q.z) + (isWall(b) ? 0 : ARMY.wallsFirst);
    if (!best || d < least) { best = b; least = d; }
  }
  if (best) q.target = best.id; else halt(q);
}

/** The flag: plan and walk. */
function steer(sim, q, look5) {
  if (!q.order || (!q.ready && !menOf(sim, q).length)) return;
  const fleeing = q.order === 'flee', speed = idiv(idiv(ARMS[q.arm].speed * (fleeing ? COURAGE.pace : 1000), 1000) * marchOf(sim), 1000);
  if (look5 && !fleeing) {
    const goal = goalOf(sim, q);
    if (!goal) { if (q.order === 'siege') nextSiege(sim, q); else halt(q); return; }
    const moved = dist2(goal.x, goal.z, q.to[0], q.to[1]) > (q.order === 'follow' ? 2 * M * 2 * M : 5 * M * 5 * M), n = sim.count('building');
    const there = dist2(q.x, q.z, goal.x, goal.z) <= (goal.near + M) * (goal.near + M);
    // Again after a wall has fallen, or now and then
    if (there && goal.near && q.next && !q.short) q.path = null; else if ((moved && sim.tick % 10 < 5) || (!q.path && sim.tick >= q.next) || (q.short && n !== q.walls)) {
      const was = q.order;
      q.to = [goal.x, goal.z]; q.walls = n; q.next = sim.tick + ARMY.again;
      const way = plan(sim, q, q.god, goal.x, goal.z, goal.near);
      q.short = way === 'ok' ? 0 : 1;
      if (way === 'none') { q.path = null; if (was === 'move') { sim.emit('noWay', { id: q.id, god: q.god, x: goal.x, z: goal.z }); halt(q); return; } }
      else if (way === 'short') sim.emit('noWay', { id: q.id, god: q.god, x: goal.x, z: goal.z });
    }
  }
  if (!q.path || q.wait || (q.busy && !fleeing)) return;
  const rot = q.rot, state = walk(sim, q, q.arm === 'catapult' ? idiv(speed * Math.min(ARMS.catapult.crew, menOf(sim, q).length), ARMS.catapult.crew) : speed);
  // The formation wheels, it does not jump
  q.rot = wrap(rot + Math.max(-90, Math.min(90, turnTo(rot, q.rot))));
  if (state === 'stuck') { q.path = null; q.next = sim.tick + 20; } else if (state === 'there' && q.order === 'move' && !q.short) halt(q);
}

// ---------- walls ----------

/** Places on the wall and its neighbours. */
function posts(sim, q, men) {
  const first = sim.get(q.target), list = [first], seen = new Set([first.id]);
  for (let i = 0; i < list.length && list.length * WALLTOP.men < men.length; i++) {
    const a = list[i];
    for (const b of sim.near(a.x, a.z, 14 * M, 'building')) if (!seen.has(b.id) && isWall(b) && isDone(b) && friendly(sim, ownerOf(sim, b), q.god) && dist2(a.x, a.z, b.x, b.z) <= (idiv(a.w + b.w, 2) + 2 * M) ** 2) { seen.add(b.id); list.push(b); }
  }
  men.forEach((p, k) => {
    const b = list[idiv(k, WALLTOP.men)];
    if (!b || b.vines) { offWall(p); return; }
    const at = placeOn(b, idiv(b.w * (2 * (k % WALLTOP.men) + 1), 2 * WALLTOP.men) - idiv(b.w, 2), 0);
    if (p.wall !== b.id) p.on = 0;
    p.post = [at.x, at.z]; p.wall = b.id;
  });
}
/** The wall under somebody is gone. */
function tumble(sim, p, god) {
  const g = p.on;
  offWall(p);
  if (g) hurt(sim, p, WALLTOP.fall, 'battle', god);
}

// ---------- soldiers ----------

const isNight = (sim) => dayTick(sim) >= PEOPLE.nightAt;
/** Two watches: who sleeps now? */
const offDuty = (sim, p) => isNight(sim) && (p.id + idiv(dayTick(sim) - PEOPLE.nightAt, idiv(DAY - PEOPLE.nightAt, 2) + 1)) % 2 === 0;

/** Once a second: food from home (double), no ageing in service. @returns {boolean} alive */
function fare(sim, q, p) {
  const n = p.needs, t = sim.tick + p.id;
  p.born += PEOPLE.think;
  if (p.hp > p.maxHp) p.hp = p.maxHp;
  if (!n) return true;
  n.food = Math.max(0, n.food - share(PEOPLE.decay.food * ARMY.eats, t));
  if (p.act !== 'rest') n.rest = Math.max(0, n.rest - share(PEOPLE.decay.rest, t));
  const stock = sim.get(q.town)?.stock;
  if (n.food < PEOPLE.eatBelow && stock?.food > 0) { const m = Math.min(ARMY.meal, stock.food); stock.food -= m; n.food = Math.min(1000, n.food + m * PEOPLE.foodFill); }
  if (n.food > 0) { if (p.starve) p.starve = 0; } else if ((p.starve = (p.starve ?? 0) + PEOPLE.think) > PEOPLE.starveAfter) p.hp = Math.max(0, p.hp - share(PEOPLE.starvePerDay, t));
  if (p.hp <= 0) { die(sim, p, 'hunger'); return false; }
  return true;
}

/** Keep the place in the rows, on the wall, or asleep beside the flag. */
function drill(sim, q, p, spot, g, calm) {
  const { x, z } = p.post ? { x: p.post[0], z: p.post[1] } : spot, d2 = dist2(p.x, p.z, x, z);
  if (p.act === 'rest') {
    if (calm && d2 < 9 * M * M && offDuty(sim, p)) { p.needs.rest = Math.min(1000, p.needs.rest + ARMY.rest); return; }
    p.act = 'march'; p.anim = 'stand';
  }
  if (p.path) { follow(sim, g, p, idiv(ARMS[q.arm].speed * ARMY.catchUp, 1000)); p.act = 'march'; p.anim = 'walk'; return; }
  const near = d2 < 250 * 250 || (!q.path && p.anim === 'stand' && d2 < 700 * 700);
  if (near) {
    p.act = p.post ? 'garrison' : 'march'; p.anim = 'stand';
    if (p.post) p.on = 1;
    p.rot = q.rot;
    if (calm && p.needs && offDuty(sim, p) && !p.post) { p.act = 'rest'; p.anim = 'sleep'; }
    return;
  }
  const speed = q.arm === 'catapult' && q.path ? 200 : idiv(ARMS[q.arm].speed * (q.order === 'flee' ? idiv(ARMY.catchUp * COURAGE.pace, 1000) : ARMY.catchUp), 1000), climb = !!p.post && d2 <= WALLTOP.climb * WALLTOP.climb;
  p.act = 'march';
  p.anim = step(sim, g, p, x, z, speed, climb) ? 'walk' : 'stand';
}

/** Who falls behind an obstacle looks for a way of their own; the flag waits for the others. */
function gatherUp(sim, q, men, at) {
  let sum = 0, n = 0, searches = ARMY.searches;
  men.forEach((p, k) => {
    if (p.vines || p.aim || !isFree(p) || p.on) return;
    const s = p.post ? { x: p.post[0], z: p.post[1] } : at(k), d = dist(p.x, p.z, s.x, s.z);
    sum += Math.min(d, 40 * M); n++;
    if (d < 8 * M) { p.far = 0; return; }
    if (!p.path && p.far && d > p.far - 500 && searches > 0) { searches--; detour(sim, p, q.god, q.x, q.z, 3 * M); }
    p.far = d;
  });
  q.wait = n && idiv(sum, n) > ARMY.straggle ? 1 : 0;
}

function tend(sim, q, blows) {
  const men = menOf(sim, q), t = sim.tick + q.id, looks = t % ARMY.think === 0, second = t % 10 === 0, g = ground(sim, q.god);
  let e = q.arm === 'catapult' ? engineOf(sim, q) : null;
  if (second) {
    if (AGAINST.has(q.order) && sim.get(q.target)) feud(sim, q.god, ownerOf(sim, sim.get(q.target)));
    if (q.open || !q.ready) gather(sim, q);
    if (!e && q.arm === 'catapult') e = engineOf(sim, q);
    // Everybody has fallen, or nobody can be called, or the engine is broken
    if ((!men.length && !recruitsOf(sim, q).length && (q.ready || q.had || !q.open || sim.tick - q.since > DAY)) || (q.arm === 'catapult' && q.ready && !e)) { dissolve(sim, q, 'fallen'); return; }
    courage(sim, q, men);
  }
  if (looks) look(sim, q, men, g);
  if (!e?.vines && (!men.length || men.some((p) => !p.vines))) steer(sim, q, looks);
  if (e && !e.vines) {
    if (e.x !== q.x || e.z !== q.z) sim.move(e, q.x, q.z);
    if (q.path) e.rot = q.rot;
    e.crew = men.reduce((n, p) => n + (p.vines ? 0 : 1), 0);
    if (looks) { if (q.path || q.order === 'flee') q.aim = 0; else aimEngine(sim, q, e); }
    if (q.aim) fire(sim, q, e, e.crew);
  }
  const { at } = formation(q, men.length, g.c), calm = !q.busy && !q.path && (!q.order || q.order === 'garrison' || q.order === 'follow');
  if (looks) {
    if (q.order === 'garrison' && sim.get(q.target)) posts(sim, q, men); else for (const p of men) if (p.post) tumble(sim, p, -1);
    gatherUp(sim, q, men, at);
  }
  for (const p of recruitsOf(sim, q)) if (!p.vines && isFree(p) && p.act !== 'held' && !(p.act === 'down' && p.until > sim.tick)) report(sim, q, p, looks);
  men.forEach((p, k) => {
    if (sim.get(p.id) !== p || ((sim.tick + p.id) % PEOPLE.think === 0 && !fare(sim, q, p))) return;
    if (p.vines) { p.anim = 'stand'; p.aim = 0; return; }
    if (!isFree(p)) { p.on = 0; return; }
    if (p.act === 'held' || (p.act === 'down' && p.until > sim.tick)) return;
    if (p.wall && !sim.get(p.wall)) tumble(sim, p, -1);
    if (p.aim && combat(sim, q, p, g, blows)) return;
    drill(sim, q, p, at(k), g, calm);
  });
}

// ---------- commands ----------

const whole = (...v) => v.every((n) => Number.isSafeInteger(n));
function own(sim, cmd, key = 'target') { const q = sim.get(cmd[key]); return q?.kind === 'platoon' && q.god === cmd.god ? q : null; }
const housesOf = (sim, town, type) => { let n = 0; for (const b of sim.all('building')) if (b.town === town && b.type === type && isDone(b)) n++; return n; };

/** Numbers for the menu of a town: { houses, platoons, free: people who can be called, most: how many the stock can arm, room: another platoon possible } */
export function musterInfo(sim, townId, arm) {
  const town = sim.get(townId), A = ARMS[arm], houses = housesOf(sim, townId, A.from);
  let free = 0, platoons = 0, building = 0;
  for (const p of sim.all('person')) if (isCivil(sim, p, townId)) free++;
  for (const q of sim.all('platoon')) if (q.town === townId && q.arm === arm) { platoons++; if (!q.ready) building++; }
  return { houses, platoons, free, most: affordable(town, arm), room: arm === 'catapult' ? building < houses && platoons < houses * ARMY.perHouse : platoons < houses * ARMY.perHouse };
}

export default {
  id: 'army',
  init: () => ({ sieges: {}, warned: {} }),
  load(sim) { sim.sys.army ??= { sieges: {}, warned: {} }; sim.cache.army = null; },
  commands: {
    /** Set up a flag { town, arm, size, x, z }; engines ignore the size */
    muster: {
      check(sim, { god, town: id, arm, size, x, z }) {
        const town = sim.get(id);
        if (!Object.hasOwn(ARMS, arm)) return 'err.army.arm';
        if (town?.kind !== 'town' || town.god !== god) return 'err.build.town';
        if (arm !== 'catapult' && (!whole(size) || size < ARMY.size[0] || size > ARMY.size[1])) return 'err.army.size';
        if (!whole(x, z)) return 'err.number';
        const n = musterInfo(sim, id, arm);
        if (!n.houses) return `err.army.${ARMS[arm].from}`;
        if (!sim.terrain.inside(x, z) || !walkable(sim, x, z)) return 'err.army.place';
        if (!inInfluence(sim, god, x, z)) return 'err.influence';
        if (!n.room) return arm === 'catapult' ? 'err.army.engine' : 'err.army.full';
        if (!n.free) return 'err.army.people';
        return n.most ? null : 'err.army.poor';
      },
      run(sim, { god, town, arm, size, x, z }) {
        const q = newPlatoon(sim, { god, town, arm, size: arm === 'catapult' ? ARMS.catapult.crew : size, x, z });
        sim.emit('mustering', { id: q.id, god, town, arm, n: q.want, x, z });
      },
    },
    /** { target: platoon, x, z, at?: thing }: what stands at the place decides, see meaning(). Linked platoons go together */
    order: {
      check(sim, cmd) {
        const mine = own(sim, cmd), q = mine && headOf(sim, mine);
        if (!q) return 'err.army.platoon';
        if (q.order === 'flee') return 'err.army.flee';
        if (q.arm === 'catapult' && !q.ready) return 'err.army.unready';
        if (!cmd.at && (!whole(cmd.x, cmd.z) || !sim.terrain.inside(cmd.x, cmd.z))) return 'err.army.place';
        return meaning(sim, q, cmd.at).error ?? null;
      },
      run(sim, cmd) {
        const q = headOf(sim, own(sim, cmd)), { order, target } = meaning(sim, q, cmd.at), at = cmd.at ? sim.get(cmd.at) : null, t = target ? sim.get(target) : null;
        q.link = t?.kind === 'platoon' && order === 'follow' && !loops(sim, q, t) ? t.id : 0;
        if (order === 'follow' && t.kind === 'platoon' && !q.link) return;
        if (AGAINST.has(order)) feud(sim, q.god, ownerOf(sim, t));
        setOrder(sim, q, order, target, whole(cmd.x, cmd.z) ? cmd.x : at.x, whole(cmd.x, cmd.z) ? cmd.z : at.z);
        sim.emit('ordered', { id: q.id, god: q.god, order, target, x: q.to[0], z: q.to[1] });
      },
    },
    /** target joins `with`, which keeps its flag and level */
    mergeTroops: {
      check(sim, cmd) {
        const q = own(sim, cmd), to = own(sim, cmd, 'with');
        if (!q || !to || q === to) return 'err.army.platoon';
        return q.arm === 'catapult' || q.arm !== to.arm ? 'err.army.merge' : null;
      },
      run: (sim, cmd) => merge(sim, own(sim, cmd), own(sim, cmd, 'with')),
    },
    /** target follows `with` and stays a platoon of its own; with: 0 unties it */
    link: {
      check(sim, cmd) {
        const q = own(sim, cmd), to = own(sim, cmd, 'with');
        if (!q || (cmd.with && !to) || q === to) return 'err.army.platoon';
        return to && loops(sim, q, to) ? 'err.army.link' : null;
      },
      run(sim, cmd) {
        const q = own(sim, cmd), to = own(sim, cmd, 'with');
        q.link = to?.id ?? 0;
        if (to) { setOrder(sim, q, 'follow', to.id, to.x, to.z); q.tied = 1; } else halt(q);
        sim.emit('linked', { id: q.id, god: q.god, with: q.link });
      },
    },
    disband: {
      check: (sim, cmd) => (own(sim, cmd) ? null : 'err.army.platoon'),
      run: (sim, cmd) => dissolve(sim, own(sim, cmd)),
    },
  },
  tick(sim) {
    const { sieges } = sim.sys.army;
    for (const e of sim.events.slice()) {
      if (e.type === 'destroyed' && isWall({ kind: 'building', type: e.building })) sim.emit('wallBroken', { id: e.id, town: e.town, x: e.x, z: e.z, by: e.by });
      // Stones that came to rest without a blow
      else if (e.type === 'rest') { const s = sim.get(e.id); if (s?.shot) sim.remove(s); }
    }
    if (!sim.count('platoon')) { if (Object.keys(sieges).length) sim.sys.army.sieges = {}; return; }
    const blows = [];
    for (const q of [...sim.all('platoon')]) if (sim.get(q.id) === q) tend(sim, q, blows);
    settle(sim, blows);
    besiege(sim);
    if (sim.tick % 10 === 0) watch(sim);
  },
  impact: burst,
};

/** Would following lead in a circle? */
function loops(sim, q, to) { for (let o = to, n = 0; o && n < 99; o = sim.get(o.link), n++) if (o === q) return true; return false; }
