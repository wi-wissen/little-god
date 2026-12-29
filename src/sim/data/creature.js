// Balance of the creature (docs/SPIELREGELN.md, section 11). Durations in ticks, lengths in mm, shares in permille.

import { M, DAY } from '../fixed.js';

// New games and lobby seats use the five choices. Scripted rivals and existing companions keep their original species.
const playable = ['ape', 'lion', 'deer', 'panda', 'penguin'];
export const CREATURE = {
  species: playable,
  allSpecies: [...playable, 'wolf', 'cow', 'tiger'],
  minHeight: 2 * M, maxHeight: 12 * M,
  /** Growth in permille per day, mainly with time, a little with every full meal; asleep in its pen it grows faster */
  growPerDay: 30, growPerMeal: 4, growPen: 90,
  /** In the campaign it grows on from land to land, so it takes longer and is fully grown around land 7 (permille) */
  storyGrowth: 500,
  hp: [1000, 6000],
  /** mm per tick by size: small … grown */
  speed: [250, 600],
  /** Loss of needs per day (0 … 1000). Full it goes without food for a good eleven minutes; so every meal counts for more than it did when it was always hungry:
   *  growPerMeal, mealFat and meat here, fed in TRUST, shared in VICE.greed. A meal of its own wins no more trust: it eats smaller ones now */
  decay: { food: 700, rest: 1000, fun: 1600 },
  /** Stroking praises the act of the last 10 s */
  lessonTicks: 100,
  /** Change of the leaning per stroke of 100. No more than 100 per second count, so 5 to 10 s lead to "always" */
  lesson: 12, strokePerSecond: 100,
  /** Ends of the words for a leaning: up to −34 rarely, up to 33 sometimes, below 100 often */
  words: [-34, 33],
  /** Its favourite blanket: it lives and works this far around it (c.leash; lands and computer gods tie it to a place the same way) */
  leashRadius: 30 * M,
  /** Sent or called beyond that, it goes its own ways there for this long before it comes home */
  away: 600,
  /** Hungrier than this and nothing to eat around its blanket, it goes for a meal by itself, home if need be; it comes back once it is full, or after so long */
  starving: 200, forage: 1800,
  /** How much it follows its god, 0 … 1000: at the start */
  trust: 400,
  /** Held by the hand: up to `free` ticks it costs nothing and calms (ticks of anger less per tick), then every second costs trust; after `most` it wriggles free */
  hold: { free: 40, most: 120, calm: 10, cost: 10 },
  /** Food or a toy within this time after being held takes the place of the deed that was stopped: change of both leanings; what it takes even without hunger */
  swap: { ticks: 100, old: -25, now: 15, takes: ['pile', 'animal', 'toy'] },
  /** Being nudged is fun, but only so often */
  nudge: { fun: 30, rest: 30, ticks: 15 },
  /** Called with this much trust it comes at once; below, it thinks about it for up to `slow` ticks and does not run under `lazy`. It waits by the hand for `stay` */
  call: { sure: 600, lazy: 300, slow: 40, stay: 100 },
  /** Its window is opened: if it is free within `wait`, or only out for one of these, it stands for `ticks` and looks up at its god; not when hungrier than `food` */
  look: { wait: 100, ticks: 60, food: 300, from: ['explore', 'follow', 'play', 'greet', 'dance', 'quirk.mane', 'quirk.listen', 'quirk.snack', 'quirk.clap', 'quirk.howl', 'quirk.chew', 'quirk.stalk', 'quirk.inspect', 'quirk.mimic'] },
  builders: 3,
  roles: ['free', 'gather', 'build', 'entertain', 'fight'],
  wakeAfter: 600,
  /** Its night begins and ends this long before that of people */
  early: DAY / 10,
  /** Beaten, it does not fight again before it has this much of its life back (it wakes with half), permille */
  recovered: 700,
  /** The creature of a god without towns lives alone: farthest place from all towns within `far` */
  retire: { step: 30 * M, far: 150 * M },

  /** The plan can be judged this long before the deed; orders are obeyed faster */
  think: 20, thinkOrder: 5,
  /** Rest after a deed, before the next plan; between two looks around when there is nothing to do */
  pause: 30, idle: 20,
  /** How far it looks for things */
  sight: 90 * M,
  /** Distance at which a target weighs half */
  halfWay: 40 * M,
  /** Longest way of a deed, and how long a target is avoided that could not be reached */
  walkTicks: 900, shunTicks: 300,
  /** Weight of doing the same thing again */
  again: 400,
  /** Rest and life gained per day; asleep it sleeps itself full in one night */
  sleepRest: 5200, heal: 200, sleepHeal: 1000, penHeal: 2500,
  /** Food units of a full meal (grown it eats like 20 people), load of resources, both by size */
  meal: [16, 160], load: [150, 1200],
  /** Food value of other meals (0 … 1000) */
  bite: { animal: 600, person: 450, rock: 60 },
  /** Food in a ripe field per worker it has room for */
  fieldFood: 60,
  /** It leaves the town food for this many days, unless its god is cruel (alignment) or it is told to eat */
  reserveDays: 2, cruelAt: -500,
  /** Hungrier than this, it eats what the hand puts before it, within this distance of its skin */
  gift: { pile: 850, animal: 850, person: 500, rock: 300 }, giftReach: 8 * M,
  /** Fun of being fed by the hand */
  treat: 120,
  /** Only eats of its own accord below this satiety */
  appetite: 850,
  /** Radius and strength (per second, 0 … 1000) of dancing */
  dance: { r: 16 * M, fun: 45, faith: 20 },
  greet: { r: 8 * M, fun: 80 },
  /** Growth a watering gives to a field */
  water: 150,
  /** Strength of a blow by size */
  blow: { person: [30, 100], house: [30, 160], creature: [60, 260], army: [30, 150] },
  /** Rocks are kicked and things are thrown with this speed, mm per tick: [forward, up] */
  kick: [450, 140], throwRock: [1500, 900], throwPerson: [900, 800],
  /** Small differences of the species, at most 10 %, permille */
  learn: { ape: 1100 }, strength: { ape: 1050, lion: 1030, deer: 980, panda: 950, penguin: 1000, tiger: 1000, wolf: 980, cow: 950 },
  /** Performance by level: untrained, experienced, perfect ('creature.<role>.1' and '.2' in god.unlocked), permille. Tribute opens a level, practice fills it (PRACTICE.full) */
  level: { gather: [1000, 2000, 3000], build: [1000, 2000, 3000], entertain: [1000, 2000, 3000], fight: [1000, 1500, 2000] },
  /** Long roles dull the free will: per day, and what full dullness does (longer rests in ticks, chance of just sitting there in permille) */
  dullPerDay: 20, wakePerDay: 10, dullPause: 200, dullIdle: 600,
  /** Body 0 … 1000. Start; gains by meat, by a load carried or thrown, by a full meal, by food beyond hunger; per 100 m of way */
  muscle: 300, fat: 200, meat: 40, lift: 3, mealFat: 24, overFat: 30, wayFat: 3, wayMuscle: 1,
  /** Muscle lost per day without use */
  slack: 15,
  /** Strength without muscle and gain with full muscle, slowness at full fat, permille */
  weak: 850, strong: 500, slow: 300,
  /** A deed counts less for the alignment each time (permille) and recovers per day */
  habit: 996, habitBack: 10,
  /** Fun of a full stroke, and by how many ticks it shortens its anger */
  pet: 80, soothe: 100,
  /** Soldiers hit by one blow: at most so many, this far beyond its skin; width of an attacker around it (mm) */
  sweep: [2, 7], sweepReach: 2 * M, attacker: 1200,
  /** People with less life than this are wounded */
  wounded: 70,
  /** Struck by foes it is angry for this long (ticks), which adds to its fury */
  angry: 300, fury: 500,
  /** A disliked deed is slowly forgiven: points per day */
  forgive: 2,
  /** Own houses it has damaged frighten people: part of the grief after a battle (data/army.js), in points */
  dread: 4,
  /** Need below which a role gives no rest from work */
  roleUrge: 400,
};

