// The quest book never shows a raw key: every title and hint of every land has words in both languages.
import { expect, it } from 'vitest';
import { questList } from '../../src/game/hud.js';
import { DICTS } from '../../src/i18n/index.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { questsOf } from '../../src/sim/systems/goals.js';
import { Sim } from '../../src/sim/sim.js';

it.each(LAND_ORDER)('%s: titles and both ways have words', (land) => {
  const sim = new Sim({ land, seed: 1, options: { story: 1 } });
  for (let i = 0; i < 30; i++) sim.step();
  // in land 1 the aim comes into the book with the call home
  if (land === 'beach') Object.assign(sim.sys.goals.rows.goal, { s: 1, at: sim.tick });
  const quests = questList(questsOf(sim), sim), keys = quests.flatMap((q) => [q.title, ...(q.ways ?? []).map((w) => w.text)]);
  expect(quests.some((q) => q.ways?.length === 2)).toBe(true);
  for (const key of keys) for (const lang of ['de', 'en']) expect(DICTS[lang][key], `${lang} ${key}`).toBeTruthy();
});
