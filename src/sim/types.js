// Shapes of the shared data (JSDoc only). Everything is plain JSON with whole numbers.
//
// Positions in mm; x/z are changed only through sim.move(). The height y exists ONLY while something is held, flies or
// rolls; without y it stands on the ground.

/**
 * @typedef {Object} Body fields of everything the hand can hold (tree, rock, pile, person, animal)
 * @property {number} [y] height in mm above sea level
 * @property {number} [vx] mm per tick @property {number} [vy] @property {number} [vz]
 * @property {1} [fly] 1 while flying or rolling. Only physics.js sets it: start flights with launch(). Everyone else skips
 *   entities with fly or heldBy. Flight data: sim.sys.physics.bodies[id] = { by, n, roll, t }
 * @property {number} [heldBy] god id, only while held
 *
 * @typedef {{ id: number, kind: 'tree', x: number, z: number, rot: number, species: 'oak'|'pine'|'olive'|'cypress'|'acacia'|'baobab', size: number, uprooted?: 1, cut?: number, stump?: number, pulled?: number }} Tree size: growth in permille 100 … 1000
 * @typedef {{ id: number, kind: 'rock', x: number, z: number, rot: number, size: number, ore: number, noToy?: 1 }} Rock size in permille 400 … 1600
 * @typedef {{ id: number, kind: 'pile', x: number, z: number, res: 'food'|'wood'|'ore', amount: number, kept?: number, named?: string }} Pile kept: only the hand takes it, no citizen; the id of the house whose firewood it is, or 1
 *
 * @typedef {Object} Hand part of a god
 * @property {number} x @property {number} z last reported place
 * @property {number} holds id of the held entity or 0 @property {number[]} [more] ids of further held things of the same kind
 * @property {''|'food'|'wood'|'ore'} res resource in the hand @property {number} amount
 * @property {string} [miracle] key of the prepared miracle
 * @property {number} scoop id of the pile being scooped or 0 @property {0|1} pouring
 *
 * @typedef {Object} God index in sim.gods = id
 * @property {number} id @property {string} people @property {number} alignment −1000 … 1000
 * @property {number} mana @property {number} tribute @property {string[]} unlocked bought buildings, miracles, abilities
 * @property {Hand} hand
 */

export {};

/**
 * Stage 2 ------------------------------------------------------------------------------------------------------------
 *
 * @typedef {Object} Town a settlement; x/z = centre. A neutral village has god −1.
 * @property {number} id @property {'town'} kind @property {number} x @property {number} z
 * @property {number} god @property {string} people @property {string} name key for the UI
 * @property {{ food: number, wood: number, ore: number }} stock @property {number} mood 0 … 100, average
 * @property {{ type: string, score: number }|null} [wish] largest building wish
 * @property {number} hungry tick since when nothing was left to eat, or 0
 *
 * @typedef {Object} Building x/z = middle of the footprint, front (door) at local +z
 * @property {number} [vines] id of the miracle blocking this building
 * @property {number} id @property {'building'} kind @property {string} type key of BUILDINGS
 * @property {number} town @property {number} x @property {number} z @property {number} rot
 * @property {number} w @property {number} d @property {number} h mm, copied from the table (physics and picking read them)
 * @property {number} hp @property {number} variant looks 0 … 7
 * @property {{ wood: number, ore: number, work: number }} [site] only while under construction: delivered material and work done
 * @property {number} [storeys] highrise @property {number} [ripe] field: growth 0 … 1000
 * @property {number} [crop] food left on a ripe field @property {number} [grow] @property {number} [care] @property {number} [fert] permille, more own fields of the field
 * @property {any} [repair] running repair @property {number} [dead] graveyard: graves used
 * @property {1} [scar] its own god's creature has damaged it
 * @property {number} [breed] home: progress towards the next child in ticks
 *
 * @typedef {Object} Person
 * @property {number} [vines] id of the miracle binding this person
 * @property {number} [vineTick] next tick at which the vines tighten
 * @property {number} id @property {'person'} kind @property {number} town @property {number} x @property {number} z @property {number} rot
 * @property {0|1} sex @property {number} born tick (may be negative) @property {number} hp 0 … 100
 * @property {number} home building id or 0
 * @property {{ food: number, home: number, rest: number, care: number, fun: number, faith: number }} needs 0 … 1000 = satisfied
 * @property {number} mood 0 … 100
 * @property {string} job '' or key of JOBS or 'carrier' (free people collecting piles) @property {any} [task] owned by work.js @property {0|1} disciple set by the hand, stays @property {number} place id of the workplace or 0
 * @property {string} act what the person does now, for people.js, renderer and UI: idle work eat sleep fun care pray flee wander …
 * @property {number} step inner state of act (whole number) @property {number} until tick
 * @property {string} anim for the renderer: stand walk carry chop mine dig hammer pray eat sleep dance cheer flee wave kneel
 * @property {{ res: 'food'|'wood'|'ore', amount: number }|null} carry
 * @property {number} [goal] id of the partner (breeder) @property {number} [aim] id of the current target @property {number} [tow] tick @property {number} [starve] ticks @property {number} [mother] id @property {number[]} [door] [x, z], only while asleep indoors
 * @property {number[]|null} path way points x, z, x, z … (nav.js owns it) @property {number} [spared] tick until which somebody who has given up is not called to the flag, and thinks of moving to sparedBy, the god of the creature
 *
 * @typedef {Object} Creature
 * @property {number} id @property {'creature'} kind @property {number} god @property {string} species @property {string} name
 * @property {number} x @property {number} z @property {number} rot @property {number} grow 0 … 1000 @property {number} born
 * @property {number} hp @property {number} align −1000 … 1000
 * @property {{ food: number, rest: number, fun: number, safe: number }} needs @property {string} role free gather build entertain fight
 * @property {{ target: number, x: number, z: number, r: number, laid?: 1, unseen?: 1 }|null} leash its blanket (laid) or the place a land ties it to; target 0: a place; unseen: it follows somebody of its own accord, nothing shows it
 * @property {Record<string, number>} lean learned leanings −100 … 100 by deed, e.g. 'eat.food', 'eat.person', 'throw.rock'
 * @property {string} act deed being done or planned @property {string} thought key for the thought bubble, '' = none
 * @property {{ deed: string, tick: number }|null} last the deed that a stroke refers to
 * @property {number} target @property {number} step @property {number} until
 * @property {any} [leg] @property {any} [order] @property {number} [holds] id of a thing it holds (that thing has its own y)
 * @property {number} [muscle] @property {number} [fat] @property {number} [dull] 0 … 1000 each; more own fields: bed, pet, meal, shun, plump, way, habit, sway, touch
 * @property {number} [trust] 0 … 1000 @property {Record<string, number>} [skills] 0 … 1000 by area (SKILLS) @property {string[]} [deals] deeds it has agreed to leave alone @property {{ since: number }|null} [grip] the hand of its god holds it @property {{ deed: string, until: number }|null} [halted] what that stopped @property {{ x: number, z: number, until: number, on?: number }|null} [look] its window was opened, it looks up at its god @property {number} [away] tick until which it may be away from its blanket
 * @property {string} anim action of createCreature(): idle walk run sit sleep eat pickup carry throw build dance wave pray roar …
 * @property {number} lesson 0 … 100 of the last lesson and @property {number} lessonAt its tick (looks: happy)
 * @property {{ res: 'food'|'wood'|'ore', amount: number }|null} carry @property {number[]|null} path
 */

