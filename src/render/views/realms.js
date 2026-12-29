// Seen from high above while there is war: the lands of the gods in colour (own plain, foreign hatched, friends pale) and a sign for
// every platoon. Two draw calls, made when they are needed for the first time.

import * as T from 'three';
import { stanceOf } from '../../sim/relations.js';
import { atWar } from '../../sim/readings.js';
import { rulerOf } from '../../sim/systems/influence.js';
import { ARMS } from '../../sim/data/army.js';
import { SIZE } from '../../sim/terrain.js';
import { clamp, ss } from '../kit/random.js';
import { PLACE, commonUniforms, evilOf, fxMaterial, seatTone, selfOf } from '../effects/shared.js';
import { reducedMotion } from '../nature/material.js';
import { glyphOf } from '../signs/atlas.js';
import { FORM, Medals } from '../signs/medals.js';
import { SIGN, mix } from '../signs/tones.js';

/** Height of the camera over the ground (m) from which it begins, and at which it is all there */
export const HIGH = [105, 150];
/** Points of the map per side, and squares of the mesh that lies over the land */
const N = 128, MESH = { low: 40, medium: 64, high: 64 }, LAND = SIZE / 1000, LOOK_S = 0.5;

const KINDS = [SIGN.well, SIGN.foe, SIGN.friend];

export const REALM = {
  varyings: 'varying vec2 vAt;',
  vertex: `
void main() { vec3 wp = position; vAt = wp.xz / ${LAND.toFixed(1)}; ${PLACE} }`,
  fragment: `
uniform sampler2D uMap; // r own, g foreign, b friend; playing together one channel for each seat
uniform vec3 uTone[ 4 ];
uniform vec3 uKinds[ 4 ]; // how each is drawn: own, foe, friend
uniform float uShow;
uniform float uEvil;
void main() {
  vec4 m = texture2D( uMap, vAt );
  vec4 inside = smoothstep( vec4( 0.4 ), vec4( 0.56 ), m ), edge = inside * ( vec4( 1.0 ) - smoothstep( vec4( 0.62 ), vec4( 0.9 ), m ) );
  vec2 g = vAt * ${LAND.toFixed(1)};
  // foreign land is hatched, the own one plain; on the evil side it is patchy like mist over the moor
  float hatch = 1.0 - smoothstep( 0.16, 0.24, abs( fract( ( g.x + g.y ) / 13.0 ) - 0.5 ) ), n = texture2D( uNoise, vAt * 5.0 ).r;
  vec3 fill = vec3( mix( 0.32, 0.18 + 0.3 * n, uEvil ), 0.17 + 0.2 * hatch, 0.16 ), rim = vec3( 0.45, 0.45, 0.3 );
  vec4 part = vec4( dot( uKinds[ 0 ], fill ), dot( uKinds[ 1 ], fill ), dot( uKinds[ 2 ], fill ), dot( uKinds[ 3 ], fill ) ) * inside
    + vec4( dot( uKinds[ 0 ], rim ), dot( uKinds[ 1 ], rim ), dot( uKinds[ 2 ], rim ), dot( uKinds[ 3 ], rim ) ) * edge;
  float sum = dot( part, vec4( 1.0 ) ), a = min( 0.75, sum ) * uShow;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( ( uTone[ 0 ] * part.r + uTone[ 1 ] * part.g + uTone[ 2 ] * part.b + uTone[ 3 ] * part.a ) / sum, 1.0 );
  #include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a, a );
}`,
};

