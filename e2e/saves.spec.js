// Saved games as files and on the server. The server is a stand-in (tests/net/saveServer.js) behind page.route(); with
// ROOMS_URL=ws://localhost:8787/ws the same tests run against a real one. Passkeys come from Chromium's virtual authenticator.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { wrap } from '../src/game/saveFile.js';
import { saveGame } from '../src/sim/serialize.js';
import { Sim } from '../src/sim/sim.js';
import { SaveServer } from '../tests/net/saveServer.js';

const REAL = process.env.ROOMS_URL, ROOMS = REAL || 'ws://127.0.0.1:8799/ws', HTTP = ROOMS.replace('ws', 'http').replace(/\/ws$/, '');
const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
const game = (at, ticks = 40, name = '<img src=x onerror="window.hurt=1">') => {
  const sim = new Sim({ land: 'beach', seed: 5, options: { story: 1, species: 'cow', name } });
  sim.run(ticks);
  return wrap(saveGame(sim), { version: 1, land: 'beach', tick: sim.tick, people: 12, story: true, at });
};
const file = (box, name = 'game.json') => ({ name, mimeType: 'application/json', buffer: Buffer.from(typeof box === 'string' ? box : JSON.stringify(box)) });
const DAY1 = Date.UTC(2026, 10, 3, 12), DAY2 = Date.UTC(2026, 10, 9, 12);
const watch = (page) => { const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && /Vue|TypeError|shader/i.test(m.text())) errors.push(m.text().slice(0, 300)); }); return errors; };

async function open(page, query = '') { await page.goto(`/?lang=en${query}`); await id(page, 'load').click(); await expect(id(page, 'slots-load')).toBeVisible(); }
/** Bring a game in from a file. */
async function bring(page, box, slot) {
  await id(page, 'import').setInputFiles(file(box));
  await expect(id(page, 'incoming')).toBeVisible({ timeout: 60_000 });
  await id(page, `slot-${slot}`).click();
  if (/Overwrite/.test(await id(page, `slot-${slot}`).innerText().catch(() => ''))) await id(page, `slot-${slot}`).click();
  await expect(id(page, 'slots-note')).toContainText(`slot ${slot}`);
}
async function serve(context, server) {
  if (REAL) return;
  await context.route(`${HTTP}/**`, async (route) => {
    const q = route.request(), cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,content-type,content-encoding,if-match', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE', 'Access-Control-Expose-Headers': 'ETag' };
    if (q.method() === 'OPTIONS') { await route.fulfill({ status: 204, headers: cors }); return; }
    const r = server.handle(q.method(), new URL(q.url()).pathname, { headers: await q.allHeaders(), body: q.postDataBuffer() ?? undefined });
    await route.fulfill({ status: r.status, headers: { ...cors, ...r.headers, 'Content-Type': 'application/json' }, body: r.body === undefined ? '' : JSON.stringify(r.body) });
  });
}
async function authenticator(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  return { keys: async () => (await cdp.send('WebAuthn.getCredentials', { authenticatorId })).credentials, add: (credential) => cdp.send('WebAuthn.addCredential', { authenticatorId, credential }) };
}
const box = (page, name) => id(page, name).boundingBox();

test('without a server: out as a file and in again, bad files get a sentence, nothing hints at a server', async ({ page }, info) => {
  test.setTimeout(240_000); // one land is drawn in software
  const errors = watch(page), asked = [];
  page.on('request', (r) => asked.push(r.url()));
  await open(page);
  await expect(id(page, 'cloud-open')).toHaveCount(0);
  expect(await id(page, 'slots-load').innerText()).not.toMatch(/server|passkey/i);
  for (const [text, want] of [['no game', /not a saved game of Little God/], [JSON.stringify({ ...game(DAY1), version: 9 }), /newer version/], [JSON.stringify(game(DAY1)).replace('"heights":"', '"heights":"!'), /damaged/], ['x'.repeat(2_100_000), /too large/]]) {
    await id(page, 'import').setInputFiles(file(text));
    await expect(id(page, 'slots-note')).toContainText(want, { timeout: 60_000 });
  }
  await bring(page, game(DAY1), 2);
  // A second one asks before it replaces the first
  await id(page, 'import').setInputFiles(file(game(DAY2, 50)));
  await expect(id(page, 'incoming')).toBeVisible({ timeout: 60_000 });
  await id(page, 'slot-2').click();
  await expect(id(page, 'slot-2')).toContainText('Overwrite?');
  await id(page, 'incoming-cancel').click();
  await expect(id(page, 'slot-2')).toContainText('03/11/2026');
  // the way out is never below the edge of a low window, nor over what is told
  await expect(id(page, 'slots-close')).toBeInViewport({ ratio: 1 });
  for (const name of ['slot-2', 'export-2', 'slots-close']) { const b = await box(page, name); expect([name, b.height >= 44, b.width >= 44]).toEqual([name, true, true]); }
  if (info.project.name === 'desktop') {
    const data = await page.evaluateHandle((text) => { const d = new DataTransfer(); d.items.add(new File([text], 'dropped.json')); return d; }, JSON.stringify(game(DAY2, 50)));
    await id(page, 'slots-load').dispatchEvent('drop', { dataTransfer: data });
    await expect(id(page, 'incoming')).toContainText('09/11/2026', { timeout: 60_000 });
    await id(page, 'incoming-cancel').click();
  }
  await page.evaluate(() => { navigator.canShare = undefined; });
  const [down] = await Promise.all([page.waitForEvent('download'), id(page, 'export-2').click()]);
  expect(down.suggestedFilename()).toBe('little-god-beach-2026-11-03.json');
  expect(JSON.parse(readFileSync(await down.path(), 'utf8')).data.state.options.name).toBe('<img src=x onerr');
  expect(asked.filter((u) => /v1\/|CloudSaves|account|proof/i.test(u))).toEqual([]);
  await id(page, 'slot-2').click();
  await page.waitForFunction(() => window.game?.sim.tick >= 40, null, { timeout: 120_000 });
  expect(await page.evaluate(() => window.hurt)).toBeUndefined();
  expect(errors).toEqual([]);
});

