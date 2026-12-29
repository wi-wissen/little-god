// Fixed layout of the entities that exist in large numbers. The engine reads objects of one layout several times faster, so every
// person and building has all optional fields from the beginning (undefined = absent, never saved), and fields are cleared, not deleted.

/** Take optional fields away: things of a fixed layout keep them empty, all others lose them. */
export function clearFields(e, ...names) { const keeps = e.kind === 'person'; for (const k of names) if (keeps) e[k] = undefined; else delete e[k]; }

/** @param {any} e plain fields @returns {any} the same as an entity in its fixed layout */
export function shaped(e) {
  if (e.kind === 'building') return building(e);
  if (e.kind !== 'person') return e;
  return Object.assign({
    id: undefined, kind: undefined, vines: undefined, vineTick: undefined, town: undefined, x: undefined, z: undefined, rot: undefined, sex: undefined, born: undefined, hp: undefined,
    home: undefined, needs: undefined, mood: undefined, job: undefined, disciple: undefined, place: undefined, act: undefined, step: undefined,
    until: undefined, anim: undefined, carry: undefined, path: undefined, aim: undefined, task: undefined, goal: undefined, mother: undefined,
    door: undefined, tow: undefined, starve: undefined, platoon: undefined, recruit: undefined, far: undefined, post: undefined, on: undefined,
    wall: undefined, spared: undefined, sparedBy: undefined, maxHp: undefined, named: undefined, dazed: undefined, heldBy: undefined, y: undefined, vx: undefined, vy: undefined,
    vz: undefined, fly: undefined, aside: undefined,
  }, e);
}
const building = (e) => Object.assign({
  id: undefined, kind: undefined, vines: undefined, type: undefined, town: undefined, x: undefined, z: undefined, rot: undefined, w: undefined, d: undefined,
  h: undefined, hp: undefined, variant: undefined, site: undefined, grow: undefined, repair: undefined, storeys: undefined, place: undefined,
  road: undefined, ripe: undefined, crop: undefined, care: undefined, fert: undefined, breed: undefined, dead: undefined, charge: undefined,
  chargeRest: undefined, scar: undefined,
}, e);
