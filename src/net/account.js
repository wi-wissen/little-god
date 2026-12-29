// Saved games on the server: an account that is nothing but a passkey, and the games in it. No name, no e-mail; the token of a login
// lives only as long as this page. The server is the one of the rooms, see README.md.

import { readGame } from '../game/saveFile.js';
import { serverOf } from './address.js';
import { GAME } from './protocol.js';
import { solveProof } from './proof.js';

const WAIT_MS = 30_000, UPLOAD_MS = 120_000;
/** The server waits 5 minutes for a passkey; so long a second tap may use what the first one has worked for */
const KEEP_MS = 4 * 60_000;

/** `code` is the end of a text `cloud.err.…` */
export class CloudError extends Error { constructor(code) { super(`Server: ${code}`); this.code = code; } }

/** Words of the server → ours; otherwise the status decides */
const SAID = { pow: 'proof', passkey_unknown: 'unknown', login_needed: 'signin', login_again: 'again', ceremony_over: 'cancelled', passkey_refused: 'cancelled', passkeys_full: 'keys', passkey_known: 'exists', slots_full: 'full', account_full: 'full', version: 'version', schema: 'schema' };
const STATUS = { 401: 'signin', 403: 'refused', 404: 'gone', 413: 'size', 422: 'schema', 429: 'busy', 503: 'busy', 507: 'full' };
const BROWSER = { NotAllowedError: 'cancelled', AbortError: 'cancelled', InvalidStateError: 'exists', NotSupportedError: 'unsupported', SecurityError: 'refused' };

/** Solution for `hello { pow }`, or undefined if the server wants none. Also for the session: `proof: () => proofOf(base)`. */
export async function proofOf(base, { fetch = (...a) => globalThis.fetch(...a), solve = solveProof } = {}) {
  const r = await fetch(`${base}/v1/challenge`, { signal: AbortSignal.timeout(WAIT_MS) });
  if (r.status === 204) return undefined;
  if (!r.ok) throw new CloudError(r.status === 429 ? 'busy' : 'server');
  return solve(await r.json());
}

// ---------- passkeys: the browser wants bytes, the server base64url ----------

const toBytes = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const toText = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const known = (list) => list?.map((c) => ({ ...c, id: toBytes(c.id) }));
const creationOf = (o) => ({ ...o, challenge: toBytes(o.challenge), user: { ...o.user, id: toBytes(o.user.id) }, excludeCredentials: known(o.excludeCredentials) });
const requestOf = (o) => ({ ...o, challenge: toBytes(o.challenge), allowCredentials: known(o.allowCredentials) });
function credentialOf({ rawId, type, response: r }) {
  const id = toText(rawId), response = { clientDataJSON: toText(r.clientDataJSON) };
  if (r.attestationObject) Object.assign(response, { attestationObject: toText(r.attestationObject), transports: r.getTransports?.() ?? [] });
  else Object.assign(response, { authenticatorData: toText(r.authenticatorData), signature: toText(r.signature), ...(r.userHandle ? { userHandle: toText(r.userHandle) } : {}) });
  return { id, rawId: id, type, response };
}

/** What a player sees of a game on the server; nothing in it is trusted. @typedef {{ slot: string, rev: string, version: number, land: string, tick: number, people: number, at: number, bytes: number, expiresAt: number }} CloudGame */
const number = (n) => (Number.isFinite(n) ? Math.min(8.64e15, Math.max(0, n)) : 0);
const gameOf = ({ slot, rev, version, head, bytes, expiresAt }) => ({ slot: String(slot), rev: String(rev), version: number(version), land: String(head?.land ?? '').slice(0, 40), tick: number(head?.tick), people: number(head?.people), at: number(head?.at), bytes: number(bytes), expiresAt: number(expiresAt) });

export class Account {
  /** @param {string} base serverOf().http @param {{ fetch?: any, credentials?: any, prove?: () => Promise<string|undefined>, read?: typeof readGame, now?: () => number }} [env] for tests */
  constructor(base, { fetch = (...a) => globalThis.fetch(...a), credentials = globalThis.PublicKeyCredential && globalThis.navigator?.credentials, prove = () => proofOf(base, { fetch }), read = readGame, now = Date.now } = {}) {
    Object.assign(this, { base, fetch, credentials, prove, read, now });
    this.token = '';
    /** Options of a passkey that was not made: Safari wants a tap right before, and the proof may have taken longer than that */
    this.waiting = null;
  }
  get able() { return !!this.credentials; }
  get signed() { return !!this.token; }

