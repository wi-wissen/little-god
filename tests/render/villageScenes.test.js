import { PEOPLES } from '../../src/sim/data/peoples.js';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { ACTIONS } from '../../src/render/models/folk/poses.js';
import { known, mix, play } from '../../src/render/near/acts.js';
import { CAST } from '../../src/render/near/cast.js';
import { headOf } from '../../src/render/near/faces.js';
import { SCENES } from '../../src/render/near/scenes.js';
import { shown } from '../../src/render/near/shown.js';
import { ACTS, STACK, TUG, pulled, stoneOf, towerY } from '../../src/render/near/villageActs.js';
import { createProp, placeProp, PROPS } from '../../src/render/near/props.js';
import { createLoad, placeTool } from '../../src/render/near/loads.js';
import { ALL_SCENES, GUESTS, VILLAGE, VillageStage, crowdOf, folk, readyScenes, seats, watching } from '../../src/render/near/villageScenes.js';
import { bodyOf } from './helpers-body.js';

const DT = 0.05, { hypot } = Math, human = (n) => { const b = readFileSync(new URL(`../../public/folk/human-${n}-1.bin`, import.meta.url)); return createHuman(unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); };
function animal(x, z) {
  const o = { at: { x, y: 0, z, yaw: 0 }, goal: null, clips: [], freed: 0, lost: false, step() { if (!o.goal) return; const dx = o.goal[0] - o.at.x, dz = o.goal[1] - o.at.z, d = hypot(dx, dz), s = Math.min(d, 1.2 * DT); if (d < 0.05) { o.goal = null; return; } o.at.x += (dx / d) * s; o.at.z += (dz / d) * s; },
    get arrived() { return !o.goal; }, go(gx, gz) { if (o.lost) return false; o.goal = [gx, gz]; return true; }, play(act) { o.clips.push(act); return true; }, face(yaw) { o.at.yaw = yaw; return true; }, free() { o.freed++; } }; return o;
}
function town(names, people, { pets = true, align = 1, ...more } = {}) {
  const lent = [], stage = new VillageStage({ names, free: () => true, borrow: (_, x, z) => { if (!pets) return null; const a = animal(x + 4, z - 2); lent.push(a); return a; }, ...more }), all = people.map(([person, x, z, p], i) => ({ id: i + 1, person, x, y: 0, z, p: { act: 'idle', anim: 'stand', ...p } }));
  const o = { stage, all, lent, shown: new Map(), run(seconds, see) { for (let t = 0; t < seconds; t += DT) { stage.begin(DT, [0, 2, 6]); for (const c of all) { const a = stage.place(c.id, c.person, c.p, c, 0, align, !!c.away); o.shown.set(c.id, a ? { x: a.x, z: a.z, name: a.name } : { x: c.x, z: c.z, name: null }); } for (const b of lent) b.step(); stage.things(); stage.end(); see?.(o.shown); } return o; } }; return o;
}
const pick = (name) => { const taken = new Set(); return Object.values(ALL_SCENES[name].roles).map((r) => { const n = r.who.find((x) => !taken.has(headOf(x))); taken.add(headOf(n)); return n; }); };

describe('scenes of the peoples: the table', () => {
  it('two for each people, played by its own people', () => {
    for (const people of PEOPLES) { const own = Object.values(VILLAGE).filter((s) => s.people === people); expect(own).toHaveLength(2); for (const s of own) { expect(s.roles[s.lead]).toBeTruthy(); for (const n of s.roles[s.lead].who) expect(CAST[n][0]).toBe(people); } }
    expect(folk('lindra', 'adult', 1)).toContain('weaver'); expect(folk('lindra', 'adult', 1)).not.toContain('priestess'); expect(folk('lindra', 'adult', 1)).not.toContain('mira-21');
  });
  it('is complete, and the evil version is the same story in another tone', () => {
    for (const [name, s] of Object.entries(VILLAGE)) {
      expect(SCENES[name]).toBeUndefined(); expect(s.long, name).toBeGreaterThanOrEqual(15); expect(s.long, name).toBeLessThanOrEqual(30); let differs = 0;
      for (const [role, r] of Object.entries(s.roles)) { expect(r.who.length, `${name} ${role}`).toBeGreaterThan(0); expect(r.acts[0][0]).toBe(0); expect(r.acts[0][3].at).toBeTruthy(); r.acts.forEach((a, i) => { for (const n of [a[1], a[2]]) { expect(known(n), n).toBe(true); expect(ACTIONS[crowdOf(n)], n).toBeTruthy(); } if (a[1] !== a[2]) differs++; expect(a[0]).toBeLessThan(s.long - 1.5); if (i) expect(a[0]).toBeGreaterThan(r.acts[i - 1][0]); for (const to of [a[3]?.face, a[3]?.look]) if (typeof to === 'string') expect(s.roles[to]).toBeTruthy(); }); }
      expect(differs, name).toBeGreaterThan(2);
    }
    expect(readyScenes(CAST, () => true)).toEqual(Object.keys(ALL_SCENES));
  });
  it('every one plays through, good and evil', () => {
    for (const name of Object.keys(VILLAGE)) for (const align of [1, 0]) { const o = town([name], pick(name).map((n, i) => [n, i * 2 - 1, i]), { align }), seen = new Set(); let done = 0; o.run(8 + VILLAGE[name].long, (all) => { for (const a of all.values()) if (a.name) seen.add(a.name); done = Math.max(done, o.stage.scene?.t ?? 0); }); expect(done, name).toBeGreaterThan(VILLAGE[name].long - 0.2); for (const r of Object.values(VILLAGE[name].roles)) for (const a of r.acts) expect(seen, name).toContain(a[align ? 1 : 2]); o.stage.clear(); }
  });
});

