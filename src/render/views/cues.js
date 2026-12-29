// Where the open requests want something to go (src/game/points.js): a pool of light on the ground, exactly as wide as what counts, until it is done.
// And what a line of the story points at (src/game/cues.js): an arrow bobs over the own field for some seconds.

import * as T from 'three';
import { surfaceAt } from '../../game/pick.js';
import { pointsOf } from '../../game/points.js';
import { questsOf } from '../../sim/systems/goals.js';
import { townOf } from '../../sim/town.js';
import { selfOf } from '../effects/shared.js';
import { clamp, ss } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';

/** Seconds: how long each is seen */
export const LASTS = { field: 12 };
/** How finely a pool of light follows the ground; so many at once; looked at anew after so many ticks */
const RINGS = 8, SPOKES = 40, MOST = 6, EVERY = 5;
/** Height of the arrow over the crop and how far it bobs (m); its size grows with the distance */
const OVER = 3.4, BOB = 0.7, PER_M = 0.024;

/** Light 0 … 1 of a pool, seconds after it has appeared: it swells and never goes out; calm: it stays the same */
export const glowAt = (t, calm = false) => (t <= 0 ? 0 : ss(0, 0.6, t) * (calm ? 0.85 : 0.8 + 0.2 * Math.cos(t * 2.2)));

function disc() {
  const n = (RINGS + 1) * SPOKES, g = new T.BufferGeometry(), rim = new Float32Array(n), index = [];
  for (let r = 0; r <= RINGS; r++) for (let s = 0; s < SPOKES; s++) { rim[r * SPOKES + s] = r / RINGS; if (r < RINGS) { const a = r * SPOKES + s, b = r * SPOKES + ((s + 1) % SPOKES); index.push(a, a + SPOKES, b, b, a + SPOKES, b + SPOKES); } }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('rim', new T.BufferAttribute(rim, 1)); g.setIndex(index);
  return g;
}
/** Points down, its tip on y = 0, 2.6 high */
function arrow() {
  const g = new T.LatheGeometry([[0, 0], [0.95, 1.15], [0.36, 1.05], [0.36, 2.6], [0, 2.6]].map(([x, y]) => new T.Vector2(x, y)), 4).toNonIndexed();
  g.computeVertexNormals(); return g;
}

