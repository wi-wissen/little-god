// The creature of the home page: the very model of the game, alive in front of a picture out of the game. Loaded only when the visitor comes near.
// The picture and the creature share one camera, so whatever the window cuts off or enlarges stays true for both. Same files as the game loads, so they are not loaded in vain.

import * as T from 'three';
import { createHero } from '../../src/render/models/creature/hero/index.js';
import { skyMood } from '../../src/render/dayTime.js';
import { VIEW } from './view.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, ss = (k) => k * k * (3 - 2 * k), V = (p) => new T.Vector3(...p);

/**
 * @param {HTMLElement} el the stage; in it .soul-ground with the pictures (data-soul 0, 0.5, 1) @param {{ still?: boolean, weak?: () => void }} [o] still: only its nature changes, nothing else moves; weak: told that the device cannot keep up
 * @returns {Promise<{ set(v: number): void, look(x: number, y: number): void, show(on: boolean): void }>}
 */
export async function soul(el, { still = false, weak = () => {} } = {}) {
  const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 860, canvas = document.createElement('canvas'), ground = el.querySelector('.soul-ground'), layers = [...ground.querySelectorAll('[data-soul]')];
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(VIEW.fov, 16 / 9, 0.5, 400), whole = new T.PerspectiveCamera() /* the same without the window: what is measured */, sun = new T.DirectionalLight(), sky = new T.HemisphereLight(), shade = new T.ShadowMaterial({ color: '#0d1410', opacity: 0.42 }), floor = new T.Mesh(new T.CircleGeometry(60, 40).rotateX(-Math.PI / 2), shade);
  floor.receiveShadow = true; sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 512 : 1024); sun.shadow.normalBias = 0.04; scene.add(sun, sun.target, sky, floor);
  const beast = createHero('lion', { quality: phone ? 'medium' : 'high' }); await beast.ready; if (!beast.loaded) throw new Error('no creature');
  scene.add(beast.object);
  // tips of the fur are thinned by alpha; on a see-through canvas they must also cover less, else they glow
  scene.traverse((o) => { for (const m of [o.material ?? []].flat()) if (m.alphaToCoverage) Object.assign(m, { blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }); });

  // the page asks (want), the creature follows softly (now): 0 evil … 1 good
  let want = 1, now = 1, told = -1, simple = false, W = 0, H = 0, on = false, raf = 0, last = 0, ratio = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2), slow = 0, dirty = true, view = null, foot = null;
  const mood = skyMood(VIEW.day * 4800, 0.6), eye = { x: 0, y: 0, tx: 0, ty: 0 }, at = new T.Vector3(), spot = new T.Vector3(); beast.setGrowth(1); beast.setAlignment(now); beast.object.rotation.y = VIEW.turn - 0.12; beast.update(0.05); const head = beast.headHeight / beast.height;

  /** Upright windows have a picture of their own, taken with a camera of its own */
  function look() {
    const v = matchMedia('(max-aspect-ratio: 4/5)').matches ? { ...VIEW, ...VIEW.upright } : VIEW; if (v.size === view?.size) return; view = v;
    cam.fov = v.fov; cam.position.copy(V(v.from)); cam.lookAt(V(v.to)); cam.clearViewOffset(); cam.aspect = v.size[0] / v.size[1]; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); whole.copy(cam); foot = V([0, 0, 0]).project(whole); foot = [foot.x / 2 + 0.5, 0.5 - foot.y / 2]; ground.style.width = `${v.size[0]}px`; ground.style.height = `${v.size[1]}px`;
  }
  /** Where a height of the creature stands in the whole picture, 0 … 1 from above */
  const level = (y) => 0.5 - spot.set(0, y, 0).project(whole).y / 2;
  /** One window onto picture and creature, by enlarging alone, so both stay true to each other */
  function frame() {
    look(); const { size: [X, Y], face } = view, fit = Math.max(W / X, H / Y), feet = level(0), top = level(beast.height), eyes = level(head * beast.height), z = Math.max(1, face[2] * H / ((feet - top) * 0.36 * Y * fit)), w = X * fit * z, h = Y * fit * z;
    const x = clamp(W * face[0] - foot[0] * w, W - w, 0), y = clamp(H * face[1] - eyes * h, H - h, 0);
    ground.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(fit * z).toFixed(5)})`; cam.setViewOffset(w, h, -x, -y, W, H);
  }
  function light() {
    skyMood(VIEW.day * 4800, now, mood); const s = beast.height * 1.2; sun.color.copy(mood.light); sun.intensity = mood.lightI; sky.color.copy(mood.sky); sky.groundColor.copy(mood.ground); sky.intensity = mood.hemiI; shade.opacity = lerp(0.24, 0.5, ss(clamp(now * 1.6)));
    sun.position.copy(mood.lightDir).multiplyScalar(s * 3).setY(mood.lightDir.y * s * 3 + s * 0.4); sun.target.position.set(0, s * 0.4, 0); sun.target.updateMatrixWorld(); Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: s * 7 }); sun.shadow.camera.updateProjectionMatrix();
    for (const l of layers) { const a = Number(l.dataset.soul); l.style.opacity = a === 1 ? 1 : (a === 0.5 ? clamp((0.95 - now) * 2.4) : ss(clamp((0.62 - now) * 2.1))).toFixed(3); }
  }
  function size() { W = el.clientWidth; H = el.clientHeight; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); dirty = true; }
  /** alive: how much time passes for the creature itself; with less motion it stands still while its nature changes */
  function draw(dt, alive = dt) {
    now = still ? want : now + (want - now) * (1 - Math.exp(-dt * 5)); const a = Math.round(now * 300) / 300; if (a !== told) { beast.setAlignment(told = a); dirty = true; }
    const soft = Math.min(1, dt * 6); eye.x += (eye.tx - eye.x) * soft; eye.y += (eye.ty - eye.y) * soft; at.copy(cam.position); const far = at.length(); at.x += eye.x * far * 0.55 * Math.cos(VIEW.turn); at.z -= eye.x * far * 0.55 * Math.sin(VIEW.turn); at.y = Math.max(0.3, at.y + eye.y * far * 0.4); beast.lookAt(at);
    beast.update(alive * 0.62) /* what is large moves slowly */; if (!alive) beast.fade(dt); /* its pictures come all the same */ if (dirty) light(); dirty = false; frame(); renderer.render(scene, cam);
  }
  function loop(t) {
    raf = requestAnimationFrame(loop); const ms = last ? t - last : 16; last = t; const dt = Math.min(0.05, ms / 1000); draw(dt, still ? 0 : dt);
    // a phone that cannot keep up gets fewer pixels, then a simpler coat
    if (ms < 200) slow += ((ms > 30 ? 1 : 0) - slow) * 0.04; if (slow > 0.6) { slow = 0; if (ratio > 1) { ratio = Math.max(1, ratio * 0.75); size(); } else if (!simple) { simple = true; beast.setDetail(1); } else weak(); }
  }
  new ResizeObserver(() => { size(); draw(0); }).observe(el); size(); draw(0.05); for (let i = 0; i < 20; i++) beast.update(0.05);
  await Promise.all([...ground.querySelectorAll('img')].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })); // else the sky changes later than the creature
  await renderer.compileAsync(scene, cam); draw(0.016); el.querySelector('.soul-live').append(canvas);
  return {
    /** @param {number} v 0 evil … 1 good */
    set(v) { want = clamp(v); }, look(x, y) { eye.tx = clamp(x, -1, 1); eye.ty = clamp(y, -1, 1); }, get soul() { return now; },
    show(v) { if (v === on) return; on = v; cancelAnimationFrame(raf); last = 0; if (on) raf = requestAnimationFrame(loop); }, /** One picture later, for the pictures of reel.js */ step(dt) { draw(dt); },
  };
}
