// What lands 4 to 6 have in common: the home of the player, guests of the story who belong to no town and keep to their place,
// garrisons, creatures of other gods, the wrestling match. ACTS go into `acts` of a land.

import { M, TRIG, dist, dist2, icos, idiv, isin } from '../fixed.js';
import { GRIEF } from '../data/army.js';
import { BUILDINGS } from '../data/buildings.js';
import { walkTo } from '../nav.js';
import { addBuilding, isAdult, isFree } from '../town.js';
import { addPlatoon, menOf } from '../systems/army.js';
import { dissolve, enlist, release } from '../systems/army/muster.js';
import { forget } from '../systems/army/roster.js';
import { checkPlace } from '../systems/build.js';
import { impressOf } from '../systems/impress.js';
import { plantRock } from '../systems/flora.js';
import { startDuel } from '../systems/duel.js';
import { addNamed, named } from '../systems/people.js';
import { raid } from '../systems/rival.js';
import { number } from '../systems/goals/tree.js';
import { creatureOf, godId, placeOf, thing, townBy } from '../systems/goals/world.js';
import { addSettlement, inhabit, openGround } from './parts.js';

export const at = (x, z) => ({ x: x * M, z: z * M });
export const line = (...p) => p.map(([x, z]) => [x * M, z * M]);

/** Four villas, two fields, altar, pen; `more` buildings as in addSettlement. @param {{ x: number, z: number }} p @param {{ n: number, stock: any, more?: any[] }} o */
export function addBase(sim, p, { n, stock, more = [] }) {
  const town = addSettlement(sim, {
    god: 0, name: 'home', x: p.x, z: p.z, stock,
    buildings: [
      ['villa', -24, 8, 1024], ['villa', -24, -6, 1024], ['villa', -13, -24], ['villa', 0, -24], ['pen', 38, 16, 3072],
      ['field', 11, 35, 2048, { w: 20 * M, d: 14 * M, ripe: 400 }], ['field', -13, 35, 2048, { w: 20 * M, d: 14 * M }], ...more,
    ],
  });
  inhabit(sim, town, n);
  return town;
}
/** Mira, her grandmother and the roofer come along into every land. @param {number} years since land 1 */
export function addFamily(sim, town, years) {
  addNamed(sim, town.id, 'mira', { x: town.x - 3 * M, z: town.z + 13 * M, age: 9 + years, sex: 1 });
  addNamed(sim, town.id, 'oda', { x: town.x + 3 * M, z: town.z + 13 * M, age: 68 + years, sex: 1 });
  addNamed(sim, town.id, 'bero', { x: town.x - 16 * M, z: town.z + 2 * M, age: 31 + years, sex: 0 });
}
/** Somebody of the story without a town: no disciple, no inhabitant. */
export function addGuest(sim, key, p, { age = 35, ...more } = {}) {
  const old = named(sim, key);
  if (old) return old;
  const g = addNamed(sim, [...sim.all('town')][0].id, key, { x: p.x, z: p.z, age, ...more });
  g.town = 0;
  return g;
}
/** A stone of the story: there is no ore in it, so nobody carries it off for the store. */
export const addStone = (sim, x, z, size) => { plantRock(sim, x, z, { size }).ore = 0; };
/** Rows and columns of homes and what else stands in a town, metres from the centre: [type, x, z, rot?] */
export const terrace = (type, spots, rot = 0) => spots.map(([x, z]) => [type, x, z, rot]);

/** Part of the inhabitants under arms. [[arm, men, x, z in metres], …] */
export function garrison(sim, town, list) { for (const [arm, n, x, z] of list) addPlatoon(sim, town, arm, n, x * M, z * M); }

/** So many attackers, but no more than the town of the player can stand: this share of its people (permille), at least so many. Whoever is hit hard gets up again. */
export function fair(w, n, { share, least }) {
  const home = townBy(w, 'town')?.id;
  let folk = 0;
  for (const p of w.sim.all('person')) if (p.town === home) folk++;
  return Math.min(n, Math.max(least, idiv(folk * share, 1000)));
}
export const finishRow = (w, id) => { const st = w.rows[id]; if (st) Object.assign(st, { s: 2, at: w.sim.tick }); };

