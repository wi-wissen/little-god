// Story of the world editor without a browser: blocks, conditions, deeds, help, sharing. Every word exists in both languages, every
// template is valid, and what the blocks show of our own lands is what stands there.
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { commandNames } from '../../src/sim/scripting/api.js';
import { loadMachine, machine } from '../../src/sim/scripting/machine.js';
import { LAND_ORDER } from '../../src/sim/lands/index.js';
import { exampleWorld as example_ } from '../../src/sim/editor/example.js';
import { block, print, readStory, storyText } from '../../src/sim/editor/story.js';
import { checkStory } from '../../src/sim/editor/storyCheck.js';
import { change, place } from '../../src/sim/editor/edit.js';
import { startWorld } from '../../src/sim/editor/starts.js';
import { I18nPlugin, has, i18n, t } from '../../src/i18n/index.js';
import CheckList from '../../src/ui/editor/CheckList.vue';
import SharePanel from '../../src/ui/editor/SharePanel.vue';
import StoryCond from '../../src/ui/editor/StoryCond.vue';
import StoryDeed from '../../src/ui/editor/StoryDeed.vue';
import StoryForm from '../../src/ui/editor/StoryForm.vue';
import StoryPanel from '../../src/ui/editor/StoryPanel.vue';
import ThingPanel from '../../src/ui/editor/ThingPanel.vue';
import { ICONS } from '../../src/ui/editor/icons.js';
import { ADDS, EVENTS, FILTERS, FORMS, THENS, WHENS, argsOf, choices, newBlock, newCode, newThen, newWhen, rowsOf, snippet } from '../../src/ui/editor/storyParts.js';
import CodeEditor, { paint } from '../../src/ui/script/CodeEditor.vue';
import CommandHelp from '../../src/ui/script/CommandHelp.vue';
import KeyBar from '../../src/ui/script/KeyBar.vue';
import { example, found, groupOf, isWhole } from '../../src/ui/script/help.js';

const LANDS = LAND_ORDER, before = i18n.lang;
beforeAll(loadMachine);
afterAll(() => { i18n.lang = before; });
const exampleWorld = (o) => example_(o ?? {}).world, pick = () => {};
const ctxOf = (world) => ({ world, rows: rowsOf(readStory(world.story)), pick });

/** Syntax alone: names of commands are known in the game only */
const fine = (code) => { try { machine().compile(code); return true; } catch (e) { return e.code === 'err.script.nameUnknown'; } };

