// Every component is rendered once in both languages without a browser: templates compile, all texts and icons exist.
import { statSync } from 'node:fs';
import { afterAll, describe, it, expect } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { MIRACLE_KEYS } from '../../src/sim/data/miracles.js';
import { Sim } from '../../src/sim/sim.js';
import { addTown, addBuilding, addPerson } from '../../src/sim/town.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { ARMS } from '../../src/sim/data/army.js';
import { addPlatoon } from '../../src/sim/systems/army.js';
import { startDuel } from '../../src/sim/systems/duel.js';
import { LINES } from '../../src/sim/data/lines.js';
import { SHOP } from '../../src/sim/data/tribute.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { questsOf } from '../../src/sim/systems/goals.js';
import { newHud, questList, refreshHud, say } from '../../src/game/hud.js';
import { I18nPlugin, has, i18n } from '../../src/i18n/index.js';
import { ICONS } from '../../src/ui/art/icons.js';
import { PORTRAITS } from '../../src/ui/art/portraits.js';
import { short } from '../../src/ui/format.js';
import { GROUPS } from '../../src/ui/hud/groups.js';

const files = import.meta.glob('../../src/ui/**/*.vue', { eager: true });
const C = Object.fromEntries(Object.entries(files).map(([p, m]) => [p.split('/').at(-1).slice(0, -4), m.default]));
const before = i18n.lang;
afterAll(() => { i18n.lang = before; });

const missing = new Set();
async function render(name, props, patch = {}) {
  const comp = Object.keys(patch).length ? { ...C[name], data() { return { ...C[name].data?.call(this), ...patch }; } } : C[name];
  let html = '';
  for (const lang of ['de', 'en']) {
    i18n.lang = lang;
    const app = createSSRApp({ render: () => h(comp, props) }).use(I18nPlugin), { $t } = app.config.globalProperties;
    app.config.warnHandler = (m) => { throw new Error(`${name}: ${m}`); };
    app.config.globalProperties.$t = (k, p) => { if (!has(k)) missing.add(k); return $t(k, p); };
    html = await renderToString(app);
    expect(html).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}/);
  }
  return html;
}
function game() {
  const sim = new Sim({ land: 'empty', seed: 3 }), town = addTown(sim, { god: 0, x: 256000, z: 256000 });
  const ids = { villa: addBuilding(sim, town, 'villa', 240000, 270000).id, site: addBuilding(sim, town, 'temple', 220000, 270000, 0, { site: { wood: 100, ore: 0, work: 0 } }).id, tower: addBuilding(sim, town, 'highrise', 280000, 270000).id, field: addBuilding(sim, town, 'field', 280000, 240000).id };
  ids.adult = addPerson(sim, town, 250000, 270000, { days: 6 }).id; ids.child = addPerson(sim, town, 250000, 271000, { days: 1 }).id; ids.old = addPerson(sim, town, 250000, 272000, { days: 21 }).id;
  ids.creature = addCreature(sim, { x: 262000, z: 262000 }).id;
  ids.centre = [...sim.all('building')].find((b) => b.type === 'centre').id;
  sim.run(3);
  const engine = { sim, god: 0, speed: 1, hud: newHud(), command() {}, tools: null };
  refreshHud(engine);
  return { sim, engine, hud: engine.hud, ids, pick: (id) => { engine.hud.selected = id; refreshHud(engine); return structuredClone(engine.hud.picked); } };
}

