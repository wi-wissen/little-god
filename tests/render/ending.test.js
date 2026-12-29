import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CAST } from '../../src/render/near/cast.js';
import { FIXED } from '../../src/render/near/speakers.js';
import { known } from '../../src/render/near/acts.js';
import { POSES } from '../../src/render/ending/poses.js';
import { BEATS, beatOf, beatsFor, bendOf, cameraAt, castOf, EDGE, findPlace, GUESTS, horizonOf, kneeling, lensFor, LIGHT, linesOf, seatsOf, SETS, STAIRS, stairAt, STONE, TABLE, TOP } from '../../src/render/ending/plan.js';
import { LINES } from '../../src/sim/data/lines.js';
import { Finale, nearEnd } from '../../src/game/finale.js';

const WAYS = ['g', 'b', 'n'];

describe('the endings in the running world: the plan', () => {
  it('the table goes where the evening sun comes over the mountains', () => {
    const height = (x, z) => (x < 200 && z < 260 ? 80 : 5), sun = { dx: -1, dz: 0, up: 0.25 }, want = { x: 230, z: 230, wide: 20, deep: 40, yaws: [0] };
    const dark = findPlace({ height, things: [] }, want), lit = findPlace({ height, things: [] }, { ...want, sun });
    expect(horizonOf(height, dark.x, dark.z, sun)).toBeGreaterThan(1); expect(horizonOf(height, lit.x, lit.z, sun)).toBeLessThan(0.25);
  });
  it('every named figure has its file, nobody falls back to the crowd', () => {
    const names = new Set([...Object.values(BEATS).flatMap((b) => (b.cast ?? []).map((c) => c.who)), ...GUESTS.flat()].filter((n) => typeof n === 'string'));
    for (const n of names) expect(existsSync(`public/folk/human-${n}.bin`), n).toBe(true);
  });
  it('who speaks is seen, with the figure of the rest of the game', () => {
    const own = { mira: 'mira-27', mira7: 'mira-27', oda: 'oda', ...FIXED }; let seen = 0;
    for (const w of WAYS) for (const k of linesOf(w)) { const who = own[LINES[k]]; if (who) { seen++; expect(BEATS[k].cast?.map((c) => c.who), k).toContain(who); } }
    expect(seen).toBeGreaterThan(8);
  });
  it('every line of an ending has a picture, and no picture waits for a line that does not exist', () => {
    const told = Object.keys(LINES).filter((k) => /^end\.[gbn]|^after\./.test(k));
    expect(told.length).toBeGreaterThan(28);
    for (const k of told) expect(BEATS[k], k).toBeTruthy();
    for (const k of Object.keys(BEATS)) expect(LINES[k], k).toBeTruthy();
    for (const [way, n] of [['g', 10], ['b', 10], ['n', 12]]) expect(linesOf(way), way).toHaveLength(n);
    // Bero shows where the beam belongs and Mira asks for the light before anybody swings a hammer
    expect(linesOf('n').slice(2, 6)).toEqual(['end.n3', 'end.n10', 'end.n11', 'end.n4']);
  });
  it('fourth at the foot of the steps stands a man with a request, or the woman whom a scribe has sent home', () => {
    const fourth = (till) => beatsFor(till)['end.b8'].cast[3]; expect(fourth(false).tablet).toBeUndefined(); expect(fourth(true)).toMatchObject({ ...fourth(false), who: 'landlady', tablet: 1 });
    expect(castOf('b', beatsFor(true))).toContain('landlady'); expect(castOf('b')).not.toContain('landlady'); expect(beatsFor(false)).toBe(BEATS);
    for (const k of linesOf('b')) expect(beatsFor(true)[k].cast?.length, k).toBe(BEATS[k].cast?.length);
  });
  it('after the last line and between lines the closing picture stays', () => {
    expect(beatOf('g', 'end.g4v')).toBe('end.g4v');
    expect(beatOf('b', '')).toBe('after.b');
    expect(beatOf('n', 'l1.in1')).toBe('after.n');
  });
  it('only people who exist, doing what somebody can do', () => {
    for (const [k, b] of Object.entries(BEATS)) {
      expect(Object.values(SETS), k).toContain(b.set);
      for (const c of b.cast ?? []) { expect(CAST[c.who], `${k} ${c.who}`).toBeTruthy(); expect(!!POSES[c.act] || known(c.act) || c.act === 'climb', `${k} ${c.act}`).toBe(true); }
      expect(new Set((b.cast ?? []).map((c) => c.who)).size, k).toBe((b.cast ?? []).length);
    }
    for (const g of GUESTS) expect(CAST[g], g).toBeTruthy();
    for (const way of WAYS) { const l = castOf(way); expect(l[0]).toBe('mira-27'); expect(new Set(l).size).toBe(l.length); }
  });
  it('nobody stands in the stone, in the table or in the air', () => {
    for (const [k, b] of Object.entries(BEATS)) for (const c of b.cast ?? []) {
      if (b.set === 'stone') { expect(c.z, `${k} ${c.who}`).toBeGreaterThan(STONE.face + 0.7); expect(Math.abs(c.x) < 1.2 && Math.abs(c.z) < 0.5, `${k} ${c.who}`).toBe(false); }
      if (b.set === 'market' && c.act !== 'sit' && c.z < TABLE.from) expect(Math.abs(c.x), `${k} ${c.who}`).toBeGreaterThan(TABLE.half);
    }
  });
  it('the evil land is cold and dark, the other two are not', () => {
    expect(LIGHT.b.align).toBeLessThan(0.1); expect(LIGHT.b.phase).toBeGreaterThan(0.85);
    expect(LIGHT.g.align).toBeGreaterThan(0.9); expect(LIGHT.g.phase).toBeLessThan(0.8);
    expect(LIGHT.n.phase).toBeLessThan(0.3);
  });
});

