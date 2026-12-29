// Balance of the campaign engine (docs/KAMPAGNE.md, section 4; docs/SPIELREGELN.md, section 12). Numbers of a land stand in its table.

export const GOALS = {
  /** Conditions are looked at once in this many ticks, general lines in this many; events are counted at once */
  every: 5, chatter: 20,
  /** Hint for a step after this time without progress; quests that count as open at once and how long they do; pause between general lines */
  tipAfter: 400, open: 3, young: 3600, between: 3000,
  /** Attacks from the tables are announced this long before; forgotten throws are swept this often */
  warn: 600, sweep: 600,
  /** Warnings this close to each other mean the same attack (ticks) */
  sameRaid: 1800,
  /** Around the places of an open quest the hand works outside the own border as well (mm, R13) */
  help: 30000,
  /** So close to the middle of the picture something counts as looked at: watching() (m) */
  watch: 25,
  /** More than this is not counted of how far the view was led: steered() */
  steer: 1000,
  /** Height in which the hand carries things (mm) */
  carry: 3000,
  /** Good or evil end of a land from this alignment (permille) */
  side: 350,
  /** Tribute for a land that is won */
  won: { beach: 20000, cove: 60000, fjell: 100000, highfjell: 120000, blossom: 150000, lake: 150000, black: 200000, lindra: 500000 },
};