/**
 * Everything the creature can do of its own accord; every key can be learned and unlearned.
 * { target: what it is done to (for the UI), need: what drives it, share: natural liking (permille), roles, align: change of its alignment,
 *   awe: astonishment at full size, gives: needs it satisfies, ticks: duration, reach: mm between the skins, anim, species?,
 *   vice?: the bad habit it comes from, unlock?: the miracle that has to be bought ('creature.<miracle>'), cruel?: 1 (only with a learned leaning above 0, under a cruel god or by order) }
 */
const D = (target, need, share, anim, ticks, more = {}) => ({ target, need, share, anim, ticks, reach: 1000, align: 0, awe: 0, gives: {}, roles: [], ...more });

export const DEEDS = {
  'eat.food': D('food', 'food', 1000, 'eat', 40, { roles: ['*'] }),
  'eat.animal': D('animal', 'food', 350, 'eat', 40, { roles: ['*'] }),
  'eat.person': D('person', 'food', 60, 'eat', 35, { align: -20, awe: 20, cruel: 1 }),
  'eat.rock': D('rock', 'food', 60, 'eat', 40),
  sleep: D('place', 'rest', 1000, 'sleep', DAY, { roles: ['*'] }),
  play: D('rock', 'fun', 900, 'kick', 12, { roles: ['entertain'], gives: { fun: 120 } }),
  'play.toy': D('toy', 'fun', 1500, 'happy', 40, { roles: ['entertain'], gives: { fun: 250 } }),
  dance: D('people', 'fun', 700, 'dance', 80, { roles: ['entertain'], align: 2, awe: 20, reach: 4000, gives: { fun: 220 } }),
  greet: D('person', 'fun', 700, 'wave', 25, { roles: ['entertain'], align: 1, awe: 3, reach: 2500, gives: { fun: 120 } }),
  'help.food': D('food', 'duty', 800, 'pickup', 15, { roles: ['gather'], align: 2, gives: { fun: 60 } }),
  'help.wood': D('wood', 'duty', 700, 'pickup', 15, { roles: ['gather'], align: 2, gives: { fun: 60 } }),
  'help.ore': D('ore', 'duty', 600, 'pickup', 15, { roles: ['gather'], align: 2, gives: { fun: 60 } }),
  'help.build': D('site', 'duty', 1100, 'build', 40, { roles: ['build'], align: 3, awe: 5, gives: { fun: 60 } }),
  'help.repair': D('broken', 'duty', 1200, 'build', 40, { roles: ['build'], align: 3, awe: 5, gives: { fun: 60 } }),
  'help.water': D('field', 'duty', 500, 'throw', 30, { roles: ['gather'], align: 2, awe: 4, gives: { fun: 60 } }),
  steal: D('store', 'rage', 700, 'pickup', 15, { align: -5, gives: { fun: 150 } }),
  // Bad habits: only with the vice (data VICE), or by order
  'vice.hoard': D('store', 'food', 500, 'hoard', 15, { vice: 'greed', align: -2, gives: { fun: 80 } }),
  'vice.topple': D('decor', 'rage', 600, 'kick', 12, { vice: 'envy', align: -4, awe: 4, reach: 500, gives: { fun: 120 } }),
  'vice.snatch': D('person', 'fun', 500, 'envy', 10, { vice: 'envy', align: -2, gives: { fun: 160 } }),
  'throw.rock': D('rock', 'fun', 250, 'pickup', 10, { awe: 10, gives: { fun: 200 } }),
  'throw.person': D('person', 'fun', 50, 'pickup', 10, { align: -5, awe: 15, cruel: 1, gives: { fun: 250 } }),
  'offer.person': D('person', 'rage', 40, 'pickup', 6, { align: -10, awe: 15, cruel: 1, gives: { fun: 100 } }),
  'attack.person': D('person', 'rage', 120, 'punch', 8, { roles: ['fight'], align: -5, cruel: 1, awe: 8, gives: { fun: 80 } }),
  'attack.house': D('house', 'rage', 150, 'kick', 12, { roles: ['fight'], align: -10, cruel: 1, awe: 12, reach: 500, gives: { fun: 100 } }),
  'attack.creature': D('creature', 'rage', 400, 'punch', 8, { roles: ['fight'], awe: 25, gives: { fun: 100 } }),
  'help.rain': D('fire', 'duty', 900, 'throw', 12, { roles: ['gather', 'build'], unlock: 'water', reach: 10 * M, align: 3, awe: 12, gives: { fun: 60 } }),
  'help.heal': D('wounded', 'duty', 1000, 'pray', 15, { roles: ['gather', 'build', 'entertain', 'fight'], unlock: 'heal', reach: 6 * M, align: 4, awe: 12, gives: { fun: 60 } }),
  'attack.lightning': D('foe', 'rage', 700, 'roar', 12, { roles: ['fight'], unlock: 'lightning', reach: 16 * M, align: -5, awe: 20, cruel: 1, gives: { fun: 80 } }),
  'attack.fire': D('foe', 'rage', 700, 'throw', 12, { roles: ['fight'], unlock: 'fire', reach: 16 * M, align: -5, awe: 20, cruel: 1, gives: { fun: 80 } }),
  protect: D('foe', 'care', 1500, 'kick', 12, { roles: ['*'], awe: 20, gives: { fun: 40 } }),
  tussle: D('hand', 'fun', 0, 'tussle', 30, { reach: 5000, gives: { fun: 120 } }),
  'attack.army': D('army', 'rage', 600, 'kick', 12, { roles: ['fight'], awe: 20, gives: { fun: 80 } }),
  explore: D('place', 'fun', 700, 'curious', 35, { gives: { fun: 140 } }),
  follow: D('hand', 'fun', 700, 'curious', 25, { reach: 4000, gives: { fun: 140 } }),
  'quirk.mane': D('none', 'fun', 700, 'happy', 40, { species: 'lion', awe: 8, gives: { fun: 160 } }),
  'quirk.listen': D('none', 'fun', 900, 'listen', 40, { species: 'deer', gives: { fun: 180 } }),
  'quirk.snack': D('none', 'fun', 900, 'snack', 50, { species: 'panda', gives: { fun: 200 } }),
  'quirk.clap': D('none', 'fun', 900, 'clap', 30, { species: 'penguin', awe: 5, gives: { fun: 180 } }),
  'quirk.howl': D('none', 'fun', 900, 'roar', 40, { species: 'wolf', awe: 6, gives: { fun: 200 } }),
  'quirk.chew': D('none', 'fun', 900, 'sit', 100, { species: 'cow', gives: { fun: 200 } }),
  'quirk.stalk': D('animal', 'fun', 900, 'curious', 30, { species: 'tiger', reach: 3000, gives: { fun: 240 } }),
  'quirk.inspect': D('thing', 'fun', 800, 'curious', 40, { species: 'ape', gives: { fun: 160 } }),
  'quirk.mimic': D('hand', 'fun', 1500, 'pickup', 25, { species: 'ape', gives: { fun: 200 } }),
};

