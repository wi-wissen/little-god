// Short silent labels in the world (docs/kampagne/heimkehr/einbau.md, „Kurze Anzeigen“): what a thing of the story is and what is still missing.
//
// NOTES: land → functions (engine, { sim, rows, places, holds }) → null, one label or several:
//   text    key without note.: 'tower' → note.tower in src/i18n/{de,en}/notes.js, or a whole key of the campaign: 'l3.preview'          params  numbers for it
//   at      { x, z } in mm: an entity or a place          high  metres above the ground (1.8)
//   close   metres from the hand, on a phone also from the middle of the picture (NEAR); Infinity: the function itself has decided
//   more    a second key below it, in smaller letters
//   set     of all labels with the same set only the closest one is shown          mark  1: with a pointer down to what it belongs to
//   aim     1: … and outside the picture an arrow at its edge says which way it is (points.js)
// holds: what the hand of the player has in it, or null. Touching: engine.sim.gods[engine.god].hand is where hand or finger is.

import { M } from '../sim/fixed.js';
import { isFree } from '../sim/town.js';
import { BEACH } from '../sim/data/lands/beach.js';
import { relicOf } from '../sim/systems/relics.js';
import { piled } from '../sim/systems/trifles.js';
import { FORECASTS, foreseen } from './forecast.js';
import { namedPoints } from './points.js';

/** Metres between the hand and a place at which its label appears */
export const NEAR = 14;
const open = (rows, id) => rows[id]?.s === 1, done = (rows, id) => rows[id]?.s === 2;
/** Is this town still Tezca's, and its gate up? Only then what flows down there is a weapon. */
const stands = (sim, name) => { const t = sim.list('town').find((o) => o.name === name); return t?.god === 1 && sim.list('building').some((b) => b.town === t.id && b.type === 'gate'); };

/** How high (m) the labels of points.js float; a house and a tree are taller */
const OVER = { centre: 11, tree: 9, woods: 9, altar: 8, plot: 5, site: 6, creature: 4.5, oven: 7, table: 2.6 };
/** What a request is about and where it belongs. What the hand has already learned from another label is not said twice */
const pointed = (engine, { holds }) => namedPoints(engine).filter((p) => !(p.id === 'hill' && holds?.named === 'bero')).map((p) => ({ text: `point.${p.id}`, set: `${p.quest}.${p.id}.${p.x}`, at: p, high: OVER[p.id] ?? 2.4, close: Infinity, mark: 1, aim: 1 }));

