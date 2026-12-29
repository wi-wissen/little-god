// Conversations beside the game: they go on by themselves, what happens comes first, what is over is not said, and a saved game goes on with the next line.
import { describe, expect, it } from 'vitest';
import { hudEvent, linesOf, newHud, nextLine, refreshHud, resetHud, skipScene } from '../../src/game/hud.js';
import { Sim } from '../../src/sim/sim.js';
import { LINES } from '../../src/sim/data/lines.js';

function talk(land = 'empty', options = {}) {
  const sim = new Sim({ land, seed: 1, options }), g = { sim, god: 0, hud: newHud() };
  resetHud(g); let at = 0; refreshHud(g, at);
  const say = (line, more = {}) => hudEvent(g, { type: 'say', god: 0, who: LINES[line] ?? 'mira', line, ...more });
  return { g, sim, hud: g.hud, say, left: () => linesOf(g).map((l) => l.text), wait(ms) { for (let t = 0; t < ms; t += 250) refreshHud(g, at += 250); } };
}

describe('conversations beside the game', () => {
  it('Bero never asks to be held after he has seen the bay', () => {
    const { say, left } = talk();
    say('l1.q1.ask'); say('l1.roof', { now: 1 }); expect(left()).toEqual(['l1.roof']);
    say('l1.q1.g', { now: 1 }); expect(left()).toEqual(['l1.q1.g']);
  });
  it('what is said in the same moment keeps its order in front of the rest: the call, then its echo', () => {
    const { sim, say, left } = talk();
    say('l1.return1', { talk: 'l1.return' }); say('l3.north', { now: 1 }); say('l3.joke1', { now: 1 });
    expect(left()).toEqual(['l3.north', 'l3.joke1', 'l1.return1']);
    sim.tick += 10; say('l3.joke2', { now: 1 }); expect(left()[0]).toBe('l3.joke2');
  });
  it('go on by themselves after the time to read them, longer for longer words, and the last one leaves too', () => {
    const { hud, say, left, wait } = talk();
    say('l1.return1', { talk: 'l1.return' }); say('l1.return3', { talk: 'l1.return' });
    expect([hud.dialog.talk, hud.held, hud.dialog.scene]).toEqual(['l1.return', false, '']);
    wait(3000); expect(left()).toHaveLength(2);
    wait(1500); expect(left()).toEqual(['l1.return3']);
    wait(3000); expect(left()).toHaveLength(1);
    wait(6000); expect([left(), hud.dialog]).toEqual([[], null]);
  });
  it('a recorded voice sets the pace: the line stays until it has been said, unless the voices are switched off', () => {
    const { g, say, left, wait } = talk(), speech = { speaking: true, held: false, text: 'l1.return1' }; g.sound = { speech };
    say('l1.return1', { talk: 'l1.return' }); say('l1.return3', { talk: 'l1.return' });
    wait(20000); expect(left()).toHaveLength(2);
    speech.held = true; wait(4500); expect(left()).toEqual(['l1.return3']);
  });
  it('nothing goes on while the game is paused, and a page in the background reads nothing', () => {
    const { g, hud, say, left, wait } = talk();
    say('l1.return1', { talk: 'l1.return' }); say('l1.return3', { talk: 'l1.return' });
    hud.paused = true; for (let i = 0; i < 40; i++) { hud.paused = true; refreshHud(g, i * 250); }
    expect(left()).toHaveLength(2);
    hud.paused = false; refreshHud(g, 500000); expect(left()).toHaveLength(2);
    wait(0);
  });
  it('a request stays until it is done, a farewell until it has been read', () => {
    const { g, hud, wait } = talk('beach', { story: 1 });
    for (let i = 0; i < 5; i++) { g.sim.step(); for (const e of g.sim.events) hudEvent(g, e); }
    while (hud.dialog.talk) nextLine(g);
    wait(60000); expect(hud.dialog).toMatchObject({ text: 'l1.t01', asks: true, skip: true });
    const end = talk(); end.say('l1.out.g1', { scene: 'out' }); end.wait(60000); expect(end.left()).toEqual(['l1.out.g1']);
  });
  it('what the hand is just doing and danger come first; the interrupted line comes back', () => {
    const { say, left } = talk();
    say('l1.in2', { talk: 'in' }); say('l1.in3', { talk: 'in' }); say('l1.lift', { now: 1 });
    expect(left()).toEqual(['l1.lift', 'l1.in2', 'l1.in3']);
    say('any.raid'); expect(left()[0]).toBe('any.raid');
  });
  it('Mira does not pray for help again once the table is flying', () => {
    const { say, left } = talk(); say('l1.in1', { talk: 'in' }); say('l1.in2', { talk: 'in' }); say('l1.lift', { now: 1 }); expect(left()).toEqual(['l1.lift', 'l1.in2']);
  });
  it('a remark that has waited too long is no news any more', () => {
    const { g, say, left } = talk();
    say('l1.return1', { talk: 'l1.return' }); say('l1.joke1'); say('any.birth'); say('l1.e3');
    g.sim.tick += 400; refreshHud(g, 0);
    // What somebody says about a find of the player waits a while longer for the lines before it
    expect(left()).toEqual(['l1.return1', 'l1.joke1', 'l1.e3']);
    g.sim.tick += 600; refreshHud(g, 0);
    expect(left()).toEqual(['l1.return1', 'l1.e3']);
  });
  it('whoever has something to say about a request is silent once it is decided', () => {
    const { say, left } = talk();
    say('l6.q1.ask'); say('l6.rako'); say('l6.q1.g');
    expect(left()).toEqual(['l6.q1.g']);
  });
  it('skipping drops this conversation only', () => {
    const { g, say, left } = talk();
    say('l1.return1', { talk: 'l1.return' }); say('l1.return3', { talk: 'l1.return' }); say('l1.home1', { talk: 'l1.home' }); say('l1.t2');
    skipScene(g); expect(left()).toEqual(['l1.home1', 'l1.t2']);
  });
  it('saved and loaded: on from the interrupted line, once; lines that are gone and the old opening are sorted out', () => {
    const { g, say, left } = talk();
    say('l1.return1', { talk: 'l1.return' }); say('l1.return3', { talk: 'l1.return' }); nextLine(g);
    const saved = JSON.parse(JSON.stringify(linesOf(g))); resetHud(g, saved);
    expect([left(), g.hud.dialog.talk]).toEqual([['l1.return3'], 'l1.return']);
    resetHud(g, [{ who: 'flaum', text: 'l1.in4', scene: 'in' }, { who: 'flaum', text: 'l1.in5', scene: 'in' }, { who: 'mira', text: 'l1.supper1', scene: 'l1.supper' }, { who: 'x', text: { de: 'a', en: 'b' }, scene: '' }]);
    expect([left(), g.hud.dialog.scene, g.hud.dialog.talk]).toEqual([['l1.in4', { de: 'a', en: 'b' }], '', 'in']);
  });
});
