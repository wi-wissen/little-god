// The hand around a creature, its new moods and the helpers at its shoulder: only what is seen.
import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { AVERT, avert, hugAt, hugScale } from '../../src/render/views/hand.js';
import { POSES, createHand } from '../../src/render/models/hand.js';
import { createCreature } from '../../src/render/models/creature/index.js';
import { provide } from '../../src/render/models/creature/hero/index.js';
import { ADVISORS, QUARREL, REMARK, STANCES, helperTall, helpersOf, quarrel } from '../../src/render/near/advisorActs.js';
import { createAdvisors } from '../../src/render/views/advisors.js';
import { createBlanket, sideFor } from '../../src/render/town/blanket.js';
import { GESTURES, YIELD, yieldAs, yielding } from '../../src/render/near/gestures.js';
import { place, pose } from '../../src/render/models/folk/poses.js';
import { share } from '../../src/render/heldAnimal.js';
import { playOf } from '../../src/render/near/acts.js';
import { actionOf, liesFlat } from '../../src/render/views/people.js';
import { LAID, createLaidArms } from '../../src/render/views/laidArms.js';
import { voice } from '../../src/game/voice.js';
import { makeSim } from '../game/helpers.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), MOODS = ['held', 'wriggle', 'oops', 'cower', 'defy', 'envy', 'hoard', 'shield', 'frantic', 'tussle'];

/** As much of a person as a gesture asks for */
function createdPerson() { const j = (x, y, z) => ({ at: [x, y, z] }); return { height: 1.68, waist: 1, joints: { hips: j(0, 0.95, 0), spine: j(0, 1.05, 0), chest: j(0, 1.2, 0), armL: j(0.18, 1.36, 0), foreL: j(0.2, 1.08, 0), handL: j(0.22, 0.82, 0), legL: j(0.1, 0.9, 0), shinL: j(0.1, 0.48, 0), footL: j(0.1, 0.07, 0), head: j(0, 1.46, 0) }, arms: { kinds: new Set(['sword']) } }; }

describe('the hand around a creature', () => {
  const out = { at: V(), q: new T.Quaternion() }, axis = (v) => v.applyQuaternion(out.q);
  it.each([['upright', V(0, 1, 0)], ['on four legs', V(0, 0.05, 1).normalize()], ['on its knuckles', V(0.3, 0.4, 0.87).normalize()]])('lies at the side of the trunk, %s, thumb to the head, from every side', (_, along) => {
    for (let yaw = -3.1; yaw < 3.1; yaw += 0.35) {
      const trunk = V(10, 5, 10); hugAt({ trunk, along, wide: 1.2 }, yaw, out);
      const palm = axis(V(0, -1, 0)), thumb = axis(V(-1, 0, 0)), off = out.at.clone().sub(trunk);
      expect(Math.abs(palm.dot(along))).toBeLessThan(1e-6); expect(palm.dot(off)).toBeLessThan(0); // the palm looks at the trunk
      expect(thumb.dot(along)).toBeGreaterThan(0.99); expect(Math.abs(off.dot(along))).toBeLessThan(1e-6); // it stays at the trunk, not at the neck
      expect(off.y).toBeGreaterThan(-0.2); expect(off.length()).toBeGreaterThan(1.0);
    }
  });
  it('nobody ever looks onto the end of its wrist, and it never jumps while the camera travels', () => {
    const q = new T.Quaternion(), before = new T.Quaternion(), wrist = V(); let first = true;
    for (let pitch = -0.2; pitch < 1.5; pitch += 0.02) { const yaw = 0.7, eye = V(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); q.setFromEuler(new T.Euler(-0.22, yaw, 0, 'YXZ')); avert(q, eye.clone().multiplyScalar(20));
      expect(wrist.set(0, 0, -1).applyQuaternion(q).angleTo(eye), `pitch ${pitch}`).toBeGreaterThan(AVERT - 0.03); if (!first) expect(q.angleTo(before), `pitch ${pitch}`).toBeLessThan(0.12); before.copy(q); first = false; }
    for (let i = 0; i < 400; i++) { const r = (k) => Math.sin(i * k) * 1.7; q.set(r(1.3), r(2.7), r(3.9), r(5.1)).normalize(); const eye = V(r(7.7), r(8.3), r(9.1)).normalize(); avert(q, eye); expect(wrist.set(0, 0, -1).applyQuaternion(q).angleTo(eye)).toBeGreaterThan(AVERT - 0.03); }
    expect(Math.cos(AVERT)).toBeLessThan(0.2); // of the end of the wrist at most a narrow edge is left
  });
  it('grows with the creature within limits', () => { expect(hugScale(0.05)).toBeGreaterThanOrEqual(0.3); expect(hugScale(9)).toBeLessThanOrEqual(2.4); expect(hugScale(1)).toBeGreaterThan(hugScale(0.5)); });
  it('is no fist: its fingers stay clearly more open than in a grip', () => { const sum = (p) => POSES[p].bend.flat().reduce((a, b) => a + b); expect(sum('hold')).toBeLessThan(sum('grab') * 0.85); });
  it.each(['hold', 'call', 'nudge'])('%s moves without a jump', (name) => {
    const h = createHand(), tip = V(), last = V(); for (let i = 0; i < 30; i++) h.update(0.033); h.setPose(name); const bones = []; h.object.traverse((o) => { if (o.isBone) bones.push(o); }); const bone = bones.find((b) => b.name === 'f12');
    h.object.updateMatrixWorld(true); bone.getWorldPosition(last); for (let i = 0; i < 90; i++) { h.update(0.016); h.object.updateMatrixWorld(true); bone.getWorldPosition(tip); expect(tip.toArray().every(Number.isFinite)).toBe(true); expect(tip.distanceTo(last), `${name} ${i}`).toBeLessThan(0.75); last.copy(tip); } h.dispose();
  });
});

