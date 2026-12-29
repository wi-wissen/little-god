// Free play as somebody new sees it: who the others are, what they do, what is sensible, why it ended.
import { describe, expect, it } from 'vitest';
import { hudEvent, newHud, refreshHud, resetHud } from '../../src/game/hud.js';
import { adviceOf, fallOf, isAlone, rivalsOf, whoIs } from '../../src/game/rivals.js';
import { DICTS } from '../../src/i18n/index.js';
import { Sim } from '../../src/sim/sim.js';

const RIVALS = [{ mind: 'warlike', skill: 1 }, { mind: 'splendid', skill: 1 }, { mind: 'cunning', skill: 1 }];
const island = (options = {}) => new Sim({ land: 'skirmish', seed: 7, options: { size: 'medium', villages: 2, rivals: RIVALS, ...options } });
const game = (sim) => { const g = { sim, god: 0, speed: 1, hud: newHud(), tools: null }; resetHud(g); refreshHud(g, 0); return g; };
const town = (sim, name) => sim.list('town').find((t) => t.name === name);

describe('the other gods', () => {
  it('each has a mind, a home and numbers', () => {
    const list = rivalsOf(island());
    expect(list.map((r) => [r.god, r.mind, r.home, r.towns, r.soldiers])).toEqual([[1, 'warlike', 'east', 1, 0], [2, 'splendid', 'south', 1, 0], [3, 'cunning', 'west', 1, 0]]);
    expect(list.every((r) => r.people > 10 && r.at.x > 0)).toBe(true);
  });
  it('nothing of this in the campaign', () => {
    const sim = new Sim({ land: 'empty', seed: 3 });
    expect([isAlone(sim), rivalsOf(sim), adviceOf(sim), whoIs(sim, 1)]).toEqual([false, [], null, null]);
  });
  it('messages say who it is, in both languages', () => {
    const sim = island(), g = game(sim), home = town(sim, 'home'), who = { mind: 'warlike', home: 'east' };
    hudEvent(g, { type: 'warning', god: 0, by: 1, town: home.id, x: 1, z: 1, in: 600 });
    hudEvent(g, { type: 'townTaken', town: town(sim, 'alder').id, name: 'alder', from: -1, god: 1, x: 1, z: 1 });
    hudEvent(g, { type: 'townEmpty', town: town(sim, 'brook').id, name: 'brook', village: 1, was: -1, god: 1, x: 1, z: 1 });
    hudEvent(g, { type: 'godOut', god: 1 });
    expect(g.hud.messages.map((m) => [m.key, m.params.who])).toEqual(['msg.warning.who', 'msg.townTaken.who', 'msg.townWon.who', 'msg.godOut.who'].map((k) => [k, who]));
    for (const d of Object.values(DICTS)) for (const m of g.hud.messages) expect(d[m.key]).toContain('{who}');
  });
});

describe('how they regard you', () => {
  it('a messenger says it with the reason, an advisor what helps, the quest book how it stands', () => {
    const sim = island(), g = game(sim), who = { mind: 'warlike', home: 'east' };
    hudEvent(g, { type: 'wary', god: 1, of: 2, step: 3, was: 2, why: 'raid' });
    expect(g.hud.messages).toEqual([]);
    hudEvent(g, { type: 'wary', god: 1, of: 0, step: 1, was: 0, why: 'arms' });
    expect(g.hud.messages.map((m) => [m.key, m.params])).toEqual([['msg.wary.who', { mood: 1, cause: 'arms', who }]]);
    expect(g.hud.dialog).toBeFalsy();
    hudEvent(g, { type: 'wary', god: 1, of: 0, step: 2, was: 1, why: 'raid' });
    refreshHud(g, 0);
    expect(g.hud.dialog).toMatchObject({ who: 'flaum' });
    hudEvent(g, { type: 'wary', god: 1, of: 0, step: 1, was: 2, why: '' });
    expect(g.hud.messages.at(-1)).toMatchObject({ key: 'msg.wary.less.who', tone: 'good' });
    sim.sys.rival.gods[1] = { eyes: { 0: { v: 600000, step: 2, why: 'raid' } } };
    expect(rivalsOf(sim).map((r) => r.mood)).toEqual([2, 0, 0]);
  });
  it('without a bare number, in both languages', () => {
    for (const d of Object.values(DICTS)) {
      for (const n of [0, 1, 2, 3]) expect(d[`rival.mood.${n}`]).toBeTruthy();
      for (const k of ['arms', 'glory', 'wonder', 'march', 'raid', 'fear', 'lure']) expect(d[`rival.cause.${k}`], k).toBeTruthy();
      for (const k of ['msg.wary', 'msg.wary.who', 'wary.flaum.2', 'wary.flaum.3', 'wary.russ.2', 'wary.russ.3', 'rival.mood']) expect(d[k], k).not.toMatch(/\d|\{n\}/);
    }
  });
});

describe('advice', () => {
  it('beds first, then arms, then the villages', () => {
    const sim = island(), home = town(sim, 'home');
    for (let i = 0; i < 60; i++) sim.step(); // everybody finds a bed first
    expect(adviceOf(sim)).toMatchObject({ what: 'village' });
    sim.tick = 4000;
    expect(adviceOf(sim)).toMatchObject({ what: 'armoury', town: 'home' });
    for (const p of sim.list('person')) if (p.town === home.id) p.home = 0;
    expect(adviceOf(sim).what).toBe('home');
    home.stock.food = 0;
    expect(adviceOf(sim).what).toBe('food');
  });
  it('every word exists in both languages', () => {
    for (const d of Object.values(DICTS)) {
      for (const k of ['attacked', 'food', 'home', 'armoury', 'muster', 'village', 'coming', 'town']) expect(d[`rival.next.${k}`], k).toBeTruthy();
      for (const k of ['bare', 'taken', 'empty']) expect(d[`ui.lost.${k}`], k).toBeTruthy();
      for (const m of ['warlike', 'splendid', 'cunning']) expect(d[`rival.who.${m}`]).toContain('{town}');
    }
  });
});

describe('the end', () => {
  it('says who took the last town and whether anybody was armed', () => {
    const sim = island(), g = game(sim), who = { mind: 'warlike', home: 'east' }, e = { type: 'townTaken', town: town(sim, 'home').id, name: 'home', from: 0, god: 1, x: 1, z: 1 };
    hudEvent(g, e);
    expect(g.hud.fell).toEqual({ how: 'bare', town: 'home', who });
    expect(fallOf(sim, { town: 'home', by: 1, soldiers: 5 }).how).toBe('taken');
    expect(fallOf(sim, { town: 'home' })).toEqual({ how: 'empty', town: 'home', who: null });
    resetHud(g);
    expect(g.hud.fell).toBe(null);
  });
});
