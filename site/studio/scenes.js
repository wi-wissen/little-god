// Pictures out of the running game, for npm run site:pictures. Loaded into the page of the game; the loop of the game is stopped and every
// picture is drawn by hand, so that good and evil show the same second from the same place.

import * as T from 'three';
import { LENS } from '/src/render/models/folk/animals/crowd.js';
import { LIMITS, RANGE } from '/src/render/near/levels.js';
import { CHARGE } from '/src/sim/data/wonders.js';
import { LIGHT } from '/src/render/views/buildings.js';
import { act } from './acts.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), V = (p) => new T.Vector3(...p), DAY = 4800;
/** The town of the player or the largest of a people, metres */
const town = (g, people) => { const all = [...g.sim.all('town')], size = (e) => g.sim.list('building').filter((b) => b.town === e.id).length, t = (people && all.filter((e) => e.people === people).sort((a, b) => size(b) - size(a))[0]) || (all.find((e) => e.god === g.god) ?? all[0]); return t ? { x: t.x / 1000, z: t.z / 1000 } : { x: 256, z: 256 }; };
/** Where most people stand together outside, metres; `n`: the n-th such place, 30 m apart */
function crowd(g, n) {
  const out = g.sim.list('person').filter((p) => !p.door && !p.held && p.job !== 'soldier').map((p) => ({ x: p.x / 1000, z: p.z / 1000 })), found = [];
  const near = (p) => out.reduce((s, q) => s + Math.max(0, 7 - Math.hypot(p.x - q.x, p.z - q.z)), 0);
  for (const p of out.map((q) => ({ ...q, k: near(q) })).sort((a, b) => b.k - a.k)) if (found.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 30)) found.push(p);
  return found[Math.min(n, found.length - 1)] ?? town(g);
}
/** A picture has time: many more detailed people and animals than the game keeps at once, and from farther away. Whoever stands closer than SHARP metres (at 40° field of view) must be one */
const SHARP = 20;
export function lens(near) {
  LIGHT.high = [420, 400]; // houses with all their windows, however far the lens reaches
  LENS.reach = 2.4; Object.assign(LIMITS.high, { near: 24, close: 4, loaded: 90, persons: 60, arms: 16, ranks: 60 }); Object.assign(RANGE, { near: 9, middle: SHARP + 4, load: SHARP + 14 });
  if (near) Object.assign(near.stats.places, { most: LIMITS.high.loaded, persons: LIMITS.high.persons });
}
const height = (g, x, z) => g.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;

/**
 * One building alone on a meadow, for the handbook, with a few people at its door as a measure. Replaces what stood there before.
 * @param {any} o build: type, people: whose style, storeys, ring: [type, x, z, turn][] what belongs to it (walls beside a gate), men: how many people
 */
async function exhibit(g, { build, charge = 0.67, people = 'lindra', storeys, ring = [], men = 3 }) {
  const [{ addBuilding, addPerson }, { BUILDINGS }, { M }] = await Promise.all(['/src/sim/town.js', '/src/sim/data/buildings.js', '/src/sim/fixed.js'].map((f) => import(f)));
  const { sim } = g, x = 256 * M, z = 256 * M, { w, d, h } = BUILDINGS[build];
  for (const kind of ['building', 'person', 'tree', 'rock']) for (const e of [...sim.all(kind)]) if (kind === 'building' || kind === 'person' || Math.hypot(e.x - x, e.z - z) < (w + d) / 2 + 14 * M) sim.remove(e);
  for (const t of [...sim.all('town')]) sim.remove(t);
  const town = sim.add({ kind: 'town', god: g.god, people, name: 'Lindra' /* stands on the fountain, the same in both languages */, x, z, stock: { food: 0, wood: 0, ore: 0 }, mood: 60, hungry: 0 });
  addBuilding(sim, town, build, x, z, 0, { variant: 1, ...(build === 'worldtree' ? { charge: Math.round(CHARGE.need * charge) } : {}), ...(build === 'field' ? { ripe: 800, w: 16 * M, d: 12 * M } : {}), ...(storeys ? { storeys } : {}) });
  for (const [type, X, Z, turn] of ring) addBuilding(sim, town, type, x + X * M, z + Z * M, turn, { variant: 1 });
  // they stand where the camera sees them, a little apart, each turned its own way
  for (let i = 0; i < men; i++) addPerson(sim, town, x + Math.round(w * 0.24) + (i * 1.35 - 0.4) * M, z + d / 2 + (2.2 + (i % 2) * 0.9) * M, { sex: i % 2, rot: [300, 3500, 3900, 200][i] });
  return { w: w / M, d: d / M, h: (h / M) * (storeys ? Math.max(1, storeys * 0.8) : 1) };
}