export function createRealms(ctx) {
  const common = commonUniforms(), calm = reducedMotion(), tone = new T.Color(), stone = new T.Color(), line = new T.Color();
  let mesh = null, medals = null, map = null, bytes = null, uniforms = null, key = '', shape = '', show = 0, war = false, waited = Infinity;

  function make() {
    bytes = new Uint8Array(N * N * 4);
    map = new T.DataTexture(bytes, N, N, T.RGBAFormat);
    map.magFilter = map.minFilter = T.LinearFilter;
    uniforms = { uMap: { value: map }, uTone: { value: [0, 1, 2, 3].map(() => new T.Color()) }, uKinds: { value: [0, 1, 2, 3].map(() => new T.Vector3()) }, uShow: { value: 0 }, uEvil: { value: 0 } };
    // Colours everything below, houses and trees as well: from up there it is a map
    mesh = new T.Mesh(new T.BufferGeometry(), fxMaterial({ common, uniforms, ...REALM, depthTest: false }));
    mesh.name = 'realms'; mesh.frustumCulled = false; mesh.renderOrder = 7;
    ctx.scene.add(mesh);
    medals = new Medals(ctx.scene, common, { capacity: 96, order: 10, name: 'platoon-signs' });
    medals.batch.material.depthTest = false;
  }
  /** The cloth over the land */
  function lay() {
    const { terrain } = ctx.sim, k = MESH[ctx.quality.tier] ?? 64, P = [], I = [];
    for (let j = 0; j <= k; j++) for (let i = 0; i <= k; i++) { const x = (i / k) * SIZE, z = (j / k) * SIZE; P.push(x / 1000, Math.max(0, terrain.heightAt(Math.round(x), Math.round(z))) / 1000 + 0.3, z / 1000); }
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) { const a = j * (k + 1) + i; I.push(a, a + k + 1, a + 1, a + 1, a + k + 1, a + k + 2); }
    mesh.geometry.dispose();
    mesh.geometry = new T.BufferGeometry();
    mesh.geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3)); mesh.geometry.setIndex(I);
  }
  const friendly = (god) => stanceOf(ctx.sim, selfOf(ctx), god) !== 'war';
  /** 0 own, 1 foe, 2 friend */
  const kindOf = (god) => (god === selfOf(ctx) ? 0 : friendly(god) ? 2 : 1);
  const channel = (god) => (seatTone(ctx.sim.gods[god]) ? god : kindOf(god));
  function paint() {
    const { sim } = ctx, step = SIZE / N;
    bytes.fill(0);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const god = rulerOf(sim, Math.round((i + 0.5) * step), Math.round((j + 0.5) * step)); if (god >= 0) bytes[(j * N + i) * 4 + channel(god)] = 255; }
    map.needsUpdate = true;
  }

  return {
    get stats() { return { show, war, mesh, medals, calls: (mesh?.visible ? 1 : 0) + (medals?.batch.mesh.visible ? 1 : 0) }; },
    update(frame) {
      const { sim, camera, world } = ctx, { dt } = frame, at = camera.position;
      waited += dt;
      const high = at.y - Math.max(0, sim.terrain.heightAt(clamp(Math.round(at.x * 1000), 0, SIZE - 1), clamp(Math.round(at.z * 1000), 0, SIZE - 1))) / 1000, goal = high > HIGH[0] && !world.quiet;
      if (goal && waited > LOOK_S) { waited = 0; war = atWar(sim, selfOf(ctx)); }
      show = clamp(show + (goal && war ? dt : -dt) * 2.5);
      if (!show) { if (mesh) { mesh.visible = false; medals.batch.mesh.visible = false; } return; }
      if (!mesh) make();
      const land = `${sim.land}|${sim.terrain.version}`, now = `${sim.cache.influenceVersion ?? 0}|${sim.gods.map((_, g) => (friendly(g) ? 1 : 0)).join('')}`;
      if (land !== shape) { shape = land; lay(); }
      if (now !== key) { key = now; paint(); }
      const evil = evilOf(sim, selfOf(ctx)), seen = show * ss(HIGH[0], HIGH[1], high);
      common.uTime.value = calm ? 0 : frame.time;
      for (let k = 0; k < 4; k++) {
        const seat = seatTone(sim.gods[k]), kind = seat ? kindOf(k) : k;
        if (seat) uniforms.uTone.value[k].copy(seat); else mix(KINDS[k] ?? SIGN.well, evil, uniforms.uTone.value[k]);
        uniforms.uKinds.value[k].set(kind === 0 ? 1 : 0, kind === 1 ? 1 : 0, kind === 2 ? 1 : 0);
      }
      uniforms.uShow.value = seen; uniforms.uEvil.value = evil;
      mesh.visible = seen > 0;
      medals.begin(camera, mix(SIGN.stone, evil, stone), mix(SIGN.line, evil, line));
      for (const q of sim.list('platoon')) {
        const p = frame.pos(q.id);
        if (!p) continue;
        const own = q.god === selfOf(ctx), seat = seatTone(sim.gods[q.god]), size = clamp(Math.hypot(at.x - p.x, at.y - p.y, at.z - p.z) * 0.021, 2.4, 9);
        if (seat) tone.copy(seat); else mix(KINDS[kindOf(q.god)], evil, tone);
        medals.add(p.x, p.y + 7 + size, p.z, size, glyphOf(ARMS[q.arm].from), q.mood / 100, own ? (evil > 0.5 ? FORM.arch : FORM.round) : friendly(q.god) ? FORM.round : FORM.lozenge, q.busy ? 1 : 0, tone, seen);
      }
      medals.end();
    },
    rebuild() { key = shape = ''; waited = Infinity; war = false; show = 0; },
    dispose() { if (!mesh) return; ctx.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); map.dispose(); medals.dispose(); mesh = null; },
  };
}
