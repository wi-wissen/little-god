// Keys the player sets himself, and a camera that answers as he likes.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { actionOf, capOf, changed, heldOf, keymap, keysOf, load, resetKeys, setKey, shownKeys, tryKey } from '../../src/game/keymap.js';
import { steering } from '../../src/game/steering.js';
import { makeEngine } from './helpers.js';

const ev = (code, key = code.replace(/^(Key|Digit)/, '').toLowerCase(), more = {}) => ({ code, key, ...more });
const bind = (action, e) => { const f = tryKey(action, e); setKey(action, f); return f; };
afterEach(() => { vi.unstubAllGlobals(); resetKeys(); keymap.caps = {}; Object.assign(steering, { move: 1, turn: 1, zoom: 1, backMove: false, backTurn: false, backTilt: false, backZoom: false }); });

describe('keys of the player', () => {
  it('a free key is taken, the old one does nothing any more, the arrows stay', () => {
    expect(bind('forward', ev('KeyO'))).toMatchObject({ why: '', by: '' });
    expect([actionOf(ev('KeyO')), actionOf(ev('KeyW')), actionOf(ev('ArrowUp', 'ArrowUp'))]).toEqual(['forward', '', 'forward']);
    expect(shownKeys('forward').map(capOf)).toEqual(['O']);
    resetKeys();
    expect([actionOf(ev('KeyO')), actionOf(ev('KeyW')), changed()]).toEqual(['', 'forward', false]);
  });
  it('a key in use names its owner; nothing happens before the swap, then both have one', () => {
    const f = tryKey('sign', ev('KeyB'));
    expect(f).toMatchObject({ why: 'taken', by: 'build', cap: 'B' });
    expect(changed()).toBe(false);
    setKey('sign', f);
    expect([actionOf(ev('KeyB')), actionOf(ev('KeyG'))]).toEqual(['sign', 'build']);
    // and back: everything is as it was
    setKey('sign', tryKey('sign', ev('KeyG')));
    expect([actionOf(ev('KeyG')), actionOf(ev('KeyB'))]).toEqual(['sign', 'build']);
    expect(changed()).toBe(false);
  });
  it('also the second key of a row can be taken; the list then shows what came for it', () => {
    bind('enemy', ev('ArrowUp', 'ArrowUp'));
    expect([actionOf(ev('ArrowUp', 'ArrowUp')), actionOf(ev('KeyW')), actionOf(ev('KeyX'))]).toEqual(['enemy', 'forward', 'forward']);
    expect(shownKeys('forward').map(capOf)).toEqual(['W', 'X']);
  });
  it('Escape, Enter, Tab and the keys of the browser stay; Alt, Shift and Ctrl only with the numbers', () => {
    for (const c of ['Escape', 'Enter', 'NumpadEnter', 'Tab', 'F1', 'F5', 'F12', 'MetaLeft', '']) expect(tryKey('sign', ev(c, c)).why, c).toBe('kept');
    expect(tryKey('sign', ev('ShiftLeft', 'Shift')).why).toBe('plain');
    expect(tryKey('mark', ev('KeyO')).why).toBe('held');
    expect(setKey('sign', tryKey('sign', ev('F5', 'F5')))).toBe(false);
    const f = tryKey('mark', ev('ShiftLeft', 'Shift'));
    expect(f).toMatchObject({ why: 'taken', by: 'recall' });
    setKey('mark', f);
    expect([heldOf({ shiftKey: true }), heldOf({ altKey: true }), heldOf({ ctrlKey: true }), heldOf({ ctrlKey: true, altKey: true })]).toEqual(['mark', 'recall', 'platoon', '']);
  });
  it('the moves of a fight may share a key with something else, not with each other', () => {
    expect([actionOf(ev('Digit1'), 'duel'), actionOf(ev('Digit1'))]).toEqual(['duel1', 'speed1']);
    expect(bind('duel1', ev('KeyW')).why).toBe('');
    expect([actionOf(ev('KeyW'), 'duel'), actionOf(ev('KeyW'))]).toEqual(['duel1', 'forward']);
    expect(tryKey('duel2', ev('KeyW'))).toMatchObject({ why: 'taken', by: 'duel1' });
  });
  it('whatever is swapped, no key ever has two actions and no action is left without one', () => {
    const codes = ['KeyW', 'KeyB', 'Digit2', 'Space', 'ArrowLeft', 'KeyZ', 'Period', 'KeyO', 'PageUp', 'Backspace', 'KeyP'], actions = ['forward', 'build', 'speed2', 'pause', 'centre', 'closer', 'laydown', 'townNext', 'enemy', 'sign'];
    for (let i = 0; i < 300; i++) bind(actions[(i * 7) % actions.length], ev(codes[(i * 5 + (i >> 3)) % codes.length], codes[(i * 5 + (i >> 3)) % codes.length] === 'Period' ? '.' : undefined));
    const all = ['left', 'right', 'back', 'speed1', 'speed3', 'creature', ...actions].flatMap(keysOf);
    expect(all.filter((k, i) => all.indexOf(k) !== i)).toEqual([]);
    for (const a of actions) expect(keysOf(a).length, a).toBeGreaterThan(0);
  });
  it('German: the printed Z is the centre, and that is what a conflict says', () => {
    expect(tryKey('sign', ev('KeyY', 'z'))).toMatchObject({ why: 'taken', by: 'centre', cap: 'Z' });
    expect(tryKey('sign', ev('KeyZ', 'y'))).toMatchObject({ why: '', cap: 'Y' });
    bind('sign', ev('KeyZ', 'y'));
    expect(shownKeys('sign').map(capOf)).toEqual(['Y']);
    // French: W A S D stay together, although a Z is printed on the first of them
    resetKeys();
    expect(actionOf(ev('KeyW', 'z'))).toBe('forward');
  });
  it('is kept in the browser; damaged and doubled entries are left out, the choice of the player goes first', () => {
    const kept = {};
    vi.stubGlobal('localStorage', { setItem: (k, v) => { kept[k] = v; }, getItem: (k) => kept[k] ?? null, removeItem: (k) => { delete kept[k]; } });
    bind('forward', ev('KeyO'));
    const [name] = Object.keys(kept), saved = JSON.parse(kept[name]);
    expect(name).toMatch(/\.keys$/);
    load(null); expect(actionOf(ev('KeyO'))).toBe('');
    load(saved); expect(actionOf(ev('KeyO'))).toBe('forward');
    resetKeys(); expect(kept).toEqual({});
    load({ own: { sign: ['KeyB', 7], repeat: ['KeyB'], close: ['KeyO'], nobody: ['KeyU'], mark: ['KeyM'], push: 'x', forward: ['F5'], enemy: ['KeyW'] }, caps: { KeyB: 'much too long' } });
    expect([keysOf('sign'), keysOf('repeat'), keysOf('close'), keysOf('mark'), keysOf('push')]).toEqual([['KeyB'], ['KeyR'], ['Escape'], ['Alt'], ['KeyH']]);
    // the key the player gave to the enemy is not that of the game any more, the arrow still is
    expect([keysOf('enemy'), keysOf('forward')]).toEqual([['KeyW'], ['ArrowUp']]);
    for (const bad of ['x', 5, [], { own: 3 }, { own: null }]) { load(bad); expect(changed()).toBe(false); }
  });
});

