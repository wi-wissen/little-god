import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { resetKeys, setKey, tryKey } from '../../src/game/keymap.js';
import { DICTS, t } from '../../src/i18n/index.js';
import { capText } from '../../src/ui/capText.js';
import { KEYS, WORDS } from '../../src/ui/keys.js';
import { CODE_KEYS } from '../../src/ui/script/keys.js';

const root = new URL('../../src/', import.meta.url);
const files = (dir) => readdirSync(new URL(dir, root), { recursive: true }).map(String).filter((f) => /\.(js|vue)$/.test(f)).map((f) => `${dir}/${f}`);

describe('the list of keys', () => {
  it('no key is used twice', () => {
    const plain = KEYS.filter((k) => !k.when).flatMap((k) => k.codes);
    expect(plain.filter((c, i) => plain.indexOf(c) !== i)).toEqual([]);
    // only the moves of a fight may take the place of other keys, while it lasts
    expect(KEYS.filter((k) => k.when).map((k) => k.what)).toEqual(['duel']);
    const caps = KEYS.filter((k) => !k.when).map((k) => k.caps.join(' '));
    expect(new Set(caps).size).toBe(caps.length);
  });
  it('every key the code asks for is listed', () => {
    const known = new Set([...KEYS, ...CODE_KEYS].flatMap((k) => k.codes.map((c) => c.split('+').at(-1)))), found = new Set();
    for (const f of [...files('game'), ...files('ui')].filter((n) => n !== 'ui/keys.js')) for (const [, c] of readFileSync(new URL(f, root), 'utf8').matchAll(/\b(Key[A-Z]|Digit\d|Arrow(?:Up|Down|Left|Right)|Numpad[A-Z][a-z]+|Page(?:Up|Down)|Bracket(?:Left|Right)|Backspace|Backslash|Slash|Equal|Minus|Comma|Period|Semicolon|Quote|Tab|Delete|Insert|Home|End)\b(?=['":])/g)) found.add(c);
    // the code asks for actions, and the list gives them their keys: every one is known, and none is idle
    const all = KEYS.flatMap((k) => (k.fixed ? [] : Object.keys(k.keys))), code = ['game/Input.js', 'game/quick.js', 'game/keymap.js', 'game/tools/index.js', 'ui/App.vue'].map((f) => readFileSync(new URL(f, root), 'utf8')).join('\n');
    expect(all.filter((a) => !/^duel\d$/.test(a) && !new RegExp(`\\b${a}:|'${a}'`).test(code))).toEqual([]);
    for (const [, a] of code.matchAll(/(?<![.\w])(?:what|actionOf\(e\)|held|move) === '([a-zA-Z0-9]+)'/g)) expect(all, a).toContain(a);
    expect(new Set([...found, ...all]).size).toBeGreaterThan(20);
    expect([...found].filter((c) => !known.has(c))).toEqual([]);
  });
  it('and explained in both languages', () => {
    for (const lang of ['de', 'en']) for (const k of [...KEYS.map((o) => `menu.keys.do.${o.what}`), ...WORDS.map((w) => `menu.keys.cap.${w}`), ...CODE_KEYS.map((o) => `code.do.${o.what}`)]) expect(DICTS[lang][k], `${lang} ${k}`).toBeTruthy();
  });
  it('every single key has a name of its own, for the list and for conflicts', () => {
    const actions = KEYS.flatMap((r) => (r.fixed ? [] : Object.keys(r.keys)));
    expect(new Set(actions).size).toBe(actions.length);
    for (const lang of ['de', 'en']) { const names = actions.map((a) => DICTS[lang][`menu.keys.act.${a}`]); expect(names.every(Boolean)).toBe(true); expect(new Set(names).size, lang).toBe(names.length); }
  });
  it('what the interface says about keys follows the choice of the player', () => {
    expect([capText('turnLeft'), capText('duel1'), capText('pause')]).toEqual(['Q', '1', t('menu.keys.cap.space')]);
    setKey('turnLeft', tryKey('turnLeft', { code: 'KeyO', key: 'o' }));
    try { expect(capText('turnLeft')).toBe('O'); } finally { resetKeys(); }
    // no text names a key that can be changed
    for (const lang of ['de', 'en']) for (const [k, v] of Object.entries(DICTS[lang])) if (/^(ui|msg|err)\./.test(k)) expect(`${k} ${v}`).not.toMatch(/\b(Taste|key) [A-Z]\b|\b[A-Z] (und|and) [A-Z]\b/);
  });
});