describe('components', () => {
  it('render in both languages with all their texts', async () => {
    const { sim, engine, hud, ids, pick } = game(), p = { engine, hud };
    await render('TopStrip', { hud }); await render('DayDial', p);
    hud.wish = 'villa';
    hud.menu = 'build';
    for (const canUnlock of [false, true]) for (const { id } of GROUPS) { hud.god.canUnlock = canUnlock; expect(await render('BuildMenu', p, { group: id })).toContain(`data-test="group-${id}"`); }
    hud.menu = 'miracles';
    for (const signs of [false, true]) { hud.god.signs = signs; hud.god.last = signs ? 'water' : ''; for (const m of hud.miracles) m.unlocked = signs; await render('MiracleBar', p); }
    hud.menu = '';
    expect(await render('BuildMenu', p)).toContain('data-test="wish"');
    for (const several of [false, true]) { hud.several = several; await render('HandBar', { engine, hud: { ...hud, god: { ...hud.god, several: true, ghost: true } } }); }
    const info = { type: '', code: '', placed: true, touch: false, turn: false, rot: 0, view: 0, keep: false, confirm: false, target: 0 };
    for (const name of ['road', 'unroad', 'blanket', 'demolish', 'sign', 'push']) await render('ToolBar', { engine, info: { ...info, name } });
    await render('ToolBar', { engine, info: { ...info, name: 'demolish', type: 'villa', target: 5, confirm: true } });
    for (const type of ['villa', 'field']) for (const touch of [true, false]) await render('ToolBar', { engine, info: { ...info, name: 'build', type, touch, confirm: touch, turn: true } });
    for (const who of ['mira', 'flaum', 'russ']) { say(engine, { who, text: { de: 'Hallo', en: 'Hello' } }); await render('Dialogue', { line: { ...hud.dialog, who } }); }
    const keys = ['born', 'died', 'died.age', 'died.hunger', 'built', 'destroyed', 'disciple', 'dismissed', 'creatureFaint', 'creatureWake', 'creatureFree', 'creatureSwap'];
    await render('Feed', { messages: keys.map((k, id) => ({ id, key: `msg.${k}`, params: { building: 'villa', job: 'farmer' }, tone: '', count: 1 })) });
    await render('CreatureButton', { creature: hud.creature });
    for (const id of [ids.adult, ids.child, ids.old]) for (const more of [{}, { named: 'oda' }, { home: 'villa', job: 'farmer', disciple: true, hp: 50, carry: { res: 'wood', amount: 3 } }]) await render('PersonCard', { engine, info: { ...pick(id), ...more } });
    expect(await render('PersonCard', { engine, info: { ...pick(ids.adult), spared: true } })).toContain('data-test="person-spared"'); expect(await render('PersonCard', { engine, info: { ...pick(ids.adult), spared: false } })).not.toContain('person-spared');
    for (const act of ['idle', 'gaze', 'work', 'eat', 'sleep', 'fun', 'care', 'pray', 'flee', 'wander', 'chat', 'sit', 'dance', 'play', 'follow', 'trail', 'wave', 'kneel', 'back', 'held', 'down', 'wait', 'march']) expect([act, has(`ui.act.${act}`)]).toEqual([act, true]);
    for (const id of [ids.villa, ids.site, ids.tower, ids.field]) await render('BuildingCard', { engine, info: pick(id) }, { sure: id === ids.villa });
    await render('BuildingCard', { engine, info: { ...pick(ids.tower), storeys: 7, hp: 50 } });
    await render('BuildingCard', { engine, info: { ...pick(ids.tower), hp: 50, scar: true } });
    await render('Feed', { messages: [['msg.creatureCopy', { deed: 'help.water' }], ['msg.creatureSkill', { skill: 'carry', step: 2 }], ['msg.mended', {}], ['msg.mended.together', {}]].map(([key, params], id) => ({ id, key, params, tone: '', count: 1 })) });
    for (const wish of ['', 'well']) await render('TownCard', { engine, info: { ...pick(ids.centre), wish } });
    const c = sim.get(ids.creature);
    await render('CreatureCard', { engine, info: pick(ids.creature) }, { mind: true });
    Object.assign(c, { last: { deed: 'eat.food', tick: sim.tick, sum: 0, part: 0 }, leash: { target: ids.villa, x: 0, z: 0, r: 1 } }); c.lean['eat.food'] = 100; c.why['eat.food'] = 'praise'; c.lean.dance = -40; c.deals = ['eat.person', 'steal'];
    expect(await render('CreatureCard', { engine, info: pick(ids.creature) }, { mind: true, choosing: true })).toContain('always');
    for (const { key } of hud.miracles) await render('Charge', { engine, miracle: key });
    for (const item of ['overgrowth', 'temple', 'hand.signs', ...['gather', 'build', 'entertain', 'fight'].flatMap((r) => [`creature.${r}.1`, `creature.${r}.2`])]) expect(await render('Offer', { engine, item, tribute: 5 })).not.toContain(item.includes('.') ? `>${item}<` : '~');
    for (const mine of [true, false]) await render('GroupCard', { engine, info: { id: 1, kind: 'group', mine, count: 12, from: 'x', free: 3, goods: mine ? [['wood', 1200]] : [] } });
    for (const over of ['won', 'lost']) for (const next of ['', 'cove']) await render('EndScreen', { hud: { ...hud, over, land: 'beach', god: { ...hud.god, unlocked: next ? ['a', 'b'] : ['a'] } }, next, journey: { beach: { way: 'g' } } });
    await render('Feed', { messages: ['unlocked', 'tribute', 'questNew', 'questDone', 'questDone.pay', 'arrived'].map((k, id) => ({ id, key: `msg.${k}`, params: { item: 'hand.signs', n: 5000, reason: 'decor', ...(k.startsWith('quest') ? { quest: 'quest.beach.boat', item: '' } : {}) }, tone: '', count: 1 })) });
    await render('Feed', { messages: ['group.waits', 'group.joins', 'group.refused', 'group.dies', 'town.empty', 'town.village.empty'].map((key, id) => ({ id, key, params: { n: 5 }, tone: '', count: 1 })) });
    await render('ToolBar', { engine, info: { ...info, name: 'wall', type: 'strongWall' } });
    for (const [group, items] of Object.entries(SHOP)) { const html = await render('Shop', { engine, hud }, { group }); for (const i of items) { expect(html).toContain(`ware-${i}`); expect(html).not.toContain(`>${i}<`); } }
    expect(await render('Shop', { engine, hud: { ...hud, god: { ...hud.god, tribute: 1e6 } } }, { group: 'creature' })).not.toMatch(/soon|später/);
    for (const people of [0, 12]) await render('TownCard', { engine, info: { ...pick(ids.centre), mine: false, people, claim: { threshold: 900, impress: 300, favour: 40, fear: 12, awe: { help: 5, joy: 2, fear: 0 } } } });
    await render('ToolBar', { engine, info: { ...info, name: 'build', type: 'villa', turn: true, impress: { now: 800, add: 170 } } });
    const saves = [{ slot: 'auto', land: 'beach', tick: 9000, people: 12, at: 1e12, broken: false }, { slot: '1', land: '', tick: 0, people: 0, at: 0, broken: true }];
    for (const mode of ['save', 'load']) await render('SaveSlots', { mode, saves }, { sure: '1' });
    for (const chosen of CREATURE.species) await render('ChooseCreature', {}, { chosen });
    await render('StartMenu', { saves }); await render('StartMenu', {}, { window: 'choose' });
    expect(await render('PauseMenu', {})).toContain('data-test="save"'); expect(await render('PauseMenu', { saves: false })).not.toContain('data-test="save"');
    await render('PauseMenu', { next: 'cove' });
    await render('StartMenu', {}); await render('StartMenu', { loading: true });
    await render('PauseMenu', {}); await render('SettingsPanel', { engine });
    expect([...missing]).toEqual([]);
  });
  it('the whole app: menu, game, tools, pause, end', async () => {
    const { engine, hud, pick, ids } = game();
    await render('App', {});
    const data = { engine, hud }, show = (more = {}) => render('App', {}, { ...data, ...more });
    expect(await show()).toContain('data-test="pause"');
    for (const id of [ids.adult, ids.villa, ids.centre, ids.creature]) { pick(id); expect(await show()).toContain('data-test="card"'); }
    hud.selected = 0; hud.picked = null; hud.god.miracle = 'water';
    expect(await show()).toContain('data-test="charge"');
    hud.god.miracle = ''; hud.tool = 'sign'; hud.toolInfo = { name: 'sign', type: '', code: '', placed: false, touch: false, turn: false, rot: 0, view: 0, keep: false, confirm: false, target: 0 };
    expect(await show()).toContain('sign-pad');
    hud.tool = ''; hud.toolInfo = null; hud.paused = true;
    expect(await show()).toContain('data-test="resume"');
    expect(await show({ looking: true })).toContain('data-test="unlook"');
    expect(await show({ slots: 'save' })).toContain('data-test="slots-save"');
    Object.assign(hud, { over: 'won', result: 'won', land: 'beach' });
    expect(await show()).toContain('data-test="next-land"');
    hud.land = LAND_ORDER.at(-1);
    expect(await show()).not.toContain('data-test="next-land"');
    expect([...missing]).toEqual([]);
  });
  it('the army: bar in all states, orders, muster, foreign platoon, news', async () => {
    const { sim, engine, hud, pick } = game(), town = [...sim.all('town')][0], foe = addTown(sim, { god: -1, x: 400000, z: 256000 });
    for (const [arm, { from }] of Object.entries(ARMS)) {
      const card = pick(addBuilding(sim, town, from, 200000 + Object.keys(ARMS).indexOf(arm) * 20000, 300000).id);
      expect(card.muster.arm).toBe(arm);
      for (const more of [{}, { room: false }, { free: 0 }, { free: 30, most: 0 }, { free: 30, most: 99 }]) expect(await render('BuildingCard', { engine, info: { ...card, muster: { ...card.muster, ...more } } })).toContain('muster-start');
      await render('ToolBar', { engine, info: { name: 'muster', type: arm, code: '', size: 20 } });
      addPlatoon(sim, town, arm, 6, 256000, 290000);
    }
    addPlatoon(sim, town, 'sword', 6, 256000, 290000);
    await render('PlatoonCard', { engine, info: pick(addPlatoon(sim, foe, 'bow', 5, 300000, 290000).id) });
    hud.selected = hud.troops[0].id; hud.picked = null;
    for (const state of ['none', 'muster', 'move', 'attack', 'siege', 'conquer', 'garrison', 'follow', 'flee']) { hud.troops[0].state = state; await render('Troops', { engine, hud }); }
    for (const order of ['move', 'attack', 'siege', 'conquer', 'garrison', 'follow']) { hud.order = { order, code: '', type: 'villa' }; await render('Troops', { engine, hud }); }
    hud.order = { order: '', code: 'err.army.wall', type: '' };
    for (const patch of [{ pick: 'link' }, { pick: 'mergeTroops' }, { sure: true }]) expect(await render('Troops', { engine, hud }, patch)).toContain('troop-merge');
    expect(await render('App', {}, { engine, hud })).toContain('data-test="troops"');
    const keys = ['mustered', 'platoonLost', 'levelUp', 'rout', 'rally', 'warning', 'conquering', 'besieged', 'townTaken', 'townLost', 'wallBroken'];
    expect(await render('Feed', { messages: keys.map((k, id) => ({ id, key: `msg.${k}`, params: { level: 2, in: 60, left: 9, town: 'reed' }, tone: '', at: { x: 1, z: 1 }, count: 1 })) })).toContain('feed-go');
    expect([...missing]).toEqual([]);
  });
  it('duel, great miracles, endings and free play', async () => {
    const { sim, engine, hud, ids } = game(), foe = addCreature(sim, { god: 1, species: 'cow', name: 'Olga', x: 266000, z: 262000 });
    startDuel(sim, sim.get(ids.creature), foe);
    refreshHud(engine);
    expect(hud.duel).toMatchObject({ foe: { name: 'Olga', species: 'cow', hp: 100 }, own: { stamina: 100 }, moves: { blow: true } });
    expect(JSON.parse(JSON.stringify(hud.duel))).toEqual(hud.duel);
    await render('Duel', { engine, duel: hud.duel });
    expect(await render('App', {}, { engine, hud })).toContain('data-test="duel"');
    expect(await render('App', {}, { engine, hud, duelShut: true })).toContain('data-test="duel-open"');
    const wonders = ['siren', 'earthquake', 'hailstorm', 'worldtree'].map((type, i) => ({ building: i + 1, type, share: i * 33, ready: i === 3 }));
    await render('Wonders', { engine, wonders });
    const tree = sim.add({ kind: 'wonder', type: 'worldtree', god: 0, x: 250000, z: 250000, hp: 1234, until: sim.tick + 500 });
    hud.selected = tree.id; refreshHud(engine);
    expect(hud.picked).toMatchObject({ kind: 'wonder', hp: 1234, seconds: 50 });
    expect(await render('WorldTreeCard', { engine, info: hud.picked })).toContain('1234');
    hud.selected = 0; refreshHud(engine);
    const info = { name: 'wonder', code: '', placed: true, touch: true, turn: true, rot: 5, view: 5, keep: false, confirm: true, target: 0 };
    for (const { type } of wonders) await render('ToolBar', { engine, info: { ...info, type } });
    for (const way of ['g', 'b', 'n']) for (const line of [null, { id: 1, who: 'mira', text: 'end.n1', scene: 'end', more: true }]) expect(await render('Ending', { way, line })).toContain(`ending-${way}`);
    expect(await render('App', {}, { engine, hud: { ...hud, ending: 'g', over: 'won', dialog: { id: 1, who: 'tezca', text: 'end.0b', scene: 'end.0', more: true } } })).not.toContain('ending-g');
    expect(await render('App', {}, { engine, hud: { ...hud, ending: 'g', over: 'won', dialog: null } })).toContain('ending-g');
    for (const n of [1, 3]) await render('FreePlay', {}, { rivals: Array.from({ length: n }, (_, i) => ({ mind: 'cunning', skill: i })) });
    for (const land of ['beach', 'lindra', 'empty']) for (const who of ['mira', 'oda', 'bero', 'hromm', 'ioshi', 'tezca']) await render('Dialogue', { land, line: { id: 1, who, text: 'l1.t1', more: false } });
    await render('Feed', { messages: ['msg.duel', 'msg.duelWon', 'msg.duelLost', 'warning.siren', 'warning.earthquake', 'warning.hailstorm', 'warning.worldtree'].map((key, id) => ({ id, key, params: {}, tone: '', at: { x: 1, z: 1 }, count: 1 })) });
    expect([...missing]).toEqual([]);
  });
  it('the size of the land reaches the free play', () => {
    const { data, methods } = C.FreePlay, islands = data().sizes.map((size) => {
      let options;
      methods.go.call({ ...data(), size, seed: 5, $emit: (_, o) => { options = o; } });
      return new Sim({ land: 'skirmish', seed: 5, options }).terrain;
    });
    const land = islands.map((t) => t.heights.reduce((n, h) => n + (h > 500), 0));
    expect(land[0]).toBeLessThan(land[1]);
    expect(land[1]).toBeLessThan(land[2]);
  });
  it('scene, journey, keys and settings', async () => {
    const { engine, hud } = game(), journey = { beach: { way: 'g' }, cove: { way: 'b' }, fjell: { way: 'n' } };
    await render('Scene', { land: 'beach', line: { id: 1, who: 'oda', text: 'l1.in1', scene: 'in', more: true } });
    const html = await render('App', {}, { engine, hud: { ...hud, dialog: { id: 1, who: 'oda', text: 'l1.in1', scene: 'in', more: true } } });
    expect([html.includes('data-test="scene"'), html.includes('in-scene'), html.match(/data-test="dialogue"/g).length]).toEqual([true, true, 1]);
    const map = await render('JourneyMap', { done: journey, next: 'highfjell' });
    expect([(map.match(/class="seal"/g)).length, map.includes('way-g'), map.includes('way-b'), map.includes('way-n'), (map.match(/class="halo"/g)).length]).toEqual([8, true, true, true, 1]);
    const list = await render('Journey', { journey });
    for (const id in journey) expect(list).toContain(`again-${id}`);
    await render('StartMenu', { journey, saves: [{ slot: 'again', land: 'cove', tick: 9, people: 3, at: 1, broken: false }] });
    await render('SaveSlots', { mode: 'load', saves: [{ slot: 'again', land: 'cove', tick: 9, people: 3, at: 1, broken: false }] });
    for (const kind of ['mouse', 'touch']) await render('KeyList', {}, { device: { kind } });
    expect(await render('SettingsPanel', {})).toContain('data-test="volume"');
    expect([...missing]).toEqual([]);
  });
  it('the story of every land can be shown: quests in all states, goals and lines', async () => {
    for (const land of LAND_ORDER) {
      const sim = new Sim({ land, seed: 3, options: { story: 1 } });
      sim.run(20);
      for (const s of [1, 2]) {
        for (const r of Object.values(sim.sys.goals.rows)) Object.assign(r, { s, n: Array(20).fill(0) });
        const quests = questList(questsOf(sim));
        expect(quests.length).toBe(sim.def.table.filter((r) => /^(t\d|q\d+$|goal|hold|last)/.test(r.id)).length);
        await render('Quests', { quests }, { open: true, all: true });
        await render('Quests', { quests });
      }
    }
    expect([...missing]).toEqual([]);
  });
  it('the build menu knows every building once, and everything has an icon', () => {
    const types = GROUPS.flatMap((g) => g.types ?? []);
    expect(types.toSorted()).toEqual(Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].buildable !== 0).toSorted());
    for (const n of [...types, 'centre', ...GROUPS.map((g) => `g_${g.id}`), ...GROUPS.flatMap((g) => g.tools ?? []), ...CREATURE.roles, ...MIRACLE_KEYS.map((k) => `m_${k}`)]) expect([n, !!ICONS[n]]).toEqual([n, true]);
    for (const n of [...CREATURE.species, 'mira', 'flaum', 'russ', ...new Set(Object.values(LINES)), 'miraQueen', ...Array.from({ length: 8 }, (_, i) => `mira${i}`), 'oda', 'bero', 'hromm', 'ioshi', 'tezca']) expect([n, !!PORTRAITS[n]]).toEqual([n, true]);
    for (const [n, d] of [...Object.entries(ICONS), ...Object.entries(PORTRAITS)]) expect([n, /NaN|undefined/.test(d)]).toEqual([n, false]);
  });
  it('a speaker without a head of their own gets the stranger, everybody else keeps theirs', async () => {
    const show = (who, tone) => renderToString(createSSRApp({ render: () => h(C.Portrait, { who, tone }) }));
    for (const who of ['olbert', 'fips', 'constructor', '']) expect(await show(who, 'angry'), who).toBe(await show('stranger', 'calm'));
    expect(await show('stranger')).toContain('portrait painted');
    expect(statSync('public/textures/gods/stranger-calm.webp').size).toBeLessThan(80_000);
    for (const who of ['lion', 'oda', 'hromm']) expect(await show(who, 'calm'), who).not.toBe(await show('stranger', 'calm'));
  });
  it('icons named in the templates exist', async () => {
    const sources = import.meta.glob('../../src/ui/**/*.vue', { eager: true, query: '?raw', import: 'default' });
    for (const [file, text] of Object.entries(sources)) for (const [, name] of text.matchAll(/<Icon[^>]* name="([\w]+)"/g)) expect([file, name, !!ICONS[name]]).toEqual([file, name, true]);
  });
  it('shortens numbers', () => {
    i18n.lang = 'en';
    expect([0, 9999, 12345, 250000, 1250000].map(short)).toEqual(['0', '9999', '12.3k', '250k', '1.2M']);
    i18n.lang = 'de';
    expect(short(12345)).toBe('12,3k');
  });
});
