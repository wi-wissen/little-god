// What stopped new players: words that come too late, cards and explanations in the way, a main button below the edge.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hudEvent, linesOf, newHud, nextLine, refreshHud, resetHud, skipScene } from '../../src/game/hud.js';
import { LINES } from '../../src/sim/data/lines.js';
import { Sim } from '../../src/sim/sim.js';
import { view } from '../../src/sim/systems/goals/world.js';
import { flyBeside, freeMiddle, hides, seenAt, tipPlace, tooMany } from '../../src/ui/clear.js';
import { BUILDINGS } from '../../src/sim/data/buildings.js';
import { GOALS } from '../../src/sim/data/goals.js';
import { DICTS, I18nPlugin, i18n } from '../../src/i18n/index.js';
import { countOf, full } from '../../src/ui/format.js';
import Quests from '../../src/ui/hud/Quests.vue';
import { tip } from '../../src/ui/tip.js';
import { StrokeTool } from '../../src/game/tools/creature.js';
import { Reach } from '../../src/ui/reach.js';
import Offer from '../../src/ui/hud/Offer.vue';
import EndScreen from '../../src/ui/menu/EndScreen.vue';
import App from '../../src/ui/App.vue';
import PullButton from '../../src/ui/hud/PullButton.vue';
import { makeEngine } from '../game/helpers.js';

const css = (f) => readFileSync(new URL(`../../src/styles/${f}.css`, import.meta.url), 'utf8');
function talk(land = 'empty', options = {}) {
  const sim = new Sim({ land, seed: 3, options }), g = { sim, god: 0, speed: 1, hud: newHud(), tools: null };
  resetHud(g);
  const say = (...ids) => { for (const line of ids) hudEvent(g, { type: 'say', god: 0, who: LINES[line] ?? 'mira', line }); };
  g.command = (type, data = {}) => sim.command({ type, god: 0, ...data });
  return { g, sim, hud: g.hud, say, left: () => linesOf(g).map((l) => l.text), run(n) { for (let i = 0; i < n; i++) { sim.step(); for (const e of sim.events) hudEvent(g, e); if (!(i % 3)) refreshHud(g, 0); } refreshHud(g, 0); } };
}

describe('messages above the speaker', () => {
  const rows = (n, top = 164) => Array.from({ length: n }, (_, k) => ({ left: 8, right: 300, top: top + k * 42, bottom: top + k * 42 + 36 })), card = { left: 200, right: 800, top: 311, bottom: 436 };
  it('the oldest give way, as many as it takes', () => { expect([tooMany(rows(3), card), tooMany(rows(4), card), tooMany(rows(4, 112), card), tooMany(rows(4, 300), { ...card, top: 305 }), tooMany(rows(4), { ...card, top: 120, bottom: 200 })]).toEqual([0, 1, 0, 4, 0]); });
  it('nobody gives way without need', () => { expect([tooMany(rows(4), null), tooMany([], card), tooMany(rows(4), { ...card, left: 310 })]).toEqual([0, 0, 0]); });
});

