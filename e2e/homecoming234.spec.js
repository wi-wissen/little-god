// The homecoming in lands 2 to 4: what the cards say, one after the other, in both languages, with a mouse and on a phone, with less motion as well.
// When a line is due: tests/sim/homecoming234.test.js. Here the player only reads: nobody presses "next", nothing is heard.
import { expect, test } from '@playwright/test';
import de from '../src/i18n/de/campaign.js';
import en from '../src/i18n/en/campaign.js';

const DICT = { de, en };
async function start(page, land, lang) {
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  // lines go on by themselves: note what the card has shown, from the first moment on
  await page.addInitScript(() => { window.told = []; new MutationObserver(() => { const t = document.querySelector('.dialogue')?.textContent; if (t && t !== window.told.at(-1)) window.told.push(t); }).observe(document, { subtree: true, childList: true, characterData: true }); });
  await page.goto(`/?land=${land}&story=1&quality=low&lang=${lang}`); await page.waitForFunction(() => window.game?.sim.tick > 3);
  // the picture takes seconds here, and only the words count
  await page.evaluate(() => { const { world } = window.game; world.frame = (dt, alpha) => world.lay(dt, alpha); });
  return errors;
}
/** These lines have been on the card, in this order */
const told = (page, lang, ids) => expect.poll(async () => { const all = await page.evaluate(() => window.told); let at = -1; return ids.filter((id) => { const next = all.findIndex((t, i) => i > at && t.includes(DICT[lang][id])); if (next < 0) return true; at = next; return false; }); }, { timeout: 120_000 }).toEqual([]);
/** Let the story happen: minute of the land, things to their places, quests that are over */
const make = (page, { minute = 0, put = [], over = [], done = [] }) => page.evaluate(({ minute, put, over, done }) => {
  const { sim } = window.game, { rows } = sim.sys.goals, P = sim.def.places, of = (k) => [...sim.all('relic'), ...sim.all('person')].find((e) => e.relic === k || e.named === k);
  for (const id of over) rows[id].s = 3;
  sim.tick = Math.max(sim.tick, minute * 600);
  for (const id of done) Object.assign(rows[id], { s: 2, at: sim.tick });
  for (const [what, place, dx = 0] of put) { const p = P[place]; if (what === 'rocks') [...sim.near(P.Pecho.x, P.Pecho.z, 19000, 'rock')].forEach((r) => sim.move(r, p.x + 60000, p.z)); else { const e = of(what); delete e.y; e.path = null; sim.move(e, p.x + dx * 1000, p.z); } }
}, { minute, put, over, done });

