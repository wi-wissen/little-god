// Playing together (option `seats` of free play): who sits where, gifts among allies. Fields of a god that only exist there:
// seat: 'human'|'computer' as chosen in the lobby, colour, team (relations.js: allied), stand: { mind, skill } of the computer that stands in.
//
// While a computer stands in for somebody who is gone, god.rival is set as for any computer god and god.was keeps what it changes about the
// creature: { role, leash, lean, deals }. god.gave: tick of the last gift.

import { newMind } from '../../ai/think.js';
import { GIVE, SEATS } from '../data/rival.js';
import { dist2 } from '../fixed.js';
import { allied } from '../relations.js';
import { capacity, townOf } from '../town.js';
import { creatureOf } from './creature.js';
import hand from './hand.js';
import { groundOf, onLand } from './physics.js';

/** Do several people share this world? Then nobody alone changes what is there for all. */
export const isShared = (sim) => sim.gods.filter((g) => g.seat === 'human').length > 1;
/** Does a computer play for this person just now? */
export const isStandIn = (sim, god) => sim.gods[god]?.seat === 'human' && !!sim.gods[god].rival;

/** Empty the hand without loss: things are set down on dry ground, a load is laid down, a miracle goes back. */
function openHand(sim, god) {
  const { shake } = hand.commands, h = sim.gods[god].hand, code = shake.check(sim, { god }), wet = groundOf(sim, h.x, h.z) < 0;
  if (code === 'err.hand.empty') return;
  if (code || wet) { const town = townOf(sim, god); if (town) { h.x = onLand(town.x); h.z = onLand(town.z + 12000); } }
  shake.run(sim, { god });
}
/** Raids of a land and garrisons know their platoons by the mind that sent them: they stay where they are, as ordinary platoons. */
function forgetPlans(sim, god) {
  const s = sim.sys.rival;
  s.raids = s.raids.filter((r) => r.god !== god);
  for (const id in s.guards) if (sim.get(Number(id))?.god === god) delete s.guards[id];
}

/** A computer takes the place of a person; the first minutes it only looks after the town. */
function takeOver(sim, g) {
  const c = creatureOf(sim, g.id), until = sim.tick + SEATS.tend, mind = newMind(g.stand);
  openHand(sim, g.id);
  if (c) g.was = { role: c.role, leash: c.leash && { ...c.leash }, lean: { ...c.lean }, deals: [...c.deals ?? []] };
  g.rival = { ...g.stand };
  mind.war.next = until;
  sim.sys.rival.gods[g.id] = Object.assign(mind, { tends: until, strikeAt: until, offerAt: until });
}
/** The person is back: the creature is as it was told to be, what was built and learned stays. */
function giveBack(sim, g) {
  const c = creatureOf(sim, g.id), { was } = g;
  openHand(sim, g.id);
  if (c && was) {
    c.lean = was.lean;
    if (was.deals) c.deals = was.deals;
    if (!c.retired) { c.role = was.role; c.leash = was.leash?.target && !sim.get(was.leash.target) ? { ...was.leash, target: 0 } : was.leash; }
  }
  delete g.was; delete g.rival;
  delete sim.sys.rival.gods[g.id];
  forgetPlans(sim, g.id);
}

/** Own town that has most of a resource. */
function giver(sim, god, res) {
  let best = null;
  for (const t of sim.list('town')) if (t.god === god && (!best || t.stock[res] > best.stock[res])) best = t;
  return best;
}
/** Town of an ally with room for it all, closest to the giver. */
function taker(sim, god, from, res, amount) {
  let best = null, bd = 0;
  for (const t of sim.list('town')) if (t.god === god && capacity(sim, t.id) - t.stock[res] >= amount) { const d = dist2(t.x, t.z, from.x, from.z); if (!best || d < bd) { best = t; bd = d; } }
  return best;
}
const GIFTS = ['food', 'wood', 'ore'];

export default {
  id: 'seats',
  commands: {
    /** { on: 'computer'|'human' }: a computer plays for this god, or no longer. Put in by the game when somebody is gone or back, never by a player */
    seat: {
      check: (sim, { god, on }) => (sim.gods[god].seat !== 'human' ? 'err.unknown' : on === 'computer' || on === 'human' ? null : 'err.seat'),
      run(sim, { god, on }) {
        const g = sim.gods[god];
        if ((on === 'computer') === !!g.rival) return;
        if (on === 'computer') takeOver(sim, g); else giveBack(sim, g);
        sim.emit('seat', { god, on });
      },
    },
    /** { to: god, res: 'food'|'wood'|'ore', amount }: from the own store that has most to the closest one of an ally with room */
    give: {
      check(sim, { god, to, res, amount }) {
        if (!Number.isSafeInteger(to) || !allied(sim, god, to)) return 'err.give.ally';
        if (!GIFTS.includes(res)) return 'err.give.what';
        if (!Number.isSafeInteger(amount) || amount < GIVE.least || amount > GIVE.most) return 'err.give.amount';
        const from = giver(sim, god, res), g = sim.gods[god];
        if (!from || from.stock[res] < amount) return 'err.give.poor';
        if (g.gave !== undefined && sim.tick - g.gave < GIVE.rest) return 'err.give.soon';
        return !townOf(sim, to) ? 'err.give.town' : taker(sim, to, from, res, amount) ? null : 'err.give.full';
      },
      run(sim, { god, to, res, amount }) {
        const from = giver(sim, god, res), town = taker(sim, to, from, res, amount);
        from.stock[res] -= amount; town.stock[res] += amount;
        sim.gods[god].gave = sim.tick;
        sim.emit('gift', { god, to, res, amount, from: from.id, town: town.id, x: town.x, z: town.z, fromX: from.x, fromZ: from.z });
      },
    },
  },
};