/**
 * @param {any} s good 0 … 1, day 0 … 1, ticks: let the land live first, from and to [x, up, z]: metres from the middle of the town (or `at`, or the door of the building `near`), up above the
 * ground; crowd: n, place where people stand together instead of the town; fov, size [w, h], cut: without the sky on transparent ground, creature: keep it in the picture, effect { key, at, ticks } of render/effects/demo.js
 * @returns {Promise<string[]>} data urls; two for `cut`: on black and on white, from which the script takes the transparency
 */
/** A posed picture shows the land alone: no village scenes, no marks of quests, finds, work and disciples */
function hush(world) {
  world.scene.traverse((o) => { if (o.isSprite) o.visible = false; }); // numbers over the flags of platoons
  for (const { stats: q } of world.views) { if (q?.near?.stage) q.near.stage.names = []; if (q?.badges) q.badges.add = () => {}; if (q?.medals) q.medals.add = () => {}; if (q?.aura) q.aura.add = () => {}; if (q?.tale) q.tale.story = () => {}; if (q?.marks?.isInstancedMesh) q.marks.material.visible = false; /* the stars of a platoon */ if (q?.beasts && q.recs) { /* finds do not glint */ for (const r of q.recs.values()) r.glint = 1e9; q.recs.set = function (id, r) { return Map.prototype.set.call(this, id, r.glint === undefined ? r : Object.assign(r, { glint: 1e9 })); }; } if (q?.marks && q.beams) q.marks.values = () => [][Symbol.iterator](); }
}
export async function shoot(s) {
  const g = window.game, { world, hud } = g; let { sim } = g; g.loop = () => {}; cancelAnimationFrame(g.raf);
  const people = world.views.find((v) => v.stats?.near)?.stats.near; lens(people);
  hud.paused = true; hud.dialog = null; g.tools.stop(); world.hand.visible = false; world.quiet = true;
  // a posed moment of a land (beach.js and the others)
  let staged = null; if (s.stage) { staged = await (await import('/site/studio/stage.js')).pose(g, s.land, s.stage, s.good); ({ sim } = g); s = { ticks: 0, ...staged, ...s, creature: true }; }
  hush(world);
  if (s.build) {
    const { w, d, h } = await exhibit(g, s), size = Math.max(Math.hypot(w, d) * 0.62, h * 1.05, 2.6), far = size * (s.far ?? 3.1), turn = s.turn ?? 0.55;
    s = { ticks: 0, day: 0.3, fov: 30, at: [256, 256], from: [Math.sin(turn) * far, size * 0.62 + h * 0.2 + 1, Math.cos(turn) * far], to: [0, h * 0.42, 0], ...s };
  }
  if (s.stage || s.act) { for (const { stats: q } of world.views) if (q?.attached && q.recs) for (const r of q.recs.values()) r.shown = -1; } // they have the size of this moment at once
  if (!s.stage) for (const e of [...sim.all('group')]) { for (const id of e.people) sim.remove(sim.get(id)); sim.remove(e); } // the flag of the picture before
  const align = Math.round((s.good - 0.5) * 2000), door = s.near && sim.list('building').find((b) => b.type === s.near), mid0 = door ? { x: door.x / 1000, z: (door.z + door.d / 2) / 1000 } : s.at ? { x: s.at[0], z: s.at[1] } : town(g, s.people);
  if (s.named) for (const t of sim.all('town')) t.name = s.named; // what stands on its fountain: a name that is the same in both languages
  for (const god of sim.gods) god.alignment = align;
  while (!s.stage && (g.lived ??= 0) < (s.ticks ?? 60)) { sim.step(); world.stepped(); g.lived++; }
  const tick = Math.round((s.day ?? 0.3) * DAY); sim.tick += (((tick - sim.tick) % DAY) + DAY) % DAY;
  for (const c of sim.all('creature')) { c.align = align; Object.defineProperty(c, 'thought', { configurable: true, get: () => '', set() {} }); /* no bubble over its head */ if (!s.creature) sim.move(c, 4000, 4000); }
  world.setSim(sim); world.align.update(sim, 0, true);
  const mid = s.crowd === undefined ? mid0 : crowd(g, s.crowd);
  if (s.act) { const { x = mid.x, z = mid.z } = await act({ g, sim, world, mid, align, o: s }); Object.assign(mid, { x, z }); world.setSim(sim); if (s.act === 'battle') sim.tick += (((tick - sim.tick) % DAY) + DAY) % DAY; }
  const [w, h] = s.size, cam = world.camera, place = ([x, up, z]) => { const X = mid.x + x, Z = mid.z + z; return V([X, Math.max(0, height(g, X, Z)) + up, Z]); };
  if (staged) Object.assign(world.hand, { holding: 0, turn: 0, big: 1 }, staged.hand);
  const small = 4; // while things load the picture may be small, that is many times faster
  world.quality.maxPixelRatio = 1; world.resize(w / small, h / small); cam.fov = s.fov ?? 36; cam.position.copy(place(s.from)); cam.lookAt(place(s.to)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  if (s.effect) {
    const at = await g.demo(s.effect.key, { alignment: align, x: Math.round((mid.x + s.effect.at[0]) * 1000), z: Math.round((mid.z + s.effect.at[1]) * 1000) });
    for (let i = 0; i < (s.effect.ticks ?? at.wait); i++) { sim.step(); world.stepped(); if (i % 12 === 0) world.frame(1, 1); }
  }
  if (s.effect?.key === 'group') for (const e of sim.all('group')) e.people.forEach((id, i) => { const p = sim.get(id); Object.assign(p, { path: null, act: 'wait', anim: i === 1 ? 'wave' : 'stand', rot: [500, 250, 0, 3800][i % 4], until: sim.tick + 9000 }); sim.move(p, e.x + Math.round((i - 0.8) * 1500), e.z + [900, 300, 400, 1100][i % 4]); }); // they look at whoever looks at them
  for (let i = 0; i < (staged?.steps ?? 0); i++) { sim.step(); world.stepped(); if (i % 12 === 0) world.frame(1, 1); }
  staged?.after?.();
  // figures, houses and pictures load over several frames
  for (let i = 0; i < (s.frames ?? 16); i++) { world.frame(i < 3 ? 0.5 : 0.1, 1); await wait(i < 9 ? 400 : 60); }
  // people close by are made in steps. A still picture may wait: far more of the loading at once than the game allows itself in a frame
  const steps = people?.stats.steps, least = s.stage ? 12 : 20, light = () => people?.stats.light(SHARP) ?? [];
  for (let i = 0, still = 0; i < 700 && (i < least || steps?.jobs.length || (light().length && still < 60)); i++) {
    world.frame(0.05, 1); await wait(30); still = steps?.jobs.length ? 0 : still + 1;
    for (let k = 0; k < 6 && steps?.jobs.length; k++) { steps.run(1500); await wait(20); }
  }
  const houses = world.views.find((v) => v.stats?.waiting !== undefined && v.stats.recs)?.stats;
  for (let i = 0; i < 900 && (i < 4 || houses?.waiting); i++) { world.frame(0.05, 1); await wait(40); }
  // creatures only move while the clock of the land runs (views/creatures.js)
  for (let t = staged?.wait ?? s.wait ?? 0; t > 0; t -= 0.1) { sim.tick++; if (staged?.move) { staged.move(); world.stepped(); } world.lay(0.1, 1); }
  if (small > 1) { world.resize(w, h); for (let i = 0; i < 4; i++) { world.frame(0.05, 1); await wait(30); } }
  // what lasts only for a blink comes last
  for (let i = 0; i < (s.effect?.late ?? 0); i++) { sim.step(); world.stepped(); world.frame(0.04, 1); }
  const { renderer: R, scene } = world, url = () => { R.render(scene, cam); return R.domElement.toDataURL('image/png'); };
  const left = light(); if (left.length) throw new Error(`${left.length} light figures close by: ${left.slice(0, 6).map((p) => `${p.type} ${p.person} ${p.act} ${p.gap.toFixed(1)} m`).join(', ')}`);
  // as the player sees it, with the finish of the picture
  if (!s.cut) { world.frame(0, 1); return [R.domElement.toDataURL('image/png')]; }
  const far = []; scene.traverse((o) => { if (o.isMesh && o.visible && o.material.side === T.BackSide && !o.material.depthWrite) far.push(o); /* the dome of the sky */ }); for (const o of far) o.visible = false;
  const old = scene.background, out = ['#000', '#fff'].map((c) => { scene.background = new T.Color(c); return url(); });
  scene.background = old; for (const o of far) o.visible = true; return out;
}