describe('camera of the endings', () => {
  it('moves without a jump from the first to the last key and then nearly rests', () => {
    for (const [k, b] of Object.entries(BEATS)) {
      const last = b.cam.at(-1); let before = cameraAt(b, 0);
      expect(before.slice(0, 3)).toEqual(b.cam[0].slice(1, 4));
      for (let t = 0.1; t < last[0] + 8; t += 0.1) {
        const at = cameraAt(b, t), step = Math.hypot(at[0] - before[0], at[1] - before[1], at[2] - before[2]);
        // never faster than ten metres per second on a wide view, less than one close by
        expect(step, `${k} ${t}`).toBeLessThan(b.set === 'stairs' ? 0.85 : 0.35); before = at;
      }
      expect(Math.hypot(...[0, 1, 2].map((i) => before[i] - last[i + 1]))).toBeLessThan(0.05);
    }
  });
  it('with reduced motion it is one still picture', () => {
    for (const b of Object.values(BEATS).flatMap((q) => (q.tall ? [q, { ...q, cam: q.tall }] : [q]))) expect(cameraAt(b, 0, true)).toEqual(cameraAt(b, 7, true));
  });
  it('stays in front of the stone and above the ground', () => {
    for (const [k, b] of Object.entries(BEATS)) for (let t = 0; t < 26; t++) {
      const [, y, z] = cameraAt(b, t);
      if (b.set === 'stone') { expect(z, k).toBeGreaterThan(STONE.face + 1.5); expect(y, k).toBeGreaterThan(0.6); }
      if (b.set === 'stairs' && Math.abs(cameraAt(b, t)[0]) < STAIRS.half) expect(y, k).toBeGreaterThan(stairAt(z) + 0.6);
    }
  });
  it('a phone sees the same people, a wide screen nothing else', () => {
    expect(lensFor(40, 1.6, 0.6)).toBeGreaterThanOrEqual(40);
    expect(lensFor(40, 2.2, 0.6)).toBeCloseTo(lensFor(40, 1.6, 0.6), 5);
    const phone = lensFor(40, 390 / 844, 0.5), wide = (fov, aspect) => Math.tan((fov * Math.PI) / 360) * aspect;
    expect(phone).toBeGreaterThan(40); expect(phone).toBeLessThanOrEqual(74);
    expect(wide(phone, 390 / 844) / wide(lensFor(40, 1.6, 0.5), 1.6)).toBeCloseTo(0.5, 5);
  });
});

describe('table, staircase and places', () => {
  it('the table is a hundred paces long and nobody shares a chair', () => {
    expect(TABLE.long).toBeGreaterThan(55);
    const all = seatsOf(999), low = seatsOf(40, [{ side: -1, z: 1.4 }]);
    expect(all.length).toBeGreaterThan(100); expect(low.length).toBeLessThanOrEqual(41); expect(low.length).toBeGreaterThan(35);
    expect(low.some((s) => s.side === -1 && Math.abs(s.z - 1.4) < 0.7)).toBe(false);
    // The table still seems to be full to its end
    expect(Math.min(...low.map((s) => s.z))).toBeLessThan(TABLE.from - TABLE.long * 0.85);
    expect(new Set(all.map((s) => `${s.side} ${s.z.toFixed(2)}`)).size).toBe(all.length);
    expect(Math.abs(bendOf(TABLE.from))).toBeLessThan(0.01);
  });
  it('the steps rise from the landing to the top', () => {
    expect(stairAt(5)).toBe(STAIRS.floor); expect(stairAt(EDGE - 3)).toBeCloseTo(TOP, 9);
    for (let z = 0; z > EDGE; z -= 0.3) expect(stairAt(z - 0.3)).toBeGreaterThanOrEqual(stairAt(z));
  });
  it('those who kneel leave the way free and stay on the landing', () => {
    for (const most of [72, 200, 999]) {
      const l = kneeling(most); expect(l.length).toBeLessThanOrEqual(Math.max(most, 330)); expect(l.length).toBeGreaterThan(Math.min(most, 300) * 0.8);
      for (const k of l) { expect(Math.abs(k.x)).toBeGreaterThan(STAIRS.half); expect(k.z).toBeGreaterThan(0); expect(k.z).toBeLessThan(STAIRS.landing); }
    }
  });
  it('the market place looks for level ground without houses', () => {
    const land = { height: (x) => (x < 100 ? 20 + (100 - x) * 0.4 : 10), things: [{ x: 150, z: 150, r: 7, heavy: true }] };
    const f = findPlace(land, { x: 150, z: 150, wide: 20, deep: 60, yaws: [0, 0.7] });
    expect(f.y).toBeCloseTo(10, 5); expect(f.cost).toBeLessThan(40);
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = 150 - f.x, dz = 150 - f.z;
    expect(Math.abs(dx * c - dz * s) > 17 || Math.abs(dx * s + dz * c) > 37).toBe(true);
    expect(findPlace(land, { x: 150, z: 150, wide: 20, deep: 60, yaws: [0, 0.7] })).toEqual(f);
  });
});

