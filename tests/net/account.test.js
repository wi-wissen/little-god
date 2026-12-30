import { createHash, pbkdf2Sync } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { headOf } from '../../src/game/saves.js';
import { readGame, wrap } from '../../src/game/saveFile.js';
import { Account } from '../../src/net/account.js';
import { solve } from '../../src/net/proofSolve.js';
import { solveProof } from '../../src/net/proof.js';
import { SAVE_VERSION, saveGame } from '../../src/sim/serialize.js';
import { Sim } from '../../src/sim/sim.js';
import { Device, SaveServer } from './saveServer.js';

const read = (blob, o) => readGame(blob, { ...o, spawn: () => null });
const page = (server, device = new Device(), more = {}) => new Account('http://rooms.test', { fetch: server.fetch, credentials: device, read, ...more });
const code = (p) => p.then(() => 'fine', (e) => e.code);
const game = (at = 5000, land = 'empty') => { const sim = new Sim({ land }); sim.run(3); return wrap(saveGame(sim), headOf(sim, 0, at)); };
const bodyOf = ({ version, head, data }) => JSON.stringify({ version, head, data });

describe('proof of work', () => {
  const hex = (b) => Buffer.from(b).toString('hex');
  const password = (nonce, n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return Buffer.concat([Buffer.from(nonce, 'hex'), b]); };
  it('finds the counter, for both kinds of keys, and hands back the challenge as it came', async () => {
    const nonce = '00112233445566778899aabbccddeeff', salt = 'ffeeddccbbaa99887766554433221100';
    const slow = pbkdf2Sync(password(nonce, 23), Buffer.from(salt, 'hex'), 10, 32, 'sha256'), fast = createHash('sha256').update(Buffer.concat([Buffer.from(salt, 'hex'), password(nonce, 23)])).digest();
    for (const [algorithm, cost, key] of [['PBKDF2/SHA-256', 10, slow], ['SHA-256', 1, fast]]) {
      const challenge = { parameters: { algorithm, nonce, salt, cost, keyLength: 32, keyPrefix: hex(key).slice(0, 32), expiresAt: 5, keySignature: 'ab' }, signature: 'cd' };
      const said = JSON.parse(atob(await solve(challenge)));
      expect(said.challenge).toEqual(challenge);
      expect(said.solution).toMatchObject({ counter: 23, derivedKey: hex(key) });
    }
    await expect(solve({ parameters: { algorithm: 'ARGON2ID', nonce, salt, cost: 1, keyPrefix: '00' } })).rejects.toThrow();
  });
  it('waits for the worker, not for ever, and always ends it', async () => {
    let ended = 0;
    const worker = (answer) => () => { const w = { terminate: () => { ended++; }, postMessage: () => { if (answer) queueMicrotask(() => w.onmessage({ data: answer })); } }; return w; };
    expect(await solveProof({}, { spawn: worker({ pow: 'done' }) })).toBe('done');
    await expect(solveProof({}, { spawn: worker({ error: 'odd' }) })).rejects.toThrow('odd');
    await expect(solveProof({}, { spawn: worker(null), ms: 10 })).rejects.toThrow('too long');
    expect(ended).toBe(3);
  });
});

