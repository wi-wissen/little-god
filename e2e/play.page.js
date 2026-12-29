// A person at the mouse: looks at the picture, drags the land, turns the wheel, carries things. The state of the game is only read, to know where on
// the screen something is; nothing is moved and no command is sent from here. Used by land1.spec.js and firststeps.spec.js.
import { expect } from '@playwright/test';

export const id = (page, name) => page.locator(`[data-test="${name}"]`).first();
export const mouse = (page) => ({ down: async (x, y) => { await page.mouse.move(x, y); await page.mouse.down(); }, move: (x, y) => page.mouse.move(x, y), up: () => page.mouse.up() });

/** Where a place (metres, `up` above the ground) is seen: { x, y } in pixels, on: well inside the picture, free: nothing of the interface lies over it.
 *  @param {any} page @param {{ x: number, z: number, up?: number }} at */
export const seen = (page, at) => page.evaluate(({ x, z, up = 0 }) => {
  const { rig, sim, canvas } = window.game, r = canvas.getBoundingClientRect(), y = Math.max(0, sim.terrain.heightAt(Math.round(x * 1000), Math.round(z * 1000)) / 1000) + up;
  const v = rig.camera.position.clone().set(x, y, z).applyMatrix4(rig.camera.matrixWorldInverse), behind = v.z > -1, p = v.applyMatrix4(rig.camera.projectionMatrix), px = ((p.x + 1) / 2) * r.width, py = ((1 - p.y) / 2) * r.height;
  return { x: px, y: py, on: !behind && px > r.width * 0.12 && px < r.width * 0.88 && py > r.height * 0.16 && py < r.height * 0.84, free: !behind && document.elementFromPoint(px, py) === canvas };
}, at);

/** Without a graphics card a picture takes up to seconds, and as slow as that a hand rests and people have walked on. So only the drawing may be left out; the
 *  input, the camera and the game go their real way */
export const picture = (page, on) => page.evaluate((v) => { const { world } = window.game; if (v) delete world.frame; else world.frame = (dt, alpha) => world.lay(dt, alpha); }, on);

/** Every picture takes long here: wait until so many have been drawn */
export const drawn = (page, n = 2) => page.evaluate((k) => new Promise((done) => { const next = () => (k-- ? requestAnimationFrame(next) : done(null)); next(); }), n);
const calm = (page) => page.waitForFunction(() => { const { rig } = window.game; return !rig.flight && !rig.wheel && !rig.glide && !rig.grab; });

/** A point of the open ground where a press takes hold of the land and not of somebody: found by moving the hand there, as a person does */
async function ground(page, dx, dy) {
  const { width: w, height: h } = page.viewportSize();
  for (const [u, v] of [[0.5, 0.5], [0.4, 0.42], [0.6, 0.55], [0.35, 0.6], [0.66, 0.4], [0.5, 0.33], [0.3, 0.35], [0.72, 0.62], [0.25, 0.5], [0.78, 0.5]]) {
    const x = w * u, y = h * v;
    if (x + dx < 20 || x + dx > w - 20 || y + dy < 20 || y + dy > h - 20) continue;
    await page.mouse.move(x, y); await drawn(page, 1);
    if (await page.evaluate(([a, b]) => { const { handControl: g, canvas } = window.game; return document.elementFromPoint(a, b) === canvas && !g.entity && !!g.ground; }, [x, y])) return [x, y];
  }
  return [w * 0.5 - dx / 2, h * 0.5 - dy / 2];
}
/** Take hold of the ground and pull it by so many pixels */
export async function pull(page, dx, dy) {
  const [x, y] = await ground(page, dx, dy);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await drawn(page, 2); await page.waitForTimeout(200); await page.mouse.up(); await calm(page); // a hand that rests before it lets go: no gliding on
}
/** Turn with the right button */
export async function turn(page, dx) { const { width: w, height: h } = page.viewportSize(); await page.mouse.move(w / 2, h / 2); await page.mouse.down({ button: 'right' }); await page.mouse.move(w / 2 + dx, h / 2, { steps: 5 }); await page.mouse.up({ button: 'right' }); await calm(page); }
/** The wheel, over the middle of the picture. notches < 0: closer */
export async function wheel(page, notches) { const { width: w, height: h } = page.viewportSize(); await page.mouse.move(w / 2, h / 2); for (let i = 0; i < Math.abs(notches); i++) await page.mouse.wheel(0, Math.sign(notches) * 120); await drawn(page, 2); await calm(page); }

/** Pull the land until all of these places are in the picture and nothing lies over them, going farther away if they do not fit. places: a function, since people walk */
export async function show(page, places, tries = 14) {
  for (let i = 0; i < tries; i++) {
    const list = await places(), spots = await Promise.all(list.map((p) => seen(page, p)));
    if (spots.every((s) => s.on && s.free)) return spots;
    // whoever has read the card that lies over it presses its button
    if (spots.some((p) => p.on && !p.free) && await id(page, 'dialogue-next').count()) await id(page, 'dialogue-next').click({ timeout: 2000 }).catch(() => {});
    const to = await page.evaluate((l) => {
      const { rig } = window.game, x = l.reduce((n, p) => n + p.x, 0) / l.length - rig.x, z = l.reduce((n, p) => n + p.z, 0) / l.length - rig.z, c = Math.cos(rig.yaw), s = Math.sin(rig.yaw);
      const px = innerHeight / (2 * Math.tan((rig.camera.fov * Math.PI) / 360) * rig.dist); // pixels per metre in the middle of the picture
      return { right: (x * c - z * s) * px, far: -(x * s + z * c) * px * Math.sin(rig.tilt), dist: rig.dist };
    }, list);
    const far = Math.hypot(to.right, to.far);
    if (far < 40) { await wheel(page, to.dist < 130 ? 2 : -1); continue; }
    const k = Math.min(1, 260 / far); await pull(page, -to.right * k, to.far * k);
  }
  throw new Error(`Not to be seen: ${JSON.stringify(await places())}`);
}

/** What the hand holds, 0 nothing */
export const holds = (page) => page.evaluate(() => window.game.sim.gods[window.game.god].hand.holds || 0);
/** Take the thing and put it down somewhere with a hand that rests. what: () → { id, x, z, up } or null when there is nothing (more) to take; what.miss(): the hand did not get it, something stands before it */
export async function carry(page, what, to, { hand = mouse(page), look = show } = {}) {
  await expect(async () => {
    const e = await what(); expect(e).toBeTruthy();
    const target = await to(); await look(page, async () => [(await what()) ?? e, target]);
    const now = await what(), at = await seen(page, now);
    await hand.down(at.x, at.y);
    try { await expect.poll(() => holds(page), { timeout: 4000 }).toBe(now.id); } catch (error) { await hand.up(); what.miss?.(); throw error; }
    const goal = await seen(page, target);
    for (let i = 1; i <= 6; i++) await hand.move(at.x + ((goal.x - at.x) * i) / 6, at.y + ((goal.y - at.y) * i) / 6);
    // let go in the movement would be a throw
    await drawn(page, 3); await page.waitForTimeout(250); await hand.up();
    await expect.poll(() => holds(page), { timeout: 8000 }).toBe(0);
  }).toPass({ timeout: 120_000 });
}