describe('the engine and the staging', () => {
  const game = () => { const log = [], engine = { hud: { ending: '', staged: false, dialog: null }, net: null, world: { hand: { visible: true } } }; const stage = { state: 'load', update: (dt, line) => log.push(line), dispose: () => log.push('gone') }; return { engine, stage, log, finale: new Finale(engine, async () => ({ createEnding: (_, way) => { log.push(way); return stage; } })) }; };
  const settle = () => new Promise((done) => setTimeout(done));
  it('begins with the end, passes on the lines and gives the world back', async () => {
    const { engine, stage, log, finale } = game();
    finale.update(0.1); expect(log).toEqual([]);
    engine.hud.ending = 'n'; engine.hud.dialog = { text: 'end.n1', scene: 'end' }; finale.update(0.1); await settle(); finale.update(0.1);
    expect(log).toEqual(['n', 'end.n1']); expect(engine.hud.staged).toBe(false);
    stage.state = 'on'; engine.hud.dialog = { text: 'l8.x', scene: '' }; finale.update(0.1);
    expect(engine.hud.staged).toBe(true); expect(log.at(-1)).toBe('');
    engine.hud.ending = ''; finale.update(0.1);
    expect(log.at(-1)).toBe('gone'); expect(engine.hud.staged).toBe(false);
  });
  it('without a staging the words come all the same', async () => {
    const { engine } = game(), warn = console.warn; console.warn = () => {};
    const finale = new Finale(engine, async () => { throw new Error('offline'); }); engine.hud.ending = 'g'; finale.update(0.1); await settle(); console.warn = warn;
    expect(engine.hud.staged).toBe(true); finale.update(0.1);
  });
  it('is prepared as soon as only the last deed is missing, and goes on from there', async () => {
    const { engine, stage, log } = game(), made = [], finale = new Finale(engine, async () => ({ createEnding: (_, way, o) => { made.push([way, o.ahead]); return stage; } }));
    stage.go = () => log.push('go'); engine.god = 0;
    const goals = { on: 1, result: '', ending: '', rows: {} }; engine.sim = { tick: 0, def: { table: [{ id: 'last', do: [{ name: 'end', args: [] }] }] }, sys: { goals }, gods: [{ alignment: 900 }] };
    finale.update(2); await settle(); expect(made).toEqual([]);
    goals.result = 'won'; finale.update(2); await settle(); finale.update(0.1); expect(made).toEqual([['g', true]]); expect(engine.hud.staged).toBe(false); expect(log.at(-1)).toBe('');
    // Somebody who turns evil at the last moment gets the other end
    engine.sim.gods[0].alignment = -900; finale.update(2); await settle(); expect(made.at(-1)).toEqual(['b', true]); expect(log).toContain('gone');
    goals.ending = 'b'; engine.hud.ending = 'b'; finale.update(0.1); expect(log).toContain('go'); expect(made).toHaveLength(2);
    // Once the curtain is closed and drawn so, nothing is drawn behind it
    stage.state = 'on'; stage.dark = 1; finale.update(0.1); expect(finale.black).toBe(false); finale.update(0.1); expect(finale.black).toBe(true); stage.dark = 0.8; finale.update(0.1); expect(finale.black).toBe(false);
    engine.hud.ending = ''; finale.update(2); await settle(); expect(made).toHaveLength(2); expect(finale.stage).toBe(null);
  });
  it('a land without an ending of its own prepares nothing', () => { expect(nearEnd({ def: { table: [{ id: 'goal', do: [{ name: 'win' }] }] }, sys: { goals: { result: 'won', ending: '' } }, gods: [{ alignment: 0 }] }, 0)).toBe(''); });
  it('nothing of it when several play', async () => { const { engine, log, finale } = game(); engine.net = {}; engine.hud.ending = 'g'; finale.update(0.1); await settle(); expect(log).toEqual([]); });
});
