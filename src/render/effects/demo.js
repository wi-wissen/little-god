// Scenes for screenshots and trying out: puts one effect near the view of the land. Changes the simulation, so only for the
// diagnosis, never in a running game.

import { M } from '../../sim/fixed.js';
import { cast } from '../../sim/systems/miracles.js';
import { ignite, igniteAround } from '../../sim/systems/fire.js';
import { WONDERS } from '../../sim/data/wonders.js';
import { EFFECTS } from '../../sim/systems/wonders/effects.js';
import { lava as erupt } from '../../sim/systems/ash.js';
import { addRelic } from '../../sim/systems/relics.js';
import { SCENES } from './scenes.js';
import { addBuilding, addPerson } from '../../sim/town.js';

const MIRACLE = ['water', 'heal', 'shield', 'fire', 'lightning', 'meteor'];
/** Ticks to let pass after demo() until the picture is at its best */
export const DEMOS = {
  water: 30, 'water.pour': 15, heal: 6, 'heal.pour': 12, shield: 12, 'shield.throw': 3, fire: 25, 'fire.pour': 14, lightning: 8, 'lightning.pour': 8, meteor: 24, 'meteor.pour': 26,
  ...Object.fromEntries(MIRACLE.map((k) => [`fly.${k}`, 6])), ...Object.fromEntries(MIRACLE.map((k) => [`hand.${k}`, 5])), fires: 60, group: 20,
  siren: 60, earthquake: 95, hurricane: 70, volcano: 170, 'volcano.cool': 160, ...Object.fromEntries(Object.keys(WONDERS).map((k) => [`${k}.omen`, 70])),
  arrows: 6, stone: 3, wall: 4, conquest: 9, rout: 4, vents: 40, ash: 60,
  ashfall: 160, washed: 5, vent: 3, quake: 12, lava: 200, 'lava.cool': 230, 'lava.basalt': 330, marked: 12,
  ...Object.fromEntries([...Object.keys(SCENES), 'waterHint', 'greenSmoke'].map((k) => [`scene.${k}`, 25])), 'scene.waterHint': 90, 'scene.ladder': 6, 'scene.landed': 5, 'scene.buttercup': 9, 'scene.gate': 12, 'scene.townEmpty': 10, 'ending.g': 45, 'ending.b': 45, 'ending.n': 45,
};

/**
 * @param {any} sim @param {string} key see DEMOS @param {{ alignment?: number, x?: number, z?: number, world?: any }} [o] alignment −1000 … 1000 of god 0; place in mm;
 *   world: the renderer (World), needed for what comes from events alone: arrows, stone, wall, conquest, rout, vents, ash, washed, vent, quake, scene.*, ending.*
 * @returns {{ x: number, z: number, wait: number }} place in mm to look at, ticks to wait
 */
