// The creature of the home page: the very model of the game, alive in front of a picture out of the game. Loaded only when the visitor comes near.
// The picture and the creature share one camera, so whatever the window cuts off or enlarges stays true for both. Same files as the game loads, so they are not loaded in vain.

import * as T from 'three';
import { createHero } from '../../src/render/models/creature/hero/index.js';
import { skyMood } from '../../src/render/dayTime.js';
import { FREE, take } from './take.js';
import { VIEW } from './view.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (k) => k * k * (3 - 2 * k), V = (p) => new T.Vector3(...p);

/**
 * @param {HTMLElement} el the stage; in it .soul-ground with the pictures (data-soul 0, 0.5, 1) @param {{ still?: boolean, at?: number }} [o] still: nothing moves by itself; at: where the scroll stands; nature: told what has become of him; weak: told that the device cannot keep up
 * @returns {Promise<{ to(k: number): void, deed(way: number, small: string, large: string): void, look(x: number, y: number): void, show(on: boolean): void }>}
 */
export async function soul(el, { still = false, at: first = 0, nature = () => {}, weak = () => {} } = {}) {
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 860, canvas = document.createElement('canvas'), ground = el.querySelector('.soul-ground'), layers = [...ground.querySelectorAll('[data-soul]')];
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(VIEW.fov, 16 / 9, 0.5, 400), whole = new T.PerspectiveCamera() /* the same without the window: what is measured */, sun = new T.DirectionalLight(), sky = new T.HemisphereLight(), shade = new T.ShadowMaterial({ color: '#0d1410', opacity: 0.42 }), floor = new T.Mesh(new T.CircleGeometry(60, 40).rotateX(-Math.PI / 2), shade);
  floor.receiveShadow = true; sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 512 : 1024); sun.shadow.normalBias = 0.04; scene.add(sun, sun.target, sky, floor);
  const beast = createHero('lion', { quality: phone ? 'medium' : 'high' }); await beast.ready; if (!beast.loaded) throw new Error('no creature');
  scene.add(beast.object);
  // tips of the fur are thinned by alpha; on a see-through canvas they must also cover less, else they glow
  scene.traverse((o) => { for (const m of [o.material ?? []].flat()) if (m.alphaToCoverage) Object.assign(m, { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }); });

  // the scroll asks (want), the picture follows softly (now); from FREE on the visitor's own deeds count (own)
  let want = clamp(first), now = want, T0 = take(now), own = null, ownNow = 1, peek = 0, near = 0, free = 0, told = -1, simple = false, set = [-1, -1], W = 0, H = 0, on = false, raf = 0, last = 0, ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2), slow = 0, dirty = true, pet = 0, shock = 0, stage = 0;
  let soulNow = T0.soul, grown = T0.grow, view = null, foot = null, head = 0;
  const mood = skyMood(VIEW.day * 4800, 0.6), eye = { x: 0, y: 0, tx: 0, ty: 0 }, at = new T.Vector3(), spot = new T.Vector3(); beast.setGrowth(grown); beast.setAlignment(soulNow); beast.update(0.05); head = beast.headHeight / beast.height;

  /** Upright windows have a picture of their own, taken with a camera of its own */
  function look() {
    const v = matchMedia('(max-aspect-ratio: 4/5)').matches ? { ...VIEW, ...VIEW.upright } : VIEW; if (v.size === view?.size) return; view = v;
    cam.fov = v.fov; cam.position.copy(V(v.from)); cam.lookAt(V(v.to)); cam.clearViewOffset(); cam.aspect = v.size[0] / v.size[1]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); whole.copy(cam); foot = V([0, 0, 0]).project(whole); foot = [foot.x / 2 + 0.5, 0.5 - foot.y / 2]; ground.style.width = `${v.size[0]}px`; ground.style.height = `${v.size[1]}px`;
  }
  /** Where a height of the creature stands in the whole picture, 0 … 1 from above */
  const level = (y) => 0.5 - spot.set(0, y, 0).project(whole).y / 2;
  /** One window onto picture and creature: from the whole animal to his face, by enlarging alone, so both stay true to each other */
  function frame() {
    look(); const { size: [X, Y], at: [px, low, high, last], tall: big, face } = view, fit = Math.max(W / X, H / Y), g = ss(grown), feet = level(0), top = level(beast.height), eyes = level(head * beast.height);
    const all = lerp(lerp(big[0], big[1], g), big[2], free) / ((feet - top) * Y * fit) * H, close = face[2] * H / ((feet - top) * 0.36 * Y * fit), z = Math.max(1, Math.exp(lerp(Math.log(all), Math.log(close), near))), w = X * fit * z, h = Y * fit * z;
    const x = clamp(W * lerp(px, face[0], near) - foot[0] * w, W - w, 0), y = clamp(clamp(H * lerp(lerp(lerp(low, high, g), last, free), face[1], near) - lerp(feet, eyes, near) * h, H - h, 0) + Math.sin(shock * 46) * shock * shock * H * 0.016, H - h, 0);
    ground.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(fit * z).toFixed(5)})`; cam.setViewOffset(w, h, -x, -y, W, H);
  }
  /** The ground shakes under something as tall as a tower */
  const quake = (k) => { if (!still && grown > 0.4) shock = Math.max(shock, k * grown); };
  function light() {
    skyMood(VIEW.day * 4800, soulNow, mood); const s = beast.height * 1.2; sun.color.copy(mood.light); sun.intensity = mood.lightI; sky.color.copy(mood.sky); sky.groundColor.copy(mood.ground); sky.intensity = mood.hemiI; shade.opacity = lerp(0.24, 0.5, ss(clamp(soulNow * 1.6)));
    sun.position.copy(mood.lightDir).multiplyScalar(s * 3).setY(mood.lightDir.y * s * 3 + s * 0.4); sun.target.position.set(0, s * 0.4, 0); sun.target.updateMatrixWorld(); Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 7 }); sun.shadow.camera.updateProjectionMatrix();
    for (const l of layers) { const a = Number(l.dataset.soul); l.style.opacity = a === 1 ? 1 : (a === 0.5 ? clamp((0.95 - soulNow) * 2.4) : ss(clamp((0.62 - soulNow) * 2.1))).toFixed(3); }
  }
  function size() { W = el.clientWidth; H = el.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); dirty = true; }
  function draw(dt) {
    const soft = (n) => (still ? 1 : 1 - Math.exp(-dt * n)); now += (want - now) * soft(7); if (Math.abs(want - now) < 1e-4) now = want; T0 = take(now); grown = T0.grow; peek = Math.max(0, peek - dt);
    free = ss(clamp((now - FREE) / 0.05)); if (own !== null) ownNow += (own - ownNow) * soft(1.9); soulNow = own === null ? T0.soul : lerp(T0.soul, ownNow, free); if (!free) { own = null; ownNow = 1; }
    const nearer = Math.max(T0.close, free * 0.8 * ss(clamp(peek * 1.6)) * ss(clamp((3.4 - peek) * 1.6))); near = nearer;
    const age = Math.floor(grown * 4.2); if (age > stage) quake(0.9); stage = age; if (shock > 0) shock = Math.max(0, shock - dt * 1.15);
    const g = Math.round(grown * 400) / 400, a = Math.round(soulNow * 300) / 300; if (g !== set[0]) { beast.setGrowth(g); dirty = true; } if (a !== set[1]) { beast.setAlignment(a); dirty = true; } set = [g, a]; if (a !== told) nature(told = a);
    beast.object.rotation.y = VIEW.turn + T0.turn; eye.x += (eye.tx - eye.x) * Math.min(1, dt * 6); eye.y += (eye.ty - eye.y) * Math.min(1, dt * 6); at.copy(cam.position); const far = at.length(); at.x += eye.x * far * 0.55 * Math.cos(VIEW.turn); at.z -= eye.x * far * 0.55 * Math.sin(VIEW.turn); at.y = Math.max(0.3, at.y + eye.y * far * 0.4); beast.lookAt(at);
    pet = Math.max(0, pet - dt); beast.setPetted(pet > 0); beast.update(dt * lerp(1, 0.62, grown)) /* what is large moves slowly */; head += (beast.headHeight / beast.height - head) * soft(2.5);
    if (dirty) light(); dirty = false; frame(); renderer.render(scene, cam);
  }
  function loop(t) {
    raf = requestAnimationFrame(loop); const ms = last ? t - last : 16; last = t; draw(Math.min(0.05, ms / 1000));
    // a phone that cannot keep up gets fewer pixels, then a simpler coat
    if (ms < 200) slow += ((ms > 30 ? 1 : 0) - slow) * 0.04; if (slow > 0.6 && !still) { slow = 0; if (ratio > 1) { ratio = Math.max(1, ratio * 0.75); size(); } else if (!simple) { simple = true; beast.setDetail(1); } else weak(); }
  }
  const settle = () => { if (!still || !on) return; for (let i = 0; i < 30; i++) draw(0.05); };
  new ResizeObserver(() => { size(); settle(); }).observe(el); size(); draw(0.05); for (let i = 0; i < 20; i++) beast.update(0.05);
  await renderer.compileAsync(scene, cam); draw(0.016); el.querySelector('.soul-live').append(canvas);
  return {
    /** @param {number} k the scroll, 0 … 1 */
    to(k) { want = clamp(k); settle(); }, act(name) { if (!still) { beast.play(name); if (name === 'roar') setTimeout(() => quake(1), 900); } },
    /** @param {number} way which share of the way to its good (−: bad) end the soul goes; the latest deeds count most @param {string} small @param {string} large what he does about it. The camera goes to his face, so that nobody misses it */
    deed(way, small, large) { own = lerp(own ?? soulNow, way > 0 ? 1 : 0, Math.abs(way)); peek = still ? 0 : 3.4; if (!still) beast.play(large); settle(); },
    pet() { pet = 1.2; }, look(x, y) { eye.tx = clamp(x, -1, 1); eye.ty = clamp(y, -1, 1); },
    show(v) { if (v === on) return; on = v; if (still) return settle(); cancelAnimationFrame(raf); last = 0; if (on) raf = requestAnimationFrame(loop); },
    get soul() { return own ?? T0.soul; }, get now() { return { at: now, grow: grown, soul: soulNow, close: near }; }, /** One picture later, for films of the page */ step(dt, there) { if (there) now = want; draw(dt); }, get height() { return beast.height; },
  };
}