export function createCues(ctx) {
  const root = new T.Group(), calm = reducedMotion(), tip = arrow();
  const light = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: T.DoubleSide, uniforms: { uOn: { value: 0 } },
    vertexShader: 'attribute float rim; varying float r; void main() { r = rim; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // a pool of light with a bright edge, so that it is a place and not only brighter ground
    fragmentShader: `varying float r; uniform float uOn;
      void main() {
        float edge = smoothstep(0.8, 0.9, r) * (1.0 - smoothstep(0.93, 1.0, r)), pool = 0.42 * (1.0 - smoothstep(0.55, 1.0, r)) + 0.16 * smoothstep(0.3, 0.85, r) * (1.0 - smoothstep(0.9, 1.0, r));
        gl_FragColor = vec4(mix(vec3(1.0, 0.8, 0.42), vec3(1.0, 0.95, 0.78), edge), max(pool, edge * 0.85) * uOn);
      }`,
  });
  const gold = new T.MeshStandardMaterial({ color: '#ffc23a', emissive: '#c8780c', emissiveIntensity: 0.55, roughness: 0.6, flatShading: true }), dark = new T.MeshBasicMaterial({ color: '#33230f', side: T.BackSide });
  /** Pools of light: { mesh, key, age } */
  const pools = Array.from({ length: MOST }, () => { const mesh = new T.Mesh(disc(), light.clone()); mesh.name = 'pool'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.visible = false; return { mesh, key: '', age: 0 }; });
  const pointer = new T.Group(), rim = new T.Mesh(tip, dark);
  rim.scale.set(1.18, 1.09, 1.18); rim.position.y = -0.16; pointer.add(new T.Mesh(tip, gold), rim);
  root.name = 'cues'; pointer.name = 'arrow'; pointer.visible = false;
  root.add(...pools.map((p) => p.mesh), pointer); ctx.scene.add(root);
  /** Seconds since each began */
  const age = { field: Infinity };
  let field = null, sim = null, read = -1;
  const own = () => townOf(ctx.sim, selfOf(ctx));
  function lay({ mesh }, { x: X, z: Z, r: wide }) {
    const p = mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = ((Math.floor(i / SPOKES) / RINGS) * wide) / 1000, a = ((i % SPOKES) / SPOKES) * Math.PI * 2, x = X / 1000 + Math.sin(a) * r, z = Z / 1000 + Math.cos(a) * r; p.setXYZ(i, x, surfaceAt(ctx.sim.terrain, x, z) + 0.12, z); }
    p.needsUpdate = true;
  }
  /** Which places shine now. While somebody places a house, a speaker has the word or the camera travels, the places for a house keep back: the outline shows its own */
  function look() {
    const S = ctx.sim, me = selfOf(ctx), quests = questsOf(S, me), first = (q) => (q.kind === 'bronze' ? 0 : 1);
    const list = quests.sort((a, b) => first(a) - first(b)).flatMap((q) => pointsOf(S, me, q).filter((p) => p.to && p.r && !(p.id === 'plot' && ctx.world?.quiet)).map((p) => ({ ...p, name: `${q.id}.${p.id}` }))).slice(0, MOST);
    pools.forEach((o, i) => {
      const p = list[i], key = p ? `${p.name} ${p.x} ${p.z} ${p.r} ${S.terrain.version}` : '';
      if (key === o.key) return;
      if (p && o.name !== p.name) o.age = 0;
      o.name = p?.name; o.at = p; o.key = key; o.mesh.visible = !!p;
      if (p) lay(o, p);
    });
  }
  const start = {
    /** The field closest to the middle of the town */
    field() {
      const t = own(); field = null; let near = Infinity; if (!t) return;
      for (const b of ctx.sim.all('building')) { const d = b.town === t.id && b.type === 'field' && !b.site ? Math.hypot(b.x - t.x, b.z - t.z) : Infinity; if (d < near) { near = d; field = b.id; } }
      if (field) age.field = 0;
    },
  };
  return {
    /** lit: what shines now, { name: 't1.square', x, z, r } in mm */
    get stats() { return { age, pools: pools.map((p) => p.mesh), pointer, lit: () => pools.filter((o) => o.mesh.visible).map((o) => o.at) }; },
    update({ dt }) {
      for (const k in age) age[k] += dt;
      const { sim: S } = ctx;
      if (sim !== S || S.tick < read || S.tick >= read + EVERY) { sim = S; read = S.tick; look(); }
      for (const o of pools) if (o.mesh.visible) { o.age += dt; o.mesh.material.uniforms.uOn.value = glowAt(o.age, calm); }
      const b = age.field < LASTS.field ? ctx.sim.get(field) : null; pointer.visible = !!b;
      if (!b) return;
      const x = b.x / 1000, z = b.z / 1000, y = surfaceAt(ctx.sim.terrain, x, z), k = clamp(ctx.camera.position.distanceTo(pointer.position.set(x, y, z)) * PER_M, 1, 4) * ss(0, 0.4, age.field) * (1 - ss(LASTS.field - 0.8, LASTS.field, age.field));
      pointer.position.y = y + OVER + (calm ? 0 : BOB * k * Math.abs(Math.sin(age.field * 3))); pointer.scale.setScalar(Math.max(0.001, k)); pointer.rotation.y = calm ? 0.6 : age.field * 0.9;
    },
    event(e) { if (e.type === 'cue' && e.god === selfOf(ctx)) start[e.cue]?.(); },
    rebuild() { age.field = Infinity; pointer.visible = false; sim = null; for (const o of pools) { o.key = o.name = ''; o.mesh.visible = false; } },
    dispose() { ctx.scene.remove(root); for (const o of pools) { o.mesh.geometry.dispose(); o.mesh.material.dispose(); } for (const o of [tip, light, gold, dark]) o.dispose(); },
  };
}
