// What a line of the story points at (src/game/cues.js): the square of the own town lights up, an arrow bobs over its field. Both are over after some seconds.

import * as T from 'three';
import { surfaceAt } from '../../game/pick.js';
import { townOf } from '../../sim/town.js';
import { selfOf } from '../effects/shared.js';
import { clamp, ss } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';

/** Seconds: how long each is seen */
export const LASTS = { square: 5.5, field: 12 };
/** The level ground of the square (metres), and how finely the light follows it */
const WIDE = 20, RINGS = 8, SPOKES = 40;
/** Height of the arrow over the crop and how far it bobs (m); its size grows with the distance */
const OVER = 3.4, BOB = 0.7, PER_M = 0.024;

/** Light 0 … 1 of the square: swells twice; calm: it comes and goes once */
export const glowAt = (t, calm = false) => { const u = t / LASTS.square; if (u <= 0 || u >= 1) return 0; return ss(0, 0.12, u) * (1 - ss(0.7, 1, u)) * (calm ? 0.85 : 0.72 + 0.28 * Math.cos((u - 0.12) * Math.PI * 4)); };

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
  const root = new T.Group(), calm = reducedMotion(), geometry = disc(), tip = arrow();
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
  const square = new T.Mesh(geometry, light), pointer = new T.Group(), rim = new T.Mesh(tip, dark);
  rim.scale.set(1.18, 1.09, 1.18); rim.position.y = -0.16; pointer.add(new T.Mesh(tip, gold), rim);
  root.name = 'cues'; square.name = 'square'; pointer.name = 'arrow'; square.frustumCulled = false; square.renderOrder = 2; square.visible = pointer.visible = false;
  root.add(square, pointer); ctx.scene.add(root);
  /** Seconds since each began */
  const age = { square: Infinity, field: Infinity };
  let field = null;
  const own = () => townOf(ctx.sim, selfOf(ctx));
  const start = {
    square() {
      const t = own(), p = geometry.attributes.position; if (!t) return;
      for (let i = 0; i < p.count; i++) { const r = (Math.floor(i / SPOKES) / RINGS) * WIDE, a = ((i % SPOKES) / SPOKES) * Math.PI * 2, x = t.x / 1000 + Math.sin(a) * r, z = t.z / 1000 + Math.cos(a) * r; p.setXYZ(i, x, surfaceAt(ctx.sim.terrain, x, z) + 0.12, z); }
      p.needsUpdate = true; age.square = 0;
    },
    /** The field closest to the middle of the town */
    field() {
      const t = own(); field = null; let near = Infinity; if (!t) return;
      for (const b of ctx.sim.all('building')) { const d = b.town === t.id && b.type === 'field' && !b.site ? Math.hypot(b.x - t.x, b.z - t.z) : Infinity; if (d < near) { near = d; field = b.id; } }
      if (field) age.field = 0;
    },
  };
  return {
    get stats() { return { age, square, pointer }; },
    update({ dt }) {
      for (const k in age) age[k] += dt;
      light.uniforms.uOn.value = glowAt(age.square, calm); square.visible = age.square < LASTS.square;
      const b = age.field < LASTS.field ? ctx.sim.get(field) : null; pointer.visible = !!b;
      if (!b) return;
      const x = b.x / 1000, z = b.z / 1000, y = surfaceAt(ctx.sim.terrain, x, z), k = clamp(ctx.camera.position.distanceTo(pointer.position.set(x, y, z)) * PER_M, 1, 4) * ss(0, 0.4, age.field) * (1 - ss(LASTS.field - 0.8, LASTS.field, age.field));
      pointer.position.y = y + OVER + (calm ? 0 : BOB * k * Math.abs(Math.sin(age.field * 3))); pointer.scale.setScalar(Math.max(0.001, k)); pointer.rotation.y = calm ? 0.6 : age.field * 0.9;
    },
    event(e) { if (e.type === 'cue' && e.god === selfOf(ctx)) start[e.cue]?.(); },
    rebuild() { age.square = age.field = Infinity; square.visible = pointer.visible = false; },
    dispose() { ctx.scene.remove(root); for (const o of [geometry, tip, light, gold, dark]) o.dispose(); },
  };
}
