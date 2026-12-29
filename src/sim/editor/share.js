// A world as one file to give away, `.littlegod` (docs/WELTEN.md): a zip with littlegod.json (what it is), world.json (the document) and,
// if there is one, picture.jpg. Whatever comes from outside is measured first, unpacked with a limit, and then goes through the reader
// of documents; what that reader would not have written itself is refused. Nothing in it is ever run while it is being read.

import { Inflate, strToU8, zipSync } from 'fflate';
import { sha256 } from './sha256.js';
import { WORLD_VERSION, WorldError, hashOf, lift, readWorld, writeWorld } from './world.js';

/** Of the file, not of the document in it */
export const SHARE_FORMAT = 1;
export const EXTENSION = '.littlegod';
/** Bytes: the whole file, and each part unpacked; side: longest side of the picture in pixels */
export const SHARE = { file: 6e6, parts: { 'littlegod.json': 8000, 'world.json': 4e6, 'picture.jpg': 600_000 }, author: 40, side: 1280 };
/** The same world gives the same file (1.1.1980, the first day a zip knows) */
const DAY_ONE = '1980-01-01T00:00:00';
const bad = (what, code = 'damaged') => { throw new WorldError(code, { what }); };

/** JSON in one way only: keys sorted, no spaces */
export const canonical = (v) => (Array.isArray(v) ? `[${v.map(canonical).join(',')}]` : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}` : JSON.stringify(v));

/**
 * What two players compare before they play in the same world: equal answers, equal game. Name and description do not count.
 * @param {any} doc document as writeWorld() gives it @returns {{ format: number, checksum: string, land: string }} format of the document,
 *   SHA-256 over its canonical JSON without name and about, id of the land that registerWorld() makes of it
 */
export function identityOf(doc) {
  const { name: _name, about: _about, ...played } = doc;
  return { format: doc.v, checksum: sha256(strToU8(canonical(played))), land: `own_${hashOf(doc)}` };
}

/** @param {{ world: any, grids: any }} state @param {{ author?: string, picture?: Uint8Array|null }} [o] picture: JPEG @returns {Uint8Array} */
export function packWorld({ world, grids }, { author = '', picture = null } = {}) {
  const doc = writeWorld(world, grids), about = { format: SHARE_FORMAT, title: world.name, about: world.about, ...(author ? { author: line(author) } : {}), document: doc.v, checksum: identityOf(doc).checksum };
  /** @type {any} */
  const files = { 'littlegod.json': strToU8(`${JSON.stringify(about, null, 1)}\n`), 'world.json': strToU8(canonical(doc)) };
  if (picture && picture.length <= SHARE.parts['picture.jpg'] && isJpeg(picture)) files['picture.jpg'] = [picture, { level: 0 }];
  return zipSync(files, { level: 9, mtime: DAY_ONE });
}
const line = (s) => String(s).replace(/[\u0000-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, SHARE.author);
/** Begins and ends like a JPEG, and says itself that it is small: a few bytes may stand for a picture that fills the memory. */
export function isJpeg(b) {
  if (b.length < 20 || b[0] !== 0xff || b[1] !== 0xd8 || b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return false;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff;) {
    const mark = b[i + 1];
    if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) { const high = b[i + 5] * 256 + b[i + 6], wide = b[i + 7] * 256 + b[i + 8]; return high > 0 && wide > 0 && high <= SHARE.side && wide <= SHARE.side; }
    i += 2 + b[i + 2] * 256 + b[i + 3];
  }
  return false;
}

/** The parts of a zip, only those that belong here. @returns {Record<string, Uint8Array>} */
function unzip(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = {};
  let end = bytes.length - 22;
  while (end >= 0 && end > bytes.length - 300 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) bad('zip');
  const count = view.getUint16(end + 10, true), most = Object.keys(SHARE.parts).length;
  let at = view.getUint32(end + 16, true);
  if (!count || count > most) bad('count');
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || view.getUint32(at, true) !== 0x02014b50) bad('zip');
    const flags = view.getUint16(at + 8, true), method = view.getUint16(at + 10, true), packed = view.getUint32(at + 20, true), size = view.getUint32(at + 24, true), long = view.getUint16(at + 28, true), head = view.getUint32(at + 42, true);
    const name = String.fromCharCode(...bytes.subarray(at + 46, at + 46 + long));
    if (!Object.hasOwn(SHARE.parts, name) || Object.hasOwn(out, name)) bad('name');
    if (flags & 1 || (method !== 0 && method !== 8)) bad('zip');
    if (size > SHARE.parts[name]) bad('size', 'large');
    if (head + 30 > bytes.length || view.getUint32(head, true) !== 0x04034b50) bad('zip');
    const from = head + 30 + view.getUint16(head + 26, true) + view.getUint16(head + 28, true);
    if (from + packed > bytes.length) bad('zip');
    const data = bytes.subarray(from, from + packed);
    out[name] = method ? inflate(data, size) : data.slice();
    if (out[name].length !== size) bad('size');
    at += 46 + long + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return out;
}
/** Never more than was announced, whatever the packed data say */
function inflate(data, size) {
  const out = new Uint8Array(size);
  let n = 0;
  const flow = new Inflate((chunk) => { if (n + chunk.length > size) bad('size', 'large'); out.set(chunk, n); n += chunk.length; });
  for (let i = 0; i < data.length; i += 4096) flow.push(data.subarray(i, i + 4096), i + 4096 >= data.length);
  if (n !== size) bad('size');
  return out;
}
const json = (bytes) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));

/**
 * Read a file from outside. Throws a WorldError with the code 'damaged', 'large', 'newer' or 'full'.
 * @param {Uint8Array} bytes @returns {{ state: { world: any, grids: any }, author: string, picture: Uint8Array|null, checksum: string }}
 */
export function unpackWorld(bytes) {
  if (bytes.length > SHARE.file) bad('file', 'large');
  try {
    const files = unzip(bytes), { 'littlegod.json': head, 'world.json': body, 'picture.jpg': picture = null } = files;
    if (!head || !body) bad('parts');
    const about = json(head);
    if (!about || typeof about !== 'object' || Array.isArray(about) || !Number.isInteger(about.format)) bad('format');
    if (about.format > SHARE_FORMAT || about.document > WORLD_VERSION) bad('format', 'newer');
    const known = ['format', 'title', 'about', 'author', 'document', 'checksum'];
    for (const k of Object.keys(about)) if (!known.includes(k)) bad(k.slice(0, 40));
    if (about.author !== undefined && (typeof about.author !== 'string' || about.author !== line(about.author))) bad('author');
    const doc = json(body);
    if (!doc || typeof doc !== 'object' || about.title !== doc.name || about.about !== doc.about || about.document !== doc.v) bad('title');
    if (identityOf(doc).checksum !== about.checksum) bad('checksum');
    const state = readWorld(doc);
    // The reader drops what it does not know; here that is a reason to refuse
    if (canonical(writeWorld(state.world, state.grids)) !== canonical(lift(doc))) bad('fields');
    if (picture && !isJpeg(picture)) bad('picture');
    return { state, author: about.author ?? '', picture, checksum: about.checksum };
  } catch (e) { if (e instanceof WorldError) throw e; return bad(String(e?.message ?? e).slice(0, 80)); }
}
/** Name for the file on the disk */
export const fileName = (title) => `${String(title).normalize('NFC').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'world'}${EXTENSION}`;
