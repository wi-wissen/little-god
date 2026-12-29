// Watchful rivals (free play only, docs/SPIELREGELN.md, section 13): every computer god keeps an account of every other god, and how it stands decides how many
// guards he keeps, how soon he attacks and whom. Four steps: 0 calm, 1 watchful, 2 irritated, 3 beside himself.
//
// Saved in the mind: s.eyes = { [god]: { v: 0 … 1000000, step, why } }. What stands there (houses of war, wonders, a town that outshines his, troops on the way) holds the account up, deeds
// push it, time and kindness lower it. Event: wary { god: whose account, of, step, was, why }.

import { BUILDINGS } from '../../data/buildings.js';
import { RIVAL as R } from '../../data/rival.js';
import { M, clamp, dist2, idiv } from '../../fixed.js';
import { hostile } from '../../relations.js';
import { isDone } from '../../town.js';
import { menOf } from '../army.js';
import { bareOf } from '../impress.js';

const W = R.watch, UNIT = 1000, FULL = 1000 * UNIT;

/** How a computer god regards another one, 0 … 3; 0 for everybody who keeps no account. */
export const stepOf = (sim, god, of) => sim.sys.rival?.gods[god]?.eyes?.[of]?.step ?? 0;
/** The highest step a god has towards anybody who is still there: { of, step } */
export function gravest(sim, god) {
  let best = { of: -1, step: 0 };
  for (const g of sim.gods) { const step = stepOf(sim, god, g.id); if (step > best.step && hostile(sim, god, g.id)) best = { of: g.id, step }; }
  return best;
}

/** What everybody can see of every god, once a second: points that hold an account up, and the reason that counts most. */
function sights(sim) {
  const out = sim.gods.map(() => ({ arms: 0, wonder: 0, march: 0, own: [], houses: 0, men: 0, glory: 0 }));
  for (const t of sim.all('town')) { const o = out[t.god]; if (o) { o.own.push(t); o.glory = Math.max(o.glory, bareOf(sim, t)); } }
  for (const b of sim.all('building')) {
    const def = BUILDINGS[b.type], o = def.group === 'war' || def.wonder ? out[sim.get(b.town)?.god] : null;
    if (!o || def.line) continue;
    if (def.wonder) { if (isDone(b)) o.wonder += W.wonder; } else o.houses++;
  }
  for (const q of sim.all('platoon')) {
    const o = out[q.god], n = o && q.arm !== 'catapult' ? menOf(sim, q).length : 0;
    if (o) o.men += n;
    if (n >= W.large && o.own.every((t) => dist2(t.x, t.z, q.x, q.z) > W.out * W.out)) o.march += W.march;
  }
  out.forEach((o, i) => {
    // People may come at any time, computer gods keep to their waiting time (RIVAL.firstAttack)
    if (o.houses || o.men) o.arms = (sim.gods[i].rival ? W.house.god : W.house.person) + Math.min(W.houses, Math.max(0, o.houses - 1) * W.further);
  });
  return out;
}

/** Points for a god whose best town outshines the best one of this god */
function outshines(sim, skill, his, mine) {
  let n = 0;
  if (his >= W.gloryFrom && sim.tick >= W.gloryAt[skill]) for (const [ratio, points] of W.glory) if (his * 1000 >= mine * ratio) n = points;
  return n;
}
const stepFor = (v, was) => { let n = 0; for (const [i, from] of W.steps.entries()) if (v >= (from - (was > i ? W.hold : 0)) * UNIT) n = i + 1; return n; };

/** Every tick for one computer god. */
export function watch(sim, god, s) {
  const eyes = (s.eyes ??= {}), town = (id) => sim.get(id)?.god === god;
  const push = (of, n, why) => {
    if (!n || of === god || !sim.gods[of] || !hostile(sim, god, of)) return;
    const e = (eyes[of] ??= { v: 0, step: 0, why: '' });
    e.v = clamp(e.v + n * UNIT, 0, FULL);
    if (n > 0) e.why = why;
  };
  for (const e of sim.events) switch (e.type) {
    case 'warning': if (e.by !== undefined && town(e.town)) push(e.by, W.raid, 'raid'); break;
    case 'townTaken': if (e.from === god) push(e.god, W.taken, 'raid'); break;
    case 'townEmpty': if (e.was === god) push(e.god, W.taken, 'lure'); break;
    case 'fear': if (town(e.town)) push(e.god, idiv(e.n * W.fear, 1000), 'fear'); break;
    case 'favour': if (town(e.town)) push(e.god, -idiv(e.n * W.favour, 1000), ''); break;
    case 'groupJoins': if (town(e.from)) push(e.god, e.n * W.lured, 'lure'); break;
    // Rain on his fields, whoever sends it
    case 'miracle': if (e.miracle === 'water') for (const t of sim.all('town')) if (t.god === god && dist2(t.x, t.z, e.x, e.z) <= W.rainNear * W.rainNear) { push(e.god, -W.rain, ''); break; } break;
    default:
  }
  if (sim.tick % 10) return;
  const all = sim.cache.sights?.tick === sim.tick ? sim.cache.sights.all : (sim.cache.sights = { tick: sim.tick, all: sights(sim) }).all;
  for (const g of sim.gods) {
    if (g.id === god) continue;
    const o = all[g.id];
    // Whoever is out or an ally is forgotten
    if (!o.own.length || !hostile(sim, god, g.id)) { delete eyes[g.id]; continue; }
    const shine = outshines(sim, s.skill, o.glory, all[god].glory), floor = Math.min(W.most, Math.max(o.arms, shine) + Math.min(W.wonders, o.wonder) + Math.min(W.marches, o.march)) * UNIT;
    if (!floor && !eyes[g.id]) continue;
    const e = (eyes[g.id] ??= { v: 0, step: 0, why: '' }), low = e.v < floor;
    e.v = low ? Math.min(floor, e.v + W.climb * UNIT) : Math.max(floor, e.v - idiv(W.calm * UNIT, 60));
    if (low) e.why = o.march ? 'march' : o.wonder > Math.max(o.arms, shine) ? 'wonder' : shine > o.arms ? 'glory' : 'arms';
    const step = stepFor(e.v, e.step), was = e.step;
    if (step !== was) { e.step = step; sim.emit('wary', { god, of: g.id, step, was, why: step > was ? e.why : '' }); }
  }
}
