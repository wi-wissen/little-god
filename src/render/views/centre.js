// The centre of every own town as a display. Around it on the ground a gauge of the alignment, before it discs with what the people
// need and what the town lacks (and, where the great model of views/wish.js does not turn, what it wishes for), above it a glow that
// grows with the danger. Two draw calls. Also keeps the news of the towns for the signs at the edge of the screen.

import * as T from 'three';
import { BUILDINGS } from '../../sim/data/buildings.js';
import { SIGNS } from '../../sim/data/signs.js';
import { needsOf, shortOf, threatOf } from '../../sim/readings.js';
import { townOf } from '../../sim/town.js';
import { clamp, ss } from '../kit/random.js';
import { Batch, PLACE, commonUniforms, evilOf, fxMaterial, selfOf } from '../effects/shared.js';
import { reducedMotion } from '../nature/material.js';
import { isDamaged } from '../../sim/work/sites.js';
import { glyphOf } from '../signs/atlas.js';
import { FORM, Medals } from '../signs/medals.js';
import { SIGN, mix } from '../signs/tones.js';

const NEEDS = ['food', 'home', 'rest', 'care', 'fun', 'faith'], RES = ['food', 'wood', 'ore'];
/** Metres up to which all needs are shown, only what is wrong, and the gauge; below this many points a need is wrong */
const ALL = 70, WRONG = 190, GAUGE = 150, POOR = 40;
/** Seconds between two looks at the simulation */
const LOOK_S = 0.5;
const HALF = Math.max(BUILDINGS.centre.w, BUILDINGS.centre.d) / 2000;