describe('the moods of the creature', () => {
  it.each(['lion', 'wolf', 'cow', 'tiger', 'ape'])('%s knows all of them, small and grown, and stays on the ground', (kind) => {
    provide(kind, readFileSync(`public/creatures/${kind}.bin`)); const c = createCreature(kind, { quality: 'low' }); for (const m of MOODS) expect(c.actions).toContain(m);
    for (const grow of [0, 0.45, 1]) { c.setGrowth(grow); for (const m of MOODS) { c.play(m); for (let i = 0; i < 25; i++) c.update(0.08); c.object.updateMatrixWorld(true); let low = Infinity, high = -Infinity; for (const b of Object.values(c.bones)) { expect(b.matrixWorld.elements.every(Number.isFinite), `${m} ${b.name}`).toBe(true); const y = b.matrixWorld.elements[13] / c.height; low = Math.min(low, y); high = Math.max(high, y); } expect(low, `${m} at ${grow}`).toBeGreaterThan(-0.12); expect(high, `${m} at ${grow}`).toBeLessThan(1.3); } } c.dispose();
  });
  it('afraid it is lower than when it stands in the way', () => { const c = createCreature('lion', { quality: 'low' }), head = (m) => { c.play(m); for (let i = 0; i < 40; i++) c.update(0.08); return c.bones.head.getWorldPosition(V()).y; }; for (const g of [0, 0.45, 1]) { c.setGrowth(g); expect(head('cower')).toBeLessThan(head('shield') * 0.92); } c.dispose(); });
});

describe('the helpers', () => {
  it('one, the other or both, and nobody for anything else', () => { expect([helpersOf('flaum'), helpersOf('russ'), helpersOf('both'), helpersOf(''), helpersOf(undefined)]).toEqual([['flaum'], ['russ'], ADVISORS, [], []]); });
  it('both quarrel now and then, take turns and only use postures they have', () => {
    const { pause, each, lines } = QUARREL; expect(quarrel(pause - 0.1).who).toBe(''); let before = '';
    lines.forEach(([who, tone], i) => { const q = quarrel(pause + each * (i + 0.5)); expect(q).toMatchObject({ who, tone }); expect(STANCES[who][tone]).toBeTruthy(); expect(who).not.toBe(before); before = who; }); expect(quarrel(pause + each * lines.length + 1).who).toBe('');
  });
  it('are small beside it but never tiny', () => { expect(helperTall(2)).toBeLessThan(1.3); expect(helperTall(12)).toBeLessThan(12 / 3); expect(helperTall(12)).toBeGreaterThan(2.5); });
});

