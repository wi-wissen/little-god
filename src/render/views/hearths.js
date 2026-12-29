// Whose fire burns: a flame over each household that has firewood before its door (land 1), grey, struck through and empty while its hearth is cold.
// The house whose stack the hand holds or touches (world.marked) gets a larger sign and an outline on the ground.

import * as T from 'three';
import { Ghost, WORSE } from '../../game/tools/ghost.js';
import { surfaceAt } from '../../game/pick.js';
import { commonUniforms, evilOf, selfOf } from '../effects/shared.js';
import { clamp } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';
import { glyphOf } from '../signs/atlas.js';
import { FORM, Medals } from '../signs/medals.js';
import { SIGN, mix } from '../signs/tones.js';

/** Half height of a sign: share of the distance, metres at least and at most; larger over the marked house; metres over the roof; seen up to so many metres */
const PER_M = 0.019, SIZE = [0.7, 3.4], MARKED = 1.4, OVER = 0.6, REACH = 260;
const FIRE = new T.Color('#ff9a3c'), ASH = new T.Color('#8d9095');
/** Ticks between two looks at the simulation */
const EVERY = 3;

/** Households with a sign: [{ b, cold }]. The sign goes when the stack is in the store and the hearth warm again. */
export function hearthsOf(sim) {
  const kept = new Set(); for (const e of sim.all('pile')) if (/^firewood/.test(e.named ?? '')) kept.add(e.kept);
  const list = [];
  for (const b of sim.all('building')) if (b.hearth) { const cold = (b.cold ?? 0) > sim.tick; if (cold || kept.has(b.id)) list.push({ b, cold }); }
  return list;
}

export function createHearths(ctx) {
  const medals = new Medals(ctx.scene, commonUniforms(), { capacity: 8, order: 9, name: 'hearths' }), calm = reducedMotion(), stone = new T.Color(), line = new T.Color();
  let ghost = null, list = [], sim = null, read = -1;
  const mark = (b) => {
    if (b) (ghost ??= new Ghost({ scene: ctx.scene }, (x, z) => surfaceAt(ctx.sim.terrain, x, z))).rect('house', { x: b.x, z: b.z, w: b.w + 1400, d: b.d + 1400, rot: b.rot }, WORSE);
    else ghost?.hide('house');
  };
  return {
    get stats() { return { list, count: medals.count, marked: !!ghost?.parts.get('house')?.mesh.visible }; },
    update({ time }) {
      const S = ctx.sim, { camera } = ctx, marked = ctx.world.marked ?? 0;
      if (sim !== S || S.tick < read || S.tick >= read + EVERY) { sim = S; read = S.tick; list = hearthsOf(S); }
      mark(marked ? S.get(marked) : null);
      if (!list.length && !medals.count) return;
      const evil = evilOf(S, selfOf(ctx));
      medals.begin(camera, mix(SIGN.stone, evil, stone), mix(SIGN.line, evil, line));
      for (const { b, cold } of list) {
        const x = b.x / 1000, z = b.z / 1000, on = b.id === marked, y = S.terrain.heightAt(b.x, b.z) / 1000 + (b.h ?? 6000) / 1000 + OVER, far = Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z);
        if (far > REACH) continue;
        const size = clamp(far * PER_M, ...SIZE) * (on ? MARKED * (calm ? 1 : 1 + 0.06 * Math.sin(time * 5)) : 1);
        medals.add(x, y, z, size, glyphOf(cold ? 'hearthOut' : 'hearth'), cold ? 0 : 1, FORM.round, 0, cold ? ASH : FIRE, 0.96);
      }
      medals.end();
    },
    rebuild() { sim = null; },
    dispose() { medals.dispose(); ghost?.dispose(); },
  };
}