const varyings = 'varying vec2 vP;\nvarying vec4 vState;';
export const AURA = {
  varyings, attributes: { aAt: 4, aState: 4 },
  vertex: `
attribute vec4 aAt; // place, radius of the gauge
attribute vec4 aState; // alignment 0 … 1, danger 0 … 1, evil, opacity of the gauge
uniform vec3 uRight;
uniform vec3 uToEye;
void main() {
  vP = position.xy; vState = aState;
  // z 0: lies on the ground, z 1: stands behind the house; the arc opens towards the eye
  vec3 lying = ( uRight * position.x - uToEye * position.y ) * aAt.w * 1.2;
  vec3 upright = uRight * position.x * aAt.w * 1.15 + vec3( 0.0, ( position.y + 1.0 ) * ( 9.0 + 13.0 * aState.y ), 0.0 );
  vec3 wp = aAt.xyz + mix( lying, upright, position.z );
  vP.x += position.z * 10.0;
  ${PLACE}
}`,
  fragment: `
uniform vec3 uWell;
uniform vec3 uDark;
uniform vec3 uDanger;
void main() {
  float evil = vState.z, a = 0.0;
  vec3 col = uWell;
  if ( vP.x < 5.0 ) {
    vec2 p = vP * 1.2;
    float r = length( p ), turn = atan( p.x, - p.y ) / 3.14159; // 0 before the house, -1 … 1 around it
    // the filled part begins in front at the middle: to the right for good, to the left for evil
    float lean = vState.x * 2.0 - 1.0, side = turn * sign( lean + 0.0001 ), full = step( 0.0, side ) * ( 1.0 - smoothstep( abs( lean ) - 0.01, abs( lean ) + 0.01, side ) );
    // good: a string of pearls; evil: a hedge of thorns
    float bead = abs( fract( turn * 18.0 ) - 0.5 ) * 2.0;
    float pearls = 1.0 - smoothstep( 0.5, 0.75, length( vec2( bead, ( r - 1.0 ) * 19.0 ) ) ), thorns = 1.0 - smoothstep( 0.0, 0.03, abs( r - 1.0 - 0.02 * ( 1.0 - bead ) ) - 0.012 - 0.03 * ( 1.0 - bead ) );
    float band = 1.0 - smoothstep( 0.05, 0.075, abs( r - 1.0 ) ), zero = ( 1.0 - smoothstep( 0.008, 0.016, abs( turn ) ) ) * ( 1.0 - smoothstep( 0.09, 0.11, abs( r - 1.0 ) ) );
    col = mix( uDark, uWell, clamp( full * mix( pearls, thorns, evil ) + zero, 0.0, 1.0 ) );
    a = max( band * 0.5, zero ) * vState.w;
  } else {
    float x = vP.x - 10.0, y = vP.y * 0.5 + 0.5, danger = vState.y;
    float n = texture2D( uNoise, vec2( x * 0.22, y * 0.4 - uTime * 0.035 ) ).r;
    // good: a calm shaft of light; evil: torn smoke with a dull ember below
    float wide = mix( 0.6 + 0.35 * y, 0.6 + 0.35 * y + ( n - 0.5 ) * 0.8, evil ), shaft = 1.0 - smoothstep( 0.1, wide, abs( x ) );
    float fades = ( 1.0 - smoothstep( 0.3, 1.0, y ) ) * smoothstep( 0.0, 0.1, y );
    col = mix( mix( uWell, uDanger, smoothstep( 0.1, 0.6, danger ) ), uDark, evil * smoothstep( 0.15, 0.7, y ) * 0.6 );
    a = shaft * fades * ( 0.85 + 0.8 * ( n - 0.5 ) ) * smoothstep( 0.0, 0.25, danger ) * ( 0.72 + 0.2 * danger ) * ( 0.92 + 0.08 * sin( uTime * 1.6 ) );
  }
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( col, 1.0 );
  #include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a, a );
}`,
};
/** Two squares: z 0 for the ground, z 1 upright. */
function twoCards() {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([0, 1].flatMap((k) => [-1, -1, k, 1, -1, k, 1, 1, k, -1, 1, k]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  return g;
}

/** What a centre has to say, plain values: [{ glyph, level 0 … 1, wrong, res? }] */
export function report(sim, town, wish = true) {
  const needs = needsOf(sim, town), short = shortOf(sim, town), out = NEEDS.map((k) => ({ glyph: `need_${k}`, level: needs[k] / 100, wrong: needs[k] < POOR }));
  for (const k of RES) if (short[k]) out.push({ glyph: k, level: 0, wrong: true, res: true });
  if (wish && town.wish?.type) out.push({ glyph: town.wish.type, level: 1, wrong: false, wish: true });
  return out;
}

export function createCentre(ctx) {
  const common = commonUniforms(), calm = reducedMotion(), medals = new Medals(ctx.scene, common, { capacity: 96, order: 8, name: 'centre-signs' });
  const uniforms = { uRight: medals.uniforms.uRight, uToEye: medals.uniforms.uToEye, uWell: { value: new T.Color() }, uDark: { value: new T.Color() }, uDanger: { value: new T.Color() } };
  const aura = new Batch(ctx.scene, twoCards(), AURA.attributes, 12, fxMaterial({ common, uniforms, ...AURA, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), { order: 4, name: 'centre-aura' });
  /** News for the interface: town id → { gate?: tick, taken?: tick }; ui/townSigns.js */
  const news = (ctx.world.townNews = new Map());
  const centres = new Map(), well = new T.Color(), low = new T.Color(), stone = new T.Color(), line = new T.Color();
  let waited = Infinity, show = 0, /** Houses the own creature has damaged */ scars = [];

  function look() {
    const { sim } = ctx, first = townOf(sim, selfOf(ctx)), seen = new Set();
    for (const b of sim.list('building')) {
      const town = b.type === 'centre' && !b.site ? sim.get(b.town) : null;
      if (!town || town.god !== selfOf(ctx)) continue;
      seen.add(town.id);
      const c = centres.get(town.id) ?? { danger: 0 };
      centres.set(town.id, Object.assign(c, { b, list: report(sim, town, town !== first), goal: threatOf(sim, town) / 100 }));
    }
    scars = sim.list('building').filter((b) => b.scar && isDamaged(b) && sim.get(b.town)?.god === selfOf(ctx));
    for (const id of centres.keys()) if (!seen.has(id)) centres.delete(id);
  }

  return {
    get stats() { return { medals, aura, centres, calls: (medals.batch.mesh.visible ? 1 : 0) + (aura.mesh.visible ? 1 : 0) }; },
    update(frame) {
      const { sim, camera, world, god = 0 } = ctx, { dt } = frame;
      waited += dt;
      if (waited > LOOK_S) { waited = 0; look(); }
      // While something is built or told this has to wait, except for the glow
      show = clamp(show + (world.quiet ? -dt : dt) * 4);
      const self = selfOf(ctx), evil = evilOf(sim, self), form = evil > 0.5 ? FORM.arch : FORM.round, align = clamp(0.5 + (sim.gods[self]?.alignment ?? 0) / 2000);
      common.uTime.value = calm ? 0 : frame.time; common.uDay.value = world.daylight ?? 1;
      mix(SIGN.well, evil, well); mix(SIGN.low, evil, low); mix(SIGN.stone, evil, stone);
      uniforms.uWell.value.copy(well); uniforms.uDark.value.copy(stone); mix(SIGN.foe, evil, uniforms.uDanger.value);
      medals.begin(camera, stone, mix(SIGN.line, evil, line)); aura.begin();
      const right = medals.uniforms.uRight.value, eye = medals.uniforms.uToEye.value;
      for (const c of centres.values()) {
        const { b } = c, x = b.x / 1000, z = b.z / 1000, y = sim.terrain.heightAt(b.x, b.z) / 1000, d = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z);
        c.danger += clamp(c.goal - c.danger, -dt * 0.4, dt * 0.4);
        aura.add(x, y + 0.14, z, HALF * 1.25 + 1.5, align, c.danger, evil, show * (1 - ss(GAUGE * 0.7, GAUGE, d)));
        const list = c.list.filter((m) => (d < WRONG && m.wrong) || (d < ALL && !m.wrong)), size = clamp(d * 0.0125, 0.42, 1.9), step = size * 2.25;
        const alpha = show * (1 - ss(WRONG * 0.8, WRONG, d));
        if (!alpha || !list.length) continue;
        // before the front as the eye sees it, on a slight arc
        const away = HALF * 1.3 + 2.5, high = y + 2.3 + size; // over the heads of those who stand there
        list.forEach((m, i) => {
          const k = i - (list.length - 1) / 2, s = m.wrong ? size * 1.14 : size, back = Math.abs(k) * step * 0.12;
          medals.add(x + right.x * k * step + eye.x * (away - back), high, z + right.z * k * step + eye.z * (away - back), s, glyphOf(m.glyph), m.level, m.res ? FORM.lozenge : form, m.wrong ? 1 : 0, m.wrong ? low : well, alpha);
        });
      }
      // A small paw over what the own creature has broken: together it can be mended
      for (const b of scars) {
        const x = b.x / 1000, z = b.z / 1000, y = sim.terrain.heightAt(b.x, b.z) / 1000 + b.h / 1000, d = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z), size = clamp(d * 0.0125, 0.5, 1.9);
        const alpha = show * (1 - ss(WRONG * 0.8, WRONG, d));
        if (alpha > 0) medals.add(x, y + 1 + size, z, size, glyphOf('paw'), 0, form, 0, well, alpha);
      }
      medals.end(); aura.end();
    },
    event(e) {
      const { sim } = ctx, self = selfOf(ctx);
      if (e.type === 'destroyed' && e.building === 'gate' && sim.get(e.town)?.god === self && e.by !== self) news.set(e.town, { ...news.get(e.town), gate: sim.tick });
      else if (e.type === 'townTaken' && e.from === self) news.set(e.town, { taken: sim.tick });
      else if (e.type === 'townTaken' && e.god === self) news.delete(e.town);
      for (const [id, v] of news) if (sim.tick - (v.taken ?? v.gate) > SIGNS.news[v.taken === undefined ? 'gate' : 'taken']) news.delete(id);
    },
    rebuild() { centres.clear(); scars = []; news.clear(); waited = Infinity; },
    dispose() { medals.dispose(); aura.dispose(); if (ctx.world.townNews === news) ctx.world.townNews = null; },
  };
}
