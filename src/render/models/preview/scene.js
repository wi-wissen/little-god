// The people in front of the tavern, one by one or playing their little scene.
// self.demo(who, align, time, distance, angle, height, [x, y, z] of the point looked at, face) shows one still picture; who: 'scene' or a name of HUMANS.

import { KAMBARI } from '../folk/scene/kambari.js';
import * as T from 'three';
import { building } from '../buildings/index.js';
import { createMood, skyMood } from '../../dayTime.js';
import { globalAlign, Instances } from '../../kit/index.js';
import { doing, DOINGS } from '../folk/scene/doing.js';
import { loadHuman, stand } from '../folk/scene/human.js';
import { textures } from '../folk/scene/stuff.js';
import * as play from '../folk/scene.js';
import { files } from '../folk/scene/pack.js';

const NIGHT = 4400, moon = createMood();
const HUMANS = ['landlady', 'girl'];
HUMANS.push('mira-9');
HUMANS.push('porter');
HUMANS.push('elder');
HUMANS.push('weaver');
HUMANS.push('fisher');
HUMANS.push('seidin-gardener');
HUMANS.push('ash-potter');
HUMANS.push('priestess');
HUMANS.push('baker', 'smith', 'fjell-carpenter', 'ash-quarryman', 'bero');
HUMANS.push('mira-13', 'mira-18', 'fjell-shepherdess');
HUMANS.push('soldier-lindra-sword', 'soldier-lindra-bow');
HUMANS.push('soldier-fjell-sword');
HUMANS.push('soldier-ash-sword');
HUMANS.push('soldier-ash-bow');
HUMANS.push('soldier-seidin-sword');
HUMANS.push('soldier-seidin-bow');
HUMANS.push('soldier-fjell-bow');
HUMANS.push('mira-27');
HUMANS.push('oda');
HUMANS.push('fjell-knitter');
HUMANS.push('seidin-calligrapher');
HUMANS.push('ash-stargazer');
HUMANS.push('fjell-herder');
HUMANS.push('seidin-teamaster');
HUMANS.push('lindra-spinner', 'seidin-flowerwife', 'ash-storyteller');
HUMANS.push('lindra-priest', 'fjell-priest', 'seidin-priest', 'ash-priest', 'fjell-priestess', 'seidin-priestess', 'ash-priestess');
HUMANS.push('boy', ...Object.keys(KAMBARI));
HUMANS.push('fjell-boy', 'fjell-girl', 'seidin-boy', 'seidin-girl', 'ash-boy', 'ash-girl');
HUMANS.push('girl-2', 'boy-2', 'fjell-girl-2', 'fjell-boy-2', 'seidin-girl-2', 'seidin-boy-2', 'ash-girl-2', 'ash-boy-2');
HUMANS.push('ash-shellwife', 'fjell-steadwife', 'seidin-orchardwife', 'ash-braider', 'fjell-singer', 'seidin-silkwife');
HUMANS.push('mira-11', 'mira-15', 'mira-21', 'mira-24');
/** Person and level of a name like `mira-9` or `mira-9-1` (names may hold dashes). */
const split = (who) => { const n = HUMANS.find((h) => who === h || who === `${h}-1`); return n ? [n, who === n ? undefined : 1] : [who]; };
textures.base = '../../../../public/textures/folk/'; files.base = '../../../../public/folk/';
const $ = (i) => document.getElementById(i), canvas = $('c'), renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 0.05, 300), sun = new T.DirectionalLight(), rim = new T.DirectionalLight(), sky = new T.HemisphereLight(), stage = new T.Group();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.012; sun.position.set(-4.5, 6, 6); rim.position.set(5, 4, -5);
Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
const ground = new T.Mesh(new T.CircleGeometry(120, 48).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: 1 })); ground.receiveShadow = true; scene.add(sun, rim, sky, ground, stage); scene.background = new T.Color(); scene.fog = new T.Fog('#fff', 30, 120);
const house = new Instances(scene, building('tavern', 'lindra', 0), { capacity: 1 }), mix = (a, b, k) => new T.Color(b).lerp(new T.Color(a), k), st = { who: 'landlady', a: 1, t: 0, d: 4.2, th: 0.12, h: 1.35, at: [0, 0.95, 0], face: null, plain: false, fov: 32, less: null, rest: false }, made = {};
const wait = {}, jug = new T.Group(); { const m = new T.MeshStandardMaterial({ color: '#8c5a3a', roughness: 0.45 }); jug.add(new T.Mesh(new T.LatheGeometry([[0, -0.1], [0.055, -0.1], [0.085, -0.03], [0.08, 0.04], [0.045, 0.095], [0.052, 0.13], [0.045, 0.13], [0.036, 0.095], [0, 0.07]].map(([r, y]) => new T.Vector2(r, y)), 32), m)); const h = new T.Mesh(new T.TorusGeometry(0.045, 0.009, 10, 24, 4), m); h.position.set(-0.082, 0.04, 0); h.rotation.z = 1.2; jug.add(h); jug.traverse((o) => { o.castShadow = true; }); stage.add(jug); }
/** Ready thing or null while it loads. */
export function get(who) { if (made[who]) return made[who]; wait[who] ??= who === 'scene' ? play.loadTavernScene(stage).then((s) => { made.scene = s; }) : loadHuman(...split(who)).then((p) => { stage.add(p.object); p.setRank?.(10); made[who] = p; }); return null; }
function show() {
  const a = st.a, o = get(st.who), solo = st.who !== 'scene'; if (!o) return; jug.visible = false; for (const k in made) made[k].object.visible = made[k] === o;
  globalAlign.value = a; house.begin(); house.put(play.HOUSE?.[0] ?? -0.4, 0, play.HOUSE?.[1] ?? -6.6, 0, 1, a); house.end();
  sun.color.copy(mix('#ffdcaa', '#c9d8ea', a)); sun.intensity = T.MathUtils.lerp(2.3, 3.3, a); rim.color.copy(mix('#a9c8ff', '#8fc0ff', a)); rim.intensity = T.MathUtils.lerp(2, 1.1, a); sky.color.copy(mix('#bcd6ee', '#93a4b8', a)); sky.groundColor.copy(mix('#a08058', '#39424c', a)); sky.intensity = 1.55; ground.material.color.copy(mix('#b09a68', '#4d5560', a)); scene.background.copy(mix('#bcdcee', '#7d8a98', a)); scene.fog.color.copy(scene.background);
  if (solo) { const c = new T.Vector3(Math.sin(st.th) * 2, 1.5, Math.cos(st.th) * 2); o.setAlignment(a); const act = st.doing ? doing(st.doing, o, st.t) : null; jug.visible = !!act?.grip; if (act?.grip) jug.position.copy(act.grip); o.object.rotation.set(0, 0, 0); if (act) { o.pose(st.t, { look: c, ...act }); if (act.lie) { const [, hip, back] = o.joints.hips.at, tip = new T.Vector3(0, -hip, -back).applyAxisAngle(new T.Vector3(1, 0, 0), act.lie.a); o.object.rotation.x = act.lie.a; o.object.position.set(tip.x, tip.y + act.lie.y, tip.z + back); } } else o.pose(st.t, st.rest ? { plain: true, ...(st.mood ? { mood: st.mood } : { face: st.face ?? {} }), tilt: 0, ...(st.arms ? { hands: Object.fromEntries([['L', 1], ['R', -1]].map(([s, q]) => { const [w, f] = st.arms.map(([x, y, z]) => new T.Vector3(x * q, y, z)); return [s, { p: w.clone().lerp(f, 0.6), f: f.clone().sub(w).normalize(), n: new T.Vector3(-q, -0.4, 0.1), curl: 0.12, pole: new T.Vector3(q * 0.2, 0, -1) }]; })), feet: Object.fromEntries([['L', 1], ['R', -1]].map(([s, q]) => [s, { p: [q * 0.112 * o.stride, 0, 0.03] }])) } : {}) } : { ...(st.mood || !st.face ? { mood: st.mood ?? undefined, talk: st.talk ?? 0 } : { face: st.face }), look: st.look ? new T.Vector3(...st.look) : c, ...(st.plainPose ? {} : stand(st.who, o, a)), ...(st.hands ? { hands: st.hands } : {}) }); } else o.update(st.t, a);
  const at = solo && st.at === 'head' ? o.headAt().toArray() : st.at === 'head' ? [0, 1.2, 0] : st.at; cam.position.set(at[0] + Math.sin(st.th) * st.d, st.h, at[2] + Math.cos(st.th) * st.d); cam.lookAt(...at);
  ground.visible = !st.plain; sun.position.set(-4.5, 6, 6);
  if (st.plain) { house.begin(); house.end(); scene.background.set('#c3b3ab'); scene.fog.color.set('#c3b3ab'); sun.color.set(a > 0.5 ? '#fff1e4' : '#eef2ff'); sun.intensity = 2.3; sun.position.set(4, 5, 7).applyAxisAngle(sun.up, st.th); sky.color.set('#efe6e2'); sky.groundColor.set('#8a7a72'); sky.intensity = 1.7; } // studio like the model sheets
  else if (a < 0.5) { skyMood(NIGHT, 0, moon); sun.color.copy(moon.light); sun.intensity = moon.lightI; sun.position.copy(moon.lightDir).multiplyScalar(9); sun.position.z = Math.abs(sun.position.z) + 3; sky.color.copy(moon.sky); sky.groundColor.copy(moon.ground); sky.intensity = moon.hemiI; scene.background.copy(moon.lo); scene.fog.color.copy(moon.lo); } // the cold side by the moon of the game
  if (o.parts) for (const k in o.parts) o.parts[k].userData.off = st.less?.includes(k); if (st.less && o.parts) for (const k in o.parts) if (st.less.includes(k)) o.parts[k].visible = false; if (cam.fov !== st.fov) cam.fov = st.fov;
  sun.target.position.set(0, 0.6, 0); sun.target.updateMatrixWorld(); const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.render(scene, cam);
}
self.demo = async (o) => { self.still = 1; const t = performance.now(), fresh = !made[o.who ?? st.who]; st.face = null; st.mood = null; st.doing = null; Object.assign(st, o); get(st.who); await wait[st.who]; const loaded = Math.round(performance.now() - t); show(); const build = fresh ? Math.round(performance.now() - t) : 0; for (let i = 0; i < 80 && ![...textures.all.values()].every((x) => x.image?.width); i++) await new Promise((r) => setTimeout(r, 50)); show(); const p = made[st.who]; return { loaded, build, triangles: p.triangles }; };
$('t').innerHTML = [...HUMANS, 'scene'].map((k) => `<option>${k}</option>`).join(''); $('t').onchange = () => { st.who = $('t').value; }; let goal = 1; $('a').oninput = () => { goal = $('a').value / 100; };
canvas.onpointermove = (e) => { if (e.buttons) { st.th -= e.movementX * 0.006; st.h = Math.min(4, Math.max(0.3, st.h + e.movementY * 0.008)); } }; canvas.onwheel = (e) => { st.d = Math.min(12, Math.max(0.6, st.d * (1 + e.deltaY * 0.001))); };
let before = 0; const loop = (t) => { if (self.still) return; const dt = Math.min(0.05, (t - before) / 1000); before = t; st.t += dt; st.a += Math.sign(goal - st.a) * Math.min(Math.abs(goal - st.a), dt * 0.7); show(); requestAnimationFrame(loop); }; if (!self.still) requestAnimationFrame(loop);
