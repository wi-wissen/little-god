// Registry of all systems, in the order of their tick. Only the main session edits this file.
//
// A system: {
//   id,                       name of its saved state sim.sys[id] (plain JSON, whole numbers only)
//   init?(sim) → state,       state of a new game (before the land is set up)
//   load?(sim),               rebuild caches that are not saved (after a new game and after loading)
//   tick?(sim),               every 100 ms
//   impact?(sim, body, hit, speed),   physics calls it for every system when a flying body strikes: hit = entity or null
//                             (ground), speed in mm per tick at the moment of impact; sim.get(body.id) may be gone afterwards
//   pour?(sim, god, res, amount, x, z) → amount taken,   the hand pours a resource here
//   commands?: { [type]: { check?(sim, cmd) → 'err.*' | null, run(sim, cmd) } }
// }

import clock from './clock.js';
import weather from './weather.js';
import hand from './hand.js';
import physics from './physics.js';
import relics from './relics.js';
import flora from './flora.js';
import nav from './nav.js';
import build from './build.js';
import work from './work.js';
import people from './people.js';
import creature from './creature.js';
import animals from './animals.js';
import army from './army.js';
import duel from './duel.js';
import influence from './influence.js';
import impress from './impress.js';
import ash from './ash.js';
import convert from './convert.js';
import tribute from './tribute.js';
import miracles from './miracles.js';
import wonders from './wonders.js';
import fire from './fire.js';
import alignment from './alignment.js';
import goals from './goals.js';
import rival from './rival.js';
import feelings from './feelings.js';
import seats from './seats.js';
import script from '../scripting/host.js';

export const SYSTEMS = [nav, clock, weather, hand, physics, relics, flora, build, work, people, creature, animals, army, duel, influence, impress, miracles, wonders, fire, feelings, ash, convert, tribute, alignment, seats, rival, goals, script];
