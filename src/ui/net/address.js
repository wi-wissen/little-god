// Links and codes of rooms. Where the server is: net/address.js.

import { BRAND } from '../../brand.js';

/** Signs of a code, without look-alikes; the same as at the server */
const SIGNS = /^[0-9a-hjkmnp-tv-z]{12}$/;

/** What somebody has typed or pasted, also a whole link → code, or ''. */
export function codeOf(text) {
  const s = String(text ?? '').trim(), inLink = /[?&]room=([^&#\s]+)/.exec(s)?.[1];
  const code = (inLink ?? s).toLowerCase().replace(/[\s-]|%20/g, '').replace(/o/g, '0').replace(/[il]/g, '1');
  return SIGNS.test(code) ? code : '';
}
/** To read out: 7K3F 9QF2 BXM4 */
export const showCode = (code) => (code.toUpperCase().match(/.{1,4}/g) ?? []).join(' ');
/** Address of the page with this room or without one; everything else in it stays. */
export function linkTo(code, page = globalThis.location?.href ?? '') {
  const u = new URL(page);
  u.searchParams.delete('room'); u.hash = '';
  if (code) u.searchParams.set('room', code);
  return u.href;
}

/** The same for somebody else: the page picks the language of whoever opens it, so an own ?lang= stays here. */
export function inviteTo(code, page = globalThis.location?.href ?? '') { const u = new URL(linkTo(code, page)); u.searchParams.delete('lang'); return u.href; }

/** Token per room and the last room of this page; a reload keeps them, closing the page does not. */
export function tokens(store = (() => { try { return globalThis.sessionStorage; } catch { return null; } })()) {
  const at = (k) => `${BRAND.storage}.room.${k}`;
  const get = (k) => { try { return store?.getItem(at(k)) ?? null; } catch { return null; } };
  const set = (k, v) => { try { if (v) store?.setItem(at(k), v); else store?.removeItem(at(k)); } catch { /* private mode */ } };
  return { get, set, get last() { return get('last') ?? ''; }, set last(code) { set('last', code); } };
}
