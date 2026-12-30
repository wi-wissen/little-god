import { expect, it } from 'vitest';
import { DICTS } from '../../src/i18n/index.js';
import { localOf } from '../../src/ui/cards/kambara.js';

it('keeps personal names, lets the speaker react to the occasion and leaves named roles alone', () => {
  const who = { people: 'kambara', stage: 'adult', sex: 1, act: 'dance', id: 64 };
  expect(localOf({ ...who, named: 'guest' })).toBeNull();
  expect(localOf({ ...who, people: 'ash' })).toBeNull();
  const { name } = localOf(who);
  for (const act of ['held', 'flee', 'work', 'eat', 'wait', 'dance', 'play', 'chat', 'pray', 'kneel', 'wave', 'sit']) {
    for (const stage of ['adult', 'child', 'old']) {
      const reply = localOf({ ...who, act, stage });
      expect(reply.name).toBe(name);
      for (const lang of ['de', 'en']) expect(DICTS[lang][reply.quote]).toBeTruthy();
    }
  }
  expect(localOf({ ...who, act: 'sleep' }).quote).toBe('');
});
