// A small stand-in for the accounts and saved games of the server (a repository of its own): same routes and answers, but it believes
// every passkey. For tests of account.js and, behind page.route(), for the browser.

import { randomBytes } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

const DAYS = 180, DAY = 86_400_000;
const id = () => randomBytes(9).toString('base64url');

export class SaveServer {
  constructor({ slots = 5, now = Date.now } = {}) {
    Object.assign(this, { slots, now, asked: [], refuse: null });
    /** passkey → account, token → account, account → { saves: Map, keys: [] }, open challenges */
    this.keys = new Map(); this.tokens = new Map(); this.accounts = new Map(); this.open = new Map();
  }
  about(slot, { data: _, ...s }) { return { slot, ...s, expiresAt: s.savedAt + DAYS * DAY }; }

  /** @returns {{ status: number, body?: any, headers?: any }} */
  handle(method, path, { headers = {}, body } = {}) {
    const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])), fail = (status, error, more) => ({ status, body: { error, message: error, ...more } });
    this.asked.push(`${method} ${path}`);
    if (this.refuse) { const [status, error] = this.refuse; this.refuse = null; return fail(status, error); }
    if (path === '/v1/challenge') return { status: 204 };
    const json = () => JSON.parse((h['content-encoding'] === 'gzip' ? gunzipSync(body) : body).toString());
    const begin = (kind, account) => { const c = randomBytes(32).toString('base64url'); this.open.set(c, { kind, account }); return c; };
    const take = (kind, cred) => { const { challenge } = JSON.parse(Buffer.from(cred.response.clientDataJSON, 'base64url').toString()), o = this.open.get(challenge); this.open.delete(challenge); return o?.kind === kind ? o : null; };
    const login = (account) => { const token = id(); this.tokens.set(token, { account, at: this.now() }); return { token, expiresAt: this.now() + 3600_000 }; };
    const create = (kind, account) => ({ rp: { name: 'Game', id: 'localhost' }, user: { id: account, name: 'Game', displayName: '' }, challenge: begin(kind, account), pubKeyCredParams: [{ alg: -7, type: 'public-key' }], timeout: 300_000, attestation: 'none', excludeCredentials: (this.accounts.get(account)?.keys ?? []).map((k) => ({ id: k, type: 'public-key' })), authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' } });
    if (path === '/v1/passkey/register/options') return { status: 200, body: create('register', id()) };
    if (path === '/v1/passkey/login/options') return { status: 200, body: { rpId: 'localhost', challenge: begin('login'), timeout: 300_000, userVerification: 'preferred' } };
    if (path === '/v1/passkey/register/verify') {
      const { credential } = json(), o = take('register', credential);
      if (!o) return fail(400, 'ceremony_over');
      this.accounts.set(o.account, { saves: new Map(), keys: [credential.id] }); this.keys.set(credential.id, o.account);
      return { status: 201, body: login(o.account) };
    }
    if (path === '/v1/passkey/login/verify') {
      const { credential } = json();
      if (!take('login', credential)) return fail(400, 'ceremony_over');
      const account = this.keys.get(credential.id);
      return account ? { status: 200, body: login(account) } : fail(401, 'passkey_unknown');
    }
    const token = h.authorization?.replace('Bearer ', ''), { account, at } = this.tokens.get(token) ?? {}, a = this.accounts.get(account);
    if (!a) return fail(401, 'login_needed');
    if ((path.startsWith('/v1/passkey/add') || path === '/v1/account') && this.now() - at > 600_000) return fail(401, 'login_again');
    if (path === '/v1/passkey') return { status: 200, body: { passkeys: a.keys.map((k) => ({ id: k })) } };
    if (path === '/v1/passkey/logout') { this.tokens.delete(token); return { status: 204 }; }
    if (path === '/v1/passkey/add/options') return { status: 200, body: create('add', account) };
    if (path === '/v1/passkey/add/verify') { const { credential } = json(); if (!take('add', credential)) return fail(400, 'ceremony_over'); a.keys.push(credential.id); this.keys.set(credential.id, account); return { status: 201, body: { id: credential.id } }; }
    if (path === '/v1/account') { this.accounts.delete(account); for (const k of a.keys) this.keys.delete(k); return { status: 204 }; }
    if (path === '/v1/saves') return { status: 200, body: { saves: [...a.saves].map(([slot, s]) => this.about(slot, s)), limits: { slots: this.slots, bytes: 2_000_000, days: DAYS } } };
    const slot = /^\/v1\/saves\/([\w-]+)$/.exec(path)?.[1], old = a.saves.get(slot), match = h['if-match'];
    if (!slot) return fail(404, 'not_found');
    const stale = () => fail(match ? 412 : 409, match ? 'changed' : 'exists', { current: old ? this.about(slot, old) : null });
    if (method === 'PUT') {
      if (old ? match !== `"${old.rev}"` : match) return stale();
      if (!old && a.saves.size >= this.slots) return fail(409, 'slots_full');
      const { version, head, data } = json(), s = { rev: id(), version, head, bytes: JSON.stringify(data).length, savedAt: this.now(), data };
      a.saves.set(slot, s);
      return { status: old ? 200 : 201, body: this.about(slot, s) };
    }
    if (!old) return fail(404, 'not_found');
    if (method === 'DELETE') { if (match !== `"${old.rev}"`) return stale(); a.saves.delete(slot); return { status: 204 }; }
    return { status: 200, body: { ...this.about(slot, old), data: old.data }, headers: { ETag: `"${old.rev}"` } };
  }

  /** In place of fetch() */
  get fetch() {
    return async (url, { method = 'GET', headers, body } = {}) => {
      const raw = body === undefined ? undefined : Buffer.from(await new Response(body).arrayBuffer());
      const r = this.handle(method, new URL(url).pathname, { headers, body: raw });
      return new Response(r.body === undefined ? null : JSON.stringify(r.body), { status: r.status, headers: r.headers });
    };
  }
}

/** Passkeys of one device, in place of navigator.credentials: they sign nothing. */
export class Device {
  constructor() { this.keys = []; this.fault = null; this.made = 0; }
  answer(id, publicKey, more) { const bytes = (s) => new TextEncoder().encode(s).buffer, challenge = Buffer.from(publicKey.challenge).toString('base64url'); return { rawId: id, type: 'public-key', response: { clientDataJSON: bytes(JSON.stringify({ challenge })), ...more } }; }
  trip() { if (this.fault) { const e = Object.assign(new Error('no'), { name: this.fault }); this.fault = null; throw e; } }
  async create({ publicKey }) {
    this.trip(); this.made++;
    if (publicKey.excludeCredentials?.some((c) => this.keys.some((k) => Buffer.from(k).equals(Buffer.from(c.id))))) throw Object.assign(new Error('known'), { name: 'InvalidStateError' });
    const id = new Uint8Array(randomBytes(16)).buffer;
    this.keys.push(id);
    return this.answer(id, publicKey, { attestationObject: new ArrayBuffer(4), getTransports: () => ['internal'] });
  }
  async get({ publicKey }) { this.trip(); return this.answer(this.keys.at(-1), publicKey, { authenticatorData: new ArrayBuffer(4), signature: new ArrayBuffer(4), userHandle: new ArrayBuffer(4) }); }
}