/** What it gets better at by doing, and which deeds belong to it */
const AREAS = {
  carry: ['help.food', 'help.wood', 'help.ore', 'steal'], build: ['help.build', 'help.repair'], water: ['help.water', 'help.rain'], heal: ['help.heal'],
  entertain: ['dance', 'greet'], throw: ['throw.rock', 'throw.person'], wrestle: ['attack.creature', 'attack.army', 'tussle'], protect: ['protect'],
};
export const SKILLS = Object.keys(AREAS);
export const SKILL_OF = Object.fromEntries(Object.entries(AREAS).flatMap(([area, deeds]) => deeds.map((d) => [d, area])));
export const PRACTICE = {
  /** From here on: practising, able, master (0 … 1000) */
  steps: [200, 500, 800],
  /** Gained by a deed, twice as much with the hand this close beside it (mm) */
  gain: 12, near: 15 * M,
  /** What a creature that comes grown can do, permille of its size */
  born: 800,
  /** Practice that fills the first and the second level */
  full: [300, 800],
  /** Chance of a harmless mistake as an utter beginner (permille), none any more from the second step on; in which areas; how long it is embarrassed */
  fumble: 300, funny: ['carry', 'build', 'water', 'entertain', 'throw'], oops: 40,
  /** Area that counts for the performance in a role */
  of: { gather: 'carry', build: 'build', entertain: 'entertain', fight: 'wrestle' },
};
export const TRUST = {
  /** From here on: shy, familiar, inseparable */
  steps: [200, 500, 800],
  /** Won: fed by the hand, a meal or a night of its own, comforted or praised (per 100 points of a stroke, at most `strokes` a day), a deed with the hand beside it, something mended together */
  fed: 16, meal: 3, comfort: 5, praise: 3, caress: 1, strokes: 60, together: 3, mended: 20,
  /** Lost per day: hungry, or at work without joy or sleep, each below `low`; beaten while its god was not there within `there` */
  hungry: 80, toil: 50, low: 120, alone: 40, there: 60 * M,
  /** Below this it hesitates before every order, for up to `slow` ticks; from `keeps` on it never breaks an agreement; from `helps` on it mends unasked what it has broken */
  sure: 300, slow: 30, keeps: 800, helps: 500,
};
/** Bad habits, 0 … 1000 each */
export const VICES = ['greed', 'envy', 'defiance'];
export const VICE = {
  /** From here on: a touch, a habit, its nature */
  steps: [250, 500, 750],
  /** A cause counts as long as `lately`. Per day: a habit feeds itself while there is one; without one every vice goes back, and fast as long as somebody
   *  has looked after it within `care` (a stroke, a treat, a call): from the very top it is gone after about ten minutes */
  lately: DAY / 2, itself: 20, back: 60, care: 3600, mend: 1400,
  /** Fed by the hand beyond its hunger (more than `full`), food as a swap; a day of long hunger; eating beside people and praise for anything else help */
  greed: { over: 25, full: 850, treat: 10, hungry: 70, shared: 15, kind: 6, table: 12 * M },
  /** Praise for stealing and for attacks on people and houses (per 100 points of a stroke); ticks without a glance while the hand cares for everybody else, then per day (at its worst after about an hour); how often it sighs then, and for how long; praise for kindness and a deed with the hand beside it help */
  envy: { praise: 20, alone: 2 * DAY, forgotten: 170, sigh: 600, sighs: 50, kind: 15, together: 4 },
  /** Every second it is held too long; per day of endless work; every order beyond so many in a day; a choice of two things helps; chance to say no per step, permille */
  defiance: { held: 15, toil: 70, orders: 16, order: 8, choice: 40, no: 120 },
  /** Of its own accord: how much a step adds to the urge to eat and to be mean */
  urge: 120,
  /** Load it drags away with greed, permille per step; what defiance takes off every hit, permille per step */
  load: 333, hide: 80,
  /** Own houses it damages keep this share of their life at least, the own store this many days of food */
  spare: 400, spareDays: 1,
};
/** Flaum and Russ sit with it: learning, growth of vices, their going back, urge to be mean and to work (permille); alignment per day; rest between two words of theirs */
export const HELPER = { learn: 1500, vice: 1500, back: 1500, calm: 600, lazy: 700, align: 10, rest: 600 };
/** Four natures: kindness (alignment) and trust */
export const CHARACTER = {
  /** From here on it never kills, not even beside itself or by order; from `good` on it fights without killing */
  pure: 600,
  good: 200, evil: -200, close: 500, strange: 300,
  /** The guardian's sense of duty, the tyrant's blows (permille) */
  duty: 250, blow: 1200,
  /** The accomplice is mean where the hand is: within this, and how much less elsewhere (permille) */
  where: 30 * M, near: 2500, elsewhere: 200,
  /** The timid one runs from foes this close, so far */
  fear: 35 * M, run: 45 * M,
};
/** Protecting its people: a foe this close to it and that close to one of them; urge from kindness and trust (divisors) */
export const PROTECT = { see: 60 * M, near: 30 * M, kind: 2, trust: 4, guardian: 250, least: 60 };
/** Despair when foes kill its people within `sight`: per citizen and soldier, fading per second; at 1000 it is beside itself, at most once a day */
export const DESPAIR = {
  evil: -200, sight: 40 * M, person: 120, soldier: 40, fade: 10, ticks: 300,
  /** Strength of the wild one (permille), what it costs its alignment; comfort that ends it sooner (ticks of holding, or strokes) */
  force: 1500, guilt: 30, calm: 30,
  /** The roar: every so many ticks, so far, so many lay down their weapons, share of its life that each costs (permille) */
  roar: { every: 30, r: 16 * M, most: 5, cost: 25 },
  /** It takes blows for its own people this close to it, a person's life being so many times that of a creature's skin */
  cover: 12 * M, share: 3,
  /** Afterwards: rest left, joy and faith of the town, astonishment; strokes that console it on the same day, trust for that, defiance if nobody comes; how far people keep away */
  tired: 150, love: 300, awe: 60, grieves: 200, trust: 60, alone: 120, shy: 10 * M,
};
/** Whoever gives up is no soldier for this long */
export const SPARED = 2 * DAY;
/** … and takes so long to lay down his weapons */
export const YIELD = 34;
/** Then he looks after the creature that has let him live, for so long, as long as it is this close */
export const GAZE = { ticks: 70, r: 50 * M };
/** Feeling safe, 0 … 1000. Lost per second: a fire close by, homesick farther than this from its blanket; at once: beaten. Won per second by itself, by stroking (per 100 points) and per tick in the hand.
 *  Below `low` it is afraid: it runs to the hand if that is close enough, else home, and sits there for a while */
