// Screenshots of all views into shots/ (not committed): npm run shots -- [name filter]
// Needs a build; starts its own preview server. At most two pages at a time.

import { FOUND } from './shots/found.mjs';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT) || 4190, OUT = 'shots', filter = process.argv[2] ?? '';
const FAR = { x: 256, z: 290, dist: 210, pitch: 0.42, yaw: 0.3 }, NEAR = { x: 205, z: 300, dist: 38, pitch: 0.38, yaw: 0.8 };
/** Set alignment (−1000 … 1000), time of day (0 … 1) and view, then let a few frames pass. */
const WAR = { x: 262, z: 362, dist: 75, pitch: 0.6, yaw: 0.2 };
const mood = async (page, align, day, view) => {
  await page.evaluate(({ align, day, view }) => {
    const g = window.game;
    for (const god of g.sim.gods) god.alignment = align;
    g.hud.paused = true;
    const at = Math.round(day * 4800); // Time never runs backwards
    g.sim.tick += (((at - g.sim.tick) % 4800) + 4800) % 4800;
    if (Math.sign(align) !== Math.sign(g.world.align.at(view.x, view.z)) || align === 0) g.world.setSim(g.sim); // houses change slowly: begin anew
    g.world.align.update(g.sim, 0, true);
    Object.assign(g.rig, view);
    g.rig.lookAt(view.x, view.z, { dist: view.dist, instant: true });
  }, { align, day, view });
  await page.waitForTimeout(2500);
};
/** Lift the tree closest to the middle of the view. */
const carry = async (page) => {
  await mood(page, -900, 0.25, NEAR);
  const at = await page.evaluate(() => {
    const g = window.game, v = g.world.camera.position.clone();
    let best = null;
    for (const e of g.sim.all('tree')) { const p = g.world.pos(e.id, 1); v.set(p.x, p.y + 2, p.z).project(g.world.camera); const d = Math.hypot(v.x, v.y); if (v.z < 1 && (!best || d < best.d)) best = { d, x: (v.x + 1) * 720, y: (1 - v.y) * 450 }; }
    g.hud.paused = false;
    return best;
  });
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(760, 480, { steps: 4 });
  await page.waitForTimeout(1500);
};
const TOWN = { x: 252, z: 302, dist: 75, pitch: 0.62, yaw: 0.3 }, STREET = { x: 250, z: 308, dist: 24, pitch: 0.35, yaw: 0.4 };
const tap = (page, id) => page.locator(`[data-test="${id}"]`).first().click({ timeout: 20_000 });
/** An effect of src/render/effects/demo.js at its best moment. */
const effect = (key, alignment, dist = 45) => async (page) => {
  await mood(page, alignment, 0.3, { ...STREET, dist });
  await page.evaluate(async ({ key, alignment, dist }) => {
    const g = window.game, at = await g.demo(key, { alignment, x: 262000, z: 322000 });
    g.rig.lookAt(at.x / 1000, at.z / 1000, { dist, instant: true });
    for (let i = 1; i <= at.wait; i++) { g.step(); if (i % 12 === 0 || i > at.wait - 2) g.world.frame(i % 12 ? 0.1 : 1, 1); }
  }, { key, alignment, dist });
  await page.waitForTimeout(600);
};
/** What the audit asked for: the mouse rests at a place of the picture (shares), after `set` has prepared the game. */
const audit = (align, view, set, [mx, my] = [0.5, 0.5], day = 0.3) => async (page) => {
  await page.evaluate(() => { const g = window.game; g.tools.stop(); Object.assign(g.sim.gods[0].hand, { res: '', amount: 0 }); });
  await mood(page, align, day, view);
  const { width, height } = page.viewportSize();
  await page.mouse.move(width * mx - 4, height * my); await page.mouse.move(width * mx, height * my);
  await page.evaluate(set);
  await page.evaluate(() => { window.game.hud.paused = false; }); // a paused game shows neither hand nor outline
  await page.mouse.move(width * mx + 2, height * my);
  await page.waitForTimeout(2500);
};
const load = (res, amount, align) => audit(align, { ...STREET, dist: 34 }, `(() => { Object.assign(window.game.sim.gods[0].hand, { res: '${res}', amount: ${amount} }); })()`);
/** The creature walks through the picture; its feet are drawn as they would be. */
const tracks = (align) => async (page) => {
  await audit(align, { x: 262, z: 312, dist: 34, pitch: 0.6, yaw: 0.2 }, () => {})(page);
  await page.evaluate((align) => {
    const g = window.game, c = [...g.sim.all('creature')].find((e) => e.god === 0);
    c.align = align; c.grow = Math.max(c.grow, 500); c.rot = 1024;
    for (let i = 0; i <= 80; i++) { g.sim.move(c, 250000 + i * 280, 312000); g.world.interp.step(); g.world.frame(0.05, 1); }
  }, align);
  await page.waitForTimeout(500);
};
/** Select the first entity of a kind. */
const select = (page, kind, find = '') => page.evaluate(({ kind, find }) => { const g = window.game; for (const e of g.sim.all(kind)) if (!find || e.type === find) { g.hud.selected = e.id; break; } g.hud.paused = false; }, { kind, find });
/** Somebody says a line of the campaign. */
const talk = (who, text) => async (page) => { await page.evaluate(({ who, text }) => { window.game.hud.dialog = { id: 900 + text.length, who, text, scene: '', more: true }; }, { who, text }); await page.waitForTimeout(1500); };
/** @type {{ name: string, url: string, mobile?: boolean, act?: (page: any) => Promise<void> }[]} */
const SHOTS = [...Object.values(FOUND), 
  { name: 'good', url: '/?land=beach&quality=medium', act: (p) => mood(p, 900, 0.2, FAR) },
  { name: 'neutral', url: '/?land=beach&quality=medium', act: (p) => mood(p, 0, 0.35, FAR) },
  { name: 'evil', url: '/?land=beach&quality=medium', act: (p) => mood(p, -1000, 0.35, FAR) },
  { name: 'evening', url: '/?land=beach&quality=medium', act: (p) => mood(p, 700, 0.76, FAR) },
  { name: 'evil-night', url: '/?land=beach&quality=medium', act: (p) => mood(p, -1000, 0.9, FAR) },
  { name: 'night', url: '/?land=beach&quality=medium', act: (p) => mood(p, 700, 0.9, FAR) },
  { name: 'near-good', url: '/?land=beach&quality=high', act: (p) => mood(p, 900, 0.25, NEAR) },
  { name: 'near-evil', url: '/?land=beach&quality=high', act: (p) => mood(p, -1000, 0.25, NEAR) },
  { name: 'hand', url: '/?land=beach&quality=high', act: async (p) => { await mood(p, 900, 0.25, NEAR); await p.mouse.move(700, 520); await p.waitForTimeout(800); } },
  { name: 'hand-carry', url: '/?land=beach&quality=high', act: carry },
  { name: 'phone', url: '/?land=beach', mobile: true, act: (p) => mood(p, 700, 0.3, FAR) },
  { name: 'town-good', url: '/?land=village&quality=high', act: (p) => mood(p, 700, 0.3, TOWN) },
  { name: 'town-street', url: '/?land=village&quality=high', act: async (p) => { await mood(p, 700, 0.35, STREET); await p.evaluate(() => { window.game.hud.paused = false; }); await p.waitForTimeout(4000); } },
  { name: 'town-evil', url: '/?land=village&quality=high', act: (p) => mood(p, -1000, 0.4, TOWN) },
  { name: 'town-evil-street', url: '/?land=village&quality=high', act: (p) => mood(p, -1000, 0.45, STREET) },
  { name: 'fx-water-good', url: '/?land=village&quality=medium&fx=water', act: effect('water', 700) },
  { name: 'fx-water-evil', url: '/?land=village&quality=medium&fx=water', act: effect('water', -1000) },
  { name: 'fx-heal-good', url: '/?land=village&quality=medium&fx=heal', act: effect('heal', 700) },
  { name: 'fx-heal-evil', url: '/?land=village&quality=medium&fx=heal', act: effect('heal', -1000) },
  { name: 'fx-shield-good', url: '/?land=village&quality=medium&fx=shield', act: effect('shield', 700) },
  { name: 'fx-shield-evil', url: '/?land=village&quality=medium&fx=shield', act: effect('shield', -1000) },
  { name: 'fx-fire-good', url: '/?land=village&quality=medium&fx=fire', act: effect('fire', 700) },
  { name: 'fx-fire-evil', url: '/?land=village&quality=medium&fx=fire', act: effect('fire', -1000) },
  { name: 'fx-lightning-good', url: '/?land=village&quality=medium&fx=lightning', act: effect('lightning', 700) },
  { name: 'fx-lightning-evil', url: '/?land=village&quality=medium&fx=lightning', act: effect('lightning', -1000) },
  { name: 'fx-overgrowth-good', url: '/?land=village&quality=medium&fx=overgrowth', act: effect('overgrowth', 700) },
  { name: 'fx-overgrowth-evil', url: '/?land=village&quality=medium&fx=overgrowth', act: effect('overgrowth', -1000) },
  { name: 'fx-fires-good', url: '/?land=village&quality=medium&fx=fires', act: effect('fires', 700) },
  { name: 'fx-fires-evil', url: '/?land=village&quality=medium&fx=fires', act: effect('fires', -1000) },
  { name: 'fx-group-good', url: '/?land=village&quality=medium&fx=group', act: effect('group', 700) },
  { name: 'fx-group-evil', url: '/?land=village&quality=medium&fx=group', act: effect('group', -1000) },
  { name: 'great-siren-good', url: '/?land=village&quality=medium&fx=siren', act: effect('siren', 700, 90) },
  { name: 'great-siren-evil', url: '/?land=village&quality=medium&fx=siren', act: effect('siren', -1000, 90) },
  { name: 'great-earthquake-good', url: '/?land=village&quality=medium&fx=earthquake', act: effect('earthquake', 700, 110) },
  { name: 'great-earthquake-evil', url: '/?land=village&quality=medium&fx=earthquake', act: effect('earthquake', -1000, 110) },
  { name: 'great-hailstorm-good', url: '/?land=village&quality=medium&fx=hailstorm', act: effect('hailstorm', 700, 120) },
  { name: 'great-hailstorm-evil', url: '/?land=village&quality=medium&fx=hailstorm', act: effect('hailstorm', -1000, 120) },
  { name: 'great-worldtree-good', url: '/?land=village&quality=medium&fx=worldtree', act: effect('worldtree', 700, 130) },
  { name: 'great-worldtree-evil', url: '/?land=village&quality=medium&fx=worldtree', act: effect('worldtree', -1000, 130) },
  { name: 'war-arrows', url: '/?land=village&quality=medium&fx=arrows', act: effect('arrows', 300, 45) },
  { name: 'war-stone', url: '/?land=village&quality=medium&fx=stone', act: effect('stone', 300, 45) },
  { name: 'war-wall', url: '/?land=village&quality=medium&fx=wall', act: effect('wall', 300, 45) },
  { name: 'war-conquest', url: '/?land=village&quality=medium&fx=conquest', act: effect('conquest', 300, 45) },
  { name: 'war-vents', url: '/?land=village&quality=medium&fx=vents', act: effect('vents', 300, 45) },
  { name: 'war-ash', url: '/?land=village&quality=medium&fx=ash', act: effect('ash', 300, 45) },
  { name: 'ui-build', url: '/?land=village&lang=de', act: async (p) => { await mood(p, 300, 0.3, TOWN); await p.evaluate(() => { window.game.hud.paused = false; }); await tap(p, 'build-open'); await p.waitForTimeout(1500); } },
  { name: 'ui-creature', url: '/?land=village&lang=de&x=1', act: async (p) => { await mood(p, 300, 0.3, TOWN); await select(p, 'creature'); await p.waitForTimeout(1500); } },
  { name: 'ui-town', url: '/?land=village&lang=de&x=2', act: async (p) => { await mood(p, 300, 0.3, TOWN); await select(p, 'building', 'centre'); await p.waitForTimeout(1500); } },
  ...[['ui', false], ['phone', true], ['ui-small', 'small'], ['ui-wide', 'wide']].flatMap(([n, mobile]) => [
    { name: `${n}-army`, url: '/?land=arena&lang=de&quality=low', mobile, act: async (p) => { await mood(p, 300, 0.3, WAR); await select(p, 'platoon'); await p.waitForTimeout(1500); } },
    { name: `${n}-duel`, url: '/?land=arena&lang=de&quality=low', mobile, act: async (p) => { await p.evaluate(() => { const g = window.game, c = [...g.sim.all('creature')]; g.hud.selected = 0; g.hud.paused = false; g.sim.command({ type: 'creatureUse', god: 0, target: c.find((e) => e.god === 1).id }); for (let i = 0; i < 400 && c[0].act !== 'duel'; i++) g.step(); for (let i = 0; i < 60; i++) g.step(); g.rig.lookAt(c[0].x / 1000, c[0].z / 1000, { dist: 32, instant: true }); }); await p.waitForTimeout(1500); } },
  ]),
  { name: 'city-near', url: '/?land=city&quality=high', act: (p) => mood(p, 800, 0.35, { x: 254, z: 300, dist: 42, pitch: 0.35, yaw: 0.6 }) },
  { name: 'city-far', url: '/?land=city&quality=high', act: (p) => mood(p, 800, 0.35, { x: 254, z: 300, dist: 130, pitch: 0.5, yaw: 0.3 }) },
  { name: 'city-evil', url: '/?land=city&quality=high', act: (p) => mood(p, -1000, 0.35, { x: 254, z: 300, dist: 70, pitch: 0.42, yaw: 0.6 }) },
  { name: 'city-low', url: '/?land=city&quality=low', mobile: true, act: (p) => mood(p, 500, 0.35, { x: 254, z: 300, dist: 50, pitch: 0.5, yaw: 0.6 }) },
  { name: 'land2', url: '/?land=cove&story=1', act: (p) => mood(p, 200, 0.3, { x: 256, z: 280, dist: 230, pitch: 0.55, yaw: 0.2 }) },
  { name: 'land3', url: '/?land=fjell&story=1', act: (p) => mood(p, 200, 0.3, { x: 256, z: 280, dist: 230, pitch: 0.55, yaw: 0.2 }) },
  ...[['land4', 'highfjell'], ['land5', 'blossom'], ['land6', 'lake'], ['land7', 'black'], ['land8', 'lindra']].flatMap(([name, land]) => [
    { name: `${name}-far`, url: `/?land=${land}&story=1&quality=medium`, act: (p) => mood(p, 200, 0.3, { x: 256, z: 290, dist: 270, pitch: 0.6, yaw: 0.2 }) },
    { name: `${name}-town`, url: `/?land=${land}&story=1&quality=medium`, act: async (p) => { const t = await p.evaluate(() => { const t = [...window.game.sim.all('town')].find((e) => e.god === 0); return { x: t.x / 1000, z: t.z / 1000 }; }); await mood(p, 200, 0.3, { ...t, dist: 70, pitch: 0.45, yaw: 0.6 }); } },
  ]),
  { name: 'lake3', url: '/?land=fjell&story=1', act: (p) => mood(p, 200, 0.3, { x: 112, z: 192, dist: 60, pitch: 0.5, yaw: 0.2 }) },
  // The story: scene, quest book, end of a land, sea chart, settings with large letters
  ...[['story', false], ['story-phone', true], ['story-small', 'small'], ['story-wide', 'wide']].flatMap(([n, mobile]) => {
    const url = '/?land=beach&story=1&lang=de&quality=low', eva = (p, f) => p.evaluate(f).then(() => p.waitForTimeout(1500));
    return [
      { name: `${n}-scene-ui`, url, mobile, act: (p) => p.waitForTimeout(1500) },
      { name: `${n}-book-ui`, url, mobile, act: async (p) => { await tap(p, 'scene-skip'); await p.waitForTimeout(800); await tap(p, 'quests'); await p.waitForTimeout(1200); } },
      { name: `${n}-settings-ui`, url, mobile, act: async (p) => { await tap(p, 'quests'); await tap(p, 'pause'); await tap(p, 'pause-settings'); await p.waitForTimeout(800); } },
      { name: `${n}-end-ui`, url, mobile, act: async (p) => { await tap(p, 'settings-close'); await eva(p, () => { window.game.hud.dialog = null; window.game.hud.over = 'won'; }); } },
    ];
  }),
  // Painted portraits, the hand of a god in the sky (npm run shots -- voice)
  ...[['voice', false], ['voice-small', 'small'], ['voice-wide', 'wide']].flatMap(([n, mobile]) => [
    ...[['flaum', 'l1.q2.f'], ['russ', 'l1.q2.r'], ['tezca', 'l7.e6']].map(([who, text]) => ({ name: `${n}-${who}-ui`, url: '/?land=village&lang=de&quality=low&v=1', mobile, act: talk(who, text) })),
    { name: `${n}-hromm-ui`, url: '/?land=fjell&story=1&lang=de&quality=low', mobile, act: (p) => p.waitForTimeout(3000) },
    { name: `${n}-book-ui`, url: '/?land=fjell&story=1&lang=de&quality=low', mobile, act: async (p) => { await tap(p, 'scene-skip'); await p.waitForTimeout(800); await tap(p, 'quests'); await p.waitForTimeout(1500); } },
  ]),
  ...[['hromm', 'fjell', 'l3.e1', 0.42], ['hromm-steep', 'fjell', 'l3.e2', 0.95], ['ioshi', 'blossom', 'l5.in1', 0.42], ['tezca', 'lindra', 'l8.in3', 0.42]].map(([n, land, text, pitch]) => ({ name: `voice-sky-${n}-ui`, url: `/?land=${land}&quality=medium&lang=en&x=1`, act: async (p) => {
    const at = await p.evaluate(() => { const t = [...window.game.sim.all('town')].find((e) => e.god === 0); return { x: t.x / 1000, z: t.z / 1000 }; });
    await mood(p, 200, 0.3, { ...at, dist: 110, pitch, yaw: 0.2 }); await talk(n.split('-')[0], text)(p); await p.waitForTimeout(6000);
  } })),
  { name: 'free-ui', url: '/?lang=de&f=1', act: async (p) => { await tap(p, 'free-play'); await p.waitForTimeout(1200); } },
  { name: 'free-phone-ui', url: '/?lang=de&f=1', mobile: 'small', act: async (p) => { await tap(p, 'free-play'); await p.waitForTimeout(1200); } },
  { name: 'free-land', url: '/?land=skirmish&quality=medium', act: (p) => mood(p, 300, 0.3, { x: 256, z: 280, dist: 260, pitch: 0.6, yaw: 0.2 }) },
  ...[['ashfall', 60], ['lava', 60], ['lava.basalt', 60], ['vent', 45], ['marked', 30], ['ending.g', 70], ['ending.b', 70], ['ending.n', 70]].map(([key, dist]) => (
    { name: `tale-${key}`, url: `/?land=village&quality=medium&fx=${key}`, act: effect(key, key.endsWith('.b') ? -1000 : 400, dist) })),
  // Hand, wish, orbs, outlines, tracks, clock (npm run shots -- audit)
  ...[['food', 250, 700], ['food', 3000, 700], ['wood', 1200, 0], ['wood', 3000, 700], ['ore', 1200, 700], ['ore', 3000, -1000]].map(([res, n, align]) => ({ name: `audit-load-${res}-${n}`, url: '/?land=village&quality=medium&audit=1', act: load(res, n, align) })),
  ...[['good', 700], ['evil', -1000]].flatMap(([name, align]) => [
    { name: `audit-wish-${name}`, url: '/?land=village&quality=medium&audit=1', act: audit(align, { x: 256, z: 300, dist: 70, pitch: 0.45, yaw: 0.3 }, () => { const g = window.game; for (const t of g.sim.all('town')) if (t.god === 0) { Object.defineProperty(t, 'wish', { configurable: true, enumerable: true, get: () => ({ type: 'villa', score: 900 }), set() {} }); g.rig.lookAt(t.x / 1000, t.z / 1000, { dist: 70, instant: true }); } }, [0.3, 0.7]) },
    { name: `audit-wish-${name}-phone`, url: '/?land=village&audit=1', mobile: true, act: audit(align, { x: 256, z: 300, dist: 70, pitch: 0.6, yaw: 0.3 }, () => { const g = window.game; for (const t of g.sim.all('town')) if (t.god === 0) g.rig.lookAt(t.x / 1000, t.z / 1000, { dist: 70, instant: true }); }, [0.3, 0.7]) },
    { name: `audit-tracks-${name}`, url: '/?land=village&quality=low&audit=2', act: tracks(align) },
  ]),
  { name: 'audit-orbs', url: '/?land=village&quality=medium&audit=1', act: audit(700, STREET, () => { const g = window.game, o = g.world.orbs[0]; if (o) g.rig.lookAt(o.x, o.z, { dist: 22, instant: true }); }) },
  { name: 'audit-field', url: '/?land=village&quality=medium&audit=1', act: audit(300, { ...TOWN, x: 220, z: 330 }, () => { window.game.tools.place('field'); }) },
  { name: 'audit-around', url: '/?land=village&quality=medium&audit=1', act: audit(300, TOWN, () => { window.game.tools.place('villa'); }, [0.36, 0.62]) },
  { name: 'audit-clock', url: '/?land=village&quality=medium&audit=3', act: async (p) => { await audit(700, TOWN, () => { const g = window.game; g.hud.paused = false; if (!g.sim.check({ type: 'dayTime', god: 0, to: 86 })) g.command('dayTime', { to: 86 }); })(p); await p.waitForTimeout(6000); } },
  { name: 'ui-start', url: '/?lang=de', act: async (p) => { await p.waitForTimeout(1500); } },
  { name: 'phone-build', url: '/?land=village&lang=de', mobile: true, act: async (p) => { await mood(p, 300, 0.3, TOWN); await p.evaluate(() => { window.game.hud.paused = false; }); await tap(p, 'build-open'); await p.waitForTimeout(1500); } },
  { name: 'phone-creature', url: '/?land=village&lang=de&x=1', mobile: true, act: async (p) => { await mood(p, 300, 0.3, TOWN); await select(p, 'creature'); await p.waitForTimeout(1500); } },
];
mkdirSync(OUT, { recursive: true });
const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'error' });
const base = `http://localhost:${PORT}`;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const SIZES = { small: { width: 360, height: 640 }, wide: { width: 740, height: 360 } };
const todo = SHOTS.filter((s) => s.name.includes(filter));
/** Same address = same page: loading a land is the slow part. */
const groups = Object.values(Object.groupBy(todo, (s) => `${s.mobile || ''}${s.url}`));
const worker = async () => {
  for (let group; (group = groups.shift());) {
    const s0 = group[0], ctx = await browser.newContext(SIZES[s0.mobile] ? { ...devices['Pixel 7'], viewport: SIZES[s0.mobile] } : s0.mobile ? devices['Pixel 7'] : { viewport: { width: 1440, height: 900 } }), page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(`${s0.name}: ${e}`));
    page.on('console', (m) => { if (m.type() === 'error') console.log(`${s0.name}: ${m.text().slice(0, 1500)}`); });
    try {
      await page.goto(base + s0.url);
      if (s0.url.includes('land=')) await page.waitForFunction(() => window.game?.sim.tick > 3, null, { timeout: 150_000 });
    } catch (e) { console.log(`${s0.name}: ${String(e).slice(0, 300)}`); }
    for (const s of group) {
      try { await s.act?.(page); if (!/ui|phone/.test(s.name)) await page.addStyleTag({ content: 'body #app :not(canvas):not(:has(canvas)) { visibility: hidden !important; }' }); await page.screenshot({ path: `${OUT}/${s.name}.png`, timeout: 60_000 }); console.log(`${s.name}: ok`); } catch (e) { console.log(`${s.name}: ${String(e).slice(0, 300)}`); }
    }
    await ctx.close();
  }
};
await Promise.all([worker(), worker()]);
await browser.close();
await server.close();
process.exit(0);
