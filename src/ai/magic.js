// Miracles, thrown rocks, sacrifices and the creature of a computer god.

import { CREATURE } from '../sim/data/creature.js';
import { MINDS, RIVAL as R } from '../sim/data/rival.js';
import { MIRACLES } from '../sim/data/miracles.js';
import { NATURE } from '../sim/data/nature.js';
import { PEOPLE } from '../sim/data/people.js';
import { M, dist, dist2, idiv } from '../sim/fixed.js';
import { ageOf, isFree } from '../sim/town.js';
import { edgeDist } from '../sim/work/shape.js';
import { creatureOf } from '../sim/systems/creature.js';
import { claimOf } from '../sim/systems/convert.js';
import { divineRange, inInfluence } from '../sim/systems/influence.js';
import { hasMiracle, lifeOf } from '../sim/systems/miracles.js';
import { manaCap } from '../sim/work/crew.js';
import { REACH, borderTowards, conjure, errand, loose, throwAt, carry } from './hand.js';
import { beastAt, centreOf, preyOf, threatsTo, townsOf } from './view.js';

const ready = (sim, god, key, keep = 0) => hasMiracle(sim, god, key) && sim.gods[god].mana >= MIRACLES[key].mana + keep;
const near = (at) => ({ x: at.x, z: at.z });
function ownInReach(sim, god, { x, z }) {
  const { r } = MIRACLES.overgrowth.throw;
  return sim.nearest(x, z, r, 'person', (p) => !p.door && isFree(p) && sim.get(p.town)?.god === god)
    || sim.nearest(x, z, r + NATURE.buildingReach, 'building', (b) => sim.get(b.town)?.god === god && edgeDist(b, x, z) <= r);
}

/** Help that cannot wait: fire, enemies, wounded. @returns {boolean} errand */
export function rescue(sim, god, s, v) {
  const { town } = v;
  const trapped = sim.count('miracle') && sim.nearest(town.x, town.z, 110 * M, 'person', (p) => p.vines && p.town === town.id && divineRange(sim, god, p.x, p.z));
  const blocked = trapped || v.own.find((b) => b.vines && divineRange(sim, god, b.x, b.z));
  if (blocked) return errand(s, [{ go: [blocked.x, blocked.z] }, { do: { type: 'cutVines', target: blocked.id } }]);
  if (sim.count('fire') && ready(sim, god, 'water')) {
    const f = sim.nearest(town.x, town.z, 110 * M, 'fire', (e) => inInfluence(sim, god, e.x, e.z) && !!sim.nearest(e.x, e.z, 14 * M, 'building', (b) => b.town === town.id));
    if (f && !(s.nowhere.fire > sim.tick)) { s.nowhere.fire = sim.tick + 60; return errand(s, conjure('water', near(f), f.x, f.z)); }
  }
  const foes = sim.count('platoon') ? threatsTo(sim, god, town) : [], beast = beastAt(sim, god, town);
  if (beast) foes.push(beast);
  if (foes.length && !(s.nowhere.foe > sim.tick)) {
    const foe = foes[0], from = inInfluence(sim, god, foe.x, foe.z) ? near(foe) : borderTowards(sim, god, town, foe.x, foe.z);
    for (const key of ['overgrowth', 'lightning', 'fire', 'shield']) {
      if (!ready(sim, god, key)) continue;
      if (key === 'overgrowth' && (foe.kind !== 'platoon' || ownInReach(sim, god, foe))) continue;
      s.nowhere.foe = sim.tick + R.strike[s.skill];
      const at = key === 'shield' ? town : foe;
      return errand(s, conjure(key, key === 'shield' ? near(town) : from, at.x, at.z, key === 'overgrowth'));
    }
  }
  if (ready(sim, god, 'heal', foes.length ? 0 : R.reserve)) {
    let hurt = 0, x = 0, z = 0;
    for (const p of sim.near(town.x, town.z, 70 * M, 'person')) if (p.town === town.id && p.hp < 60 && isFree(p) && !p.door) { hurt++; x += p.x; z += p.z; }
    if (hurt >= 5) { const at = { x: idiv(x, hurt), z: idiv(z, hurt) }; if (inInfluence(sim, god, at.x, at.z)) return errand(s, conjure('heal', at, at.x, at.z)); }
  }
  return false;
}

/** Mana that would run over: water for the fields and groves. */
export function bless(sim, god, s, v) {
  if (sim.gods[god].mana * 10 < manaCap(sim, god) * 6 || !ready(sim, god, 'water', R.reserve)) return false;
  const f = v.done.field?.[s.n % v.done.field.length], t = s.n % 3 ? null : loose(sim, god, 'tree', v.town.x, v.town.z, 90 * M, (e) => e.size < 700), at = t ?? f;
  if (!at || !inInfluence(sim, god, at.x, at.z)) return false;
  const grow = ready(sim, god, 'overgrowth', R.reserve) && (t || (!at.crop && at.ripe < 500));
  return errand(s, conjure(grow ? 'overgrowth' : 'water', near(at), at.x, at.z));
}