describe('words in time', () => {
  it('a hint takes the place of its request, also on the screen', () => {
    const { hud, say, left } = talk();
    say('l1.t1', 'l1.e1', 'l1.t1.tip');
    expect([left(), hud.dialog.text]).toEqual([['l1.t1.tip', 'l1.e1'], 'l1.t1.tip']);
  });
  it('it goes before everything that waits, but not into what is being read', () => {
    const { say, left } = talk();
    say('l1.q1.ask', 'l1.q1.f', 'l1.q1.r', 'l1.joke1', 'l1.t3', 'l1.t3.tip');
    expect(left()).toEqual(['l1.q1.ask', 'l1.q1.f', 'l1.q1.r', 'l1.t3.tip', 'l1.joke1']);
  });
  it('done: neither request nor hint is said any more, the praise comes in their place', () => {
    const { hud, say, left } = talk();
    say('l1.t1', 'l1.q2.ask', 'l1.q2.f', 'l1.q2.r', 'l1.t1.ok', 'l1.t2');
    expect([left(), hud.dialog.text]).toEqual([['l1.t1.ok', 'l1.q2.ask', 'l1.q2.f', 'l1.q2.r', 'l1.t2'], 'l1.t1.ok']);
    say('l1.q2.b');
    expect(left()).toEqual(['l1.t1.ok', 'l1.q2.b', 'l1.t2']);
  });
  it('in every land all requests give way to their answers, and no line of the story is lost', () => {
    const parts = [...new Set(Object.keys(LINES).map((k) => /^(l\d\.[tq]\d+)(\.|$)/.exec(k)?.[1]).filter(Boolean))];
    expect(new Set(parts.map((p) => p[1])).size).toBe(8);
    for (const p of parts) for (const answer of Object.keys(LINES).filter((k) => k.startsWith(`${p}.`) && /\.(ok|g|b)$/.test(k))) {
      const { say, left } = talk(), land = p.split('.')[0], story = Object.keys(LINES).filter((k) => k.startsWith(`${land}.`) && /\.(e\d|joke)/.test(k));
      say(story[0], ...Object.keys(LINES).filter((k) => (k === p || k.startsWith(`${p}.`)) && !/\.(ok|g|b)$/.test(k)), ...story.slice(1), answer);
      expect(left(), answer).toEqual([story[0], answer, ...story.slice(1)]);
    }
  });
  it('worlds of one\'s own: the same keys, and free words of a script stay', () => {
    const { say, left } = talk(), free = { de: 'Hallo', en: 'Hello' };
    say('lown_ab12.t1', free, 'lown_ab12.q10.ask', 'lown_ab12.q1.ask', 'lown_ab12.t1.ok', 'lown_ab12.q1.g');
    expect(left()).toEqual(['lown_ab12.t1.ok', free, 'lown_ab12.q10.ask', 'lown_ab12.q1.g']);
  });
  it('a scene is not interrupted, and saved words of an older game are sorted out as well', () => {
    const { g, say, left } = talk(), scene = (text) => ({ who: 'oda', text, scene: 'in' }), line = (text) => ({ who: 'mira', text, scene: '' });
    resetHud(g, [scene('l1.in1'), scene('l1.in2'), line('l1.t1'), line('l1.e1')]);
    say('l1.t1.tip');
    expect(left()).toEqual(['l1.in1', 'l1.in2', 'l1.t1.tip', 'l1.e1']);
    resetHud(g, [line('l1.t1'), line('l1.e1'), line('l1.t1.tip'), line('l1.t1.ok')]);
    expect(left()).toEqual(['l1.t1.ok', 'l1.e1']);
  });
  it('the real first land: greeting and request beside the game, then the family speaks before the next request', () => {
    const { g, sim, hud, left, run } = talk('beach', { story: 1 });
    run(5);
    expect([linesOf(g).filter((l) => l.talk === 'in').map((l) => l.who), linesOf(g).some((l) => l.scene), hud.held]).toEqual([['flaum', 'flaum'], false, false]);
    while (hud.dialog.talk) nextLine(g);
    refreshHud(g, 0);
    // how to get about: one button leaves out all of it, then Mira prays
    expect([left(), hud.dialog.asks, hud.dialog.skip, hud.dialog.at]).toEqual([['l1.t01'], true, true, null]);
    skipScene(g); run(15); expect(left()).toEqual(['l1.in4', 'l1.in1', 'l1.t1']); nextLine(g); nextLine(g); refreshHud(g, 0); expect(hud.dialog.skip).toBe(false);
    expect([left(), hud.dialog.asks]).toEqual([['l1.t1'], true]);
    expect(hud.dialog.at).toEqual(hud.quests.find((q) => q.id === 't1').at);
    run(420);
    expect(left().filter((t) => t.startsWith('l1.t'))).toEqual(['l1.t1.tip']);
    expect(hud.dialog).toMatchObject({ text: 'l1.t1.tip', asks: true });
    const table = [...sim.all('relic')].find((r) => r.relic === 'table'), [town] = sim.all('town');
    sim.move(table, town.x, town.z + 14000);
    // Mira tells Oda, so she has to be with her
    const [mira, oda] = ['mira', 'oda'].map((n) => [...sim.all('person')].find((p) => p.named === n)); run(6); sim.move(mira, oda.x + 1000, oda.z);
    run(12);
    expect(hud.dialog).toMatchObject({ text: 'l1.t1.ok', asks: false, at: null });
    nextLine(g);
    for (const text of ['l1.return1', 'l1.return3']) { expect(hud.dialog).toMatchObject({ scene: '', talk: 'l1.return', who: 'oda', text }); nextLine(g); }
    // a breath, then the next request with what it is about
    expect(hud.dialog).toBe(null); run(30); expect(hud.dialog).toBe(null); run(60); expect(left()).toEqual(['l1.bench1', 'l1.t2', 'l1.timber1']);
  });
  it('a request that is over without a word leaves, too', () => {
    const { g, sim, hud, left, run } = talk('beach', { story: 1 });
    run(5); while (hud.dialog.talk) nextLine(g);
    view(sim, 0).rows.t01.s = 3; refreshHud(g, 0);
    expect([left(), hud.dialog]).toEqual([[], null]);
  });
});