export function demo(sim, key, { alignment, ...o } = {}) {
  if (!Object.hasOwn(DEMOS, key)) throw new Error(`demo ${key}`);
  const view = sim.def.view ?? { x: 256 * M, z: 256 * M }, x = o.x ?? view.x, z = o.z ?? view.z, y = Math.max(0, sim.terrain.heightAt(x, z)), wait = DEMOS[key];
  if (alignment !== undefined) sim.gods[0].alignment = alignment;
  const [a, b] = key.split('.'), tell = (type, e = {}) => { for (const v of o.world?.views ?? []) v.event?.({ type, god: 0, id: 0, x, z, y, ...e }); };
  if (a in WONDERS) {
    const from = sim.tick + (b === 'omen' ? WONDERS[a].warn : 10);
    sim.add({ kind: 'wonder', type: a, x, z, rot: 1024, r: WONDERS[a].r, god: 0, from, until: from + EFFECTS[a].ticks() });
    // Rain that begins together with the outbreak
    if (b === 'cool') { Object.assign(sim.gods[0].hand, { x, z }); const m = cast(sim, 0, 'water', { x, z, mode: 'pour' }); m.until = sim.tick + 130; }
    return { x, z, wait };
  }
  if (a === 'arrows') { for (let i = 0; i < 14; i++) tell('shot', { arm: 'bow', fire: 1, x: x - 22 * M + (i % 4) * 700, y: y + 1500, z: z + (i - 7) * 1100, tx: x + 18 * M + (i % 3) * 2000, ty: y + 1000, tz: z + (i - 7) * 1400 }); return { x, z, wait }; }
  if (a === 'stone') { tell('siegeHit'); return { x, z, wait }; }
  if (a === 'wall') { tell('wallBroken'); return { x, z, wait }; }
  if (a === 'rout') { tell('rout', { n: 12 }); return { x, z, wait }; }
  if (a === 'conquest') { tell('conquering', { town: 1, left: 380, all: 1000, on: 1 }); return { x, z, wait }; }
  if (a === 'vents') { o.world?.atmosphere?.set({ vents: [[-12, 2], [4, -8], [11, 6], [-3, 12]].map(([i, j], n) => ({ x: x + i * M, z: z + j * M, power: 1 - n * 0.2 })) }); return { x, z, wait }; }
  if (['ashfall', 'washed', 'vent', 'quake', 'lava'].includes(a) || key === 'scene.waterHint') {
    // Any land becomes a volcanic one: mountain behind the view, one vent, one course
    const own = sim.def.volcano, course = [[-34, -26], [-14, -10], [2, -6], [22, 12]].map(([i, j]) => [x + i * M, z + j * M]);
    Object.defineProperty(sim, 'def', { configurable: true, writable: true, value: { ...sim.def, volcano: { x: own?.x ?? x - 60 * M, z: own?.z ?? z - 90 * M, vents: own?.vents ?? [{ x, z }], lanes: { ...own?.lanes, demo: course }, dry: 1 } } });
    const s = sim.sys.ash;
    if (a === 'ashfall' || a === 'washed') { s.from = sim.tick; s.until = sim.tick + 2000; }
    if (a === 'ashfall' || a === 'washed') {
      const f = sim.nearest(x, z, 200 * M, 'building', (q) => q.type === 'field') ?? addBuilding(sim, sim.nearest(x, z, 500 * M, 'town') ?? { id: 0 }, 'field', x, z, 0, { w: 20 * M, d: 14 * M, ripe: 600 });
      if (a === 'washed') { s.clean[f.id] = sim.tick + 1800; tell('washed', { id: f.id, x: f.x, z: f.z }); }
      return { x: f.x, z: f.z, wait };
    }
    if (a === 'vent') { o.world?.atmosphere?.set({ vents: [{ x, z, power: 1 }] }); tell('vent', { n: 0, shut: 0 }); }
    if (a === 'quake') tell('quake', { power: 3, ticks: 90, x: sim.def.volcano.x, z: sim.def.volcano.z });
    if (a === 'lava' || a === 'scene') { s.calm = 0; erupt(sim, 'demo', { ticks: b === 'basalt' ? 200 : 900 }); }
    if (b === 'cool') s.flows.at(-1).cool = 7;
    if (a === 'scene') tell('scenery', { what: b, side: 'g' });
    return { x, z, wait };
  }
  if (a === 'marked') {
    const w = sim.nearest(x, z, 300 * M, 'building', (q) => q.type === 'strongWall') ?? addBuilding(sim, sim.nearest(x, z, 500 * M, 'town') ?? { id: 0 }, 'strongWall', x, z, 0);
    w.marked = 1;
    return { x: w.x, z: w.z, wait };
  }
  if (key === 'scene.greenSmoke') { addRelic(sim, 'pot', x, z); return { x, z, wait }; }
  if (a === 'scene') { tell(['arrived', 'groupComes', 'defected', 'townEmpty', 'landed', 'relicHome', 'warning'].includes(b) ? b : 'scenery', { what: b, side: sim.gods[0].alignment <= -500 ? 'b' : 'g' }); return { x, z, wait }; }
  if (a === 'ending') { o.world?.showEnding?.(b, { x, z }); return { x, z, wait }; }
  if (a === 'ash') { o.world?.atmosphere?.set({ ash: 0.8 }); return { x, z, wait }; }
  if (a === 'hand') { sim.gods[0].hand.miracle = b; sim.emit('prepared', { god: 0, miracle: b, x, z }); return { x, z, wait }; }
  if (a === 'fly') { cast(sim, 0, b, { x: x - 12 * M, y: y + 9 * M, z, vx: 1400, vy: 900, vz: 0, mode: 'throw' }); return { x, z, wait }; }
  if (a === 'fires') { ignite(sim, x, z, -1); igniteAround(sim, x, z, 60 * M, 40, 0); return { x, z, wait }; }
  if (a === 'group') {
    const people = [0, 1, 2, 3].map((i) => addPerson(sim, { id: 0 }, x + (i - 1) * 1400, z + [1100, 500, 600, 1300][i], { rot: [600, 200, 3900, 3500][i] }).id), all = [...sim.all('town')], town = (all.find((t) => t.god !== 0) ?? all[0])?.id ?? 0;
    sim.add({ kind: 'group', x, z, rot: 0, town, god: 0, people, since: 0, to: [x, z], next: 0 });
    return { x, z, wait };
  }
  // Lightning wants something to strike
  const goal = a === 'lightning' ? sim.nearest(x, z, 90 * M, 'tree') ?? { x, z } : { x, z }, pour = b === 'pour' || (a === 'shield' && b !== 'throw');
  // What is poured follows the hand
  Object.assign(sim.gods[0].hand, { x: goal.x, z: goal.z });
  cast(sim, 0, a, pour ? { x: goal.x, z: goal.z, mode: 'pour' } : { x: goal.x, y: Math.max(0, sim.terrain.heightAt(goal.x, goal.z)) + (a === 'meteor' ? 40 : 6) * M, z: goal.z, vx: 0, vy: a === 'meteor' ? -2500 : -900, vz: 0, mode: 'throw' });
  return { x: goal.x, z: goal.z, wait };
}