for (const calm of [false, true]) test.describe(calm ? 'with less motion' : 'as usual', () => {
  test.use({ contextOptions: { reducedMotion: calm ? 'reduce' : 'no-preference' } });
  // Every device reads the one language as usual and the other one with less motion
  const langOf = (isMobile) => (isMobile !== calm ? 'en' : 'de');

  test('land 2: Lotte answers from below; the sign, the false weight, the bench', async ({ page, isMobile }) => {
    test.setTimeout(300_000);
    const lang = langOf(isMobile), errors = await start(page, 'cove', lang);
    await told(page, lang, ['l2.in1', 'l2.in2', 'l2.answer', 'l2.in3', 'l2.in4']);
    await make(page, { minute: 4 }); await told(page, lang, ['l2.q1.ask']);
    await make(page, { put: [['sign', 'Pstair'], ['carrier1', 'Pstair', 2], ['guide1', 'Pstair', -2]] }); await told(page, lang, ['l2.q1.g']);
    await make(page, { minute: 12, over: ['q2'], done: ['dawn'], put: [['lotte', 'Pquay'], ['hein', 'Pquay']] }); await told(page, lang, ['l2.q5.ask', 'l2.weight']);
    await expect.poll(() => page.evaluate(() => window.game.sim.sys.goals.rows.stamp.s), { timeout: 120_000 }).toBe(2);
    await make(page, { put: [['hollow', 'Ppan']] }); await told(page, lang, ['l2.q5.b', 'l2.oars']);
    await make(page, { minute: 14 }); await told(page, lang, ['l2.q3.ask']);
    await make(page, { put: [['bench', 'Pcape']] }); await told(page, lang, ['l2.q3.g']);
    expect(errors).toEqual([]);
  });
  test('land 3: the pass, the deputy, the echo after the horn', async ({ page, isMobile }) => {
    test.setTimeout(300_000);
    const lang = langOf(isMobile), errors = await start(page, 'fjell', lang);
    await told(page, lang, ['l3.in1', 'l3.in2', 'l3.in3', 'l3.in6', 'l3.in7', 'l3.in8', 'l3.in9', 'l3.in4', 'l3.in5']);
    await make(page, { minute: 5 }); await told(page, lang, ['l3.q1.ask']);
    await make(page, { put: [['rocks', 'town']] }); await told(page, lang, ['l3.q1.g']);
    await make(page, { minute: 10 }); await told(page, lang, ['l3.q2.ask']);
    await make(page, { put: [['boundary', 'Pmayor', 2]] }); await told(page, lang, ['l3.joke2']);
    await make(page, { minute: 14 }); await told(page, lang, ['l3.e1']);
    await make(page, { minute: 24 }); await told(page, lang, ['l3.north', 'l3.joke1']);
    expect(errors).toEqual([]);
  });
  test('land 3: the miller asks for something nobody should ask for; the drum tells its secret when it is lifted', async ({ page, isMobile }) => {
    test.setTimeout(300_000);
    const lang = langOf(isMobile), errors = await start(page, 'fjell', lang);
    await page.evaluate(() => { const { sim } = window.game; sim.sys.goals.challenged = 1; });
    await make(page, { minute: 16, over: ['q1', 'q2', 'q3'], done: ['dawn'] }); await told(page, lang, ['l3.q5.ask', 'l3.neighbour', 'l3.pardon', 'l3.debt']);
    await page.evaluate(() => { window.game.sim.sys.goals.raids = 2; }); await make(page, { over: ['q5'] }); await expect.poll(() => page.evaluate(() => window.game.sim.sys.goals.rows.drum.s), { timeout: 60_000 }).toBe(2);
    await page.evaluate(() => { const { sim } = window.game, d = [...sim.all('relic')].find((e) => e.relic === 'drum'); d.heldBy = 0; sim.gods[0].hand.holds = d.id; }); await told(page, lang, ['l3.q4.ask', 'l3.relief', 'l3.clever']);
    expect(errors).toEqual([]);
  });
  test('land 4: Buttercup, the bath and a book under a coat, the neighbour who is only heard by those who look', async ({ page, isMobile }) => {
    test.setTimeout(300_000);
    const lang = langOf(isMobile), errors = await start(page, 'highfjell', lang);
    await told(page, lang, ['l4.in1', 'l4.in2', 'l4.in3', 'l4.in4', 'l4.in5']);
    expect((await page.evaluate(() => window.told)).join()).not.toContain(DICT[lang]['l4.neighbour']);
    await page.evaluate(() => { const { rig, sim } = window.game, p = sim.def.places.Pquarrel; rig.flight = null; rig.lookAt(p.x / 1000, p.z / 1000, { dist: 40, instant: true }); });
    await told(page, lang, ['l4.neighbour']);
    await make(page, { minute: 28, over: ['q1', 'q2', 'march', 'raids', 'raids2'] }); await told(page, lang, ['l4.q3.ask', 'l4.q3.f']);
    await page.evaluate(() => { const { sim } = window.game, P = sim.def.places; for (const r of [...sim.near(P.Pspring.x, P.Pspring.z, 9000, 'rock')]) sim.move(r, P.Pspring.x + 30000, P.Pspring.z); });
    await told(page, lang, ['l4.q3.g', 'l4.q5.ask', 'l4.orders']);
    await make(page, { put: [['marchbook', 'Pmap']] }); await told(page, lang, ['l4.q5.b']);
    expect(errors).toEqual([]);
  });
});