export const NOTES = {
  beach: [
    // Firewood that the hand touches or holds: whose fire goes out
    (engine, { sim, holds }) => {
      const { hand } = sim.gods[engine.god ?? 0], own = (e) => e?.kind === 'pile' && !!e.named && !!sim.get(e.kept);
      const e = own(holds) ? holds : holds ? null : sim.nearest(hand.x, hand.z, 4 * M, 'pile', own), b = e && sim.get(e.kept);
      return b ? { text: 'firewood', at: b, high: 8, close: Infinity, mark: 1 } : null;
    },
    // The last one from the field in the hand, while something is being built
    (_, { sim, holds: p }) => {
      if (p?.kind !== 'person' || p.job !== 'farmer' || !sim.list('building').some((b) => b.site && b.town === p.town) || sim.list('person').some((q) => q !== p && q.town === p.town && q.job === 'farmer' && q.place)) return null;
      const f = sim.list('building').find((b) => b.town === p.town && b.type === 'field' && !b.site);
      return f ? { text: 'harvest', at: f, high: 3, close: Infinity, mark: 1 } : null;
    },
    // The basket for the crossing: what it is, and in the hand what will be missing then
    (_, { sim, holds }) => {
      const e = relicOf(sim, 'ration');
      if (!e) return null;
      const store = sim.list('building').find((b) => b.type === 'centre' && b.town === sim.list('town')[0]?.id);
      return holds !== e ? { text: 'l1.ration', at: e, high: 2 } : store ? { text: 'ration', params: { n: BEACH.basket }, at: store, high: 9, close: Infinity, mark: 1 } : null;
    },
    // Fifteen metres above the sea is up on the hill: there Bero can look down on the roofs
    (_, { rows, holds, places: P }) => (holds?.named === 'bero' && open(rows, 'q1') && !done(rows, 'aloft') ? { text: done(rows, 'reached') ? 'still' : 'mark', at: P.Phill, high: 4, close: Infinity, mark: 1 } : null),
    (_, { sim, holds }) => { const e = relicOf(sim, 'luggage'); return e && holds !== e ? { text: 'luggage', at: e, high: 1.8, set: 'gran' } : null; },
    (_, { sim }) => { const e = relicOf(sim, 'bottle'); return e && isFree(e) ? { text: 'bottle', at: e, high: 1.6, set: 'gran' } : null; },
  ],
  cove: [
    // The hollow weight in the hand: what the buyer gets if it goes onto the scales, or that somebody still looks
    (_, { sim, rows, holds, places: P }) => (holds?.relic === 'hollow' && open(rows, 'q5') && sim.get(holds.id) ? { text: rows.stamp?.s === 2 ? 'portion' : 'inspector', at: P.Pstall, high: 3.4, close: Infinity, mark: 1 } : null),
    (_, { sim, rows, holds, places: P }) => { const e = open(rows, 'q4') && relicOf(sim, 'tub'); return e && !e.stage ? (holds === e ? { text: 'pour', at: P.Psmoke, high: 9, close: Infinity, mark: 1 } : { text: 'tub', at: e, high: 2 }) : null; },
  ],
  highfjell: [
    // What the soldier has copied: where they will come from, and the way up that nobody watches
    (_, { sim, rows, places: P }) => (rows.q5?.way === 'q5.b' && sim.tick - rows.q5.at < 2400 ? [{ text: 'march', at: P.Pwest, high: 5, close: 60, set: 'west' }, { text: 'unwatched', at: P.Peast, high: 5, close: 60, set: 'east' }] : null),
    (_, { rows, holds, places: P }) => (holds?.relic === 'marchbook' && open(rows, 'q5') ? { text: 'maptable', at: P.Pmap, high: 3.2, close: Infinity, mark: 1 } : null),
  ],
  fjell: [
    // The drum in the hand hums its signal: this is where it is heard, and the relief still sits by the fire
    (_, { rows, holds, places: P }) => (holds?.relic === 'drum' && open(rows, 'q4') ? { text: 'signal', at: P.Pguard, high: 3, close: Infinity, mark: 1 } : null),
  ],
  blossom: [
    // Where the arrow points; in the hand it is about to be turned round
    (_, { sim, rows, holds }) => {
      const e = open(rows, 'q1') && relicOf(sim, 'arrow'); if (!e) return null;
      return holds === e ? { text: e.stage ? 'arrowQuay' : 'arrowBacks', at: e, high: 1.2, close: Infinity, mark: 1 } : { text: e.stage ? 'toBacks' : 'toQuay', at: e, high: 3.3 };
    },
    // Where a dance would be seen, and by whom
    (engine, { sim, rows, places: P }) => { if (!open(rows, 'q2')) return null; const own = engine.hud?.creature?.id, c = (!own || engine.hud.selected !== own) /* else it is announced as an order, forecast.js */ && sim.list('building').find((b) => b.type === 'centre' && !b.site && sim.get(b.town)?.god === 0); return [{ text: 'stage', at: P.Pstage, high: 4.5, set: 'dance' }, c && { text: 'square', at: c, high: 6, set: 'dance' }].filter(Boolean); },
    (_, { sim, rows, holds, places: P }) => {
      const e = open(rows, 'q3') && relicOf(sim, 'mirror'); if (!e || holds !== e) return null;
      const altar = sim.list('building').find((b) => b.type === 'altar' && !b.site && sim.get(b.town)?.god === 0);
      return [{ text: 'mirrorHome', at: P.Pshrine, high: 3, close: Infinity, mark: 1 }, altar && { text: 'mirrorOwn', at: altar, high: 6, close: Infinity, mark: 1 }].filter(Boolean);
    },
    // Only you can read what stands on the lots
    (_, { sim, rows, holds, places: P }) => {
      if (!open(rows, 'q5')) return null; const a = relicOf(sim, 'lots1'), b = relicOf(sim, 'lots2');
      if (holds && holds === b) return { text: 'lotsSwap', at: P.Pdraw, high: 2.2, close: Infinity, mark: 1 };
      return [a && isFree(a) && { text: 'lots1', at: a, high: 1.5 }, b && isFree(b) && { text: 'lots2', at: b, high: 1.5 }].filter(Boolean);
    },
    (_, { sim, rows }) => { const e = open(rows, 'k1') && relicOf(sim, 'easel'); return e && isFree(e) ? { text: 'easel', at: e, high: 2.7, set: 'picture' } : null; },
    (_, { rows, places: P }) => (open(rows, 'k1') ? { text: 'viewpoint', at: P.Pview, high: 1.4, set: 'picture' } : null),
    (_, { sim, rows, places: P }) => { if (!open(rows, 'k2')) return null; const n = piled(sim, P.Ptower.x, P.Ptower.z).length; return { text: 'tower', params: { n, all: 6 }, at: P.Ptower, high: 0.42 * n + 1.8 }; },
  ],
  lake: [
    (_, { rows, places: P }) => (rows.q3?.s < 2 ? { text: 'north', at: P.Pferry2, high: 2.6 } : null),
    (_, { rows, places: P }) => (open(rows, 'q4') ? { text: 'barrels', at: { x: P.Pcount.x + 7700, z: P.Pcount.z - 3500 }, high: 2.2 } : null),
    // What each of the two plans does, before one of them lies on the altar and the other one is gone
    (_, { sim, rows, holds }) => {
      if (!open(rows, 'q1')) return null; const altar = sim.list('building').find((b) => b.type === 'altar' && !b.site && sim.get(b.town)?.god === 0), P = ['plan_a', 'plan_b'], held = P.find((k) => holds && holds === relicOf(sim, k)), text = (k) => (k === 'plan_a' ? 'siren' : 'quake');
      return held ? altar && { text: `${text(held)}Here`, at: altar, high: 6, close: Infinity, mark: 1 } : P.map((k) => { const e = relicOf(sim, k); return e && isFree(e) ? { text: text(k), at: e, high: 2, set: 'plans' } : null; }).filter(Boolean);
    },
    // Twelve names and a bird that waits for them
    (_, { sim, rows, holds, places: P }) => {
      const e = open(rows, 'q2') && relicOf(sim, 'names'), waits = rows.falcon?.s === 2 && rows.empty?.s !== 2; if (!e) return null;
      if (holds === e) return waits ? { text: 'betray', at: P.Pfalcon, high: 3, close: Infinity, mark: 1 } : null;
      return [isFree(e) && { text: 'names', at: e, high: 1.7 }, waits && { text: 'falcon', at: P.Pfalcon, high: 3 }].filter(Boolean);
    },
  ],
  black: [
    // The plug of the fifth vent in the hand: who works below the wall
    (_, { sim, rows, holds, places: P }) => (open(rows, 'q1') && holds?.named === 'plug' && stands(sim, 'ember') ? { text: 'plug', at: { x: P.ember.x - 38 * M, z: P.ember.z + 38 * M }, high: 6, close: Infinity, mark: 1 } : null),
    // The chest with the seal: whose places these are, and where it may stand as well
    (_, { sim, rows, holds, places: P }) => { const b = relicOf(sim, 'evac'); return open(rows, 'q5') && b && holds?.relic === 'chest' ? [{ text: 'bench', at: b, high: 2.4, close: Infinity, mark: 1 }, { text: 'quay', at: P.Pchest, high: 1.6, close: Infinity, mark: 1 }] : null; },
  ],
  lindra: [
    // The keystone in the hand: whose houses stand below
    (_, { sim, rows, holds }) => (open(rows, 'q2') && holds?.relic === 'keystone' && stands(sim, 'forge') ? { text: 'slope', at: { x: 357 * M, z: 134 * M }, high: 4, close: Infinity, mark: 1 } : null),
    // The casket in the hand: what it buys, and where the woman with the barrow goes meanwhile
    (_, { rows, holds, places: P }) => (open(rows, 'q5') && holds?.relic === 'casket' ? [{ text: 'bribe', at: P.Pdesk, high: 1.9, close: Infinity, mark: 1 }, { text: 'lastone', at: P.Pwait6, high: 2.3, close: Infinity, mark: 1 }] : null),
  ],
};

