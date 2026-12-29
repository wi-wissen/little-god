// The values of the campaign tables: name(arguments) → whole number. Kinds of arguments are checked by goals/check.js:
// T town, T* town or * for all, G god, W what near() knows, P place, R metres, N row, V time or number, anything else is a word. ? = may be missing.
// w is the view of the god who asks (goals/world.js): w.god, w.me, w.creature, w.own.

import { dayTick } from '../../clock.js';
import { BUILDINGS } from '../../data/buildings.js';
import { PEOPLE } from '../../data/people.js';
import { GOALS as G } from '../../data/goals.js';
import { M, dist2, idiv } from '../../fixed.js';
import { stanceOf } from '../../relations.js';
import { isAdult, isDone, isFree } from '../../town.js';
import { factorOf } from '../../work/crew.js';
import { thresholdOf } from '../convert.js';
import { impressOf } from '../impress.js';
import { inInfluence } from '../influence.js';
import { populationOf } from '../people.js';
import { godId, headsOf, isEnemy, nearCount, placesOf, thing, townBy } from './world.js';

/** 'villa', 'wall|strongWall', 'home' (whatever has beds) */
const isType = (want, type) => want.split('|').some((t) => t === type || (t === 'home' && !!BUILDINGS[type]?.beds));
const flag = (v) => (v ? 1 : 0);
const mine = (w) => w.towns.filter((t) => t.god === w.me);
const own = (w, f) => { let n = 0; for (const t of mine(w)) n += f(t); return n; };

