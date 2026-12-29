// Lines that point at something: what shines up in the world (render/views/cues.js) or in the bar at the top (hud.glint), or the clear note, while or after they are said.

/** As soon as the line is seen */
export const SHOWN = { 'l1.e3': { world: 'field' }, 'l1.e5': { chip: 'tribute' }, 'l1.t6.ok': { chip: 'mana' } };
/** When it is over, read or left out */
export const OVER = { 'l1.in4': { world: 'square' }, 'l1.depart2': { chime: true } };
/** So long a number of the bar shines (ms) */
export const GLINT_MS = 5000;

/** @param {any} engine @param {{ world?: string, chip?: string, chime?: boolean } | undefined} cue @param {number} now ms @returns {number} time until which hud.glint stays, 0: this cue has none */
export function point(engine, cue, now) {
  if (cue?.world) engine.world?.tell?.({ type: 'cue', cue: cue.world, god: engine.god });
  if (cue?.chime) engine.chime?.();
  if (!cue?.chip) return 0;
  engine.hud.glint = cue.chip;
  return now + GLINT_MS;
}
