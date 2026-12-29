// The farewell of land 1 in the running world: two pictures (farewellPlan.js), staged like the endings of the campaign (index.js). The simulation
// stands still meanwhile and is only read; dispose() gives the world back as it was.
//
//   const f = createFarewell(world);  f.update(dt, 'l1.depart1')  → f.state: 'load' | 'on' | 'failed';  f.dispose()

import * as T from 'three';
import { dayTick } from '../../sim/clock.js';
import { AlignMap } from '../alignMap.js';
import { dayPhase } from '../dayTime.js';
import { clamp, seeded } from '../kit/random.js';
import { prop, source } from '../modelSource.js';
import { createCreature } from '../models/creature/index.js';
import { reducedMotion } from '../nature/material.js';
import { createHand } from '../views/hand.js';
import { ABOARD, ASIDE, BEATS, BOAT, SHOTS, WALK, edgeOf, mistAt, phaseOf, walkAt, wayOut } from './farewellPlan.js';
import { cameraAt, lensFor } from './plan.js';
import { createPlayers } from './players.js';
import { group } from './sets.js';

/** Seconds of one half of the dissolve; at most so long it waits for the figures */
const VEIL = 0.45, PATIENCE = 6;
/** Those who stay behind for the next boat: x, z from the water's edge, kind */
const BEHIND = [[-7, -8, 'woman'], [-4.6, -10, 'man'], [-2.4, -12, 'elder'], [2.6, -11, 'woman'], [5, -9, 'man'], [6.2, -10.4, 'child'], [8.4, -8.4, 'woman'], [-9.6, -10.5, 'man']];
/** Two more boats: x, z from the first one, and how many sit in them */
const MORE = [[-13, -11, 4], [11, -19, 3]];
/** Strength of the thickest fog: a little more than the weather ever has, the shore is gone in it and the boat is not */
const MIST = 1035;
const deg = Math.PI / 180;

