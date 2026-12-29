// Worlds of the player in this browser, next to the saved games (game/saves.js), and the one that is being worked on. The session outlives
// the editor's page: whoever tries a world and comes back finds everything as it was, also the way back (undo).

import { DICTS, has, t } from '../../i18n/index.js';
import { Saves } from '../../game/saves.js';
import { readWorld, writeWorld } from '../../sim/editor/world.js';

const LIST = 'worlds', KEY = (id) => `world:${id}`;
export const MOST = 24;

export class Worlds {
  /** @param {any} [env] other stores for tests */
  constructor(env) { this.store = new Saves(env).store; }
  /** @returns {Promise<{ id: string, name: string, at: number }[]>} newest first; never rejects */
  async list() { try { const l = await (await this.store).get(LIST); return Array.isArray(l) ? l.filter((w) => typeof w?.id === 'string').sort((a, b) => b.at - a.at) : []; } catch { return []; } }
  /** @returns {Promise<{ world: any, grids: any }>} rejects with a WorldError when it is damaged */
  async read(id) { return readWorld(await (await this.store).get(KEY(id))); }
  /** @returns {Promise<boolean>} was it written? */
  async write(id, { world, grids }, at = Date.now()) {
    try {
      const store = await this.store, list = (await this.list()).filter((w) => w.id !== id);
      await store.set({ [KEY(id)]: writeWorld(world, grids), [LIST]: [{ id, name: world.name, at }, ...list] });
      return true;
    } catch (e) { console.warn('[editor] world not saved', e); return false; }
  }
  async remove(id) { try { const store = await this.store; await store.set({ [LIST]: (await this.list()).filter((w) => w.id !== id) }); await store.remove([KEY(id)]); } catch (e) { console.warn('[editor] world not removed', e); } }
}
export const freshId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);

/** What is open: { id, history, view: camera, part, saved: world as it was last written } or null */
export const desk = { /** @type {any} */ open: null };

/** A name as people read it: a town of ours has a name in both languages, everything else is as it was typed. */
export const nameOf = (name) => (has(`town.${name}`) ? t(`town.${name}`) : name.replace(/_/g, ' '));
/** The game looks up the names of towns in its texts. */
export function teachNames(world) { for (const o of world.things) if (o.kind === 'town' && !has(`town.${o.name}`)) for (const d of Object.values(DICTS)) d[`town.${o.name}`] = o.name.replace(/_/g, ' '); }
/** What a block of the story is called: the goal has an id that nobody has ever chosen or seen */
export const rowName = (id) => (id === 'goal' ? t('story.kind.objective') : nameOf(id));
