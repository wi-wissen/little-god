// What the story puts into the land: boats, floating scrolls with a beam of light, small markers over running quests.

import * as T from 'three';
import { pointsOf } from '../../game/points.js';
import { propsOf, questsOf } from '../../sim/systems/goals.js';
import { clamp } from '../kit/random.js';
import { prop } from '../modelSource.js';
import { boxOf, createStage } from '../town/stage.js';
import { formOf } from './buildings.js';

const TURN = Math.PI / 2048, EVERY = 5, WHITE = new T.Color('#ffffff');
/** What floats or leans over on the sand; everything else stands */
const AFLOAT = new Set(['boat', 'ship']);
export const METAL = { gold: new T.Color('#ffc23a'), silver: new T.Color('#c4d6ec'), bronze: new T.Color('#e08a4a') };
const RANK = ['gold', 'silver', 'bronze'];
const VERT = `
attribute vec3 iTone;
varying vec3 vTone;
varying float vUp;
varying float vEdge;
#include <common>
#include <fog_pars_vertex>
void main() {
  vTone = iTone; vUp = uv.y;
  vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4( position, 1.0 );
  vec3 n = normalize( mat3( modelViewMatrix ) * mat3( instanceMatrix ) * vec3( normal.x, 0.0, normal.z ) );
  vEdge = abs( dot( n, normalize( mvPosition.xyz ) ) );
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FRAG = `
varying vec3 vTone;
varying float vUp;
varying float vEdge;
#include <common>
#include <fog_pars_fragment>
void main() {
  float a = 0.34 * pow( 1.0 - vUp, 1.6 ) * smoothstep( 0.0, 0.04, vUp ) * vEdge * vEdge;
  gl_FragColor = vec4( vTone, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * 0.45 );
}`;
export const BEAM_SHADER = { vertex: VERT, fragment: FRAG };

const m4 = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(1, 0, 0);

export function createQuests(ctx) {
  const root = new T.Group(), stage = createStage(ctx, root), { pools } = stage, marks = new Map(), MAX = 16;
  root.name = 'quests';
  ctx.scene.add(root);
  const tube = new T.CylinderGeometry(1, 0.8, 1, 16, 1, true).translate(0, 0.5, 0), tones = new T.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  tube.setAttribute('iTone', tones);
  const light = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: T.UniformsUtils.clone(T.UniformsLib.fog), fog: true, transparent: true, depthWrite: false, side: T.BackSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
  const beams = new T.InstancedMesh(tube, light, MAX);
  beams.frustumCulled = false; beams.renderOrder = 4; beams.count = 0; beams.visible = false;
  root.add(beams);
  let sim = null, read = -1, boats = [], pulse = 0;
  const ground = (x, z) => Math.max(0, ctx.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000);

  /** null: nobody can draw this thing. */
  const pool = (type, variant = 0, shadow = true) => stage.pool(`${type}|${variant}`, () => prop(type, variant), { shadow });
  /** Delivered scrolls have the metal of their kind, ours is painted in its colour. */
  const scrollOf = (kind) => { const p = pool(`scroll_${kind}`, 0, false); return p?.batched ? p : pool('scroll', 0, false); };
  /** Height of what stands at a place, so that the marker floats above it. */
  function roomAt(x, z) {
    let h = 1.6;
    for (const b of ctx.sim.all('building')) if (Math.abs(b.x / 1000 - x) < 6 && Math.abs(b.z / 1000 - z) < 6) h = Math.max(h, b.h / 1000);
    for (const c of ctx.sim.all('creature')) if (Math.abs(c.x / 1000 - x) < 3 && Math.abs(c.z / 1000 - z) < 3) h = Math.max(h, (2 + c.grow / 100) * 1.45);
    return h;
  }

  function look() {
    const S = ctx.sim, seen = new Set(), places = [];
    boats = propsOf(S);
    // The most important quest marks a place
    const list = questsOf(S, ctx.god).filter((q) => METAL[q.kind] && (q.state === 'scroll' || q.state === 'active')).sort((a, b) => (a.state === 'scroll' ? 0 : 1) - (b.state === 'scroll' ? 0 : 1) || RANK.indexOf(a.kind) - RANK.indexOf(b.kind))
      // a land that knows what a request is about marks each thing, and where it belongs also with a beam that is seen from far away
      .flatMap((q) => { const points = pointsOf(S, ctx.god, q).filter((p) => !(p.id === 'plot' && ctx.world?.quiet)); return points.length ? points.map((p) => ({ id: `${q.id} ${p.id} ${points.indexOf(p)}`, quest: q.id, kind: q.kind, state: q.state, x: p.x, z: p.z, beam: !!p.to })) : q.x === undefined ? [] : [{ ...q, quest: q.id }]; });
    for (const q of list) {
      const x = q.x / 1000, z = q.z / 1000;
      if (q.state === 'active' && places.some((p) => Math.hypot(p.x - x, p.z - z) < 4)) continue;
      places.push({ x, z }); seen.add(q.id);
      let m = marks.get(q.id);
      if (!m) marks.set(q.id, (m = { id: q.id, quest: q.quest, x, z, born: 0 }));
      if (m.state !== q.state) { m.state = q.state; m.born = 0; m.x = x; m.z = z; m.h = undefined; }
      m.kind = q.kind; m.beam = !!q.beam; m.gx = x; m.gz = z; m.gh = q.state === 'scroll' ? 2.6 : roomAt(x, z) + 1.4; m.h ??= m.gh;
    }
    for (const id of marks.keys()) if (!seen.has(id)) marks.delete(id);
  }

  function burst(m) {
    ctx.world.particles?.emit({ x: m.x, y: ground(m.x, m.z) + (m.h ?? 2), z: m.z, count: 30, colour: [METAL[m.kind], '#fff6dc'], spread: 0.8, speed: 2.4, up: 3, size: 0.28, life: 1.6, gravity: 2, glow: 1, soft: 0.6 });
  }

  return {
    stats: { pools, marks, beams },
    update({ dt, time }) {
      const S = ctx.sim;
      if (sim !== S || S.tick < read || S.tick >= read + EVERY) { sim = S; read = S.tick; look(); }
      stage.begin();
      let stair = 0;
      for (const b of boats) {
        // The middle tread of the 42 steps laid out in cove/world.py.
        const variant = b.type === 'step' ? (++stair === 21 ? 2 : stair % 2) : b.way === 'mast' ? 1 : 0;
        const x = b.x / 1000, z = b.z / 1000, y = S.terrain.heightAt(b.x, b.z) / 1000, afloat = y < -0.3, still = !AFLOAT.has(b.type), p = pool(b.type, variant);
        if (!p) continue;
        const keel = p.batched ? 0 : -0.35; // delivered boats have the line of the water at y = 0
        q1.setFromAxisAngle(UP, (b.rot ?? 0) * TURN).multiply(q2.setFromAxisAngle(v1.set(0, 0, 1), afloat ? Math.sin(time * 0.9 + x) * 0.05 : still ? 0 : 0.09)); // on the sand a boat leans to one side
        p.putMatrix(m4.compose(v1.set(x, afloat ? keel + Math.sin(time * 1.1 + z) * 0.08 : y - 0.12 - boxOf(p.model).min.y, z), q1, v2.setScalar(1)), formOf(ctx.align.at(x, z)), WHITE);
      }
      let n = 0;
      pulse += dt;
      for (const m of marks.values()) {
        const k = Math.min(1, dt * 6), scroll = m.state === 'scroll';
        m.x += (m.gx - m.x) * k; m.z += (m.gz - m.z) * k; m.h += (m.gh - m.h) * k; m.born = Math.min(1, m.born + dt * 2.5);
        const y = ground(m.x, m.z), far = v1.set(m.x, y, m.z).distanceTo(ctx.camera.position), grow = m.born * (1 + 0.25 * Math.sin(m.born * Math.PI));
        // Far away it stays large enough to be found
        const s = (scroll ? clamp(far / 45, 1, 4) : clamp(far / 70, 0.7, 2.4)) * Math.max(0.01, grow), tone = METAL[m.kind];
        q1.setFromAxisAngle(UP, pulse * (scroll ? 0.7 : 1.3)).multiply(q2.setFromAxisAngle(RIGHT, scroll ? 0.12 : 0));
        const p = scroll ? scrollOf(m.kind) : pool('marker', 0, false), mid = scroll ? boxOf(p.model).getCenter(v2).y * s : 0;
        p.putMatrix(m4.compose(v1.set(m.x, y + m.h + (scroll ? (s - 1) * 1.1 : (s - 0.7) * 0.6) - mid + Math.sin(pulse * 1.7 + m.x) * 0.16, m.z), q1, v2.setScalar(s)), 1, tone);
        if ((scroll || m.beam) && n < MAX) {
          const wide = clamp(far / 90, 1.1, 3.2) * grow;
          beams.setMatrixAt(n, m4.compose(v1.set(m.x, y - 0.3, m.z), q1.identity(), v2.set(wide, 42 * grow, wide)));
          tone.toArray(tones.array, n * 3); n++;
        }
      }
      beams.count = n; beams.visible = n > 0;
      if (n) { beams.instanceMatrix.needsUpdate = true; tones.needsUpdate = true; }
      stage.flush();
    },
    event(e) { if ((e.type === 'questNew' || e.type === 'questDone') && (e.god ?? ctx.god) === ctx.god) { for (const m of marks.values()) if (m.quest === e.id) burst(m); read = -EVERY; } },
    rebuild() { marks.clear(); boats = []; sim = null; read = -1; },
    dispose() { stage.dispose(); marks.clear(); ctx.scene.remove(root); beams.dispose(); tube.dispose(); light.dispose(); },
  };
}