describe('guests', () => {
  const four = [['baker', -1, 0], ['girl', 1, 0], ['weaver', -4, -2], ['boy', 4, -2], ['porter', 3, 3.5], ['smith', -3, -4]];
  it('onlookers and a child stop, stand behind the players, do as they do and go on afterwards; the table stays as it is', () => {
    const before = JSON.stringify(VILLAGE), o = town(['juggler'], four), names = new Map(), at = new Map(); let most = 0, fastest = 0, last = null;
    o.run(8 + VILLAGE.juggler.long + 12, (all) => { const s = o.stage.scene; for (const [id, a] of all) { if (a.name) names.set(id, (names.get(id) ?? new Set()).add(a.name)); if (last) fastest = Math.max(fastest, hypot(a.x - last.get(id).x, a.z - last.get(id).z) / DT); } last = new Map([...all].map(([k, v]) => [k, { ...v }])); if (!s) return; const g = [...o.stage.actors.values()].filter((a) => a.guest && a.role); most = Math.max(most, g.length); for (const a of g) if (a.there) at.set(a.id, (a.x - s.x) * s.sin + (a.z - s.z) * s.cos); });
    expect(most).toBe(GUESTS.most); expect(at.size).toBe(3); for (const z of at.values()) expect(z).toBeLessThan(0.1); expect(fastest).toBeLessThan(5.1); expect(names.get(4)).toContain('ape-juggle'); expect(names.get(3)).toContain('laugh'); expect(names.get(3)).toContain('wave');
    expect(o.stage.actors.size).toBe(0); expect(shown.size).toBe(0); for (const c of o.all) expect(o.shown.get(c.id)).toMatchObject({ x: c.x, z: c.z }); expect(JSON.stringify(VILLAGE)).toBe(before);
  });
  it('one who has to leave leaves alone; a player who leaves ends it', () => {
    for (const change of [(c) => { c.p.act = 'flee'; }, (c) => { c.away = true; }, (c) => { c.x += 40; }]) { const o = town(['juggler'], four).run(16), guest = [...o.stage.actors.values()].find((a) => a.guest); expect(guest).toBeTruthy(); change(o.all[guest.id - 1]); o.run(0.2); expect(o.stage.scene).toBeTruthy(); expect(o.stage.actors.get(guest.id)?.role ?? '').toBe(''); change(o.all[0]); o.run(0.2); expect(o.stage.scene).toBe(null); o.stage.clear(); }
    const o = town(['juggler'], four).run(16), guest = [...o.stage.actors.values()].find((a) => a.guest); o.all.splice(guest.id - 1, 1); o.run(0.2); expect(o.stage.scene).toBeTruthy(); o.stage.clear();
  });
  it('never the same face twice, nobody on low quality, nobody without room', () => {
    const o = town(['juggler'], [...four.slice(0, 2), ['fjell-girl', 3, -2], ['ash-girl', -3, -2], ['boy', 4, -3], ['fjell-boy', -4, -3]]).run(20), heads = [...o.stage.actors.values()].map((a) => headOf(a.person)); expect(new Set(heads).size).toBe(heads.length); expect(heads).toContain('boy'); o.stage.clear();
    const low = town(['juggler'], four, { guests: 0 }).run(20); expect(low.stage.actors.size).toBe(2); expect(low.lent).toHaveLength(0); low.stage.clear();
    const tight = town(['juggler'], four, { free: (x, z) => hypot(x, z) < 1.6 || z > 1.4 }).run(20); expect([...tight.stage.actors.values()].filter((a) => a.guest)).toHaveLength(0); tight.stage.clear();
  });
  it('a dog comes along, nobody waits for it, and it is given back; without one it goes on as well', () => {
    const two = [['fjell-carpenter', -1, 0], ['fjell-shepherdess', 1, 0]], o = town(['tug'], two).run(32), [dog] = o.lent; expect(o.lent).toHaveLength(1); expect(dog.freed).toBe(1); expect(dog.clips.length).toBeGreaterThan(1);
    const lost = town(['tug'], two).run(8); lost.lent[0].lost = true; lost.run(12); expect(lost.stage.scene?.t).toBeGreaterThan(12); lost.stage.clear();
    const none = town(['tug'], two, { pets: false }).run(15); expect(none.stage.scene).toBeTruthy(); none.stage.clear();
  });
  it('seats keep clear of the players and the camera; what an onlooker does follows the lead', () => {
    for (const [name, s] of Object.entries(ALL_SCENES)) { const all = seats(s); for (const [x, z] of all) { expect(z, name).toBeLessThan(0.1); for (const r of Object.values(s.roles)) for (const a of r.acts) if (a[3]?.at) expect(hypot(a[3].at[0] - x, a[3].at[1] - z), name).toBeGreaterThan(0.6); } const lead = s.roles[s.lead ?? Object.keys(s.roles)[0]]; for (const child of [true, false]) { const acts = watching(lead.acts, { child, long: s.long, line: {} }); acts.forEach((a, i) => { expect(known(a[1]) && known(a[2]), `${a}`).toBe(true); if (i) expect(a[0]).toBeGreaterThan(acts[i - 1][0]); }); } }
  });
  it('nobody is touched and a pause stands still', () => { const o = town(['juggler'], four).run(15), all = JSON.stringify(o.all), { t } = o.stage.scene, at = () => JSON.stringify([...o.stage.actors.values()].map((a) => [a.x, a.z])), before = at(); for (let i = 0; i < 5; i++) { o.stage.begin(0, [0, 2, 6]); for (const c of o.all) o.stage.place(c.id, c.person, c.p, c, 0, 1, false); o.stage.end(); } expect(o.stage.scene.t).toBe(t); expect(at()).toBe(before); expect(JSON.stringify(o.all)).toBe(all); o.stage.clear(); });
});

