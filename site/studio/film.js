// Stills and films out of the running game for the home page: like scenes.js, but with an own creature and an own hand of the god, placed like actors.
// Loaded into the page of the game. take(spec) puts everything in its place, frame(k) draws one picture of a film (k 0 … 1).

import * as T from 'three';
import { lens } from './scenes.js';
import { createCreature } from '../../src/render/models/creature/index.js';
import { playerSkin } from '../../src/render/models/playerSkin.js';
import { createHand } from '../../src/render/models/hand.js';
import { createHands } from '../../src/render/ending/hands.js';
import { doing } from '../../src/render/models/folk/scene/doing.js';
import { loadHuman, stand } from '../../src/render/models/folk/scene/human.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms)), DAY = 4800, made = new Map();
const once = async (key, make) => { if (!made.has(key)) made.set(key, await make()); return made.get(key); };
const mix = (a, b, k) => a.map((n, i) => n + (b[i] - n) * k), soft = (k) => k * k * (3 - 2 * k);
let now = null;

const height = (g, x, z) => g.sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000;
const town = (g) => { const all = [...g.sim.all('town')], t = all.find((e) => e.god === g.god) ?? all[0]; return t ? [t.x / 1000, t.z / 1000] : [256, 256]; };

/**
 * Places are [x, up, z] in metres from `at` (default: middle of the town; rel: so far from there), up above the ground.
 * hands: see crowd(); beasts may have growTo and atEnd, the land and all beasts goodTo (at the end of the film)
 * @param {any} s good 0 … 1 (soul: the same, without a new page), day 0 … 1, dayTo, weather [kind, strength], ticks the land lives first, from, to, fromEnd, toEnd, fov, size, still (no people), noAnimals, without [kinds of buildings that are not there, for good: give such shots ticks of their own]
 *   beasts [{ kind, grow, at, turn, act, after: seconds into the film, time, look }], folk [{ id, at, turn, act, look, time, mood }], hand { at, pose, turn: [x, y, z], scale, atEnd, light: size of the light in which the arm ends, behind: that light stands behind it }, level: up is measured from the ground at `at`, effect { key, at, ticks }, strikes, stars: how bright they are, 0 … 1 (words stand between them), calm: no ash and sparks in the air, arc: metres the camera flies higher on the way, warm rounds before the first picture, crop
 */