export const SAFE = { fire: 25, burns: 30 * M, homesick: 2, far: 60 * M, beaten: 500, back: 3, stroke: 80, held: 8, low: 250, hand: 40 * M, sit: 40 };
/** Tired and hungry at once, both below `low`: a fit of temper, at most once a day; comfort that ends it (ticks held or strokes), trust for that, defiance if nobody cares */
export const TANTRUM = { low: 150, ticks: 300, calm: 20, trust: 15, alone: 40, r: 10 * M };
/** Small, half-grown, grown up: from this size on. Learning (permille), defiance and what a choice does against it, duty of the grown */
export const AGES = { from: [330, 700], learn: [1500, 1000, 800], defiance: [1000, 2000, 1000], choice: [1000, 2000, 1000], duty: 60 };
/** Taste: what it eats hungry it likes a little more, up to `most`. Content (every need above `well`) it grows faster (permille). Walking keeps it fit: per 100 m, lost per day, rest saved at most (permille); fat takes this off a blow at most (permille) */
export const HEALTH = { taste: 2, most: 30, well: 500, content: 1100, fit: 2, slack: 60, saved: 250, padded: 100, caught: 100, reach: 4 * M };
/** It watches the hand from this far; after so many times it tries that itself and likes it this much more */
export const COPY = { sight: 60 * M, times: 3, lean: 20, events: ['miracle', 'stored', 'thrown', 'setDown'] };
/** Agreements the player can make with it: what it leaves alone from now on, and how many at once */
export const DEALS = { most: 5, deeds: ['eat.person', 'eat.animal', 'throw.person', 'throw.rock', 'offer.person', 'steal', 'attack.person', 'attack.house', 'attack.creature', 'attack.army', 'vice.hoard', 'vice.topple', 'vice.snatch', 'help.wood', 'greet'] };

