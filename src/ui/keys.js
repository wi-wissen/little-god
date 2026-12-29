// Every key of the game: the list in the settings, and what the player may change (game/keymap.js keeps the choice). Whoever adds a key adds
// it here: tests/ui/keys.test.js finds the ones that are missing or used twice.
//   keys: action → its keys, the first one is shown. 'KeyW' is a place on the keyboard (KeyboardEvent.code), 'z' the letter printed there,
//   'Alt' a key held down (row with `slots`: together with 1 … 9); fixed: nobody changes these
//   what: text menu.keys.do.*, actions: menu.keys.act.*; when: only then, and only then may it take the place of another key.
//   caps and codes of a row are worked out from its keys as they are at first.

const digits = (held, last = 9) => Array.from({ length: last }, (_, i) => `${held}Digit${i + 1}`);
const PLACE = { ',': 'Comma', '.': 'Period' };
/** Where a printed letter lies on most keyboards */
export const placeOf = (key) => (key.length > 1 ? key : PLACE[key] ?? `Key${key.toUpperCase()}`);
const CAPS = { Space: 'space', Backspace: 'back', Enter: 'enter', Escape: 'Esc', Alt: 'alt', Shift: 'shift', Ctrl: 'ctrl', NumpadAdd: '+', NumpadSubtract: '−' };
export const capAtFirst = (key) => CAPS[key] ?? (key.length === 1 ? key.toUpperCase() : key.replace(/^(Key|Digit)/, ''));

const row = (what, keys, more = {}) => {
  const all = Object.values(keys);
  return { what, keys, caps: [...all.map(([k]) => capAtFirst(k)), ...(more.slots ? ['1–9'] : [])], codes: more.slots ? all.flatMap(([k]) => digits(`${k}+`)) : all.flat().map(placeOf), ...more };
};

export const KEYS = [
  row('move', { forward: ['KeyW', 'ArrowUp'], left: ['KeyA', 'ArrowLeft'], back: ['KeyS', 'ArrowDown'], right: ['KeyD', 'ArrowRight'] }),
  row('turn', { turnLeft: ['KeyQ'], turnRight: ['KeyE'] }),
  row('tilt', { tiltUp: ['KeyT'], tiltDown: ['KeyF'] }),
  row('zoom', { closer: ['NumpadAdd', 'BracketRight', 'Equal', 'PageUp'], farther: ['NumpadSubtract', 'Slash', 'Minus', 'PageDown'] }),
  // printed letters: on a German keyboard the Z lies where others have the Y
  row('centre', { centre: ['z'] }),
  row('creature', { creature: ['k'] }),
  row('call', { call: ['n'] }),
  row('towns', { townBefore: [','], townNext: ['.'] }),
  row('troops', { troopBefore: ['u'], troopNext: ['i'] }),
  row('enemy', { enemy: ['x'] }),
  row('mark', { mark: ['Alt'] }, { slots: true }),
  row('recall', { recall: ['Shift'] }, { slots: true }),
  row('platoon', { platoon: ['Ctrl'] }, { slots: true }),
  row('build', { build: ['b'] }),
  row('miracles', { miracles: ['m'] }),
  row('quests', { quests: ['j'] }),
  row('tribute', { tribute: ['v'] }),
  row('beast', { beast: ['l'] }),
  row('laydown', { laydown: ['Backspace'] }),
  row('pause', { pause: ['Space', 'KeyP'] }),
  row('speed', { speed1: ['Digit1'], speed2: ['Digit2'], speed3: ['Digit3'] }),
  row('duel', { duel1: ['Digit1'], duel2: ['Digit2'], duel3: ['Digit3'], duel4: ['Digit4'] }, { when: 'duel' }),
  row('sign', { sign: ['KeyG'] }),
  row('repeat', { repeat: ['KeyR'] }),
  row('several', { several: ['KeyC'] }),
  row('push', { push: ['KeyH'] }),
  row('dev', { dev: ['F3'] }, { fixed: true }),
  row('confirm', { confirm: ['Enter'] }, { fixed: true }),
  row('close', { close: ['Escape'] }, { fixed: true }),
];
/** Caps that are words */
export const WORDS = ['space', 'alt', 'shift', 'ctrl', 'back', 'enter'];
/** What is printed on keys that are neither letters nor digits, where the browser does not know better */
export const NAMES = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Semicolon: ';', Quote: '\'', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Slash: '/', Equal: '=', Minus: '-', Backquote: '`', IntlBackslash: '<', PageUp: 'Page ↑', PageDown: 'Page ↓', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', NumpadDecimal: 'Num .' };