describe('the helpers on the screen', () => {
  const fetched = globalThis.fetch, bytes = (file) => { const b = readFileSync(`public/folk/${file}.bin`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  afterEach(() => { globalThis.fetch = fetched; Object.assign(voice, { who: '', tone: '', figures: true }); });
  const start = async () => {
    globalThis.fetch = /** @type {any} */ (async (url) => ({ ok: true, arrayBuffer: async () => bytes(url.match(/([\w-]+)\.bin$/)[1]) }));
    const sim = makeSim(), scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 16 / 9, 0.5, 2500), c = [...sim.all('creature')].find((x) => x.god === 0) ?? null; camera.position.set(256, 12, 290); camera.lookAt(256, 5, 256);
    const pet = c ?? sim.add?.({ kind: 'creature', god: 0, x: 256000, z: 256000 }), body = { trunk: V(256, 5, 256), along: V(0, 1, 0), head: V(256, 9, 256), L: V(257, 7, 256), R: V(255, 7, 256), size: 9, wide: 1.2, yaw: 0 }, bodies = new Map([[pet.id, body]]);
    const advisorRoles = new Map();
    const view = createAdvisors({ advisorRoles, scene, camera, renderer: null, quality: { tier: 'low' }, sim, world: { bodies }, hand: { x: 256, y: 10, z: 256, visible: true, holding: 0 } }), run = (sec) => { for (let t = 0; t < sec; t += 0.1) view.update(/** @type {any} */ ({ dt: 0.1, sim })); };
    return { view, run, scene, pet, body, advisorRoles, ready: async () => { run(0.1); for (let i = 0; i < 100 && view.stats.state === 'loading'; i++) await new Promise((r) => { setTimeout(r, 20); }); for (let i = 0; i < 400 && view.stats.state === 'building'; i++) run(0.05); } };
  };
  const of = (view, name) => view.stats.figures.find((f) => f.name === name);
  it('sit at its shoulders, one on each side, follow it and leave with the choice', async () => {
    const { view, run, pet, body, ready } = await start(); pet.helper = 'both'; await ready(); run(3);
    const [f, r] = ADVISORS.map((n) => of(view, n)); expect([f.at, r.at]).toEqual(['seat', 'seat']); expect(f.shown).toBe(1); expect(f.seat.x).toBeLessThan(255); expect(r.seat.x).toBeGreaterThan(257); expect(f.seat.y).toBeGreaterThan(6.5);
    for (const v of ['trunk', 'head', 'L', 'R']) body[v].x += 6; run(3); expect(of(view, 'flaum').seat.x).toBeGreaterThan(259);
    pet.helper = 'russ'; run(2); expect([of(view, 'flaum').shown, of(view, 'russ').shown]).toEqual([0, 1]); pet.helper = ''; run(2); expect(view.stats.visible).toBe(false); view.dispose();
  });
  it('keeps only the other helper on the creature when one belongs to the mission', async () => {
    const { view, run, pet, advisorRoles, scene, ready } = await start();
    advisorRoles.set('flaum', {});
    pet.helper = 'both';
    await ready();
    run(3);
    expect([of(view, 'flaum').shown, of(view, 'russ').shown]).toEqual([0, 1]);
    expect(of(view, 'russ').at).toBe('seat');
    scene.updateMatrixWorld(true);
    scene.traverse(o => expect(o.matrixWorld.elements.every(Number.isFinite), o.name).toBe(true));
    voice.who = 'russ';
    run(3);
    expect(of(view, 'russ').at).toBe('hand');
    expect(of(view, 'flaum').shown).toBe(0);
    view.dispose();
  });
  it('there is only one of each: a word to the player calls them to the hand, afterwards they go back', async () => {
    const { view, run, pet, scene, ready } = await start(); pet.helper = 'flaum'; await ready(); run(2); expect(of(view, 'flaum').at).toBe('seat'); voice.who = 'russ'; voice.tone = 'calm'; run(3); expect([of(view, 'flaum').at, of(view, 'russ').at]).toEqual(['hand', 'hand']); expect(of(view, 'flaum').shown).toBe(1);
    voice.who = ''; run(5); expect([of(view, 'flaum').at, of(view, 'flaum').shown, of(view, 'russ').shown]).toEqual(['seat', 1, 0]); scene.updateMatrixWorld(true); scene.traverse((o) => expect(o.matrixWorld.elements.every(Number.isFinite), o.name).toBe(true)); view.dispose();
  });
  it('sit with it even when the figures beside the hand are switched off, and a remark ends by itself', async () => {
    voice.figures = false; const { view, run, pet, ready } = await start(); run(1); expect(view.stats.state).toBe('none'); pet.helper = 'russ'; await ready(); run(1); view.event({ type: 'helperSays', id: pet.id, who: 'russ', tone: 'against' }); expect(view.stats.remark?.who).toBe('russ'); run(REMARK + 0.5); expect(view.stats.remark).toBeNull(); expect(of(view, 'russ').shown).toBe(1); view.dispose();
  });
});

describe('the favourite blanket', () => {
  const flat = (x, z) => 3 + 0.1 * Math.sin(x) + 0.05 * z, make = () => { const parent = new T.Group(), b = createBlanket(parent); return { parent, b, cloth: () => b.group.children[0].geometry }; };
  it('lies on the ground, wide enough for its creature, and never below it', () => {
    const { b, cloth } = make(); for (const size of [2, 12]) for (const evil of [0, 1]) { b.update({ r: 30000 }, flat, 1, { x: 100, z: 80, size }, evil); const p = cloth().attributes.position; let wide = 0;
      for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; expect(Number.isFinite(x + y + z)).toBe(true); expect(y - flat(x, z)).toBeGreaterThan(-0.12); expect(y - flat(x, z)).toBeLessThan(1); wide = Math.max(wide, Math.hypot(x - 100, z - 80)); } expect(wide).toBeGreaterThan(sideFor(size) * 0.5); expect(wide).toBeLessThan(sideFor(size)); }
    b.dispose();
  });
  it('is gone without a home and lies before a building, not in it', () => { const { b, cloth, parent } = make(); b.update(null, flat, 1, { x: 0, z: 0 }, 0); expect(b.group.visible).toBe(false); b.update({ r: 30000 }, flat, 1, { x: 100, z: 80, off: 9 }, 0); cloth().computeBoundingBox(); expect(cloth().boundingBox.min.z).toBeGreaterThan(85); b.dispose(); expect(parent.children).toHaveLength(0); });
  it('has other colours for good and evil and for every role', () => { const { b, cloth } = make(), mean = (evil, role) => { b.update({ r: 30000 }, flat, 1, { x: 0, z: 0 }, evil, role); const c = cloth().attributes.color.array; let n = 0; for (const x of c) n += x; return n / c.length; }; expect(mean(1, 'free')).toBeLessThan(mean(0, 'free') * 0.6); expect(mean(0, 'fight')).not.toBeCloseTo(mean(0, 'build'), 2); b.dispose(); });
});

