// Border of the influence of every god, and the flags of groups that wait there to be accepted.
//
// The border shows faintly when the camera is near, around the hand when it comes close, and all along while a miracle is in the
// hand or ctx.world.showBorders is set (building tool).

import * as T from 'three';
import { stanceOf } from '../../sim/relations.js';
import * as influence from '../../sim/systems/influence.js';
import { AlignMap } from '../alignMap.js';
import { reducedMotion } from '../nature/material.js';
import { Pool } from '../nature/pool.js';
import { commonUniforms, evilOf, peopleTone, seatTone, selfOf, toneOf } from '../effects/shared.js';
import { GLOW, createPuffs } from '../effects/puffs.js';
import { BANNER_HIGH, bannerModel } from '../effects/banner.js';
import { GODS, Ribbon, cutsOf } from '../effects/ribbon.js';

/** The own border is bronze-gold, evil: peat brown in pale mist */
const OWN = new T.Color('#e8b55c'), OWN_EVIL = new T.Color('#b39a78');
const TURN = Math.PI / 2048;
const LOOK_S = 0.4;

/** @param {any} [source] for tests: module with borderOf(sim, god) → closed outlines [[x, z], …] in mm */
export function createBorders(ctx, source = influence) {
  const common = commonUniforms(), ribbon = new Ribbon(ctx, common), calm = reducedMotion();
  /** Made when the first group comes */
  let flags = null, lamps = null;
  const born = new Map();
  let key = '', waited = Infinity, builds = 0;

  function refresh() {
    const { sim } = ctx, list = [];
    const { borderOf } = source;
    if (typeof borderOf === 'function') sim.gods.forEach((_, god) => { for (const outline of borderOf(sim, god) ?? []) list.push({ god, outline: outline.map(([x, z]) => [x / 1000, z / 1000]) }); });
    ribbon.build(list);
    cutsOf(sim.gods.slice(0, GODS), selfOf(ctx)).forEach((cut, god) => { ribbon.uniforms.uCut.value[god] = cut; });
    builds++;
  }

  function show(dt) {
    const { sim, hand } = ctx, u = ribbon.uniforms, at = hand.at ?? hand, ease = 1 - Math.exp(-dt * 6), goal = ctx.world.showBorders || (hand.miracle ?? sim.gods[selfOf(ctx)]?.hand.miracle) ? 1 : 0;
    u.uShow.value += (goal - u.uShow.value) * ease;
    u.uHand.value.set(at.x, at.z, u.uHand.value.z + ((hand.visible ? 0.9 : 0) - u.uHand.value.z) * ease);
    sim.gods.slice(0, GODS).forEach((g, i) => {
      const evil = evilOf(sim, i);
      u.uEvil.value[i] = evil;
      u.uKind.value[i] = i === selfOf(ctx) ? 0 : stanceOf(sim, selfOf(ctx), i) === 'war' ? 1 : 2;
      if (i !== selfOf(ctx) || seatTone(g)) u.uTone.value[i].copy(toneOf(g)); else u.uTone.value[i].copy(OWN).lerp(OWN_EVIL, evil);
    });
    ribbon.mesh.visible = !!ribbon.filled;
  }

  function groups(frame) {
    const { sim } = ctx, n = sim.count('group');
    if (!n) { if (born.size) { born.clear(); flags.begin(); flags.end(); lamps.begin(); lamps.end(); } return; }
    flags ??= new Pool(ctx.scene, bannerModel(), { capacity: 8, shadow: ctx.quality?.shadows !== false });
    lamps ??= createPuffs(ctx.scene, common, 24);
    flags.begin(); lamps.begin();
    for (const g of sim.all('group')) {
      const t = Math.min(1, (born.get(g.id) ?? (g.since && sim.tick - g.since > 10 ? 1 : 0)) + frame.dt * 1.6);
      born.set(g.id, t);
      const p = frame.pos(g.id) ?? { x: g.x / 1000, y: sim.terrain.heightAt(g.x, g.z) / 1000, z: g.z / 1000 }, tone = peopleTone(sim.get(g.town)?.people), up = 1 - (1 - t) ** 3;
      // It stays readable from far away
      const s = Math.min(2.2, Math.max(1, ctx.camera.position.distanceTo(p) / 55)) * up;
      flags.put(p.x, p.y - 0.05, p.z, (g.rot ?? 0) * TURN + Math.PI / 2, s, AlignMap.of(sim.gods[g.god]), tone);
      // A calm light on the pole asks to be tapped
      const beat = calm ? 0.8 : 0.65 + 0.35 * Math.sin(frame.time * 2.2 + g.id), y = p.y + (BANNER_HIGH + 0.1) * s;
      lamps.add(p.x, y, p.z, 1.5 * s * (0.9 + 0.2 * beat), 0, beat, 0, GLOW, 1, 0.78, 0.4, 0);
      lamps.add(p.x, y, p.z, 0.45 * s, 0, 1, 0, GLOW, 1.2, 1.1, 0.9, 0);
    }
    if (born.size > n) for (const id of born.keys()) if (!sim.get(id)) born.delete(id);
    flags.end(); lamps.end();
  }

  return {
    get stats() { return { builds, ribbon, flags: flags?.count ?? 0, lamps: lamps?.count ?? 0, calls: (ribbon.mesh.visible ? 1 : 0) + (flags?.count ? 1 : 0) + (lamps?.count ? 1 : 0) }; },
    update(frame) {
      const { sim } = ctx;
      common.uTime.value = frame.time; common.uDay.value = ctx.world.daylight ?? 1;
      waited += frame.dt;
      if (waited > LOOK_S) {
        waited = 0;
        const now = `${sim.cache.influenceVersion ?? 0}|${sim.terrain.version}|${sim.gods.length}`;
        if (now !== key) { key = now; refresh(); }
      }
      show(frame.dt);
      groups(frame);
    },
    rebuild() { key = ''; waited = Infinity; born.clear(); },
    dispose() { ribbon.dispose(); flags?.dispose(); lamps?.dispose(); flags = lamps = null; born.clear(); },
  };
}
