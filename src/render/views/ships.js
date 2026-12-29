// Ships of the enemy (land 6): a minute before the envoys of the ash step ashore their grey sails come over the horizon, they lie at the beach as
// long as the troop stays, then they turn and are gone. Only to look at. Where they are follows from the state of the story and the time alone, so it
// is right at every speed and right after loading; only the hour at which they cast off is kept here.

import * as T from 'three';
import { ENVOYS } from '../../sim/data/lands/lake.js';
import { reducedMotion } from '../nature/material.js';
import { clamp, ss } from '../kit/random.js';
import { prop } from '../modelSource.js';
import { createStage } from '../town/stage.js';

/** Berths and the places where they come into sight, metres from where the envoys land (Pash), and how far they back away from the beach before they turn, each at a place of its own; the bow points to the land */
export const BERTHS = [[6, -1, 268, 10, 42], [6, -15, 285, -34, 64], [6, 13, 300, 62, 20]];
/** Ticks until they are out of sight again; shares of them: when they begin to turn round and when they are done */
export const AWAY = 900, OFF = 0.13, TURNING = 0.36;
/** Goodness of their form and colours, whoever rules here: spikes and a ram, but the sails still light enough to be seen as grey */
const FORM = 0.2, FOAM = ['#dfe7ea', '#b9c6cc'], WHITE = new T.Color('#ffffff');

/** When the last troop landed or the next one will, in ticks, and whether it is still ashore; null: nobody comes */
export function landing(sim) {
  const b = sim.sys.goals?.boats, out = Object.values(b?.out ?? {});
  if (!b) return null;
  const at = Math.min(...b.list.map((s) => s.at)), was = Math.max(...out.map(([, until]) => until - ENVOYS.stay));
  return Number.isFinite(was) ? { at: was, ashore: true } : Number.isFinite(at) ? { at, ashore: false } : null;
}
/** Place, turn (0: bow to the land) and height of a ship, metres from the landing place. t: ticks since the landing (before it negative), left: ticks since they cast off or −1 */
export function sail([x, z, far, side, back], t, left, out = {}) {
  if (left < 0) { const u = clamp(-t / ENVOYS.warn), way = u ** 1.5; return Object.assign(out, { x: x + far * way, z: z + side * way, turn: 0, sunk: ss(0.8, 1, u), speed: t < 0 ? Math.sqrt(u) : 0 }); }
  const u = clamp(left / AWAY), turn = ss(OFF, TURNING, u), go = clamp((u - TURNING * 0.7) / (1 - TURNING * 0.7)) ** 1.6;
  return Object.assign(out, { x: x + back * ss(0, OFF + 0.05, u) + (far - back) * go, z: z + side * go, turn, sunk: ss(0.88, 1, u), speed: Math.sqrt(go) });
}

/** Won before the first of them came: at the farewell one sees them pass by off the coast, and none lands. Ticks they need for it */
export const PASSING = 600;
export const passing = ([, z, far], k) => ({ x: far / 4 - 12, z: z + 110 - 220 * k, sunk: 1 - ss(0, 0.12, k) * (1 - ss(0.88, 1, k)) });

/** Where the bow points: first to the land, at last to the sea; the southern one turns the other way */
export const headingOf = (s, i) => -Math.PI / 2 + Math.PI * s.turn * (i === 2 ? -1 : 1);

export function createShips(ctx) {
  const root = new T.Group(), stage = createStage(ctx, root), calm = reducedMotion(), m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), at = new T.Vector3(), one = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0), AHEAD = new T.Vector3(0, 0, 1);
  root.name = 'ships'; ctx.scene.add(root);
  /** The landing that is shown: { at, left }; left: tick at which they cast off */
  let now = null, foam = 0, past = false; const ships = BERTHS.map(() => ({}));
  function look(sim) {
    const l = landing(sim), { tick } = sim;
    if (now && (tick > now.left + AWAY || tick < now.at - ENVOYS.warn)) now = null;
    if (l && l.at !== now?.at) now = { at: l.at, left: Infinity };
    if (now && now.left === Infinity && !l?.ashore && tick >= now.at + ENVOYS.stay) now.left = tick;
  }
  return {
    stats: { ships, get now() { return now; } },
    update({ dt, time, alpha }) {
      const { sim } = ctx, place = sim.def?.places?.Pash;
      const gone = sim.sys?.goals?.sails, by = place && gone !== undefined ? (sim.tick - 1 + alpha - gone) / PASSING : 2;
      if (by >= 0 && by < 1) {
        const p = stage.pool('ship|1', () => prop('ship', 1), { shadow: ctx.quality.tier !== 'low' }); stage.begin();
        for (const b of BERTHS) { const s = passing(b, by); if (p && s.sunk < 1) p.putMatrix(m4.compose(at.set(place.x / 1000 + s.x, -s.sunk * 9, place.z / 1000 + s.z), q1.setFromAxisAngle(UP, Math.PI), one), FORM, WHITE); }
        stage.flush(); past = true; return;
      }
      if (past) { past = false; stage.begin(); stage.flush(); }
      if (!sim.sys?.goals?.boats || !place) { if (now) { now = null; stage.begin(); stage.flush(); } return; }
      const was = now; look(sim); if (!now) { if (was) { stage.begin(); stage.flush(); } return; }
      const tick = sim.tick - 1 + alpha, low = ctx.quality.tier === 'low', p = stage.pool('ship|1', () => prop('ship', 1), { shadow: !low }), X = place.x / 1000, Z = place.z / 1000;
      foam += dt; const wave = foam > 0.35 && !low; if (wave) foam = 0;
      stage.begin();
      BERTHS.forEach((b, i) => {
        const s = sail(b, tick - now.at, now.left === Infinity ? -1 : Math.max(0, tick - now.left), ships[i]), rock = calm ? 0 : 1, yaw = headingOf(s, i);
        q1.setFromAxisAngle(UP, yaw).multiply(q2.setFromAxisAngle(AHEAD, rock * Math.sin(time * 0.8 + i * 2) * 0.035));
        // Behind the horizon the hull is hidden, the sail comes first
        s.y = -s.sunk * 9 + rock * Math.sin(time * 0.9 + i) * 0.1; if (p && s.sunk < 1) p.putMatrix(m4.compose(at.set(X + s.x, s.y, Z + s.z), q1, one), FORM, WHITE);
        if (wave && s.speed > 0.12 && s.sunk < 0.1) for (const side of [-1, 1]) ctx.world?.particles?.emit({ x: X + s.x + Math.sin(yaw) * 7 + Math.cos(yaw) * side, y: 0.15, z: Z + s.z + Math.cos(yaw) * 7 - Math.sin(yaw) * side, count: 1, colour: FOAM, spread: 0.6, speed: 0.5, up: 0.5, size: 0.7, grow: 1.6, life: 1.4, gravity: 1.2, soft: 1, alpha: 0.45 });
      });
      stage.flush();
    },
    rebuild() { now = null; },
    dispose() { stage.dispose(); ctx.scene.remove(root); },
  };
}