/** @param {any} world of render/World.js */
export function createFarewell(world) {
  const { ctx } = world, { scene, camera, quality } = ctx, { sim } = world, still = reducedMotion(), low = quality.tier === 'low', god = sim.gods[ctx.god], align = AlignMap.of(god), kind = align > 0.4, root = new T.Group();
  root.name = 'farewell'; root.userData.ending = true; root.visible = false; scene.add(root);
  const veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { uK: { value: 0 }, uTone: { value: new T.Color('#e9e6dc') } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: 'uniform float uK; uniform vec3 uTone; void main(){ gl_FragColor=vec4(uTone,uK); }', transparent: true, depthTest: false, depthWrite: false }));
  veil.frustumCulled = false; veil.renderOrder = 1e4; veil.userData.ending = true; veil.visible = false; scene.add(veil);
  const height = (x, z) => sim.terrain.heightAt(Math.round(clamp(x, 0, 511) * 1000), Math.round(clamp(z, 0, 511) * 1000)) / 1000, beach = sim.def.places?.beach ?? sim.def.view, edge = edgeOf(height, beach.x / 1000 + ASIDE, beach.z / 1000);
  const players = createPlayers(ctx, root, ['mira-9', 'oda']), hand = { x: 0, y: 0, z: 0, pose: 'open', holding: 0, visible: true, at: { x: 0, y: 0, z: 0 } }, own = createHand({ ...ctx, scene: root, hand }), mark = root.children.at(-1);
  const eye = new T.Vector3(), look = new T.Vector3(), v = new T.Vector3(), { rr } = seeded(29), heart = { trunk: new T.Vector3(), along: new T.Vector3(0, 1, 0), size: 2 };
  let state = 'load', beat = '', goal = '', t = 0, clock = 0, dark = 0, waited = 0, warming = false, gone = false, boats = [], beast = null, bones = {}, act = '', stage = null, size = 2;

  // ---------------------------------------------------------------- made in steps while the first words are said
  function* build() {
    const c = [...sim.all('creature')].find((o) => o.god === ctx.god);
    if (c) {
      beast = createCreature(c.species, { quality: quality.tier }); const grow = clamp(c.grow / 1000, 0, 0.14); size = 2 + 10 * grow;
      beast.setGrowth(grow); beast.setAlignment(clamp(0.5 + c.align / 2000)); beast.object.traverse((o) => { if (o.isBone) bones[o.name] = o; }); root.add(beast.object);
    }
    yield;
    const model = source.given('boat') ?? prop('boat'), table = source.given('relic_table', 0) ?? prop('relic_table', 0);
    for (const [x, z, n] of [[0, 0, 0], ...MORE]) { const g = group(model, !low); for (const m of g.children) m.scale.setScalar(BOAT.size); g.visible = false; root.add(g); boats.push({ g, x, z, n }); yield; }
    const t0 = group(table, !low), [tx, tz, ty] = ABOARD.table; t0.scale.setScalar(0.72); t0.rotation.y = -Math.PI / 2; /* the free chair for the guest at the stern */ t0.position.set(tx, BOAT.floor + ty, tz); boats[0].g.add(t0);
    const l0 = group(source.given('relic_luggage') ?? prop('relic_luggage'), !low); l0.position.set(-0.9, BOAT.floor + 0.1, 1.2); l0.rotation.y = 1.4; l0.scale.setScalar(0.8); boats[0].g.add(l0);
  }
  const work = build(); let made = false;

  function open() {
    state = 'on'; root.visible = true; const phase = phaseOf(dayPhase(dayTick(sim)));
    stage = { phase, cool: 0, lift: 0.2, gold: 1, sun: 1, sky: 1, align, weather: { kind: 'fog', strength: 0, wind: { dir: 0, speed: 1200 } }, clears: () => false, hand, heart: beast ? heart : null };
    world.stage(stage);
  }
  function enter(name) { beat = name; t = 0; act = ''; if (world.warm) { warming = true; world.warm(4000).catch(() => {}).then(() => { warming = false; }); } }

  // ---------------------------------------------------------------- one picture
  /** A place aboard the first boat in the world, with its rocking */
  const aboard = ([x, z, up = 0], out = v) => { const g = boats[0].g; g.updateMatrixWorld(true); return out.set(x, BOAT.floor + up, z).applyMatrix4(g.matrixWorld); };
  function sail(way) {
    boats.forEach(({ g, x, z }, i) => {
      const lies = beat === 'shore', X = edge.x + (lies ? -6 + x * 0.9 : x), Z = edge.z + way + (lies && i ? z * -0.4 : z), rock = still ? 0 : 1; g.visible = !lies || !i;
      g.position.set(X, 0.05 + rock * 0.06 * Math.sin(clock * 1.1 + i * 2), Z); g.rotation.set(rock * 0.018 * Math.sin(clock * 0.9 + i), 0, rock * 0.03 * Math.sin(clock * 0.8 + i * 2.1));
      if (!lies && !still && !low && rr(0, 1) < 0.35) for (const s of [-1, 1]) world.particles?.emit({ x: X + s * 1.2, y: 0.12, z: Z + 4.6, count: 1, colour: ['#f2f7f8', '#cfdde2'], spread: 0.3, speed: 0.4, up: 0.35, vx: s * 0.5, size: 0.4, grow: 1.8, life: 1.3, gravity: 1, soft: 1, alpha: 0.35 });
    });
  }
  function people(dt) {
    const sea = beat === 'sea', { left } = walkAt(t, still), step = still ? 9 : dt, T0 = still ? 5 : t;
    players.begin(clock);
    const show = (who, p, yaw, a, to, more = {}) => players.show(who, { x: p.x, y: p.y, z: p.z, yaw: yaw * deg, act: a, t: T0, dt: step, look: to, align, clock, ...more });
    const steer = aboard(ABOARD.steer, new T.Vector3());
    players.stand({ x: steer.x, y: steer.y, z: steer.z, yaw: 0, act: 'idle', align, type: 'man', people: 'lindra', seed: 0.3, id: 'steer', speed: still ? 0 : 1 });
    const o = aboard(ABOARD.oda, new T.Vector3());
    if (sea) {
      const m = aboard(ABOARD.mira, new T.Vector3()); show('mira-9', m, ABOARD.mira[3], 'sit', t > 1.2 || still ? [hand.at.x, hand.at.y, hand.at.z] : null, { mood: 'smile' });
      show('oda', o, ABOARD.oda[3], 'sit', [m.x, m.y + 1, m.z], { mood: 'content' });
    } else {
      const z = edge.z - 1.3 - left, x = edge.x + 0.2 - left * 0.12, m = v.set(x, Math.max(0, height(x, z)), z).clone();
      show('mira-9', m, left ? 5 : -28, left ? 'climb' : 'say', left ? null : [steer.x, steer.y + 1.5, steer.z], left ? { pace: WALK.speed, way: WALK.way - left } : { mood: 'smile' });
      show('oda', o, 30, 'sit', [m.x, m.y + 1, m.z], { mood: 'content' });
    }
    for (const { x, z, n } of boats.slice(1)) if (sea) for (let i = 0; i < n; i++) players.stand({ x: edge.x + x + (i % 2 ? 0.6 : -0.6), y: 0.55, z: edge.z + wayOut(t, still) + z - 2 + i * 1.6, yaw: 0, act: 'sit', align, type: ['woman', 'man', 'child', 'elder'][i % 4], people: 'lindra', seed: i / 5, id: `m${x}${i}`, variant: i, speed: still ? 0 : 1 });
    BEHIND.forEach(([x, z, type], i) => { const X = edge.x + x, Z = edge.z + z; players.stand({ x: X, y: Math.max(0, height(X, Z)), z: Z, yaw: (i % 3 - 1) * 0.15, act: kind && i % 3 !== 2 ? 'wave' : 'idle', align, type, people: 'lindra', seed: i / 8, id: `b${i}`, variant: i % 4, speed: still ? 0 : 1 }); });
    players.end();
  }
  function animal(dt) {
    if (!beast) return;
    const sea = beat === 'sea', { left, sits } = walkAt(t, still), ob = beast.object, want = sea || sits ? 'sit' : 'walk';
    if (sea) { aboard(ABOARD.beast, ob.position); ob.rotation.set(0, ABOARD.beast[3] * deg, 0); } else {
      const late = still ? 0 : Math.max(0, WALK.way + 1.6 - WALK.speed * t), x = edge.x + 1.2 + size * 0.28, z = edge.z - 1.9 - late; ob.position.set(x, Math.max(0, height(x, z)), z); ob.rotation.set(0, sits ? -0.25 : 0, 0);
    }
    if (act !== want + beat) { act = want + beat; beast.play(want); if (still || sea) for (let i = 0; i < 12; i++) beast.update(0.3); }
    look.set(ob.position.x + (sea ? (t > 5 ? 3 : -0.6) : left ? 0 : -1.4), ob.position.y + size * 0.6, ob.position.z + (sea ? 9 : left ? 8 : 0.7)); beast.lookAt(look);
    beast.update(still ? 0.0001 : dt); ob.updateMatrixWorld(true);
    // The chest, as in views/creatures.js
    if (bones.chest && bones.hips) { bones.hips.getWorldPosition(v); bones.chest.getWorldPosition(heart.trunk); heart.along.copy(heart.trunk).sub(v).normalize(); heart.trunk.lerp(v, 0.34); } else heart.trunk.copy(ob.position).setY(ob.position.y + size * 0.5);
    heart.size = beast.height ?? size;
  }
  function shot(way) {
    const narrow = camera.aspect < 1, plan = SHOTS[beat], c = cameraAt(plan, t, still), z = edge.z + (beat === 'sea' ? way : 0); eye.set(edge.x + c[0], c[1], z + c[2]); look.set(edge.x + c[3], c[4], z + c[5]);
    // a creature that has grown: the shore is seen from farther away and a little higher, so that its head is in the picture
    if (beat === 'shore' && size > 2) { const k = size - 2; eye.z += 1.6 * k; eye.x += 0.5 * k; look.y += 0.4 * k; }
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(look); camera.fov = lensFor(c[6], camera.aspect, plan.wide);
    const H = 1000, W = H * camera.aspect; camera.setViewOffset(W, H, 0, narrow ? 90 : 50, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  /** The hand of the god goes along, above the two of them */
  function godly(dt) {
    const b = boats[0].g.position, bob = still ? 0 : 0.15 * Math.sin(clock * 1.2);
    if (beat === 'sea') Object.assign(hand.at, { x: b.x - 2.9, y: 4.0 + bob, z: b.z + 2.0 }); else Object.assign(hand.at, { x: edge.x + 2.9, y: 3.4 + bob, z: edge.z - 3.2 });
    hand.x = hand.at.x; hand.y = hand.at.y; hand.z = hand.at.z; own.update({ dt, sim }); mark.visible = false; // no ring on the water
  }

  return {
    still, edge, players, heart, hand,
    get state() { return state; }, get beat() { return beat; }, get time() { return t; }, get dark() { return dark; }, get root() { return root; }, get stage() { return stage; },
    /** For pictures and tests: set the clock of the picture. */
    at(s) { t = s; },
    /** @param {number} dt seconds @param {string} line that is told, '' before the two of this staging and for the last moments after them */
    update(dt, line) {
      if (gone || state === 'failed') return; dt = Math.min(dt, 0.1); goal = BEATS[line] ?? goal;
      if (!made) { try { made = !!work.next().done; } catch (e) { console.warn('[farewell] not staged:', e); state = 'failed'; return; } }
      const share = players.load(['mira-9', 'oda']);
      if (!goal) return;
      waited += dt;
      const ready = made && (share >= 1 || waited > PATIENCE) && (!beast || beast.loaded !== false || waited > PATIENCE), change = goal !== beat && ready;
      dark = clamp(dark + (change || warming ? dt : -dt) / VEIL);
      if (change && dark >= 1) { if (state !== 'on') open(); enter(goal); }
      if (state === 'on') {
        t += dt; clock += still ? 0 : dt; const way = beat === 'sea' ? wayOut(t, still) : 5.2; stage.weather.strength = Math.round(mistAt(beat, t, still) * MIST);
        sail(way); shot(way); godly(dt); people(dt); animal(dt);
      }
      veil.visible = dark > 0; veil.material.uniforms.uK.value = dark * dark * (3 - 2 * dark);
    },
    dispose() {
      if (gone) return; gone = true; if (state === 'on') world.stage(null); camera.clearViewOffset(); camera.fov = 40; camera.updateProjectionMatrix();
      players.dispose(); own.dispose(); beast?.dispose(); veil.geometry.dispose(); veil.material.dispose(); veil.removeFromParent(); root.removeFromParent();
    },
  };
}