export const VALUES = {
  // ---------- towns ----------
  people: { args: 'T', of: (w, [t]) => headsOf(w, townBy(w, t)) },
  mood: { args: 'T', of: (w, [t]) => townBy(w, t)?.mood ?? 0 },
  /** 'town' means the best own one */
  impress: {
    args: 'T',
    of(w, [name]) {
      const list = name === 'town' ? mine(w) : [townBy(w, name)].filter(Boolean);
      return list.reduce((n, t) => Math.max(n, idiv(impressOf(w.sim, t)?.total ?? 0, 1)), 0);
    },
  },
  /** What the player needs to win this town, everything included */
  threshold: { args: 'T', of: (w, [name]) => { const t = townBy(w, name); return t ? thresholdOf(w.sim, t, w.me) : 0; } },
  stock: { args: 'T res', of: (w, [t, res]) => townBy(w, t)?.stock[res] ?? 0 },
  /** Finished buildings: type, a|b or home; T is a town or * for all; with @place,radius */
  built: {
    args: 'T* type', at: 1,
    of(w, [name, type], at) {
      const town = name === '*' ? null : townBy(w, name), spots = at && placesOf(w, at.place);
      let n = 0;
      if (name !== '*' && !town) return 0;
      for (const b of w.sim.list('building')) if (isType(type, b.type) && isDone(b) && (!town || b.town === town.id) && (!spots || spots.some((p) => dist2(p.x, p.z, b.x, b.z) <= at.r * at.r))) n++;
      return n;
    },
  },
  /** … and those that are still being built */
  sites: { args: 'T* type', of(w, [name, type]) { const t = name === '*' ? null : townBy(w, name); let n = 0; if (t || name === '*') for (const b of w.sim.list('building')) if (b.site && isType(type, b.type) && (!t || b.town === t.id)) n++; return n; } },
  /** It belongs to the player, stands empty or has vanished. */
  gone: { args: 'T', of: (w, [name]) => { const t = townBy(w, name); return flag(!t || t.god === w.me || !w.folk.get(t.id)); } },
  /** owner(cherry,ioshi): does the town belong to this god? */
  owner: { args: 'T G', of: (w, [name, g]) => flag(townBy(w, name)?.god === godId(w, g)) },
  disciples: { args: 'T job?', of(w, [name, job]) { const t = townBy(w, name); let n = 0; if (t) for (const p of w.sim.list('person')) if (p.town === t.id && p.disciple && (!job || p.job === job)) n++; return n; } },
  /** 0 … 100 */
  /** Grown-ups at this work right now, disciples or not */
  working: { args: 'T job', of(w, [name, job]) { const t = townBy(w, name); let n = 0; if (t) for (const p of w.sim.list('person')) if (p.town === t.id && p.job === job && p.place && isFree(p)) n++; return n; } },
  favour: { args: 'T', of: (w, [t]) => idiv(townBy(w, t)?.favour?.[w.me] ?? 0, 10) },
  fear: { args: 'T', of: (w, [t]) => idiv(townBy(w, t)?.fear?.[w.me] ?? 0, 10) },
  homeless: { args: '', of: (w) => own(w, (t) => populationOf(w.sim, t.id).homeless) },
  /** Own towns whose food does not last for a day */
  hungry: { args: '', of: (w) => own(w, (t) => flag(headsOf(w, t) && t.stock.food < headsOf(w, t) * PEOPLE.foodPerDay)) },
  /** Own sites without wood while there is none in the store */
  waiting: {
    args: '',
    of(w) { let n = 0; for (const b of w.sim.list('building')) if (b.site) { const t = w.sim.get(b.town); if (t?.god === w.me && !t.stock.wood && b.site.wood < BUILDINGS[b.type].wood) n++; } return n; },
  },
  /** Own sites where nobody works because at least half of the grown-ups bear arms */
  unmanned: {
    args: '',
    of: (w) => own(w, (t) => {
      const sites = new Set(); let men = 0, hands = 0;
      for (const b of w.sim.list('building')) if (b.site && b.town === t.id && b.site.wood >= BUILDINGS[b.type].wood && b.site.ore >= BUILDINGS[b.type].ore) sites.add(b.id);
      if (sites.size) for (const p of w.sim.list('person')) if (p.town === t.id) { if (p.platoon) men++; else if (isAdult(w.sim, p)) hands++; sites.delete(p.place); }
      return men >= hands && men ? sites.size : 0;
    }),
  },
  /** Pace of the people at work in percent (discipline, mood, surroundings) */
  zeal: {
    args: '',
    of(w) { let sum = 0, n = 0; for (const p of w.sim.list('person')) if (p.job && p.place && w.sim.get(p.town)?.god === w.me) { sum += factorOf(w.sim, p, p.x, p.z); n++; } return n ? idiv(sum, n * 10) : 0; },
  },

  // ---------- places ----------
  near: { args: 'W P R', of: (w, [what, place, r]) => nearCount(w, what, place, Number(r) * M) },
  /** The hand of the player holds it */
  held: { args: 'W', of: (w, [what]) => { const h = w.god.hand.holds, e = thing(w, what); return flag(h && (e !== undefined ? e?.id === h : w.sim.get(h)?.kind === what)); } },
  /** Metres between two things, 9999 when one is missing */
  far: { args: 'P P', of: (w, [a, b]) => { const p = placesOf(w, a)[0], q = placesOf(w, b)[0]; if (!p || !q) return 9999; let n = 0; const d = dist2(p.x, p.z, q.x, q.z); while ((n + 1) * M * ((n + 1) * M) <= d) n++; return n; } },
  /** Metres above the sea: ground below it, and how high it flies or is carried */
  height: {
    args: 'W',
    of(w, [what]) {
      const e = thing(w, what), p = e ?? placesOf(w, what)[0];
      if (!p) return 0;
      const ground = Math.max(0, w.sim.terrain.heightAt(p.x, p.z));
      return idiv(e?.heldBy !== undefined ? ground + G.carry : Math.max(ground, e?.y ?? 0), M);
    },
  },
  /** The player is looking there: the middle of the picture is no farther away than G.watch */
  watching: { args: 'P', of: (w, [place]) => { const eye = w.own.eye, r = G.watch * M; return flag(eye && placesOf(w, place).some((p) => dist2(p.x, p.z, eye[0], eye[1]) <= r * r)); } },
  /** It stands or lies somewhere and nobody holds it */
  there: { args: 'W', of: (w, [what]) => { const e = thing(w, what); return flag(e && isFree(e)); } },

  // ---------- gods ----------
  role: { args: 'role', of: (w, [r]) => flag(w.creature?.role === r) },
  align: { args: '', of: (w) => idiv(w.god.alignment, 10) },
  mana: { args: '', of: (w) => w.god.mana },
  tribute: { args: '', of: (w) => w.god.tribute },
  unlocked: { args: 'item', of: (w, [k]) => flag(w.god.unlocked.includes(k)) },
  /** stance(hromm,friend) */
  stance: { args: 'G is', of: (w, [g, is]) => { const id = godId(w, g); return flag(id >= 0 && stanceOf(w.sim, w.me, id) === is); } },
  flag: { args: 'flag', of: (w, [k]) => (Object.hasOwn(w.god.flags ?? {}, k) ? w.god.flags[k] : 0) },

  // ---------- war ----------
  /** Attacks that were announced to the player so far */
  raids: { args: '', of: (w) => w.own.raids },
  /** Enemy soldiers in the own influence */
  foes: { args: '', of: (w) => (w.memo.foes ??= w.sim.list('person').filter((p) => isEnemy(w, p) && inInfluence(w.sim, w.me, p.x, p.z)).length) },
  /** Such are there, an attack has been announced, or its troops are on their way */
  attacked: { args: '', of: (w) => (w.memo.attacked ??= flag(w.sim.tick < w.own.alarm || VALUES.foes.of(w) || (w.sim.sys.rival?.raids ?? []).some((r) => !r.back && w.sim.get(r.victim)?.god === w.me))) },

  // ---------- time ----------
  time: { args: '', of: (w) => w.sim.tick },
  night: { args: '', of: (w) => flag(dayTick(w.sim) >= PEOPLE.nightAt) },
  /** Ticks since a row was done, −1 before */
  since: { args: 'N', of: (w, [id]) => { const r = w.rows[id]; return r?.s === 2 ? w.sim.tick - r.at : -1; } },
  /** Ticks since a quest or step began, −1 before */
  open: { args: 'N', of: (w, [id]) => { const r = w.rows[id]; return r?.s === 1 ? w.sim.tick - r.at : -1; } },
  /** Ticks without a sign of the player */
  idle: { args: '', of: (w) => w.sim.tick - w.own.moved },
  /** This line has been read, heard or left out: the picture says so (command heard). Without one it never is, so a mission needs a time as well. */
  heard: { args: 'line', of: (w, [id]) => flag(w.own.heard?.[id]) },
  /** How far the player has led the view by hand since the story began: move in metres, turn in degrees, zoom (closer) in percent. The picture says so (command steer) */
  steered: { args: 'steer', of: (w, [way]) => w.own.steered?.[way] ?? 0 },
  /** Groups that wait at the border */
  groups: { args: '', of: (w) => { let n = 0; for (const g of w.sim.list('group')) if (g.god === w.me && !g.refused && !g.dead) n++; return n; } },
};
