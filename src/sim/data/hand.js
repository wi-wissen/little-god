// Balance of the hand and of flying things.

export const HAND = {
  /** Largest load of one resource */
  maxLoad: 3000,
  /** Units per tick (600 per second) */
  scoopRate: 60,
  pourRate: 60,
  /** The hand must be this close to a pile to scoop from it (mm) */
  scoopReach: 12000,
  /** Poured resources join a pile of the same kind within this distance (mm) */
  mergeRadius: 2000,
  /** Kinds the hand can lift */
  grabs: ['tree', 'rock', 'pile', 'person', 'animal', 'toy', 'relic'],
  /** Released slower (mm per tick) and lower (mm above the ground) than this, a thing is set down gently */
  gentle: { speed: 300, height: 2500 },
  /** A tree or rock set down this close to where it stood has never been away (mm) */
  sameSpot: 500,
  /** Bought: several things of one kind at once. max: how many by kind, reach: from the hand to the next one (mm), scatter: throws
   *  differ by this share of their speed (permille), gap: between things set down side by side (mm), house: people this close to a
   *  building (mm) are all set down at one place, so that all of them are sent there */
  several: { item: 'hand.several', max: { person: 6, tree: 6, rock: 4 }, reach: 8000, scatter: 120, gap: { person: 1200, tree: 3000, rock: 2600 }, house: 2000 },
  /** Bought: the ghost hand pushes things without taking hold of them. reach: from the hand (mm), speed: fastest push (mm per tick,
   *  too slow to hurt anybody), power: speed × mass (kg) at most, hop: upwards, permille of the speed */
  ghost: { item: 'hand.ghost', kinds: ['person', 'animal', 'rock', 'pile', 'toy', 'relic', 'tree'], reach: 8000, speed: 700, power: 1500000, hop: 250 },
};
export const PHYSICS = {
  /** mm per tick² (9.8 m/s²) */
  gravity: 98,
  /** 40 m/s */
  maxSpeed: 4000,
  /** Highest release above the ground (mm) */
  maxHeight: 200000,
  maxBounces: 2,
  /** Speed kept at a bounce, permille */
  bounce: { tree: 200, rock: 300, pile: 50, person: 150, animal: 150, toy: 650, relic: 200 },
  /** Slower bounces (mm per tick) turn into rolling */
  minBounce: 120,
  /** Speed kept along the ground at each touch, permille */
  slide: 750,
  /** Friction while rolling = steepest slope (permille) on which a thing can rest */
  friction: { tree: 600, rock: 280, pile: 900, person: 700, animal: 700, toy: 90, relic: 650 },
  /** Radius (mm), height as an obstacle (mm) and mass (kg) by kind (a relic has its own mass); rocks and trees scale with their size (trees: not the radius) */
  radius: { tree: 500, rock: 900, pile: 700, person: 350, animal: 450, toy: 500, relic: 600 },
  height: { tree: 8000, rock: 1500, person: 1800, animal: 1400, toy: 1000, relic: 900 },
  mass: { tree: 600, rock: 2500, pile: 300, person: 70, animal: 300, toy: 40, relic: 100 },
  /** A body this many times heavier ploughs through persons and animals instead of bouncing off */
  plough: 4,
  /** Speed (mm per tick) at which a rock fells a tree of the same size, and the speed it keeps (permille) */
  fellSpeed: 800,
  fellKeep: 750,
  /** Speed (mm per tick) at which things slide off roofs */
  roofSlide: 200,
  /** Longest way (mm) between two collision tests */
  subStep: 250,
  /** Everything rests after this many ticks */
  maxTicks: 300,
};
/** Things of the story */
export const RELIC = {
  /** Lightest and heaviest (kg) */
  mass: [20, 300],
  /** Back at its home after this long in the sea (ticks) */
  sea: 100,
};
