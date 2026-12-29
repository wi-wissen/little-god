// What the audit found missing in the interface: load, alignment, health, aims, values of a town, altar, preview, time of day.
import { afterAll, describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { newHud, refreshHud } from '../../src/game/hud.js';
import { DICTS, I18nPlugin, has, i18n } from '../../src/i18n/index.js';
import { DEEDS } from '../../src/sim/data/alignment.js';
import { CREATURE } from '../../src/sim/data/creature.js';
import { SACRIFICE } from '../../src/sim/data/miracles.js';
import { AIMS } from '../../src/sim/data/tribute.js';
import { DAY } from '../../src/sim/fixed.js';
import { Sim } from '../../src/sim/sim.js';
import { addCreature } from '../../src/sim/systems/creature.js';
import { addBuilding, addTown } from '../../src/sim/town.js';
import { manaCap } from '../../src/sim/work/crew.js';
import App from '../../src/ui/App.vue';
import BuildingCard from '../../src/ui/cards/BuildingCard.vue';
import CreatureCard from '../../src/ui/cards/CreatureCard.vue';
import TownCard from '../../src/ui/cards/TownCard.vue';
import { signed } from '../../src/ui/format.js';
import DayDial from '../../src/ui/hud/DayDial.vue';
import HandBar from '../../src/ui/hud/HandBar.vue';
import MiracleBar from '../../src/ui/hud/MiracleBar.vue';
import MiracleTiles from '../../src/ui/hud/MiracleTiles.vue';
import Quests from '../../src/ui/hud/Quests.vue';
import ToolBar from '../../src/ui/hud/ToolBar.vue';
import TopStrip from '../../src/ui/hud/TopStrip.vue';
import EndScreen from '../../src/ui/menu/EndScreen.vue';

const before = i18n.lang;
afterAll(() => { i18n.lang = before; });

/** Rendered in both languages, every text must exist. @returns {Promise<{ de: string, en: string }>} */
async function render(comp, props, patch) {
  const c = patch ? { ...comp, data() { return { ...comp.data?.call(this), ...patch }; } } : comp, out = {};
  for (const lang of ['de', 'en']) {
    i18n.lang = lang;
    const app = createSSRApp({ render: () => h(c, props) }).use(I18nPlugin), { $t } = app.config.globalProperties;
    app.config.warnHandler = (m) => { throw new Error(m); };
    app.config.globalProperties.$t = (k, p) => { expect(has(k), k).toBe(true); return $t(k, p); };
    out[lang] = (await renderToString(app)).replace(/<!--.*?-->/g, '');
    expect(out[lang]).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}/);
  }
  return out;
}
function game() {
  const sim = new Sim({ land: 'empty', seed: 3 }), town = addTown(sim, { god: 0, x: 256000, z: 256000 }), sent = [];
  const engine = { sim, god: 0, speed: 1, hud: newHud(), tools: null, command: (type, more) => sent.push({ type, ...more }) };
  const pick = (id) => { engine.hud.selected = id; refreshHud(engine, 0); return structuredClone(engine.hud.picked); };
  refreshHud(engine, 0);
  return { sim, town, engine, hud: engine.hud, sent, pick, centre: [...sim.all('building')].find((b) => b.type === 'centre').id };
}

