// The bowl of the altar glows while what the hand holds would be sacrificed if it were let go now (ctx.hand.altar, written by HandControl).
// Told by form and lightness, not by colour alone: a bright rim with a dark edge, and rays that stand up from it. One draw call, only while it is seen.

import * as T from 'three';
import { BOWL } from '../../game/aim.js';
import { AlignMap } from '../alignMap.js';
import { selfOf } from '../effects/shared.js';
import { clamp } from '../kit/random.js';
import { reducedMotion } from '../nature/material.js';

const PARTS = 48, REACH = 1.7, HIGH = 5, FADE = 25;

/** aBowl: x = place around (0 … 1), y = from the rim outwards or upwards (0 … 1), z = 0 ring, 1 rays */
function shape() {
  const pos = [], bowl = [], index = [];
  const strip = (kind, r0, r1, high) => {
    const first = pos.length / 3;
    for (let i = 0; i <= PARTS; i++) for (const up of [0, 1]) {
      const a = (i / PARTS) * Math.PI * 2, r = up ? r1 : r0;
      pos.push(Math.sin(a) * r, BOWL.rim + up * high, Math.cos(a) * r);
      bowl.push(i / PARTS, up, kind);
    }
    for (let i = 0; i < PARTS; i++) { const a = first + i * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  };
  strip(0, BOWL.r - 0.25, BOWL.r + REACH, 0.05);
  strip(1, BOWL.r + 0.1, BOWL.r + 1.7, HIGH);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aBowl', new T.Float32BufferAttribute(bowl, 3)); g.setIndex(index);
  return g;
}

export function createBowl(ctx) {
  const geometry = shape(), material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { uGood: { value: 1 }, uOn: { value: 0 }, uTime: { value: 0 } },
    vertexShader: 'attribute vec3 aBowl; varying vec3 v; void main() { v = aBowl; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 v; uniform float uGood; uniform float uOn; uniform float uTime;
      void main() {
        vec3 tone = mix(vec3(0.82, 0.95, 1.0), vec3(1.0, 0.9, 0.6), uGood);
        float light = v.z < 0.5 ? 1.0 - smoothstep(0.42, 0.52, v.y) : 0.0, edge = v.z < 0.5 ? smoothstep(0.42, 0.52, v.y) * (1.0 - smoothstep(0.7, 1.0, v.y)) : 0.0;
        // twelve rays, every second one shorter
        float ray = abs(fract(v.x * 12.0 + uTime * 0.12) - 0.5) * 2.0, odd = mod(floor(v.x * 12.0 + uTime * 0.12), 2.0), tall = mix(1.0, 0.62, odd);
        float beam = v.z * smoothstep(0.3, 0.5, ray) * (1.0 - smoothstep(0.45 * tall, tall, v.y));
        float a = max(light, beam * 0.9) + edge * 0.6;
        gl_FragColor = vec4(mix(mix(tone, vec3(1.0), max(0.5 * light, 0.75 * v.z)), vec3(0.05, 0.04, 0.07), edge * step(v.z, 0.5)), a * uOn);
      }`,
  });
  const mesh = new T.Mesh(geometry, material), u = material.uniforms;
  mesh.name = 'bowl'; mesh.renderOrder = 3; mesh.visible = false;
  ctx.scene.add(mesh);
  return {
    update({ dt, sim }) {
      const e = ctx.hand.altar ? sim.get(ctx.hand.altar) : null, goal = e ? 1 : 0;
      u.uOn.value += (goal - u.uOn.value) * (1 - Math.exp(-dt * FADE));
      // Without a step in time the first picture is prepared: there its program is made, not when it is needed
      mesh.visible = !dt || u.uOn.value > 0.01;
      if (!e) return;
      // Small on the screen from far away: then it grows
      mesh.scale.setScalar(clamp(ctx.camera.position.distanceTo(mesh.position) / 70, 1, 2));
      const k = mesh.scale.x;
      mesh.position.set(e.x / 1000, sim.terrain.heightAt(e.x, e.z) / 1000 + BOWL.rim * (1 - k), e.z / 1000);
      u.uGood.value = AlignMap.of(sim.gods[selfOf(ctx)]);
      if (!reducedMotion()) u.uTime.value += dt;
    },
    dispose() { ctx.scene.remove(mesh); geometry.dispose(); material.dispose(); },
  };
}
