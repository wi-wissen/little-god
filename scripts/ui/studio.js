// Draws one building of the game for its card in the build menu: no ground but its own shadow, light from the upper left. self.shoot(name, level, align, o) → PNG as data URL.

import * as T from 'three';
import { sunDome } from '../../src/render/town/sunDome.js';
import { loadLand } from '../../src/render/nature/land.js';
import { building, TYPES } from '../../src/render/models/buildings/index.js';
import { nightGlow } from '../../src/render/models/buildings/arch.js';
import { surfacesOn } from '../../src/render/models/surfaces.js';
import { globalAlign, Instances } from '../../src/render/kit/index.js';

const W = 640, H = 440;
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setClearColor(0, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, W / H, 0.5, 900), sun = new T.DirectionalLight(), sky = new T.HemisphereLight(), stage = new T.Group();
const ground = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: '#20262c' })); ground.receiveShadow = true;
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5; scene.add(sun, sun.target, sky, ground, stage);
const mix = (evil, good, k) => new T.Color(evil).lerp(new T.Color(good), k), wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** What of the picture the drawn model fills [left, top, right, bottom] in shares: spikes and roofs of the evil side grow in the shader, no box knows of them */
function drawn() {
  ground.visible = false; renderer.render(scene, cam); ground.visible = true;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(renderer.domElement, 0, 0);
  const { data } = g.getImageData(0, 0, W, H); let [l, t, r, b] = [W, H, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 40) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  return [l / W, t / H, r / W, b / H];
}
/** The smallest view in which all corners of the model lie */
function frame(boxes, turn, tilt, fill) {
  const box = new T.Box3(); for (const b of boxes) box.union(b);
  const mid = box.getCenter(new T.Vector3()), dir = new T.Vector3(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt)), size = box.getSize(new T.Vector3()).length();
  cam.position.copy(mid).addScaledVector(dir, size * 6); cam.lookAt(mid); cam.fov = 12; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  let [l, r, t, b] = [9, -9, -9, 9];
  for (const p of boxes) for (let i = 0; i < 8; i++) { const v = new T.Vector3(i & 1 ? p.max.x : p.min.x, i & 2 ? p.max.y : p.min.y, i & 4 ? p.max.z : p.min.z).project(cam); l = Math.min(l, v.x); r = Math.max(r, v.x); b = Math.min(b, v.y); t = Math.max(t, v.y); }
  const k = Math.max((r - l) / 2, (t - b) / 2) / fill, x = (l + r) / 2, y = (t + b) / 2;
  cam.setViewOffset(W, H, (x - k + 1) * W / 2, (1 - y - k) * H / 2, W * k, H * k); // same shape, moved and scaled
  view = [(x - k + 1) / 2, (1 - y - k) / 2, k];
  return size;
}
let view = [0, 0, 1];
const look = ([x, y, k]) => cam.setViewOffset(W, H, x * W, y * H, W * k, H * k);
self.shoot = async (name, level, align, { turn = 0.62, tilt = 0.36, fill = 0.92, row = 0, step = 0 } = {}) => {
  if (!TYPES[name]) throw new Error(`no model: ${name}`);
  const model = building(name, 'lindra', level);
  for (let i = 0; i < 600 && !surfacesOn.value; i++) await wait(100);
  const pool = new Instances(stage, model, { capacity: 9 }), boxes = [], one = new T.Box3();
  // Leaves write no opacity in the game (nature/leaves.js softEdge); here nothing lies behind them
  for (const { material } of model.parts) if (material.blending === T.CustomBlending) { material.blending = T.NormalBlending; material.needsUpdate = true; }
  for (const { geometry } of model.parts) { geometry.computeBoundingBox(); one.union(geometry.boundingBox); }
  const dome = name === 'wonder_worldtree' ? sunDome(stage) : null;
  if (dome) { await loadLand(); dome.root.position.y = 1.45; dome.show(0, 0.79, 0, 1, align); one.max.y = 34; }
  globalAlign.value = align; nightGlow.value = align ? 0 : 0.55; pool.begin();
  for (let i = 0; i < Math.max(1, row); i++) for (let j = 0; j < (row && step < 0 ? row : 1); j++) { const s = Math.abs(step), x = i * s, z = j * s; pool.put(x, 0, z, 0, 1, align); boxes.push(one.clone().translate(new T.Vector3(x, 0, z))); }
  pool.end();
  const size = frame(boxes, turn, tilt, 0.5), mid = new T.Box3(); for (const b of boxes) mid.union(b); mid.getCenter(sun.target.position); sun.target.updateMatrixWorld();
  sun.position.copy(sun.target.position).add(new T.Vector3(-0.6, 1.7, 0.8).multiplyScalar(size)); Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: size * 4 }); sun.shadow.camera.updateProjectionMatrix();
  sun.color.copy(mix('#e4e8ee', '#fff0d2', align)); sun.intensity = align ? 3.4 : 3.8; sky.color.copy(mix('#c2ccd8', '#d3e6f6', align)); sky.groundColor.copy(mix('#5d6470', '#b39a72', align)); sky.intensity = align ? 1.9 : 2.7;
  ground.material.opacity = 0.26; renderer.toneMappingExposure = align ? 1.08 : 2;
  ground.position.y = Math.min(0, one.min.y) - 0.02;
  renderer.render(scene, cam); await wait(30);
  const [l, t, r, b] = drawn(), k = Math.max(r - l, b - t) / fill, [x, y, was] = view;
  look([x + ((l + r) / 2 - k / 2) * was, y + (b + (1 - fill) / 2 - k) * was, k * was]); // all of it, standing near the lower edge
  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/png'); pool.dispose(); dome?.dispose(); return url;
};
self.names = Object.keys(TYPES);
self.ready = true;
