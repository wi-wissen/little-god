// The hand of the god in every pose. self.demo(pose, align, theta, dist, phi, seconds) shows one still picture.

import * as THREE from 'three';
import { createHand, POSES } from '../hand.js';

const $ = (i) => document.getElementById(i), canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 400), sun = new THREE.DirectionalLight(), sky = new THREE.HemisphereLight();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.position.set(-6, 10, -5);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 30 });
const ground = new THREE.Mesh(new THREE.CircleGeometry(200, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 1 })); ground.receiveShadow = true; ground.position.y = -2.4;
scene.add(sun, sky, ground); scene.fog = new THREE.Fog('#fff', 40, 190); scene.background = new THREE.Color();
const mix = (a, b, k) => new THREE.Color(b).lerp(new THREE.Color(a), k), st = { a: 1, th: 3.6, d: 1, ph: 0.95 };
const start = performance.now(); let hand = createHand(); const built = performance.now() - start;
scene.add(hand.object);

function show() {
  const { a } = st;
  sun.color.copy(mix('#ffe2b0', '#c4d4e6', a)); sun.intensity = 2.2 + a; sky.color.copy(mix('#a9cdec', '#9aa8b8', a)); sky.groundColor.copy(mix('#8a7b50', '#3a4148', a)); sky.intensity = 3 - a * 1.6;
  ground.material.color.copy(mix('#8fa845', '#66705f', a)); scene.background.copy(mix('#bcdcee', '#8d99a5', a)); scene.fog.color.copy(scene.background);
  const D = 9.5 * st.d; cam.position.set(Math.sin(st.th) * Math.sin(st.ph) * D, 0.4 + Math.cos(st.ph) * D, 0.2 + Math.cos(st.th) * Math.sin(st.ph) * D); cam.lookAt(-0.1, 0.4, 0.2);
  const W = canvas.clientWidth, H = canvas.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); renderer.render(scene, cam);
}
$('p').innerHTML = Object.keys(POSES).map((k) => `<option>${k}</option>`).join('');
$('p').onchange = () => hand.setPose($('p').value); $('a').oninput = () => { st.a = $('a').value / 100; hand.setAlignment(st.a); }; $('s').oninput = () => hand.setTension($('s').value / 100);
canvas.onpointermove = (e) => { if (e.buttons) { st.th -= e.movementX * 0.008; st.ph = Math.min(3, Math.max(0.1, st.ph - e.movementY * 0.006)); } }; canvas.onwheel = (e) => { st.d = Math.min(4, Math.max(0.25, st.d * (1 + e.deltaY * 0.001))); };
self.demo = (pose = 'open', align = 1, theta = 3.6, dist = 1, phi = 0.95, seconds = 3, tension = 0) => {
  self.still = 1; Object.assign(st, { a: +align, th: +theta, d: +dist, ph: +phi }); hand.setAlignment(+align); hand.setTension(+tension);
  hand.setPose('open'); for (let i = 0; i < 180; i++) hand.update(1 / 60); // settle, then the wanted time in the pose
  hand.setPose(pose); for (let i = 0; i < seconds * 60; i++) hand.update(1 / 60);
  show(); let vertices = 0, triangles = 0; hand.object.traverse((o) => { if (o.geometry) { vertices += o.geometry.attributes.position.count; triangles += (o.geometry.index?.count ?? 0) / 3; } });
  return { built: Math.round(built), vertices, triangles };
};
let last = 0; const loop = (t) => { if (!self.still) { hand.update(Math.min(0.05, (t - last) / 1000)); last = t; show(); requestAnimationFrame(loop); } }; if (!self.still) requestAnimationFrame(loop);