it('whatever the window asks of the game is there: play.js is fetched later and passes it on', () => {
  const text = (f) => readFileSync(new URL(`../../src/ui/${f}`, import.meta.url), 'utf8'), asked = new Set([...text('App.vue').matchAll(/\bG\.(\w+)/g)].map((m) => m[1])), given = text('play.js');
  expect(asked.size).toBeGreaterThan(5); expect([...asked].filter((n) => !new RegExp(`\\b${n}\\b`).test(given))).toEqual([]);
});

describe('nothing in the way', () => {
  it('a card hides a place under it or close to its edge', () => {
    const card = { left: 200, top: 400, right: 800, bottom: 500 };
    expect([[500, 450], [500, 370], [500, 340], [100, 450]].map(([x, y]) => hides(card, { x, y }))).toEqual([true, true, false, false]);
    expect(hides(card, null)).toBe(false);
  });
  it('where a place is seen; outside the picture there is nothing to hide', () => {
    const g = makeEngine();
    const p = seenAt(g, { x: 256, z: 256 });
    expect(Math.abs(p.x - 500) + Math.abs(p.y - 400)).toBeLessThan(40);
    expect([seenAt(g, { x: 20, z: 500 }), seenAt(g, null)]).toEqual([null, null]);
  });
  it('an explanation stays off the card that speaks, at least off its button, or it is not shown', () => {
    const view = { w: 1000, h: 620 }, r = { left: 700, top: 540, right: 900, bottom: 600, width: 200 }, card = { left: 200, top: 420, right: 860, bottom: 520 }, button = { left: 740, top: 450, right: 850, bottom: 494 };
    expect(tipPlace(r, 220, 60, view)).toEqual({ left: 690, top: 472 });
    expect(tipPlace(r, 220, 60, view, [button, card])).toEqual({ left: 472, top: 540 });
    expect(tipPlace(r, 220, 60, view, [{ left: 0, top: 0, right: 1000, bottom: 620 }])).toBe(null);
    // the words may be covered when there is no other way
    expect(tipPlace(r, 220, 60, view, [button, { left: 0, top: 0, right: 1000, bottom: 620 }])).toEqual({ left: 472, top: 540 });
  });
  it('the creature comes to stand in the middle of what its window leaves free', () => {
    const beside = freeMiddle({ w: 740, h: 360 }, { left: 421, top: 88, right: 732, bottom: 352 }, 50), above = freeMiddle({ w: 412, h: 839 }, { left: 0, top: 436, right: 412, bottom: 839 }, 102);
    expect([beside, above]).toEqual([{ x: 210.5, y: 205 }, { x: 206, y: 269 }]);
    const g = makeEngine(), { rig } = g, was = [rig.x, rig.z, rig.dist], y = g.sim.terrain.heightAt(280000, 270000) / 1000;
    flyBeside(rig, { x: 280, y: y + 1, z: 270 }, -0.43, 0.3, 26);
    expect([rig.x, rig.z, rig.dist]).toEqual(was); // it flies, it does not jump
    for (let i = 0; i < 200; i++) rig.update(0.02);
    const p = seenAt(g, { x: 280, z: 270 });
    expect(Math.abs(p.x - 285) + Math.abs(p.y - 280)).toBeLessThan(50);
  });
  it('a finger pulls the wish anywhere; in the row of the menu sideways scrolls', () => {
    const pull = (inRow, dx, dy) => { let placed = 0; const b = { ...PullButton.methods, inRow, type: 'villa', moved: false, press: { id: 1, x: 100, y: 100, pulling: false }, engine: { tools: { place: () => { placed++; }, pull() {} } }, $emit() {} }; b.follow({ type: 'pointermove', pointerId: 1, pointerType: 'touch', clientX: 100 + dx, clientY: 100 + dy, stopImmediatePropagation() {} }); return placed; };
    expect([pull(false, -30, 2), pull(true, -30, 2), pull(true, -5, -30), pull(false, -5, 0)]).toEqual([1, 0, 1, 0]);
  });
  it('on phones whoever speaks waits while something is placed', () => { expect(css('hud')).toMatch(/\(max-width: 639px\), \(max-height: 480px\) \{ \.ui\.has-tool \.dialogue \{ display: none/); });
  it('the row with the main action sticks to the lower edge', () => { expect(css('title')).toMatch(/\.choose \.row \{[^}]*position: sticky;[^}]*bottom: 0/); });
  it('only watching: a request stays, what else is said fades', () => { expect(css('quiet')).toContain('.ui.quiet:not(.telling) :is(.dialogue:not(.asks), .feed) { opacity: 0'); });
});

describe('portrait pressed', () => {
  it('the view waits for the first card, which is still being fetched, and then goes', () => {
    const waits = [], flown = [], { requestAnimationFrame: raf, document: doc } = globalThis;
    let card = null;
    globalThis.requestAnimationFrame = (f) => waits.push(f); globalThis.document = /** @type {any} */ ({ querySelector: (q) => (q === '.ui .card' && card ? { getBoundingClientRect: () => card } : null) });
    const rig = { x: 0, y: 0, z: 0, dist: 90, flat: 0, low: 0, onPlane: () => ({ x: 0, z: 0 }), lookAt: (x, z, o) => { if (!o.instant) flown.push(o.dist); } };
    const app = { beast: true, hud: { creature: { id: 5, height: 20 }, picked: { id: 5 } }, engine: { rig, world: { pos: () => ({ x: 9, y: 0, z: 9 }) }, canvas: { getBoundingClientRect: () => ({ width: 740, height: 360 }) } }, beside(n) { App.methods.beside.call(this, n); } };
    try {
      app.beside(); expect([flown.length, waits.length, app.beast]).toEqual([0, 1, true]);
      card = { left: 421, top: 88, right: 732, bottom: 352, width: 311 }; waits.pop()(); expect([flown, waits.length, app.beast]).toEqual([[31], 0, false]);
      // closed again before it came: nobody waits
      card = null; app.hud.picked = null; app.beside(); expect([flown.length, waits.length]).toEqual([1, 0]);
    } finally { globalThis.requestAnimationFrame = raf; globalThis.document = doc; }
  });
});

describe('second round', () => {
  const rendered = async (comp, props) => { const { createSSRApp, h } = await import('vue'), { renderToString } = await import('vue/server-renderer'); return renderToString(createSSRApp({ render: () => h(comp, props) }).use(I18nPlugin)); };
  const inBoth = async (f) => { const { lang } = i18n, out = {}; for (const l of ['de', 'en']) { i18n.lang = l; out[l] = await f(); } i18n.lang = lang; return out; };

  it('D: unlocking tells what the building costs later, what is missing and what it brings', () => {
    const facts = (item, town) => Offer.computed.facts.call({ item, town, $t: (k, p) => `${k} ${p?.n ?? ''}`.trim() }).map((f) => [f.icon, f.text, f.lacks]);
    expect(facts('temple', { wood: 9000, ore: 200 })).toEqual([['wood', `ui.offer.wood ${full(BUILDINGS.temple.wood)}`, 0], ['ore', `ui.offer.ore ${full(BUILDINGS.temple.ore)}`, BUILDINGS.temple.ore - 200], ['star', `ui.build.impress ${full(BUILDINGS.temple.impress)}`, 0]]);
    expect([facts('overgrowth', null), facts('hand.signs', null)]).toEqual([[], []]);
    for (const [item, b] of Object.entries(BUILDINGS)) if (b.tribute) expect(facts(item, null).length, item).toBeGreaterThan(0);
  });
  it('D: in both languages', async () => {
    const { de, en } = await inBoth(() => rendered(Offer, { engine: {}, item: 'temple', tribute: 50000, town: { wood: 5000, ore: 100 } }));
    expect(de).toMatch(/Zum Bauen 3\.000 Holz.*Zum Bauen 1\.500 Erz.*Davon fehlen noch 1\.400\..*Eindruck 1\.300/s);
    expect(en).toMatch(/3,000 wood to build it.*1,500 ore to build it.*1,400 of it still missing\..*Impressiveness 1,300/s);
  });

  it('E: an announced attack brings back the normal speed, once, and says so', () => {
    const { g, sim, hud } = talk(), town = [...sim.all('town')][0]?.id ?? 7, warn = (more = {}) => hudEvent(g, { type: 'warning', god: 0, town, by: 1, in: 600, ...more }), told = () => hud.messages.filter((m) => m.key === 'msg.slowed').length;
    g.speed = 4; warn({ god: 1 }); warn({ wonder: 'worldtree' }); expect([g.speed, told()]).toEqual([4, 0]);
    warn(); expect([g.speed, hud.speed, told()]).toEqual([1, 1, 1]);
    // the troops come close: the same attack, the player has decided already
    g.speed = 4; sim.tick += 300; warn(); expect([g.speed, hud.messages.find((m) => m.key === 'msg.slowed').count]).toEqual([4, 1]);
    sim.tick += GOALS.sameRaid + 1; warn(); expect(g.speed).toBe(1);
    g.speed = 1; hud.messages = []; sim.tick += GOALS.sameRaid + 1; warn(); expect(told()).toBe(0);
    // whoever plays with others keeps the common speed
    /** @type {any} */ (g).net = {}; g.speed = 4; sim.tick += GOALS.sameRaid + 1; warn(); expect([g.speed, told()]).toEqual([4, 0]);
  });

  it('F: what was just asked for stands on top and on the button, later the duty of the land again', async () => {
    const { g, sim, hud, run } = talk('beach', { story: 1 });
    // the duty of land 1 comes into the book with the call home
    run(5); g.command('skipSteps'); run(15); Object.assign(sim.sys.goals.rows.goal, { s: 1, at: sim.tick }); refreshHud(g);
    expect(hud.asked).toBe('t1');
    const book = (asked, quests = hud.quests) => { const q = { ...Quests.data(), quests, aims: [], asked }; for (const k of ['running', 'now', 'next', 'main', 'list', 'book']) q[k] = Quests.computed[k].call(q); return q; };
    const now = book(hud.asked), before = book('');
    expect([now.next.id, now.book[0].kind, now.book[0].list.map((q) => q.id), now.book.flatMap((s) => s.list).filter((q) => q.id === 't1').length]).toEqual(['t1', 'now', ['t1'], 1]);
    expect([before.next.kind, before.book[0].kind]).toEqual(['gold', 'gold']);
    const { de, en } = await inBoth(() => rendered({ ...Quests, data: () => ({ open: true, all: false }) }, { quests: hud.quests, asked: 't1' }));
    expect([de.includes('Gerade gefragt'), en.includes('Just asked for')]).toEqual([true, true]);
    sim.tick += 6001; refreshHud(g); expect(hud.asked).toBe('');
  });
  it('F: the open book hides what the creature thinks', () => { expect(css('hud')).toMatch(/@media \(max-height: 820px\) \{ \.ui:has\(\.quest-list\) :is\(\.thought, \.troops\) \{ display: none; \} \}/); });

  it('G: no part of the name of a building is longer than a tile', () => {
    for (const lang of ['de', 'en']) for (const type in BUILDINGS) for (const part of DICTS[lang][`building.${type}`].split(/[ \u00ad-]/)) expect(part.length, `${lang} ${part}`).toBeLessThanOrEqual(9);
  });
  it('H: in a low window the end of a land has two columns', async () => {
    const { hud } = talk('beach', { story: 1 }), html = await rendered(EndScreen, { hud: { ...hud, over: 'won', land: 'beach' }, next: 'cove' });
    expect(html).toMatch(/<section class="along"><h3>.*?<\/ul><\/section>/s);
    expect(css('menu')).toMatch(/@media \(max-height: 760px\) and \(min-width: 640px\) \{\s*\.end:has\(\.along\)/);
  });
  it('J: the explanation leaves as soon as the wish is pulled, not before', () => {
    tip.data = { text: 'wish' }; tip.pinned = true;
    const calls = [], self = { press: { id: 1, x: 100, y: 100, pulling: false }, inRow: false, type: 'villa', engine: { tools: { place: (t) => calls.push(t), pull: () => {} } }, $emit: () => {}, listen: () => {} };
    const go = (x) => PullButton.methods.follow.call(self, { type: 'pointermove', pointerId: 1, pointerType: 'touch', clientX: x, clientY: 100, stopImmediatePropagation: () => {} });
    go(95); expect([!!tip.data, calls]).toEqual([true, []]);
    go(70); expect([tip.data, tip.pinned, calls]).toEqual([null, false, ['villa']]);
  });
  it('M: while the player reaches for the wish nobody takes its place', () => {
    const box = { left: 600, top: 290, right: 700, bottom: 345 }, r = new Reach(), at = (type, x, y, now, b = box) => r.see({ type, pointerId: 4, clientX: x, clientY: y }, b, now);
    expect(r.busy(0)).toBe(false);
    at('pointermove', 300, 100, 0); expect(r.busy(1)).toBe(false);
    at('pointermove', 570, 280, 100); expect([r.busy(101), r.busy(1599), r.busy(1600)]).toEqual([true, true, false]);
    // pressed there it stays, however long and wherever it is pulled, and shortly after
    at('pointerdown', 650, 300, 2000); expect(r.busy(90000)).toBe(true);
    at('pointermove', 100, 100, 90000); at('pointerup', 100, 100, 90100); expect([r.busy(90200), r.busy(91600)]).toEqual([true, false]);
    // elsewhere, or when there is no wish, it is nobody's business
    at('pointerdown', 100, 100, 95000); at('pointerdown', 650, 300, 95001, null); expect(r.busy(95002)).toBe(false);
  });
  it('M: the card waits only then, never a scene, and comes by itself', () => {
    const app = { waits: false, hud: { dialog: { id: 3, scene: '' }, messages: [] }, reach: { busy: () => true }, still: { look: () => ({}) }, needed: () => false }, media = App.methods.reaching;
    app.reaching = () => media.call(app); const speak = App.watch['hud.dialog.id'];
    // no low screen here: nothing waits
    speak.call(app, 3, undefined); expect(app.waits).toBe(false);
    app.reaching = () => !app.hud.dialog.scene && app.reach.busy();
    speak.call(app, 3, undefined); expect(app.waits).toBe(true);
    speak.call(app, 4, 3); expect(app.waits).toBe(true);
    App.methods.watchOver.call(app); expect(app.waits).toBe(true);
    app.reach.busy = () => false; App.methods.watchOver.call(app); expect(app.waits).toBe(false);
    // a card that stands already goes on
    app.reach.busy = () => true; speak.call(app, 5, 4); expect(app.waits).toBe(false);
    app.hud.dialog.scene = 'in'; speak.call(app, 6, undefined); expect(app.waits).toBe(false);
  });
  it('N: the book says that it goes on below, until its end is reached', () => {
    const list = { scrollHeight: 500, clientHeight: 230, scrollTop: 0 }, q = { more: false, $refs: { list } }, look = () => { Quests.methods.look.call(q); return q.more; };
    expect(look()).toBe(true); list.scrollTop = 200; expect(look()).toBe(true); list.scrollTop = 266; expect(look()).toBe(false);
    /** @type {any} */ (q.$refs).list = null; expect(look()).toBe(false);
    expect(css('hud')).toMatch(/\.quest-list\.more \.quest-more \{ opacity: 1; \}/);
  });
  it('O: the view goes softly along with a creature that walks on under the hand, and only then', () => {
    const at = { x: 100, y: 0, z: 50 }, moved = { x: 0, z: 0 }, tool = new StrokeTool(/** @type {any} */ ({ sim: { list: () => [], all: () => [{ id: 9, kind: 'creature', god: 0 }] }, god: 0, input: { cam: new Map() }, world: { pos: () => at }, rig: { flight: null, along: (x, z) => { moved.x += x; moved.z += z; } } })), run = (n) => { for (let i = 0; i < n; i++) tool.follow(1 / 30); };
    run(10); at.x += 5; run(10); expect(moved).toEqual({ x: 0, z: 0 });
    tool.pressed = true; run(10); expect(moved).toEqual({ x: 0, z: 0 });
    at.x += 4; at.z -= 2; run(1); expect(moved.x).toBeGreaterThan(0); expect(moved.x).toBeLessThan(1);
    run(90); expect(moved.x).toBeCloseTo(4, 3); expect(moved.z).toBeCloseTo(-2, 3);
    // a second finger has the view for itself
    tool.engine.input.cam.set(1, {}); at.x += 9; run(30); expect(moved.x).toBeCloseTo(4, 3);
    tool.engine.input.cam.clear(); tool.pressed = false; at.x += 9; run(30); expect(moved.x).toBeCloseTo(4, 3);
  });
  it('P: after watching a tap acts at once: invisible controls let it through, visible ones do what they do', () => {
    const { getComputedStyle: old } = globalThis, press = (opacity) => {
      const el = { closest: (s) => s === '.ui', opacity, parentElement: null }, app = { asleep: false, tabbed: false, quiet: true, gone: true, still: { input: () => true } };
      let stopped = false;
      globalThis.getComputedStyle = /** @type {any} */ ((e) => ({ opacity: String(e.opacity) }));
      App.methods.wake.call(app, { type: 'pointerdown', pointerType: 'touch', clientX: 1, clientY: 1, target: el, stopImmediatePropagation: () => { stopped = true; } });
      return [stopped, app.asleep, app.quiet, app.gone];
    };
    try { expect([press(0), press(0.6), press(1)]).toEqual([[true, true, false, false], [false, false, false, false], [false, false, false, false]]); } finally { globalThis.getComputedStyle = old; }
    expect(css('quiet')).toMatch(/\.ui\.gone :is\(.*\.build,.*\{ pointer-events: none; \}/);
  });
  it('Q: under a scene and the ending nothing can be reached, afterwards everything again', () => {
    const { document: old } = globalThis, kid = (name) => ({ name, inert: false, matches: (s) => s.split(', ').includes(name) }), children = ['.corner-right', '.build', '.scene', '.ending', 'dialog'].map(kid);
    globalThis.document = /** @type {any} */ ({ querySelector: () => ({ children }) });
    const inert = (state) => { App.methods.shield.call(state); return children.map((c) => c.inert); };
    try {
      for (const state of [{ scene: { id: 1 }, closing: false }, { scene: null, closing: true }]) expect(inert(state)).toEqual([true, true, false, false, false]);
      expect(inert({ scene: null, closing: false })).toEqual(Array(5).fill(false));
    } finally { globalThis.document = old; }
  });
  it('K: small upright phones: no logo and lower pictures above the row that stays', () => { expect(css('title')).toMatch(/@media \(max-width: 479px\) and \(max-height: 640px\) \{ \.title:has\(\.choose\) h1 \{ display: none; \}/); });
});

describe('goals that count time', () => {
  it('minutes and seconds, in both languages; everything else as it was', () => {
    const lang = i18n.lang, all = () => [{ is: 'time', progress: 1520, goal: 12000 }, { is: 'for', progress: 32, goal: 40 }, { is: 'for', progress: 65, goal: 90 }, { is: 'people', progress: 31, goal: 50 }].map(countOf);
    i18n.lang = 'de'; const de = all(); i18n.lang = 'en'; const en = all(); i18n.lang = lang;
    expect([de, en]).toEqual([['2:32 von 20 Min.', '32 von 40 Sek.', '1:05 von 1:30 Min.', '31/50'], ['2:32 of 20 min', '32 of 40 s', '1:05 of 1:30 min', '31/50']]);
  });
  it('the real duty of land 7, in the list and on the button', () => {
    const { sim, hud, run } = talk('black', { story: 1 });
    run(1520 - sim.tick);
    const q = hud.quests.find((x) => x.id === 'hold');
    expect(Quests.methods.whole(q)).toBe(i18n.lang === 'de' ? '2:32 von 20 Min.' : '2:32 of 20 min');
    expect(q.parts.map((p) => p.is)).toEqual(['time']);
  });
});

describe('explanations wait for the hand', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('what comes to lie under the resting mouse says nothing until it moves', async () => {
    const target = (more = {}) => { const on = {}; return { on, addEventListener: (t, f) => { (on[t] ??= []).push(f); }, removeEventListener() {}, ...more }; }, win = target();
    vi.stubGlobal('window', win); vi.resetModules();
    const { tip, vTip } = await import('../../src/ui/tip.js');
    const el = target({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, bottom: 10 }), contains: () => true, getAttribute: () => null, matches: () => false });
    const fire = (who, type, x, y) => { for (const f of who.on[type] ?? []) f({ type, pointerType: 'mouse', clientX: x, clientY: y, buttons: 0, target: el }); };
    vTip.mounted(el, { value: 'Bauwunsch', modifiers: {} });
    fire(win, 'pointermove', 100, 100); fire(win, 'pointerdown', 100, 100); fire(win, 'pointerup', 100, 100);
    fire(el, 'pointerenter', 100, 100); fire(el, 'pointermove', 100, 100); fire(win, 'pointermove', 100, 100);
    expect(tip.data).toBe(null);
    fire(el, 'pointermove', 106, 100);
    expect(tip.data).toEqual({ text: 'Bauwunsch' });
    fire(el, 'pointerleave', 200, 100); fire(win, 'pointermove', 200, 100);
    expect(tip.data).toBe(null);
    fire(el, 'pointerenter', 110, 100);
    expect(tip.data).toEqual({ text: 'Bauwunsch' });
  });
});
