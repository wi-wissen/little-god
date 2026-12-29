// The end of the campaign in the running world (docs/kampagne/land-8.md, "Die drei Enden"). The engine makes one when the story ends, asks it
// after its own camera and lets it go when the player plays on. The simulation stands still meanwhile and is only read.
//
//   const e = createEnding(world, 'g');  e.update(dt, line)  → e.state: 'load' | 'on';  e.dispose()
//   With { ahead: true } it is only prepared while the game goes on, a little per picture and out of sight, until e.go() raises the curtain.

import * as T from 'three';
import { sunDirection } from '../dayTime.js';
import { createCreature } from '../models/creature/index.js';
import { source } from '../modelSource.js';
import { jolt } from '../../game/knocks.js';
import { patch } from '../town/material.js';
import { boxOf } from '../town/stage.js';
import { createFlames } from '../effects/flames.js';
import { commonUniforms } from '../effects/shared.js';
import { reducedMotion } from '../nature/material.js';
import { clamp, seeded, ss } from '../kit/random.js';
import { beatOf, beatsFor, bendOf, cameraAt, castOf, EDGE, findPlace, kneeling, lensFor, LIGHT, linesOf, seatsOf, SETS, SIGNS, STAIRS, stairAt, STONE, TABLE, TOP } from './plan.js';
import { createHands } from './hands.js';
import { createPlayers } from './players.js';
import { COUNT, heave } from './poses.js';
import { glows, group, HEAVY, marketSet, ROOT, stairsSet, standard, stoneSet } from './sets.js';

const { cos, max, min, PI, sin } = Math;
/** Seconds: shortest and longest time the closing picture of the land stays before the curtain; one half of a curtain; cut between two sets */
const FIRST = 3.2, LATEST = 16, CURTAIN = 0.55;
/** Milliseconds per picture for the preparation while somebody still plays */
const ASIDE = 5;
/** Heavy steps (sets.js) wait for a scene, in which nobody moves anything; at most so many seconds */
const PATIENCE = 40;
/** How many sit at the table and kneel at the sea */
const MANY = { high: [112, 300], medium: [84, 200], low: [38, 72] };
/** Houses of the black city, seen from afar */
const CITY = [['house', 'lindra'], ['villa', 'seidin'], ['tavern', 'lindra'], ['house', 'fjell'], ['villa', 'ash'], ['house', 'seidin']];
/** Houses around the market place: [people, type, x, z, yaw] in metres of the set, none higher than the first */
const HOUSES = [['fjell', 'manor', -16, -11, 1.35], ['seidin', 'villa', 16.5, -16, -1.6], ['ash', 'house', -15.5, -27, 1.7], ['lindra', 'tavern', 16, -33, -1.45], ['lindra', 'house', -15, -43, 1.5], ['fjell', 'house', 15.5, -49, -1.6], ['seidin', 'house', -13, -60, 0.9], ['ash', 'villa', 9, -72, -0.3]];

