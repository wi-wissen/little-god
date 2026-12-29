// Flaum and Ruß. Whoever helps with the creature (creature.helper: flaum, russ or both) sits at its shoulder; there is only one of each, so for a word to the player
// they leave it and come to the hand. There they hang right in front of the camera, so that
// nothing covers them, and they are no entities: the hand reaches through them. What they do: near/advisorActs.js, how they look: models/advisors.js.

import * as T from 'three';
import { voice } from '../../game/voice.js';
import { sizeOf, surfaceAt } from '../../game/pick.js';
import { load } from '../models/folk/scene/pack.js';
import { texture } from '../models/folk/scene/stuff.js';
import { actor } from '../models/folk/scene/acting.js';
import { advisorInSteps, createDust } from '../models/advisors.js';
import { bitmap } from '../near/figures.js';
import { ADVISORS, NEARER, REMARK, SHOULDER, TIMES, drift, facing, gazeOf, helperTall, helpersOf, keepOff, legsOf, placesFor, posture, quarrel, seatOf, stanceOf, strips, tall, turnTo } from '../near/advisorActs.js';
import { selfOf } from '../effects/shared.js';
import { clamp, lerp, ss } from '../kit/random.js';
import { handScale } from './hand.js';

/** Seconds the lips move for one line */
const TALK = 6;
/** Metres from which a helper beside the creature is too small to be worth drawing */
const FAR = 95;
/** Milliseconds per picture for building them */
const WORK = 4;
/** Panel with the talk; only its place is read */
const PANEL = '.dialogue, .scene-bar', LOOK = 0.4;
/** Width of the painted pictures on the lowest quality (files `-1`, made by scripts/people/small-advisors.py): a quarter of the points. Together they take 65 MB on the graphics card otherwise */
const SMALL = { skin: 768, hair: 768, loops: 768, dress: 480, folds: 256 }, small = new Map();
function halved(name, k, colour) {
  if (typeof createImageBitmap === 'undefined') return texture(name, colour);
  let t = small.get(name);
  if (!t) {
    small.set(name, t = new T.Texture()); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (colour) t.colorSpace = T.SRGBColorSpace;
    t.flipY = false; // the browser has turned it over already
    bitmap(`${name}-1`, SMALL[k]).then((image) => { t.image = image; t.needsUpdate = true; }, (e) => { console.warn(`advisors: ${e.message}`); });
  }
  return t;
}
/** Painted pictures of a figure; the name leads out of the folder of the people */
const picturesOf = (name, light) => Object.fromEntries(['skin', 'folds', 'hair', 'loops', 'dress'].map((k) => [k, (light ? halved : (n, _k, c) => texture(n, c))(`../advisors/${name}-${k}`, k, k !== 'folds')]));

