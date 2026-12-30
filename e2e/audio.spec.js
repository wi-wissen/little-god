import { expect, test } from '@playwright/test';
import clips from '../src/audio/clips.json' with { type: 'json' };

test('volume settings persist and a muted start makes no audio requests', async ({ page }) => {
  const requests = [];
  page.on('request', r => { if (r.url().includes('/audio/')) requests.push(r.url()); });
  const open = async () => {
    await page.goto('/play/');
    await page.locator('[data-test="settings"]').click();
  };
  await open();
  const master = page.locator('[data-test="volume"]');
  const creatures = page.locator('[data-test="volume-creatures"]');
  await creatures.fill('45');
  await master.fill('0');
  requests.length = 0;
  await open();
  await expect(master).toHaveValue('0');
  await expect(creatures).toHaveValue('45');
  await page.waitForLoadState('networkidle');
  expect(requests).toEqual([]);
});

test('real game output, pause, recovery and playable audio regions', async ({ page }) => {
  const errors = [];
  page.on('console', m => { if (m.text().includes('[audio]')) errors.push(m.text()); });
  await page.goto('/spielen/?land=village&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 2);
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => window.game.sound.mix?.loops.has('air'));
  await page.evaluate(() => {
    const { ctx, master } = window.game.sound.mix;
    window.analyser = ctx.createAnalyser();
    master.connect(window.analyser);
  });
  const peak = () => page.evaluate(() => {
    const values = new Float32Array(window.analyser.fftSize);
    window.analyser.getFloatTimeDomainData(values);
    return Math.max(...values);
  });
  await expect.poll(peak).toBeGreaterThan(.0001);
  await page.evaluate(() => window.game.pause(true));
  await expect.poll(peak).toBeLessThan(.00001);
  await page.evaluate(() => window.game.pause(false));
  await expect.poll(peak).toBeGreaterThan(.0001);
  const bad = await page.evaluate(async index => {
    const mix = window.game.sound.mix, bad = [];
    for (const bank of new Set(Object.values(index).map(row => row.bank))) {
      const buf = await mix.load(bank);
      for (const [k, row] of Object.entries(index)) if (row.bank === bank) {
        for (const [offset, duration] of row.clips) {
          if (!buf || offset + duration > buf.duration ||
            !buf.getChannelData(0).subarray(offset * buf.sampleRate, (offset + duration) * buf.sampleRate).some(n => Math.abs(n) > .01)) bad.push(k);
        }
      }
    }
    return bad;
  }, clips);
  await page.evaluate(async () => {
    const { sim, rig, sound } = window.game, [lion] = sim.all('creature');
    await sound.mix.load('lion');
    rig.lookAt(lion.x / 1000, lion.z / 1000, { dist: 14, instant: true });
    sound.mix.until.delete('voice' + lion.id);
    window.game.command('stroke', { amount: 30 });
  });
  await page.waitForFunction(() => window.game.sound.mix.previous.has('lionHappy'));
  expect(errors).toEqual([]);
  expect(bad).toEqual([]);
});

test('two world trees can sound at once and fade independently', async ({ page }) => {
  await page.goto('/spielen/?land=village&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 2);
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => window.game.sound.mix?.loops.has('air'));
  const result = await page.evaluate(async () => {
    const { mix } = window.game.sound;
    await mix.load('canopy');
    const { x, z } = mix.rig;
    const play = (tag, dx) => mix.play('canopy', { x: x * 1000 + dx, z: z * 1000 }, .13,
      { tag, loop: true, reach: 60, priority: 3 });
    play('leftTree', -5000);
    play('rightTree', 5000);
    const left = mix.loops.get('leftTree'), right = mix.loops.get('rightTree');
    if (!left || !right || left === right) return false;
    mix.stop(left);
    const ok = !mix.loops.has('leftTree') && mix.loops.get('rightTree') === right && mix.loops.has('air');
    mix.stop(right);
    return ok;
  });
  expect(result).toBe(true);
});

test('music follows the game: menu, land, fight, ending, and stands still in a break', async ({ page }) => {
  const errors = [];
  page.on('console', m => { if (/\[(audio|music)\]/.test(m.text())) errors.push(m.text()); });
  await page.goto('/spielen/?land=village&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 2);
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => window.game.sound.music);
  const piece = () => page.evaluate(() => { const { music } = window.game.sound; return music.deck.el.paused ? '' : music.piece; });
  await expect.poll(piece, { timeout: 15000 }).toBe('good1');
  await page.evaluate(() => {
    const { sim, god, sound } = window.game, town = [...sim.all('town')].find(t => t.god === god);
    for (let i = 0; i < 4; i++) sound.moments.receive({ type: 'clash', god, x: town.x, z: town.z }, sim, god, sound.mix.ctx.currentTime);
  });
  await expect.poll(piece).toBe('siege');
  await expect.poll(() => page.evaluate(() => window.game.sound.music.deck.el.currentTime)).toBeGreaterThan(.2);
  await page.evaluate(() => window.game.pause(true));
  await expect.poll(piece).toBe('');
  await page.evaluate(() => { window.game.hud.dialog = null; window.game.hud.ending = 'b'; });
  await expect.poll(piece).toBe('supper-dark');
  expect(errors).toEqual([]);
});

test('the start menu has its own music', async ({ page }) => {
  const heard = [];
  page.on('request', r => { if (r.url().includes('/audio/music/')) heard.push(r.url()); });
  await page.goto('/play/');
  await page.locator('[data-test="settings"]').click();
  await expect.poll(() => heard.some(u => u.endsWith('sublime.mp3'))).toBe(true);
  await expect(page.locator('[data-test="volume-music"]')).toHaveValue('100');
});

test('a recorded line is spoken and the word that is being said stands out', async ({ page }) => {
  await page.goto('/spielen/?land=village&quality=low');
  await page.waitForFunction(() => window.game?.sim.tick > 2);
  await page.keyboard.press('Shift');
  await page.waitForFunction(() => window.game.sound.speech);
  // any sound of the game stands in for the recording
  await page.route('**/audio/speech/**', async r => r.fulfill({ path: 'public/audio/music/won.mp3', contentType: 'audio/mpeg' }));
  await page.evaluate(() => {
    const { sound, hud } = window.game, id = 'l1.t1';
    const words = document.documentElement.lang === 'de' ? 'de' : 'en';
    sound.speech.words = { ...sound.speech.words, lang: () => words, index: { [words]: { [id]: [0, 600, 60000] } } };
    hud.dialog = { id: 991, who: 'mira', text: id, scene: '', more: false, asks: true, at: null };
  });
  const said = page.locator('[data-test="dialogue"] .said');
  await expect(said).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => { const all = [...document.querySelectorAll('[data-test="dialogue"] p span')]; return all.findIndex(s => s.classList.contains('said')); })).toBe(1);
  await page.locator('[data-test="dialogue"]').screenshot({ path: `${process.env.SHOT ?? 'test-results'}/words-${page.viewportSize().width}.png` });
  await page.evaluate(() => { window.game.hud.dialog = null; });
  await expect.poll(() => page.evaluate(() => window.game.sound.speech.el.paused)).toBe(true);
});