/** What hurts most and is defended least: something that burns or costs much, closest to the own border. */
function weakSpot(sim, prey) {
  const order = ['altar', 'temple', 'armoury', 'archery', 'granary', 'storehouse'];
  let best = null, most = 0;
  for (const b of sim.all('building')) {
    if (b.town !== prey.town.id || b.type === 'centre' || b.type === 'field') continue;
    const w = (order.includes(b.type) ? 300 : 100) + Math.max(0, 200 - idiv(dist(b.x, b.z, prey.near.x, prey.near.z), M));
    if (w > most) { most = w; best = b; }
  }
  return best;
}
/** Fear from afar: miracles and rocks across the border. @returns {boolean} errand */
export function strike(sim, god, s, v) {
  const m = MINDS[s.mind], { town } = v;
  if ((!m.strikes.length && !m.rocks) || sim.tick < s.strikeAt) return false;
  s.strikeAt = sim.tick + R.strike[s.skill];
  for (const prey of preyOf(sim, god).filter((p) => p.near === town).sort((a, b) => a.folk - b.folk || a.town.id - b.town.id)) {
    const foreign = prey.town.god >= 0;
    if (sim.tick < (foreign ? R.firstAttack[s.skill] : idiv(R.firstAttack[s.skill], 3))) continue;
    const b = weakSpot(sim, prey);
    if (!b) continue;
    const from = borderTowards(sim, god, town, b.x, b.z);
    if (dist2(from.x, from.z, b.x, b.z) > REACH * REACH) continue;
    // A village is to be frightened, not destroyed; whoever comes anyway is left alone
    const ratio = claimOf(sim, prey.town, god).ratio;
    if (ratio > 1000) continue;
    if (foreign) for (const key of m.strikes) {
      if (!ready(sim, god, key, R.reserve) || (key === 'overgrowth' && ownInReach(sim, god, b))) continue;
      return errand(s, conjure(key, from, b.x, b.z, key === 'overgrowth'));
    }
    if (!m.rocks || (!foreign && ratio < 500)) continue;
    const rock = loose(sim, god, 'rock', from.x, from.z, 90 * M, (e) => e.size >= 700);
    if (rock) return errand(s, throwAt(rock, from, b.x, b.z));
  }
  return false;
}

/** The homeless and the old go to the altar when mana is short, never children: first who gives most for what the town loses. */
export function offer(sim, god, s, v) {
  if (!MINDS[s.mind].sacrifice || sim.gods[god].mana > 4000 || v.heads < 34 || !v.done.altar || sim.tick < s.offerAt) return false;
  s.offerAt = sim.tick + 2 * R.strike[s.skill];
  let victim = null, most = 0;
  for (const p of sim.all('person')) if (p.town === v.town.id && isFree(p) && !p.door && !p.named && !p.platoon && p.act !== 'sleep' && ageOf(sim, p) >= PEOPLE.adultAt) {
    const old = ageOf(sim, p) >= PEOPLE.oldAt, n = lifeOf(sim, p) + (old ? 2500 : 0) + (p.home ? 0 : 2000);
    if ((old || !p.home) && n > most) { victim = p; most = n; }
  }
  victim ??= v.idle[0];
  const a = v.done.altar[0];
  return victim ? errand(s, carry(victim, a.x, a.z)) : false;
}

/** What the creature of such a mind is praised for, and what it has to leave alone */
const RAISE = {
  entertain: {
    praise: ['dance', 'greet', 'help.build', 'attack.creature', 'attack.army'], deals: ['attack.person', 'eat.person', 'attack.house'],
  },
  fight: {
    praise: ['attack.army', 'attack.creature', 'attack.house'], deals: ['eat.person'],
  },
};
/** Raised like that of a player: agreements, and a stroke for what it has just done well or when it hardly trusts its god any more. */
function raise(sim, c, role, send) {
  const { praise, deals } = RAISE[role], missing = deals.find((d) => !c.deals?.includes(d));
  if (missing) { send({ type: 'creatureDeal', deed: missing, on: 1 }); return; }
  const fresh = c.last && sim.tick - c.last.tick <= CREATURE.lessonTicks && praise.includes(c.last.deed) && (c.lean[c.last.deed] ?? 0) < 60;
  if (fresh || (c.trust < CREATURE.trust && !c.act)) send({ type: 'stroke', amount: 100 });
}
/** Role, place and upbringing of the creature, with the commands of a player. @param {(cmd: any) => void} send @returns {boolean} something changed */
export function guide(sim, god, s, v, send) {
  const c = creatureOf(sim, god);
  if (!c || c.act === 'faint' || sim.tick < s.creatureAt) return false;
  s.creatureAt = sim.tick + 150;
  const towns = townsOf(sim, god), hit = towns.find((t) => beastAt(sim, god, t) || (sim.count('platoon') && threatsTo(sim, god, t).length));
  const m = MINDS[s.mind], town = hit ?? towns[0], w = s.war, all = preyOf(sim, god);
  raise(sim, c, m.role, send);
  let role = v.days < 3 ? 'gather' : v.sites.length ? 'build' : 'gather', at = town;
  if (hit) role = 'fight';
  else if (w.phase === 'march') { role = 'fight'; at = centreOf(sim, sim.get(w.target) ?? town) ?? town; }
  else if (m.role === 'entertain' || (m.prowl && sim.tick >= R.firstAttack[s.skill])) {
    // Abroad it makes friends or fear where that helps most
    // In the campaign it leaves the only town of the player alone: who has lost some people would lose the others as well
    const home = (p) => !sim.def.free && p.town.god >= 0 && !sim.gods[p.town.god].rival && townsOf(sim, p.town.god).length < 2;
    const far = sim.def.free ? R.abroad : R.abroadLand, goal = all.filter((p) => p.d2 < far * far && !(home(p) && m.role === 'entertain')).map((p) => ({ p, ratio: claimOf(sim, p.town, god).ratio })).filter((o) => o.ratio < 1100 && o.ratio > 350).sort((a, b) => b.ratio - a.ratio || a.p.town.id - b.p.town.id)[0];
    if (goal && c.hp * 2 > 1000) { role = m.role; at = goal.p.town; }
  }
  if (c.role !== role) { send({ type: 'creatureRole', role }); return true; }
  const centre = at.kind === 'town' ? centreOf(sim, at) : at;
  if (centre && c.leash?.target !== centre.id) { send({ type: 'creatureLeash', target: centre.id }); return true; }
  return false;
}
