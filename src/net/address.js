// The one place that knows where the server for playing together and for saving online is. Without one the game is a game for one
// player with saves in the browser, and nothing in it hints at more: whoever asks here and gets null shows, loads and requests nothing.

const OWN = new Set(['localhost', '127.0.0.1', '[::1]']);
let warned = false;
function warn(text) { if (!warned) console.warn(`[net] No server: ${text}`); warned = true; }

/** Any form of the address (ws, http, or a path on the server that hands out the page) → both forms, or null. */
function read(text, page) {
  try {
    const u = new URL(text, page || undefined), safe = /^(ws|http)s:$/.test(u.protocol), own = OWN.has(u.hostname);
    if (!/^(ws|http)s?:$/.test(u.protocol) || u.username || u.password) return null;
    // Browsers refuse open lines from a page that came over https
    if (!safe && !own && /^https:/.test(page)) return null;
    const s = safe ? 's' : '', path = u.pathname.replace(/\/(ws)?$/, '');
    return { ws: `ws${s}://${u.host}${path}/ws`, http: `http${s}://${u.host}${path}`, own };
  } catch { return null; }
}

/** VITE_ROOMS when the game was built. `?rooms=` counts only for a server on the own machine or on the dev server: a link must never
 *  lead players to a foreign server.
 *  @param {{ search?: string, built?: string, dev?: boolean, page?: string }} [env] for tests @returns {{ ws: string, http: string } | null} */
export function serverOf({ search = globalThis.location?.search ?? '', built = import.meta.env?.VITE_ROOMS ?? '', dev = import.meta.env?.DEV ?? false, page = globalThis.location?.href ?? '' } = {}) {
  const asked = new URLSearchParams(search).get('rooms');
  if (asked) {
    const a = read(asked, page);
    if (a && (a.own || dev)) return { ws: a.ws, http: a.http };
    warn('?rooms= is only for a server on this machine');
  }
  if (!built.trim()) return null;
  const b = read(built.trim(), page);
  if (!b) { warn('VITE_ROOMS is not an address like wss://rooms.example.com/ws'); return null; }
  return { ws: b.ws, http: b.http };
}
