import { describe, expect, it } from 'vitest';
import { FRAMES, Meter, report } from '../../src/game/meter.js';
import { VIEWS, VIEW_NAMES } from '../../src/render/views/index.js';
import { DICTS } from '../../src/i18n/index.js';

describe('the view for developers', () => {
  it('keeps the last frames only, the oldest first', () => {
    const m = new Meter(); expect(m.of('frame')).toBe(null); for (let i = 0; i < FRAMES + 10; i++) m.add('frame', i);
    const l = m.list('frame'); expect([l.length, l[0], l.at(-1)]).toEqual([FRAMES, 10, FRAMES + 9]); expect(m.of('frame').top).toBe(FRAMES + 9);
  });
  it('counts pictures per second and names the slowest views', () => {
    const m = new Meter(); for (let i = 0; i < 100; i++) m.add('frame', 20); expect(m.fps).toBeCloseTo(50);
    m.view('a', 1); m.view('b', 3); m.view('c', 2); expect(m.slowest(2).map(([k]) => k)).toEqual(['b', 'c']);
  });
  it('every view has its own name, in the same order', () => { expect(VIEW_NAMES).toEqual(VIEWS.map((v) => v.name[6].toLowerCase() + v.name.slice(7))); });
  it('every line has a text, and none tells where the player is', () => {
    const engine = { meter: new Meter(), pace: { scale: 0.85 }, canvas: { width: 1, height: 1, clientWidth: 1, clientHeight: 1 }, rig: { x: 1, z: 2, dist: 3, yaw: 0, pitch: 1 }, sim: { land: 'beach', tick: 5, count: () => 1 },
      world: { gpu: 'Card', quality: { tier: 'medium', auto: true }, renderer: { info: { render: { calls: 1, triangles: 2 }, memory: { geometries: 1, textures: 1 }, programs: [] } } } };
    const rows = report(engine, { devicePixelRatio: 2, navigator: { userAgent: 'UA' }, location: { href: 'https://secret' } });
    for (const [k, v] of rows) expect([typeof DICTS.de[`dev.${k}`], typeof v]).toEqual(['string', 'string']);
    expect(rows.find(([k]) => k === 'quality')[1]).toBe('medium (auto), 85 %'); expect(JSON.stringify(rows)).not.toContain('secret');
  });
});