/** Its own miracles: they cost no mana but take time (ticks) until the next one. Time of flight; when healing is worth it (permille of the life) */
export const MAGIC = { rest: { water: 600, heal: 900, lightning: 1800, fire: 1200 }, flight: 11, hurtBelow: 700 };
/** Toys: what playing does to its alignment. They lie at the pen or the centre and come back when they are lost. */
export const TOYS = { ball: { align: 0 }, teddy: { align: 3 }, doll: { align: -3 } };
export const TOY = { every: 50, fetch: 60 * M };

/** Character of the species: taste, not ability; liking per deed in permille (1000 = like everyone). */
export const TEMPER = {
  ape: { explore: 1500, play: 1200, steal: 1500, 'help.build': 1200, follow: 1300 },
  lion: { dance: 1300, greet: 1400, 'help.food': 1300, 'eat.animal': 1300, 'help.wood': 800 },
  deer: { follow: 1500, 'help.water': 1400, 'eat.animal': 300, 'attack.person': 500, explore: 1300, greet: 700 },
  panda: { 'eat.food': 1300, 'eat.animal': 200, 'eat.person': 200, 'help.water': 1700, 'attack.person': 500, 'attack.house': 600, explore: 700 },
  penguin: { play: 1500, dance: 1400, greet: 1200, explore: 1300, 'throw.rock': 800, 'help.wood': 800 },
  wolf: { follow: 1900, 'help.wood': 1100, 'attack.person': 700, 'eat.person': 700, 'attack.creature': 1400, 'eat.animal': 1400 },
  cow: { 'eat.food': 1200, 'eat.animal': 200, 'eat.person': 200, 'help.water': 1700, 'attack.person': 500, 'attack.house': 600, explore: 700 },
  tiger: { play: 1500, 'throw.rock': 1500, follow: 700, 'help.build': 800, 'eat.animal': 500, explore: 1200 },
};
/** Tribute for the levels of the roles and toys. */
export const PRICES = {
  'creature.gather.1': 50000, 'creature.build.1': 50000, 'creature.entertain.1': 50000, 'creature.fight.1': 50000,
  'creature.gather.2': 150000, 'creature.build.2': 125000, 'creature.entertain.2': 100000, 'creature.fight.2': 250000,
  'toy.ball': 10000, 'toy.teddy': 10000, 'toy.doll': 10000,
};
export { DAY };