/**
 * Stages 3 and 4 -----------------------------------------------------------------------------------------------------
 *
 * Town, more: {number} base threshold of a foreign town @property threat {number} permille added by refusals; a land gives it
 *   as addTown(sim, { god: -1, threshold, village: 1 }) (village: vanishes when empty, a town stays as a ruin)
 *
 * @typedef {Object} Group people that want to belong to another god; they wait with a flag at the border
 * @property {number} id @property {'group'} kind @property {number} x @property {number} z @property {number} rot
 * @property {number} town where they come from @property {number} god whom they ask @property {number[]} people ids @property {number} since tick
 * Commands: accept { target }, decline { target }. Events: groupComes, groupJoins, groupRefused, groupDies, townEmpty.
 *
 * @typedef {Object} Miracle at work in the world. The owner can free a target with cutVines { target }.
 * @property {number} id @property {'miracle'} kind @property {string} type water heal shield fire lightning overgrowth
 * @property {'throw'|'pour'|'patch'} mode patch: burning ground @property {0|1} [air] in flight, then y counts @property {number} [y] @property {number} [hp] shield @property {number} [n] @property {any} [seen]
 * @property {number} x @property {number} z @property {number} r mm @property {number} god @property {number} from tick @property {number} until tick
 *
 * @typedef {Object} Fire
 * @property {number} id @property {'fire'} kind @property {number} x @property {number} z @property {number} on id of the burning thing or 0
 * @property {number} fuel @property {number} gen distance from the first spark
 * @property {number} heat 0 … 1000 @property {number} god who lit it, −1 nobody
 * @property {number} [whole] site of a wonder: its life when the fire began @property {number} [looks] how long it has been burning
 *
 * Commands: grab { target, add?: 1 } (ability hand.several), push { target, vx, vz } (ability hand.ghost, event pushed { id, god, x, z }),
 *   unlock { item }, prepare { miracle } (into the hand: hand.miracle = key), miracle { x, y, z, vx, vy, vz, mode: 'throw'|'pour' }.
 * Events: tribute, unlocked, prepared, miracle, miracleEnd, fire, fireOut, deed { god, key, amount }, questNew, questDone, landWon, landLost, say { line }.
 */

