// The first world somebody builds: no goal yet, no names yet, a rival whose town has a name of its own.
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { rivalsOf } from '../../src/game/rivals.js';
import { I18nPlugin, i18n, t } from '../../src/i18n/index.js';
import { place } from '../../src/sim/editor/edit.js';
import { registerWorld } from '../../src/sim/editor/land.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { questsOf } from '../../src/sim/systems/goals.js';
import { Sim } from '../../src/sim/sim.js';
import CheckList from '../../src/ui/editor/CheckList.vue';
import { TOOLS } from '../../src/ui/editor/tools.js';
import { rowName } from '../../src/ui/editor/worlds.js';
import Quests from '../../src/ui/hud/Quests.vue';

const html = (part, props) => { i18n.lang = 'de'; return renderToString(createSSRApp(part, props).use(I18nPlugin)); };

describe('a first world', () => {
  it('begins with new land, and the check says that there is no goal', async () => {
    expect(TOOLS.ground[0].id).toBe('land');
    expect(await html(CheckList, { problems: [], aimless: true })).toContain('Ein Ziel hat sie noch nicht');
    expect(await html(CheckList, { problems: [] })).not.toContain('data-test="ed-aimless"');
  });
  it('what has no name yet is not called "…" or "goal"', () => {
    i18n.lang = 'de';
    const { world, grids } = startWorld('island', {}), land = registerWorld({ ...world, story: 'objective("goal", people("town") >= 900, win(), title=text("…", "…"))' }, grids), sim = new Sim({ land, seed: 1, options: { story: 1 } });
    for (let i = 0; i < 30; i++) sim.step();
    const [quest] = questsOf(sim, 0);
    expect([t(quest.title, null, 'de'), t(quest.title, null, 'en')]).toEqual([t('quest.kind.gold', null, 'de'), t('quest.kind.gold', null, 'en')]);
    expect([rowName('goal'), rowName('q1')]).toEqual(['Ziel', 'q1']);
  });
  it('its rivals are called after their own towns', () => {
    const { world, grids } = startWorld('island', {}), put = place(world, { kind: 'town', god: 1, size: 'small', x: 256_000, z: 340_000, name: 'nebelheim' });
    expect(put.code).toBeFalsy();
    const sim = new Sim({ land: registerWorld(put.world, grids), seed: 1 });
    expect(rivalsOf(sim)).toMatchObject([{ god: 1, mind: 'warlike', home: 'nebelheim', towns: 1 }]);
  });
  it('the quest book lists the other gods, or says that there is nothing to win', async () => {
    const rivals = [{ god: 1, mind: 'cunning', home: 'east', towns: 2, people: 40, soldiers: 5, at: null }, { god: 2, mind: 'splendid', home: 'south', towns: 0, people: 0, soldiers: 0, at: null }];
    expect(await html(Quests, { quests: [], rivals })).toContain('Noch ein Gott');
    const Open = { ...Quests, data: () => ({ open: true, all: false, more: false }) }, text = await html(Open, { quests: [], rivals, advice: { what: 'home', town: 'home', n: 7, at: { x: 1, z: 1 } } });
    for (const s of ['Der Listige von Morgenau', '2 Orte, 40 Leute, 5 Soldaten', 'Hat keine Stadt mehr.', '7 Leute in Neu-Lindra haben kein Bett', 'data-test="show-advice"']) expect(text).toContain(s);
    expect(await html(Open, { quests: [], own: true })).toContain('Diese Welt hat kein Ziel');
  });
});