describe('scenes of the peoples: gestures and things', () => {
  // Everybody who may play it
  const who = {}; for (const s of Object.values(VILLAGE)) for (const r of Object.values(s.roles)) for (const a of r.acts) for (const n of [a[1], a[2]]) if (ACTS[n]) for (const p of r.who) if (headOf(p) === p) (who[p] ??= new Set()).add(n); for (const c of ['girl', 'boy']) for (const n in ACTS) if (n.startsWith('ape-')) who[c].add(n);
  it('hands and feet reach their places, no arm goes through the body, nothing jumps', () => {
    const wrong = new Map();
    for (const [n, acts] of Object.entries(who)) { const p = human(n), body = bodyOf(p); for (const name of acts) for (const good of [true, false]) {
      let last = null; for (let t = 0; t < (name === 'stack' ? 13 : 7); t += 0.1) {
        const o = play(name, p, { t, since: t, way: 0, seed: 0, good, child: CAST[n][2] === 'child', hand: false, mood: 60 }); o.look ??= new T.Vector3(0, p.height * 0.9, 3); p.pose(t, o); const m = body.measure(o), note = (k, v) => { const key = `${n} ${name} ${good} ${k}`; if (!wrong.has(key) || +wrong.get(key) < v) wrong.set(key, v.toFixed(3)); };
        for (const k in body.bad) if (m[k] > body.bad[k]) note(k, m[k]); if (last) for (const s of ['L', 'R']) { const d = last.hands[s].p.distanceTo(o.hands[s].p); if (d > (name === 'ape-forge' ? 0.6 : 0.3)) note('jumps', d); } last = o; // the same as for `forge`
        for (const it of o.things ?? []) expect(PROPS.has(it.kind) || it.kind === 'stool', it.kind).toBe(true);
      }
    } }
    expect(Object.fromEntries(wrong)).toEqual({});
  }, 60000);
  const baker = human('baker'), elder = human('elder');
  it('every thing can be drawn and stands where it belongs', () => {
    for (const p of [baker, elder]) for (const name in ACTS) for (const good of [true, false]) for (const t of [0, 1, 3, 9]) { const o = ACTS[name](p, t, good); p.pose(t, { look: new T.Vector3(0, 1.5, 3), ...o }); for (const it of o.things ?? []) { const g = PROPS.has(it.kind) ? placeProp(createProp(it.kind), it, o, p) : placeTool(createLoad(it.kind), it, o, p); g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g); expect(Number.isFinite(b.min.x + b.max.y), `${name} ${it.kind}`).toBe(true); expect(b.min.y, `${name} ${it.kind}`).toBeGreaterThan(-0.05); } }
  });
  it('the loaves fly without a jump and are caught by the hands', () => { for (const good of [true, false]) { let last = null, caught = 0; for (let t = 0; t < 8; t += 0.01) { const o = ACTS.juggle(baker, t, good), { at } = o.things[0]; if (last) at.forEach((a, i) => expect(hypot(...a.map((x, k) => x - last[i][k])), `${good} ${t}`).toBeLessThan(0.05)); last = at; if (at.some((a) => hypot(a[0] - o.hands.L.p.x, a[1] - 0.045 - o.hands.L.p.y, a[2] - o.hands.L.p.z) < 0.01)) caught++; } expect(caught).toBeGreaterThan(300); } });
  it('both ends of the rope meet in the middle, what one gains the other loses', () => { for (let t = 0; t < 12; t += 0.3) { const a = ACTS.tug(baker, t, true).things[0], b = ACTS.tugged(elder, t, true).things[0]; expect(a.y).toBe(b.y); expect(a.to + b.to).toBe(2 * TUG); expect(a.high).toBe(b.high); expect(b.from - (0.28 * elder.height) / 1.68 + 0.1).toBeCloseTo(pulled(t, true), 6); } });
  it('the rope meets also between a tall and a small one on a slope', () => { const world = (p, f, size, y, up) => { p.shown = size; p.rise = (z) => up * z; const r = f(p, 5, true).things[0]; delete p.shown; delete p.rise; return [r.to * size, y + r.high * size]; }, a = world(baker, ACTS.tug, 1.07, 0, 0.1), b = world(elder, ACTS.tugged, 0.93, 0.2 * TUG, -0.1); expect(a[0]).toBeCloseTo(TUG); expect(b[0]).toBeCloseTo(TUG); expect(a[1]).toBeCloseTo(b[1]); });
  it('the wreath goes from the hands onto the head at the same moment', () => { const g = createProp('wreath'); for (const good of [true, false]) for (let t = 0; t < 6; t += 0.1) { const a = ACTS.crown(baker, t, good).things.length, b = ACTS.crowned(elder, t, good); expect(a + b.things.length).toBe(1); if (b.things.length) { elder.pose(t, { look: new T.Vector3(0, 1.5, 3), ...b }); placeProp(g, b.things[0], b, elder); expect(g.position.y).toBeGreaterThan(elder.height - 0.16); expect(g.position.y).toBeLessThan(elder.height + 0.01); expect(Math.abs(g.position.z - elder.bones.head.getWorldPosition(new T.Vector3()).z)).toBeLessThan(0.08); } } });
  it('the tower grows stone by stone; good: it lies on the ground, evil: it stands', () => {
    const count = (t) => ACTS.stack(baker, t, true).things[0].stones; expect(count(0)).toBe(0); expect(count(STACK.every * STACK.stones - 0.05)).toBe(STACK.stones); for (let i = 1; i < STACK.stones; i++) expect(towerY(i)).toBeGreaterThan(towerY(i - 1));
    const g = createProp('tower'), stones = g.children.slice(1), low = (it) => { placeProp(g, it, null, baker); return stones.map((o, i) => o.position.y - stoneOf(i).h / 2); }; expect(low(ACTS.stacked(baker, 5, false).things[0]).at(-1)).toBeCloseTo(towerY(STACK.stones - 1)); const down = low(ACTS.topple(baker, 3).things[0]); for (const y of down.slice(1)) expect(y).toBeCloseTo(0, 3); expect(down[0]).toBeCloseTo(STACK.top);
  });
  it('every gesture mixes with every other one', () => { const all = Object.values(ACTS).map((f) => f(baker, 1, true)); for (const a of all) for (const b of all) expect(Number.isFinite(mix(a, b, 0.5).hands.L.p.x)).toBe(true); });
});
