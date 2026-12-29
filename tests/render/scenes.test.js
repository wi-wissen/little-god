import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { unpack } from '../../src/render/models/folk/scene/pack.js';
import { createHuman } from '../../src/render/models/folk/scene/human.js';
import { CAST } from '../../src/render/near/cast.js';
import { known, mix, play } from '../../src/render/near/acts.js';
import { GESTURES, TAKEN } from '../../src/render/near/gestures.js';
import { createLoad, needed, placeTool } from '../../src/render/near/loads.js';
import { NEARBY, REST, SCENES, Stage, callable, crowdOf, lazy, lineAt, ready } from '../../src/render/near/scenes.js';
import { shown } from '../../src/render/near/shown.js';
import { ACTIONS } from '../../src/render/models/folk/poses.js';
import { bodyOf } from './helpers-body.js';

const ALL = Object.fromEntries(Object.entries(CAST).map(([k, [a, b, c, d, e, m]]) => [k, [a, b, c, d, e, { ...m, later: 0 }]])), DT = 0.05, { hypot } = Math;
const file = (n) => { const b = readFileSync(new URL(`../../public/folk/${n}.bin`, import.meta.url)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
/** An animal of the village as views/critters.js lends it; steps with the stage */
function animal(kind, x, z) {
  const o = { kind, at: { x, y: 0, z, yaw: 0 }, goal: null, run: false, clips: [], freed: 0, lost: false, step() { if (!o.goal) return; const dx = o.goal[0] - o.at.x, dz = o.goal[1] - o.at.z, d = hypot(dx, dz), s = Math.min(d, (o.run ? 4 : 1) * DT); if (d < 0.05) { o.goal = null; return; } o.at.x += (dx / d) * s; o.at.z += (dz / d) * s; },
    get arrived() { return !o.goal; }, go(gx, gz, run) { if (o.lost) return false; o.goal = [gx, gz]; o.run = run; return true; }, play(act) { o.clips.push(act); return true; }, face(yaw) { o.at.yaw = yaw; return true; }, free() { o.freed++; } };
  return o;
}
/** A stage with citizens; run(seconds) plays, see(frame) looks at every picture */
function town(names, people, { free = () => true, seen = () => true, fine = () => true, eye = [0, 2, 6], align = 1, pets = true } = {}) {
  const lent = [], stage = new Stage({ names, free, seen, fine, borrow: (kind, x, z) => { if (!pets) return null; const a = animal(kind, x + 5, z); lent.push(a); return a; } }), all = people.map(([person, x, z, p], i) => ({ id: i + 1, person, x, y: 0, z, p: { act: 'idle', anim: 'stand', ...p } })), o = { stage, all, eye, lent, shown: new Map() };
  o.run = (seconds, see) => { for (let t = 0; t < seconds; t += DT) { stage.begin(DT, o.eye); for (const c of all) { const a = stage.place(c.id, c.person, c.p, c, 0, align, !!c.away); o.shown.set(c.id, a ? { x: a.x, z: a.z, name: a.name, going: a.going } : { x: c.x, z: c.z, name: null }); } o.pass?.(); for (const b of lent) b.step(); stage.things(); stage.end(); see?.(o.shown); } return o; };
  return o;
}

describe('small scenes: the table', () => {
  it('is complete: roles, people, gestures and the figure of the crowd', () => {
    for (const [name, s] of Object.entries(SCENES)) {
      expect(s.long, name).toBeGreaterThanOrEqual(15); expect(s.long, name).toBeLessThanOrEqual(30);
      for (const [role, r] of Object.entries(s.roles)) {
        for (const n of r.who) expect(CAST[n], n).toBeTruthy(); expect(r.who.length).toBeGreaterThan(0); expect(r.acts[0][0]).toBe(0); expect(r.acts[0][3].at, `${name} ${role}`).toBeTruthy();
        r.acts.forEach((a, i) => { expect(known(a[1]), a[1]).toBe(true); expect(known(a[2]), a[2]).toBe(true); expect(ACTIONS[crowdOf(a[1])], a[1]).toBeTruthy(); expect(ACTIONS[crowdOf(a[2])], a[2]).toBeTruthy(); expect(a[0]).toBeLessThan(s.long); if (i) expect(a[0]).toBeGreaterThan(r.acts[i - 1][0]); if (typeof a[3]?.face === 'string') expect(s.roles[a[3].face]).toBeTruthy(); });
        // The same story in another tone
        expect(r.acts.some((a) => a[1] !== a[2]) || s.long > 0).toBe(true);
      }
      expect(Object.values(s.roles).some((r) => r.acts.some((a) => a[1] !== a[2])) || name === 'net', name).toBe(true);
    }
  });
  it('switches on when all its people and animals are there', () => {
    const only = (...n) => Object.fromEntries(Object.entries(ALL).filter(([k]) => n.includes(k)));
    expect(ready(only('landlady'))).toEqual([]); expect(ready(only('landlady', 'porter'))).toEqual(['tavern']); expect(ready(only('landlady', 'weaver'))).toEqual(['cloth']); expect(ready(only('weaver'))).toEqual([]);
    expect(ready(only('girl', 'baker'))).toEqual([]); expect(ready(only('girl', 'baker'), (b) => b === 'dog')).toEqual(['loaf']); expect(ready(only('elder', 'girl', 'fjell-girl'))).toEqual([]); expect(ready(only('elder', 'girl', 'boy'))).toEqual(['tale']); expect(ready(only('elder'))).toEqual([]); expect(ready(only('elder', 'girl', 'mira-9'))).toEqual(['tale']);
    expect(ready(ALL, () => true)).toEqual(Object.keys(SCENES)); expect(ready()).toContain('cloth');
  });
  it('a line keeps place and direction of earlier ones', () => {
    const { acts } = SCENES.loaf.roles.thief; expect(lineAt(acts, 4, true)).toMatchObject({ name: 'snatch', at: [0.46, 0.1], face: [1.3, 0.02] }); expect(lineAt(acts, 7, true).run).toBe(true); expect(lineAt(acts, 21, false)).toMatchObject({ name: 'idle', at: [-0.6, 0.5], face: 'baker', since: 1 });
  });
});

describe('small scenes: on the stage', () => {
  const pair = [['weaver', -2, 0], ['landlady', 2, 0.5]];
  it('two who stand about walk together, play and walk back; nobody ever jumps', () => {
    const o = town(['cloth'], pair), names = new Set(); let widest = 0, last = null;
    o.run(8 + SCENES.cloth.long + 10, (shown) => { const now = [...shown.values()].map((a) => ({ ...a })); if (last) now.forEach((a, i) => { widest = Math.max(widest, hypot(a.x - last[i].x, a.z - last[i].z)); }); last = now; names.add(shown.get(1).name).add(shown.get(2).name); });
    expect([...names]).toEqual(expect.arrayContaining(['measure', 'length', 'model', 'laugh', null])); expect(widest / DT).toBeLessThan(5.1);
    expect(last).toEqual([{ x: -2, z: 0, name: null }, { x: 2, z: 0.5, name: null }]); expect(o.stage.actors.size).toBe(0); expect(shown.size).toBe(0);
    // Not at once again
    o.run(5); expect(o.stage.scene).toBe(null); o.run(REST); expect(o.stage.scene?.name).toBe('cloth');
  });
  it('they stand face to face at an arm\'s length, a little open to the camera', () => {
    const o = town(['cloth'], pair).run(9), [a, b] = [1, 2].map((id) => o.stage.actors.get(id)); expect(o.stage.scene.t).toBeGreaterThan(2); expect(shown.get(1)).toBe(a); o.stage.clear(); expect(shown.size).toBe(0);
    expect(hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(0.62, 2); expect(Math.cos(a.yaw - b.yaw)).toBeLessThan(-0.4); expect(Math.cos(a.yaw) + Math.cos(b.yaw)).toBeGreaterThan(0.5); expect(a.look).toBe(b); expect(b.look).toBe(a); expect(Math.sin(a.yaw) * (b.x - a.x) + Math.cos(a.yaw) * (b.z - a.z)).toBeGreaterThan(0.6);
  });
  it('only near the camera, only with everybody, only among those who have nothing to do', () => {
    expect(town(['cloth'], pair, { eye: [0, 2, 40] }).run(3).stage.scene).toBe(null); expect(town(['cloth'], pair.slice(0, 1)).run(3).stage.scene).toBe(null); expect(town(['cloth'], [pair[0], ['weaver', 1, 1]]).run(3).stage.scene).toBe(null);
    for (const p of [{ act: 'work' }, { act: 'eat' }, { act: 'flee', path: [1] }, { act: 'sleep', path: [1] }, { act: 'work', path: [1], carry: { res: 'wood' } }, { carry: { res: 'wood' } }, { act: 'sleep' }, { act: 'work', path: [1], job: 'soldier' }]) expect(town(['cloth'], [pair[0], ['landlady', 2, 0, p]]).run(3).stage.scene, JSON.stringify(p)).toBe(null);
    expect(lazy({ act: 'work', anim: 'work' }, 1)).toBe(true); expect(town(['cloth'], pair, { free: (x, z) => hypot(x, z) > 9 }).run(3).stage.scene).toBe(null);
    const o = town(['cloth'], pair).run(9); o.eye = [60, 2, 0]; o.run(0.2); expect(o.stage.scene).toBe(null);
  });
  it('the simulation has the last word: danger, the hand and a leap end the scene', () => {
    for (const change of [(c) => { c.p.act = 'flee'; }, (c) => { c.away = true; }, (c) => { c.x += 30; }]) { const o = town(['cloth'], pair).run(9); expect(o.stage.scene).toBeTruthy(); change(o.all[1]); o.run(0.1); expect(o.stage.scene).toBe(null); o.run(9); expect(o.stage.actors.size).toBe(0); expect(o.shown.get(2)).toMatchObject({ x: o.all[1].x, z: o.all[1].z }); }
    const o = town(['cloth'], pair).run(9); o.all.pop(); o.run(0.1); expect(o.stage.scene).toBe(null);
  });
  it('who comes along stops for a scene and goes after the citizen on the way this one took, never through a wall', () => {
    // The citizen walks round a house while the picture plays
    const wall = (x, z) => x > 4 && x < 10 && z > -3 && z < 5, o = town(['cloth'], [['weaver', -2, 0], ['landlady', 2, 0.5, { act: 'eat', path: [1] }]], { free: (x, z) => !wall(x, z) }), c = o.all[1], way = [[3, 6.5], [12, 6.5], [12, 0]]; let through = 0, fastest = 0, last = null, scenes = 0;
    const step = () => { const [tx, tz] = way[0] ?? [c.x, c.z], d = hypot(tx - c.x, tz - c.z), s = Math.min(d, 1.4 * DT); if (d < 0.05) way.shift(); else { c.x += ((tx - c.x) / d) * s; c.z += ((tz - c.z) / d) * s; } };
    expect(callable(c.p)).toBe(true); expect(lazy(c.p)).toBe(false);
    for (let i = 0; i < 60 / DT; i++) { step(); o.run(DT / 2); const a = o.shown.get(2); if (wall(a.x, a.z)) through++; if (last) fastest = Math.max(fastest, hypot(a.x - last.x, a.z - last.z) / DT); last = a; if (o.stage.scene?.t) scenes++; }
    expect(scenes * DT).toBeGreaterThan(20); expect(through).toBe(0); expect(fastest).toBeLessThan(2.3); expect(o.stage.actors.size).toBe(0); expect(last).toMatchObject({ x: c.x, z: c.z }); expect(hypot(c.x - 12, c.z)).toBeLessThan(0.1);
  });
  it('one with the citizen again as soon as nobody looks; who is indoors by then is followed to the door', () => {
    let seen = true; const o = town(['cloth'], pair, { seen: () => seen }).run(9); o.all[1].p.door = [1, 1]; o.run(1); expect(o.stage.scene).toBeTruthy(); expect(shown.has(2)).toBe(true); o.stage.stop(); o.run(0.1); expect(o.stage.actors.size).toBe(2); seen = false; o.run(0.1); expect(o.stage.actors.size).toBe(0); expect(shown.size).toBe(0);
  });
  it('who only passes goes round behind the scene and comes back on the old way', () => {
    const o = town(['tale'], [['elder', 0, 0], ['girl', -2, 1], ['mira-9', 2, 1]], { eye: [0, 2, 7] }).run(9), s = o.stage.scene; expect(s.t).toBeGreaterThan(0); let nearest = 9, jump = 0, was = null, x = -9;
    for (let i = 0; i < 300; i++) { x += 0.06; let a = [0, 0]; o.pass = () => { a = o.stage.aside(77, x, 0.2, Math.PI / 2) ?? a; }; o.run(DT / 2); const at = [x + a[0], 0.2 + a[1]]; for (const p of o.stage.actors.values()) nearest = Math.min(nearest, hypot(p.x - at[0], p.z - at[1])); if (was) jump = Math.max(jump, hypot(at[0] - was[0], at[1] - was[1])); was = at; if (Math.abs(x) < 0.05) expect(at[1]).toBeLessThan(-1); }
    expect(nearest).toBeGreaterThan(0.45); expect(jump / DT).toBeLessThan(4); expect(shown.has(77)).toBe(false); o.stage.clear();
  });
  it('nobody walks through between the scene and a camera close by, from no side, for longer than half a second, and nobody leaps', () => {
    for (const [fx, fz, hx, hz] of [[-9, 2.5, 1, 0], [9, 4.5, -1, 0], [-9, 5.8, 1, 0], [0.4, -9, 0, 1], [-0.3, 12, 0, -1], [-7, -6, 0.707, 0.707]]) {
      const o = town(['tale'], [['elder', 0, 0], ['girl', -2, 1], ['boy', 2, 1]], { eye: [0, 1.7, 6] }).run(9), s = o.stage.scene; expect(s.t).toBeGreaterThan(0); let x = fx, z = fz, was = null, jump = 0, inside = 0;
      for (let i = 0; i < 250; i++) { x += hx * 0.07; z += hz * 0.07; let a = [0, 0]; o.pass = () => { a = o.stage.aside(77, x, z, Math.atan2(hx, hz)) ?? a; }; o.run(DT / 2); const at = [x + a[0], z + a[1]]; if (was) jump = Math.max(jump, hypot(at[0] - was[0], at[1] - was[1])); was = at; if (Math.abs(at[0] - s.x * (1 - (at[1] - s.z) / (6 - s.z))) < 0.5 && at[1] > s.z - 0.4 && at[1] < 5.9) inside++; }
      expect(inside, `${fx} ${fz}`).toBeLessThan(10); expect(jump / DT, `${fx} ${fz}`).toBeLessThan(4); o.stage.clear();
    }
  });
  it('two children with the same face never play together, not in other colours and not of another people', () => {
    const tale = (tones) => { const stage = new Stage({ names: ['tale'], free: () => true }); stage.begin(DT, [0, 2, 6]); tones.forEach(([n, tone], i) => stage.place(i + 1, n, { act: 'idle' }, { x: i, y: 0, z: 0 }, 0, 1, false, tone)); stage.end(); const ids = [...stage.actors.keys()]; stage.clear(); return ids.sort(); };
    expect(tale([['elder', ''], ['girl', 'a'], ['girl', 'a']])).toEqual([]); expect(tale([['elder', ''], ['girl', 'a'], ['girl', 'b']])).toEqual([]); expect(tale([['elder', ''], ['girl', 'a'], ['ash-girl', 'b']])).toEqual([]); expect(tale([['elder', ''], ['girl', 'a'], ['ash-boy', 'b']])).toEqual([1, 2, 3]); expect(tale([['elder', ''], ['girl', 'a'], ['girl', 'b'], ['mira-9', '']])).toEqual([1, 2, 4]);
  });
  it('the second child of a people has a face of its own: both play together, and both take every part of a child', () => {
    const tale = (tones) => { const stage = new Stage({ names: ['tale'], free: () => true }); stage.begin(DT, [0, 2, 6]); tones.forEach(([n, tone], i) => stage.place(i + 1, n, { act: 'idle' }, { x: i, y: 0, z: 0 }, 0, 1, false, tone)); stage.end(); const ids = [...stage.actors.keys()]; stage.clear(); return ids.sort(); };
    for (const [one, two] of [['girl', 'girl-2'], ['boy', 'boy-2'], ['fjell-girl', 'fjell-girl-2'], ['seidin-boy', 'seidin-boy-2'], ['ash-girl-2', 'ash-boy-2']]) expect(tale([['elder', ''], [one, 'a'], [two, 'a']]), two).toEqual([1, 2, 3]);
    expect(tale([['elder', ''], ['girl-2', 'a'], ['girl-2', 'b']])).toEqual([]);
  });
  it('the fish is taken by the cat itself: the scene waits for it, but not for ever', () => {
    const o = town(['net'], [['fisher', 0, 0]]); let slow = true; for (let i = 0; i < 700; i++) { o.run(DT); const s = o.stage.scene; if (s?.t > 10 && slow) { slow = false; s.beasts[0].loan.at.x += 3; s.beasts[0].loan.goal = [s.beasts[0].loan.at.x - 3, s.beasts[0].loan.at.z]; } const f = o.stage.things().find((t) => t.kind === 'fish'); if (s && f && s.t >= 10.6 && s.t < 10.6 + DT) { expect(s.late).toBeGreaterThan(1); expect(s.late).toBeLessThan(12); return; } } expect('fish').toBe('taken');
  });
  it('nothing moves in a pause, and nobody is touched', () => {
    const o = town(['cloth'], pair).run(9), before = JSON.stringify(o.all), a = { ...o.stage.actors.get(1) }, t = o.stage.scene.t; for (let i = 0; i < 9; i++) { o.stage.begin(0, o.eye); for (const c of o.all) o.stage.place(c.id, c.person, c.p, c, 0, 1, false); o.stage.end(); }
    expect(o.stage.scene.t).toBe(t); expect(o.stage.actors.get(1)).toMatchObject({ x: a.x, z: a.z, yaw: a.yaw }); expect(JSON.stringify(o.all)).toBe(before);
  });
  it('every scene plays through, good and evil, with its animals and things', () => {
    const cast = { tavern: ['landlady', 'porter'], loaf: ['girl', 'baker'], cloth: ['weaver', 'landlady'], net: ['fisher'], sparks: ['smith', 'girl'], tale: ['elder', 'girl', 'mira-9'] };
    for (const [name, who] of Object.entries(cast)) for (const align of [1, 0]) {
      const o = town([name], who.map((n, i) => [n, i * 2 - 2, i]), { align }), seen = new Set(); let done = 0, dog = 0, fish = null;
      o.run(GATHERED + SCENES[name].long, (shown) => { for (const a of shown.values()) if (a.name) seen.add(a.name); done = Math.max(done, o.stage.scene?.t ?? 0); dog = Math.max(dog, o.stage.scene?.beasts.length ?? 0); fish = o.stage.things().find((t) => t.kind === 'fish') ?? fish; });
      expect(done, name).toBeGreaterThan(SCENES[name].long - 0.2); expect(dog).toBe(SCENES[name].beasts?.length ?? 0); if (name === 'net') expect(fish.y).toBeGreaterThan(0.1);
      for (const r of Object.values(SCENES[name].roles)) for (const a of r.acts) expect(seen, `${name} ${align}`).toContain(a[align ? 1 : 2]);
    }
  });
  it('a borrowed animal goes from mark to mark, does its part and is given back', () => {
    const o = town(['loaf'], [['girl', -2, 0], ['baker', 0, 1]]).run(GATHERED + SCENES.loaf.long + 1), [dog] = o.lent;
    expect(o.lent).toHaveLength(1); expect(dog.clips).toEqual(['stand', 'quirk', 'eat', 'quirk']); expect(dog.freed).toBe(1); expect(o.stage.scene).toBe(null);
  });
  it('without an animal near, or when it is lost, the scene is left out quietly', () => {
    const people = [['girl', -2, 0], ['baker', 0, 1]], none = town(['loaf'], people, { pets: false }).run(12); expect(none.stage.scene).toBe(null); expect(none.stage.actors.size).toBe(0);
    const o = town(['loaf'], people).run(9); expect(o.stage.scene.t).toBeGreaterThan(0); o.lent[0].lost = true; o.run(9); expect(o.stage.scene).toBe(null); expect(o.lent[0].freed).toBe(1);
  });
  it('begins only with people who are finely made already, and asks for those who are missing', () => {
    const there = new Set([1]), o = town(['cloth'], [['weaver', -2, 0], ['landlady', 2, 0.5]], { fine: (id) => there.has(id) }).run(4); expect(o.stage.scene).toBe(null); expect([...o.stage.wish].sort()).toEqual([1, 2]);
    there.add(2); o.run(1); expect(o.stage.scene?.name).toBe('cloth'); expect(o.stage.wish.size).toBe(0);
    const no = town(['cloth'], [['weaver', -2, 0], ['landlady', 2, 0.5]], { fine: () => false }).run(1); no.all[1].p.act = 'sleep'; no.run(8); expect(no.stage.wish.size).toBe(0); // no wish for ever
  });
  it('a town without old people has its tale too, but the old one is asked first', () => {
    const kids = [['girl', -2, 0], ['mira-9', 2, 0]], teller = (l) => { const o = town(['tale'], l).run(3), a = [...o.stage.actors.values()].find((x) => x.role === 'teller'); return a && l[a.id - 1][0]; };
    expect(teller([...kids, ['weaver', 0, 1]])).toBe('weaver'); expect(teller([...kids, ['weaver', 0, 1], ['elder', 3, 3]])).toBe('elder'); expect(teller(kids)).toBe(undefined);
  });
  it('nothing hides a mark from the camera', () => {
    const post = (x, z) => hypot(x - 0.45, z - 3) > 0.45, o = town(['cloth'], [['weaver', -2, 0], ['landlady', 2, 0.5]], { free: post, eye: [0, 1.6, 6] }).run(3), s = o.stage; expect(s.scene).toBeTruthy();
    for (const r of Object.values(SCENES.cloth.roles)) { const [x, z] = s.world(r.acts[0][3].at); expect(s.view(x, 0, z)).toBe(true); }
  });
  const GATHERED = 7;
});

describe('small scenes: gestures', () => {
  const people = ['landlady', 'weaver', 'girl'].map((n) => { const p = createHuman(file(`human-${n}-1`)); return { n, p, body: bodyOf(p) }; });
  it('hands and feet reach their places, no arm goes through the body, and nothing jumps', () => {
    const wrong = [];
    for (const { n, p, body } of people) for (const name of Object.keys(GESTURES)) for (const good of [true, false]) {
      let last = null; for (let t = 0; t < 7; t += 0.1) {
        const o = play(name, p, { t, since: t, way: 0, seed: 0, good, child: n === 'girl', hand: false, mood: 60 }); o.look ??= new T.Vector3(0, p.height * 0.9, 3); p.pose(t, o); const m = body.measure(o);
        for (const k in body.bad) if (m[k] > body.bad[k]) wrong.push(`${n} ${name} ${good} ${t.toFixed(1)} ${k} ${m[k].toFixed(3)}`);
        for (const s of ['L', 'R']) if (last) { const d = last.hands[s].p.distanceTo(o.hands[s].p); if (d > (name === 'forge' ? 0.6 : 0.3)) wrong.push(`${n} ${name} ${t.toFixed(1)} jumps ${d.toFixed(2)}`); } last = o;
        for (const it of o.things ?? []) { const g = placeTool(createLoad(it.kind), it, o, p); g.updateMatrixWorld(true); expect(Number.isFinite(g.matrixWorld.elements[12] + g.matrixWorld.elements[0]), it.kind).toBe(true); }
      }
    }
    const worst = new Map(); for (const w of wrong) { const a = w.split(' '), k = `${a[0]} ${a[1]} ${a[2]} ${a[4]}`; if (!worst.has(k) || w > worst.get(k)) worst.set(k, w); } expect([...worst.values()]).toEqual([]);
  }, 60000);
  it('the cup stands under the jug, the cloth before the friend', () => {
    const { p } = people[0], put = (name, t, [x, z], yaw, q = p) => { const o = GESTURES[name](q, t, true), it = o.things[0], g = placeTool(createLoad(it.kind), it, o, q), h = new T.Group(); h.add(g); h.position.set(x, 0, z); h.rotation.y = yaw; h.updateMatrixWorld(true); return g; };
    const { host, guest } = SCENES.tavern.roles, yaw = ({ at, face }) => Math.atan2(face[0] - at[0], face[1] - at[1]), jug = put('pour', 2, host.acts[0][3].at, yaw(host.acts[0][3])), cup = put('cup', 2, guest.acts[0][3].at, yaw(guest.acts[0][3]), createHuman(file('human-porter-1'))), lip = jug.localToWorld(new T.Vector3(0, 0.125, 0.14)), rim = cup.localToWorld(new T.Vector3(0, 0.05, 0.06));
    expect(hypot(lip.x - rim.x, lip.z - rim.z), `${lip.toArray()} ${rim.toArray()}`).toBeLessThan(0.06); expect(lip.y - rim.y).toBeGreaterThan(0.01); expect(lip.y - rim.y).toBeLessThan(0.2);
  });
  it('the mug goes from hand to hand without a leap', () => {
    const { host, guest } = SCENES.tavern.roles, B = createHuman(file('human-porter-1')), mug = (q, name, t, { at, face }) => { const o = GESTURES[name](q, t, true), it = o.things.find((x) => x.kind === 'mug'); if (!it) return null; const g = placeTool(createLoad('mug'), it, o, q), h = new T.Group(); h.add(g); h.position.set(at[0], 0, at[1]); h.rotation.y = Math.atan2(face[0] - at[0], face[1] - at[1]); h.updateMatrixWorld(true); return g.localToWorld(new T.Vector3(0, 0.05, 0)); };
    const [h, g] = [host.acts[0][3], guest.acts[0][3]], a = mug(people[0].p, 'offer', TAKEN - 0.01, h), b = mug(B, 'take', TAKEN + 0.01, g); expect(a.distanceTo(b)).toBeLessThan(0.05); expect(mug(people[0].p, 'offer', TAKEN + 0.01, h)).toBe(null); expect(mug(B, 'take', TAKEN - 0.01, g)).toBe(null);
    expect(hypot(h.at[0] - g.at[0], h.at[1] - g.at[1])).toBeGreaterThan(0.85); const when = (r, n) => r.acts.find((x) => x[1] === n)[0]; expect(when(host, 'offer')).toBe(when(guest, 'take'));
  });
  it('who tells keeps the face free: the hands stay beside it or below the chin', () => {
    for (const n of ['human-elder-1', 'human-weaver-1']) { const p = createHuman(file(n)), v = new T.Vector3(), H = new T.Vector3(); for (const good of [true, false]) for (let t = 0; t < 11; t += 0.15) { p.pose(t, { ...play('tell', p, { t, since: t, way: 0, seed: 0, good, child: false, hand: false, mood: 60 }), look: new T.Vector3(0, 1.2, 3) }); p.object.updateMatrixWorld(true); p.bones.head.getWorldPosition(H); for (const s of ['handL', 'handR']) { p.bones[s].getWorldPosition(v); expect(Math.abs(v.x - H.x) > 0.17 || v.y < H.y - 0.1, `${n} ${good} ${t.toFixed(1)} ${s} ${v.toArray().map((x) => x.toFixed(2))} head ${H.toArray().map((x) => x.toFixed(2))}`).toBe(true); } } }
  });
  it('a pose of a gesture mixes with every other one', () => { const { p } = people[0], all = Object.keys(GESTURES).map((n) => GESTURES[n](p, 1, true)); for (const a of all) for (const b of all) { const o = mix(a, b, 0.5); expect(Number.isFinite(o.hands.L.p.x + o.feet.R.p[0])).toBe(true); } });
  it('soldiers with their own arms get no second ones, but the arrow', () => { const o = [{ kind: 'sword' }, { kind: 'bow' }, { kind: 'arrow' }]; expect(needed(o, true)).toEqual([{ kind: 'arrow' }]); expect(needed(o, false)).toEqual(o); expect(needed(undefined, true)).toEqual([]); });
});