/** @param {any} engine @param {{ x: number, z: number }[]} from metres: where the player is busy or looks @returns {{ id: string, text: string, params: object, mark: number, x: number, y: number, z: number }[]} in metres */
export function notesOf(engine, from) {
  const { sim, god = 0 } = engine, { goals } = sim.sys, list = NOTES[sim.land];
  if (!goals?.on || !(list || FORECASTS[sim.land]) || !goals.rows) return [];
  const best = {}, held = sim.gods[god]?.hand.holds, more = { sim, rows: goals.seats?.[god]?.rows ?? goals.rows, places: sim.def.places ?? {}, holds: (held && sim.get(held)) || null };
  for (const n of [...(list ?? []).flatMap((f) => f(engine, more) ?? []), ...foreseen(engine), ...pointed(engine, more)]) {
    if (!n.at) continue;
    const x = n.at.x / M, z = n.at.z / M, d = Math.min(...from.map((p) => Math.hypot(x - p.x, z - p.z))), close = n.close ?? NEAR, key = n.set ?? n.text;
    if ((close === Infinity || d <= close) && d < (best[key]?.d ?? Infinity)) best[key] = { d, id: n.aim ? n.set : n.text, text: n.text, params: n.params ?? {}, mark: n.mark ?? 0, ...(n.aim ? { aim: 1 } : {}), ...(n.more ? { more: n.more } : {}), x, y: Math.max(0, sim.terrain.heightAt(n.at.x, n.at.z) / M) + (n.high ?? 1.8), z };
  }
  return Object.values(best).map(({ d: _, ...n }) => n);
}