export function createEnding(world, way, { ahead = false } = {}) {
  const { ctx } = world, { quality, scene, camera } = ctx, low = quality.tier === 'low', still = reducedMotion(), light = LIGHT[way], lines = linesOf(way), root = new T.Group(), { sim } = world, common = commonUniforms();
  root.name = 'ending'; root.userData.ending = true; root.visible = false; scene.add(root);
  const sets = {}, places = {}, terrain = sim.terrain, height = (x, z) => terrain.heightAt(Math.round(clamp(x, 0, 512) * 1000), Math.round(clamp(z, 0, 512) * 1000)) / 1000;
  const [diners, kneelers] = MANY[quality.tier] ?? MANY.low, BEATS = beatsFor(!!sim.gods[ctx.god]?.flags?.kasse), names = castOf(way, BEATS), players = createPlayers(ctx, root, names), stageAlign = light.align, evil = way === 'b';
  const flames = createFlames(root, common, 96), pale = flames.mesh.material, veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { uK: { value: 0 } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: 'uniform float uK; void main(){ gl_FragColor=vec4(0.0,0.0,0.0,uK); }', transparent: true, depthTest: false, depthWrite: false }));
  veil.frustumCulled = false; veil.renderOrder = 1e4; veil.userData.ending = true; veil.visible = false; scene.add(veil);
  let state = 'load', clock = 0, waited = 0, key = '', shown = '', t = 0, dark = 0, goal = 0, handsOf = null, beast = null, boats = null, blue = null, warm = null, flag = null, houses = [], gone = false, shook = 0, puff = 0, beastWay = null, blueStone = null, gold = null, lamps = null, city = 0, warming = false, began = null, last = 0, waiting = ahead, idle = false, heavy = false; const stats = { steps: 0, longest: 0, slow: '' };
  const rig = [];
  // Cold fire: small, a white core, hardly any colour
  pale.fragmentShader = pale.fragmentShader.replace(/}\s*$/, 'gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(0.35, 0.45, 0.2))), gl_FragColor.rgb, 0.18) * vec3(0.93, 0.98, 1.06) * 1.5; }');
  const eye = new T.Vector3(), look = new T.Vector3(), v = new T.Vector3(), clean = [], { rr } = seeded(5);

  // ---------------------------------------------------------------- where: free places of this land, whatever has been built
  function things() { const l = []; for (const e of sim.all('building')) l.push({ x: e.x / 1000, z: e.z / 1000, r: 7, heavy: true }); for (const k of ['tree', 'rock']) for (const e of sim.all(k)) l.push({ x: e.x / 1000, z: e.z / 1000, r: 1.5, heavy: false }); return l; }
  /** Where the low sun of this ending stands, as a direction over the ground and a slope a little below it */
  function sunOf() { const d = sunDirection(light.phase), y = max(d.y, light.lift ?? 0), k = Math.hypot(d.x, d.z); return { dx: d.x / k, dz: d.z / k, up: y / k - 0.08 }; }
  function locate() {
    const P = sim.def.places ?? {}, at = (n, or) => (P[n] ? { x: P[n].x / 1000, z: P[n].z / 1000 } : or), land = { height, things: things() }, view = sim.def.view ?? { x: 256000, z: 256000 };
    const key8 = at('Pkey', { x: view.x / 1000, z: view.z / 1000 }), hill = at('mountain', { x: 415, z: 85 }), yaw = Math.atan2(key8.x - hill.x, key8.z - hill.z); // level ground at the foot of the mountain, the stone towards it
    const q = findPlace({ height, things: [] }, { ...key8, wide: 19, deep: 15, yaws: [yaw, yaw - 0.3, yaw + 0.3, yaw - 0.6, yaw + 0.6] }); places.stone = { x: q.x - sin(q.yaw), z: q.z - cos(q.yaw), yaw: q.yaw, y: q.y + 0.14, wide: 20, deep: 17, off: 0 };
    const m = at('Pmarket', { x: view.x / 1000, z: view.z / 1000 }), f = findPlace(land, { x: m.x, z: m.z + 18, wide: 36, deep: 78, yaws: [0.35, 0, 0.7, -0.35, 1.05, PI + 0.35], sun: sunOf() }); // the evening sun comes from the left, a little from behind
    places.market = { ...f, wide: 21, deep: 74, off: 32 };
    places.stairs = { x: 250, z: 563, yaw: 0, y: 0, wide: 0, deep: 0, off: 0 };
  }
  const inWorld = (set, x, y, z, out = v) => { const p = places[set], s = sin(p.yaw), c = cos(p.yaw), o = z + p.off; return out.set(p.x + x * c + o * s, p.y + y, p.z - x * s + o * c); };
  /** The ground of a set: level where people sit, else the land itself */
  const groundOf = (set, x, z) => (set === 'stairs' ? stairAt(z) : set === 'stone' ? 0 : max(0, 0));

  // ---------------------------------------------------------------- making everything, in steps
  function* build() {
    locate(); yield;
    for (const set of new Set(lines.map((k) => BEATS[k].set))) {
      const made = yield* (set === SETS.stone ? stoneSet(low, evil, way === 'n' ? 1.7 : 1) : set === SETS.market ? marketSet(low, way) : stairsSet(low)), g = made.root, p = places[set];
      inWorld(set, 0, 0, 0, g.position); g.rotation.y = p.yaw; g.visible = false; root.add(g); sets[set] = made; clean.push(...(made.clean ?? [])); g.updateMatrixWorld(true); yield;
      if (set !== SETS.stairs) {
        // A floor of trodden earth, so that nobody stands in the air or up to the knees in the ground
        const n = 40, m = 70, big = set === SETS.market, W = big ? 34 : 24, D = big ? 90 : 19, floor = new T.PlaneGeometry(1, 1, n, m), P = floor.attributes.position, uv = floor.attributes.uv, colour = new Float32Array(P.count * 3), c = new T.Color();
        for (let i = 0; i < P.count; i++) { const u = P.getX(i), q = P.getY(i), x = u * W, z = q * D + (big ? -32 : 0.5), edge = max(ss(0.36, 0.5, Math.abs(u)), ss(0.4, 0.5, Math.abs(q))), w = inWorld(set, x, 0, z), real = height(w.x, w.z) - p.y; P.setXYZ(i, x, min(0.015 * sin(x * 1.3) * sin(z * 0.9) * (1 - edge) + real * edge - 0.35 * edge * edge, 0.03 + max(0, real) * edge), z); uv.setXY(i, x / 2.4, z / 2.4); c.set(low ? (evil ? '#2c2a2c' : big ? '#b5966c' : '#9c8f7a') : evil ? '#8d8894' : big ? '#ecd2ab' : '#cfc3b0').multiplyScalar(0.86 + 0.2 * sin(x * 0.7 + 1) * sin(z * 0.5) + rr(-0.04, 0.04)); c.toArray(colour, i * 3); }
        floor.setAttribute('color', new T.BufferAttribute(colour, 3)); floor.computeVertexNormals(); if (floor.attributes.normal.getY(0) < 0) { const ix = floor.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; floor.computeVertexNormals(); }
        const tex = low ? null : new T.TextureLoader().load(`${ROOT}textures/paving/color.webp`); if (tex) { tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; clean.push(tex); }
        const mesh = new T.Mesh(floor, new T.MeshStandardMaterial({ vertexColors: true, map: tex, color: tex ? (evil ? '#ffffff' : '#fff6ea') : '#ffffff', roughness: 0.96 })); mesh.receiveShadow = true; g.add(mesh); yield;
      }
    }
    handsOf = createHands(root, ctx, stageAlign); const gods = [...new Set(lines.flatMap((k) => (BEATS[k].hands ?? []).map((h) => h.god)))];
    // Hands and the creature are made in one piece: a moment for which the player had better look on
    yield HEAVY; while (!handsOf.make(gods)) yield HEAVY; yield HEAVY;
    const own = [...sim.all('creature')].find((c) => c.god === ctx.god) ?? [...sim.all('creature')][0]; beast = createCreature(own?.species ?? 'lion', { quality: quality.tier }); beast.object.visible = false; beast.setAlignment(evil ? 0 : max(0.7, stageAlign)); beastWay = { grow: own ? own.grow / 10000 : 0.3 }; root.add(beast.object); yield;
    if (sets.market) {
      const s = sets.market; warm = glows([...s.lights].map(([x, y, z, k]) => [x, y, z, k ? 1 : 0.4]), '#ff9a3c', 0.55); s.root.add(warm);
      for (const h of HOUSES) { const [people, type] = h; if (!low) source.want(type, people, 0, { rank: 0 }); source.want(type, people, 0, { far: true, rank: 1 }); houses.push({ people, type, x: h[2], z: h[3], yaw: h[4], g: null }); }
    }
    lamps = glows(sets.stone.lamps, '#ffb04a', 0.9); sets.stone.root.add(lamps); yield;
    if (evil) {
      sets.stone.root.add(blueStone = glows(sets.stone.fires, '#c9d3e6', 0.7));
      if (!low) for (const c of ['#eceef4', '#ffb765']) { const l = new T.PointLight(c, 0, 0, 2); root.add(l); rig.push(l); }
    }
    if (sets.stairs) {
      const s = sets.stairs; gold = glows(s.windows, '#ffb14a', 0.62); s.root.add(gold); for (const [type, people] of CITY) source.want(type, people, 0, { far: true, rank: 1 }); blue = glows(s.fires.filter((f) => f.length < 4), '#c9d3e6', 0.8); s.root.add(blue); flag = standard(); flag.root.visible = false; s.root.add(flag.root); s.tablet = group(source.given('tablet') ?? source.prop('tablet'), false); s.tablet.visible = false; s.root.add(s.tablet); yield;
      const ship = source.given('ship') ?? source.prop('ship'); boats = []; for (let i = 0; i < 8; i++) { const g = group(ship, false); blacken(g); g.position.set(0, 0, 62 + i * 27); g.rotation.y = PI; s.root.add(g); const at = [0, 3.2, 62 + i * 27 - 7.4]; boats.push({ g, at }); if (i % 3 === 2) yield; }
      s.root.add(glows(boats.map(({ at }) => at), '#d8b25a', 1.5));
    }
    yield;
  }
  /** The boats of the cold land are black, sails and all: the same model with materials of its own */
  function blacken(g) { for (const m of g.children) { const own = m.material.clone(); own.onBeforeCompile = m.material.onBeforeCompile; own.customProgramCacheKey = m.material.customProgramCacheKey; patch(own, 'black boat', (q) => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = vec3(dot(outgoingLight, vec3(0.3, 0.5, 0.2))) * vec3(0.2, 0.21, 0.27);\n#include <opaque_fragment>'); }); clean.push(own); m.material = own; } }
  /** Pictures and programs of everything reach the graphics card one by one, with the lamps of the staging, before anybody sees them. The hidden root is not drawn meanwhile. */
  function* prime() {
    const { renderer } = ctx; if (!renderer.compile || !renderer.initTexture) return;
    const lit = Object.create(scene, { traverseVisible: { value: (f) => { scene.traverseVisible((o) => { if (o.isLight) f(o); }); rig.forEach(f); } } }), meshes = [], maps = new Set(), seen = new Set();
    root.traverse((o) => { if (o.isMesh && o.material) meshes.push(o); });
    for (const o of meshes) for (const m of [o.material].flat()) {
      for (const k in m) if (m[k]?.isTexture && !maps.has(m[k]) && m[k].image && !m[k].isRenderTargetTexture) { maps.add(m[k]); renderer.initTexture(m[k]); yield; }
      const key = `${m.uuid}|${!!o.isSkinnedMesh}|${!!o.isInstancedMesh}|${o.receiveShadow}`; if (seen.has(key)) continue; seen.add(key);
      renderer.compile({ traverse: (f) => f(o), traverseVisible() {} }, camera, lit); yield;
    }
  }
  const work = build(); let made = false, priming = null;
  /** One step after the other for some milliseconds, at least one. @returns {boolean} all done */
  function advance(job, budget, calm = true) { const from = performance.now(); let at = from; for (;;) { if (heavy && !calm && at - began < PATIENCE * 1000) return false; const { done, value } = job.next(), now = performance.now(); stats.steps++; if (now - at > stats.longest) { stats.longest = now - at; stats.slow = `${stats.steps}`; } at = now; heavy = value === HEAVY; if (done) return true; if (now - from >= budget) return false; } }

  // ---------------------------------------------------------------- the world around it
  /** Trees and rocks that stand where a set stands are not drawn (views/nature.js). */
  const clears = (x, z) => { for (const s in sets) { const p = places[s]; if (!p.wide) continue; const dx = x - p.x, dz = z - p.z, c = cos(p.yaw), n = sin(p.yaw); if (Math.abs(dx * c - dz * n) < p.wide / 2 && Math.abs(dx * n + dz * c) < p.deep / 2) return true; } return false; };
  let earth = null;
  /** Trodden earth keeps the grass away; the mask gets its old values back. */
  function tread(on) {
    const mask = world.groundMask; if (!mask?.data) return; const { data, size } = mask;
    if (on) { earth = []; for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) { const x = ((i + 0.5) / size) * 512, z = ((j + 0.5) / size) * 512; if (clears(x, z)) { const k = (j * size + i) * 4; earth.push(k, data[k + 1]); data[k + 1] = 255; } } } else if (earth) { for (let i = 0; i < earth.length; i += 2) data[earth[i] + 1] = earth[i + 1]; earth = null; }
    mask.touch?.();
  }
  function open() {
    state = 'on'; root.visible = true; tread(true);
    world.stage({ phase: light.phase, cool: light.cool ?? 0, lift: light.lift ?? 0, gold: light.gold ?? 1, sun: low ? light.lowSun ?? 1 : light.sun ?? 1, sky: low ? light.lowSky ?? 1 : light.sky ?? 1, align: stageAlign, weather: { kind: light.weather, strength: 600, wind: { dir: 700, speed: 1500 } }, clears });
  }

  // ---------------------------------------------------------------- one picture
  function enter(name) {
    shown = name; t = 0; shook = 0; const beat = BEATS[name];
    for (const s in sets) sets[s].root.visible = s === beat.set;
    placed.clear(); given.clear(); beastWay.act = beastWay.calm = ''; beastWay.round = 0;
  }

  /** The programs of a new place are made behind the curtain, all at once, but nobody waits for ever. */
  function prepare() { if (!world.warm) return; warming = true; world.warm(6000).catch(() => {}).then(() => { warming = false; }); }

  const target = (set, name, y0) => {
    const beat = BEATS[shown], cast = beat.cast ?? [], who = cast.find((c) => c.who === name || c.who.split('-')[0] === name), P = beat.set === 'market' ? [bendOf(TABLE.from), TABLE.high, TABLE.from - 0.24] : [0, 0.8, 0.2];
    if (name === 'eye') return [camera.position.x, camera.position.y, camera.position.z];
    const at = (x, y, z) => inWorld(set, x, y, z).toArray();
    if (who) return at(who.x, y0(who) + 1.55, who.z);
    if (Object.hasOwn(SIGNS, name) && beat.signs?.[name] !== undefined) return at(SIGNS[name][0], SIGNS[name][1], STONE.face);
    const god = (beat.hands ?? []).find((h) => h.god === name); if (god) return at(...(god.free ?? [god.x, god.y - 0.4, -3.9]));
    switch (name) {
      case 'pot': return at(0.1, 1.0, -0.1); case 'plate': return at(P[0], P[1], P[2]); case 'board': return at(-5.25, 1.8, 2.7); case 'pim': return at(-0.95, 1.7, -9.2);
      case 'top': return at(0, TOP + 2, EDGE - 5); case 'far': return at(0, TOP + 1, 60); case 'sea': return at(-10, 6, 90); case 'ships': return at(1, 3, 66); case 'steps': return at(0, TOP - 1, EDGE + 1); case 'crowd': return at(bendOf(-24), 1.3, -24); case 'beast': return beast.object.visible ? v.copy(beast.object.position).add(new T.Vector3(0, beastWay.size * 0.8, 0)).toArray() : at(2, 2, 0);
      default: return at(0, 1.5, 0);
    }
  };

  function people(beat, dt) {
    const { set } = beat, h = still ? 0 : heave(t), lamp = set === 'market' || (set === 'stone' && !evil) || evil ? {} : null; players.begin(clock); if (sets.stairs) sets.stairs.tablet.visible = false;
    for (const c of beat.cast ?? []) {
      if (c.extra && !players.has(c.who)) continue;
      let { x, z, act } = c, y = c.y ?? groundOf(set, x, z), way0 = 0, rise = null; if (set === 'market') x += bendOf(z);
      if (act === 'climb') { way0 = still ? 1.2 : t * c.speed; z -= way0; y = stairAt(z + 0.12); rise = (wx, wz) => stairAt(wz - places.stairs.z); way0 = Math.abs(way0); }
      if (act === 'chair') z += still ? -0.32 : -0.32 * ss(0, 2.6, t);
      const w = inWorld(set, x, y, z).clone(), to = c.then && t > 4.2 ? c.then : c.look;
      const near = !lamp ? null : set === 'market' ? { x: w.x + 0.7, y: w.y + 1.0, z: w.z + 0.3, night: way === 'g' ? 0.35 : 0, evil: 0 } : set === 'stairs' ? (() => { const f = inWorld(set, x + 1.1, y + 1.75, z + 1.3).clone(); return { x: f.x, y: f.y, z: f.z, night: 1.25, evil: 0.55 }; })() : (() => { const f = inWorld(set, evil ? x + 0.8 : 0.1, evil ? 1.7 : 1.05, evil ? z + 1.0 : 0.05).clone(); return { x: f.x, y: f.y, z: f.z, night: evil ? 1.1 : way === 'g' ? 0.4 : 0, evil: evil ? 0.4 : 0 }; })();
      const pose = players.show(c.who, { x: w.x, y: w.y, z: w.z, yaw: c.yaw + places[set].yaw, act, t: still ? 5 : t, dt: still ? 9 : dt, look: target(set, to, (o) => o.y ?? groundOf(set, o.x, o.z)), align: stageAlign, mood: c.mood, robes: c.cloak ? { crown: !!c.crown } : null, pace: act === 'climb' ? Math.abs(c.speed) : 0, way: way0, lamp: near, rise, clock });
      if (c.tablet && sets.stairs) { const q = c.yaw, r = sets.stairs.tablet; r.visible = true; r.position.set(x + sin(q) * 0.1 - cos(q) * 0.36, y + 0.98, z + cos(q) * 0.1 + sin(q) * 0.36); r.rotation.set(0, q + PI, 0.15); }
      if (act === 'serve' && pose?.plate && sets.market) held = [x, y + pose.plate[1], z, c.yaw, pose.plate[2]];
    }
    if (beat.feast) feast(beat);
    if (beat.crowd) for (const k of rings ??= kneeling(kneelers)) { const w = inWorld('stairs', k.x, STAIRS.floor + 0.02, k.z), i = Math.round(k.x * 13 + k.z * 7); players.stand({ x: w.x, y: w.y, z: w.z, yaw: k.yaw, act: 'pray', align: 0, type: i % 5 ? (i % 2 ? 'man' : 'woman') : 'elder', people: ['lindra', 'fjell', 'seidin', 'ash'][k.ring % 4], seed: 0.3 + 0.05 * k.ring, id: `k${i}`, speed: still ? 0 : 1 }); }
    players.end(); return h;
  }
  /** Seat → who sits there with a face; those who have something else to do in the market place */
  const placed = new Map(), given = new Set(), APART = new Set(['mira-27', 'oda', 'bero', 'girl', 'boy']);
  let rings = null, held = null, seats = null;
  /** Everybody eats, talks and laughs; the near ones are fine people. Nobody sits where the picture has somebody else. */
  function feast(beat) {
    const taken = (beat.cast ?? []).filter((c) => c.act === 'sit').map((c) => ({ z: c.z, side: Math.sign(c.x) })); seats ??= seatsOf(diners);
    if (beat.pim) taken.push({ z: -9.2, side: -1 });
    const folk = ['lindra', 'fjell', 'seidin', 'ash'], S = target, faces = players.faces().filter((f) => !APART.has(f));
    for (const { z, side, n } of seats) {
      if (taken.some((k) => k.side === side && Math.abs(k.z - z) < 0.7)) continue;
      const x = bendOf(z) + side * (TABLE.seat - 0.02), yaw = (-side * PI) / 2, w = inWorld('market', x, 0, z).clone(), r = ((n * 7.13) % 1 + 1) % 1, over = bendOf(z) - side * 0.9, w2 = inWorld('market', over, 1.18, z + (r - 0.5) * 2.2).toArray();
      if (!placed.has(n)) { const who = faces.find((f) => !given.has(f)); if (who) { placed.set(n, who); given.add(who); } }
      const guest = placed.get(n), busy = beat.cast?.some((c) => c.who === guest);
      if (busy) continue;
      if (guest && players.has(guest)) { const act = ['eat', 'sit', 'sip', 'sit', 'eat', 'sit'][n % 6]; players.show(guest, { x: w.x, y: w.y, z: w.z, yaw: yaw + places.market.yaw, act, t: clock, dt: still ? 9 : 0.03, look: n % 5 === 2 && beast.object.visible ? S('market', 'beast', () => 0) : w2, align: stageAlign, mood: act === 'sit' ? ['laugh', 'smile', 'hearty', 'listen'][(n + Math.floor(clock / 5)) % 4] : undefined, lamp: { ...xyz(inWorld('market', bendOf(z), 1.0, z)), night: way === 'g' ? 0.4 : 0, evil: 0 }, clock }); continue; }
      const kid = n % 9 === 4; players.stand({ x: w.x, y: w.y + 0.02, z: w.z, yaw: yaw + places.market.yaw, act: 'sit', align: stageAlign, type: kid ? 'child' : n % 7 === 5 ? 'elder' : n % 2 ? 'woman' : 'man', people: folk[(n * 5 + (n >> 3)) % 4], seed: r, id: `s${n}`, variant: n % 4, look: w2, expression: n % 3 ? 'content' : 'laughing', speed: still ? 0 : 1 });
    }
    // Pim stands on his chair and makes a speech; others stand about and dance under the lanterns
    if (beat.pim) { const w = inWorld('market', bendOf(-9.2) - TABLE.seat, 0.45, -9.2).clone(), to = S('market', 'beast', () => 0); if (!players.has('boy')) players.stand({ x: w.x, y: w.y, z: w.z, yaw: PI / 2 + places.market.yaw, act: 'talk', align: stageAlign, type: 'child', people: 'lindra', seed: 0.4, id: 'pim', look: to }); else players.show('boy', { x: w.x, y: w.y, z: w.z, yaw: PI / 2 + 0.2 + places.market.yaw, act: 'say', t: clock % 12, dt: 0.03, look: to, align: stageAlign, clock }); }
    for (let i = 0; i < (low ? 5 : 12); i++) { const x = (i % 2 ? -1 : 1) * (4.2 + (i * 1.7) % 4), z = -14 - i * 3.6, w = inWorld('market', x, 0, z); players.stand({ x: w.x, y: w.y, z: w.z, yaw: i * 2.1, act: ['dance', 'cheer', 'talk', 'dance'][i % 4], align: stageAlign, type: ['woman', 'man', 'child'][i % 3], people: folk[i % 4], seed: i / 12, id: `d${i}`, variant: i % 4, speed: still ? 0 : 1 }); }
    // Bero on the highest roof, just looking
    if (beat.bero && roof) { const act = 'sit', w = roof; if (players.has('bero')) players.show('bero', { x: w[0], y: w[1] - 0.42, z: w[2], yaw: roof[3], act, t: clock, dt: 0.03, look: S('market', 'plate', () => 0), align: stageAlign, mood: 'smile', clock }); }
  }
  let roof = null;
  const xyz = (q) => ({ x: q.x, y: q.y, z: q.z });

  function props(beat, dt) {
    const o = beat.props ?? {};
    if (beat.set === 'stone') {
      const s = sets.stone, quiet = beat.quiet ? 1 - ss(0.5, 3.5, still ? 9 : t) : evil && beat === BEATS['end.b2'] ? 0.8 : way === 'g' && beat.signs?.ioshi !== undefined ? 0.35 : 1, pulse = still ? 0 : 0.18 * sin(clock * 1.7);
      lamps.material.uniforms.uTime.value = clock; lamps.material.uniforms.uK.value = way === 'n' ? 0.25 : 0.7; if (blueStone) { blueStone.material.uniforms.uTime.value = clock; blueStone.material.uniforms.uK.value = 0.3; } s.ember.opacity = (way === 'b' ? 0.6 : 0.3) * (0.75 + pulse) * quiet * (beat.beat ? 1 - 0.6 * heave(t) : 1); s.cup.visible = !!o.cup; s.crate.visible = !!o.crate; s.pot.visible = true;
      for (const [k, sign] of Object.entries(s.signs)) { const at = beat.signs?.[k]; sign.show((at === undefined ? 0 : !at || still ? 1 : ss(at - 1.1, at, t)) * (beat.beat && k === 'own' ? 1 - ss(COUNT * 0.8, COUNT * 0.8 + 0.5, still ? 9 : t) : 1), clock); }
      // The wedges move at the third stroke of the first count and stay
      s.beam.visible = !!o.beam; if (o.beam) s.wedge(o.wedges === 'out' ? 0 : o.wedges === 'in' || still ? 1 : t > COUNT * 0.8 ? 1 : 0.55 * heave(t) + 0.2 * ss(0.3, 0.5, t) + 0.25 * ss(COUNT * 0.6, COUNT * 0.75, t));
      s.beam.position.z = o.slides && !still ? 1.15 * (1 - ss(o.slides[0], o.slides[1], t)) : 0;
      s.lid.position.set(...(o.lid ? [0.1, 1.04, -0.12] : [0.42, 0.79, -0.3])); s.lid.rotation.set(0, 0.4, 0);
      if (o.cup) { const h = handsOf.all.get('tezca')?.group; if (h) { s.root.worldToLocal(v.copy(h.position)); s.cup.position.set(1.4, 1.35 + 0.1 + 0.025 * sin(t * 0.8), -0.62); } }
    } else if (beat.set === 'market') {
      const s = sets.market, x = bendOf(TABLE.from), z = TABLE.from, tab = TABLE.high + 0.012, knock = o.knock && !still ? jolt(world.knock, 'end.n9') : 0;
      s.plate.visible = !!o.plate; s.mug.visible = true; s.step.visible = !!o.step; s.plate.rotation.set(0, 0, 0); s.plate.position.set(x, tab, z - 0.24);
      if (held) { const c0 = held[3], q = held[4]; s.plate.position.set(held[0] + sin(c0) * q, held[1], held[2] + cos(c0) * q); }
      s.chair.position.z = z + (o.chair === 0 ? 3.1 : o.chair === 1 ? 1.35 - (still ? 0.32 : 0.32 * ss(0, 2.6, t)) : o.chair === 2 ? 0.86 : 0.98); s.chair.position.x = x + (o.chair === 0 ? 1.8 : 0.02); s.chair.rotation.y = PI + (o.chair === 0 ? 0.8 : way === 'g' ? 0.22 : 0);
      const all = [s.plate, s.mug, ...s.hops.children]; all.forEach((g, i) => { if (g === s.plate && held) return; g.position.y = tab + knock * (0.05 + 0.025 * ((i * 7) % 3)); g.rotation.z = knock * 0.14 * (i % 2 ? 1 : -1); g.rotation.x = knock * 0.1 * (i % 3 ? 1 : -1); });
      warm.material.uniforms.uTime.value = clock; warm.material.uniforms.uK.value = way === 'g' ? 0.6 : 0.12;
      if (!still && !low) for (const [a, b, c] of s.steam.slice(0, 7)) steam('market', a, b, c, 1.6, dt);
    } else {
      const s = sets.stairs, lit = beat.sign === undefined ? 0 : !beat.sign || still ? 1 : ss(beat.sign - 1.2, beat.sign, t); s.over.far.show(beat === BEATS['end.b9'] ? 0 : lit, clock); s.over.near.show(lit, clock); gold.material.uniforms.uTime.value = clock * 0.15; gold.material.uniforms.uK.value = 0.7; blue.material.uniforms.uTime.value = clock; blue.material.uniforms.uK.value = 0.3;
      const h = (beat.hands ?? []).find((q) => q.standard); flag.root.visible = !!h; if (h) { flag.root.position.set(h.free[0], h.free[1] - 1, h.free[2]); flag.root.scale.setScalar(1.25); flag.wave(clock); }
      boats.forEach(({ g }, i) => { g.position.y = 0.05 * sin(clock * 0.9); g.rotation.z = 0.012 * sin(clock * 0.7 + i * 0.2); });
    }
    if (o.steam && !still) { steam('stone', 0.1, 1.02, -0.12, 1, dt); if (o.cup) steam('stone', 1.4, 1.75, -0.62, 1.5, dt); }
  }
  function steam(set, x, y, z, size, dt) { if (rr(0, 1) > dt * 7) return; const w = inWorld(set, x + rr(-0.06, 0.06) * size, y, z + rr(-0.06, 0.06) * size); world.particles?.emit({ x: w.x, y: w.y, z: w.z, count: 1, colour: evil ? '#5d616e' : '#cdbfae', spread: 0.03, speed: 0.04, up: 0.3, size: 0.13 * size, grow: 2.2, life: 2.2, gravity: -0.06, drag: 0.4, soft: 1, glow: 0, alpha: 0.09 }); }

  function animal(beat, dt) {
    const o = beat.beast; beast.object.visible = !!o; if (!o) return;
    const grow = o.huge ? 0.62 : clamp(beastWay.grow, 0.14, o.near ? 0.2 : 0.34), size = 2 + 10 * grow, act = o.act; beastWay.size = size;
    const s = o.near ? 1 + (size - 3) * 0.12 : 1 + (size - 3.5) * 0.07; let x = o.x * s, z = o.z, y = beat.set === 'stairs' ? TOP : 0; if (beat.set === 'market') x += bendOf(z);
    if (beastWay.act !== act + shown) { beastWay.act = act + shown; beast.setGrowth(grow); beast.setAlignment(evil ? 0 : 0.95); beast.play(act === 'sleep' && !still ? 'sit' : act === 'sleep' ? 'sleep' : act); beastWay.lay = act === 'sleep'; }
    if (beastWay.lay && t > 5 && !still) { beastWay.lay = false; beast.play('sleep'); }
    const w = inWorld(beat.set, x, y, z); beast.object.position.copy(w); beast.object.rotation.set(0, o.yaw * PI / 180 + places[beat.set].yaw, 0, 'YXZ');
    if (o.look) { const to = target(beat.set, o.look, () => 0); look.set(...to); beast.lookAt(look); }
    // A still picture: the whole way into the pose at once, however long the frame takes, as soon as his model is there
    if (still && beastWay.calm !== beastWay.act && beast.loaded !== false) { beastWay.calm = beastWay.act; for (let i = 0; i < 12; i++) beast.update(0.4); }
    beast.update(still ? 0.0001 : dt);
  }

  /** One draw call for each part of a kind of house */
  function terraces() {
    const { homes, root: to } = sets.stairs, m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
    for (let k = 0; k < CITY.length; k++) { if (city & (1 << k) || !source.farReady(CITY[k][0], CITY[k][1], 0)) continue; city |= 1 << k; const model = source.far(CITY[k][0], CITY[k][1], 0); if (!model) continue; const mine = homes.filter((h) => h[4] % CITY.length === k);
      for (const { geometry, material } of model.parts) { const mesh = new T.InstancedMesh(geometry, material, mine.length); mine.forEach(([x, y, z, yaw], i) => mesh.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(up, yaw), one))); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.shared = true; to.add(mesh); } }
  }

  function town() {
    for (const h of houses) { if (h.g) continue; const m = source.ready(h.type, h.people, 0); if (!m) continue; h.g = group(m, !low); h.g.position.set(h.x, 0, h.z); h.g.rotation.y = h.yaw; sets.market.root.add(h.g); h.g.updateMatrixWorld(true);
      if (h === houses[0]) { const top = boxOf(m).max.y, d = topOf(m); inWorld('market', h.x + d[0] * cos(h.yaw) + d[2] * sin(h.yaw), d[1] ?? top, h.z - d[0] * sin(h.yaw) + d[2] * cos(h.yaw)); roof = [v.x, v.y, v.z, h.yaw + places.market.yaw]; } }
  }
  /** Where somebody can sit on a roof: the highest corner in the middle of the house */
  const topOf = (m) => { let best = [0, 0, 0]; for (const { geometry: { attributes: { position: p } } } of m.parts) for (let i = 0; i < p.count; i++) if (p.getY(i) > best[1] && Math.abs(p.getX(i)) < 1.4 && Math.abs(p.getZ(i)) < 1.4) best = [p.getX(i), p.getY(i), p.getZ(i)]; return best; };

  function fires(beat) { flames.begin(); for (const [x, y, z, k = 1] of sets[beat.set].fires ?? []) { const w = inWorld(beat.set, x, y, z); const s = k < 1 ? 0.12 : 1; flames.add(w.x, w.y, w.z, 0.72 * s, 0.34 * s, (x * 3.7 + z * 1.3) % 1, 1, 1); } flames.end(); }

  function shot(beat) {
    const narrow = camera.aspect < 1, plan = narrow && beat.tall ? { ...beat, cam: beat.tall } : beat, c = cameraAt(plan, t, still); inWorld(beat.set, c[0], c[1], c[2], eye); inWorld(beat.set, c[3], c[4], c[5], look);
    if (beat.shake && !still) { const d = t - beat.shake; if (d > 0 && d < 1.2) { const k = 0.05 * (1 - d / 1.2) ** 2; eye.y += k * sin(d * 38); look.y += k * sin(d * 31); } if (d > 0 && !shook) { shook = 1; const w = inWorld('stone', 2.8, 3, -4.2); world.particles?.emit({ x: w.x, y: w.y, z: w.z, count: 26, colour: '#cbb594', spread: 1.4, speed: 0.8, up: 0.3, size: 0.4, grow: 1.4, life: 2, gravity: 1.2, soft: 1, alpha: 0.35 }); } }
    // Moon and blue fire light each picture of the cold night a little, as on a stage: from the side of the camera and from behind
    if (rig.length) { const l = beat.cam[beat.cam.length - 1], d = Math.hypot(l[1] - l[4], l[2] - l[5], l[3] - l[6]), k = d / 6; inWorld(beat.set, l[4] - 3.2 * k, l[5] + 2.6 * k, l[6] + 3.6 * k, rig[0].position); rig[0].intensity = 26 * k * k * (beat.key ?? 1); inWorld(beat.set, l[4] + 3.4 * k, l[5] + 1.8 * k, l[6] - 1.6 * k, rig[1].position); rig[1].intensity = 34 * k * k * (beat.key ?? 1); }
    camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(look); camera.fov = lensFor(c[6], camera.aspect, beat.wide);
    // The plate at the bottom covers a part of the picture: its middle moves up
    const H = 1000, W = H * camera.aspect; camera.setViewOffset(W, H, 0, narrow ? 105 : 42, W, H); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }

  return {
    way, still, places, sets, players,
    get state() { return state; }, get shown() { return shown; }, get time() { return t; }, get dark() { return dark; }, beats: BEATS, get root() { return root; },
    /** Everything is ready while the game still goes on; the longest step so far in milliseconds */
    get idle() { return idle; }, stats,
    /** The end has come: from now on it is shown as soon as possible. */
    go() { waiting = false; began = null; last = performance.now(); },
    /** For pictures and tests: set the clock of the picture. */
    at(s) { t = s; },
    /** @param {number} dt seconds @param {string} line key of the line that is told, '' between and after them @param {boolean} [calm] while it is prepared: a scene is told and nobody plays */
    update(dt, line, calm = true) {
      if (gone || state === 'failed') return; const now = performance.now(), real = (now - last) / 1000, budget = clamp(real * 600, 10, 400); last = now; if (began === null) began = now; waited = (now - began) / 1000; /* the curtain keeps its time on a slow machine too */ const pace = max(min(dt, 0.1), min(real, 0.3)); dt = min(dt, 0.1); const next = beatOf(way, line || (state === 'on' && !line ? '' : lines[0]));
      if (!made) { try { made = advance(work, waiting ? ASIDE : budget, !waiting || calm); } catch (e) { console.warn('[ending] not staged:', e); state = 'failed'; return; } }
      if (waiting) { // the game goes on: one kind of work per picture
        if (!made) return; players.load(); if (sets.market || sets.stairs) source.work?.();
        if (!idle && players.idle()) { priming ??= prime(); idle = advance(priming, ASIDE); } return;
      }
      if (state === 'load') {
        const first = BEATS[next].cast?.map((c) => c.who) ?? [], share = players.load(first); if (sets.market || sets.stairs) source.work?.();
        if ((made && share >= 1 && waited > FIRST) || (made && waited > LATEST)) goal = 1;
        dark = clamp(dark + (goal ? pace / CURTAIN : 0)); if (dark >= 1) { open(); enter(next); key = next; goal = 0; prepare(); }
      } else {
        clock += still ? 0 : dt; common.uTime.value = still ? 3 : clock; common.uDay.value = world.daylight ?? 1; players.load(); if (sets.market || sets.stairs) source.work?.(); if (sets.market) town(); if (sets.stairs) terraces();
        if (next !== shown && BEATS[next] !== BEATS[shown]) { if (key !== next) { key = next; goal = 1; } }
        const quick = key !== shown && BEATS[key].set === BEATS[shown].set ? 0.22 : CURTAIN;
        dark = clamp(dark + (goal ? pace / quick : -pace / (quick * 1.3)) * (still ? 4 : 1)); if (warming) dark = 1; if (goal && dark >= 1) { const other = BEATS[key].set !== BEATS[shown].set; enter(key); goal = 0; if (other) prepare(); }
        t += dt; held = null; const beat = BEATS[shown]; shot(beat); people(beat, dt); handsOf.update(beat.hands ?? [], still ? 9 : t, dt, still, beat.set === 'stairs'); setHands(beat); props(beat, dt); animal(beat, dt); fires(beat);
        if (way === 'n' && beat.beat && !still && t % COUNT > COUNT * 0.62 && t % COUNT < COUNT * 0.66 && puff !== Math.floor(t / COUNT)) { puff = Math.floor(t / COUNT); const w = inWorld('stone', 0, 0.3, -4.3); world.particles?.emit({ x: w.x, y: w.y, z: w.z, count: 18, colour: '#cdb795', spread: 2.6, speed: 0.4, up: 0.4, size: 0.4, grow: 1.5, life: 2.2, gravity: 0.2, soft: 1, alpha: 0.28 }); }
      }
      veil.visible = dark > 0; veil.material.uniforms.uK.value = dark * dark * (3 - 2 * dark);
    },
    dispose() {
      if (gone) return; gone = true; if (state === 'on') { tread(false); world.stage(null); } camera.clearViewOffset(); camera.fov = 40; camera.updateProjectionMatrix();
      players.dispose(); handsOf?.dispose(); beast?.dispose(); flames.dispose?.(); const keep = new Set(houses.flatMap((h) => (h.g ? h.g.children.map((m) => m.geometry) : [])).concat(boats?.flatMap((b) => b.g.children.map((m) => m.geometry)) ?? []));
      for (const s of Object.values(sets)) s.root.traverse((o) => { if (o.geometry && !o.userData.shared && !keep.has(o.geometry)) o.geometry.dispose(); }); for (const c of clean) c.dispose(); veil.geometry.dispose(); veil.material.dispose(); veil.removeFromParent(); root.removeFromParent();
    },
  };
  /** Hands live in the space of the set. */
  function setHands(beat) { const g = sets[beat.set].root; for (const { group: h } of handsOf.all.values()) if (h.visible) { h.position.applyMatrix4(g.matrixWorld); h.quaternion.premultiply(g.quaternion); } }
}
