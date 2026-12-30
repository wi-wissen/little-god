// Who belongs to which platoon, and how strong they are. The lists are a cache: people in order of their ids.

import { ARMS, ARMY, STRENGTH as S } from '../../data/army.js';
import { dist2, idiv } from '../../fixed.js';
import { allied, hostile, peaceLeft, stanceOf } from '../../relations.js';
import { isMenacing, isPeaceful } from '../creature/body.js';

/** Value of something at a level. */
export const lift = (level, n) => idiv(n * (1000 + ARMY.perLevel * (level - 1)), 1000);
export const topHp = (arm, level) => lift(level, arm === 'catapult' ? 100 : ARMS[arm].hp);

/** { men, recruits: platoon id → people, engine: platoon id → engine }. Made anew after forget() or when things have come or gone;
 *  whoever has fallen since is left out by menOf(). */
export function roster(sim) {
  let c = sim.cache.army;
  const people = sim.count('person'), flags = sim.count('platoon'), engines = sim.count('engine');
  if (c && c.people === people && c.flags === flags && c.engines === engines) return c;
  c = sim.cache.army = { people, flags, engines, men: new Map(), recruits: new Map(), engine: new Map() };
  for (const q of sim.all('platoon')) { c.men.set(q.id, []); c.recruits.set(q.id, []); }
  if (!c.men.size) return c;
  for (const p of sim.all('person')) if (p.platoon) (p.recruit ? c.recruits : c.men).get(p.platoon)?.push(p);
  for (const e of sim.all('engine')) c.engine.set(e.platoon, e);
  return c;
}
/** After somebody has joined or left. */
export const forget = (sim) => { sim.cache.army = null; };

/** Living soldiers of a platoon, without those still on the way to the flag. */
export const menOf = (sim, q) => (roster(sim).men.get(q.id) ?? []).filter((p) => p.platoon === q.id && !p.recruit && sim.get(p.id) === p);
export const recruitsOf = (sim, q) => (roster(sim).recruits.get(q.id) ?? []).filter((p) => p.platoon === q.id && p.recruit && sim.get(p.id) === p);
export const engineOf = (sim, q) => { const e = roster(sim).engine.get(q.id); return e && sim.get(e.id) === e ? e : null; };
export const platoonsOf = (sim, god) => [...sim.all('platoon')].filter((q) => q.god === god);

/** The platoon that leads all those linked with q; q itself when it is not linked or only follows by an order. */
export function headOf(sim, q) {
  let o = q;
  for (let n = 0; o.link && o.tied && n < 99; n++) { const to = sim.get(o.link); if (!to) break; o = to; }
  return o;
}

/** Strength around a place by god: whoever can fight there. Fleeing platoons and beaten creatures do not count.
 *  @param {number} [view] a god: of foreign creatures only those that are up to a fight */
export function strengths(sim, x, z, r, view = -1) {
  const out = sim.gods.map(() => 0), rr = r * r, c = roster(sim);
  for (const q of sim.all('platoon')) {
    if (q.order === 'flee' || out[q.god] === undefined) continue;
    const top = topHp(q.arm, q.level), each = lift(q.level, q.arm === 'catapult' ? S.crew : S.man);
    let hp = 0;
    for (const p of c.men.get(q.id) ?? []) if (!p.vines && p.hp > 0 && p.platoon === q.id && !p.recruit && dist2(p.x, p.z, x, z) <= rr && sim.get(p.id) === p) hp += p.hp;
    out[q.god] += idiv(each * hp, top);
    const e = q.arm === 'catapult' ? engineOf(sim, q) : null;
    if (e && !e.vines && dist2(e.x, e.z, x, z) <= rr) out[q.god] += lift(q.level, S.engine);
  }
  for (const b of sim.all('creature')) if (out[b.god] !== undefined && b.act !== 'faint' && !isPeaceful(b) && dist2(b.x, b.z, x, z) <= rr && (view < 0 || isMenacing(sim, b) || friendly(sim, b.god, view))) out[b.god] += idiv(b.hp, S.creature);
  return out;
}
/** Fighting strength of a god near a place; 10 = a fresh swordsman. */
export const strengthAt = (sim, god, x, z, r) => strengths(sim, x, z, r)[god] ?? 0;
const pair = (a, b) => (a < b ? `${a}/${b}` : `${b}/${a}`);
/** Same god, truce, friend or vassal (relations.js): no fighting, gates open; also the first minutes of free play. A vassal who is under attack defends himself. */
export const friendly = (sim, a, b) => (!hostile(sim, a, b) || peaceLeft(sim, a, b) > 0) && (a === b || !(sim.sys.army?.feuds?.[pair(a, b)] > sim.tick));
/** A town of a vassal may still be taken by force (docs/kampagne/land-4.md): he stays a vassal, only the troops fight for a while. */
export const isVassal = (sim, a, b) => a >= 0 && b >= 0 && a !== b && stanceOf(sim, a, b) === 'vassal';
/** A creature that strikes soldiers in the first minutes of free play finds no peace: they and their friends strike back for a while. Centres stay safe (army.js). */
export function provoke(sim, a, b) { if (peaceLeft(sim, a, b) > 0 && !allied(sim, a, b)) (sim.sys.army.feuds ??= {})[pair(a, b)] = sim.tick + ARMY.feud; else feud(sim, a, b); }
export function feud(sim, a, b) { if (isVassal(sim, a, b)) (sim.sys.army.feuds ??= {})[pair(a, b)] = sim.tick + ARMY.feud; }
/** { own: strength of a god with its friends, foe: that of all others } from strengths() */
export function sides(sim, all, god) {
  const out = { own: 0, foe: 0 };
  all.forEach((v, g) => { out[friendly(sim, g, god) ? 'own' : 'foe'] += v; });
  return out;
}
