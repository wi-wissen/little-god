// Balance of the weather (docs/SPIELREGELN.md, section 14). Ticks, permille, wind in mm per second.

import { TICKS_PER_SECOND as S } from '../fixed.js';

const MIN = 60 * S;

export const WEATHER = {
  /** Every weather comes and goes within this time, so the kind only ever changes at strength 0 */
  fade: 40 * S,
  /** Per kind: strength at its height, how long, wind */
  kinds: {
    clear: { strength: [0, 300], ticks: [3 * MIN, 7 * MIN], wind: [1200, 3500] },
    cloudy: { strength: [400, 1000], ticks: [2 * MIN, 5 * MIN], wind: [2500, 5500] },
    rain: { strength: [450, 900], ticks: [2 * MIN, 4 * MIN], wind: [3000, 7000] },
    storm: { strength: [700, 1000], ticks: [90 * S, 150 * S], wind: [13000, 20000] },
    fog: { strength: [500, 900], ticks: [2 * MIN, 4 * MIN], wind: [200, 1000] },
    snow: { strength: [350, 800], ticks: [2 * MIN, 4 * MIN], wind: [1000, 4000] },
  },
  /** Now and then (permille of all clear times) the sun burns: clear with this strength is a drought */
  drought: { chance: 220, strength: [700, 1000] },
  /** The wind changes by at most this much a second: speed, and direction in 1/4096 turn */
  gust: { speed: 400, turn: 12 },

  /** What it does at full strength, permille more or less; weaker weather does less in proportion */
  growth: { clear: -150, cloudy: 0, rain: 250, storm: 250, fog: 0, snow: -1000 },
  trees: { clear: -150, cloudy: 0, rain: 250, storm: 250, fog: 0, snow: -500 },
  march: { storm: -150, snow: -100 },
  walk: { snow: -150 },
  arrows: { storm: -200, fog: -100 },
  sight: { fog: -400, storm: -150, snow: -150 },
  /** Fire: rain from this strength on takes up to `fuel` looks from a flame each time and holds back the sparks */
  douse: { from: 200, fuel: 8 },
  /** Lightning in a storm: one flash in so many ticks (at full strength), one in `hits` strikes a tree this far from every building */
  bolt: { every: [50, 160], hits: 9, away: 32000, from: 500 },
};

/** Kinds that wet the land */
export const WET = { rain: 1, storm: 1 };

const p = (kind, strength, minutes) => ({ kind, strength, ticks: Math.round(minutes * MIN) });
/**
 * Weather of the lands. plan: always the same, over and over (campaign, so that its tasks stay as they were tried); mix: weights of a random
 * sequence; none: calm and clear for good (lands for tests and pictures).
 */
export const CLIMATE = {
  // Summer by the sea, one shower
  beach: { plan: [p('clear', 100, 7), p('cloudy', 600, 3), p('rain', 500, 3), p('clear', 200, 8), p('cloudy', 500, 3)] },
  cove: { plan: [p('clear', 200, 6), p('cloudy', 700, 3), p('rain', 700, 3), p('clear', 150, 7), p('fog', 600, 3), p('cloudy', 500, 3), p('storm', 700, 2), p('cloudy', 500, 3)] },
  fjell: { plan: [p('clear', 0, 5), p('cloudy', 700, 3), p('snow', 400, 2.5), p('clear', 100, 6), p('fog', 600, 3), p('rain', 500, 3), p('cloudy', 600, 4)] },
  highfjell: { plan: [p('cloudy', 500, 4), p('snow', 450, 2.5), p('clear', 0, 6), p('rain', 500, 3), p('fog', 700, 3), p('clear', 100, 5), p('storm', 700, 2)] },
  // Warm rain and morning mist among the cherry trees
  blossom: { plan: [p('clear', 100, 5), p('fog', 600, 3), p('rain', 600, 3), p('clear', 200, 6), p('cloudy', 500, 3), p('rain', 450, 3)] },
  lake: { plan: [p('fog', 700, 3), p('clear', 100, 6), p('cloudy', 600, 3), p('rain', 600, 3), p('clear', 200, 5), p('storm', 700, 2)] },
  // Under the volcano it is dry, storms are short
  black: { plan: [p('cloudy', 700, 5), p('clear', 500, 5), p('storm', 700, 2), p('cloudy', 600, 5), p('rain', 500, 3), p('clear', 300, 4)] },
  // Ash country as well: sun that burns, little rain
  lindra: { plan: [p('clear', 400, 6), p('cloudy', 700, 5), p('rain', 450, 3), p('clear', 500, 6), p('storm', 800, 2), p('fog', 500, 3)] },
  skirmish: { mix: { clear: 40, cloudy: 22, rain: 18, storm: 7, fog: 13 } },
};