/**
 * Stage 5 ------------------------------------------------------------------------------------------------------------
 *
 * @typedef {Object} Platoon a flag with its soldiers
 * @property {number} id @property {'platoon'} kind @property {number} x @property {number} z place of the flag @property {number} rot
 * @property {number} god @property {number} town home @property {'sword'|'bow'|'catapult'} arm @property {number} want size ordered
 * @property {number} level 1 … 10 @property {number} xp @property {string} order '' hold move attack siege conquer garrison follow
 * @property {number} target id or 0 @property {number} link id of the platoon it follows or 0 @property {0|1} [tied] linked by the player: orders to either are for both @property {number} mood 0 … 100 courage
 *
 * Soldiers stay entities of kind 'person' with { platoon: id, job: 'soldier', act: 'march'|'fight'|'shoot'|'garrison' }: they keep home,
 * hunger (double) and town, but neither age nor work. An engine is kind 'engine' { platoon, x, z, rot, hp, crew, vines? }.
 *
 * Commands: muster { town, arm, size, x, z } (needs armoury, archery house, siege works), order { target: platoon, x, z, at? (entity) },
 *   mergeTroops { target, with }, link { target, with } (0: untie), disband { target }.
 * Events: mustered, shot { x, y, z, tx, ty, tz, arm }, clash, fell, wallBroken, siegeHit, conquering { town, god, left, all }, townTaken { town, from, god },
 *   platoonLost, levelUp, warning { god, x, z, in }, duel, duelBlow, duelEnd.
 */

// ── Campaign contracts (docs/KAMPAGNE.md section 5, rules R1 to R12) ────────────────────────────────────────────────

/**
 * R1 Named people: a normal person with `named` (key: 'mira', 'oda', 'bero' …). They do not age within a land, never die (dazed
 *   at most), never change towns, count as inhabitants. They may stand in foreign land; the hand can lift them everywhere.
 *   people.js: addNamed(sim, townId, key, { x, z, age }) and named(sim, key).
 * R2 Relics: { id, kind: 'relic', x, z, rot, relic: key, home: [x, z], mass: kg, stage?: number }. Indestructible, liftable
 *   everywhere, back at `home` 10 s after falling into the sea. systems/relics.js: addRelic(sim, key, x, z, more), relicOf(sim, key).
 *   Models: `relic_<key>`.
 * R3 Favour and fear: town.favour[god], town.fear[god] in permille 0 … 1000 (convert.js owns them): the larger one lowers the
 *   threshold by up to 40 %; addFavour(sim, town, god, n), addFear(sim, town, god, n) with the limit per day. Replaces `awe`.
 * R5 land.goal overrides "no foreign town left".
 * R7 relations.js: stanceOf(sim, a, b), setStance(sim, a, b, 'war'|'truce'|'friend'|'vassal', ticks), hostile(sim, a, b).
 *   Replaces god.ally. Friend and vassal: no attacks, their town halves its threshold and its garrison.
 * Playing together (options.seats, systems/seats.js): god.seat, colour, team, stand, was, gave. Commands give, seat; events gift { god, to, res, amount, town }, seat { god, on };
 * landWon and landLost then come for every god. relations.js: allied(sim, a, b), goals.js: resultOf(sim, god).
 *
 * R8 land.raids / action raid: { at, every, god, from, to, n, arm, warn } carried out by systems/rival.js: raid(sim, spec).
 * @typedef {{ id: number, kind: 'relic', x: number, z: number, rot: number, relic: string, home: [number, number], mass: number, stage?: number }} Relic
 */

/**
 * Contracts of the wave "what the audit found" (commands and readings; the numbers live in src/sim/data).
 * Commands
 *   { type: 'scoop', target, on: 1 | 0 }   target may also be a field with ripe crop, a tree or an ore rock: draws food, wood, ore while the hand stays
 *   { type: 'shake' }          lets go gently of what the hand holds, ends a grab; a held disciple is an ordinary person again.
 *                              A load is laid down, a miracle put back. The event setDown then carries shaken: 1: nothing there takes the thing in
 *   A tree or rock released at rest within HAND.sameSpot of where it was taken stands there again as if never touched: setDown with back: 1,
 *   no deed remains. While it is held, root = [x, z, cost of the deed]
 *   { type: 'dayTime', to }    0 … 95: turns the clock forward to this part of the day; nothing else ages or grows by it.
 *                              Event dayTime { god, to }. sim.sys.clock (src/sim/clock.js) exists only while something of it is left
 * Readings (src/sim/readings.js, never change the simulation)
 *   dayTick(sim)                         tick of the day 0 … DAY-1 including the shift; everything that asks for night uses it
 *   surroundings(sim, type, x, z, rot)   [{ id, delta }] homes and workshops whose mood or work a new building there would change
 *   fieldYield(sim, x, z)                fertility of a field there in permille of the ordinary one
 *   townValues(sim, town)                { work, security, births, manaCap }: permille, 0 … 100, per day, mana
 *   aimsOf(sim, god)                     [{ id, have, need, tribute, done }]
 */