describe('found by the audit', () => {
  it('the load of the hand is shown while there is one, also without bought abilities', async () => {
    const { sim, engine, hud } = game();
    expect((await render(App, {}, { engine, hud })).de).not.toContain('hand-load');
    Object.assign(sim.gods[0].hand, { res: 'wood', amount: 1250 });
    refreshHud(engine, 0);
    const html = await render(HandBar, { engine, hud });
    expect(html.de).toMatch(/data-test="hand-load" aria-label="1\.250 Holz in der Hand".*>1250</);
    expect(html.de).not.toContain('hand-several');
    expect((await render(App, {}, { engine, hud })).en).toContain('hand-load');
  });
  it('alignment of the god beside the clock, of the creature on its card', async () => {
    const { sim, engine, hud, pick } = game(), c = addCreature(sim, { x: 262000, z: 262000 });
    sim.gods[0].alignment = -620; c.align = 400;
    const card = pick(c.id), strip = await render(DayDial, { hud, engine });
    expect(strip.de).toMatch(/aria-label="[^"]*Gesinnung: böse, −62 %/); expect(strip.en).toMatch(/aria-label="[^"]*Alignment: evil, −62 %/);
    const line = async (a) => { sim.gods[0].alignment = a; pick(c.id); return Number((await render(DayDial, { hud, engine })).de.match(/coin-line" d="M(-?[\d.]+) 0/)[1]); };
    const [evil, even, good] = [await line(-620), await line(0), await line(620)]; expect(evil).toBeLessThan(even - 10); expect(good).toBeGreaterThan(even + 10); // the line on the coin wanders
    expect((await render(CreatureCard, { engine, info: card })).de).toMatch(/gutmütig, \+40 %.*aria-valuenow="40"/);
    expect([signed(-0), signed(3), signed(-3)]).toEqual(['0', '+3', '−3']);
  });
  it('health of the creature with the mark from which it fights again', async () => {
    const { sim, engine, pick } = game(), c = addCreature(sim, { x: 262000, z: 262000 }), mark = `left:${CREATURE.recovered / 10}%`;
    const fit = await render(CreatureCard, { engine, info: pick(c.id) });
    expect(fit.de).toContain(mark); expect(fit.de).not.toContain('Zu schwach');
    c.weak = 1; c.hp = Math.trunc(c.hp / 2);
    const info = pick(c.id), html = await render(CreatureCard, { engine, info });
    expect(info.weak).toBe(true); expect(info.hp).toBeLessThan(CREATURE.recovered / 10);
    expect(html.de).toContain(`Zu schwach zum Kämpfen. Ab ${CREATURE.recovered / 10} %`); expect(html.en).toContain('Too weak to fight');
  });
  it('aims stand in the quest book: the next step of each kind, then what is done', async () => {
    const { sim, engine, hud } = game();
    sim.gods[0].alignment = 505; sim.sys.tribute.done[0] = ['people75', 'people150'];
    sim.tick += 100; refreshHud(engine, 0);
    expect(hud.aims.map((a) => a.id)).toEqual(Object.keys(AIMS));
    expect(hud.aims.find((a) => a.id === 'extreme')).toMatchObject({ progress: 50, goal: 100, tribute: AIMS.extreme.tribute, done: false });
    const { de, en } = await render(Quests, { quests: [], aims: hud.aims }, { open: true, all: true });
    expect([...de.matchAll(/data-test="aim-(\w+)"/g)].map((m) => m[1]).sort()).toEqual(['decor', 'duel', 'extreme', 'impress', 'lesson', 'level6', 'peaceful', 'people150', 'people300', 'people75', 'ring', 'size5', 'soldiers100', 'towns3', 'unharmed', 'wonder', 'worshippers']);
    expect(de.indexOf('aim-extreme')).toBeLessThan(de.indexOf('aim-people300')); expect(de.indexOf('aim-people150')).toBeGreaterThan(de.indexOf('aim-wonder'));
    expect(de).toContain('50/100 %'); expect(de).toContain('50.000'); expect(en).toContain('Utterly good or utterly evil');
    expect((await render(Quests, { quests: [], aims: hud.aims }, { open: true })).de).toMatch(/data-test="quests-all"[^>]*>Kleine Ziele und Geschafftes \(2\)/);
    // counted afresh only now and then
    const list = hud.aims[0].progress; sim.sys.tribute.done[0].push('ring'); sim.tick += 1; refreshHud(engine, 0);
    expect([hud.aims[0].progress, hud.aims.find((a) => a.id === 'ring').done]).toEqual([list, false]);
    sim.tick += 30; refreshHud(engine, 0);
    expect(hud.aims.find((a) => a.id === 'ring').done).toBe(true);
  });
  it('values of the own town, hidden while the simulation does not tell them', async () => {
    const { engine, pick, centre } = game(), info = pick(centre);
    const html = await render(TownCard, { engine, info: { ...info, values: { work: 115, security: 30, births: 2.5 } } });
    for (const text of ['Leistung: 115 %', 'Sicherheit: 30', 'Kinder je Tag: 2,5']) expect(html.de).toContain(`aria-label="${text}"`);
    expect(html.en).toContain('Births per day: 2.5');
    expect((await render(TownCard, { engine, info: { ...info, values: null } })).de).not.toContain('town-values');
  });
  it('mana as n of cap, with a mark when the store is full', async () => {
    const { sim, engine, hud } = game(), cap = manaCap(sim, 0);
    sim.gods[0].mana = cap - 1; refreshHud(engine, 0);
    expect(hud.god).toMatchObject({ mana: cap - 1, manaCap: cap });
    expect((await render(TopStrip, { hud })).de).not.toMatch(/chip-mana full/);
    sim.gods[0].mana = cap; refreshHud(engine, 0);
    const { de } = await render(TopStrip, { hud });
    expect(de).toMatch(/chip-mana full/); expect(de).toMatch(/aria-label="Mana: [^"]*, voll"/);
    const T = (k, p) => (p ? `${k} ${p.n} ${p.cap}` : k), chip = TopStrip.computed.chips.call({ hud, $t: T }).find((c) => c.id === 'mana');
    i18n.lang = 'en';
    expect(chip.tip).toMatchObject({ text: `ui.mana.of ${cap.toLocaleString('en-GB')} ${cap.toLocaleString('en-GB')}`, note: 'ui.mana.full' });
  });
  it('the altar offers all miracles and names the price of a sacrifice', async () => {
    const { sim, town, engine, hud, pick } = game(), info = pick(addBuilding(sim, town, 'altar', 230000, 280000).id), html = await render(BuildingCard, { engine, info });
    for (const { key } of hud.miracles) expect(html.de).toContain(`data-test="miracle-${key}"`);
    const said = html.de.match(/data-test="sacrifice">(.*?)</)[1];
    for (const n of [1000, 3000, SACRIFICE.animal]) expect(said).toContain(n.toLocaleString('de-DE'));
    expect(said).toContain(String(DEEDS.sacrificed / -1000)); expect(said).toContain('0,5'); expect(html.en).toContain('0.5');
    // A workshop tells in a sentence why it is quick or slow; without neighbours it says nothing
    const mill = addBuilding(sim, town, 'granary', 300000, 330000).id; sim.step(); expect(pick(mill).zeal).toBeUndefined();
    addBuilding(sim, town, 'tavern', 312000, 330000); addBuilding(sim, town, 'storehouse', 286000, 330000); sim.step();
    const told = pick(mill); expect(told.zeal.parts.map((e) => [e.type, Math.sign(e.n)]).sort()).toEqual([['storehouse', 1], ['tavern', -1]]);
    const card = await render(BuildingCard, { engine, info: { ...told, zeal: { sum: -5, parts: [{ type: 'tavern', n: -15 }, { type: 'storehouse', n: 10 }], limit: false } } });
    expect(card.de).toContain('Arbeitet 5 % langsamer durch die Nachbarn: Schenke −15 %, Lager +10 %.'); expect(card.en).toContain('Works 5 % slower because of its neighbours');
    for (const more of [{ mine: false }, { site: { wood: 1, ore: 0, needWood: 3000, needOre: 0, work: 0 } }]) expect((await render(BuildingCard, { engine, info: { ...info, ...more } })).de).not.toContain('altar-miracles');
    hud.menu = 'miracles';
    expect((await render(MiracleBar, { engine, hud })).de).toContain('data-test="miracle-water"');
  });
  it('a tile takes the miracle into the hand, a locked one is offered, a dear one does nothing', () => {
    const seen = [], self = { $emit: (...a) => seen.push(a.join(' ')), engine: { tools: { prepare: (k) => seen.push(`prepare ${k}`) } } }, take = (m) => MiracleTiles.methods.take.call(self, m);
    take({ key: 'water', state: 'free', off: false }); take({ key: 'heal', state: 'locked', off: false }); take({ key: 'fire', state: 'poor', off: true });
    expect(seen).toEqual(['taken', 'prepare water', 'offer heal']);
  });
  it('the texts name what slows workshops and what neighbours mind', () => {
    for (const type of ['tavern', 'amphitheatre']) { expect(DICTS.de[`building.${type}.desc`]).toContain('Betriebe daneben arbeiten langsamer'); expect(DICTS.en[`building.${type}.desc`]).toContain('Workshops next door get slower'); }
    for (const type of ['granary', 'sawmill', 'smelter']) expect(DICTS.de[`building.${type}.desc`]).toContain('Daneben wohnt niemand gern');
  });
  it('the preview: base and place, otherwise the sum; yield of a field', async () => {
    const { engine } = game(), info = { name: 'build', type: 'temple', code: '', placed: true, touch: true, turn: true, rot: 0, view: 0, keep: false, confirm: true, target: 0 };
    const text = async (more) => (await render(ToolBar, { engine, info: { ...info, ...more } })).de.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, '');
    expect(await text({ impress: { now: 5000, add: 970, parts: { base: 800, place: 170 } } })).toContain('Tempel800+ 170');
    expect(await text({ impress: { now: 5000, add: 770, parts: { base: 800, place: -30 } } })).toContain('800− 30');
    expect(await text({ impress: { now: 5000, add: 970 } })).toContain('5.000+970');
    expect(await text({ type: 'field', yield: 1300 })).toContain('130 %');
    expect(await text({ type: 'field' })).not.toContain('%'); expect(await text({ yield: 1300 })).not.toContain('130');
  });
  it('time of day: the number changes the speed and opens nothing, the dial opens the panel, the slider sends one command', async () => {
    const { sim, engine, hud, sent } = game(), self = { engine, hud, open: false, to: null, ...DayDial.methods };
    self.set = DayDial.methods.set.bind(self);
    for (const n of [2, 4, 1]) { DayDial.methods.next.call(self); expect([engine.speed, hud.speed, self.open]).toEqual([n, n, false]); }
    DayDial.methods.turnTo.call(self, 40);
    expect(sent).toEqual([{ type: 'dayTime', to: 40 }]); clearTimeout(self.timer);
    hud.day.turn = true;
    const at = async (phase) => { hud.day.phase = phase; return (await render(DayDial, { engine, hud }, { open: true })).de; };
    for (const [phase, word] of [[0, 'Morgen'], [0.4, 'Mittag'], [0.6, 'Nachmittag'], [0.75, 'Abend'], [95 / 96, 'Nacht']]) expect(await at(phase)).toContain(`aria-valuetext="${word}"`);
    expect(await at(0.5)).toMatch(/value="48"[^>]*data-test="day-time"|data-test="day-time"[^>]*value="48"/);
    hud.day.turn = false;
    const html = await at(0.5);
    expect(html).toContain('data-test="speed-4"'); expect(html).not.toContain('day-time');
    const shut = (await render(DayDial, { engine, hud })).de;
    expect(shut).not.toContain('day-panel'); expect(shut).toMatch(/data-test="speed"[^>]*>1×<.*data-test="day-dial" aria-expanded="false"/);
    sim.tick = DAY + DAY / 2; refreshHud(engine, 0);
    expect(hud.day).toMatchObject({ n: 2, turn: !!sim.handler('dayTime') });
  });
  it('free play that is won has a line of its own and statistics only', async () => {
    const { hud } = game(), won = { ...hud, over: 'won', result: 'won', land: 'skirmish' }, { de, en } = await render(EndScreen, { hud: won });
    // the reputation is the word for the number beside it, however the land was won
    for (const [alignment, word] of [[0, 'between'], [80, 'good'], [-80, 'evil']]) expect((await render(EndScreen, { hud: { ...won, land: 'beach', god: { ...hud.god, alignment } }, journey: { beach: { way: 'g' } } })).de).toContain(DICTS.de[`ui.sum.${word}`].replace('{n}', Math.abs(alignment)));
    expect(de).toContain(DICTS.de['ui.won.free']); expect(en).toContain(DICTS.en['ui.won.free']);
    expect(de).toContain('class="summary"'); expect(de).not.toContain(DICTS.de['ui.along']); expect(de).not.toContain('next-land'); expect(de).toContain('data-test="end-again"');
    expect((await render(EndScreen, { hud: { ...won, land: 'beach' }, next: 'cove' })).de).not.toContain(DICTS.de['ui.won.free']);
  });
  it('who comes along for tribute, with prices; what cannot be paid is shut', async () => {
    const { hud } = game(), won = { ...hud, over: 'won', result: 'won', land: 'beach', god: { ...hud.god, tribute: 30000 } }, offer = { veterans: [{ arm: 'sword', men: 24, level: 4, price: 31200 }, { arm: 'bow', men: 20, level: 1, price: 20000 }], catapult: 25000, people: 10 };
    const { de, en } = await render(EndScreen, { hud: won, next: 'cove', offer });
    expect(de).toMatch(/<button[^>]*disabled[^>]*data-test="company-sword"/); expect(de).not.toMatch(/<button[^>]*disabled[^>]*data-test="company-bow"/);
    expect(de).toContain('24 Schwertkämpfer, Stufe 4'); expect(en).toContain('Who comes along?');
    const paid = await render(EndScreen, { hud: won, next: 'cove', offer }, { company: { arm: 'bow', catapult: 0, people: 1 } });
    expect(paid.de).toContain('Kostet 25.000 Tribut, es bleiben 5.000.');
    expect((await render(EndScreen, { hud: won, next: 'cove' })).de).not.toContain('data-test="company"');
  });
});
