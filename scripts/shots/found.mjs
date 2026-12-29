// Scenes for scripts/shots.mjs: what the audit found, in both languages on a desktop, an upright and a lying phone.
// Names contain "ui", so that the interface stays in the picture. State is set in the simulation, never in the hud.

const url = (lang, n, land = 'village') => `/?land=${land}&lang=${lang}&quality=low&found=${n}`;
/** Fresh look: no selection, tool, menu; then `change` runs in the page with the engine. */
const set = async (page, change, arg = null) => {
  await page.evaluate(() => {
    const g = window.game, town = [...g.sim.all('town')].find((t) => t.god === g.god);
    g.tools.stop(); Object.assign(g.hud, { selected: 0, menu: '', paused: false, dialog: null });
    g.rig.lookAt(town.x / 1000, town.z / 1000, { dist: 75, instant: true });
  });
  if (change) await page.evaluate(change, arg);
  await page.waitForTimeout(1500);
};
const tap = async (page, id) => { await page.locator(`[data-test="${id}"]`).first().click({ timeout: 20_000 }); await page.waitForTimeout(1000); };
const strip = (alignment) => (p) => set(p, (a) => { const g = window.game; g.sim.gods[g.god].alignment = a; g.sim.gods[g.god].mana = g.hud.god.manaCap; }, alignment);
const load = (bought) => (p) => set(p, (on) => {
  const g = window.game, god = g.sim.gods[g.god];
  Object.assign(god.hand, { res: 'wood', amount: 1250 });
  if (!on) return;
  for (const k of ['hand.several', 'hand.ghost']) if (!god.unlocked.includes(k)) god.unlocked.push(k);
}, bought);
const dayPanel = (card) => async (p) => {
  await set(p, (kind) => { const g = window.game; if (kind) g.hud.selected = [...g.sim.all('creature')].find((c) => c.god === g.god).id; }, card);
  if (!(await p.locator('[data-test="day-panel"]').count())) await tap(p, 'day-dial');
};
const creature = (weak) => (p) => set(p, (w) => {
  const g = window.game, c = [...g.sim.all('creature')].find((e) => e.god === g.god);
  c.align = w ? -550 : 400;
  if (w) { c.hp = Math.trunc(c.hp / 2); c.weak = 1; }
  g.hud.selected = c.id;
}, weak);
const building = (type) => (p) => set(p, (t) => { const g = window.game; g.hud.selected = [...g.sim.all('building')].find((b) => b.type === t && !b.site && g.sim.get(b.town)?.god === g.god).id; }, type);
const aims = async (p) => { await set(p); if (!(await p.locator('[data-test="quests-all"]').count())) { await tap(p, 'quests'); await tap(p, 'quests-all'); } await p.locator('[data-test="aims"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(500); };
const place = (type) => (p) => set(p, (t) => { window.game.tools.place(t, { touch: true }); }, type);
const won = (p) => set(p, () => { window.game.hud.over = 'won'; });

/** Pages with the same address are used one after the other, in this order. */
const ACTS = [
  ['strip-good', strip(600), 1], ['strip-evil', strip(-600), 1], ['load', load(false), 1], ['load-bought', load(true), 1],
  ['day', dayPanel(false), 2], ['day-card', dayPanel(true), 2], ['creature', creature(false), 2], ['creature-weak', creature(true), 2],
  ['town', building('centre'), 3], ['altar', building('altar'), 3], ['place-temple', place('temple'), 3], ['place-field', place('field'), 3], ['aims', aims, 3],
  ['free-won', won, 4, 'skirmish'],
];
const SIZES = { desk: false, small: 'small', wide: 'wide' };

/** @type {Record<string, { name: string, url: string, mobile?: any, act: (page: any) => Promise<void> }>} */
export const FOUND = Object.fromEntries(['de', 'en'].flatMap((lang) => Object.entries(SIZES).flatMap(([size, mobile]) => ACTS.map(([key, act, n, land]) => {
  const name = `found-ui-${lang}-${size}-${key}`;
  return [name, { name, url: url(lang, n, land), mobile, act }];
}))));