export async function take(s) {
  if (s.soul !== undefined) s = { ...s, good: s.soul };
  const g = window.game, { world, sim, hud } = g; g.loop = () => {}; cancelAnimationFrame(g.raf);
  hud.paused = true; hud.dialog = null; g.tools.stop(); world.hand.visible = false; world.quiet = true;
  const align = Math.round((s.good - 0.5) * 2000), t = town(g), at = s.at ?? (s.rel ? [t[0] + s.rel[0], t[1] + s.rel[1]] : t);
  for (const god of sim.gods) god.alignment = align;
  while ((g.lived ??= 0) < (s.ticks ?? 60)) { sim.step(); world.stepped(); g.lived++; }
  const tick = Math.round((s.day ?? 0.3) * DAY); sim.tick += (((tick - sim.tick) % DAY) + DAY) % DAY;
  { const o = world.scene.getObjectByName('critters'); if (o) o.visible = !s.noAnimals; } if (s.noAnimals) for (const a of [...sim.all('animal')]) sim.remove(a);
  if (s.without) for (const b of [...sim.all('building')]) if (s.without.includes(b.type)) sim.remove(b);
  if (s.weather) Object.assign(sim.sys.weather, { kind: s.weather[0], strength: s.weather[1], top: s.weather[1], since: 0, until: 1e9, wind: { dir: 700, speed: s.weather[2] ?? 4000 } });
  for (const c of sim.all('creature')) { c.align = align; Object.defineProperty(c, 'thought', { get: () => '', set() {}, configurable: true, enumerable: true }); /* no bubble over the hills, however long the film */ sim.move(c, 4000, 4000); }
  world.setSim(sim); world.align.update(sim, 0, true);
  for (let i = 0; i < (s.after ?? 0); i++) { sim.step(); world.stepped(); } // the land lives on at that hour: people go home, lamps are lit
  // lamps: how bright the lamps and windows are, whatever the hour
  let real = 1; Object.defineProperty(world, 'daylight', { configurable: true, get: () => (now?.s.lamps === undefined ? real : 1 - now.s.lamps), set: (v) => { real = v; } });
  const [w, h] = s.size, cam = world.camera, place = ([x, up, z]) => { const X = at[0] + x, Z = at[1] + z; return new T.Vector3(X, (s.level ? Math.max(0, height(g, ...at)) : Math.max(0, height(g, X, Z))) + up, Z); };
  world.quality.maxPixelRatio = 1; world.resize(Math.round(w / 6), Math.round(h / 6)); // everything loads with small pictures, that is much faster in software
  for (const [k, o] of made) if (k !== 'hands') o.object.visible = false; else for (const q of o.all.values()) q.group.visible = false;
  const beasts = await Promise.all((s.beasts ?? []).map(async (b, i) => {
    const c = await once(`${b.kind}${i}`, async () => { const it = createCreature(b.kind, { quality: 'high' }); await it.ready; world.scene.add(it.object); return it; });
    c.object.visible = true; c.setGrowth(b.grow); c.setAlignment(b.good ?? s.good); c.object.position.copy(place(b.at)); c.object.rotation.y = b.turn ?? 0; c.object.updateMatrixWorld(true);
    c.lookAt(b.look ? place(b.look) : place(s.from)); c.play('idle'); for (let j = 0; j < 40; j++) c.update(0.1); c.setPetted?.(!!b.petted); if (b.act && b.after === undefined) c.play(b.act); for (let t = 0; t < (b.time ?? 1); t += 0.05) c.update(0.05);
    return { c, b };
  }));
  // `can`: a watering can hangs from what the first beast holds things with, so many times its height; off: metres beside it, turn, tip: how it hangs there
  if (s.can) { const o = await once('can', async () => { const it = (await import('./can.js')).wateringCan(); world.scene.add(it.object); return it; }), { c } = beasts[0]; o.object.visible = true; o.object.scale.setScalar(s.can.size * c.height); c.object.updateMatrixWorld(true); c.grip(o.object.position).add(new T.Vector3(...(s.can.off ?? [0, 0, 0]))); o.object.rotation.set(0, s.can.turn ?? 0, s.can.tip ?? 0, 'YXZ'); }
  const folk = await Promise.all((s.folk ?? []).map(async (f, i) => { const p = await once(`${f.id}${i}`, async () => { const it = await loadHuman(f.id); world.scene.add(it.object); it.object.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); return it; }); p.object.visible = true; p.setAlignment(f.good ?? s.good); return { p, f, t: f.time ?? 1 }; }));
  let hand = null;
  if (s.hand) { hand = await once('hand', async () => { const it = createHand(playerSkin); world.scene.add(it.object); return it; }); hand.object.visible = true; hand.setAlignment(s.hand.good ?? s.good); hand.look.update(s.hand.good ?? s.good); hand.object.traverse((o) => { if (o.isPoints) o.visible = false; }); hand.object.scale.setScalar(s.hand.scale ?? 1); hand.object.rotation.set(...(s.hand.turn ?? [0, 0, 0]), 'YXZ'); hand.setPose(s.hand.pose ?? 'open'); for (let i = 0; i < 120; i++) hand.update(1 / 60); (await once('light', async () => { const it = light(); hand.object.add(it); return { object: it }; })).object.visible = true; { const { object } = made.get('light'); object.scale.setScalar((s.hand.light ?? 4.6) * 0.4); object.material.depthTest = !!s.hand.behind; } }
  if (s.hands) await crowd(s, world, place);
  now = { g, s, cam, place, beasts, folk, hand, steps: 0, t: 0 };
  view(0); live(0);
  if (s.effect) {
    const e = await g.demo(s.effect.key, { alignment: align, x: Math.round((at[0] + s.effect.at[0]) * 1000), z: Math.round((at[1] + s.effect.at[1]) * 1000) });
    for (let i = 0; i < (s.effect.ticks ?? e.wait); i++) { sim.step(); world.stepped(); if (i % 12 === 0) world.frame(0.5, 1); }
  }
  const people = world.views.find((v) => v.stats?.near)?.stats.near, houses = world.views.find((v) => v.stats?.waiting !== undefined && v.stats.recs)?.stats; lens(people);
  for (let i = 0; i < (s.warm ?? 16); i++) { world.frame(i < 3 ? 0.5 : 0.1, 1); await wait(i < 9 ? 400 : 60); }
  const near = world.views.find((v) => v.stats?.near)?.stats.near; for (let i = 0; i < 300 && (i < 10 || near?.stats.steps.jobs.length); i++) { world.frame(0.03, 1); await wait(20); }
  if (s.stars !== undefined) world.scene.traverse((o) => { const m = o.material; if (m?.fragmentShader?.includes('* stars * twinkle')) { m.fragmentShader = m.fragmentShader.replace('* stars * twinkle', `* stars * twinkle * ${s.stars.toFixed(2)}`); m.needsUpdate = true; } });
  // lightning lasts for a moment only, so it strikes right before the picture: strikes [[x, z]] out of the sky
  for (const [i, [x, z]] of (s.strikes ?? []).entries()) { const X = (at[0] + x) * 1000, Z = (at[1] + z) * 1000, near = [...sim.all('building')].sort((a, b) => Math.hypot(a.x - X, a.z - Z) - Math.hypot(b.x - X, b.z - Z))[0]; for (const v of world.views) v.event?.({ type: 'strike', id: 7 + i * 13, god: g.god, n: 0, x: X, z: Z, fromX: X, fromZ: Z, target: near.id }); }
  for (let i = 0; i < 900 && (i < 4 || houses?.waiting); i++) { world.frame(0.03, 1); await wait(40); }
  world.resize(w, h); view(0); for (let i = 0; i < 2; i++) world.frame(0.03, 1);
  return shot();
}
/** The arm of the god is not cut off, it goes out into light */
function light() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); for (const [at, a] of [[0, 1], [0.38, 0.96], [0.6, 0.5], [0.8, 0.14], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const it = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), color: '#fff1d6', depthWrite: false, depthTest: false, toneMapped: false, fog: false })); it.position.set(0, 0.1, -2.1); it.scale.setScalar(4.6); it.renderOrder = 2000; return it;
}
/** Hands of several gods, each with the skin and the sleeve of the game: hands [{ god: own | hromm | ioshi | tezca, at, turn, scale, pose }] */
async function crowd(s, world, place) {
  const h = await once('hands', async () => {
    const it = createHands(world.scene, null, s.good);
    it.object = world.scene;
    while (!it.make(s.hands.map((q) => q.god)));
    // Match the player's in-game glove. Other gods keep their own hands and sleeves.
    const own = it.all.get('own');
    if (own) {
      own.group.remove(own.model.object); own.model.dispose();
      own.model = createHand(playerSkin); own.group.add(own.model.object);
      own.model.setAlignment(s.good); own.model.look.update(s.good);
    }
    return it;
  });
  for (const q of s.hands) { const { group, model } = h.all.get(q.god); group.visible = true; group.traverse((o) => { if (o.isPoints) o.visible = false; }); group.scale.setScalar(q.scale ?? 1); group.position.copy(place(q.at)); group.rotation.set(...(q.turn ?? [0, 0, 0]), 'YXZ'); model.setPose(q.pose ?? 'open'); for (let i = 0; i < 120; i++) model.update(1 / 60); }
}
function view(k) {
  const { s, cam, place, hand, beasts } = now, e = s.linear ? k : soft(k);
  cam.fov = s.fovEnd ? s.fov + (s.fovEnd - s.fov) * e : s.fov ?? 36; cam.position.copy(place(s.fromEnd ? mix(s.from, s.fromEnd, e) : s.from)); if (s.arc) cam.position.y += Math.sin(e * Math.PI) * s.arc; /* over whatever grows on the way */ cam.lookAt(place(s.toEnd ? mix(s.to, s.toEnd, e) : s.to)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  for (const { c, b } of beasts) { if (b.growTo !== undefined) c.setGrowth(b.grow + (b.growTo - b.grow) * e); if (b.atEnd) c.object.position.copy(place(mix(b.at, b.atEnd, e))); } // they grow while the camera steps back
  if (s.goodTo !== undefined && k > 0) { const a = s.good + (s.goodTo - s.good) * e; for (const { c } of beasts) c.setAlignment(a); for (const god of now.g.sim.gods) god.alignment = Math.round((a - 0.5) * 2000); now.g.world.align.update(now.g.sim, 0, true); } // the soul turns
  if (hand) hand.object.position.copy(place(s.hand.atEnd ? mix(s.hand.at, s.hand.atEnd, e) : s.hand.at));
}
/** The own people: what they do follows from the time alone. Hands are given in the world, so first the pose, then the place */
function live(dt) {
  const { folk, place, s } = now;
  for (const q of folk) { const { p, f } = q; q.t += dt; const at = place(f.at), eye = f.look ? place(f.look).sub(at).applyAxisAngle(new T.Vector3(0, 1, 0), -(f.turn ?? 0)) : new T.Vector3(0, p.height * 0.9, 4); p.object.position.set(0, 0, 0); p.object.rotation.set(0, 0, 0); p.pose(q.t, { look: eye, ...(f.act ? doing(f.act, p, q.t, (f.good ?? s.good) > 0.5) : stand(f.id, p, f.good ?? s.good)), look: eye, ...(f.mood ? { mood: f.mood } : {}) }); p.object.position.copy(at); p.object.rotation.set(f.tip ?? 0, f.turn ?? 0, 0, 'YXZ'); }
}
function shot() { const { world } = now.g; if (now.s.calm) world.scene.traverse((o) => { const m = /** @type {any} */ (o); if (m.isPoints || m.geometry?.attributes?.iFlake) o.visible = false; }); if (world.finish) world.finish.render(now.cam, world); else world.renderer.render(world.scene, now.cam); /* with the finish of the game: without it everything see-through is black */ return world.renderer.domElement.toDataURL('image/jpeg', 0.95); }
/** The same moment once more with more points, for a still picture on a large monitor */
export function large([w, h], [W, H]) { const { world } = now.g; world.resize(w, h); now.cam.aspect = w / h; view(now.k ?? 0); const url = shot(); world.resize(W, H); return url; }
/** Next picture of a film: 1 / fps later. `step`: the land goes on living */
export function frame(k, dt = 1 / 24, step = true) {
  const { g, beasts, hand } = now, { world, sim } = g; now.k = k; view(k);
  now.steps += dt * 10; while (step && now.steps >= 1) { sim.step(); world.stepped(); now.steps -= 1; }
  now.t += dt; for (const { c, b } of beasts) { if (b.after <= now.t && b.after > now.t - dt) c.play(b.act); c.update(dt); } live(dt); hand?.update(dt); if (now.s.dayTo) { const to = Math.round((now.s.day + (now.s.dayTo - now.s.day) * soft(k)) * DAY), ahead = (to - (sim.tick % DAY) + DAY) % DAY; if (ahead < DAY / 2) sim.tick += ahead; } world.lay(dt, step ? now.steps : 1); view(k); return shot();
}
