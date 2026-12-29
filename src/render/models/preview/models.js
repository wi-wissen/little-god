// Sheet of all buildings, props and people. self.demo(type, people, level, align, theta, dist, phi, time) shows one still picture.

import * as THREE from 'three';
import { building, PEOPLES, TYPES } from '../buildings/index.js';
import { prop, TYPES as PROPS } from '../props.js';
import { person, TYPES as FOLK } from '../folk.js';
import { globalAlign, Instances } from '../../kit/index.js';
import { crowd, isCrowd } from './crowd.js';

const $ = (i) => document.getElementById(i), canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 900), sun = new THREE.DirectionalLight(), sky = new THREE.HemisphereLight(), stage = new THREE.Group();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 1 })); ground.receiveShadow = true;
scene.add(sun, sun.target, sky, ground, stage); scene.fog = new THREE.Fog('#fff', 120, 380); scene.background = new THREE.Color();
const mix = (a, b, k) => new THREE.Color(b).lerp(new THREE.Color(a), k), st = { type: 'villa', people: 'lindra', level: 0, a: 1, th: 0.6, d: 1, ph: 1.2, time: 0 };
let pools = [], model = null, group = null, folk = false, shown = '';
export const all = { ...TYPES, ...PROPS, ...FOLK };

function show() {
  const key = `${st.type}|${st.people}|${st.level}`;
  if (key !== shown) {
    shown = key; pools.forEach((o) => o.dispose()); group = null; folk = !!FOLK[st.type];
    if (isCrowd(st.type)) { group = crowd(stage, st.type, st.people, st.level); model = { size: group.size, parts: [] }; pools = [group]; } else {
    model = TYPES[st.type] || !PROPS[st.type] && !folk ? building(st.type, st.people, st.level) : folk ? person(st.type, st.people, st.level) : prop(st.type, st.level);
    pools = [new Instances(stage, model, { capacity: 1 })];
    }
  }
  const a = st.a, p = pools[0]; globalAlign.value = a;
  if (!group) { p.begin(); p.put(0, 0, 0, 0, 1, a); p.end(); }
  model.pose?.({ meshes: p.meshes, time: st.time, action: st.action || 'idle' });
  sun.color.copy(mix('#ffe2b0', '#d9d9d2', a)); sun.intensity = 2.2 + a; sky.color.copy(mix('#a9cdec', '#a9adab', a)); sky.groundColor.copy(mix('#8a7b50', '#4a463c', a)); sky.intensity = 5.2 - a * 3.8;
  ground.material.color.copy(mix('#8fa845', '#6d6647', a)); scene.background.copy(mix('#bcdcee', '#9a9f9e', a)); scene.fog.color.copy(scene.background);
  const [w, d, h] = model.size, R = Math.hypot(w, d, h) * 0.62, D = group?.metres ? st.d * Math.tan(Math.PI / 9) / Math.tan((cam.fov * Math.PI) / 360) : R * 3.4 * st.d, mid = group?.focus ?? h * 0.42;
  sun.position.set(-R * 2.2, R * 3, R * 2.4); Object.assign(sun.shadow.camera, { left: -R * 1.7, right: R * 1.7, top: R * 1.7, bottom: -R * 1.7, near: 0.1, far: R * 9 }); sun.shadow.camera.updateProjectionMatrix();
  cam.position.set(Math.sin(st.th) * Math.sin(st.ph) * D, Math.max(0.3, mid + Math.cos(st.ph) * D), Math.cos(st.th) * Math.sin(st.ph) * D); cam.lookAt(0, mid, 0);
  const W = canvas.clientWidth, H = canvas.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  if (group) group.draw(st.time, a, st.action, cam);
  renderer.render(scene, cam);
}
$('t').innerHTML = [...Object.keys(all), 'crowd'].map((k) => `<option>${k}</option>`).join(''); $('p').innerHTML = PEOPLES.map((k) => `<option>${k}</option>`).join('');
const hash = location.hash.slice(1); if (all[hash] || isCrowd(hash)) $('t').value = hash; else st.type = $('t').value || 'villa'; if (all[hash] || isCrowd(hash)) st.type = hash;
$('t').onchange = $('p').onchange = $('l').oninput = $('a').oninput = () => { Object.assign(st, { type: $('t').value, people: $('p').value, level: +$('l').value, a: $('a').value / 100 }); if (self.still) show(); };
canvas.onpointermove = (e) => { if (e.buttons) { st.th -= e.movementX * 0.008; st.ph = Math.min(1.5, Math.max(0.2, st.ph - e.movementY * 0.006)); } }; canvas.onwheel = (e) => { st.d = Math.min(3, Math.max(0.2, st.d * (1 + e.deltaY * 0.001))); };
self.demo = (type, people = 'lindra', level = 0, a = 1, th = 0.6, d = 1, ph = 1.2, time = 0, action = 'idle') => { self.still = 1; Object.assign(st, { type, people, level: +level, a: +a, th: +th, d: +d, ph: +ph, time: +time, action }); show(); return { size: model.size, triangles: group ? group.triangles : model.parts.reduce((s, p) => s + (p.geometry.index?.count ?? p.geometry.attributes.position.count) / 3, 0), parts: group ? group.pools : model.parts.length }; };
// What the current picture costs without ground and sky: { calls, triangles, shadowCalls, shadowTriangles, cpu (ms for begin … end, median) }
self.measure = (...a) => {
  self.demo(...a); renderer.info.autoReset = false;
  const count = (shadow, visible) => { sun.castShadow = shadow; stage.visible = visible; renderer.info.reset(); renderer.render(scene, cam); const { calls, triangles } = renderer.info.render; return [calls, triangles]; };
  const none = count(false, false), all = count(false, true), noneS = count(true, false), allS = count(true, true); renderer.info.autoReset = true;
  const times = []; if (group) for (let i = 0; i < 300; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) group.draw(st.time + i * 0.016, st.a, st.action, cam); times.push((performance.now() - t) / 10); }
  times.sort((x, y) => x - y);
  return { calls: all[0] - none[0], triangles: all[1] - none[1], shadowCalls: allS[0] - noneS[0] - all[0] + none[0], shadowTriangles: allS[1] - noneS[1] - all[1] + none[1], cpu: +(times[150] ?? 0).toFixed(3), ...group?.stats?.() };
};
let last = 0; const loop = (t) => { if (!self.still) { st.time += Math.min(0.05, (t - last) / 1000); last = t; show(); requestAnimationFrame(loop); } }; if (!self.still) requestAnimationFrame(loop);