export function createAdvisors(ctx) {
  const root = new T.Group(), figures = new Map(), at = new T.Vector3(), aim = new T.Vector3(), way = new T.Vector3(), size2 = new T.Vector2(), still = ctx.quality?.tier === 'low';
  let state = 'none', parts = null, gone = false, time = 0, since = 0, rest = 0, who = '', line = null, remark = null, both = 0, box = null, looked = 0, steps = null, todo = [], waited = 0;
  const sent = new Set();
  root.visible = false; root.name = 'advisors'; ctx.scene.add(root);

  /** Files first, then one figure per picture, so that no picture has to wait for both. */
  function prepare() {
    if (state === 'none') { state = 'loading'; Promise.all(ADVISORS.map((n) => load(`advisor-${n}${still ? '-1' : ''}`))).then((l) => { if (!gone) { parts = l; state = l.every(Boolean) ? 'building' : 'failed'; } }); return false; }
    if (state === 'drawing') draw(); if (state !== 'building') return state === 'ready';
    const name = ADVISORS[figures.size], start = performance.now(); steps ??= advisorInSteps(name, /** @type {any} */ (parts[figures.size]), picturesOf(name, still), { light: still });
    let made = steps.next(); while (!made.done && performance.now() - start < WORK) made = steps.next(); if (!made.done) return false; steps = null;
    const model = made.value, dust = still ? null : createDust(name), cushion = still || name !== 'flaum' ? null : createDust(name, true);
    if (dust) model.object.add(dust.object); if (cushion) model.object.add(cushion.object); model.object.traverse((o) => { o.renderOrder = 9; }); root.add(model.object);
    figures.set(name, { model, dust, cushion, act: actor(name === 'flaum' ? 3 : 8), posture: posture(name), shown: 0, at: 'hand', seat: new T.Vector3(NaN, 0, 0), x: NaN, y: 0, vx: 0, vy: 0, look: [0, 0], turn: 0, near: 0 });
    if (figures.size === ADVISORS.length) { parts = null; warm(); }
    return false;
  }

  /**
   * Shaders, pictures and shapes reach the graphics card before the first word, one per picture: every mesh is drawn once, fully transparent.
   * Stands for its own state, so that nobody hovers meanwhile.
   */
  function warm() {
    const { renderer: R } = ctx, go = () => { if (state === 'warming') { state = 'drawing'; todo = [...figures.values()].flatMap((f) => [...f.model.meshes, ...(f.dust ? [f.dust.object] : [])]); } };
    state = 'warming'; if (R?.compileAsync) R.compileAsync(root, ctx.camera, ctx.scene).then(go, go); else state = 'ready';
  }
  function draw() {
    // a picture that never comes holds nobody up for long
    const skins = ADVISORS.flatMap((n) => Object.values(picturesOf(n, still))); if (skins.some((t) => !t.image?.width) && waited++ < 300) return;
    const late = skins.find((t) => !sent.has(t) && t.image?.width); if (late) { sent.add(late); ctx.renderer.initTexture(late); return; }
    const all = [...figures.values()], now = todo.shift(); root.visible = !!now;
    for (const f of all) { f.model.uniforms.uShown.value = 0; if (f.dust) f.dust.uniforms.uShown.value = 0; for (const m of [...f.model.meshes, ...(f.dust ? [f.dust.object] : [])]) m.visible = !now || m === now; }
    if (!now) state = 'ready';
  }

  /** The hand on the screen in pixels, with the room it and the thing below it need. */
  function handOn(w, h, sim) {
    const { hand, camera } = ctx; if (!hand.visible) return { x: w / 2, y: h * 0.4, r: Math.min(w, h) * 0.24 };
    const p = hand.at ?? hand, far = at.set(p.x, p.y, p.z).distanceTo(camera.position), px = h / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(1, far)); let r = handScale(far) * 2, up = 0;
    const under = (e) => { const s = sizeOf(e), d = Math.hypot(e.x / 1000 - p.x, e.z / 1000 - p.z); if (d <= s.r + 0.5) { r = Math.max(r, s.r + d); up = Math.max(up, s.h / 2); } };
    if (hand.holding) { const e = sim.get(hand.holding); if (e) r = Math.max(r, sizeOf(e).r); }
    for (const e of sim.near(Math.round(p.x * 1000), Math.round(p.z * 1000), 9000)) under(e);
    at.y = Math.max(p.y, surfaceAt(sim.terrain, p.x, p.z) + up); at.project(camera);
    return at.z > 1 ? { x: w / 2, y: h * 0.4, r: h * 0.2 } : { x: (at.x * 0.5 + 0.5) * w, y: (0.5 - at.y * 0.5) * h, r: Math.max(34, r * px) };
  }

  /** Hands, face, legs, wind: the same at the hand and with the creature. says: the lips move */
  function perform(name, f, stance, says, legs, i, dt, wind) {
    const { model } = f, slow = name === 'flaum', p = f.posture(stance, dt), face = f.act(time, stance.mood, { talk: says ? 1 : 0, hold: true });
    // Let the asymmetric mouth corner do the work when Ruß laughs.
    // Adding the full smile and speech on top of a full grin exposes the roots.
    if (!slow) face.grin *= 0.79;
    const beat = says ? Math.sin(since * (slow ? 2.1 : 5.3)) * 0.02 : 0, hands = { L: { ...p.hands.L, p: [p.hands.L.p[0], p.hands.L.p[1] + beat * 0.6, p.hands.L.p[2]] }, R: { ...p.hands.R, p: [p.hands.R.p[0], p.hands.R.p[1] + beat, p.hands.R.p[2]] } };
    model.pose({ lean: p.lean + Math.sin(time * 1.6 + i) * 0.012, tilt: p.tilt + face.tilt, look: [f.look[0], f.look[1] + face.nod + (says ? beat * 1.5 : 0)], glance: [face.dart[0] + p.glance[0], face.dart[1] + p.glance[1]], hands, legs, face: { ...face, blink: Math.max(face.blink, (slow ? 0.3 : 0.12) * face.lids + 0.7 * ss(0.5, 0.95, face.lids)) }, time, wind });
  }

  /** The own creature with its helpers, as long as it is near enough */
  function pupil(sim) {
    const god = selfOf(ctx), { bodies } = ctx.world ?? {}; if (!bodies) return null;
    for (const c of sim.all('creature')) if (c.god === god && c.helper) { const body = bodies.get(c.id); return body && body.trunk.distanceTo(ctx.camera.position) < FAR ? { c, body, list: helpersOf(c.helper) } : null; }
    return null;
  }

  /** At the shoulder of the creature: they sit on nothing, follow it a little late and look at it, at the player or at each other. */
  function sit(name, f, { body, list }, i, dt, ratio) {
    const { model, dust } = f, o = model.object, slow = name === 'flaum', side = SHOULDER[name], sign = side === 'L' ? 1 : -1, high = helperTall(body.size), scale = high / model.height, { camera } = ctx, sway = drift(name, time);
    const stands = Math.abs(body.along.y); // upright they sit on the shoulders, on four legs beside the back, where head and mane do not hide them
    aim.copy(body.L).add(body.R).multiplyScalar(0.5).add(way.set(Math.cos(body.yaw), 0, -Math.sin(body.yaw)).multiplyScalar(sign * (body.size * lerp(0.2, 0.14, stands) + high * lerp(0.25, 0.1, stands)))); aim.y = Math.max(aim.y, body.trunk.y) + body.wide * lerp(0.9, 0.35, stands) + sway.y * high * lerp(slow ? 1.1 : 0.5, 0.15, stands); aim.x += sway.x * high * 0.3;
    if (!(f.seat.distanceTo(aim) < body.size * 3 + 4)) f.seat.copy(aim); else f.seat.lerp(aim, 1 - Math.exp(-dt * (slow ? 3.5 : 9)));
    const talk = remark && list.includes(remark.who) ? remark : list.length > 1 ? quarrel(both) : { who: '', tone: '', since: 0 }, mine = talk.who === name, other = list.length > 1 ? figures.get(slow ? 'russ' : 'flaum') : null;
    // half towards the viewer, so that the face can be read, half where the creature looks
    const eye = Math.atan2(camera.position.x - f.seat.x, camera.position.z - f.seat.z); let turn = eye - body.yaw; turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    const yaw = body.yaw + clamp(turn, -1.6, 1.6) * 0.55; let d = yaw - f.turn; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; f.turn += d * (Number.isNaN(f.x) ? 1 : 1 - Math.exp(-dt * 3)); f.x = 0;
    o.rotation.set(0, f.turn, sway.roll * 0.7, 'YXZ'); o.scale.setScalar(scale); o.position.copy(f.seat); o.position.y -= model.joints.hips.at[1] * scale;
    const k = (time * (slow ? 0.07 : 0.11) + (slow ? 0.3 : 0)) % 1, to = talk.who ? (mine ? (remark || !other ? body.head : other.seat) : remark ? body.head : other?.seat ?? body.head) : k < 0.55 ? body.head : k < 0.85 || !other ? camera.position : other.seat;
    way.copy(to).sub(f.seat); way.y -= high * 0.42; const across = Math.hypot(way.x, way.z); let y = Math.atan2(way.x, way.z) - f.turn; y -= Math.round(y / (Math.PI * 2)) * Math.PI * 2;
    const goal = [clamp(y, -1, 1), clamp(-Math.atan2(way.y, across), -0.45, 0.45)], quick = 1 - Math.exp(-dt * (slow ? 3 : 10)); f.look = f.look.map((v, n) => v + (goal[n] - v) * quick);
    model.uniforms.uSit.value = slow ? 1 : 0;
    perform(name, f, stanceOf(name, talk.who, talk.tone, talk.since), mine, seatOf(name, time), i, dt, [sign * (slow ? 0.1 : 0.03), 0.03, slow ? -0.12 : -0.05]);
    const px = (high * (ctx.renderer?.getSize?.(size2).y ?? 720)) / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(1, f.seat.distanceTo(camera.position)));
    model.uniforms.uShown.value = ss(0, 1, f.shown); if (dust) { dust.uniforms.uTime.value = time; dust.uniforms.uShown.value = ss(0, 1, f.shown); dust.uniforms.uSize.value = (px / model.height) * ratio; }
    if (f.cushion) { const u = f.cushion.uniforms; f.cushion.object.visible = true; u.uTime.value = time; u.uShown.value = ss(0, 1, f.shown) * lerp(1, 0.35, stands); u.uSize.value = (px / model.height) * ratio; }
  }

  return {
    update({ dt, sim }) {
      const pet = pupil(sim);
      const speaks = voice.figures && ADVISORS.includes(voice.who) ? voice.who : ''; if (!voice.figures && !pet && state === 'none') return;
      if (!prepare()) return;
      const now = ctx.world?.voice?.id ?? null; if (speaks && (speaks !== who || now !== line)) { since = 0; line = now; } if (speaks) who = speaks; else if (rest <= 0) who = '';
      rest = speaks ? TIMES.stay : voice.figures ? rest - dt : 0; since += dt; time += dt;
      if (remark && (remark.since += dt) > REMARK) remark = null; both = pet?.list.length === 2 ? both + dt : 0;
      const here = rest > 0; let any = false;
      for (const [name, f] of figures) {
        const place = here ? 'hand' : pet?.list.includes(name) ? 'seat' : ''; // where they should be; they fade out before they turn up somewhere else
        if (f.shown <= 0 && place && f.at !== place) { f.at = place; f.x = f.seat.x = NaN; }
        const wanted = place === f.at; f.shown = clamp(f.shown + (wanted ? dt / TIMES.come[name] : -dt / (place ? 0.35 : TIMES.go))); if (f.at === 'seat' && !pet) f.shown = 0;
        f.model.object.visible = f.shown > 0; any ||= f.shown > 0;
      }
      root.visible = any; if (!any) { for (const f of figures.values()) f.x = NaN; return; }
      if (pet) { let n = 0; const ratio = ctx.renderer?.getPixelRatio?.() ?? 1; for (const [name, f] of figures) if (f.at === 'seat' && f.shown > 0) sit(name, f, pet, n++, dt, ratio); }
      if (![...figures.values()].some((f) => f.at === 'hand' && f.shown > 0)) return;

      if ((looked -= dt) <= 0) { looked = LOOK; box = globalThis.document?.querySelector?.(PANEL)?.getBoundingClientRect() ?? box; }
      const { camera, renderer } = ctx, s = renderer?.getSize?.(size2) ?? size2.set(1280, 720), w = s.x, h = s.y, ratio = renderer?.getPixelRatio?.() ?? 1, size = tall(w, h), hand = handOn(w, h, sim);
      const spots = placesFor({ w, h, size, hand, ...strips(box, h, size) }), depth = Math.max(camera.near * 4, 0.8), unit = (2 * Math.tan((camera.fov * Math.PI) / 360) * depth) / h;
      camera.updateMatrixWorld(); let i = 0;
      for (const [name, f] of figures) {
        const spot = spots[i++]; if (f.at !== 'hand') continue; const slow = name === 'flaum', side = slow ? -1 : 1, first = Number.isNaN(f.x), pull = first ? 1 : 1 - Math.exp(-dt * (slow ? 3 : 8)), x0 = f.x, y0 = f.y;
        // she drifts in from above, he shoots up from below
        f.x = first ? spot.x + side * size * 0.8 : f.x + (spot.x - f.x) * pull; f.y = first ? spot.y + (slow ? -0.7 : 0.9) * size : f.y + (spot.y - f.y) * pull;
        if (!first && f.shown > 0.6) [f.x, f.y] = keepOff(f, hand, size * 0.42, w);
        const ease = 1 - Math.exp(-dt * 6); f.vx += ((first ? 0 : (f.x - x0) / Math.max(dt, 0.001) / size) - f.vx) * ease; f.vy += ((first ? 0 : (f.y - y0) / Math.max(dt, 0.001) / size) - f.vy) * ease;
        const d = drift(name, time), k = ss(0, 1, f.shown), { model, dust } = f, tallness = size * (1 + NEARER * (f.near += ((speaks === name ? 1 : 0) - f.near) * (1 - Math.exp(-dt * 4)))), scale = (tallness * unit) / model.height, o = model.object;
        const px = f.x + d.x * size, py = f.y + d.y * size + (here ? 0 : (slow ? -0.5 : 0.35) * size * (1 - k));
        aim.set((px / w) * 2 - 1, 1 - (py / h) * 2, 0.5).unproject(camera).sub(camera.position); camera.getWorldDirection(way); aim.multiplyScalar(depth / aim.dot(way)).add(camera.position);
        // turned to the viewer; the middle of the body lies at the spot
        const yaw = facing(-side) + clamp(f.vx * 0.12, -0.35, 0.35); f.turn += (yaw - f.turn) * ease;
        o.quaternion.copy(camera.quaternion).multiply(Q.setFromEuler(E.set(clamp(f.vy * 0.05, -0.2, 0.2) + (slow ? 0.12 : 0.04), f.turn, d.roll - clamp(f.vx * 0.08, -0.3, 0.3), 'YXZ')));
        o.scale.setScalar(scale); o.position.copy(aim).sub(way.set(0, model.height * 0.5, 0).multiplyScalar(scale).applyQuaternion(o.quaternion));
        // what they do; in the very first picture the other one has no place yet
        const speaker = who, gaze = gazeOf(name, speaker, since), other = figures.get(slow ? 'russ' : 'flaum'), head = py - size * 0.4;
        const goal = gaze === 'viewer' || Number.isNaN(other.x) ? [0, 0] : gaze === 'away' ? [-0.85, -0.3] : gaze === 'other' ? turnTo(other.x - px, other.y - size * 0.4 - head, size) : turnTo(hand.x - px, hand.y - head, size), quick = 1 - Math.exp(-dt * (slow ? 3 : 12));
        f.look = f.look.map((v, n) => v + ((goal[n] - (n ? 0 : f.turn)) - v) * quick);
        if (f.cushion) f.cushion.object.visible = false; f.model.uniforms.uSit.value = 0;
        perform(name, f, stanceOf(name, speaker, voice.tone, since), speaks === name && since < TALK && gaze !== 'away', legsOf(name, time), i, dt, [side * (slow ? 0.12 : 0.03) + clamp(-f.vx * 0.1, -0.3, 0.3), 0.03 + clamp(f.vy * 0.06, -0.15, 0.15), slow ? -0.22 : -0.08]);
        model.uniforms.uShown.value = k;
        if (dust) { dust.uniforms.uTime.value = time; dust.uniforms.uShown.value = k; dust.uniforms.uSize.value = (tallness / model.height) * ratio; }
      }
    },
    /** One of them says something to the creature: { type: 'helperSays', id, who, tone } */
    event(e) { if (e.type === 'helperSays' && ADVISORS.includes(e.who) && ctx.sim.get(e.id)?.god === selfOf(ctx)) remark = { who: e.who, tone: e.tone ?? 'calm', since: 0 }; },
    /** For tests and pictures */
    get stats() { return { state, visible: root.visible, who, remark, figures: [...figures].map(([name, f]) => ({ name, at: f.at, seat: f.seat, x: f.x, y: f.y, shown: f.shown, triangles: f.model.triangles, dust: !!f.dust })) }; },
    dispose() { gone = true; for (const f of figures.values()) { f.dust?.dispose(); f.cushion?.dispose(); f.model.dispose(); } figures.clear(); ctx.scene.remove(root); },
  };
}
const Q = new T.Quaternion(), E = new T.Euler();
