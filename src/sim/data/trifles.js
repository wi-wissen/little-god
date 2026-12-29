// Small hidden things on the maps. Where they lie and what counts stands in the mission.py of each land.

export const TRIFLES = {
  /** Numbers of the things and people of hidden things begin here (sim.add), far behind all others of a game */
  firstId: 50_000_000,
  /** Those of the campaign that the book counts, in its order: land and row */
  list: [['beach', 'k1'], ['beach', 'k2'], ['cove', 'k1'], ['cove', 'k2'], ['fjell', 'k1'], ['fjell', 'k2'], ['highfjell', 'k1'], ['highfjell', 'k2'], ['blossom', 'k1'], ['blossom', 'k2'],
    ['lake', 'k1'], ['lake', 'k2'], ['black', 'k1'], ['black', 'k2'], ['lindra', 'k1'], ['lindra', 'k2']],
  /** Ticks somebody stays in one pose before the next step, and how long they run about after they were found */
  pause: { hide: 20, doze: 20, freeze: 20, sit: 20, stand: 20, quarrel: 20, scold: 20, paint: 20, wave: 20, stroll: 10, go: 10, seek: 42, romp: 6 }, romp: 450,
  /** An animal set down within this distance of the middle of a roof stands on it (mm) */
  roof: 3500,
  /** A snowball let go on a slope: so much above its goal at least and at most so far from it (mm); from start to top speed, gain (mm per tick),
   *  metres of way for each size more, the biggest size, and how far before the goal it stops (mm) */
  snow: { high: 2500, far: 45000, start: 60, top: 520, gain: 9, grow: 5500, most: 3, stop: 3800 },
  /** What is set down this close to its hook hangs there, and what is carried on a head lies this high (mm) */
  hook: 3600, load: 1150,
  /** Whoever walks somewhere is there within this distance (mm), and gives up after so many ways that lead nowhere */
  there: 1400, tries: 12,
  /** So far before the canvas somebody paints (mm) */
  stool: 1600, aside: 1000,
  /** A boat on its course: turn per tick, height of its floor and of a bench above the water, seats: to the side and along it, length of the shaft of a cart (mm) */
  boat: { turn: 34, deck: 260, bench: 620, shaft: 2100, seats: [[0, -1300], [-360, -350], [360, -350], [-360, 500], [360, 500], [0, 1250]] },
  /** Flat stones on each other: thickness (mm), a stone set down this close to the middle joins them (mm), steps to the side by place in the pile (mm) */
  pile: { high: 420, reach: 3600, aside: [[0, 0], [60, -40], [-70, 30], [40, 60], [-30, -50], [20, 10]] },
};

/** Small hidden things are for the hand alone: no creature, worker or seedling of the land takes notice of them */
export const isHidden = (e) => e.id >= TRIFLES.firstId;
