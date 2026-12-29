// Land 8 is won before its story is told: the end screen waits for the table and never hides the ending.
import { describe, expect, it } from 'vitest';
import { isUntold } from '../../src/game/epilogue.js';
import { hudEvent, newHud, nextLine, refreshHud, resetHud, skipScene } from '../../src/game/hud.js';
import { loadGame, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { lay as layTable } from '../../scripts/play/land8.js';
import { Player } from '../../scripts/play/player.js';

const LANDS = ['beach', 'cove', 'fjell', 'highfjell', 'blossom', 'lake', 'black'];
function game(sim) {
  const g = { sim, god: 0, speed: 1, hud: newHud(), tools: null, tour: { busy: false, show() {}, open() {} } }; resetHud(g); refreshHud(g, 0);
  return { g, hud: g.hud, run(n, until = () => false) { for (let i = 0; i < n && !until(); i++) { g.sim.step(); for (const e of g.sim.events) hudEvent(g, e); while (g.hud.dialog && !g.hud.dialog.scene.startsWith('end')) nextLine(g); } refreshHud(g, 0); } };
}
/** The three towns fall, everything else the story does by itself */
const conquer = (sim) => { for (const t of sim.all('town')) if (['gate', 'ash', 'forge'].includes(t.name)) t.god = 0; };
const lindra = (options = {}) => { const o = game(new Sim({ land: 'lindra', seed: 1, options: { story: 1, ...options } })); o.g.sim.gods[1].quiet = 1e6; o.run(30); conquer(o.g.sim); o.run(200, () => o.g.sim.sys.goals.result === 'won'); return o; };
const table = (sim) => [...sim.all('relic')].find((r) => r.relic === 'table');
/** Put down by the test player, with the commands of the hand */
function lay({ g }) { const p = new Player(g.sim, { limit: g.sim.tick, onStep: (sim) => { for (const e of sim.events) hudEvent(g, e); } }); layTable(p); expect(p.rejects).toEqual({}); refreshHud(g, 0); }

describe('won, but not told to its end', () => {
  it.each([['the first time', {}], ['a second time', { replay: 1 }]])('land 8 %s: remembered as won, no end screen, no pause, the scene comes; the ending ends it', (_, options) => {
    const o = lindra(options), { g, hud, run } = o; refreshHud(g, 0);
    expect(hud).toMatchObject({ result: 'won', over: '', paused: false }); expect(isUntold(g.sim)).toBe(true);
    run(100, () => hud.dialog?.scene); expect(hud.dialog).toMatchObject({ scene: 'end.0', text: 'end.0k' }); expect(hud.over).toBe('');
    skipScene(g); expect(hud).toMatchObject({ dialog: null, held: false, paused: false, over: '' }); expect(table(g.sim)).toBeTruthy();
    // A second word of the victory changes nothing
    hudEvent(g, { type: 'landWon', god: 0 }); expect(hud).toMatchObject({ over: '', paused: false });
    lay(o); expect(hud.ending).toMatch(/^[gbn]$/); expect(hud).toMatchObject({ over: '', paused: true }); expect(hud.dialog.text).toBe(`end.${hud.ending}1`); expect(isUntold(g.sim)).toBe(false);
  });
  it('a remark of the same moment does not push the closing bar aside', () => {
    const o = lindra(), { g, hud } = o; o.run(100, () => hud.dialog?.scene); skipScene(g); hudEvent(g, { type: 'ending', god: 0, ending: 'b' });
    hudEvent(g, { type: 'say', god: 0, line: 'end.b1', who: 'mira', scene: 'end' }); hudEvent(g, { type: 'say', god: 0, line: 'any.homeless', who: 'mira' }); hudEvent(g, { type: 'say', god: 0, line: 'after.b', who: 'mira', scene: 'after' });
    nextLine(g); expect(hud.dialog).toMatchObject({ text: 'after.b', scene: 'after' });
    skipScene(g); expect(hud).toMatchObject({ dialog: null, ending: 'b' });
    // Whoever stays hears the advisors again
    hud.ending = ''; hudEvent(g, { type: 'say', god: 0, line: 'any.homeless', who: 'mira' }); expect(hud.dialog.text).toBe('any.homeless');
  });
  it('saved between victory and table: the game goes on where it was, and the ending still comes', () => {
    const before = lindra(); before.run(100, () => before.hud.dialog?.scene); skipScene(before.g);
    const o = game(loadGame(JSON.parse(JSON.stringify(saveGame(before.g.sim))))); o.run(20);
    expect(o.hud).toMatchObject({ result: 'won', over: '', paused: false, ending: '' }); expect(isUntold(o.g.sim)).toBe(true);
    lay(o); expect(o.hud.ending).toMatch(/^[gbn]$/);
  });
  it.each(LANDS)('%s ends with its end screen as before', (land) => {
    const { g, hud } = game(new Sim({ land, seed: 1, options: { story: 1 } })); expect(isUntold(g.sim)).toBe(false);
    hudEvent(g, { type: 'landWon', god: 0 }); expect(hud).toMatchObject({ over: 'won', paused: true });
  });
  it('land 7: what Kolm has to say about the last town is read before the farewell, no order to march on', () => {
    const { g, hud } = game(new Sim({ land: 'black', seed: 1, options: { story: 1 } })), { sim } = g, heard = [], step = () => { sim.step(); for (const e of sim.events) hudEvent(g, e); };
    sim.gods[1].quiet = 1e6; for (let i = 0; i < 30; i++) step(); while (hud.dialog) nextLine(g);
    for (const n of ['ember', 'slag']) { for (const t of sim.all('town')) if (t.name === n) t.god = 0; for (let i = 0; i < 20 && !hud.over; i++) step(); if (n === 'ember') while (hud.dialog) nextLine(g); }
    let rung = 0; g.chime = () => rung++; expect(hud.over).toBe('won'); while (hud.dialog) { expect(rung).toBe(0); heard.push(hud.dialog.text); nextLine(g); }
    expect(heard.slice(0, 3)).toEqual(['l7.e6', 'l7.name', expect.stringMatching(/^l7\.out\..1$/)]); expect(heard).not.toContain('l7.e3'); expect(heard.at(-1)).toBe('l7.heard'); expect(rung).toBe(1);
  });
  it('a lost land, a world without that row and a shared game too', () => {
    const lost = game(new Sim({ land: 'lindra', seed: 1, options: { story: 1 } })); hudEvent(lost.g, { type: 'landLost', god: 0 }); expect(lost.hud).toMatchObject({ over: 'lost', paused: true });
    const free = game(new Sim({ land: 'lindra', seed: 1 })); hudEvent(free.g, { type: 'landWon', god: 0 }); expect(free.hud.over).toBe('won');
    const own = (table, more = {}) => ({ def: { table }, sys: { goals: { on: 1, ending: '', rows: {} } }, gods: [{}], ...more }), end = { id: 'last', do: [{ name: 'end', args: [] }] };
    expect(isUntold(own([end]))).toBe(true); expect(isUntold(own([{ ...end, id: 'finale' }]))).toBe(false); expect(isUntold(own([{ id: 'last', do: [{ name: 'win', args: [] }] }]))).toBe(false); expect(isUntold(own(undefined))).toBe(false);
    expect(isUntold(own([end], { gods: [{ seat: 'human' }, { seat: 'human' }] }))).toBe(false);
    const net = lindra(); net.g.net = { state: { votes: {}, seats: [], pauses: 0 } }; hudEvent(net.g, { type: 'landWon', god: 0 }); expect(net.hud).toMatchObject({ over: 'won', paused: false });
  });
});
