// People change softly between the full and the simple figure of the delivered crowd: for a few metres both are drawn, each on the
// pixels that the other one leaves out. The simple figure of all types and peoples is one geometry; what nobody here wears is left out.

import * as T from 'three';
import { patch } from './material.js';

/** Metres (at 40° field of view) in which one figure replaces the other */
export const BAND = 6;
/** The simple child is slimmer than the full one */
const CHILD = 1.12;
export const DITHER = 'if (folkGrid() < vFade) discard;';

/** The other half of the pixels for shares from 2 on. */
function complement(material) {
  if (!material || material.userData.townFade) return;
  material.userData.townFade = true;
  patch(material, 'fade', (s) => { s.fragmentShader = s.fragmentShader.replace(DITHER, 'if (vFade > 1.5 ? folkGrid() >= vFade - 2.0 : folkGrid() < vFade) discard;'); });
}

/** @param {any} many from modelSource.crowd() @param {number} shadowFar metres up to which people cast shadows */
export function createCrossFade(many, shadowFar) {
  const { folk } = many, worn = new Set(), wide = [1, 1, 1];
  let trimmed = null, casting = 0, tools = 0;
  complement(many.material);

  /** Leave out hats and beards of peoples that are not here. */
  function trim() {
    const { distant } = folk, { sets, looks } = many;
    if (!distant || !sets) return;
    trimmed ??= { attributes: distant.geometry.attributes, index: null, full: distant.geometry.index };
    const { aTag } = trimmed.attributes, { full } = trimmed, keep = [];
    for (let i = 0; i < full.count; i += 3) {
      const a = full.getX(i), column = aTag.getY(a), set = sets[column - 16];
      if (column < 16 || (set && [...worn].some((look) => [0, 1, 2, 3].some((v) => set.has(look + v))))) keep.push(a, full.getX(i + 1), full.getX(i + 2));
    }
    trimmed.index = new T.BufferAttribute(new (/** @type {any} */ (full.array).constructor)(keep), 1);
    distant.geometry = trimmed; // for the next time it grows
    distant.mesh.geometry.setIndex(trimmed.index);
  }
  function before() { this.count = this === folk.gear?.mesh ? tools : casting; }
  function after() { this.count = (this === folk.gear?.mesh ? folk.gear : folk.distant)?.count ?? 0; }

  return {
    /** Metres (at 40° field of view) from the camera */
    distance: (x, y, z) => (folk.zoom ? Math.hypot(x - folk.ex, y - folk.ey, z - folk.ez) / folk.zoom : 0),
    shadowFar,
    /** Like folk.put() */
    put(x, y, z, rot, scale, align, o, d) {
      const from = folk.far - BAND, away = folk.zoom > 0 && d > folk.far;
      const look = many.looks?.(o.type, o.people, 0) ?? 0, fresh = !worn.has(look);
      if (fresh) worn.add(look);
      if (d > from && o.type === 'child') { wide[0] = wide[2] = scale * CHILD; wide[1] = scale; }
      const simple = o.type === 'child' ? wide : scale;
      if (!folk.zoom || d <= from) folk.put(x, y, z, rot, scale, align, o);
      else if (away) folk.put(x, y, z, rot, simple, align, o);
      else {
        const step = Math.min(15, Math.max(1, Math.round((16 * (d - from)) / BAND))), { reach } = folk;
        folk.put(x, y, z, rot, scale, align, o);
        const near = folk.near.get(`${o.type}|${o.people}`), gear = folk.gear?.count ?? 0;
        folk.reach = -1; folk.put(x, y, z, rot, simple, align, o); folk.reach = reach; folk.count--;
        if (folk.gear) folk.gear.count = gear;
        near.from[near.count * 4 - 2] += 2 * step; folk.distant.from[folk.distant.count * 4 - 2] += 2 * (32 + step);
      }
      if (folk.distant && (fresh || !trimmed)) trim();
    },
    /** Everybody who casts a shadow has been put. */
    cast() { casting = folk.distant?.count ?? 0; tools = folk.gear?.count ?? 0; },
    end() { for (const p of [folk.distant, folk.gear]) if (p) { p.mesh.onBeforeShadow = before; p.mesh.onAfterShadow = after; } },
  };
}
