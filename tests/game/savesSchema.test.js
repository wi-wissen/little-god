// The server can hold games against schema/save-<version>.schema.json. Real games have to pass; a new version needs a new file.
import { existsSync, readFileSync } from 'node:fs';
import Ajv from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { headOf } from '../../src/game/saves.js';
import { wrap } from '../../src/game/saveFile.js';
import { readText } from '../../src/game/saveTrial.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { SAVE_VERSION, loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { play, printed } from '../sim/scripting/helper.js';

const FILE = `schema/save-${SAVE_VERSION}.schema.json`;
const fits = existsSync(FILE) ? new Ajv().compile(JSON.parse(readFileSync(FILE, 'utf8'))) : null;
/** Exactly what CloudSaves.vue puts on the server */
const sent = (sim, extra) => { const { version, head, data } = wrap(saveGame(sim, extra), headOf(sim)); return JSON.parse(JSON.stringify({ version, head, data })); };
const extra = { view: { x: 1.5, z: 200, dist: 60.25, yaw: 0.1, pitch: 0.5 }, lines: [{ who: 'mira', text: { de: 'Hallo', en: 'Hello' }, scene: '' }, { who: 'russ', text: 'l1.start', scene: 'start', look: [{ x: 1, z: 2 }] }], quick: { marks: [], numbers: [] } };
const check = (body) => { fits(body); return fits.errors; };
/** A land with a function that is in the middle of its work */
function scripted() {
  const sim = play(`event("z", set_flag("z"), when=after(9999))
keep = {"deep": [[1, 2.5], (3, None)], "big": 10 ** 40, "text": "a" * 5000}
@on("start")
def f():
    n = 2.5
    wait(5)
    print("done", n, len(keep["text"]) - 4100, keep["big"])`);
  sim.run(20);
  return { sim, body: sent(sim) };
}

describe('schema of saved games', () => {
  it('exists for this version of the saves and names it', () => {
    expect(existsSync(FILE), `SAVE_VERSION is ${SAVE_VERSION}: write ${FILE} and give it to the server`).toBe(true);
    expect(JSON.parse(readFileSync(FILE, 'utf8')).properties.version.const).toBe(SAVE_VERSION);
  });
  it.each(LAND_ORDER)('%s fits', (land) => {
    const sim = new Sim({ land, seed: 4, options: { story: 1, species: 'cow', name: 'Olga <b>' } });
    sim.run(30);
    sim.command({ type: 'nothing', god: 0 });
    expect(check(sent(sim, extra))).toBeNull();
  });
  it('fits with the weather and, from before there was one, without', () => {
    const sim = new Sim({ land: 'cove', seed: 4, options: { story: 1 } });
    sim.run(1500);
    const body = sent(sim), s = body.data.state.sys;
    expect([s.weather.until > 0, check(body)]).toEqual([true, null]);
    s.weather.strength = 5000;
    expect(check(body)).not.toBeNull();
    s.weather = 'sunny';
    expect(check(body)).not.toBeNull();
    delete s.weather;
    expect(check(body)).toBeNull();
    // And the game takes such an old one: the first weather begins, what goes back to the server fits again
    const box = readText(JSON.stringify({ game: 'little-god', savedAt: 5, ...body })), back = loadGame(box.data);
    back.run(20);
    expect([typeof back.sys.weather.kind, check(sent(back))]).toEqual(['string', null]);
  });
  it('a land with functions of its own fits, while they wait and keep all kinds of values', () => {
    const { sim, body } = scripted();
    expect(check(body)).toBeNull();
    const box = readText(JSON.stringify({ game: 'little-god', savedAt: 5, ...body })), back = loadGame(box.data);
    back.run(60); sim.run(60);
    expect(back.hash()).toBe(sim.hash());
    expect(printed(back).at(-1)).toMatch(/^done 2.5 900/);
    for (const spoil of [(q) => { q.vm = 5; }, (q) => { delete q.vm.objs; }, (q) => { q.more = 1; }, (q) => { q.start = 7; }, (q) => { q.carry = {}; }]) { const b = structuredClone(body); spoil(b.data.state.sys.script); expect([String(spoil), check(b) !== null]).toEqual([String(spoil), true]); }
  });
  it('spoilt functions are refused by the game itself', () => {
    const { body } = scripted();
    for (const spoil of [(q) => { q.vm = null; }, (q) => { q.vm.objs[0] = { t: 'evil' }; }, (q) => { q.vm.tasks = [{}]; }, (q) => { q.vm.globals = [['.on', 5]]; }, (q) => { q.vm.globals.push(['x', 'y'.repeat(200_000)]); }]) {
      const b = structuredClone(body);
      spoil(b.data.state.sys.script);
      expect(() => readText(JSON.stringify({ game: 'little-god', savedAt: 5, ...b })), String(spoil)).toThrow(/refused: broken/);
    }
  });
  it('functions of another version of the land are no damage: the game goes on with those of today', () => {
    const { body } = scripted();
    body.data.state.sys.script.source = 'other';
    const back = loadGame(readText(JSON.stringify({ game: 'little-god', savedAt: 5, ...body })).data);
    back.run(60);
    expect([back.sys.script.source !== 'other', check(sent(back))]).toEqual([true, null]);
  });
  it('a war of four gods, old and evil, fits', () => {
    const sim = new Sim({ land: 'skirmish', seed: 2, options: { species: 'wolf', name: 'Runa', self: { mind: 'warlike', skill: 2 }, rivals: [1, 2, 3].map(() => ({ mind: 'warlike', skill: 2 })) } });
    sim.run(200);
    for (const g of sim.gods) g.alignment = -950;
    sim.tick += 400_000;
    sim.run(1500);
    expect(check(sent(sim, extra))).toBeNull();
  });
  it('refuses what is no game', () => {
    const sim = new Sim({ land: 'beach', seed: 1 }), good = sent(sim);
    expect(check(good)).toBeNull();
    for (const spoil of [(b) => { b.version = SAVE_VERSION + 1; }, (b) => { delete b.data; }, (b) => { b.more = 1; }, (b) => { b.head.more = 1; }, (b) => { b.head.land = '<img src=x>'; }, (b) => { b.data.tick = 1.5; }, (b) => { b.data.state.entities[0].x = 'here'; },
      (b) => { b.data.state.heights = 'AAAA'; }, (b) => { b.data.state.gods = {}; }, (b) => { b.data.state.queue = Array(2000).fill({ type: 'a' }); }]) {
      const b = structuredClone(good);
      spoil(b);
      expect([String(spoil), check(b) !== null]).toEqual([String(spoil), true]);
    }
  });
});