describe('account', () => {
  it('make, store, sign out, sign in, fetch, delete', async () => {
    const server = new SaveServer(), device = new Device(), a = page(server, device), box = game();
    expect([a.able, a.signed, await code(a.list())]).toEqual([true, false, 'signin']);
    await a.make();
    expect(a.signed).toBe(true);
    const rev = await a.put('1', bodyOf(box), null);
    const { games, days, keys } = await a.list();
    expect([games.length, days, keys]).toEqual([1, 180, 1]);
    expect(games[0]).toMatchObject({ slot: '1', rev, version: SAVE_VERSION, land: 'empty', tick: 3, at: 5000 });
    expect(games[0].expiresAt).toBeGreaterThan(Date.now());
    await a.out();
    expect([a.signed, await code(a.list())]).toEqual([false, 'signin']);
    const b = page(server, device);
    await b.login();
    expect(await b.get('1')).toEqual({ box: JSON.parse(JSON.stringify(box)), rev });
    await b.drop('1', rev);
    expect([(await b.list()).games, await code(b.get('1'))]).toEqual([[], 'gone']);
    await b.remove();
    expect([b.signed, server.accounts.size, await code(b.login())]).toEqual([false, 0, 'unknown']);
  });
  it('two devices never replace each other silently', async () => {
    const server = new SaveServer(), device = new Device(), a = page(server, device), b = page(server, device);
    await a.make(); await b.login();
    const first = await a.put('2', bodyOf(game(1)), null);
    expect(await b.put('2', bodyOf(game(2)), null)).toBe(null);
    const second = await b.put('2', bodyOf(game(2)), first);
    expect(second).not.toBe(first);
    expect(await a.put('2', bodyOf(game(3)), first)).toBe(null);
    expect(await code(a.drop('2', first))).toBe('gone');
    expect((await a.list()).games[0].at).toBe(2);
  });
  it('a second passkey opens the same account; the same device is told so', async () => {
    const server = new SaveServer(), one = new Device(), a = page(server, one);
    await a.make();
    expect(await code(a.more())).toBe('exists');
    const two = new Device();
    a.credentials = two; a.waiting = null;
    await a.more();
    const b = page(server, two);
    await b.login();
    expect([(await b.list()).keys, server.accounts.size]).toEqual([2, 1]);
  });
  it('changing the account asks for the passkey again when the login is old, and only takes one of this account', async () => {
    let time = 1e12;
    const server = new SaveServer({ now: () => time }), device = new Device(), other = new Device(), a = page(server, device);
    await page(server, other).make();
    await a.make();
    const token = a.token;
    time += 11 * 60_000;
    await a.list();
    a.credentials = other;
    expect([await code(a.remove()), server.accounts.size, a.token]).toEqual(['other', 2, token]);
    a.credentials = device; device.fault = 'NotAllowedError';
    expect([await code(a.remove()), server.accounts.size, a.signed]).toEqual(['cancelled', 2, true]);
    await a.remove();
    expect([server.accounts.size, a.signed]).toEqual([1, false]);
  });
  it('a second tap uses the work of the first one', async () => {
    const server = new SaveServer(), device = new Device();
    let proofs = 0;
    const a = page(server, device, { prove: async () => { proofs++; return 'x'; } });
    device.fault = 'NotAllowedError';
    expect(await code(a.make())).toBe('cancelled');
    await a.make();
    expect([a.signed, proofs, server.asked.filter((l) => l.endsWith('register/options')).length]).toEqual([true, 1, 1]);
  });
  it('every fault has a word for the player', async () => {
    const server = new SaveServer(), a = page(server);
    await a.make();
    for (const [status, error, want] of [[422, 'version', 'version'], [422, 'schema', 'schema'], [413, 'too_large', 'size'], [413, 'account_full', 'full'], [507, 'storage_full', 'full'], [429, 'too_many_requests', 'busy'], [500, 'internal', 'server'], [409, 'slots_full', 'full'], [403, 'origin', 'refused'], [418, 'constructor', 'server']]) {
      server.refuse = [status, error];
      expect([error, await code(a.put('1', '{}', null))]).toEqual([error, want]);
    }
    expect(a.signed).toBe(true);
    server.refuse = [401, 'login_needed'];
    expect([await code(a.list()), a.signed]).toEqual(['signin', false]);
    expect(await code(new Account('http://x.test', { fetch: async () => { throw new TypeError('no net'); }, credentials: new Device() }).make())).toBe('offline');
    expect(await code(new Account('http://x.test', { fetch: server.fetch, credentials: undefined }).login())).toBe('unsupported');
  });
  it('what lies on the server is checked like any file', async () => {
    const server = new SaveServer(), a = page(server), box = game();
    await a.make();
    for (const [spoil, want] of [[(b) => { b.data.version = 99; }, 'newer'], [(b) => { b.data.state.entities = [{ id: 'x' }]; }, 'broken'], [(b) => { b.data = 5; }, 'foreign']]) {
      const b = structuredClone(box);
      spoil(b);
      const rev = await a.put('3', bodyOf(b), null);
      expect([want, await code(a.get('3'))]).toEqual([want, want]);
      await a.drop('3', rev);
    }
    const huge = structuredClone(box);
    huge.data.more = 'x'.repeat(2_100_000);
    await a.put('3', bodyOf(huge), null);
    expect(await code(a.get('3'))).toBe('size');
  });
});
