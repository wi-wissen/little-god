// Limits of the Python scripts (docs/SKRIPTE.md). Counted in instructions of the machine, never in milliseconds: every player stops at the same place.

export const SCRIPTS = {
  /** All scripts of a land together per tick; what is left goes on in the next one */
  tick: 1500,
  /** One look at the conditions of a wait_until() or choice(), and how often each one gets it (ticks; less often when many wait) */
  sync: 1500, every: 5,
  /** Reading the scripts of a land, building its world */
  build: 2_000_000,
  /** One single instruction, e.g. copying a list: elements during the game and while a land is built */
  one: 20_000, oneBuild: 1_000_000,
  /** Elements all variables may hold together, looked at once in so many ticks */
  memory: 50_000, weigh: 50,
  /** Handlers at work at the same time; handlers a land may have; mistakes that are kept */
  tasks: 60, handlers: 200, errors: 5,
  /** Cost of a command that looks around or changes something, in instructions */
  command: 100,
  /** People one command may bring; things and people in the world from which on nothing more comes; goods a command may lay down (the rest of a
   *  store lies on the ground in piles); names set_flag() may invent in one land */
  people: 60, things: 12_000, folk: 3000, goods: 1_000_000, flags: 500,
  /** The table of a land is looked at every few ticks, outside of the budget: rows (quests, ways, events …), deeds, parts of all conditions together.
   *  A look around with near() counts as one part per `look` metres. */
  rows: 400, deeds: 1000, parts: 4000, look: 5,
  /** Longest condition, deed or way that a script may build, in characters of JSON */
  made: 20_000,
  /** Longest source text in characters */
  source: 200_000,
};