  /** @returns {Promise<Response>} rejects with CloudError */
  async ask(method, path, { json, body, headers = {}, ms = WAIT_MS, allow = [] } = {}) {
    let r;
    const head = { ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}), ...(json || body ? { 'Content-Type': 'application/json' } : {}), ...headers };
    try { r = await this.fetch(`${this.base}/v1${path}`, { method, headers: head, body: json ? JSON.stringify(json) : body, signal: AbortSignal.timeout(ms), credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch { throw new CloudError('offline'); }
    if (r.ok || allow.includes(r.status)) return r;
    const { error } = await r.json().catch(() => ({})) ?? {}, code = (Object.hasOwn(SAID, error) ? SAID[error] : STATUS[r.status]) ?? 'server';
    if (code === 'signin') this.token = '';
    throw new CloudError(code);
  }
  /** Reading the answer may break off as well. */
  async json(...a) { const r = await this.ask(...a); try { return await r.json(); } catch { throw new CloudError('offline'); } }
  async browser(work) {
    if (!this.able) throw new CloudError('unsupported');
    try { const c = await work(); if (c) return credentialOf(c); } catch (e) { throw new CloudError(BROWSER[e?.name] ?? 'cancelled'); }
    throw new CloudError('cancelled');
  }

  // ---------- account ----------

  /** @param {'register'|'add'} kind */
  async create(kind) {
    let w = this.waiting;
    if (w?.kind !== kind || w.until < this.now()) {
      const json = { game: GAME.id };
      if (kind === 'register') { try { json.pow = await this.prove(); } catch (e) { throw e instanceof CloudError ? e : new CloudError(e instanceof TypeError ? 'offline' : 'proof'); } }
      w = this.waiting = { kind, until: this.now() + KEEP_MS, options: await this.json('POST', `/passkey/${kind}/options`, { json }) };
    }
    const credential = await this.browser(() => this.credentials.create({ publicKey: creationOf(w.options) }));
    this.waiting = null;
    return this.json('POST', `/passkey/${kind}/verify`, { json: { credential } });
  }
  /** New account with a passkey of this device */
  async make() { this.token = (await this.create('register')).token; }
  /** One more passkey for this account */
  async more() { await this.fresh(() => this.create('add')); }
  /** Changing the account needs a login of the last minutes: the player confirms with a passkey of this account, then it goes on. */
  async fresh(work) {
    try { return await work(); } catch (e) { if (e.code !== 'again') throw e; }
    const { passkeys } = await this.json('GET', '/passkey');
    await this.login(passkeys.map((p) => p.id));
    return work();
  }
  /** @param {string[]} [own] only these passkeys: with one of another account the wrong one would be changed or deleted */
  async login(own) {
    const options = await this.json('POST', '/passkey/login/options', { json: { game: GAME.id } });
    const credential = await this.browser(() => this.credentials.get({ publicKey: requestOf(options) }));
    if (own && !own.includes(credential.id)) throw new CloudError('other');
    this.token = (await this.json('POST', '/passkey/login/verify', { json: { credential } })).token;
  }
  /** Signed out here in any case; the server forgets the token after an hour at the latest. */
  async out() { try { await this.ask('POST', '/passkey/logout'); } catch { /* see above */ } this.token = ''; this.waiting = null; }
  async remove() { await this.fresh(() => this.ask('DELETE', '/account')); this.token = ''; this.waiting = null; }

  // ---------- games ----------

  /** @returns {Promise<{ games: CloudGame[], days: number, keys: number, others: number }>} others: further games with saves in this account */
  async list() {
    const [{ saves, limits }, { passkeys, otherGames }] = await Promise.all([this.json('GET', '/saves'), this.json('GET', '/passkey')]);
    return { games: (Array.isArray(saves) ? saves : []).map(gameOf), days: number(limits?.days), keys: Array.isArray(passkeys) ? passkeys.length : 0, others: number(otherGames) };
  }
  /** @param {string} body JSON { version, head, data } @param {string|null} rev what the player has seen there, null: nothing @returns {Promise<string|null>} new rev; null: something else lies there by now */
  async put(slot, body, rev) {
    const packed = globalThis.CompressionStream ? await new Response(new Blob([body]).stream().pipeThrough(new CompressionStream('gzip'))).blob() : null;
    const r = await this.ask('PUT', `/saves/${slot}`, { body: packed ?? body, ms: UPLOAD_MS, allow: [409, 412], headers: { ...(packed ? { 'Content-Encoding': 'gzip' } : {}), ...(rev ? { 'If-Match': `"${rev}"` } : {}) } });
    const said = await r.json().catch(() => ({}));
    if (r.ok) return String(said.rev);
    if (said.error === 'exists' || said.error === 'changed') return null;
    throw new CloudError(SAID[said.error] ?? 'server');
  }
  /** @returns {Promise<{ box: import('../game/saveFile.js').Envelope, rev: string }>} checked like a file */
  async get(slot) {
    const r = await this.ask('GET', `/saves/${slot}`, { ms: UPLOAD_MS });
    let blob;
    try { blob = await r.blob(); } catch { throw new CloudError('offline'); }
    return { box: await this.read(blob, { cloud: true }), rev: (r.headers.get('ETag') ?? '').replace(/^W\/|"/g, '') };
  }
  /** @param {string} rev the player has seen */
  async drop(slot, rev) { if (!(await this.ask('DELETE', `/saves/${slot}`, { headers: { 'If-Match': `"${rev}"` }, allow: [404, 412] })).ok) throw new CloudError('gone'); }
}

let only = null;
/** The one of this page: a login stays while windows open and close. */
export const account = () => { const base = serverOf()?.http ?? ''; if (only?.base !== base) only = new Account(base); return only; };
