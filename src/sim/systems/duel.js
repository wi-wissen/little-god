// Fights between creatures of different gods (section 11): the ring is in duel/ring.js, how they begin in creature/deeds.js
// (attack.creature). Soldiers, engines and walls are targets of ordinary deeds. The player may choose the next move by tapping.

import { DUEL, MOVES } from '../data/duel.js';
import { creatureOf } from './creature.js';
import { COUNTER, fightOn } from './duel/ring.js';

export { COUNTER, craftOf, startDuel } from './duel/ring.js';

/** For the UI: the fight of a god's creature or null: { foe, foeGod, stamina, foeStamina, hp, foeHp, moves: { key: possible }, next: the move the foe is about to make, 'rest' or '' while blows fall, answer: the move that beats it */
export function duelOf(sim, god) {
  const c = creatureOf(sim, god), f = c?.fight, foe = f && sim.get(f.foe);
  if (!foe?.fight) return null;
  // Between two blows everybody sees what the foe is up to
  const ring = sim.sys.duel.fights.find((r) => r.a === c.id || r.b === c.id), next = ring && ring.phase !== 'strike' ? foe.fight.next ?? '' : '';
  const free = foe.fight.open || next === 'rest', answer = (next && (free ? ['special', 'blow'] : [COUNTER[next]]).find((m) => f.stamina >= DUEL.stamina[m])) || '';
  return { foe: foe.id, foeGod: foe.god, stamina: f.stamina, foeStamina: foe.fight.stamina, hp: c.hp, foeHp: foe.hp, moves: Object.fromEntries(MOVES.map((m) => [m, f.stamina >= DUEL.stamina[m]])), next, answer };
}

export default {
  id: 'duel',
  init: () => ({ fights: [] }),
  load(sim) { sim.sys.duel ??= { fights: [] }; },
  commands: {
    /** Next move { move: 'blow' | 'block' | 'throw' | 'special' } */
    duelMove: {
      check(sim, { god, move }) {
        const f = creatureOf(sim, god)?.fight;
        if (!f) return 'err.duel.none';
        if (!MOVES.includes(move)) return 'err.duel.move';
        return f.stamina >= DUEL.stamina[move] ? null : 'err.duel.tired';
      },
      run(sim, { god, move }) { const f = creatureOf(sim, god).fight; f.wish = move; f.wishAt = sim.tick; },
    },
  },
  tick(sim) { const s = sim.sys.duel; if (s.fights.length) s.fights = s.fights.filter((f) => fightOn(sim, f)); },
};
