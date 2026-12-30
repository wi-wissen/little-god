// Which saved games can be read. Apart from serialize.js, because the menu asks for it before there is a simulation.

import { WONDERS } from './data/wonders.js';

export const SAVE_VERSION = 2;

export const currentPlan = (k) => k === 'hurricane' ? 'hailstorm' : k === 'volcano' ? 'worldtree' : k;

// Only translate wonder slots. World.volcano, ash, active lava flows and the height map stay intact.
function newWonders(data) {
  const s = data.state;
  for (const g of s.gods) if (g.unlocked) g.unlocked = g.unlocked.map(currentPlan);
  for (const c of s.queue) {
    if (c.type === 'build') c.building = currentPlan(c.building);
    if (c.type === 'unlock') c.item = currentPlan(c.item);
  }
  for (const b of s.entities) if (b.kind === 'building') b.type = currentPlan(b.type);
  s.entities = s.entities.filter((m) => {
    if (m.kind !== 'wonder') return true;
    // End an eruption without healing its victims or undoing already raised terrain.
    if (m.type === 'volcano') return false;
    if (m.type === 'hurricane') {
      m.type = 'hailstorm'; m.rot = m.dir ?? m.rot; m.r = WONDERS.hailstorm.r;
      delete m.dir;
    }
    return true;
  });
  return data;
}
/** Steps from version n to n + 1: (data) → data. */
export const MIGRATIONS = { 1: newWonders };
/** Is there a way from this version to ours? @param {any} version */
export function canRead(version) {
  let v = version;
  while (Number.isSafeInteger(v) && v < SAVE_VERSION && Object.hasOwn(MIGRATIONS, v)) v++;
  return v === SAVE_VERSION;
}