const BUSY = new Set(['sleep', 'eat', 'down', 'flee', 'held']);
const platoons = (w, name) => { const t = townBy(w, name); return t ? [...w.sim.all('platoon')].filter((q) => q.town === t.id && q.god === t.god) : []; };

export const ACTS = {
  /** guest(jorun,Pwest,34): somebody without a town arrives */
  guest(w, [key, place, age]) { const p = placeOf(w, place); if (p) addGuest(w.sim, key, p, { age: Number(age ?? 35) }); },
  post(w, [key, place]) {
    const p = named(w.sim, key), o = placeOf(w, place);
    if (!p || !o || !isFree(p) || BUSY.has(p.act)) return;
    if (walkTo(w.sim, p, o.x, o.z, { near: 2 * M }) && p.path) Object.assign(p, { act: 'wander', anim: 'walk', step: 0, aim: 0, until: 0 });
  },
  /** crowd(Pstage,7): the closest free inhabitants of other towns come and watch, patiently */
  crowd(w, [place, n]) {
    const { sim } = w, p = placeOf(w, place), own = townBy(w, 'town')?.id;
    if (!p) return;
    const all = [...sim.all('person')].filter((q) => q.town && q.town !== own && !q.named && !q.platoon && isFree(q) && !BUSY.has(q.act)).map((q) => [dist2(q.x, q.z, p.x, p.z), q]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
    all.slice(0, Number(n)).forEach(([d, q], i) => {
      if (d < 7 * M * 7 * M) { if (q.act !== 'wait') Object.assign(q, { act: 'wait', step: 1, aim: 0, path: null, anim: 'stand' }); q.until = sim.tick + 150; } else if (q.act !== 'wander' || !q.path) {
        const a = i * 585;
        if (walkTo(sim, q, p.x + idiv(isin(a) * 5 * M, TRIG), p.z + idiv(icos(a) * 5 * M, TRIG), { near: M }) && q.path) Object.assign(q, { act: 'wander', anim: 'walk', step: 0, aim: 0, until: 0 });
      }
    });
  },
  /** disarm(thun): the soldiers of a town become ordinary people again, all or this share in percent */
  disarm(w, [name, share = '100']) {
    for (const q of platoons(w, name)) {
      if (share === '100') { dissolve(w.sim, q); continue; }
      const men = menOf(w.sim, q);
      for (const p of men.slice(0, idiv(men.length * Number(share), 100))) release(w.sim, p);
      forget(w.sim);
    }
  },
  /** weary(moon,50): hardly anybody is left and nobody wants to be the last: this share of the threshold remains, percent */
  weary(w, [name, share]) { const t = townBy(w, name); if (t?.threshold) t.threshold = idiv(t.threshold * Number(share), 100); },
  /** beast(hromm,Pduel,8): the creature of a god goes to a place and stays within so many metres; without a place it is free */
  beast(w, [god, place, r = '14']) {
    const c = creatureOf(w, godId(w, god)), p = place && placeOf(w, place);
    if (!c || c.act === 'duel' || c.act === 'faint') return;
    c.role = 'free';
    c.leash = p ? { target: 0, x: p.x, z: p.z, r: Number(r) * M } : null;
    if (p && dist2(c.x, c.z, p.x, p.z) > c.leash.r * c.leash.r) command(w, c.god, { type: 'creatureGo', x: p.x, z: p.z });
  },
  /** charge(hromm,town): it comes along with an attack */
  charge(w, [god, place]) {
    const c = creatureOf(w, godId(w, god)), p = placeOf(w, place);
    if (!c || !p || c.act === 'duel' || c.act === 'faint') return;
    c.leash = null; c.role = 'fight';
    command(w, c.god, { type: 'creatureGo', x: p.x, z: p.z });
  },
  /** duel(hromm): both creatures begin to wrestle; the rows named after the god count again */
  duel(w, [god, ...rows]) {
    const a = w.creature, b = creatureOf(w, godId(w, god));
    if (!a || !b || !startDuel(w.sim, a, b)) return;
    for (const id of rows) { const st = w.rows[id]; if (st) Object.assign(st, { s: 1, at: w.sim.tick, n: st.n.length ? st.n.map(() => 0) : [0, 0, 0, 0] }); }
  },
  /** lie(hromm,90s): whoever has fainted lies there longer; aside(hromm,14): the own creature leaves it in peace, unless it is sent back */
  lie(w, [god, t]) { const c = creatureOf(w, godId(w, god)); if (c?.act === 'faint') c.until = w.sim.tick + number(t); },
  aside(w, [god, r]) {
    const a = w.creature, b = creatureOf(w, godId(w, god));
    if (!a || !b || a.act === 'faint' || a.fight) return;
    const d = Math.max(1, dist(a.x, a.z, b.x, b.z)), way = Number(r) * M;
    command(w, 0, { type: 'creatureGo', x: b.x + idiv((a.x - b.x) * way, d), z: b.z + idiv((a.z - b.z) * way, d) });
  },
  /** pat(kind): strokes worth 40 within a second, for whatever it was, and the named row is done */
  pat(w, [id]) { const c = w.creature; if (c && c.touch.used >= 40 && w.sim.tick - c.touch.tick < 20 && c.lesson > 0) finishRow(w, id); },
  /** held(hromm,down,held): the own creature was sent to the fainted one after that row, which nobody does by chance: it stays there, and the named row is done */
  held(w, [god, from, id]) {
    const c = w.creature, b = creatureOf(w, godId(w, god)), t = c?.told;
    if (t && b?.act === 'faint' && t.at > (w.rows[from]?.at ?? w.sim.tick) && dist(t.x, t.z, b.x, b.z) <= 10 * M) {
      if (w.rows[id]?.s !== 2) finishRow(w, id);
      if (!c.act && !c.order && dist(c.x, c.z, b.x, b.z) <= 10 * M) c.until = Math.max(c.until, w.sim.tick + 15);
    }
  },
  /** plunder(thun,town,15,sword): a raid that breaks one house and goes home, announced a minute before */
  plunder(w, [from, to, n, arm]) { const t = townBy(w, from); if (t?.god > 0) raid(w.sim, { god: t.god, from: t.name, to, n: Number(n), arm, take: 0 }); },
  /** shine(silk,150): the splendour of a town, as if its middle lay more beautifully (building.place), points; at 'altar' the own one */
  shine(w, [name, n, share]) {
    const own = name === 'altar', t = townBy(w, own ? 'town' : name), b = t && [...w.sim.all('building')].find((x) => x.town === t.id && !x.site && x.type === (own ? 'altar' : 'centre'));
    if (b) b.place = (b.place ?? 0) + (share ? idiv((impressOf(w.sim, t)?.total ?? 0) * Number(n), 100) : Number(n));
  },
  /** stones(Pcount,3,8): so many rocks nobody mines lie around a place, for whoever wants to throw one */
  stones(w, [place, n, r]) {
    const p = placeOf(w, place), R = Number(r) * M;
    if (!p) return;
    for (let i = [...w.sim.near(p.x, p.z, R + 4 * M, 'rock')].length; i < Number(n); i++) addStone(w.sim, p.x + idiv(isin(i * 1300) * R, TRIG), p.z + idiv(icos(i * 1300) * R, TRIG));
  },
  /** raise(ioshi,silk,temple,-34,-6,1024): a finished building on its plot, metres from the middle of the town, if there is room */
  raise(w, [god, name, type, x, z, rot = '0']) {
    const t = townBy(w, name), g = godId(w, god), X = t ? t.x + Number(x) * M : 0, Z = t ? t.z + Number(z) * M : 0;
    if (t && t.god === g && !checkPlace(w.sim, g, type, X, Z, Number(rot))) addBuilding(w.sim, t, type, X, Z, Number(rot));
  },
  /** defect(tea,ioshi): a village that belongs to nobody chooses this god */
  defect(w, [name, god]) { const t = townBy(w, name); if (t && t.god < 0 && !t.ruin) { t.god = godId(w, god); w.sim.emit('defected', { town: t.id, god: t.god, x: t.x, z: t.z }); } },
  /** sulk(town,10): the people of a town are this much unhappier, fading over some minutes */
  sulk(w, [name, points]) { const t = townBy(w, name); if (t) t.grief = Math.max(t.grief ?? 0, w.sim.tick + idiv(GRIEF.ticks * Number(points), GRIEF.points)); },
  /** arm(silk,bow,40,-20,0): inhabitants of a foreign town take up arms, at most two thirds of those who are free */
  arm(w, [name, arm, n, x, z]) {
    const t = townBy(w, name), men = t ? [...w.sim.all('person')]
      .filter((p) => p.town === t.id && !p.named && !p.platoon && isFree(p) && isAdult(w.sim, p)) : [];
    men.length = Math.min(Number(n), men.length - idiv(men.length, 3));
    if (!men.length || t.god <= 0) return;
    const q = addPlatoon(w.sim, t, arm, 0, t.x + Number(x) * M, t.z + Number(z) * M);
    for (const p of men) enlist(w.sim, q, p);
    Object.assign(q, { want: men.length, had: men.length, peak: men.length });
  },
  /** wary(silk,90,bow,40,-44,6,invited): own soldiers within so many metres of a town of its god: once, so many take up arms; that row is done then */
  wary(w, [name, r, arm, n, x, z, id]) {
    const t = townBy(w, name), R = Number(r) * M;
    if (!t || t.god <= 0 || w.rows[id]?.s === 2 || ![...w.sim.all('platoon')].some((q) => q.god === 0 && dist2(q.x, q.z, t.x, t.z) <= R * R)) return;
    ACTS.arm(w, [name, arm, n, x, z]);
    finishRow(w, id);
  },
  /** critic(Pedge,40,10): fewer than three finished things of beauty around a place spoil the mood of the town */
  critic(w, [place, r, points]) {
    const p = placeOf(w, place), R = Number(r) * M;
    let n = 0;
    for (const b of w.sim.all('building')) if (!b.site && BUILDINGS[b.type].group === 'decor' && w.sim.get(b.town)?.god === 0 && dist2(b.x, b.z, p.x, p.z) <= R * R) n++;
    if (n < 3) ACTS.sulk(w, ['town', points]);
  },
  /** keep(thun,12000): a town that was taken stands by its new god from this threshold on; it does not run back to a neighbour with a larger town, not even to a vassal */
  keep(w, [name, n]) { const t = townBy(w, name); if (t?.god === 0 && !t.threshold) t.threshold = Number(n); },
  /** loaf(400): bread from the own stores lies ready for the hand */
  loaf(w, [n, place]) {
    const t = townBy(w, 'town'), p = placeOf(w, place), want = Number(n);
    if (!t || !p || t.stock.food < 2 * want) return;
    t.stock.food -= want;
    // with a name the hand takes it as a whole, however long it is held, and may set it down everywhere
    w.sim.add({ kind: 'pile', ...openGround(w.sim, p.x, p.z), res: 'food', amount: want, named: 'loaf' });
  },
};
/** sit(lotte,relic:bench,-60): somebody of the story goes to a place and sits there, so many centimetres aside, looking the way the place looks. Whoever is
 *  hungry, asleep or in danger has better things to do, and from what the hand lifts one gets up. Called every second. */
export function sit(w, [key, place, aside = '0']) {
  const { sim } = w, p = named(sim, key), seat = thing(w, place), o = placeOf(w, place), sits = p?.act === 'wait' && p.anim === 'sit';
  if (!p || !o || !isFree(p) || p.door || BUSY.has(p.act)) return;
  if (seat && !isFree(seat)) { if (sits) { p.anim = 'stand'; p.until = sim.tick + 20; } return; }
  const rot = seat?.rot ?? 0, x = o.x + idiv(icos(rot) * Number(aside) * 10, TRIG), z = o.z - idiv(isin(rot) * Number(aside) * 10, TRIG);
  if (dist2(p.x, p.z, x, z) <= 4 * M * M) { sim.move(p, x, z); Object.assign(p, { act: 'wait', anim: 'sit', rot, step: 1, aim: 0, path: null, until: sim.tick + 15 }); return; }
  if ((p.act !== 'wander' || !p.path) && walkTo(sim, p, x, z, { near: M }) && p.path) Object.assign(p, { act: 'wander', anim: 'walk', step: 0, aim: 0, until: 0 });
}
/** An order for the creature of another god, like one of its own */
export function command(w, god, cmd) { const c = { ...cmd, god }; if (!w.sim.check(c)) w.sim.handler(c.type).run(w.sim, c); }

/** Raids that the table of a land calls: the god knows what houses they need and starts no wars of his own. arms: [town, arm] */
export const calledRaids = (god, arms) => arms.map(([from, arm]) => ({ at: 1e9, god, from, to: 'town', arm, n: 10 }));