async function render(comp, props, ctx, lang = 'de') {
  i18n.lang = lang;
  const missing = [], app = createSSRApp({ render: () => h(comp, props) }).use(I18nPlugin).provide('ctx', ctx), { $t } = app.config.globalProperties;
  app.config.warnHandler = (m) => { throw new Error(m); };
  app.config.globalProperties.$t = (k, p) => { if (!has(k)) missing.push(k); return $t(k, p); };
  const html = await renderToString(app);
  expect([...new Set(missing)]).toEqual([]);
  expect(html).not.toMatch(/undefined|NaN|\[object|\{[a-z]+\}|<path d=""/);
  return html;
}
const both = async (comp, props, ctx) => { await render(comp, props, ctx, 'en'); return render(comp, props, ctx, 'de'); };

describe('what can be picked', () => {
  it('every condition and deed has words, a valid template and nothing shown as code', async () => {
    const world = exampleWorld(), ctx = ctxOf(world);
    for (const w of WHENS) { const node = newWhen(w, ctx); expect(node, w).toBeTruthy(); expect(await both(StoryCond, { node }, ctx), w).not.toContain('st-code'); expect(fine(`x = ${print(node)}`), w).toBe(true); }
    for (const d of THENS) { const node = newThen(d, ctx); expect(node, d).toBeTruthy(); expect(await both(StoryDeed, { node }, ctx), d).not.toContain('st-code'); expect(fine(print(node)), d).toBe(true); }
  });
  it('a story of each of them is read by the game', async () => {
    const base = exampleWorld(), ctx = { ...ctxOf(base), rows: [] }, list = [...WHENS.map((w) => `event("w_${w}", ${snippet(w, ctx)}, add_mana(1))`), ...THENS.map((d) => `event("d_${d}", after("1m"), ${snippet(d, ctx)})`), 'quest("q1", title=text("a", "a"), ask=line("mira", "a", "a"), good=way(night(), add_mana(1)), evil=way(after("9m"), add_mana(1)))'];
    const found = checkStory({ ...base, story: list.join('\n\n') });
    expect(found.filter((p) => p.code === 'storyError').map((p) => p.params)).toEqual([]);
  });
  it('new blocks of every kind: words, icons, valid code, round trip', async () => {
    const world = exampleWorld(), ctx = ctxOf(world);
    for (const k of ADDS) {
      expect(ICONS[k], k).toBeTruthy();
      const code = newCode(k, ctx), { blocks: [b], tail } = readStory(code);
      expect(storyText({ blocks: [b], tail })).toBe(code);
      await both(StoryForm, { node: newBlock(k, ctx).node }, ctx);
      for (const [part] of FORMS[k]) expect(has(`story.part.${k}.${part}`), `${k}.${part}`).toBe(true);
    }
    for (const [part] of FORMS.way) expect(has(`story.part.way.${part}`)).toBe(true);
    for (const e of EVENTS) expect(has(`story.ev.${e}`), e).toBe(true);
    // Choices in both languages, also for an empty world
    for (const lang of ['de', 'en']) for (const w of [world, startWorld('sea').world]) { i18n.lang = lang; for (const k of new Set([...[...WHENS, ...THENS].flatMap((n) => (argsOf(n) ?? []).map((a) => a.kind)), ...Object.values(FILTERS), 'speaker'])) for (const c of choices(k, ctxOf(w)) ?? []) { expect(c.label, `${k} ${c.value}`).toBeTruthy(); expect(c.label).not.toMatch(/^(story|editor|item|building|job|arm|who)\./); } }
  });
  it('a new event beside others takes a free name', () => {
    const world = exampleWorld(), rows = [...ctxOf(world).rows, { id: 'event1', kind: 'event', title: '' }];
    expect(newCode('event', { world, rows })).toContain('"event2"');
    expect(newCode('quest', { world, rows })).toContain('"q3"');
  });
});

describe('panels', () => {
  it('the panel with nothing, with the example, with an error', async () => {
    const world = exampleWorld(), empty = { ...world, story: '' };
    expect(await both(StoryPanel, { world: empty, pick })).toContain('noch keine Geschichte');
    const html = await both(StoryPanel, { world, pick });
    expect(html).toContain('st-block-quest'); expect(html).not.toContain('st-error');
    const bad = { ...world, story: 'quest("q1",\n  nope()' };
    expect(await both(StoryPanel, { world: bad, pick, look: { code: true } })).toContain('code-error-line');
    expect(await both(StoryPanel, { world: bad, pick })).toContain('st-block-code');
  });
  it('blocks of all our missions, opened', async () => {
    for (const land of LANDS) {
      const { world } = startWorld(land), ctx = ctxOf(world), { blocks } = readStory(world.story);
      expect(blocks.length, land).toBeGreaterThan(3);
      for (const b of blocks) if (b.node) await render(StoryForm, { node: b.node }, ctx);
    }
  }, 60_000);
  it('towns say what else belongs to them; guests', async () => {
    const { world } = startWorld('lindra'), town = world.things.find((t) => t.walls?.length || t.armies?.length);
    expect(await both(ThingPanel, { thing: town })).toContain('Dazu gehören');
    const guest = LANDS.flatMap((l) => startWorld(l).world.things).find((t) => t.kind === 'guest');
    await both(ThingPanel, { thing: guest });
  });
  it('sharing', async () => {
    const world = exampleWorld({ name: 'Zwei Ufer', about: 'x' });
    expect(await both(SharePanel, { world, take: () => ({ state: null, picture: null }) })).toContain('Zwei Ufer');
    for (const c of ['damaged', 'large', 'newer', 'full']) expect(has(`share.err.${c}`)).toBe(true);
  });
  it('every problem of a story has its words', async () => {
    const src = readFileSync('src/sim/editor/storyCheck.js', 'utf8'), codes = [...new Set([...src.matchAll(/'((?:story|quest|way|goal|no)[A-Z]\w*)'/g)].map((m) => m[1]))];
    expect(codes.length).toBeGreaterThan(10);
    for (const c of codes) expect(has(`editor.check.${c}`), c).toBe(true);
    const world = { ...exampleWorld(), story: 'event("a", gone("nowhere"), add_mana(1))' };
    expect(await both(CheckList, { problems: checkStory(world) })).toContain('nowhere');
    expect(await both(CheckList, { problems: checkStory({ ...world, story: 'x = (' }) })).not.toContain('{');
  });
  it('another name for a town goes through the story', () => {
    const world = exampleWorld(), town = world.things.find((t) => t.name === 'alder');
    const next = change(world, town.id, { name: 'Lindenau' });
    expect(next.story).not.toContain('"alder"');
    expect(checkStory(next)).toEqual(checkStory(world));
  });
});

describe('code window', () => {
  it('colours keep every sign and let no HTML through', () => {
    for (const s of ['quest("<b>&", n=3)  # <i>', '', 'x = "open\n  )', exampleWorld().story]) expect(paint(s).replace(/<\/?span[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')).toBe(s);
    expect(paint('<img>')).not.toContain('<img');
  });
  it('window, keys, help', async () => {
    await both(CodeEditor, { modelValue: 'a\nb', errorLine: 2 });
    await both(KeyBar, {});
    expect((await both(CommandHelp, {})).match(/data-test="help-/g).length).toBe(commandNames('mission').length + 1); // and the search
  });
  it('search finds by name first, then by the words of the help', () => {
    i18n.lang = 'de';
    const  names = commandNames('mission');
    expect(found(names, 'give_tribute', t)[0]).toBe('give_tribute');
    expect(found(names, 'xyzzy', t)).toEqual([]);
    expect(found(names, 'stadt', t)).toEqual(expect.arrayContaining(['attacked', 'people', 'favour']));
    expect(found(names, '', t).length).toBe(names.length);
    expect(new Set(names.map(groupOf))).toEqual(new Set(['story', 'when', 'then', 'live']));
  });
  it('what the help inserts is valid for every command', () => {
    const ctx = ctxOf(exampleWorld());
    for (const n of commandNames('mission')) { const code = ADDS.includes(n) ? newCode(n, ctx) : snippet(n, ctx) ?? example(n); expect(fine(isWhole(n) ? code : `x = ${code}`), `${n}: ${code}`).toBe(true); }
    expect(block(newWhen('night', ctx)).node).toBeTruthy();
  });
});
