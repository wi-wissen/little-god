import { afterEach, expect, it, vi } from 'vitest';

const page = 'https://play.example.com/god/?lang=de';
const load = async () => { vi.resetModules(); return (await import('../../src/net/address.js')).serverOf; };
afterEach(() => vi.restoreAllMocks());

it('the built-in address, in every form it may be written', async () => {
  const serverOf = await load(), at = (built, o = {}) => serverOf({ search: '', built, dev: false, page, ...o });
  const good = { ws: 'wss://rooms.example.com/ws', http: 'https://rooms.example.com' };
  for (const a of ['wss://rooms.example.com/ws', 'https://rooms.example.com', 'https://rooms.example.com/', ' wss://rooms.example.com/ws ']) expect(at(a)).toEqual(good);
  expect(at('https://example.com/rooms/ws')).toEqual({ ws: 'wss://example.com/rooms/ws', http: 'https://example.com/rooms' });
  expect(at('/ws')).toEqual({ ws: 'wss://play.example.com/ws', http: 'https://play.example.com' });
  expect(at('ws://127.0.0.1:8787/ws', { page: 'http://localhost:4173/' })).toEqual({ ws: 'ws://127.0.0.1:8787/ws', http: 'http://127.0.0.1:8787' });
});
it('nothing configured: none, without a word', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), serverOf = await load();
  expect([serverOf({ search: '', built: '', dev: false, page }), serverOf({ search: '?room=abc', built: '', dev: false, page })]).toEqual([null, null]);
  expect(warn).not.toHaveBeenCalled();
});
it('nonsense counts as none, with one warning', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {}), serverOf = await load();
  for (const built of ['ftp://x.example.com', 'http://', 'javascript:alert(1)', 'wss://a:b@example.com/ws', 'ws://rooms.example.com/ws']) expect([built, serverOf({ search: '', built, dev: false, page })]).toEqual([built, null]);
  expect(warn).toHaveBeenCalledTimes(1);
});
it('?rooms= leads only to the own machine, on the dev server anywhere', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const serverOf = await load(), built = 'wss://rooms.example.com/ws', at = (rooms, o = {}) => serverOf({ search: `?rooms=${encodeURIComponent(rooms)}`, built, dev: false, page, ...o })?.ws;
  for (const h of ['localhost', '127.0.0.1', '[::1]']) expect(at(`ws://${h}:9000/ws`)).toBe(`ws://${h}:9000/ws`);
  for (const bad of ['wss://evil.example.net/ws', 'wss://localhost.evil.net/ws', 'wss://127.0.0.1@evil.net/ws', 'wss://127.0.0.1.evil.net/ws', '//evil.net/ws']) { expect(at(bad)).toBe(built); expect(at(bad, { built: '' })).toBe(undefined); }
  expect(at('ws://192.168.1.5:8787/ws', { dev: true, page: 'http://192.168.1.5:5173/' })).toBe('ws://192.168.1.5:8787/ws');
});