describe('camera as the player likes it', () => {
  const engine = () => { const g = makeEngine(); g.rig.pitch = 1; g.rig.lookAt(256, 256, { dist: 60, instant: true }); g.rig.update(0); g.rig.calm = { matches: true }; return g; };
  const T = (id) => ({ pointerType: 'touch', pointerId: id, buttons: 1 });
  /** way of the view while the ground is pulled, by mouse or finger */
  const pull = (more) => { const g = engine(), { x, z } = g.rig; g.fire('pointerdown', 500, 400, { buttons: 1, ...more }); for (let i = 1; i <= 10; i++) { g.time += 20; g.fire('pointermove', 500 + i * 8, 400, { buttons: 1, ...more }); } g.fire('pointerup', 580, 400, more); return Math.hypot(g.rig.x - x, g.rig.z - z) * Math.sign(g.rig.x - x); };
  it.each([['mouse', {}], ['finger', T(1)]])('%s: faster, slower and the other way round', (_, more) => {
    const usual = pull(more);
    expect(usual).toBeLessThan(-2);
    steering.move = 2; expect(pull(more) / usual).toBeCloseTo(2, 1);
    steering.move = 0.5; expect(pull(more) / usual).toBeCloseTo(0.5, 1);
    steering.move = 1; steering.backMove = true; expect(pull(more) / usual).toBeCloseTo(-1, 1);
  });
  it('two fingers: zoom, twist and tilt follow as well', () => {
    const two = (a, b) => { const g = engine(), { dist, yaw, pitch } = g.rig; g.fire('pointerdown', 400, 400, T(1)); g.fire('pointerdown', 600, 400, T(2)); for (let i = 1; i <= 20; i++) { g.time += 20; g.fire('pointermove', ...a(i / 20), T(1)); g.fire('pointermove', ...b(i / 20), T(2)); } expect([...g.input.cam.keys()]).toEqual([1, 2]); g.fire('pointerup', 0, 0, T(1)); g.fire('pointerup', 0, 0, T(2)); expect(g.input.cam.size).toBe(0); return { zoom: Math.log(g.rig.dist / dist), turn: g.rig.yaw - yaw, tilt: g.rig.pitch - pitch }; };
    const spread = () => two((k) => [400 - 100 * k, 400], (k) => [600 + 100 * k, 400]).zoom, tilt = () => two((k) => [400, 400 + 60 * k], (k) => [600, 400 + 60 * k]).tilt;
    const twist = () => two((k) => [500 - 100 * Math.cos(k), 400 - 100 * Math.sin(k)], (k) => [500 + 100 * Math.cos(k), 400 + 100 * Math.sin(k)]).turn;
    const usual = [spread(), twist(), tilt()];
    for (const v of usual) expect(Math.abs(v)).toBeGreaterThan(0.1);
    Object.assign(steering, { turn: 0.5, zoom: 0.5 });
    [spread(), twist(), tilt()].forEach((v, i) => expect(v / usual[i], String(i)).toBeCloseTo(0.5, 1));
    Object.assign(steering, { turn: 1, zoom: 1, backTurn: true, backTilt: true, backZoom: true });
    expect([spread(), twist(), tilt()].map((v, i) => Math.sign(v / usual[i]))).toEqual([-1, -1, -1]);
  });
  it('wheel, right button and keys; turned round only for hand and wheel, keys keep their way', () => {
    const run = () => {
      const g = engine(), a = { ...g.rig }, out = {};
      g.fire('wheel', 500, 400, { deltaY: 100, deltaX: 0, deltaMode: 0 }); out.wheel = Math.log(g.rig.dist / a.dist);
      const { yaw } = g.rig; g.fire('pointermove', 500, 400); g.fire('pointerdown', 500, 400, { buttons: 2 }); g.fire('pointermove', 560, 400, { buttons: 2 }); g.fire('pointerup', 560, 400); out.turn = g.rig.yaw - yaw;
      const { x } = g.rig, y = g.rig.yaw; g.rig.yaw = 0; g.input.keydown({ code: 'KeyD', target: null }); g.frames(5); out.key = (g.rig.x - x) / g.rig.dist; g.rig.yaw = y;
      return out;
    }, usual = run();
    Object.assign(steering, { move: 2, turn: 2, zoom: 2 });
    const fast = run();
    for (const k of ['wheel', 'turn', 'key']) expect(fast[k] / usual[k], k).toBeCloseTo(2, 0);
    Object.assign(steering, { move: 1, turn: 1, zoom: 1, backMove: true, backTurn: true, backZoom: true });
    const back = run();
    expect([Math.sign(back.wheel / usual.wheel), Math.sign(back.turn / usual.turn), Math.sign(back.key / usual.key)]).toEqual([-1, -1, 1]);
  });
});