test('a server that does not answer disturbs nothing', async ({ page }) => {
  await open(page, '&rooms=ws://127.0.0.1:9/ws');
  await bring(page, game(DAY1), 1);
  await id(page, 'cloud-open').click();
  await id(page, 'cloud-login').click();
  await expect(id(page, 'cloud-note')).toContainText('cannot be reached');
  await id(page, 'cloud-back').click();
  await expect(id(page, 'slot-1')).toBeEnabled();
});

test('two devices, one passkey: up, down, both changed, second passkey, delete', async ({ browser }, info) => {
  test.setTimeout(180_000);
  const server = new SaveServer(), { viewport, isMobile, hasTouch, deviceScaleFactor, baseURL } = info.project.use, one = await browser.newContext({ viewport, isMobile, hasTouch, deviceScaleFactor, baseURL }), two = await browser.newContext({ viewport, baseURL });
  await serve(one, server); await serve(two, server);
  const a = await one.newPage(), b = await two.newPage(), errors = [watch(a), watch(b)], keysA = await authenticator(a), keysB = await authenticator(b), at = `&rooms=${encodeURIComponent(ROOMS)}`;
  await open(a, at);
  await bring(a, game(DAY1), 1);
  await id(a, 'cloud-open').click();
  await id(a, 'cloud-make').click();
  await expect(id(a, 'cloud-1')).toBeVisible({ timeout: 60_000 });
  await id(a, 'cloud-1').locator('[data-test="up"]').click();
  await expect(id(a, 'cloud-note')).toHaveText('Uploaded.');
  await expect(id(a, 'cloud-1')).toContainText('The same on both sides');
  await expect(id(a, 'cloud-1')).toContainText('kept until');
  for (const name of ['drop', 'cloud-account', 'cloud-back']) expect([name, (await box(a, name)).height >= 44]).toEqual([name, true]);
  expect(await a.evaluate(() => document.querySelector('dialog').scrollWidth - document.querySelector('dialog').clientWidth)).toBe(0);

  // The second device: the passkey has come along, there is another game in the same place
  await keysB.add((await keysA.keys())[0]);
  await open(b, at);
  await bring(b, game(DAY2, 60), 1);
  await id(b, 'cloud-open').click();
  await id(b, 'cloud-login').click();
  await expect(id(b, 'cloud-1')).toBeVisible();
  await id(b, 'up').click();
  await expect(id(b, 'cloud-both')).toContainText('9 Nov 2026');
  await expect(id(b, 'cloud-both')).toContainText('3 Nov 2026');
  await id(b, 'both-here').click();
  await expect(id(b, 'cloud-note')).toHaveText('Uploaded.');

  // The first one still believes to know the server: it is asked and takes the newer game
  await id(a, 'cloud-back').click();
  await bring(a, game(DAY1 + 60_000, 45), 1);
  await id(a, 'cloud-open').click();
  await expect(id(a, 'cloud-1')).toContainText('9 Nov 2026');
  await id(a, 'up').click();
  await id(a, 'both-there').click();
  await expect(id(a, 'cloud-note')).toHaveText('Downloaded.', { timeout: 60_000 });
  await expect(id(a, 'cloud-here')).toContainText('9 Nov 2026');

  await id(a, 'cloud-account').click();
  await id(a, 'cloud-more').click();
  await expect(id(a, 'cloud-note')).toContainText('already has a passkey');
  await id(a, 'cloud-delete').click();
  await id(a, 'cloud-delete-yes').click();
  await expect(id(a, 'cloud-note')).toContainText('is deleted');
  await expect(id(a, 'cloud-make')).toBeVisible();
  await id(a, 'cloud-login').click();
  await expect(id(a, 'cloud-note')).toContainText('no account for this passkey');
  // Its login on the other device is over as well
  await id(b, 'drop').click(); await id(b, 'drop').click();
  await expect(id(b, 'cloud-note')).toContainText('sign in again');
  expect(errors).toEqual([[], []]);
  await one.close(); await two.close();
});
