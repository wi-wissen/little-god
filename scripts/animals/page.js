// Page of shot.mjs: many small views in one picture.
import * as T from 'three';
import { FolkInstances } from '../../src/render/models/folk.js';
import { beast, bring, load } from '../../src/render/models/folk/animals/index.js';

await bring();
const canvas = document.getElementById('c'), renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, 0.05, 200), sun = new T.DirectionalLight(), sky = new T.HemisphereLight(), rim = new T.DirectionalLight('#dfe8ff', 0.7), ground = new T.Mesh(new T.CircleGeometry(80, 40).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: 1 }));
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.01; sun.shadow.bias = -0.0004; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 }); ground.receiveShadow = true;
scene.add(sun, sun.target, sky, rim, ground); scene.background = new T.Color();

self.shoot = async (w, h, cols, cells) => {
  const rows = Math.ceil(cells.length / cols), info = [], after = [];
  renderer.setSize(w * cols, h * rows); renderer.setScissorTest(true);
  const sheet = await createImageBitmap(await (await fetch('/scripts/drawings/tiere/set-animals.webp')).blob()), NAMES = ['sheep', 'goat', 'donkey', 'pig', 'cow', 'horse', 'deer', 'rabbit', 'hen', 'rooster', 'cat', 'dog', 'gull', 'stork', 'pigeon', 'turtle'], X = [[0, 286, 535, 794, 1055, 1378, 1650, 1870, 2048], [0, 255, 525, 767, 1055, 1315, 1595, 1795, 2048]], Y = [0, 296, 592, 870, 1128, 1380, 1614, 1828, 2048];
  for (const c of cells) if (!c.startsWith('draw:') && c !== '-') await load(c.replace('herd:', '').split(',')[0], true);
  cells.forEach((c, i) => {
    const x = (i % cols) * w, y = (rows - 1 - Math.floor(i / cols)) * h; if (c === '-') return;
    if (c.startsWith('draw:')) { const [name, view] = c.slice(5).split(','), n = NAMES.indexOf(name), b = X[n >> 3], r = (n >> 3) * 4 + +view; after.push([b[n & 7], Y[r], b[(n & 7) + 1] - b[n & 7], Y[r + 1] - Y[r], (i % cols) * w, Math.floor(i / cols) * h]); return; }
    const herd = c.startsWith('herd:'), a = c.replace('herd:', '').split(','), type = a[0], folk = new FolkInstances(scene), good = +a[2], angle = +a[3], far = +a[4], H = beast(type).data.height, tall = herd ? 0.5 : H * 0.5;
    const [action = 'idle', at] = (a[5] || 'idle').split('@'); cam.fov = +(a[6] ?? 40); cam.aspect = w / h; cam.position.set(Math.sin(angle) * far, tall + far * (herd ? 0.5 : 0.12), Math.cos(angle) * far); cam.lookAt(0, tall, 0); cam.updateProjectionMatrix();
    const lens = cam.fov; cam.fov = 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); folk.begin(1.3, cam); cam.fov = lens; cam.updateProjectionMatrix(); // detail as in the game, however long the lens of the picture
    if (herd) { const n = +a[1], acts = ['eat', 'idle', 'eat', 'walk', 'rest', 'idle', 'eat', 'quirk']; for (let k = 0; k < n; k++) { const f = (q) => { const z = Math.sin(k * 127.1 + q * 311.7) * 43758.5; return z - Math.floor(z); }; folk.put(((k % 4) - 1.5) * 1.7 + f(1) * 0.7, 0, (Math.floor(k / 4) - 1) * 1.9 + f(2) * 0.8, f(3) * 6.3, f(4) < 0.12 ? 0.6 : 1, good, { type, variant: k % 7 === 4 ? 2 : (k * 3) % 4 === 2 ? 0 : (k * 3) % 4, action: acts[Math.floor(f(5) * 8)], phase: f(6), seed: f(7) }); } }
    else folk.put(0, 0, 0, 0, 1, good, { type, variant: +a[1], action, phase: at ? +at : 0, speed: at ? 0 : 1, seed: 0.37 });
    folk.end();
    const g = good; scene.background.set(g > 0.5 ? '#cfc9c4' : '#8d9296'); ground.material.color.copy(scene.background); sun.color.set(g > 0.5 ? '#fff0dc' : '#dfe6ee'); sun.intensity = g > 0.5 ? 2.6 : 1.8; sky.color.set(g > 0.5 ? '#e6eaf2' : '#a8b0b8'); sky.groundColor.set(g > 0.5 ? '#a8917a' : '#565a5c'); sky.intensity = g > 0.5 ? 1.5 : 1.6;
    sun.position.set(Math.sin(angle + 0.7) * 8, 8, Math.cos(angle + 0.7) * 8); rim.position.set(Math.sin(angle + 3.6) * 8, 5, Math.cos(angle + 3.6) * 8);
    renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.render(scene, cam);
    info.push(`${c}: ${folk.meshes.reduce((n, m) => n + (m.count * m.geometry.index.count) / 3, 0)}`); folk.dispose();
  });
  const top = document.createElement('canvas'); top.width = w * cols; top.height = h * rows; const g = top.getContext('2d'); g.drawImage(canvas, 0, 0);
  for (const [sx, sy, sw, sh, x, y] of after) { const k = Math.min(w / sw, h / sh); g.fillStyle = '#c9c6c8'; g.fillRect(x, y, w, h); g.drawImage(sheet, sx, sy, sw, sh, x + (w - sw * k) / 2, y + (h - sh * k), sw * k, sh * k); }
  canvas.replaceWith(top); return info.join('\n');
};
