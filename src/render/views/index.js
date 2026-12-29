// Registry of all views. Only the main session edits this file.
//
// A view: create(ctx) → { update?(frame), event?(e), greet?(god, key), rebuild?(), dispose?() }
//   ctx   = { scene, camera, renderer, quality, sim, god, world, align, hand }   sim is replaced on load (rebuild() is called then);
//           god: the player's, 0 when missing; align: AlignMap; hand: { x, y, z (metres, where the hand is), pose, holding (entity id or 0), more (Map id → place of further held things), loose (the same for what was let go, until the simulation shows it), miracle (what it seems to hold, undefined: as the simulation says), visible, stay (0 … 1, waits to scoop), altar (id of the one whose bowl takes what is let go now, or 0) }
//           world.floats and world.orbs: things without an entity that the hand can touch (src/game/floats.js)
//           world.marked: id of the house whose firewood the hand holds or touches, or 0 (src/game/marking.js)
//   frame = { dt, time, alpha, sim, pos(id) → { x, y, z } in metres, interpolated }

import { createTerrain } from './terrain.js';
import { createWater } from './water.js';
import { createWaterside } from './waterside.js';
import { createSky } from './sky.js';
import { createGlow } from './glow.js';
import { createDrips } from './drips.js';
import { createNature } from './nature.js';
import { createTrail } from './trail.js';
import { createHand } from './hand.js';
import { createBuildings } from './buildings.js';
import { createPeople } from './people.js';
import { createCreatures } from './creatures.js';
import { createProps } from './props.js';
import { createCritters } from './critters.js';
import { createArmy } from './army.js';
import { createMiracles } from './miracles.js';
import { createBorders } from './borders.js';
import { createWish } from './wish.js';
import { createTrades } from './trades.js';
import { createCentre } from './centre.js';
import { createRealms } from './realms.js';
import { createQuests } from './quests.js';
import { createBowl } from './bowl.js';
import { createLaidArms } from './laidArms.js';
import { createShips } from './ships.js';
import { createStory } from './story.js';
import { createHands } from './hands.js';
import { createSkyHand } from './skyhand.js';
import { createAdvisors } from './advisors.js';
import { createHeartbeat } from './heartbeat.js';
import { createHearths } from './hearths.js';
import { createCues } from './cues.js';

/** What stays in the picture when an ending is staged (../ending): land, sky, water and houses, but nothing that lives or belongs to the game; and the light of a heartbeat */
export const LAND = new Set([createSky, createTerrain, createWater, createNature, createWaterside, createDrips, createBuildings, createCentre, createHeartbeat]);

export const VIEWS = [createSky, createTerrain, createWater, createNature, createWaterside, createGlow, createDrips, createBuildings, createPeople, createCreatures, createProps, createCritters, createArmy, createBorders, createTrades, createCentre, createRealms, createQuests, createShips, createStory, createLaidArms, createWish, createMiracles, createTrail, createHand, createBowl, createHands, createSkyHand, createAdvisors, createHeartbeat, createHearths, createCues];
/** Their names in the same order, for the view for developers: the built game has no names of functions */
export const VIEW_NAMES = 'sky terrain water nature waterside glow drips buildings people creatures props critters army borders trades centre realms quests ships story laidArms wish miracles trail hand bowl hands skyHand advisors heartbeat hearths cues'.split(' ');
