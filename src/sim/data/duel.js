// Balance of fights between creatures (docs/SPIELREGELN.md, section 11). Ticks, permille, mm.

import { M } from '../fixed.js';

export const DUEL = {
  /** One exchange: wind up, strike, breathe; about 20 of them until one gives in */
  windUp: 9, round: 24,
  /** Free distance between two fighters; how fast they close in by size (mm per tick); a fight without contact ends */
  gap: M, step: [200, 420], apart: 150,
  /** Harm of a blow by size (skill, muscle and health change it); luck ± permille */
  harm: [98, 590], luck: 150,
  /** What is left of the strength at the end of its life, permille */
  weary: 700,
  /** Costs of the moves; breath per exchange, extra for one that rests. A blocked or stopped attack costs `foiled` more. Fat costs up to `heavy` permille of the breath */
  stamina: { full: 1000, blow: 150, block: 60, throw: 220, special: 550, breath: 130, rest: 260, heavy: 400, foiled: 120 },
  /** Harm in permille: a blow against a block, a throw that lifts a blocking foe, two throws at once, the special, the special against a block; against an opening */
  hit: { blocked: 200, thrown: 1250, clinch: 450, special: 2000, specialBlocked: 700, open: 1600 },
  /** How far a thrown one flies (mm) */
  toss: 3 * M,
  /** Liking of the moves. Weak ones block more */
  likes: { blow: 45, block: 22, throw: 20, special: 30 },
  /** Added to blow and special when the foe is open */
  chance: 60, careful: 25, weakBelow: 400,
  /** Chance to see through the foe, permille: always, with full craft, and for every time the foe has just repeated its move (up to a most). Craft: per fight, per point of leaning, per level */
  read: 80, readCraft: 350, repeat: 100, repeatMost: 400, craft: { fight: 60, lean: 3, level: 150 },
  /** Everybody sees what the other is about to do (duelOf().next); this often it does something else after all, permille */
  feint: 600,
  /** A move tapped by the player counts this long */
  wish: 40,
  /** Muscles and fun from a fight */
  muscle: 10, fun: 250,
};
export const MOVES = ['blow', 'block', 'throw', 'special'];