describe('soldiers who give up', () => {
  const person = createdPerson();
  it('bend down, stand up with open hands and have no weapon any more', () => {
    const at = (t) => GESTURES.yield(person, t, true); expect(at(0.2).things).toEqual([{ kind: 'sword', hand: 'R' }]); expect(at(YIELD.drop - 0.1).hands.R.p.y).toBeLessThan(0.45); expect(at(YIELD.drop + 0.1)).toMatchObject({ plain: true, things: [] });
    const up = at(2.6); expect(up.hands.L.p.y).toBeGreaterThan(1.1); expect(up.lean).toBeLessThan(0.1); expect(at(6).hands.L.p.y).toBeLessThan(0.95);
  });
  it('the crowd knows it, but whoever walks on walks', () => { expect(actionOf({ anim: 'yield' }, 'stand', true)).toBe('yield'); expect(actionOf({ anim: 'yield', job: '' }, 'walk', true)).toBe('walk'); expect(playOf('yield', false, {}, true)).toBe('yield'); });
  it('from afar they kneel and then raise their hands: never flat like the fallen, at every distance and good or evil', () => {
    const top = (name, g) => { const p = pose(name, 0.3, g); return place(p, 2, [0, 1.7, 0])[1]; }, hand = (name, limb, g) => place(pose(name, 0.3, g), limb, [limb === 3 ? 0.18 : -0.18, 0.88, 0])[1];
    for (const g of [0, 1]) {
      expect(top('dead', g)).toBeLessThan(0.5); expect(top('laydown', g)).toBeGreaterThan(0.85); expect(top('laydown', g)).toBeLessThan(1.4); expect(hand('laydown', 4, g)).toBeLessThan(0.45);
      expect(top('surrender', g)).toBeGreaterThan(1.6); for (const limb of [3, 4]) expect(hand('surrender', limb, g)).toBeGreaterThan(1.75); expect(hand('surrender_shield', 4, g)).toBeGreaterThan(1.75); expect(hand('surrender_shield', 3, g)).toBeLessThan(1.2);
    }
    expect([-0.1, 0, YIELD.drop, YIELD.drop + 0.2, 9].map((t) => yieldAs(t))).toEqual(['idle', 'laydown', 'laydown', 'surrender', 'surrender']); expect(yieldAs(9, true)).toBe('surrender_shield');
  });
  it('the simulation has them down while they give up: they are drawn giving up, not asleep', () => {
    expect([liesFlat({ act: 'down', anim: 'yield' }), liesFlat({ act: 'down', anim: 'sleep' }), liesFlat({ act: 'idle', anim: 'stand' })]).toEqual([false, true, false]);
    expect(actionOf({ act: 'down', anim: 'yield', job: 'soldier' }, 'stand', 1)).toBe('yield');
  });
  it('not all at one beat: up to half a second apart, near, far and for the weapon alike', () => { const at = [1, 2, 3, 4, 5, 6].map((id) => yielding(1.4, share(id))); expect(new Set(at.map((t) => t.toFixed(2))).size).toBe(6); expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(0.2); for (const t of at) expect(t).toBeGreaterThan(1.4 - YIELD.late - 1e-9); });
  it('an archer without a platoon lays down a bow, a crew nothing', () => {
    const sim = makeSim(), men = ['bow', 'catapult'].map((arm, i) => ({ arm, p: sim.add({ kind: 'person', x: 200000 + i * 2000, z: 200000, rot: 0, anim: 'yield', job: 'soldier' }) })), view = createLaidArms({ sim, scene: new T.Scene(), align: { at: () => 1 } });
    view.update(); sim.tick++; for (const { arm, p } of men) view.event({ type: 'yielded', id: p.id, arm }); for (const { p } of men) p.anim = 'stand'; view.update(); for (const { arm, p } of men) { p.anim = 'yield'; view.event({ type: 'yielded', id: p.id, arm }); } for (let i = 0; i < 20; i++) { sim.tick++; view.update(); } expect(view.stats.laid.map((w) => w.kind)).toEqual(['bow']); view.dispose();
  });
  it('their weapons lie before their feet, one for each, and are gone after a while', () => {
    const sim = makeSim(), men = [1, 2, 3].map((i) => sim.add({ kind: 'person', x: 200000 + i * 2000, z: 200000, rot: 0, anim: 'stand', job: 'soldier' })), scene = new T.Scene(), view = createLaidArms({ sim, scene, align: { at: () => 1 } }), pass = (n) => { for (let i = 0; i < n; i++) { sim.tick++; view.update(); } };
    pass(3); for (const p of men) p.anim = 'yield'; pass(8); expect(view.stats.laid).toHaveLength(0); pass(12); expect(view.stats.laid).toHaveLength(3); pass(40); expect(view.stats.laid).toHaveLength(3); expect(view.stats.laid[0].z).toBeGreaterThan(200.3);
    for (const p of men) { p.anim = 'stand'; p.job = ''; } pass(LAID.stay + 5); expect(view.stats.laid).toHaveLength(0); view.dispose(); expect(scene.children).toHaveLength(0);
  });
});
